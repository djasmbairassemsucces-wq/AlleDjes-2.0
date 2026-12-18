'use strict';
/* ═══════════ Allédjes 2.0 — application (partie 2 : amis, messages, profil, Academy, défis, talents, Studio IA) ═══════════ */

/* ───────── Demande d'ami + message ───────── */
ACT.friendreq = (t) => {
  const id = t.dataset.id, name = t.dataset.name;
  const body = openSheet(`<h3>Écrire à ${esc(name)}</h3><p class="muted">Ton message sera envoyé avec ta demande d’ami. ${esc(name)} pourra te répondre dès qu’il ou elle aura accepté.</p>
    <textarea class="field" id="fr-msg" maxlength="140" placeholder="Salut ! J’ai vu ta publication, j’aime beaucoup ton travail…"></textarea><p class="msg" id="fr-err"></p><button class="btn block" id="fr-go">${ic('send', 18)} Envoyer</button>`);
  $('#fr-go', body).onclick = async () => {
    const b = $('#fr-go'); b.disabled = true;
    try { await gql(`mutation($to:uuid!,$m:String){insert_friendships_one(object:{addressee_id:$to,message:$m}){id}}`, { to: id, m: $('#fr-msg').value.trim() || null }); closeSheet(); toast('Demande envoyée ✅'); refreshBadge(); route(); }
    catch (e) { $('#fr-err').textContent = e.message; $('#fr-err').className = 'msg err'; b.disabled = false; }
  };
};
ACT.acceptfr = async (t) => { await gql(`mutation($id:uuid!){update_friendships_by_pk(pk_columns:{id:$id},_set:{status:"accepted"}){id}}`, { id: t.dataset.id }); toast('Vous êtes amis ! 🎉'); closeSheet(); refreshBadge(); route(); };
ACT.unfriend = async (t) => { await gql(`mutation($id:uuid!){delete_friendships_by_pk(id:$id){id}}`, { id: t.dataset.id }); closeSheet(); refreshBadge(); route(); };
ACT.openchat = (t) => { closeSheet(); go('#/chat/' + t.dataset.id); };

/* ───────── Amis ───────── */
const FR_FIELDS = `id status message requester_id addressee_id created_at requester{id username display_name avatar_key} addressee{id username display_name avatar_key}`;
VIEWS.friends = async () => {
  view().innerHTML = `<h2 class="h">Amis</h2>
    <form class="card search" id="fr-form"><label class="lbl">Chercher un ami par son nom ou son pseudo</label><div class="cmform"><input class="field" id="fr-q" maxlength="30" placeholder="Ex. Awa" autocomplete="off" enterkeyhint="search"><button class="btn" aria-label="Chercher">${ic('search', 18)}</button></div><div id="fr-res"></div></form>
    <div id="fr-lists">${loading()}</div>`;
  let rows = [];
  const other = (r) => (r.requester_id === me.id ? r.addressee : r.requester);
  const paintLists = () => {
    const inc = rows.filter((r) => r.status === 'pending' && r.addressee_id === me.id), out = rows.filter((r) => r.status === 'pending' && r.requester_id === me.id), ok = rows.filter((r) => r.status === 'accepted');
    const person = (u, acts, sub) => `<div class="row-p">${`<a class="who" data-act="profile" data-id="${u.id}">${avatar(u)}<span><strong>${esc(nameOf(u))}</strong><small class="muted">${sub || '@' + esc(u.username)}</small></span></a>`}<span class="racts">${acts}</span></div>`;
    $('#fr-lists').innerHTML = `
      ${inc.length ? `<section class="card"><h3>Demandes reçues <span class="pill hot">${inc.length}</span></h3>${inc.map((r) => `<div class="req">${person(other(r), `<button class="btn sm" data-act="acceptfr" data-id="${r.id}">Accepter</button><button class="btn ghost sm" data-act="unfriend" data-id="${r.id}">Refuser</button>`)}${r.message ? `<p class="quote">« ${esc(r.message)} »</p>` : ''}</div>`).join('')}</section>` : ''}
      <section class="card"><h3>Mes amis (${ok.length})</h3>${ok.length ? ok.map((r) => person(other(r), `<button class="btn sm" data-act="openchat" data-id="${other(r).id}">Écrire</button>`)).join('') : '<p class="muted">Pas encore d’ami. Cherche quelqu’un avec la barre ci-dessus ou touche un nom dans le fil.</p>'}</section>
      ${out.length ? `<section class="card"><h3>Demandes envoyées</h3>${out.map((r) => person(other(r), `<button class="btn ghost sm" data-act="unfriend" data-id="${r.id}">Annuler</button>`)).join('')}</section>` : ''}`;
  };
  const reload = async () => { rows = (await gql(`query{friendships(order_by:{created_at:desc}){${FR_FIELDS}}}`)).friendships.filter((r) => !blocked.includes(r.requester_id) && !blocked.includes(r.addressee_id)); paintLists(); };
  $('#fr-form').onsubmit = async (e) => {
    e.preventDefault(); const q = $('#fr-q').value.trim().replace(/[%_\\]/g, ''); const box = $('#fr-res');
    if (q.length < 2) { box.innerHTML = '<p class="muted small">Tape au moins 2 lettres.</p>'; return; }
    box.innerHTML = loading('Recherche…');
    try {
      const d = await gql(`query($q:String!,$me:uuid!,$b:[uuid!]!){profiles(where:{_and:[{id:{_neq:$me}},{id:{_nin:$b}},{_or:[{username:{_ilike:$q}},{display_name:{_ilike:$q}}]}]},order_by:{username:asc},limit:20){id username display_name bio avatar_key}}`, { q: '%' + q + '%', me: me.id, b: blocked });
      if (!d.profiles.length) { box.innerHTML = `<p class="muted pad">Personne ne correspond à « ${esc(q)} ».</p>`; return; }
      const rel = (uid) => rows.find((r) => r.requester_id === uid || r.addressee_id === uid);
      box.innerHTML = d.profiles.map((u) => {
        const r = rel(u.id); let a;
        if (!r) a = `<button class="btn sm" data-act="friendreq" data-id="${u.id}" data-name="${esc(nameOf(u))}">Ajouter</button>`;
        else if (r.status === 'accepted') a = `<button class="btn sm" data-act="openchat" data-id="${u.id}">Écrire</button>`;
        else if (r.requester_id === me.id) a = '<span class="pill">Envoyée</span>';
        else a = `<button class="btn sm" data-act="acceptfr" data-id="${r.id}">Accepter</button>`;
        return `<div class="row-p"><a class="who" data-act="profile" data-id="${u.id}">${avatar(u)}<span><strong>${esc(nameOf(u))}</strong><small class="muted">@${esc(u.username)}${u.bio ? ' · ' + esc(u.bio.slice(0, 40)) : ''}</small></span></a><span class="racts">${a}</span></div>`;
      }).join('');
    } catch (er) { box.innerHTML = `<p class="msg err">${esc(er.message)}</p>`; }
  };
  await reload();
};

/* ───────── Explorer ───────── */
VIEWS.explore = async () => {
  view().innerHTML = `<h2 class="h">Explorer</h2><div class="tiles">
    <a class="tile t1" href="#/academy">${ic('book', 30)}<h3>Academy</h3><p>Des leçons pour progresser, avec quiz.</p></a>
    <a class="tile t2" href="#/challenges">${ic('bolt', 30)}<h3>Challenges</h3><p>Des défis créatifs à relever.</p></a>
    <a class="tile t3" href="#/talents">${ic('star', 30)}<h3>Talents</h3><p>Découvre les créateurs de la communauté.</p></a>
    <a class="tile t4" href="#/studio">${ic('sparkle', 30)}<h3>Studio IA</h3><p>Une aide pour trouver des idées.</p></a></div>`;
};
const back = (to, label) => `<a class="backl" href="${to}">${ic('back', 18)} ${label}</a>`;

/* Academy */
VIEWS.academy = async () => {
  const d = await gql(`query{lesson_progress{lesson_slug score}}`); const done = {}; d.lesson_progress.forEach((x) => (done[x.lesson_slug] = x.score));
  view().innerHTML = `${back('#/explore', 'Explorer')}<h2 class="h">Academy</h2><p class="muted">${Object.keys(done).length}/${LESSONS.length} leçons terminées</p>
    <div class="lessons">${LESSONS.map((l) => `<a class="card lesson" href="#/lesson/${l.slug}"><span class="l-emoji">${l.emoji}</span><div><span class="pill">${esc(l.cat)} · ${l.min} min</span><h3>${esc(l.title)}</h3><p class="muted">${esc(l.summary)}</p></div>${l.slug in done ? `<span class="okmark" title="Terminée">${ic('check', 18)}</span>` : ''}</a>`).join('')}</div>`;
};
VIEWS.lesson = async (slug) => {
  const l = LESSONS.find((x) => x.slug === slug); if (!l) { view().innerHTML = '<p class="muted center pad">Leçon introuvable.</p>'; return; }
  const prev = (await gql(`query($s:String!){lesson_progress(where:{lesson_slug:{_eq:$s}}){score}}`, { s: slug })).lesson_progress[0];
  view().innerHTML = `${back('#/academy', 'Academy')}<article class="lesson-page"><span class="pill">${esc(l.cat)} · ${esc(l.level)} · ${l.min} min</span><h2>${l.emoji} ${esc(l.title)}</h2><p class="muted">${esc(l.summary)}</p>
    ${l.sections.map((s) => `<section><h3>${esc(s.h)}</h3>${s.p.map((p) => `<p>${esc(p).replace(/(let |for |if |function |console\.log)/g, '$1')}</p>`).join('')}</section>`).join('')}
    <section class="exo"><h3>🎯 À toi de jouer</h3><p>${esc(l.exercise)}</p><button class="btn ghost" data-act="compose">Publier mon travail</button></section>
    <section><h3>🧠 Quiz</h3>${l.quiz.map((q, i) => `<fieldset class="q" data-q="${i}"><legend>${i + 1}. ${esc(q.q)}</legend>${q.o.map((o, j) => `<label class="opt"><input type="radio" name="q${i}" value="${j}"><span>${esc(o)}</span></label>`).join('')}<p class="why" hidden></p></fieldset>`).join('')}
      <p class="msg" id="q-msg"></p><button class="btn block" id="q-go">Vérifier mes réponses</button></section>
    ${prev ? `<p class="muted center small">Déjà terminée — meilleur score : ${prev.score}/${l.quiz.length}</p>` : ''}</article>`;
  $('#q-go').onclick = async () => {
    const btn = $('#q-go'); let score = 0, answered = 0;
    l.quiz.forEach((q, i) => {
      const f = $(`[data-q="${i}"]`), c = $(`input[name=q${i}]:checked`, f); const w = $('.why', f);
      if (!c) return; answered++; const ok = +c.value === q.a; if (ok) score++;
      $$('.opt', f).forEach((o, j) => { o.classList.toggle('good', j === q.a); o.classList.toggle('bad', j === +c.value && !ok); });
      w.hidden = false; w.textContent = (ok ? '✅ Bravo ! ' : '❌ Pas tout à fait. ') + q.why;
    });
    const msg = $('#q-msg');
    if (answered < l.quiz.length) { msg.textContent = 'Réponds à toutes les questions.'; msg.className = 'msg err'; return; }
    btn.disabled = true;
    try {
      await gql(`mutation($o:lesson_progress_insert_input!){insert_lesson_progress_one(object:$o,on_conflict:{constraint:lesson_progress_pkey,update_columns:[score,completed_at]}){lesson_slug}}`, { o: { lesson_slug: slug, score, completed_at: new Date().toISOString() } });
      msg.textContent = `Leçon terminée ! Score : ${score}/${l.quiz.length} 🎉`; msg.className = 'msg ok'; btn.textContent = 'Terminé'; btn.onclick = () => go('#/academy'); btn.disabled = false; btn.textContent = 'Retour à l’Academy';
    } catch (e) { msg.textContent = e.message; msg.className = 'msg err'; btn.disabled = false; }
  };
};

/* Challenges */
const endsText = (d) => { if (!d) return 'Toujours ouvert'; const k = Math.ceil((new Date(d) - Date.now()) / 864e5); return k > 0 ? `Il reste ${k} jour${k > 1 ? 's' : ''}` : 'Terminé'; };
VIEWS.challenges = async () => {
  const d = await gql(`query{challenges(order_by:{created_at:asc}){id slug category title description emoji ends_at posts_aggregate{aggregate{count}}}}`);
  view().innerHTML = `${back('#/explore', 'Explorer')}<h2 class="h">Challenges</h2><p class="muted">Relève un défi, publie ta création et découvre celles des autres.</p>
    <div class="chals">${d.challenges.map((c) => `<article class="card chal"><span class="c-emoji">${esc(c.emoji || '⚡')}</span><span class="pill">${esc(c.category)} · ${endsText(c.ends_at)}</span><h3>${esc(c.title)}</h3><p class="muted">${esc(c.description)}</p>
      <div class="row"><button class="btn" data-act="compose" data-challenge="${esc(c.slug)}">Relever le défi</button><a class="btn ghost" href="#/challenge/${esc(c.slug)}">${c.posts_aggregate.aggregate.count} participation${c.posts_aggregate.aggregate.count > 1 ? 's' : ''}</a></div></article>`).join('') || '<p class="muted">Aucun défi pour le moment.</p>'}</div>`;
};
VIEWS.challenge = async (slug) => {
  const d = await gql(`query($s:String!){challenges(where:{slug:{_eq:$s}}){id slug title description emoji ends_at}}`, { s: slug }); const c = d.challenges[0];
  if (!c) { view().innerHTML = '<p class="muted center pad">Défi introuvable.</p>'; return; }
  view().innerHTML = `${back('#/challenges', 'Challenges')}<section class="card chal"><span class="c-emoji">${esc(c.emoji || '⚡')}</span><h2>${esc(c.title)}</h2><p class="muted">${esc(c.description)}</p><p class="small">${endsText(c.ends_at)}</p><button class="btn" data-act="compose" data-challenge="${esc(c.slug)}">Relever le défi</button></section><div id="feed" class="feed"></div>`;
  await loadFeed($('#feed'), { challenge_id: { _eq: c.id } });
};

/* Talents */
let talentFilter = '';
VIEWS.talents = async () => {
  view().innerHTML = `${back('#/explore', 'Explorer')}<h2 class="h">Talents</h2><div class="chipsel filter" id="t-f"><button data-t="" class="${talentFilter ? '' : 'on'}">Tous</button>${TALENTS.map((t) => `<button data-t="${t[0]}" class="${talentFilter === t[0] ? 'on' : ''}">${t[2]} ${t[1]}</button>`).join('')}</div><div id="t-list" class="tgrid">${loading()}</div>`;
  $('#t-f').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; talentFilter = b.dataset.t; VIEWS.talents(); };
  const where = { _and: [{ id: { _nin: blocked } }, talentFilter ? { talents: { _contains: [talentFilter] } } : {}] };
  const d = await gql(`query($w:profiles_bool_exp!){profiles(where:$w,order_by:{created_at:desc},limit:40){id username display_name bio avatar_key talents}}`, { w: where });
  $('#t-list').innerHTML = d.profiles.length ? d.profiles.map((u) => `<a class="card tcard" data-act="profile" data-id="${u.id}">${avatar(u, 'lg')}<strong>${esc(nameOf(u))}</strong><small class="muted">@${esc(u.username)}</small><p class="muted small">${esc(u.bio || '')}</p><div class="tal">${(u.talents || []).slice(0, 3).map((t) => `<span class="pill">${esc(talentLabel(t))}</span>`).join('')}</div></a>`).join('') : '<div class="card empty"><span>⭐</span><p>Aucun membre pour ce talent pour l’instant.<br>Ajoute tes talents dans ton profil !</p></div>';
};

/* Studio IA */
const AI_KINDS = ['Idée de vidéo courte', 'Scénario de mini-film', 'Légende pour une publication', "Concept d'affiche", 'Idée de challenge', 'Idée de chanson'];
VIEWS.studio = async () => {
  view().innerHTML = `${back('#/explore', 'Explorer')}<h2 class="h">Studio IA ✨</h2><p class="muted">Un assistant créatif pour trouver des idées. Ne partage aucune information privée.</p>
    <form class="card" id="ai-form"><label class="lbl">Que veux-tu créer ?<select class="field" id="ai-kind">${AI_KINDS.map((k) => `<option>${esc(k)}</option>`).join('')}</select></label>
    <label class="lbl">Décris ton idée en quelques mots<textarea class="field" id="ai-idea" maxlength="400" placeholder="Ex. : une vidéo positive sur l’amitié et l’entraide dans mon quartier"></textarea></label><button class="btn block" id="ai-go">Générer une proposition</button></form>
    <div class="card" id="ai-out" hidden></div>`;
  $('#ai-form').onsubmit = async (e) => {
    e.preventDefault(); const idea = $('#ai-idea').value.trim(); if (idea.length < 3) return toast('Ajoute quelques mots sur ton idée.', 1);
    const b = $('#ai-go'), out = $('#ai-out'); b.disabled = true; b.textContent = 'Réflexion…'; out.hidden = false; out.innerHTML = loading('Je réfléchis…');
    try {
      const r = await apiFetch('/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: $('#ai-kind').value, idea }) });
      out.innerHTML = `<div class="ai-text">${esc(r.text)}</div><div class="row"><button class="btn ghost sm" id="ai-copy">Copier</button><button class="btn sm" data-act="compose">Publier</button></div><p class="muted small">Proposition générée par une IA : relis-la et adapte-la avec tes mots.</p>`;
      $('#ai-copy').onclick = () => navigator.clipboard.writeText(r.text).then(() => toast('Copié !'), () => toast('Copie impossible.', 1));
    } catch (er) { out.innerHTML = `<p class="msg err">${esc(er.message)}</p>`; } finally { b.disabled = false; b.textContent = 'Générer une proposition'; }
  };
};
