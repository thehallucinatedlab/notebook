/**
 * auth.js — Device-based authentication.
 * Computes a device fingerprint hash and checks against registered devices.
 * No login, no PAT, no passwords. Seamless admin detection.
 */
window.NBAuth = (() => {
  let isAdmin = false;

  async function init() {
    try {
      const deviceId = await getDeviceId();
      const devices = await fetch('devices.json').then(r => r.json());
      isAdmin = devices.devices.some(d => d.id === deviceId);
    } catch (e) {
      console.warn('Auth check failed:', e);
      isAdmin = false;
    }

    if (isAdmin) {
      document.body.classList.add('admin-mode');
    }
  }

  function isAdminUser() {
    return isAdmin;
  }

  function logout() {
    isAdmin = false;
    document.body.classList.remove('admin-mode');
  }

  async function getDeviceId() {
    const fingerprint = [
      navigator.userAgent,
      navigator.platform,
      screen.width + 'x' + screen.height,
      screen.colorDepth,
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      navigator.languages.join(','),
      navigator.hardwareConcurrency,
      navigator.deviceMemory || 'unknown'
    ].join('|||');

    const msgBuffer = new TextEncoder().encode(fingerprint);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // Keep apiCall for admin.js spark/artifact editing via GitHub API
  async function apiCall(method, path, body) {
    const token = localStorage.getItem('nb_token');
    if (!token) throw new Error('No token found');
    const opts = { method, headers: { 'Authorization': 'token ' + token, 'Accept': 'application/vnd.github.v3+json' } };
    if (body) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    const res = await fetch('https://api.github.com' + path, opts);
    if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.message || 'API error ' + res.status); }
    return res.json();
  }

  return { init, isAdminUser, logout, apiCall };
})();
