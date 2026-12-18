'use strict';
/* ═══════════ Éditeur photo (appareil photo + filtres + texte + stickers + dessin) ═══════════ */
const FILTERS = [
  { id: 'none', name: 'Normal', dot: '#bbb' },
  { id: 'bw', name: 'Noir & blanc', dot: '#333', f: (r, g, b) => { const y = .299 * r + .587 * g + .114 * b; return [y * 1.05, y * 1.05, y * 1.05]; } },
  { id: 'sepia', name: 'Sépia', dot: '#a67c52', f: (r, g, b) => [.393 * r + .769 * g + .189 * b, .349 * r + .686 * g + .168 * b, .272 * r + .534 * g + .131 * b] },
  { id: 'sun', name: 'Soleil', dot: '#ffb703', f: (r, g, b) => [r * 1.1 + 10, g * 1.03 + 4, b * .86] },
  { id: 'night', name: 'Nuit', dot: '#3a4fa0', f: (r, g, b) => [r * .86, g * .96, b * 1.15 + 10] },
  { id: 'pop', name: 'Pop', dot: '#ff3d71', f: (r, g, b) => { const y = .299 * r + .587 * g + .114 * b; return [y + (r - y) * 1.55, y + (g - y) * 1.55, y + (b - y) * 1.55]; } },
  { id: 'fade', name: 'Fané', dot: '#d9c9c0', f: (r, g, b) => [r * .85 + 34, g * .85 + 34, b * .85 + 40] },
  { id: 'vintage', name: 'Vintage', dot: '#8a6a4a', vig: true, f: (r, g, b) => { const s = [.393 * r + .769 * g + .189 * b, .349 * r + .686 * g + .168 * b, .272 * r + .534 * g + .131 * b]; return [r * .5 + s[0] * .5 + 8, g * .5 + s[1] * .5, b * .5 + s[2] * .5 + 6]; } },
];
const EMOJIS = ['😂', '😍', '🔥', '❤️', '👏', '🙌', '😎', '🥳', '✨', '🎬', '🎤', '🎨', '📸', '🌍', '🇹🇩', '💡', '⭐', '👑', '💪', '🙏', '🎶', '🌈', '☀️', '🏆'];
const COLORS = ['#ffffff', '#111111', '#ff6b2c', '#ffb703', '#2ec4b6', '#4361ee', '#ff3d71', '#7bd389'];

function openPhotoEditor() {
  return new Promise((resolve) => {
    const root = el(`<div class="ed" role="dialog" aria-label="Photo">
      <div class="ed-top"><button class="ed-btn" data-a="close" aria-label="Fermer">${ic('x')}</button><span class="ed-title">Photo</span><button class="ed-btn" data-a="undo" aria-label="Annuler" hidden>${ic('undo')}</button></div>
      <div class="ed-stage"><video playsinline muted autoplay hidden></video><canvas hidden></canvas><p class="ed-hint" hidden></p></div>
      <div class="ed-cam">
        <label class="ed-btn" aria-label="Galerie">${ic('gal')}<input type="file" accept="image/*" hidden data-a="file"></label>
        <button class="shutter" data-a="shot" aria-label="Prendre la photo"></button>
        <button class="ed-btn" data-a="flip" aria-label="Changer de caméra">${ic('flip')}</button>
      </div>
      <div class="ed-tools" hidden>
        <div class="ed-tabs"><button data-tab="filters" class="on">${ic('sun', 18)}Filtres</button><button data-tab="text">${ic('type', 18)}Texte</button><button data-tab="stickers">${ic('smile', 18)}Stickers</button><button data-tab="draw">${ic('pen', 18)}Dessin</button></div>
        <div class="ed-panel" data-p="filters"><div class="chips"></div><label>Luminosité<input type="range" min="-50" max="50" value="0" data-s="br"></label><label>Contraste<input type="range" min="-50" max="50" value="0" data-s="co"></label></div>
        <div class="ed-panel" data-p="text" hidden><div class="row"><input class="field" maxlength="60" placeholder="Écris ton texte…" data-i="txt"><button class="btn" data-a="addtxt">Ajouter</button></div><div class="swatches" data-sw="txt"></div></div>
        <div class="ed-panel" data-p="stickers" hidden><div class="emojis"></div></div>
        <div class="ed-panel" data-p="draw" hidden><div class="swatches" data-sw="pen"></div><label>Épaisseur<input type="range" min="3" max="30" value="8" data-s="pen"></label></div>
        <div class="ed-sel" hidden><label>Taille<input type="range" min="20" max="220" value="60" data-s="size"></label><button class="btn ghost" data-a="del">${ic('trash', 18)}Supprimer</button></div>
        <div class="ed-bottom"><button class="btn ghost" data-a="retake">Reprendre</button><button class="btn" data-a="done">Utiliser la photo</button></div>
      </div></div>`);
    document.body.appendChild(root); document.body.classList.add('lock');
    const $r = (s) => $(s, root);
    const video = $r('video'), cv = $r('canvas'), ctx = cv.getContext('2d');
    const hint = $r('.ed-hint');
    let stream = null, facing = 'environment', base = null, filtered = null;
    let filter = FILTERS[0], br = 0, co = 0, items = [], strokes = [], hist = [], sel = null, tab = 'filters';
    let txtColor = COLORS[0], penColor = COLORS[2], penSize = 8, drag = null, cur = null, raf = 0;
    const ptrs = new Map(); let pinch = null;

    function finish(file) {
      stopCam(); root.remove(); document.body.classList.remove('lock'); resolve(file || null);
    }
    function stopCam() { if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } }
    async function startCam() {
      stopCam(); hint.hidden = true;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { hint.textContent = 'Caméra indisponible : choisis une photo dans ta galerie.'; hint.hidden = false; return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        video.srcObject = stream; video.hidden = false; video.style.transform = facing === 'user' ? 'scaleX(-1)' : '';
        await video.play().catch(() => {});
      } catch (e) {
        video.hidden = true; hint.textContent = 'Impossible d’ouvrir la caméra (autorisation refusée ?). Tu peux choisir une photo dans ta galerie.'; hint.hidden = false;
      }
    }
    function setBase(src, w, h, mirror) {
      const k = Math.min(1, 1280 / Math.max(w, h));
      const W = Math.round(w * k), H = Math.round(h * k);
      base = document.createElement('canvas'); base.width = W; base.height = H;
      const b = base.getContext('2d');
      if (mirror) { b.translate(W, 0); b.scale(-1, 1); }
      b.drawImage(src, 0, 0, W, H);
      cv.width = W; cv.height = H; filtered = document.createElement('canvas'); filtered.width = W; filtered.height = H;
      items = []; strokes = []; hist = []; sel = null; filter = FILTERS[0]; br = 0; co = 0;
      $$('[data-s=br],[data-s=co]', root).forEach((i) => (i.value = 0));
      $$('.chips button', root).forEach((c, i) => c.classList.toggle('on', i === 0));
      showEdit(true); applyFilter();
    }
    function showEdit(on) {
      $r('.ed-cam').hidden = on; $r('.ed-tools').hidden = !on; cv.hidden = !on; video.hidden = on || !stream;
      $r('[data-a=undo]').hidden = !on; $r('.ed-title').textContent = on ? 'Retouche' : 'Photo'; if (on) hint.hidden = true;
    }
    function applyFilter() {
      const W = base.width, H = base.height, fc = filtered.getContext('2d');
      fc.drawImage(base, 0, 0);
      if (filter.f || br || co) {
        const d = fc.getImageData(0, 0, W, H), a = d.data, f = filter.f, add = br * 2, k = (100 + co) / 100;
        for (let i = 0; i < a.length; i += 4) {
          let r = a[i], g = a[i + 1], b = a[i + 2];
          if (f) { const o = f(r, g, b); r = o[0]; g = o[1]; b = o[2]; }
          a[i] = (r + add - 128) * k + 128; a[i + 1] = (g + add - 128) * k + 128; a[i + 2] = (b + add - 128) * k + 128;
        }
        fc.putImageData(d, 0, 0);
      }
      draw();
    }
    function font(it) { return `700 ${it.size}px system-ui,-apple-system,"Segoe UI",sans-serif`; }
    function bbox(it) {
      ctx.font = font(it); const w = ctx.measureText(it.text).width + (it.kind === 'text' ? it.size * .5 : 0), h = it.size * 1.25;
      return { x: it.x - w / 2, y: it.y - h / 2, w, h };
    }
    function draw(ui = true) {
      if (!base) return;
      ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(filtered, 0, 0);
      if (filter.vig) { const g = ctx.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * .35, cv.width / 2, cv.height / 2, Math.max(cv.width, cv.height) * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height); }
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const s of strokes) { ctx.strokeStyle = s.color; ctx.lineWidth = s.size; ctx.beginPath(); s.pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); if (s.pts.length === 1) ctx.lineTo(s.pts[0].x + .1, s.pts[0].y); ctx.stroke(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const it of items) {
        ctx.font = font(it);
        if (it.kind === 'text') {
          const b = bbox(it); ctx.fillStyle = it.color === '#111111' ? 'rgba(255,255,255,.85)' : 'rgba(0,0,0,.45)';
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(b.x, b.y, b.w, b.h, b.h / 3) : ctx.rect(b.x, b.y, b.w, b.h); ctx.fill();
        }
        ctx.fillStyle = it.color || '#fff'; ctx.fillText(it.text, it.x, it.y + it.size * .04);
      }
      if (ui && sel) { const b = bbox(sel); ctx.save(); ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.shadowColor = '#000'; ctx.shadowBlur = 4; ctx.strokeRect(b.x - 6, b.y - 6, b.w + 12, b.h + 12); ctx.restore(); }
    }
    const queue = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    function addItem(kind, text) {
      const it = { kind, text, x: cv.width / 2, y: cv.height / 2, size: kind === 'text' ? Math.round(cv.width / 14) : Math.round(cv.width / 6), color: kind === 'text' ? txtColor : '#fff' };
      items.push(it); hist.push({ t: 'item', o: it }); select(it); draw();
    }
    function select(it) {
      sel = it; const box = $r('.ed-sel'); box.hidden = !it;
      if (it) { const s = $r('[data-s=size]'); s.max = Math.round(cv.width / 2.5); s.value = it.size; }
    }
    function toCanvas(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; }
    function hit(p) { for (let i = items.length - 1; i >= 0; i--) { const b = bbox(items[i]); if (p.x >= b.x - 10 && p.x <= b.x + b.w + 10 && p.y >= b.y - 10 && p.y <= b.y + b.h + 10) return items[i]; } return null; }
    cv.addEventListener('pointerdown', (e) => {
      if (!base) return; cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const p = toCanvas(e);
      if (ptrs.size === 2 && sel) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), size: sel.size }; drag = null; cur = null; return; }
      if (tab === 'draw') { cur = { color: penColor, size: penSize * cv.width / 400, pts: [p] }; strokes.push(cur); hist.push({ t: 'stroke', o: cur }); select(null); }
      else { const it = hit(p); select(it); if (it) drag = { dx: p.x - it.x, dy: p.y - it.y }; }
      draw();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && ptrs.size === 2 && sel) { const [a, b] = [...ptrs.values()]; sel.size = Math.max(20, Math.min(cv.width / 2.5, pinch.size * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)); $r('[data-s=size]').value = sel.size; queue(); return; }
      const p = toCanvas(e);
      if (cur) { cur.pts.push(p); queue(); } else if (drag && sel) { sel.x = p.x - drag.dx; sel.y = p.y - drag.dy; queue(); }
    });
    const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; if (!ptrs.size) { drag = null; cur = null; } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

    // Construction des panneaux
    $r('.chips').innerHTML = FILTERS.map((f, i) => `<button class="${i ? '' : 'on'}" data-f="${f.id}"><i style="background:${f.dot}"></i>${f.name}</button>`).join('');
    $r('.emojis').innerHTML = EMOJIS.map((e) => `<button data-e="${e}">${e}</button>`).join('');
    const sw = (c, on) => `<button style="background:${c}" class="${on ? 'on' : ''}" data-c="${c}" aria-label="Couleur ${c}"></button>`;
    $r('[data-sw=txt]').innerHTML = COLORS.map((c, i) => sw(c, !i)).join('');
    $r('[data-sw=pen]').innerHTML = COLORS.map((c) => sw(c, c === penColor)).join('');

    root.addEventListener('click', async (e) => {
      const t = e.target.closest('button'); if (!t) return;
      const a = t.dataset.a;
      if (a === 'close') return finish(null);
      if (a === 'flip') { facing = facing === 'user' ? 'environment' : 'user'; return startCam(); }
      if (a === 'shot') {
        if (!stream || !video.videoWidth) return toast('La caméra n’est pas prête.', 1);
        setBase(video, video.videoWidth, video.videoHeight, facing === 'user'); stopCam(); return;
      }
      if (a === 'retake') { base = null; showEdit(false); return startCam(); }
      if (a === 'undo') { const h = hist.pop(); if (!h) return; if (h.t === 'item') { items = items.filter((x) => x !== h.o); if (sel === h.o) select(null); } else strokes = strokes.filter((x) => x !== h.o); return draw(); }
      if (a === 'del' && sel) { items = items.filter((x) => x !== sel); hist = hist.filter((h) => h.o !== sel); select(null); return draw(); }
      if (a === 'addtxt') { const i = $r('[data-i=txt]'); const v = i.value.trim(); if (!v) return i.focus(); addItem('text', v); i.value = ''; return; }
      if (a === 'done') {
        select(null); draw(false);
        cv.toBlob((b) => { if (!b) return toast('Export impossible', 1); finish(new File([b], 'photo-' + Date.now() + '.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.9);
        return;
      }
      if (t.dataset.tab) { tab = t.dataset.tab; $$('.ed-tabs button', root).forEach((b) => b.classList.toggle('on', b === t)); $$('.ed-panel', root).forEach((p) => (p.hidden = p.dataset.p !== tab)); if (tab === 'draw') select(null); return draw(); }
      if (t.dataset.f) { filter = FILTERS.find((f) => f.id === t.dataset.f); $$('.chips button', root).forEach((b) => b.classList.toggle('on', b === t)); return applyFilter(); }
      if (t.dataset.e) return addItem('emoji', t.dataset.e);
      if (t.dataset.c) {
        const grp = t.parentElement; $$('button', grp).forEach((b) => b.classList.toggle('on', b === t));
        if (grp.dataset.sw === 'pen') penColor = t.dataset.c; else { txtColor = t.dataset.c; if (sel && sel.kind === 'text') { sel.color = txtColor; draw(); } }
      }
    });
    root.addEventListener('input', (e) => {
      const s = e.target.dataset.s;
      if (s === 'br') { br = +e.target.value; clearTimeout(applyFilter._t); applyFilter._t = setTimeout(applyFilter, 40); }
      else if (s === 'co') { co = +e.target.value; clearTimeout(applyFilter._t); applyFilter._t = setTimeout(applyFilter, 40); }
      else if (s === 'size' && sel) { sel.size = +e.target.value; queue(); }
      else if (s === 'pen') penSize = +e.target.value;
    });
    root.addEventListener('change', (e) => {
      if (e.target.dataset.a !== 'file') return;
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      createImageBitmap(f, { imageOrientation: 'from-image' }).then((bmp) => { stopCam(); setBase(bmp, bmp.width, bmp.height, false); }).catch(() => toast('Image illisible : essaie une photo JPG ou PNG.', 1));
    });
    startCam();
  });
}

/* ═══════════ Enregistreur de sons ═══════════ */
function openRecorder() {
  return new Promise((resolve) => {
    const root = el(`<div class="ed rec" role="dialog" aria-label="Enregistrer un son">
      <div class="ed-top"><button class="ed-btn" data-a="close" aria-label="Fermer">${ic('x')}</button><span class="ed-title">Enregistrer un son</span><span></span></div>
      <div class="rec-body"><div class="rec-time">0:00</div><p class="rec-hint">Appuie pour commencer. 2 minutes maximum.</p>
        <button class="rec-btn" data-a="toggle" aria-label="Enregistrer">${ic('mic', 36)}</button>
        <audio controls hidden></audio>
        <div class="row" hidden data-r="after"><button class="btn ghost" data-a="redo">Refaire</button><button class="btn" data-a="use">Utiliser ce son</button></div></div></div>`);
    document.body.appendChild(root); document.body.classList.add('lock');
    const time = $('.rec-time', root), hint = $('.rec-hint', root), audio = $('audio', root), btn = $('.rec-btn', root), after = $('[data-r=after]', root);
    let mr = null, stream = null, chunks = [], t0 = 0, tick = 0, file = null, mime = '';
    const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    function done(f) { clearInterval(tick); if (mr && mr.state !== 'inactive') { mr.onstop = null; mr.stop(); } if (stream) stream.getTracks().forEach((t) => t.stop()); if (audio.src) URL.revokeObjectURL(audio.src); root.remove(); document.body.classList.remove('lock'); resolve(f || null); }
    async function start() {
      if (!window.MediaRecorder || !navigator.mediaDevices) { hint.textContent = 'Ton navigateur ne sait pas enregistrer. Utilise « Fichier » pour envoyer un son.'; return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch { hint.textContent = 'Micro refusé. Autorise le micro dans les réglages du navigateur.'; return; }
      mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
      chunks = []; mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      mr.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        clearInterval(tick); stream.getTracks().forEach((t) => t.stop());
        const base = (mr.mimeType || mime || 'audio/webm').split(';')[0];
        const ext = { 'audio/webm': 'weba', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg' }[base] || 'weba';
        file = new File(chunks, 'son-' + Date.now() + '.' + ext, { type: base });
        audio.src = URL.createObjectURL(file); audio.hidden = false; after.hidden = false; btn.hidden = true; hint.textContent = 'Écoute ton enregistrement.';
      };
      mr.start(); t0 = Date.now(); btn.classList.add('live'); btn.innerHTML = ic('stop', 34); hint.textContent = 'Enregistrement…';
      tick = setInterval(() => { const s = (Date.now() - t0) / 1000; time.textContent = fmt(s); if (s >= 120) mr.stop(); }, 250);
    }
    root.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'close') return done(null);
      if (a.dataset.a === 'toggle') return mr && mr.state === 'recording' ? mr.stop() : start();
      if (a.dataset.a === 'redo') { file = null; audio.hidden = true; after.hidden = true; btn.hidden = false; btn.classList.remove('live'); btn.innerHTML = ic('mic', 36); time.textContent = '0:00'; hint.textContent = 'Appuie pour recommencer.'; return; }
      if (a.dataset.a === 'use') return done(file);
    });
  });
}
