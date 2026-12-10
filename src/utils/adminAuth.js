const ADMIN_TOKEN_KEY = 'kg2_admin_token';

export function getAdminToken() {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminToken(token) {
  try {
    if (token && token !== 'open') {
      localStorage.setItem(ADMIN_TOKEN_KEY, token);
    }
  } catch {}
}

export function clearAdminToken() {
  try {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {}
}

export function getAdminHeaders(extra = {}) {
  const token = getAdminToken();
  return token ? { ...extra, 'x-admin-token': token } : { ...extra };
}

export function adminFetch(url, options = {}) {
  const headers = getAdminHeaders(options.headers || {});
  return fetch(url, { ...options, headers });
}
