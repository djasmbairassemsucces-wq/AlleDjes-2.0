'use strict';
/* ═══════════ Allédjes 2.0 — profils (style réseau social moderne) et messagerie (style Messenger) ═══════════ */

/* ───────── Profil ───────── */
let profTab = 'posts';
ACT.profile = (t) => go(t.dataset.id === me.id ? '#/profile' : '#/user/' + t.dataset.id);
VIEWS.profile = () => showProfile(me.id);
VIEWS.user = (id) => (id === me.id ? go('#/profile') : showProfile(id));

const COVERS = ['linear-gradient(135deg,#ff6b2c,#ffb703)', 'linear-gradient(135deg,#2ec4b6,#1d6f8f)', 'linear-gradient(135deg,#ff5d6c,#ff9a3c)', 'linear-gradient(135deg,#4361ee,#2ec4b6)', 'linear-gradient(135deg,#7a3a12,#ffb703)'];
const coverBg = (u) => (u.cover_key ? `background-image:url('${esc(mediaUrl(u.cover_key))}')` : `background:${COVERS[[...u.id].reduce((a, c) => a + c.charCodeAt(0), 0) % COVERS.length]}`);

async function showProfile(id) {
  const isMe = id === me.id;
  const d = await gql(`query($id:uuid!){profiles_by_pk(id:$id){id username display_name bio avatar_key cover_key talents created_at posts_aggregate{aggregate{count}}}
    friendships(where:{_or:[{requester_id:{_eq:$id}},{addressee_id:{_eq:$id}}]}){id status requester_id addressee_id message}
    blocks(where:{blocked_id:{_eq:$id}}){blocked_id}}`, { id });
  const u = d.profiles_by_pk;
  if (!u) { view().innerHTML = '<div class="card empty"><span>🔍</span><p>Ce profil n’existe plus.</p></div>'; return; }
  const isBlocked = d.blocks.length > 0;
  let friends = [], lessons = 0;
  if (isMe) {
    const m = await gql(`query{friendships(where:{status:{_eq:"accepted"}}){${FR_FIELDS}} lesson_progress_aggregate{aggregate{count}}}`);
    friends = m.friendships.filter((r) => !blocked.includes(r.requester_id) && !blocked.includes(r.addressee_id)); lessons = m.lesson_progress_aggregate.aggregate.count;
  }
  const f = isMe ? null : d.friendships[0];
  let actions;
  if (isMe) actions = `<button class="btn" data-act="editprofile">${ic('pen', 18)} Modifier le profil</button><button class="btn ghost" data-act="settings">⚙ Réglages</button>`;
  else if (isBlocked) actions = `<button class="btn ghost" data-act="unblock" data-id="${id}">Débloquer</button>`;
  else if (!f) actions = `<button class="btn" data-act="friendreq" data-id="${id}" data-name="${esc(nameOf(u))}">${ic('plus', 18)} Ajouter</button><button class="btn ghost" data-act="friendreq" data-id="${id}" data-name="${esc(nameOf(u))}">${ic('msg', 18)} Message</button>`;
  else if (f.status === 'accepted') actions = `<button class="btn ghost" data-act="unfriend" data-id="${f.id}">${ic('check', 18)} Amis</button><button class="btn" data-act="openchat" data-id="${id}">${ic('msg', 18)} Message</button>`;
  else if (f.requester_id === me.id) actions = `<button class="btn ghost" data-act="unfriend" data-id="${f.id}">Demande envoyée · Annuler</button>`;
  else actions = `<button class="btn" data-act="acceptfr" data-id="${f.id}">Accepter</button><button class="btn ghost" data-act="unfriend" data-id="${f.id}">Refuser</button>`;
  const more = isMe ? '' : `<button class="btn ghost round" data-act="usermenu" data-id="${id}" aria-label="Plus">⋯</button>`;
  const since = new Date(u.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  view().innerHTML = `<section class="pf">
    <div class="pf-cover" style="${coverBg(u)}">${isMe ? `<label class="pf-covbtn">${ic('camera', 16)} Couverture<input type="file" accept="image/*" hidden id="pf-cov"></label>` : ''}</div>
    <div class="pf-head"><label class="pf-av ${isMe ? 'edit' : ''}">${avatar(u, 'xxl')}${isMe ? `<span class="cam">${ic('camera', 16)}</span><input type="file" accept="image/*" hidden id="pf-photo">` : ''}</label>
      <div class="pf-id"><h2>${esc(nameOf(u))}</h2><p class="muted">@${esc(u.username)}</p></div></div>
    ${u.bio ? `<p class="pf-bio">${esc(u.bio)}</p>` : isMe ? '<p class="pf-bio muted">Ajoute une présentation pour que les autres te connaissent.</p>' : ''}
    ${(u.talents || []).length ? `<div class="tal left">${u.talents.map((t) => `<span class="pill">${esc(talentLabel(t))}</span>`).join('')}</div>` : ''}
    <div class="pf-actions">${actions}${more}</div>
    <div class="pf-stats"><div><b>${u.posts_aggregate.aggregate.count}</b><small>Publications</small></div>${isMe ? `<div><b>${friends.length}</b><small>Amis</small></div><div><b>${lessons}/${LESSONS.length}</b><small>Leçons</small></div>` : `<div><b>${esc(since)}</b><small>Membre depuis</small></div>`}</div>
    <nav class="pf-tabs"><button data-ptab="posts">Publications</button><button data-ptab="about">À propos</button>${isMe ? '<button data-ptab="friends">Amis</button>' : ''}</nav>
    <div id="pf-body"></div></section>`;

  const paint = async () => {
    $$('.pf-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.ptab === profTab));
    const box = $('#pf-body');
    if (profTab === 'friends' && !isMe) profTab = 'posts';
    if (profTab === 'posts') {
      if (isBlocked) { box.innerHTML = '<div class="card empty"><p>Tu as bloqué cette personne.</p></div>'; return; }
      box.innerHTML = '<div id="pf-feed" class="feed"></div>';
      await loadFeed($('#pf-feed'), { author_id: { _eq: id } }).catch((e) => { box.innerHTML = errBox(e); });
    } else if (profTab === 'about') {
      box.innerHTML = `<div class="card"><h3>À propos</h3><ul class="about">
        <li><b>${ic('user', 18)}</b><span>Pseudo<small class="muted">@${esc(u.username)}</small></span></li>
        ${u.bio ? `<li><b>${ic('pen', 18)}</b><span>Présentation<small class="muted">${esc(u.bio)}</small></span></li>` : ''}
        <li><b>${ic('star', 18)}</b><span>Talents<small class="muted">${(u.talents || []).length ? u.talents.map(talentLabel).map(esc).join(' · ') : 'Pas encore renseignés'}</small></span></li>
        <li><b>${ic('sun', 18)}</b><span>Membre depuis<small class="muted">${esc(since)}</small></span></li>
        ${isMe ? `<li><b>${ic('book', 18)}</b><span>Academy<small class="muted">${lessons} leçon(s) terminée(s) sur ${LESSONS.length}</small></span></li>` : ''}</ul></div>`;
    } else {
      const other = (r) => (r.requester_id === me.id ? r.addressee : r.requester);
      box.innerHTML = `<div class="card"><h3>Mes amis (${friends.length})</h3>${friends.length ? `<div class="fgrid">${friends.map((r) => { const o = other(r); return `<div class="fcard"><a data-act="profile" data-id="${o.id}">${avatar(o, 'lg')}<strong>${esc(nameOf(o))}</strong></a><button class="btn sm" data-act="openchat" data-id="${o.id}">Message</button></div>`; }).join('')}</div>` : '<p class="muted">Pas encore d’ami.</p>'}<a class="btn ghost block" href="#/friends">${ic('search', 18)} Chercher des amis</a></div>`;
    }
  };
  $('.pf-tabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; profTab = b.dataset.ptab; paint(); };
  if (isMe) {
    $('#pf-photo').onchange = (e) => changeImage(e, 'avatar', 'avatar_key', (f) => toSquare(f, 512));
    $('#pf-cov').onchange = (e) => changeImage(e, 'cover', 'cover_key', (f) => shrinkImage(f, 1400));
  }
  await paint();
}
async function changeImage(e, kind, col, prep) {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    toast('Envoi de l’image…'); const blob = await prep(file); const key = await uploadFile(blob, kind); const old = me[col];
    try { await gql(`mutation($id:uuid!,$k:String){update_profiles_by_pk(pk_columns:{id:$id},_set:{${col}:$k}){id}}`, { id: me.id, k: key }); } catch (er) { deleteMedia(key); throw er; }
    if (old) deleteMedia(old); me[col] = key; paintHeader(); toast('Image mise à jour ✅'); route();
  } catch (er) { toast(er.message, 1); }
}
function toSquare(file, size) {
  return new Promise((ok, ko) => {
    createImageBitmap(file, { imageOrientation: 'from-image' }).then((img) => {
      const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = size;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      c.toBlob((b) => (b ? ok(b) : ko(new Error('Image illisible'))), 'image/jpeg', 0.88);
    }).catch(() => ko(new Error('Image illisible : essaie une photo JPG ou PNG.')));
  });
}

ACT.editprofile = () => {
  const body = openSheet(`<h3>Modifier le profil</h3>
    <label class="lbl">Nom affiché<input class="field" id="e-name" maxlength="40" value="${esc(me.display_name)}"></label>
    <label class="lbl">Présentation<textarea class="field" id="e-bio" maxlength="160" placeholder="Dis en une phrase ce que tu aimes créer">${esc(me.bio || '')}</textarea></label>
    <p class="muted small">N’indique ni ton nom complet, ni ton adresse, ni ton numéro de téléphone.</p>
    <p class="lbl">Mes talents</p><div class="chipsel" id="e-tal">${TALENTS.map((t) => `<button type="button" data-t="${t[0]}" class="${(me.talents || []).includes(t[0]) ? 'on' : ''}">${t[2]} ${t[1]}</button>`).join('')}</div>
    <p class="msg" id="e-msg"></p><button class="btn block" id="e-save">Enregistrer</button>`);
  $('#e-tal', body).onclick = (e) => { const b = e.target.closest('button'); if (b) b.classList.toggle('on'); };
  $('#e-save', body).onclick = async () => {
    const name = $('#e-name').value.trim(), bio = $('#e-bio').value.trim(), tal = $$('#e-tal .on').map((b) => b.dataset.t), msg = $('#e-msg');
    if (!name) { msg.textContent = 'Entre un nom à afficher.'; msg.className = 'msg err'; return; }
    try {
      await gql(`mutation($id:uuid!,$n:String!,$b:String,$t:jsonb!){update_profiles_by_pk(pk_columns:{id:$id},_set:{display_name:$n,bio:$b,talents:$t}){id}}`, { id: me.id, n: name, b: bio || null, t: tal });
      Object.assign(me, { display_name: name, bio: bio || null, talents: tal }); closeSheet(); toast('Profil enregistré ✅'); route();
    } catch (er) { msg.textContent = er.message; msg.className = 'msg err'; }
  };
};
ACT.settings = async () => {
  const body = openSheet(`<h3>Réglages</h3><div id="st-blocked"></div>
    <button class="btn block" data-act="install" ${installEvt || !isStandalone() ? '' : 'hidden'}>Installer Allédjes sur mon téléphone</button>
    <button class="btn ghost block" data-act="rules">Règles de la communauté</button><button class="btn ghost block" data-act="logout">Se déconnecter</button>
    <button class="link small danger" data-act="delaccount">Supprimer mon compte et mes données</button>`);
  const b = await gql(`query{blocks{blocked_id blocked{id username display_name avatar_key}}}`);
  if (b.blocks.length) $('#st-blocked', body).innerHTML = `<p class="lbl">Personnes bloquées</p>${b.blocks.map((x) => `<div class="row-p"><span class="who">${avatar(x.blocked, 'sm')}<strong>${esc(nameOf(x.blocked))}</strong></span><button class="btn ghost sm" data-act="unblock" data-id="${x.blocked_id}">Débloquer</button></div>`).join('')}`;
};
ACT.usermenu = (t) => {
  openSheet(`<h3>Options</h3><button class="btn ghost block" data-act="blockuser" data-id="${t.dataset.id}">${ic('block', 18)} Bloquer</button><button class="btn ghost block" data-act="reportuser" data-id="${t.dataset.id}">${ic('flag', 18)} Signaler ce profil</button>`);
};
ACT.reportuser = async (t) => { if (!confirm('Signaler ce profil aux modérateurs ?')) return; await gql(`mutation($id:uuid!){insert_reports_one(object:{target_type:"profile",target_id:$id}){id}}`, { id: t.dataset.id }); toast('Signalement envoyé. Merci.'); closeSheet(); };
ACT.blockuser = async (t) => {
  const id = t.dataset.id; if (!confirm('Bloquer cette personne ? Vous ne pourrez plus vous écrire et vous ne verrez plus ses publications.')) return;
  await gql(`mutation($id:uuid!){insert_blocks_one(object:{blocked_id:$id}){blocked_id}}`, { id });
  await gql(`mutation($id:uuid!,$me:uuid!){delete_friendships(where:{_or:[{requester_id:{_eq:$id},addressee_id:{_eq:$me}},{requester_id:{_eq:$me},addressee_id:{_eq:$id}}]}){affected_rows}}`, { id, me: me.id });
  if (!blocked.includes(id)) blocked.push(id); closeSheet(); toast('Personne bloquée.'); route();
};
ACT.unblock = async (t) => { const id = t.dataset.id; await gql(`mutation($id:uuid!,$me:uuid!){delete_blocks_by_pk(blocker_id:$me,blocked_id:$id){blocked_id}}`, { id, me: me.id }); blocked = blocked.filter((x) => x !== id); closeSheet(); toast('Personne débloquée.'); route(); };
ACT.delaccount = async () => {
  if ((prompt('Cette action supprime ton profil, tes publications, tes messages et tes fichiers, définitivement.\nPour confirmer, tape SUPPRIMER :') || '').trim().toUpperCase() !== 'SUPPRIMER') return;
  toast('Suppression en cours…');
  await apiFetch('/account', { method: 'DELETE' });
  await gql(`mutation($id:uuid!){delete_profiles_by_pk(id:$id){id}}`, { id: me.id });
  await logout();
};

/* ───────── Messagerie (style Messenger) ───────── */
VIEWS.messages = async () => {
  view().innerHTML = `<h2 class="h">Discussions</h2><div class="msearch">${ic('search', 18)}<input id="ms-q" placeholder="Rechercher un ami" autocomplete="off"></div><div id="ms-body">${loading()}</div>`;
  const [f, m] = await Promise.all([
    gql(`query{friendships(where:{status:{_eq:"accepted"}}){${FR_FIELDS}}}`),
    gql(`query{messages(order_by:{created_at:desc},limit:400){sender_id receiver_id body created_at read_at}}`),
  ]);
  const last = {}, unread = {};
  m.messages.forEach((x) => { const o = x.sender_id === me.id ? x.receiver_id : x.sender_id; if (!last[o]) last[o] = x; if (x.receiver_id === me.id && !x.read_at) unread[o] = (unread[o] || 0) + 1; });
  const friends = f.friendships.map((r) => (r.requester_id === me.id ? r.addressee : r.requester)).filter((u) => !blocked.includes(u.id));
  friends.sort((a, b) => (last[b.id] ? +new Date(last[b.id].created_at) : 0) - (last[a.id] ? +new Date(last[a.id].created_at) : 0));
  const paint = () => {
    const q = $('#ms-q').value.trim().toLowerCase(), list = q ? friends.filter((u) => (nameOf(u) + ' ' + u.username).toLowerCase().includes(q)) : friends;
    if (!friends.length) { $('#ms-body').innerHTML = '<div class="card empty"><span>💬</span><p>Tu pourras discuter avec tes amis ici.<br>Commence par en trouver !</p><a class="btn" href="#/friends">Chercher un ami</a></div>'; return; }
    $('#ms-body').innerHTML = (q ? '' : `<div class="stories">${friends.slice(0, 12).map((u) => `<a href="#/chat/${u.id}">${avatar(u, 'lg')}<small>${esc(nameOf(u).split(' ')[0])}</small></a>`).join('')}</div>`)
      + (list.length ? `<div class="card convs">${list.map((u) => { const l = last[u.id], n = unread[u.id]; return `<a class="conv ${n ? 'unread' : ''}" href="#/chat/${u.id}">${avatar(u, 'lg')}<span class="cv-t"><strong>${esc(nameOf(u))}</strong><small class="cut ${n ? '' : 'muted'}">${l ? (l.sender_id === me.id ? 'Toi : ' : '') + esc(l.body) : 'Dis bonjour 👋'}</small></span><span class="cv-r">${l ? `<small class="muted">${ago(l.created_at)}</small>` : ''}${n ? `<span class="dot"></span>` : ''}</span></a>`; }).join('')}</div>` : '<p class="muted center pad">Aucun ami ne correspond.</p>');
  };
  $('#ms-q').oninput = paint; paint();
};

const dayLabel = (d) => {
  const x = new Date(d), t = new Date(), diff = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(x.getFullYear(), x.getMonth(), x.getDate())) / 864e5);
  return diff === 0 ? 'Aujourd’hui' : diff === 1 ? 'Hier' : x.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
};
const hhmm = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
function chatHtml(msgs) {
  if (!msgs.length) return '<div class="chat-empty"><span>👋</span><p>Dis bonjour !</p></div>';
  let out = '', prev = null;
  msgs.forEach((x, i) => {
    const nx = msgs[i + 1], day = dayLabel(x.created_at), mine = x.sender_id === me.id;
    if (!prev || dayLabel(prev.created_at) !== day) out += `<div class="day">${esc(day)}</div>`;
    const joinPrev = prev && prev.sender_id === x.sender_id && dayLabel(prev.created_at) === day && new Date(x.created_at) - new Date(prev.created_at) < 3e5;
    const joinNext = nx && nx.sender_id === x.sender_id && dayLabel(nx.created_at) === day && new Date(nx.created_at) - new Date(x.created_at) < 3e5;
    out += `<div class="bub ${mine ? 'me' : ''} ${joinPrev ? 'jp' : ''} ${joinNext ? 'jn' : ''}" title="${hhmm(x.created_at)}">${esc(x.body)}</div>`;
    if (!joinNext) out += `<div class="meta ${mine ? 'me' : ''}">${hhmm(x.created_at)}${mine && x.read_at && i === msgs.length - 1 ? ' · Vu' : ''}</div>`;
    prev = x;
  });
  return out;
}
VIEWS.chat = async (uid) => {
  const d = await gql(`query($id:uuid!){profiles_by_pk(id:$id){id username display_name avatar_key}}`, { id: uid });
  const u = d.profiles_by_pk; if (!u) { view().innerHTML = '<p class="muted center pad">Conversation introuvable.</p>'; return; }
  view().innerHTML = `<div class="chat"><header class="chat-h"><a class="icon-btn" href="#/messages" aria-label="Retour">${ic('back', 22)}</a><a class="who" href="#/user/${u.id}">${avatar(u, 'sm')}<span><strong>${esc(nameOf(u))}</strong><small class="muted">Voir le profil</small></span></a></header>
    <div class="chat-log" id="ch-log"></div><form class="chat-f" id="ch-form"><input class="field" id="ch-in" maxlength="1000" placeholder="Aa" autocomplete="off" enterkeyhint="send"><button class="btn round" aria-label="Envoyer">${ic('send', 20)}</button></form></div>`;
  let lastSig = '';
  const paint = async (force) => {
    const r = await gql(`query($me:uuid!,$o:uuid!){messages(where:{_or:[{sender_id:{_eq:$me},receiver_id:{_eq:$o}},{sender_id:{_eq:$o},receiver_id:{_eq:$me}}]},order_by:{created_at:desc},limit:200){id sender_id body created_at read_at}}`, { me: me.id, o: uid });
    const msgs = r.messages.slice().reverse(), log = $('#ch-log'); if (!log) return;
    const sig = msgs.length + ':' + (msgs.at(-1)?.id || '') + ':' + (msgs.at(-1)?.read_at || '');
    if (sig !== lastSig || force) {
      lastSig = sig; const near = log.scrollHeight - log.scrollTop - log.clientHeight < 140 || !log.children.length;
      log.innerHTML = chatHtml(msgs); if (near) log.scrollTop = log.scrollHeight;
    }
    if (msgs.some((x) => x.sender_id === uid && !x.read_at)) gql(`mutation($o:uuid!,$me:uuid!,$t:timestamptz!){update_messages(where:{sender_id:{_eq:$o},receiver_id:{_eq:$me},read_at:{_is_null:true}},_set:{read_at:$t}){affected_rows}}`, { o: uid, me: me.id, t: new Date().toISOString() }).then(refreshBadge).catch(() => {});
  };
  $('#ch-form').onsubmit = async (e) => {
    e.preventDefault(); const i = $('#ch-in'), v = i.value.trim(); if (!v) return; i.value = '';
    try { await gql(`mutation($to:uuid!,$b:String!){insert_messages_one(object:{receiver_id:$to,body:$b}){id}}`, { to: uid, b: v }); await paint(); const l = $('#ch-log'); l.scrollTop = l.scrollHeight; } catch (er) { i.value = v; toast(er.message, 1); }
  };
  await paint(); const l0 = $('#ch-log'); l0.scrollTop = l0.scrollHeight;
  timers.push(setInterval(() => { if (!document.hidden) paint().catch(() => {}); }, 4000));
};
