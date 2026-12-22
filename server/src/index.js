// Twin cut-out server (Cloudflare Worker + R2).
// The phone uploads its recording here. We keep it in R2, ask fal.ai to cut the
// person out (a video with a see-through background), copy the result back into
// R2 and hand the phone a link. The fal key lives only here, as a Worker secret.
//
//   POST /cutout?model=veed   body = the video   -> { id }
//   GET  /cutout/<id>                            -> { status, url? , error? }
//   GET  /f/<key>                                -> the stored file (fal reads inputs from here)
//   POST /hook/<id>?t=<token>                    <- fal tells us the cut-out is finished
//
// Group cards: one link, everyone adds their own part.
//   POST /group            JSON card details       -> { id, key }   (key = organiser's secret)
//   GET  /group/<id>                               -> card + parts (with cut-out status and links)
//   POST /group/<id>/part  JSON { name, job, ... } -> { pid }        (anyone with the link)
//   POST /group/<id>/edit?key=<key>  JSON { order?, remove?, card? } (organiser only)
//   POST /group/<id>/cover?key=<key> body = jpeg   (organiser only)
//   GET  /g/<id>/cover.jpg                         -> the card cover

const MODELS = {
  // VEED: made for people, commercial use OK. vp9 = one .webm with a see-through background.
  veed: { app: 'veed/video-background-removal', input: u => ({ video_url: u, output_codec: 'vp9', subject_is_person: true, refine_foreground_edges: true }) },
  // Bria VRMBG 3.0 (trained on licensed data).
  bria: { app: 'bria/video/background-removal/v3', input: u => ({ video_url: u, output_container_and_codec: 'webm_vp9' }) },
  // BiRefNet v2 (open model, cheapest).
  birefnet: { app: 'fal-ai/birefnet/v2/video', input: u => ({ video_url: u, video_output_type: 'VP9 (.webm)' }) },
};
const MAX_BYTES = 80 * 1024 * 1024;

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      const p = url.pathname;
      if (req.method === 'POST' && p === '/cutout') return await startCutout(req, env, url, cors);
      if (req.method === 'POST' && p === '/group') return await newGroup(req, env, cors);
      let g = p.match(/^\/group\/([a-z0-9]{10,40})(\/part|\/edit|\/cover)?$/);
      if (g && req.method === 'GET' && !g[2]) return await getGroup(g[1], env, url, cors);
      if (g && req.method === 'POST' && g[2] === '/part') return await addPart(req, g[1], env, cors);
      if (g && req.method === 'POST' && g[2] === '/edit') return await editGroup(req, g[1], env, url, cors);
      if (g && req.method === 'POST' && g[2] === '/cover') return await putCover(req, g[1], env, url, cors);
      g = p.match(/^\/g\/([a-z0-9]{10,40})\/cover\.jpg$/);
      if (g && req.method === 'GET') { const o = await env.BUCKET.get(`groups/${g[1]}/cover.jpg`); if (!o) return new Response('not found', { status: 404, headers: cors }); return new Response(o.body, { headers: { ...cors, 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=60' } }); }
      let m = p.match(/^\/cutout\/([a-z0-9-]{20,})$/);
      if (req.method === 'GET' && m) return await checkCutout(m[1], env, url, cors);
      m = p.match(/^\/f\/((?:in|out)\/[a-z0-9-]{20,}\.(?:mp4|webm|mov))$/);
      if ((req.method === 'GET' || req.method === 'HEAD') && m) {
        const r = await serveFile(req, env, m[1], cors);
        if (env.DEBUG) await env.BUCKET.put('meta/last-file-request.json', JSON.stringify({ at: new Date().toISOString(), method: req.method, path: p, headers: Object.fromEntries(req.headers), status: r.status, out: Object.fromEntries(r.headers) }));
        return r;
      }
      m = p.match(/^\/hook\/([a-z0-9-]{20,})$/);
      if (req.method === 'POST' && m) return await falHook(req, m[1], env, url, cors);
      if (env.DEBUG && p.startsWith('/f/')) await env.BUCKET.put('meta/last-miss.json', JSON.stringify({ at: new Date().toISOString(), method: req.method, path: p, headers: Object.fromEntries(req.headers) }));
      if (p === '/') return json({ ok: true, service: 'twin-cutout' }, 200, cors);
      return json({ error: 'not found' }, 404, cors);
    } catch (e) {
      return json({ error: String(e && e.message || e) }, 500, cors);
    }
  },
};

function corsHeaders(req, env) {
  const origin = req.headers.get('Origin') || '';
  const ok = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : (env.ALLOWED_ORIGINS || '').split(',')[0].trim(),
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Test-Key',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range',
    'Vary': 'Origin',
  };
}
const json = (o, s, h) => new Response(JSON.stringify(o), { status: s, headers: { ...h, 'Content-Type': 'application/json' } });

async function startCutout(req, env, url, cors) {
  // Only our web page may start jobs (a test key lets us run checks from elsewhere).
  const origin = req.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).includes(origin)
    || (env.TEST_KEY && req.headers.get('X-Test-Key') === env.TEST_KEY);
  if (!allowed) return json({ error: 'not allowed' }, 403, cors);

  const model = url.searchParams.get('model') || env.DEFAULT_MODEL || 'veed';
  const cfg = MODELS[model];
  if (!cfg) return json({ error: 'unknown model' }, 400, cors);
  const len = +req.headers.get('Content-Length') || 0;
  if (len > MAX_BYTES) return json({ error: 'too big' }, 413, cors);

  // Daily cap, counted in R2.
  const day = new Date().toISOString().slice(0, 10);
  const capKey = `meta/count-${day}`;
  const cur = await env.BUCKET.get(capKey);
  const n = cur ? +(await cur.text()) || 0 : 0;
  if (n >= (+env.DAILY_CAP || 20)) return json({ error: 'daily limit reached' }, 429, cors);
  await env.BUCKET.put(capKey, String(n + 1));

  const type = (req.headers.get('Content-Type') || '').split(';')[0];
  const ext = /webm/.test(type) ? 'webm' : /quicktime/.test(type) ? 'mov' : 'mp4';
  const id = crypto.randomUUID();
  const inKey = `in/${id}.${ext}`;
  const body = await req.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return json({ error: 'too big' }, 413, cors);
  if (body.byteLength < 1000) return json({ error: 'empty video' }, 400, cors);
  await env.BUCKET.put(inKey, body, { httpMetadata: { contentType: type || `video/${ext}` } });

  const videoUrl = `${url.origin}/f/${inKey}`;
  // fal calls us back when it's done (we ask fal not to store the answer, so it may not be fetchable later).
  const token = crypto.randomUUID();
  const hook = encodeURIComponent(`${url.origin}/hook/${id}?t=${token}`);
  const r = await fetch(`https://queue.fal.run/${cfg.app}?fal_webhook=${hook}`, {
    method: 'POST',
    headers: {
      Authorization: `Key ${env.FAL_KEY}`, 'Content-Type': 'application/json',
      'X-Fal-Store-IO': '0',                                       // don't keep our request/response on fal
      'X-Fal-Object-Lifecycle-Preference': JSON.stringify({ expiration_duration_seconds: 3600 }), // fal's copy of the result expires in an hour
    },
    body: JSON.stringify(cfg.input(videoUrl)),
  });
  const sub = await r.json().catch(() => ({}));
  if (!r.ok || !sub.request_id) {
    await env.BUCKET.delete(inKey);
    return json({ error: 'cut-out service refused: ' + r.status + ' ' + JSON.stringify(sub).slice(0, 300) }, 502, cors);
  }
  const job = { id, model, inKey, token, status: 'working', fal: { id: sub.request_id, status_url: sub.status_url, response_url: sub.response_url }, started: Date.now() };
  await env.BUCKET.put(`jobs/${id}.json`, JSON.stringify(job));
  return json({ id, model }, 200, cors);
}

async function checkCutout(id, env, url, cors) {
  const o = await env.BUCKET.get(`jobs/${id}.json`);
  if (!o) return json({ error: 'not found' }, 404, cors);
  const job = await o.json();
  if (job.status !== 'working') return json(view(job, url), 200, cors);

  const auth = { Authorization: `Key ${env.FAL_KEY}` };
  const s = await (await fetch(job.fal.status_url, { headers: auth })).json().catch(() => ({}));
  if (s.status !== 'COMPLETED') return json({ status: 'working', queue: s.status || 'unknown', position: s.queue_position }, 200, cors);
  // Finished on fal but the call-back hasn't arrived yet: try to fetch the answer ourselves.
  const res = await fetch(job.fal.response_url, { headers: auth });
  if (!res.ok) return json({ status: 'working', queue: 'FINISHING' }, 200, cors);
  await finish(job, await res.json().catch(() => ({})), env);
  return json(view(job, url), 200, cors);
}

async function falHook(req, id, env, url, cors) {
  try { return await falHook2(req, id, env, url, cors); }
  catch (e) { if (env.DEBUG) await env.BUCKET.put('meta/hook-error.json', JSON.stringify({ at: new Date().toISOString(), id, error: String(e && e.stack || e) })); throw e; }
}
async function falHook2(req, id, env, url, cors) {
  if (env.DEBUG) await env.BUCKET.put('meta/hook-seen.json', JSON.stringify({ at: new Date().toISOString(), id }));
  const o = await env.BUCKET.get(`jobs/${id}.json`);
  if (!o) return json({ error: 'not found' }, 404, cors);
  const job = await o.json();
  if (url.searchParams.get('t') !== job.token) return json({ error: 'not allowed' }, 403, cors);
  if (job.status !== 'working') return json({ ok: true }, 200, cors);
  const b = await req.json().catch(() => ({}));
  if (b.status && b.status !== 'OK') { job.status = 'failed'; job.error = JSON.stringify(b.error || b.payload || b).slice(0, 400); await env.BUCKET.put(`jobs/${id}.json`, JSON.stringify(job)); await env.BUCKET.delete(job.inKey); }
  else await finish(job, b.payload || b, env);
  return json({ ok: true }, 200, cors);
}

async function finish(job, out, env) {
  const file = findVideo(out);
  if (!file) {
    job.status = 'failed'; job.error = 'no video came back: ' + JSON.stringify(out).slice(0, 400);
  } else {
    const v = await fetch(file.url);
    const kind = (file.content_type || '') + ' ' + (file.file_name || '') + ' ' + file.url;
    const ext = /webm/.test(kind) ? 'webm' : /quicktime|\.mov/.test(kind) ? 'mov' : 'mp4';
    job.outKey = `out/${job.id}.${ext}`;
    if (!v.ok) throw new Error("download " + v.status);
    await env.BUCKET.put(job.outKey, await v.arrayBuffer(), { httpMetadata: { contentType: /^video\//.test(file.content_type || '') ? file.content_type : `video/${ext}` } });
    job.status = 'done'; job.raw = out; job.done = Date.now();
    // Best effort: remove fal's copies (needs an admin key; otherwise they expire in an hour).
    await fetch(`https://api.fal.ai/v1/models/requests/${job.fal.id}/payloads`, { method: 'DELETE', headers: { Authorization: `Key ${env.FAL_KEY}` } }).then(r => { job.falDelete = r.status; }).catch(() => {});
  }
  await env.BUCKET.delete(job.inKey);                          // the original recording isn't needed any more
  await env.BUCKET.put(`jobs/${job.id}.json`, JSON.stringify(job));
}

function view(job, url) {
  return job.status === 'done'
    ? { status: 'done', model: job.model, url: `${url.origin}/f/${job.outKey}`, seconds: Math.round((job.done - job.started) / 1000) }
    : { status: job.status, error: job.error };
}

// fal answers differ per model; take the first video file in the answer.
function findVideo(o) {
  let hit = null;
  const walk = v => {
    if (hit || !v || typeof v !== 'object') return;
    if (typeof v.url === 'string' && (/video/.test(v.content_type || '') || /\.(webm|mp4|mov)(\?|$)/.test(v.url))) { hit = v; return; }
    for (const k of Object.keys(v)) walk(v[k]);
  };
  walk(o);
  return hit;
}

async function serveFile(req, env, key, cors) {
  const range = req.headers.get('Range');
  const o = await env.BUCKET.get(key, range ? { range: req.headers } : undefined);
  if (!o) return new Response('not found', { status: 404, headers: cors });
  const h = new Headers(cors);
  o.writeHttpMetadata(h);
  h.set('Accept-Ranges', 'bytes');
  h.set('Cache-Control', 'private, max-age=3600');
  if (range && o.range) {
    const { offset = 0, length = o.size - offset } = o.range;
    h.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${o.size}`);
    h.set('Content-Length', String(length));
    return new Response(req.method === 'HEAD' ? null : o.body, { status: 206, headers: h });
  }
  h.set('Content-Length', String(o.size));
  return new Response(req.method === 'HEAD' ? null : o.body, { status: 200, headers: h });
}

// ---------- group cards ----------
const rid = () => crypto.randomUUID().replace(/-/g, '').slice(0, 20);
const clip = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
const num = (v, lo, hi, d) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
function cardFields(b) {
  const o = {};
  for (const [k, n] of [['occ', 20], ['who', 40], ['from', 40], ['frame', 20], ['gift', 20], ['note', 120], ['phone', 30], ['call', 200]]) if (k in b) o[k] = clip(b[k], n);
  if ('amt' in b) o.amt = num(b.amt, 0, 500, 0);
  if ('at' in b) o.at = num(b.at, 0, 4e12, 0);
  return o;
}
function partFields(b) {
  return { name: clip(b.name, 40), job: /^[a-z0-9-]{20,}$/.test(b.job || '') ? b.job : '', height: num(b.height, 0.5, 2.2, 1.7), tin: num(b.tin, 0, 120, 0), tout: num(b.tout, 0, 120, 30), dur: num(b.dur, 0, 120, 30), ...(Array.isArray(b.lit) && b.lit.length === 3 ? { lit: b.lit.map(v => num(v, 0.33, 3, 1)) } : {}) };
}
async function readGroup(id, env) { const o = await env.BUCKET.get(`groups/${id}/card.json`); return o ? await o.json() : null; }
const saveGroup = (g, env) => env.BUCKET.put(`groups/${g.id}/card.json`, JSON.stringify(g));
function originOK(req, env) {
  const origin = req.headers.get('Origin') || '';
  return (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).includes(origin) || (env.TEST_KEY && req.headers.get('X-Test-Key') === env.TEST_KEY);
}
async function newGroup(req, env, cors) {
  if (!originOK(req, env)) return json({ error: 'not allowed' }, 403, cors);
  const b = await req.json().catch(() => ({}));
  const g = { id: rid(), key: rid(), created: Date.now(), ...cardFields(b), parts: [] };
  if (b.part) g.parts.push({ pid: rid(), at: Date.now(), ...partFields(b.part) });
  await saveGroup(g, env);
  return json({ id: g.id, key: g.key, pid: g.parts[0] && g.parts[0].pid }, 200, cors);
}
async function addPart(req, id, env, cors) {
  if (!originOK(req, env)) return json({ error: 'not allowed' }, 403, cors);
  const g = await readGroup(id, env); if (!g) return json({ error: 'not found' }, 404, cors);
  if (g.parts.length >= 6) return json({ error: 'full' }, 409, cors);
  const part = { pid: rid(), at: Date.now(), ...partFields(await req.json().catch(() => ({}))) };
  if (!part.job) return json({ error: 'no video' }, 400, cors);
  g.parts.push(part); await saveGroup(g, env);
  return json({ pid: part.pid }, 200, cors);
}
async function editGroup(req, id, env, url, cors) {
  const g = await readGroup(id, env); if (!g) return json({ error: 'not found' }, 404, cors);
  if (url.searchParams.get('key') !== g.key) return json({ error: 'not allowed' }, 403, cors);
  const b = await req.json().catch(() => ({}));
  if (Array.isArray(b.order)) { const by = Object.fromEntries(g.parts.map(p => [p.pid, p])); const seen = new Set(); g.parts = [...b.order.filter(k => by[k] && !seen.has(k) && seen.add(k)).map(k => by[k]), ...g.parts.filter(p => !seen.has(p.pid))]; }
  if (b.remove) g.parts = g.parts.filter(p => p.pid !== b.remove);
  if (b.part && b.part.pid) { const p = g.parts.find(x => x.pid === b.part.pid); if (p) Object.assign(p, partFields({ ...p, ...b.part })); }
  if (b.card) Object.assign(g, cardFields(b.card));
  await saveGroup(g, env);
  return json({ ok: true }, 200, cors);
}
async function putCover(req, id, env, url, cors) {
  const g = await readGroup(id, env); if (!g) return json({ error: 'not found' }, 404, cors);
  if (url.searchParams.get('key') !== g.key) return json({ error: 'not allowed' }, 403, cors);
  const body = await req.arrayBuffer(); if (body.byteLength > 2e6) return json({ error: 'too big' }, 413, cors);
  await env.BUCKET.put(`groups/${id}/cover.jpg`, body, { httpMetadata: { contentType: 'image/jpeg' } });
  g.cover = Date.now(); await saveGroup(g, env);
  return json({ ok: true }, 200, cors);
}
async function getGroup(id, env, url, cors) {
  const g = await readGroup(id, env); if (!g) return json({ error: 'not found' }, 404, cors);
  const parts = await Promise.all(g.parts.map(async p => {
    let status = 'working', link = '';
    const o = p.job && await env.BUCKET.get(`jobs/${p.job}.json`);
    if (o) {
      const job = await o.json();
      if (job.status === 'working') { const r = await checkCutout(p.job, env, url, cors).catch(() => null); const v = r && await r.json().catch(() => ({})); if (v && v.status === 'done') { status = 'done'; link = v.url; } else if (v && v.status === 'failed') status = 'failed'; }
      else { const v = view(job, url); status = v.status; link = v.url || ''; }
    } else status = 'failed';
    const { job, ...rest } = p;
    return { ...rest, status, url: link };
  }));
  const { key, ...card } = g;
  return json({ ...card, parts, cover: g.cover ? `${url.origin}/g/${id}/cover.jpg?v=${g.cover}` : '' }, 200, cors);
}
