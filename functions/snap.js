// A camera's still image served from the site's own address, so the browser may
// draw it on a canvas for the screenshot button (the camera hosts send no CORS headers).
//   /snap?u=<image url>   – only the camera image hosts below are allowed
const HOSTS = ['cams.elaticam.com', 'images-webcams.windy.com'];

export async function onRequestGet({ request }) {
  const u = new URL(request.url).searchParams.get('u') || '';
  let src;
  try { src = new URL(u); } catch { return new Response('bad url', { status: 400 }); }
  if (src.protocol !== 'https:' || !HOSTS.includes(src.hostname)) return new Response('host not allowed', { status: 403 });
  try {
    const r = await fetch(src.toString(), { headers: { 'user-agent': 'Mozilla/5.0' }, cf: { cacheTtl: 60, cacheEverything: true } });
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !type.startsWith('image/')) return new Response('no image', { status: 502 });
    return new Response(r.body, {
      headers: {
        'content-type': type,
        'cache-control': 'public, max-age=60',
        'access-control-allow-origin': '*'
      }
    });
  } catch {
    return new Response('unreachable', { status: 502 });
  }
}
