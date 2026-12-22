/**
 * mcpClient.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Thin JSON-RPC 2.0 client for Swiggy MCP servers.
 *
 * Protocol: POST https://mcp.swiggy.com/{food|im|dineout}
 * Body:     { "jsonrpc": "2.0", "method": "tools/call",
 *             "params": { "name": "tool_name", "arguments": {...} }, "id": N }
 * Auth:     Authorization: Bearer <access_token>
 *
 * This module also owns the OAuth 2.1 + PKCE flow and token storage.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { activityLog } from './activityLog.js';

// ── Config ────────────────────────────────────────────────────────────────────

const FOOD_URL    = process.env.SWIGGY_FOOD_URL    ?? 'https://mcp.swiggy.com/food';
const IM_URL      = process.env.SWIGGY_IM_URL      ?? 'https://mcp.swiggy.com/im';
const DINEOUT_URL = process.env.SWIGGY_DINEOUT_URL ?? 'https://mcp.swiggy.com/dineout';
const AUTH_BASE   = 'https://mcp.swiggy.com';

export const SERVER_URLS: Record<string, string> = {
  food:    FOOD_URL,
  im:      IM_URL,
  dineout: DINEOUT_URL,
};

// ── Token storage ─────────────────────────────────────────────────────────────

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKEN_FILE = path.resolve(__dirname, '../../', process.env.TOKEN_FILE ?? '.tokens.json');

interface TokenStore {
  access_token:  string;
  refresh_token: string;
  expires_at:    number;   // Unix ms
  scope:         string;
  client_id:     string;
}

let _tokens: TokenStore | null = null;

function loadTokens(): TokenStore | null {
  if (_tokens) return _tokens;
  try {
    if (fs.existsSync(TOKEN_FILE)) {
      _tokens = JSON.parse(fs.readFileSync(TOKEN_FILE, 'utf-8'));
      return _tokens;
    }
  } catch {}
  return null;
}

function saveTokens(t: TokenStore): void {
  _tokens = t;
  try {
    fs.writeFileSync(TOKEN_FILE, JSON.stringify(t, null, 2), { mode: 0o600 });
  } catch (e) {
    console.error('[tokens] could not write token file:', e);
  }
}

function clearTokens(): void {
  _tokens = null;
  try { if (fs.existsSync(TOKEN_FILE)) fs.unlinkSync(TOKEN_FILE); } catch {}
}

export function getConnectionStatus(): {
  connected: boolean;
  expiresAt: number | null;
  scope: string | null;
  tokenPrefix: string | null;
} {
  const t = loadTokens();
  if (!t) return { connected: false, expiresAt: null, scope: null, tokenPrefix: null };
  return {
    connected:   Date.now() < t.expires_at,
    expiresAt:   t.expires_at,
    scope:       t.scope,
    tokenPrefix: t.access_token.slice(0, 10) + '…',
  };
}

// ── OAuth 2.1 + PKCE ──────────────────────────────────────────────────────────

interface PkceState {
  codeVerifier:  string;
  redirectUri:   string;
  createdAt:     number;
  clientId:      string;
}

const _pendingPkce = new Map<string, PkceState>();

/** Step 1: generate PKCE pair + build the /auth/authorize URL */
export async function beginOAuth(redirectUri: string): Promise<{ authUrl: string; state: string }> {
  // Dynamic Client Registration
  const clientId = await registerClient(redirectUri);

  const codeVerifier  = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  const state = crypto.randomBytes(16).toString('hex');

  _pendingPkce.set(state, { codeVerifier, redirectUri, createdAt: Date.now(), clientId });

  // Clean stale states older than 10 min
  for (const [s, v] of _pendingPkce.entries()) {
    if (Date.now() - v.createdAt > 600_000) _pendingPkce.delete(s);
  }

  const params = new URLSearchParams({
    response_type:         'code',
    client_id:             clientId,
    redirect_uri:          redirectUri,
    code_challenge:        codeChallenge,
    code_challenge_method: 'S256',
    state,
    scope:                 'mcp:tools mcp:resources mcp:prompts',
  });

  return { authUrl: `${AUTH_BASE}/auth/authorize?${params}`, state };
}

/** Dynamic Client Registration (RFC 7591) — Swiggy handles this transparently */
async function registerClient(redirectUri: string): Promise<string> {
  try {
    const res = await fetch(`${AUTH_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name:   'Runway-AI-Budget-Copilot',
        redirect_uris: [redirectUri],
        grant_types:   ['authorization_code', 'refresh_token'],
        response_types:['code'],
        scope:         'mcp:tools mcp:resources mcp:prompts',
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) {
      const data = await res.json() as { client_id: string };
      return data.client_id;
    }
  } catch {}
  // Fallback: use a fixed client_id; Swiggy accepts DCR transparently
  return 'runway-local-client';
}

/** Step 2: exchange authorization code for tokens (called from /auth/callback) */
export async function exchangeCode(code: string, state: string): Promise<{ ok: boolean; error?: string }> {
  const pkce = _pendingPkce.get(state);
  if (!pkce) return { ok: false, error: 'State expired or unknown' };
  _pendingPkce.delete(state);

  try {
    const res = await fetch(`${AUTH_BASE}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type:    'authorization_code',
        code,
        code_verifier: pkce.codeVerifier,
        redirect_uri:  pkce.redirectUri,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, error: `Token exchange failed (${res.status}): ${txt}` };
    }

    const data = await res.json() as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
      scope: string;
    };

    saveTokens({
      access_token:  data.access_token,
      refresh_token: data.refresh_token,
      expires_at:    Date.now() + data.expires_in * 1000,
      scope:         data.scope ?? 'mcp:tools',
      client_id:     pkce.clientId,
    });

    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Unknown error' };
  }
}

/** Proactive refresh before expiry */
async function refreshIfNeeded(): Promise<boolean> {
  const t = loadTokens();
  if (!t) return false;
  if (Date.now() < t.expires_at - 60_000) return true;  // still valid

  try {
    const res = await fetch(`${AUTH_BASE}/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant_type: 'refresh_token', refresh_token: t.refresh_token }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) { clearTokens(); return false; }

    const data = await res.json() as {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    };
    saveTokens({
      ...t,
      access_token:  data.access_token,
      refresh_token: data.refresh_token ?? t.refresh_token,
      expires_at:    Date.now() + data.expires_in * 1000,
    });
    return true;
  } catch {
    clearTokens();
    return false;
  }
}

export function logout(): void {
  clearTokens();
}

// ── readToolData helper ───────────────────────────────────────────────────────

/**
 * Extract data from an MCP tool response.
 * Always read structuredContent, never .content (that's the model-readable summary).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function readToolData<T = any>(result: any): T {
  if (result?.structuredContent !== undefined) return result.structuredContent as T;
  if (result?.result?.structuredContent !== undefined) return result.result.structuredContent as T;
  // Some older Swiggy endpoints return { success, data } directly
  if (result?.data !== undefined) return result.data as T;
  if (result?.success === false) {
    throw new Error(result?.error?.message ?? 'MCP tool call failed');
  }
  return result as T;
}

// ── JSON-RPC counter ──────────────────────────────────────────────────────────

let _rpcId = 1;

// ── Core callTool ─────────────────────────────────────────────────────────────

/**
 * Call a Swiggy MCP tool via JSON-RPC 2.0.
 *
 * @param server  - 'food' | 'im' | 'dineout'
 * @param tool    - tool name e.g. 'search_restaurants'
 * @param args    - tool arguments object
 * @param retries - number of retries for 429/5xx
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function callTool<T = any>(
  server: string,
  tool: string,
  args: Record<string, unknown> = {},
  retries = 2,
): Promise<T> {
  const baseUrl = SERVER_URLS[server];
  if (!baseUrl) throw new Error(`Unknown MCP server: ${server}`);

  const authenticated = await refreshIfNeeded();
  const tokens = loadTokens();
  if (!authenticated || !tokens) {
    throw new McpAuthError(`Not connected to Swiggy. Please login first.`);
  }

  const id = _rpcId++;
  const body = JSON.stringify({
    jsonrpc: '2.0',
    method:  'tools/call',
    params:  { name: tool, arguments: args },
    id,
  });

  const start = Date.now();
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) {
      const backoff = Math.min(1000 * 2 ** attempt, 10_000);
      await new Promise(r => setTimeout(r, backoff));
    }

    try {
      const res = await fetch(baseUrl, {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Accept':        'application/json, text/event-stream',
          'Authorization': `Bearer ${tokens.access_token}`,
        },
        body,
        signal: AbortSignal.timeout(30_000),
      });

      const duration = Date.now() - start;

      if (res.status === 401) {
        clearTokens();
        activityLog.push({ tool: `${server}/${tool}`, duration, success: false, error: '401 Unauthorized' });
        throw new McpAuthError('Session expired. Please reconnect your Swiggy account.');
      }

      if (res.status === 429) {
        const retryAfter = Number(res.headers.get('Retry-After') ?? 2);
        activityLog.push({ tool: `${server}/${tool}`, duration, success: false, error: '429 Rate limited' });
        if (attempt < retries) {
          await new Promise(r => setTimeout(r, retryAfter * 1000));
          continue;
        }
        throw new Error('Rate limited by Swiggy. Try again in a moment.');
      }

      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        lastError = new Error(`${server}/${tool} → HTTP ${res.status}: ${txt}`);
        activityLog.push({ tool: `${server}/${tool}`, duration, success: false, error: lastError.message });
        if (res.status >= 500 && attempt < retries) continue;
        throw lastError;
      }

      // Handle Streamable HTTP (SSE) or plain JSON
      const contentType = res.headers.get('content-type') ?? '';
      let rpcResponse: { result?: unknown; error?: { code: number; message: string } };

      if (contentType.includes('text/event-stream')) {
        rpcResponse = await parseSSEResponse(res);
      } else {
        rpcResponse = await res.json();
      }

      if (rpcResponse.error) {
        const { code, message } = rpcResponse.error;
        const err = new McpToolError(message, code);
        activityLog.push({ tool: `${server}/${tool}`, duration, success: false, error: message });
        throw err;
      }

      activityLog.push({ tool: `${server}/${tool}`, duration, success: true });
      return readToolData<T>(rpcResponse.result);

    } catch (e) {
      if (e instanceof McpAuthError || e instanceof McpToolError) throw e;
      lastError = e instanceof Error ? e : new Error(String(e));
      if (attempt >= retries) throw lastError;
    }
  }

  throw lastError ?? new Error('MCP call failed');
}

/** Parse SSE stream and return the last JSON-RPC result message */
async function parseSSEResponse(res: Response): Promise<{ result?: unknown; error?: { code: number; message: string } }> {
  const text = await res.text();
  const lines = text.split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim();
    if (line.startsWith('data: ')) {
      try {
        return JSON.parse(line.slice(6));
      } catch {}
    }
  }
  return {};
}

// ── Error classes ─────────────────────────────────────────────────────────────

export class McpAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'McpAuthError';
  }
}

export class McpToolError extends Error {
  code: number;
  constructor(message: string, code: number) {
    super(message);
    this.name = 'McpToolError';
    this.code = code;
  }
}
