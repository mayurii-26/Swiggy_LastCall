/**
 * auth.ts — OAuth 2.1 + PKCE routes
 *
 * GET  /auth/connect          → begin OAuth, redirect user to Swiggy consent page
 * GET  /auth/callback         → Swiggy redirects here with code + state
 * POST /auth/logout           → clear tokens
 * GET  /auth/status           → connection status (no tokens in response)
 */

import { Router, Request, Response } from 'express';
import { beginOAuth, exchangeCode, getConnectionStatus, logout } from '../mcpClient.js';
import { clearAddressCache } from '../addressCache.js';

export const authRouter = Router();

authRouter.get('/connect', async (req: Request, res: Response) => {
  const redirectUri = process.env.SWIGGY_REDIRECT_URI ?? `http://localhost:${process.env.PORT ?? 3001}/auth/callback`;
  try {
    const { authUrl, state } = await beginOAuth(redirectUri);
    // Keep state in a short-lived cookie so the callback can verify it
    res.cookie('oauth_state', state, { httpOnly: true, maxAge: 600_000, sameSite: 'lax' });
    res.redirect(authUrl);
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : 'OAuth init failed' });
  }
});

authRouter.get('/callback', async (req: Request, res: Response) => {
  const { code, state, error } = req.query as Record<string, string>;

  if (error) {
    return res.send(callbackHtml('error', `Swiggy denied access: ${error}`));
  }
  if (!code || !state) {
    return res.send(callbackHtml('error', 'Missing code or state in callback'));
  }

  const result = await exchangeCode(code, state);
  if (!result.ok) {
    return res.send(callbackHtml('error', result.error ?? 'Token exchange failed'));
  }

  clearAddressCache(); // force fresh address fetch after login
  return res.send(callbackHtml('success', 'Connected! You can close this window.'));
});

authRouter.post('/logout', (_req: Request, res: Response) => {
  logout();
  clearAddressCache();
  res.json({ ok: true });
});

authRouter.get('/status', (_req: Request, res: Response) => {
  res.json(getConnectionStatus());
});

function callbackHtml(status: 'success' | 'error', message: string): string {
  const color = status === 'success' ? '#22c55e' : '#ef4444';
  const emoji = status === 'success' ? '✅' : '❌';
  return `<!DOCTYPE html>
<html>
<head><title>Runway — Swiggy Connect</title>
<meta charset="utf-8"/>
<style>
  body { font-family: sans-serif; background:#FFF7F0; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; }
  .card { background:white; border-radius:1.5rem; padding:2.5rem 3rem; box-shadow:0 4px 32px rgba(0,0,0,.08); text-align:center; max-width:400px; }
  h2 { color:${color}; margin:0 0 .75rem; font-size:1.5rem; }
  p  { color:#5E5A54; margin:0 0 1.5rem; }
  button { background:#FC8019; color:white; border:none; border-radius:1rem; padding:.75rem 2rem; font-size:1rem; font-weight:700; cursor:pointer; }
</style>
</head>
<body>
<div class="card">
  <div style="font-size:3rem">${emoji}</div>
  <h2>${status === 'success' ? 'Connected!' : 'Connection failed'}</h2>
  <p>${message}</p>
  <button onclick="window.close();if(window.opener){window.opener.postMessage({type:'SWIGGY_AUTH_${status.toUpperCase()}'},'*');}">Close window</button>
</div>
<script>
  if(window.opener){
    window.opener.postMessage({type:'SWIGGY_AUTH_${status.toUpperCase()}'},'*');
  }
  setTimeout(()=>window.close(), 3000);
</script>
</body>
</html>`;
}
