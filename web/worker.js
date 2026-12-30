// dottio.co.uk. The printed codes, the pages, and later the website and the app's links all come through here.
// CARDS: the code on a print, and the page it opens. For now there's only the test print.
const CARDS = { '7K2MQ9WD': '/scan/' };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname.startsWith('www.')) { url.hostname = url.hostname.slice(4); return Response.redirect(url, 301); }
    const code = url.pathname.replace(/^\/|\/$/g, '').toUpperCase(), page = Object.hasOwn(CARDS, code) && CARDS[code];
    const res = await env.ASSETS.fetch(page ? new Request(new URL(page, url), request) : request);
    const out = await part(request, res);
    out.headers.set('X-Robots-Tag', 'noindex');               // not in search results until the real website is here
    out.headers.set('X-Content-Type-Options', 'nosniff');
    out.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    out.headers.set('Permissions-Policy', 'camera=(self), geolocation=(), microphone=()');
    return out;
  },
};

// iPhones only play a video if the server can send it in parts, and the file store sends whole files, so cut the part here.
async function part(request, res) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range') || '');
  if (!m || res.status !== 200) return new Response(res.body, res);
  const all = await res.arrayBuffer(), from = +m[1], to = Math.min(m[2] ? +m[2] : Infinity, all.byteLength - 1), headers = new Headers(res.headers);
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${all.byteLength}` } });
  headers.set('Accept-Ranges', 'bytes'); headers.set('Content-Range', `bytes ${from}-${to}/${all.byteLength}`); headers.set('Content-Length', to - from + 1);
  return new Response(all.slice(from, to + 1), { status: 206, headers });
}
