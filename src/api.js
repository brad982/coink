/**
 * Coink — API Client
 * Wraps all backend calls with automatic token refresh on 401.
 * Access token is stored in memory (never localStorage) for security.
 */

let _token = null;

export function setToken(t)  { _token = t; }
export function clearToken() { _token = null; }
export function getToken()   { return _token; }

// ─── Core fetch wrapper ───────────────────────────────────────────────────────
async function req(method, path, body, retry = true) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include', // send httpOnly refresh-token cookie automatically
  };
  if (_token) opts.headers['Authorization'] = `Bearer ${_token}`;
  if (body !== undefined) opts.body = JSON.stringify(body);

  let res = await fetch(`/api${path}`, opts);

  // Auto-refresh on 401 (once)
  if (res.status === 401 && retry && path !== '/auth/login' && path !== '/auth/refresh') {
    const refreshed = await silentRefresh();
    if (refreshed) {
      opts.headers['Authorization'] = `Bearer ${_token}`;
      res = await fetch(`/api${path}`, opts);
    }
  }

  if (!res.ok) {
    const payload = await res.json().catch(() => ({}));
    const message = payload.error || `HTTP ${res.status}`;
    throw new Error(message);
  }

  return res.json();
}

// ─── Silent refresh (called internally) ──────────────────────────────────────
async function silentRefresh() {
  try {
    const data = await req('POST', '/auth/refresh', undefined, false);
    setToken(data.accessToken);
    return data;
  } catch {
    clearToken();
    return null;
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────
const api = {
  // Raw methods
  get:  (path)        => req('GET',    path),
  post: (path, body)  => req('POST',   path, body),
  put:  (path, body)  => req('PUT',    path, body),
  del:  (path)        => req('DELETE', path),

  // ── Auth ──────────────────────────────────────────────────────────────────
  /** Login with email/password — stores access token internally */
  login: async (email, password) => {
    const data = await req('POST', '/auth/login', { email, password }, false);
    setToken(data.accessToken);
    return data; // { accessToken, user }
  },

  /** Try to restore session from httpOnly refresh cookie */
  refresh: async () => {
    const data = await silentRefresh();
    return data; // { accessToken, user } or null
  },

  /** Logout — revokes refresh token on server + clears local token */
  logout: async () => {
    await req('POST', '/auth/logout').catch(() => {});
    clearToken();
  },

  // ── Family ────────────────────────────────────────────────────────────────
  getFamily: () => req('GET', '/users/family'),

  // ── Accounts ─────────────────────────────────────────────────────────────
  getAccount: (childId) => req('GET', `/accounts/${childId}`),
  topup:      (childId, amount) => req('POST', `/accounts/${childId}/topup`, { amount }),

  // ── Transactions ──────────────────────────────────────────────────────────
  getTransactions: (childId) => {
    const qs = childId ? `?childId=${childId}` : '';
    return req('GET', `/transactions${qs}`);
  },

  // ── Chores ────────────────────────────────────────────────────────────────
  getChores:      (childId) => {
    const qs = childId ? `?childId=${childId}` : '';
    return req('GET', `/chores${qs}`);
  },
  createChore:    (data)  => req('POST',   '/chores',            data),
  deleteChore:    (id)    => req('DELETE', `/chores/${id}`),
  completeChore:  (id)    => req('PUT',    `/chores/${id}/complete`),
  approveChore:   (id)    => req('PUT',    `/chores/${id}/approve`),
  rejectChore:    (id)    => req('PUT',    `/chores/${id}/reject`),
  resetChore:     (id)    => req('PUT',    `/chores/${id}/reset`),

  // ── Goals ─────────────────────────────────────────────────────────────────
  getGoals:    (childId) => {
    const qs = childId ? `?childId=${childId}` : '';
    return req('GET', `/goals${qs}`);
  },
  createGoal:  (data) => req('POST',   '/goals',        data),
  updateGoal:  (id, data) => req('PUT', `/goals/${id}`, data),
  deleteGoal:  (id)   => req('DELETE', `/goals/${id}`),
};

export default api;
