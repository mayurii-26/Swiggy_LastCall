/**
 * api.js — shared fetch wrapper for the Runway Express server.
 *
 * All service calls go through apiFetch().
 * If USE_MOCK is true (server setting) OR the server is unreachable OR
 * the call returns needsLogin=true, the service layer catches that and
 * falls back to mock data, setting a "usingMock" flag in the response.
 */

export const SERVER_BASE = 'http://localhost:3001';

/**
 * Wraps fetch with timeout, JSON parsing, and consistent error shape.
 * Returns { data, ok, status, needsLogin }.
 */
export async function apiFetch(path, options = {}) {
  const url = `${SERVER_BASE}${path}`;
  try {
    const res = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
      signal: AbortSignal.timeout(10_000),
    });
    const data = await res.json().catch(() => ({}));
    return {
      ok:         res.ok,
      status:     res.status,
      needsLogin: data?.needsLogin === true,
      data,
    };
  } catch {
    // Server unreachable — signal caller to use mock
    return { ok: false, status: 0, needsLogin: false, data: null, unreachable: true };
  }
}

/** Fetch server demo settings (safeDemoMode, useMock) */
export async function getServerSettings() {
  const { data, ok } = await apiFetch('/api/demo/settings');
  if (!ok) return { useMock: true, safeDemoMode: true };
  return data;
}

export async function setUseMock(enabled) {
  return apiFetch('/api/demo/use-mock', {
    method: 'POST', body: JSON.stringify({ enabled }),
  });
}

export async function setSafeDemoMode(enabled) {
  return apiFetch('/api/demo/safe-mode', {
    method: 'POST', body: JSON.stringify({ enabled }),
  });
}

export async function getAuthStatus() {
  const { data, ok } = await apiFetch('/auth/status');
  if (!ok) return { connected: false };
  return data;
}

export async function fetchActivityLog() {
  const { data, ok } = await apiFetch('/api/activity');
  if (!ok) return [];
  return Array.isArray(data) ? data : [];
}

export async function clearActivityLog() {
  return apiFetch('/api/activity', { method: 'DELETE' });
}

export function openOAuthWindow(onSuccess) {
  const popup = window.open(
    `${SERVER_BASE}/auth/connect`,
    'swiggy_auth',
    'width=480,height=640,left=200,top=100'
  );

  const handler = (event) => {
    if (event.data?.type === 'SWIGGY_AUTH_SUCCESS') {
      window.removeEventListener('message', handler);
      popup?.close();
      onSuccess?.();
    }
    if (event.data?.type === 'SWIGGY_AUTH_ERROR') {
      window.removeEventListener('message', handler);
      popup?.close();
    }
  };

  window.addEventListener('message', handler);

  // Poll for popup closure as a fallback
  const poll = setInterval(() => {
    if (popup?.closed) {
      clearInterval(poll);
      window.removeEventListener('message', handler);
      onSuccess?.(); // re-check status
    }
  }, 500);
}
