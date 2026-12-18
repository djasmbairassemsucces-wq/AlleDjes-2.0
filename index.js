// Allédjes 2.0 — Worker Cloudflare : médias (R2) + assistant IA (Workers AI)
// Secrets / variables requis : NHOST_JWT_SECRET (secret), ALLOWED_ORIGINS (variable).
// Liaisons : MEDIA (bucket R2), AI (Workers AI).

const KINDS = {
  'post-image': { max: 15e6, types: { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' } },
  avatar: { max: 5e6, types: { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } },
  cover: { max: 8e6, types: { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } },
  'post-video': { max: 50e6, types: { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' } },
  'post-audio': {
    max: 25e6,
    types: {
      'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac',
      'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/webm': 'weba',
    },
  },
};

const AI_KINDS = {
  'Idée de vidéo courte': 'Propose une idée de vidéo courte (30 secondes) avec une structure en 3 plans.',
  'Scénario de mini-film': 'Écris un mini-scénario : personnage, objectif, obstacle, dénouement, en 5 courtes scènes.',
  'Légende pour une publication': 'Écris 3 légendes courtes et engageantes pour une publication, avec 2 ou 3 hashtags.',
  "Concept d'affiche": "Décris un concept d'affiche : titre, image principale, couleurs, texte à afficher.",
  'Idée de challenge': 'Invente un challenge créatif réalisable en moins d’une heure, avec règles et critères.',
  'Idée de chanson': 'Propose le thème, la structure (couplet/refrain) et une accroche pour une chanson ou un slam, sans reprendre de chanson existante.',
};
const AI_SYSTEM =
  "Tu es l'assistant créatif d'Allédjes, une communauté de jeunes de 15 à 25 ans (Tchad et Afrique francophone). " +
  'Réponds toujours en français simple, positif et concret, en moins de 180 mots. ' +
  "N'encourage jamais la violence, la haine, le harcèlement ni le partage d'informations privées. " +
  'Si la demande est dangereuse ou inappropriée, refuse poliment et propose une idée positive à la place.';

const aiHits = new Map(); // limite « au mieux » par instance : 20 demandes / heure / utilisateur

function origins(env) { return (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean); }
function corsHeaders(req, env) {
  const o = req.headers.get('Origin');
  const list = origins(env);
  const h = {
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization,Content-Type,Range',
    'Access-Control-Expose-Headers': 'Content-Range,Accept-Ranges,Content-Length',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (o && (list.includes(o) || list.includes('*'))) h['Access-Control-Allow-Origin'] = o;
  return h;
}
function json(data, status, cors) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...cors } });
}
function b64u(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function userId(req, env) {
  const h = req.headers.get('Authorization') || '';
  if (!h.startsWith('Bearer ') || !env.NHOST_JWT_SECRET) return null;
  const parts = h.slice(7).split('.');
  if (parts.length !== 3) return null;
  try {
    const head = JSON.parse(new TextDecoder().decode(b64u(parts[0])));
    if (head.alg !== 'HS256') return null;
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.NHOST_JWT_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('HMAC', key, b64u(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
    if (!ok) return null;
    const p = JSON.parse(new TextDecoder().decode(b64u(parts[1])));
    if (p.exp && p.exp * 1000 < Date.now()) return null;
    const uid = p['https://hasura.io/jwt/claims'] && p['https://hasura.io/jwt/claims']['x-hasura-user-id'];
    return /^[0-9a-f-]{36}$/i.test(uid || '') ? uid.toLowerCase() : null;
  } catch { return null; }
}

export default {
  async fetch(req, env) {
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url);
    const path = url.pathname;

    try {
      // Lecture des médias (clés impossibles à deviner, cache long)
      if (path.startsWith('/m/') && (req.method === 'GET' || req.method === 'HEAD')) {
        const key = decodeURIComponent(path.slice(3));
        if (!/^[0-9a-f-]{36}\/[a-z-]+\/[0-9a-f-]{36}\.[a-z0-9]+$/.test(key)) return new Response('Not found', { status: 404, headers: cors });
        const obj = await env.MEDIA.get(key, req.headers.has('range') ? { range: req.headers } : undefined);
        if (!obj) return new Response('Not found', { status: 404, headers: cors });
        const h = new Headers(cors);
        obj.writeHttpMetadata(h);
        h.set('ETag', obj.httpEtag);
        h.set('Accept-Ranges', 'bytes');
        h.set('Cache-Control', 'public, max-age=31536000, immutable');
        h.set('X-Content-Type-Options', 'nosniff');
        h.set('Cross-Origin-Resource-Policy', 'cross-origin');
        if (url.searchParams.get('dl')) h.set('Content-Disposition', 'attachment; filename="alledjes-' + key.split('/').pop() + '"');
        let status = 200;
        const r = obj.range;
        if (r) {
          let start, end;
          if ('suffix' in r) { start = obj.size - r.suffix; end = obj.size - 1; }
          else { start = r.offset || 0; end = start + (r.length === undefined ? obj.size - start : r.length) - 1; }
          h.set('Content-Range', `bytes ${start}-${end}/${obj.size}`);
          h.set('Content-Length', String(end - start + 1));
          status = 206;
        } else h.set('Content-Length', String(obj.size));
        return new Response(req.method === 'HEAD' ? null : obj.body, { status, headers: h });
      }

      // Tout le reste exige un utilisateur connecté
      const uid = await userId(req, env);
      if (!uid) return json({ error: 'Non autorisé' }, 401, cors);

      if (path === '/upload' && req.method === 'POST') {
        const kind = KINDS[url.searchParams.get('kind')];
        if (!kind) return json({ error: 'Type inconnu' }, 400, cors);
        const type = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        const ext = kind.types[type];
        if (!ext) return json({ error: 'Format de fichier non accepté' }, 415, cors);
        const len = Number(req.headers.get('content-length') || 0);
        if (!len) return json({ error: 'Taille inconnue' }, 411, cors);
        if (len > kind.max) return json({ error: 'Fichier trop lourd (max ' + Math.round(kind.max / 1e6) + ' Mo)' }, 413, cors);
        const key = `${uid}/${url.searchParams.get('kind')}/${crypto.randomUUID()}.${ext}`;
        await env.MEDIA.put(key, req.body, { httpMetadata: { contentType: type } });
        return json({ key }, 201, cors);
      }

      if (path.startsWith('/m/') && req.method === 'DELETE') {
        const key = decodeURIComponent(path.slice(3));
        if (!key.startsWith(uid + '/')) return json({ error: 'Interdit' }, 403, cors);
        await env.MEDIA.delete(key);
        return json({ ok: true }, 200, cors);
      }

      if (path === '/account' && req.method === 'DELETE') {
        let cursor, n = 0;
        do {
          const l = await env.MEDIA.list({ prefix: uid + '/', cursor, limit: 500 });
          if (l.objects.length) { await env.MEDIA.delete(l.objects.map((o) => o.key)); n += l.objects.length; }
          cursor = l.truncated ? l.cursor : undefined;
        } while (cursor);
        return json({ deleted: n }, 200, cors);
      }

      if (path === '/ai' && req.method === 'POST') {
        if (!env.AI) return json({ error: 'IA non configurée' }, 503, cors);
        const now = Date.now();
        const hits = (aiHits.get(uid) || []).filter((t) => now - t < 3600e3);
        if (hits.length >= 20) return json({ error: 'Limite atteinte, réessaie dans une heure.' }, 429, cors);
        hits.push(now); aiHits.set(uid, hits);
        const body = await req.json().catch(() => ({}));
        const task = AI_KINDS[body.kind];
        const idea = String(body.idea || '').trim().slice(0, 400);
        if (!task || !idea) return json({ error: 'Demande invalide' }, 400, cors);
        const out = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
          messages: [{ role: 'system', content: AI_SYSTEM }, { role: 'user', content: `${task}\n\nIdée de la personne : « ${idea} »` }],
          max_tokens: 450,
        });
        return json({ text: String(out.response || '').trim() }, 200, cors);
      }

      return json({ error: 'Introuvable' }, 404, cors);
    } catch (e) {
      return json({ error: 'Erreur serveur' }, 500, cors);
    }
  },
};
