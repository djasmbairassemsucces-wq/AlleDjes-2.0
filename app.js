'use strict';
/* ═══════════ Allédjes 2.0 — application (partie 1 : démarrage, navigation, fil, shorts, création) ═══════════ */
const TALENTS = [['video', 'Vidéo', '🎬'], ['photo', 'Photo', '📸'], ['design', 'Design', '🎨'], ['code', 'Code', '💻'], ['musique', 'Musique', '🎤'], ['ecriture', 'Écriture', '✍️'], ['danse', 'Danse', '💃'], ['autre', 'Autre', '✨']];
const talentLabel = (id) => { const t = TALENTS.find((x) => x[0] === id); return t ? t[2] + ' ' + t[1] : id; };
let me = null; let blocked = []; let installEvt = null; let timers = [];
const view = () => $('#view');
const ACT = {};
const avatar = (u, cls = '') => {
  const n = (u && (u.display_name || u.username)) || '?';
  return `<span class="av ${cls}">${u && u.avatar_key ? `<img src="${esc(mediaUrl(u.avatar_key))}" alt="" loading="lazy">` : esc(n.charAt(0).toUpperCase())}</span>`;
};
const nameOf = (u) => (u && (u.display_name || u.username)) || 'Membre';
const sleepTimers = () => { timers.forEach(clearInterval); timers = []; };
const loading = (t = 'Chargement…') => `<p class="muted center pad">${esc(t)}</p>`;
const errBox = (e) => `<div class="card"><p class="muted">⚠️ ${esc(e.message || e)}</p><button class="btn ghost" data-act="reload">Réessayer</button></div>`;
ACT.reload = () => route();

/* ───────── Fenêtre (sheet) ───────── */
function openSheet(html, cls = '') {
  $('#sheetbody').innerHTML = html; $('.sheet').className = 'sheet ' + cls; $('#sheetwrap').hidden = false; document.body.classList.add('lock');
  return $('#sheetbody');
}
function closeSheet() { $('#sheetwrap').hidden = true; $('#sheetbody').innerHTML = ''; document.body.classList.remove('lock'); }
ACT.close = closeSheet;
$('#sheetwrap').addEventListener('click', (e) => { if (e.target.classList.contains('scrim')) closeSheet(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#sheetwrap').hidden) closeSheet(); });

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const fn = ACT[t.dataset.act]; if (!fn) return;
  try { await fn(t, e); } catch (err) { toast(err.message || 'Erreur', 1); }
});

/* ───────── Démarrage ───────── */
const configured = () => CFG && CFG.subdomain && !/VOTRE/i.test(CFG.subdomain + CFG.workerUrl);
function show(id) { ['landing', 'shell', 'boot'].forEach((i) => ($('#' + i).hidden = i !== id)); }
async function boot() {
  if (!configured()) { show('landing'); $('#land-msg').innerHTML = '⚙️ Ouvre <b>js/config.js</b> et renseigne ton sous-domaine Nhost et l’adresse de ton Worker.'; return; }
  const q = new URLSearchParams(location.search);
  if (q.get('refreshToken')) { saveRt(q.get('refreshToken')); history.replaceState(null, '', location.pathname + location.hash); }
  if (q.get('error')) { history.replaceState(null, '', location.pathname); $('#land-msg').textContent = 'Connexion refusée : ' + (q.get('errorDescription') || q.get('error')); }
  if (!Sess.rt) { show('landing'); return; }
  show('boot');
  const ok = await refreshSession();
  if (!ok) {
    if (Sess.rt) { $('#boot').innerHTML = '<div class="center pad"><p>Pas de connexion internet.</p><button class="btn" onclick="location.reload()">Réessayer</button></div>'; return; }
    show('landing'); return;
  }
  try { await startApp(); } catch (e) { $('#boot').innerHTML = `<div class="center pad"><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Réessayer</button> <button class="btn ghost" onclick="logout()">Se déconnecter</button></div>`; show('boot'); }
}
async function startApp() {
  const d = await gql(`query($id:uuid!){profiles_by_pk(id:$id){id username display_name bio avatar_key cover_key talents}}`, { id: Sess.uid });
  if (!d.profiles_by_pk) { show('landing'); return onboarding(); }
  me = d.profiles_by_pk;
  const b = await gql(`query{blocks{blocked_id}}`); blocked = b.blocks.map((x) => x.blocked_id);
  show('shell'); paintHeader(); refreshBadge();
  timers.push(setInterval(() => { if (!document.hidden) refreshBadge(); }, 30000));
  if (!location.hash) location.hash = '#/home'; else route();
}
function paintHeader() { $('#hd-av').innerHTML = avatar(me); }
async function refreshBadge() {
  try {
    const d = await gql(`query($me:uuid!){messages_aggregate(where:{receiver_id:{_eq:$me},read_at:{_is_null:true}}){aggregate{count}} friendships_aggregate(where:{addressee_id:{_eq:$me},status:{_eq:"pending"}}){aggregate{count}}}`, { me: me.id });
    const m = d.messages_aggregate.aggregate.count, f = d.friendships_aggregate.aggregate.count;
    const b = $('#hd-badge'); b.textContent = m > 9 ? '9+' : m; b.hidden = !m;
    const fb = $('#tb-friends-badge'); fb.textContent = f; fb.hidden = !f;
  } catch {}
}

/* ───────── Inscription (premier passage) ───────── */
function onboarding() {
  const maxD = new Date(); maxD.setFullYear(maxD.getFullYear() - 15);
  const o = el(`<div class="onb"><div class="card wide"><h2>Bienvenue sur Allédjes 👋</h2><p class="muted">Dernière étape : crée ton profil. Allédjes est réservé aux 15–25 ans.</p>
    <label>Pseudo<input class="field" id="o-user" maxlength="20" placeholder="ex. awa_visuals" autocapitalize="none" autocomplete="off"></label><small class="muted">3 à 20 caractères : lettres minuscules, chiffres et _</small>
    <label>Nom affiché<input class="field" id="o-name" maxlength="40" placeholder="Ton prénom ou un surnom"></label>
    <label>Date de naissance<input class="field" id="o-birth" type="date" max="${maxD.toISOString().slice(0, 10)}"></label><small class="muted">Elle sert uniquement à vérifier ton âge et n’est jamais visible par les autres.</small>
    <p class="lbl">Tes talents (facultatif)</p><div class="chipsel" id="o-tal">${TALENTS.map((t) => `<button type="button" data-t="${t[0]}">${t[2]} ${t[1]}</button>`).join('')}</div>
    <label class="check"><input type="checkbox" id="o-rules"><span>Je respecte les <a href="#" data-act="rules">règles de la communauté</a> : bienveillance, respect, aucune information privée partagée.</span></label>
    <p class="msg" id="o-msg"></p><button class="btn block" id="o-go">Créer mon profil</button>
    <button class="btn ghost block" onclick="logout()">Annuler et me déconnecter</button></div></div>`);
  document.body.appendChild(o);
  $('#o-tal', o).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) b.classList.toggle('on'); });
  $('#o-go', o).onclick = async () => {
    const msg = $('#o-msg', o), user = $('#o-user', o).value.trim().toLowerCase(), name = $('#o-name', o).value.trim(), birth = $('#o-birth', o).value;
    const bad = (t) => { msg.textContent = t; msg.className = 'msg err'; };
    if (!/^[a-z0-9_]{3,20}$/.test(user)) return bad('Pseudo invalide : 3 à 20 lettres minuscules, chiffres ou _.');
    if (!name) return bad('Entre le nom à afficher.');
    if (!birth) return bad('Entre ta date de naissance.');
    const age = ageFrom(birth); if (age < 15 || age > 25) return bad('Allédjes est réservé aux 15–25 ans.');
    if (!$('#o-rules', o).checked) return bad('Accepte les règles de la communauté.');
    const btn = $('#o-go', o); btn.disabled = true; msg.textContent = '';
    try {
      await gql(`mutation($o:profiles_insert_input!){insert_profiles_one(object:$o){id}}`, { o: { id: Sess.uid, username: user, display_name: name, birth_date: birth, talents: $$('#o-tal .on', o).map((b) => b.dataset.t) } });
      o.remove(); await startApp();
    } catch (e) { bad(e.message); btn.disabled = false; }
  };
}
function ageFrom(d) { const b = new Date(d), n = new Date(); let a = n.getFullYear() - b.getFullYear(); const m = n.getMonth() - b.getMonth(); if (m < 0 || (m === 0 && n.getDate() < b.getDate())) a--; return a; }
ACT.rules = (t, e) => { e && e.preventDefault(); openSheet(`<h3>Règles de la communauté</h3><ul class="rules"><li>Sois bienveillant : pas d’insultes, de moqueries ni de harcèlement.</li><li>Ne partage jamais d’informations privées (adresse, téléphone, pièce d’identité) — les tiennes comme celles des autres.</li><li>Publie uniquement ce que tu as le droit de partager : photos, musiques et vidéos dont tu es l’auteur ou libres de droits.</li><li>Aucun contenu violent, sexuel, haineux ou dangereux.</li><li>Si quelque chose te dérange, utilise « Signaler » ou « Bloquer ».</li><li>Allédjes est réservé aux 15–25 ans. Ne fais pas confiance aux inconnus qui te demandent des choses privées.</li></ul><button class="btn block" data-act="close">J’ai compris</button>`); };
ACT.login = loginGoogle;
ACT.logout = logout;

/* ───────── Navigation ───────── */
const TABOF = { home: 'home', shorts: 'shorts', friends: 'friends', explore: 'explore', academy: 'explore', lesson: 'explore', challenges: 'explore', challenge: 'explore', talents: 'explore', studio: 'explore', messages: '', chat: '', profile: '' };
const VIEWS = {};
async function route() {
  if (!me) return;
  sleepTimers(); timers.push(setInterval(() => { if (!document.hidden) refreshBadge(); }, 30000));
  const [, name = 'home', arg] = location.hash.split('/');
  const fn = VIEWS[name] || VIEWS.home;
  $$('.tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.tab === (TABOF[name] ?? '')));
  document.body.dataset.view = name; view().innerHTML = loading(); window.scrollTo(0, 0);
  try { await fn(decodeURIComponent(arg || '')); } catch (e) { view().innerHTML = errBox(e); }
}
window.addEventListener('hashchange', route);
const go = (h) => { location.hash = h; };

/* ───────── Publications (fil) ───────── */
const POST_FIELDS = `id body created_at author{id username display_name avatar_key} challenge{slug title emoji} media(order_by:{position:asc}){id kind key} reactions_aggregate{aggregate{count}} comments_aggregate{aggregate{count}} my:reactions(where:{user_id:{_eq:$me}}){user_id}`;
function mediaHtml(ms) {
  const imgs = ms.filter((m) => m.kind === 'image'), vids = ms.filter((m) => m.kind === 'video'), auds = ms.filter((m) => m.kind === 'audio');
  return (imgs.length ? `<div class="imgs n${Math.min(imgs.length, 4)}">${imgs.map((m) => `<img src="${esc(mediaUrl(m.key))}" alt="Photo publiée" loading="lazy" data-act="zoom" data-key="${esc(m.key)}">`).join('')}</div>` : '')
    + vids.map((m) => `<video src="${esc(mediaUrl(m.key))}" controls playsinline preload="metadata"></video>`).join('')
    + auds.map((m) => `<div class="aud"><span class="aud-ic">${ic('music', 20)}</span><audio controls preload="none" src="${esc(mediaUrl(m.key))}"></audio></div>`).join('');
}
function actionsHtml(p, extra = '') {
  const liked = p.my && p.my.length > 0, n = p.reactions_aggregate.aggregate.count, c = p.comments_aggregate.aggregate.count;
  return `<div class="acts"><button class="act ${liked ? 'on' : ''}" data-act="like" data-id="${p.id}" data-n="${n}" data-liked="${liked ? 1 : 0}" aria-label="J’aime">${ic('heart', 20)}<b>${n}</b></button>
    <button class="act" data-act="comments" data-id="${p.id}" aria-label="Commentaires">${ic('msg', 20)}<b>${c}</b></button>${extra}</div>`;
}
function postCard(p) {
  const a = p.author || {}, mine = a.id === me.id;
  return `<article class="card post" id="p-${p.id}"><header class="ph"><a class="who" data-act="profile" data-id="${a.id}">${avatar(a)}<span><strong>${esc(nameOf(a))}</strong><small class="muted">@${esc(a.username)} · ${ago(p.created_at)}</small></span></a>
    <button class="icon-btn" data-act="${mine ? 'delpost' : 'reportpost'}" data-id="${p.id}" aria-label="${mine ? 'Supprimer' : 'Signaler'}">${ic(mine ? 'trash' : 'flag', 18)}</button></header>
    ${p.challenge ? `<a class="tagc" href="#/challenge/${esc(p.challenge.slug)}">${esc(p.challenge.emoji || '⚡')} ${esc(p.challenge.title)}</a>` : ''}
    ${p.body ? `<p class="body">${esc(p.body)}</p>` : ''}${mediaHtml(p.media || [])}${actionsHtml(p)}</article>`;
}
const feedState = { offset: 0, where: {}, done: false };
async function loadFeed(box, where = {}, reset = true) {
  if (reset) { feedState.offset = 0; feedState.done = false; feedState.where = where; box.innerHTML = loading(); }
  const W = { _and: [{ author_id: { _nin: blocked } }, feedState.where] };
  const d = await gql(`query($me:uuid!,$where:posts_bool_exp!,$limit:Int!,$offset:Int!){posts(where:$where,order_by:{created_at:desc},limit:$limit,offset:$offset){${POST_FIELDS}}}`, { me: me.id, where: W, limit: 15, offset: feedState.offset });
  if (reset) box.innerHTML = '';
  box.querySelector('.more')?.remove();
  box.insertAdjacentHTML('beforeend', d.posts.map(postCard).join(''));
  feedState.offset += d.posts.length; feedState.done = d.posts.length < 15;
  if (!box.children.length) box.innerHTML = '<div class="card empty"><span>✨</span><p>Aucune publication ici pour l’instant.<br>Sois le premier à publier !</p></div>';
  else if (!feedState.done) box.insertAdjacentHTML('beforeend', '<button class="btn ghost block more" data-act="morefeed">Voir plus</button>');
}
ACT.morefeed = async (t) => { t.disabled = true; try { await loadFeed(t.parentElement, feedState.where, false); } catch (e) { t.disabled = false; throw e; } };
ACT.like = async (t) => {
  const id = t.dataset.id, liked = t.dataset.liked === '1', n = +t.dataset.n;
  const apply = (l, c) => { $$(`[data-act=like][data-id="${id}"]`).forEach((b) => { b.dataset.liked = l ? 1 : 0; b.dataset.n = c; b.classList.toggle('on', l); $('b', b).textContent = c; }); };
  apply(!liked, Math.max(0, n + (liked ? -1 : 1)));
  try {
    if (liked) await gql(`mutation($id:uuid!,$me:uuid!){delete_reactions(where:{post_id:{_eq:$id},user_id:{_eq:$me}}){affected_rows}}`, { id, me: me.id });
    else await gql(`mutation($id:uuid!){insert_reactions_one(object:{post_id:$id}){post_id}}`, { id });
  } catch (e) { apply(liked, n); throw e; }
};
ACT.delpost = async (t) => {
  if (!confirm('Supprimer cette publication ?')) return;
  const id = t.dataset.id;
  const d = await gql(`query($id:uuid!){post_media(where:{post_id:{_eq:$id}}){key}}`, { id });
  await gql(`mutation($id:uuid!){delete_posts_by_pk(id:$id){id}}`, { id });
  d.post_media.forEach((m) => deleteMedia(m.key));
  $$(`#p-${id}, [data-short="${id}"]`).forEach((x) => x.remove()); toast('Publication supprimée.');
};
ACT.reportpost = async (t) => {
  if (!confirm('Signaler cette publication aux modérateurs ?')) return;
  await gql(`mutation($id:uuid!){insert_reports_one(object:{target_type:"post",target_id:$id}){id}}`, { id: t.dataset.id }); toast('Merci, ton signalement a été envoyé.');
};
ACT.zoom = (t) => { openSheet(`<img class="zoom" src="${esc(mediaUrl(t.dataset.key))}" alt=""><a class="btn ghost block" href="${esc(mediaUrl(t.dataset.key, 1))}">${ic('download', 18)} Télécharger</a>`, 'tall'); };

/* Commentaires */
ACT.comments = async (t) => {
  const id = t.dataset.id; const body = openSheet(`<h3>Commentaires</h3><div id="cm-list">${loading()}</div><form class="cmform" id="cm-form"><input class="field" id="cm-in" maxlength="500" placeholder="Écris un commentaire…" autocomplete="off"><button class="btn" aria-label="Envoyer">${ic('send', 18)}</button></form>`, 'tall');
  const paint = async () => {
    const d = await gql(`query($id:uuid!){comments(where:{post_id:{_eq:$id}},order_by:{created_at:asc},limit:100){id body created_at author{id username display_name avatar_key}}}`, { id });
    const list = d.comments.filter((c) => !blocked.includes(c.author.id));
    $('#cm-list').innerHTML = list.length ? list.map((c) => `<div class="cmt">${avatar(c.author, 'sm')}<div><b>${esc(nameOf(c.author))}</b> <small class="muted">${ago(c.created_at)}</small><p>${esc(c.body)}</p></div>${c.author.id === me.id ? `<button class="icon-btn" data-act="delcm" data-id="${c.id}" aria-label="Supprimer">${ic('trash', 16)}</button>` : ''}</div>`).join('') : '<p class="muted center pad">Pas encore de commentaire. Lance la conversation !</p>';
    const cnt = list.length; $$(`[data-act=comments][data-id="${id}"] b`).forEach((b) => (b.textContent = cnt));
  };
  ACT.delcm = async (b) => { await gql(`mutation($id:uuid!){delete_comments_by_pk(id:$id){id}}`, { id: b.dataset.id }); paint(); };
  $('#cm-form', body).onsubmit = async (e) => {
    e.preventDefault(); const i = $('#cm-in'), v = i.value.trim(); if (!v) return; i.disabled = true;
    try { await gql(`mutation($p:uuid!,$b:String!){insert_comments_one(object:{post_id:$p,body:$b}){id}}`, { p: id, b: v }); i.value = ''; await paint(); } catch (er) { toast(er.message, 1); } finally { i.disabled = false; i.focus(); }
  };
  await paint().catch((e) => { $('#cm-list').innerHTML = errBox(e); });
};

/* ───────── Accueil ───────── */
VIEWS.home = async () => {
  const hr = new Date().getHours(), hello = hr < 5 ? 'Bonne nuit' : hr < 18 ? 'Bonjour' : 'Bonsoir';
  view().innerHTML = `<section class="hero"><p class="eyebrow">${hello}, ${esc(nameOf(me))} 👋</p><h1>Ton talent mérite sa place.</h1>
    <div class="quick"><button data-act="compose" data-mode="photo">${ic('camera', 22)}<span>Photo</span></button><button data-act="compose" data-mode="video">${ic('video', 22)}<span>Vidéo</span></button><button data-act="compose" data-mode="audio">${ic('mic', 22)}<span>Son</span></button><button data-act="compose">${ic('type', 22)}<span>Texte</span></button></div></section>
    <div id="feed" class="feed"></div>`;
  await loadFeed($('#feed'));
};

/* ───────── Shorts ───────── */
let shortsMuted = true, shortsObs = null, shortsOffset = 0, shortsDone = false;
function shortHtml(m) {
  const p = m.post; if (!p) return ''; const a = p.author || {};
  const liked = p.my && p.my.length > 0, n = p.reactions_aggregate.aggregate.count, c = p.comments_aggregate.aggregate.count;
  return `<article class="short" data-short="${p.id}"><video src="${esc(mediaUrl(m.key))}" loop playsinline preload="metadata" ${shortsMuted ? 'muted' : ''} data-act="shortplay"></video>
    <div class="short-info"><a class="who" data-act="profile" data-id="${a.id}">${avatar(a, 'sm')}<strong>${esc(nameOf(a))}</strong></a>${p.body ? `<p>${esc(p.body)}</p>` : ''}</div>
    <div class="short-side"><button class="act ${liked ? 'on' : ''}" data-act="like" data-id="${p.id}" data-n="${n}" data-liked="${liked ? 1 : 0}" aria-label="J’aime">${ic('heart', 26)}<b>${n}</b></button>
    <button class="act" data-act="comments" data-id="${p.id}" aria-label="Commentaires">${ic('msg', 26)}<b>${c}</b></button>
    <a class="act" href="${esc(mediaUrl(m.key, 1))}" aria-label="Télécharger">${ic('download', 26)}<b>&nbsp;</b></a>
    <button class="act" data-act="shortmute" aria-label="Son">${shortsMuted ? '🔇' : '🔊'}<b>&nbsp;</b></button></div></article>`;
}
async function loadShorts(box, reset) {
  if (reset) { shortsOffset = 0; shortsDone = false; box.innerHTML = ''; }
  const d = await gql(`query($me:uuid!,$b:[uuid!]!,$o:Int!){post_media(where:{kind:{_eq:"video"},post:{author_id:{_nin:$b}}},order_by:{created_at:desc},limit:8,offset:$o){id key post{id body author{id username display_name avatar_key} reactions_aggregate{aggregate{count}} comments_aggregate{aggregate{count}} my:reactions(where:{user_id:{_eq:$me}}){user_id}}}}`, { me: me.id, b: blocked, o: shortsOffset });
  shortsOffset += d.post_media.length; shortsDone = d.post_media.length < 8;
  box.insertAdjacentHTML('beforeend', d.post_media.map(shortHtml).join(''));
  if (!box.children.length) box.innerHTML = '<div class="card empty"><span>🎥</span><p>Aucune vidéo pour l’instant.<br>Publie la première !</p><button class="btn" data-act="compose" data-mode="video">Filmer</button></div>';
  observeShorts(box);
}
function observeShorts(box) {
  if (shortsObs) shortsObs.disconnect();
  shortsObs = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting && e.intersectionRatio > 0.6) { v.muted = shortsMuted; v.play().catch(() => {}); const items = $$('.short', box); if (!shortsDone && items.indexOf(v.closest('.short')) >= items.length - 2) { shortsDone = true; loadShorts(box, false).catch(() => {}); } }
    else v.pause();
  }), { threshold: [0, 0.6, 1] });
  $$('.short video', box).forEach((v) => shortsObs.observe(v));
}
VIEWS.shorts = async () => { view().innerHTML = '<div class="shorts" id="shorts"></div>'; await loadShorts($('#shorts'), true); };
ACT.shortplay = (v) => { v.paused ? v.play().catch(() => {}) : v.pause(); };
ACT.shortmute = () => { shortsMuted = !shortsMuted; $$('.short video').forEach((v) => (v.muted = shortsMuted)); $$('[data-act=shortmute]').forEach((b) => (b.firstChild.textContent = shortsMuted ? '🔇' : '🔊')); };

/* ───────── Création de publication ───────── */
const LIMITS = { image: 15e6, video: 50e6, audio: 25e6 };
const kindOf = (f) => (f.type.startsWith('image/') ? 'image' : f.type.startsWith('video/') ? 'video' : f.type.startsWith('audio/') ? 'audio' : null);
ACT.compose = async (t) => {
  const mode = t && t.dataset ? t.dataset.mode : null, chal = t && t.dataset ? t.dataset.challenge : null;
  let list = []; let chals = [];
  try { chals = (await gql(`query{challenges(order_by:{created_at:asc}){id slug title emoji}}`)).challenges; } catch {}
  const body = openSheet(`<h3>Nouvelle publication</h3>
    <textarea class="field" id="c-body" maxlength="1000" placeholder="Partage une idée, une création, un talent…"></textarea>
    <div class="tools"><button class="chip" data-c="photo">${ic('camera', 18)} Photo</button><button class="chip" data-c="video">${ic('video', 18)} Filmer</button><button class="chip" data-c="audio">${ic('mic', 18)} Enregistrer</button><button class="chip" data-c="file">${ic('image', 18)} Fichiers</button></div>
    <input type="file" id="c-file" accept="image/*,video/*,audio/*" multiple hidden><input type="file" id="c-cam" accept="video/*" capture="environment" hidden>
    <div id="c-prev" class="prev"></div>
    <label class="lbl">Défi (facultatif)<select class="field" id="c-chal"><option value="">Aucun défi</option>${chals.map((c) => `<option value="${c.id}" ${c.slug === chal ? 'selected' : ''}>${esc(c.emoji || '')} ${esc(c.title)}</option>`).join('')}</select></label>
    <p class="muted small">4 fichiers maximum · photos 15 Mo, vidéos 50 Mo, sons 25 Mo.</p><p class="msg" id="c-msg"></p>
    <button class="btn block" id="c-go">Publier</button>`, 'tall');
  const msg = (t, bad = true) => { const m = $('#c-msg'); m.textContent = t || ''; m.className = 'msg ' + (t ? (bad ? 'err' : 'ok') : ''); };
  const paint = () => {
    $('#c-prev').innerHTML = list.map((x, i) => `<div class="pv">${x.kind === 'image' ? `<img src="${x.url}" alt="">` : x.kind === 'video' ? `<video src="${x.url}" muted playsinline></video>` : `<div class="pv-a">${ic('music', 24)}<small>Son</small></div>`}<button class="icon-btn pv-x" data-rm="${i}" aria-label="Retirer">${ic('x', 14)}</button></div>`).join('');
  };
  const add = (f) => {
    if (!f) return; const kind = kindOf(f);
    if (!kind) return msg('Format non accepté : photo, vidéo ou son uniquement.');
    if (list.length >= 4) return msg('4 fichiers maximum.');
    if (f.size > LIMITS[kind]) return msg(`« ${f.name} » dépasse ${LIMITS[kind] / 1e6} Mo.`);
    msg(''); list.push({ file: f, kind, url: URL.createObjectURL(f) }); paint();
  };
  body.onclick = async (e) => {
    const rm = e.target.closest('[data-rm]'); if (rm) { const [x] = list.splice(+rm.dataset.rm, 1); URL.revokeObjectURL(x.url); return paint(); }
    const c = e.target.closest('[data-c]'); if (!c) return;
    if (c.dataset.c === 'photo') add(await openPhotoEditor());
    else if (c.dataset.c === 'video') $('#c-cam').click();
    else if (c.dataset.c === 'audio') add(await openRecorder());
    else $('#c-file').click();
  };
  $('#c-file').onchange = (e) => { [...e.target.files].forEach(add); e.target.value = ''; };
  $('#c-cam').onchange = (e) => { add(e.target.files[0]); e.target.value = ''; };
  $('#c-go').onclick = async () => {
    const text = $('#c-body').value.trim(); if (!text && !list.length) return msg('Écris un texte ou ajoute un fichier.');
    const btn = $('#c-go'); btn.disabled = true; msg(''); const keys = [];
    try {
      const media = [];
      for (let i = 0; i < list.length; i++) {
        const x = list[i]; let f = x.file; if (x.kind === 'image') f = await shrinkImage(f);
        const nice = `Envoi ${i + 1}/${list.length}`; btn.textContent = nice + '…';
        const key = await uploadFile(f, 'post-' + x.kind, (p) => (btn.textContent = `${nice} — ${Math.round(p * 100)} %`));
        keys.push(key); media.push({ kind: x.kind, key, position: i });
      }
      btn.textContent = 'Publication…';
      const chosen = $('#c-chal').value || null;
      await gql(`mutation($o:posts_insert_input!){insert_posts_one(object:$o){id}}`, { o: { body: text || null, challenge_id: chosen, media: { data: media } } });
      list.forEach((x) => URL.revokeObjectURL(x.url)); closeSheet(); toast('Publié ! 🎉');
      if (['#/home', '#/shorts', '#/profile', ''].includes(location.hash)) route(); else go('#/home');
    } catch (er) { keys.forEach(deleteMedia); msg(er.message); btn.disabled = false; btn.textContent = 'Publier'; }
  };
  if (mode === 'photo') add(await openPhotoEditor()); else if (mode === 'video') $('#c-cam').click(); else if (mode === 'audio') add(await openRecorder());
};

/* ───────── Installation (PWA) ───────── */
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $$('[data-act=install]').forEach((b) => (b.hidden = false)); });
window.addEventListener('appinstalled', () => { installEvt = null; $$('[data-act=install]').forEach((b) => (b.hidden = true)); toast('Allédjes est installée 🎉'); });
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
ACT.install = async () => {
  if (installEvt) { installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; return; }
  openSheet(isIOS() ? `<h3>Installer Allédjes</h3><p>Sur iPhone : touche le bouton <b>Partager</b> de Safari, puis <b>« Sur l’écran d’accueil »</b>.</p><button class="btn block" data-act="close">OK</button>` : `<h3>Installer Allédjes</h3><p>Ouvre le menu de ton navigateur (⋮) puis choisis <b>« Installer l’application »</b> ou <b>« Ajouter à l’écran d’accueil »</b>.</p><button class="btn block" data-act="close">OK</button>`);
};

/* Lancement */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
if (isStandalone()) $('#hd-install').remove();
window.addEventListener('load', boot);
