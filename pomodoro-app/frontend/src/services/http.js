// http.js — API wrapper with JWT auto-inject and refresh logic
const BASE = 'http://localhost:8001';

function getTokens() {
  try {
    return JSON.parse(localStorage.getItem('pomodoro_tokens') || '{}');
  } catch { return {}; }
}

function saveTokens(tokens) {
  localStorage.setItem('pomodoro_tokens', JSON.stringify(tokens));
}

async function refreshAccessToken() {
  const { refresh_token } = getTokens();
  if (!refresh_token) throw new Error('No refresh token');
  const r = await fetch(`${BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token }),
  });
  if (!r.ok) throw new Error('Refresh failed');
  const data = await r.json();
  saveTokens(data);
  return data.access_token;
}

async function request(method, path, body = null, retry = true) {
  const { access_token } = getTokens();
  const headers = { 'Content-Type': 'application/json' };
  if (access_token) headers['Authorization'] = `Bearer ${access_token}`;

  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  let resp = await fetch(`${BASE}${path}`, opts);

  if (resp.status === 401 && retry) {
    try {
      const newToken = await refreshAccessToken();
      headers['Authorization'] = `Bearer ${newToken}`;
      resp = await fetch(`${BASE}${path}`, { ...opts, headers });
    } catch {
      saveTokens({});
      window.location.hash = '/login';
      throw new Error('Session expired');
    }
  }

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ detail: 'Unknown error' }));
    throw new Error(err.detail || `HTTP ${resp.status}`);
  }

  if (resp.status === 204) return null;
  return resp.json();
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),

  // Auth-specific (uses form data for OAuth2 login)
  async login(username, password) {
    const form = new URLSearchParams({ username, password });
    const resp = await fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    if (!resp.ok) {
      const err = await resp.json().catch(() => ({}));
      throw new Error(err.detail || 'Login failed');
    }
    const tokens = await resp.json();
    saveTokens(tokens);
    return tokens;
  },

  logout() {
    saveTokens({});
  },

  isLoggedIn() {
    return !!getTokens().access_token;
  },

  // CSV download
  async downloadCSV(days = 30) {
    const { access_token } = getTokens();
    const resp = await fetch(`${BASE}/pomodoro/export/csv?days=${days}`, {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!resp.ok) throw new Error('Export failed');
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pomodoro_export_${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
