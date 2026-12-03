/* First-party estimates. Admin sessions and browser privacy opt-outs remain excluded. */
(() => {
  'use strict';
  const ID_KEY = 'kwp.analytics.visitor.v1', PREF_KEY = 'kwp.analytics.enabled.v1';
  const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
  const pages = new Set(['/', '/layanan', '/detail-proyek', '/karier', '/detail-lowongan']);
  let enabled = true, sessionId = null, storage = 'memory', state = 'idle';
  try { enabled = localStorage.getItem(PREF_KEY) !== '0'; } catch { /* Memory-only fallback. */ }
  const browserOptOut = () => navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  const allowed = () => enabled && !browserOptOut() && /^https?:$/.test(location.protocol);
  function update(value) {
    state = value;
    dispatchEvent(new CustomEvent('kwp:analytics:status', {detail: {state, storage}}));
  }
  function uuid() {
    try {
      if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
      if (typeof crypto.getRandomValues !== 'function') return null;
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
      const hex = [...bytes].map(value => value.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
    } catch { return null; }
  }
  function visitor() {
    if (!allowed()) return null;
    if (sessionId) return sessionId;
    try {
      const saved = JSON.parse(localStorage.getItem(ID_KEY) || 'null');
      if (saved && saved.expires > Date.now() && UUID.test(saved.id)) {
        storage = 'persistent'; return sessionId = saved.id;
      }
    } catch { /* Continue with an ephemeral ID if storage is unavailable. */ }
    sessionId = uuid();
    if (!sessionId) { update('unsupported'); return null; }
    try {
      localStorage.setItem(ID_KEY, JSON.stringify({id:sessionId, expires:Date.now() + 90 * 86400000}));
      storage = 'persistent';
    } catch { storage = 'memory'; }
    return sessionId;
  }
  const path = () => {
    const raw = location.pathname.replace(/\/+$/, '').replace(/\.html$/, '');
    return !raw || raw === '/index' ? '/' : raw;
  };
  const target = () => path() === '/detail-proyek' ? String(window.KWP_CURRENT_PROJECT || '')
    : path() === '/detail-lowongan' ? String(window.KWP_CURRENT_JOB || '') : '';
  async function transmit(payload, attempt = 0) {
    if (!allowed()) { update('privacy_disabled'); return; }
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 4000);
    let retry = false;
    try {
      const response = await fetch('/api/public/statistik', {
        method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'},
        body:JSON.stringify(payload), ...(attempt === 0 ? {keepalive:true} : {}), signal:controller.signal
      });
      if (!response.ok) {
        retry = response.status >= 500;
        if (!retry) { update('failed'); return; }
      } else {
        const result = await response.json();
        if (!result.ok) { update('failed'); return; }
        update(result.excluded ? 'admin_excluded' : 'recorded'); return;
      }
    } catch { retry = true; }
    finally { clearTimeout(timeout); }
    if (retry && attempt < 2) {
      update('retrying');
      // Retry with the same ID, so a lost response cannot double the event.
      setTimeout(() => transmit(payload, attempt + 1), (attempt + 1) * 1000);
    } else update('failed');
  }
  function send(kind) {
    if (!['page_view', 'whatsapp_click', 'pdf_download'].includes(kind) || !pages.has(path())) return Promise.resolve();
    if (!allowed()) { update('privacy_disabled'); return Promise.resolve(); }
    const visitorId = visitor(), id = uuid();
    if (!visitorId || !id) { update('unsupported'); return Promise.resolve(); }
    const targetId = target();
    if (['/detail-proyek', '/detail-lowongan'].includes(path()) && !targetId) return Promise.resolve();
    return transmit({id, visitor_id:visitorId, jenis:kind, halaman:path(), target_id:targetId});
  }
  async function diagnose() {
    let storageAvailable = false;
    try { const key = 'kwp.analytics.check'; localStorage.setItem(key, '1'); localStorage.removeItem(key); storageAvailable = true; } catch {}
    const info = {state, enabled, browserOptOut:browserOptOut(), storageAvailable,
      secureIdAvailable:Boolean(crypto.randomUUID || crypto.getRandomValues), adminExcluded:null};
    const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 4000);
    try {
      // Read-only check. Never insert test events or inflate visitor totals.
      const response = await fetch('/api/public/statistik/status', {cache:'no-store', credentials:'same-origin', signal:controller.signal});
      if (!response.ok) throw new Error('unavailable');
      const result = await response.json(); info.adminExcluded = result.admin_excluded === true;
    } catch { info.connectionUnavailable = true; }
    finally { clearTimeout(timeout); }
    return info;
  }
  function preference() {
    const status = document.querySelector('#analytics-preference-status'), button = document.querySelector('#analytics-preference-toggle');
    if (!status || !button) return;
    status.textContent = browserOptOut() ? 'Pencatatan statistik dinonaktifkan mengikuti preferensi privasi browser Anda.'
      : enabled ? 'Pencatatan statistik aktivitas: aktif.'
      : 'Pencatatan statistik aktivitas: nonaktif. Penghentian berlaku untuk aktivitas berikutnya.';
    button.textContent = enabled ? 'Nonaktifkan statistik' : 'Aktifkan statistik'; button.disabled = browserOptOut();
  }
  document.querySelector('#analytics-preference-toggle')?.addEventListener('click', () => {
    enabled = !enabled;
    try { localStorage.setItem(PREF_KEY, enabled ? '1' : '0'); if (!enabled) localStorage.removeItem(ID_KEY); } catch {}
    sessionId = null; storage = 'memory'; update(enabled ? 'idle' : 'privacy_disabled'); preference();
  });
  preference();
  window.KWPAnalytics = Object.freeze({track:send, enabled:allowed, diagnose, status:() => ({state, storage})});
  document.addEventListener('click', event => {
    if (event.target.closest('[data-contact]')) send('whatsapp_click');
    if (event.target.closest('[data-download-profile]')) send('pdf_download');
  });
  Promise.allSettled([window.KWP_CMS_READY, window.KWP_CAREERS_READY]).then(() => send('page_view'));
  addEventListener('pageshow', event => { if (event.persisted) send('page_view'); });
})();
