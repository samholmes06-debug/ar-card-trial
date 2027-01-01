// dottio.co.uk. The printed codes, the pages, and later the website and the app's links all come through here.
// Real prints have 12 characters, and the app's server looks after those.
// SAME: the test print was made with a shorter code, so it's sent on to a real one. Everybody in that dottio is made up.
const SAME = { '7K2MQ9WD': 'JRTESAQP29CV' };
const PRINT = /^[2-9A-HJKMNP-TV-Z]{12}$/;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', jpg: 'image/jpeg', webp: 'image/webp', webm: 'video/webm', mp4: 'video/mp4', woff2: 'font/woff2' };

export default {
  async fetch(request, env) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    const url = new URL(request.url);
    if (url.hostname.startsWith('www.')) { url.hostname = url.hostname.slice(4); return Response.redirect(url, 301); }
    const code = url.pathname.replace(/^\/|\/$/g, '').toUpperCase(), same = Object.hasOwn(SAME, code) && SAME[code];
    if (same) return new Response(null, { status: 302, headers: { Location: url.origin + '/' + same, 'Cache-Control': 'no-store' } });
    if (PRINT.test(code) && env.APP) {
      if (url.pathname !== '/' + code) return Response.redirect(url.origin + '/' + code, 302);
      const res = await env.APP.fetch(url.origin + '/p/' + code, { method: request.method });
      if ((res.headers.get('Content-Type') || '').startsWith('text/html')) return res;
      await res.body?.cancel();                               // no page for prints on the server yet: the usual "not found" page below
    }
    const out = await part(request, await file(env, url.pathname));
    out.headers.set('X-Robots-Tag', 'noindex');               // not in search results until the real website is here
    out.headers.set('X-Content-Type-Options', 'nosniff');
    out.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    out.headers.set('Permissions-Policy', 'camera=(self), geolocation=(), microphone=()');
    return request.method === 'HEAD' ? new Response(null, out) : out;
  },
  // Copies every page and picture into the store, so nothing depends on GitHub afterwards.
  async scheduled(event, env) {
    const list = await (await fetch(env.SOURCE + 'files.json')).json();
    for (const name of list) if (!(await env.FILES.get(env.VERSION + '/' + name, 'stream'))) await copy(env, name);
  },
};

async function copy(env, name) {
  const res = await fetch(env.SOURCE + 'public/' + name);
  if (!res.ok) return null;
  const body = await res.arrayBuffer();
  await env.FILES.put(env.VERSION + '/' + name, body);
  return body;
}

async function file(env, path) {
  let name = path.slice(1); if (!name || name.endsWith('/')) name += 'index.html';
  const type = TYPES[name.split('.').pop()], get = n => env.FILES.get(env.VERSION + '/' + n, 'arrayBuffer');
  const body = type && !/\.\.|%|\/\//.test(name) ? await get(name) : null;
  if (body) return new Response(body, { headers: { 'Content-Type': type, 'Cache-Control': type.startsWith('text/html') ? 'no-cache' : 'public, max-age=3600' } });
  return new Response(await get('404.html') || 'Not found', { status: 404, headers: { 'Content-Type': TYPES.html } });
}

// iPhones only play a video if the server can send it in parts, so cut the part here.
async function part(request, res) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range') || '');
  if (!m || res.status !== 200) return res;
  const all = await res.arrayBuffer(), from = +m[1], to = Math.min(m[2] ? +m[2] : Infinity, all.byteLength - 1), headers = new Headers(res.headers);
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${all.byteLength}` } });
  headers.set('Accept-Ranges', 'bytes'); headers.set('Content-Range', `bytes ${from}-${to}/${all.byteLength}`); headers.set('Content-Length', to - from + 1);
  return new Response(all.slice(from, to + 1), { status: 206, headers });
}
