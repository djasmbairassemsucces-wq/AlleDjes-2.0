'use strict';
/* ───────── Outils ───────── */
const CFG = window.ALLEDJES;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function ago(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'à l’instant';
  if (s < 3600) return Math.floor(s / 60) + ' min';
  if (s < 86400) return Math.floor(s / 3600) + ' h';
  if (s < 604800) return Math.floor(s / 86400) + ' j';
  return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
function toast(msg, bad) {
  let t = $('#toast');
  t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : '');
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.className = 'toast'), 3200);
}
const ICONS = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10', play: 'M8 5v14l11-7z', plus: 'M12 5v14M5 12h14',
  users: 'M16 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 20v-1a4 4 0 00-3-3.9M16 4.1a3.5 3.5 0 010 6.8',
  compass: 'M12 21a9 9 0 100-18 9 9 0 000 18zM15.5 8.5l-2 5-5 2 2-5z',
  msg: 'M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z', user: 'M20 21v-1a5 5 0 00-5-5H9a5 5 0 00-5 5v1M12 11a4 4 0 100-8 4 4 0 000 8z',
  heart: 'M12 21s-8-5.3-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.7-8 11-8 11z', flag: 'M5 21V4M5 4h12l-2 4 2 4H5',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', camera: 'M4 8h3l2-3h6l2 3h3v12H4zM12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
  video: 'M3 7h12v10H3zM15 11l6-3v8l-6-3', mic: 'M12 15a3 3 0 003-3V6a3 3 0 00-6 0v6a3 3 0 003 3zM5 11a7 7 0 0014 0M12 18v3',
  image: 'M4 5h16v14H4zM8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM4 17l5-5 4 4 3-3 4 4',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z', send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
  x: 'M6 6l12 12M18 6L6 18', check: 'M5 12l5 5L20 7', download: 'M12 4v12M7 11l5 5 5-5M5 20h14', search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-4.3-4.3',
  flip: 'M3 12a9 9 0 0115-6.7L21 8M21 4v4h-4M21 12a9 9 0 01-15 6.7L3 16M3 20v-4h4', type: 'M5 6V4h14v2M12 4v16M9 20h6',
  smile: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8 14s1.5 2 4 2 4-2 4-2M9 9.5h.01M15 9.5h.01', pen: 'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3', sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  sparkle: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', book: 'M4 5a2 2 0 012-2h13v17H6a2 2 0 00-2 2zM4 19a2 2 0 012-2h13',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  block: 'M12 21a9 9 0 100-18 9 9 0 000 18zM5.6 5.6l12.8 12.8', back: 'M15 5l-7 7 7 7', stop: 'M6 6h12v12H6z', gal: 'M3 5h18v14H3zM3 15l5-5 5 5 3-3 5 5',
};
const ic = (n, s = 22) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n] || ''}"/></svg>`;

/* ───────── Session Nhost (connexion Google) ───────── */
const AUTH = `https://${CFG.subdomain}.auth.${CFG.region}.nhost.run/v1`;
const GQL = `https://${CFG.subdomain}.graphql.${CFG.region}.nhost.run/v1`;
const API = String(CFG.workerUrl || '').replace(/\/$/, '');
const Sess = { at: null, exp: 0, uid: null, rt: null };
try { Sess.rt = localStorage.getItem('al_rt'); } catch {}
let _refreshing = null;
function claims(jwt) { try { const p = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return p['https://hasura.io/jwt/claims'] || {}; } catch { return {}; } }
function saveRt(v) { Sess.rt = v; try { v ? localStorage.setItem('al_rt', v) : localStorage.removeItem('al_rt'); } catch {} }
function setSession(s) {
  Sess.at = s.accessToken; Sess.exp = Date.now() + (s.accessTokenExpiresIn || 900) * 1000;
  Sess.uid = (s.user && s.user.id) || claims(s.accessToken)['x-hasura-user-id'] || null;
  if (s.refreshToken) saveRt(s.refreshToken);
}
function clearSession() { Sess.at = null; Sess.exp = 0; Sess.uid = null; saveRt(null); }
function refreshSession() {
  if (!Sess.rt) return Promise.resolve(false);
  if (_refreshing) return _refreshing;
  _refreshing = (async () => {
    try {
      const r = await fetch(AUTH + '/token', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken: Sess.rt }) });
      if (!r.ok) { if (r.status === 400 || r.status === 401) clearSession(); return false; }
      const j = await r.json(); setSession(j.session || j); return !!Sess.at;
    } catch { return false; } finally { _refreshing = null; }
  })();
  return _refreshing;
}
async function accessToken() {
  if (!Sess.at || Date.now() > Sess.exp - 30000) await refreshSession();
  return Sess.at;
}
function loginGoogle() {
  const back = location.origin + location.pathname;
  location.href = `${AUTH}/signin/provider/google?redirectTo=${encodeURIComponent(back)}`;
}
async function logout() {
  try { if (Sess.rt) await fetch(AUTH + '/signout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken: Sess.rt, all: false }) }); } catch {}
  clearSession(); location.hash = ''; location.reload();
}

/* ───────── GraphQL ───────── */
function niceError(m) {
  m = String(m || '');
  if (/profiles_username_uq|username/i.test(m) && /uniq|duplicate/i.test(m)) return 'Ce pseudo est déjà pris.';
  if (/friendships_pair_uq|Uniqueness/i.test(m)) return 'Une demande existe déjà avec cette personne.';
  if (/JWT|Malformed|expired/i.test(m)) return 'Session expirée, reconnecte-toi.';
  if (/réservé aux 15/i.test(m)) return 'Allédjes est réservé aux 15–25 ans.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Pas de connexion internet.';
  return m;
}
async function gql(query, variables = {}, retry = true) {
  const t = await accessToken();
  if (!t) throw new Error('Session expirée, reconnecte-toi.');
  let r;
  try { r = await fetch(GQL, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t }, body: JSON.stringify({ query, variables }) }); }
  catch { throw new Error('Pas de connexion internet.'); }
  const j = await r.json().catch(() => ({}));
  if (j.errors && j.errors.length) {
    const m = j.errors[0].message || '';
    if (retry && /JWT|expired/i.test(m)) { Sess.exp = 0; return gql(query, variables, false); }
    throw new Error(niceError(m));
  }
  return j.data;
}

/* ───────── Médias (Worker + R2) ───────── */
const mediaUrl = (key, dl) => API + '/m/' + key + (dl ? '?dl=1' : '');
async function apiFetch(path, opt = {}) {
  const t = await accessToken();
  const r = await fetch(API + path, { ...opt, headers: { ...(opt.headers || {}), authorization: 'Bearer ' + t } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Erreur ' + r.status);
  return j;
}
async function uploadFile(blob, kind, onProgress) {
  const t = await accessToken();
  const type = (blob.type || '').split(';')[0] || 'application/octet-stream';
  return new Promise((ok, ko) => {
    const x = new XMLHttpRequest();
    x.open('POST', `${API}/upload?kind=${kind}`);
    x.setRequestHeader('Authorization', 'Bearer ' + t);
    x.setRequestHeader('Content-Type', type);
    x.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
    x.onerror = () => ko(new Error('Envoi impossible : vérifie ta connexion.'));
    x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} x.status === 201 ? ok(j.key) : ko(new Error(j.error || 'Envoi refusé (' + x.status + ')')); };
    x.send(blob);
  });
}
const deleteMedia = (key) => apiFetch('/m/' + key, { method: 'DELETE' }).catch(() => {});

/* Réduit une photo (max 1600 px) avant envoi pour économiser l'espace et les données */
async function shrinkImage(file, max = 1600) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.size < 1.5e6 && file.type === 'image/jpeg') return file;
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
    return b || file;
  } catch { return file; }
}
