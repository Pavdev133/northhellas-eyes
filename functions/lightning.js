// Recent lightning over Northern Greece from EUMETSAT's MTG Lightning Imager (layer mtg_fd:li_afa,
// "accumulated flash area"), as one PNG for a fixed box, served from the site's own address so the
// 3D page can read its pixels (the EUMETSAT server sends no CORS headers). Cached 5 minutes.
// Box (CRS:84, lon/lat): 19.5,38.5 → 28,42.8. Each coloured pixel = a place with recent flashes.
const WMS = 'https://view.eumetsat.int/geoserver/wms';
const BOX = [19.5, 38.5, 28, 42.8];
const W = 680, H = 344;

export async function onRequestGet({ request, waitUntil }) {
  const cache = caches.default;
  const slot = Math.floor(Date.now() / 300000);
  const key = new Request(new URL(`/lightning?slot=${slot}`, request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  const q = new URLSearchParams({
    service: 'WMS', request: 'GetMap', version: '1.3.0', layers: 'mtg_fd:li_afa', styles: '',
    format: 'image/png', transparent: 'true', crs: 'CRS:84', bbox: BOX.join(','), width: String(W), height: String(H)
  });
  let res;
  try {
    const r = await fetch(`${WMS}?${q}`, { headers: { 'user-agent': 'Mozilla/5.0' } });
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !type.startsWith('image/')) throw new Error('bad answer');
    res = new Response(r.body, { headers: {
      'content-type': type, 'cache-control': 'public, max-age=300', 'access-control-allow-origin': '*',
      'x-box': BOX.join(',')
    } });
  } catch {
    return new Response('unavailable', { status: 503, headers: { 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
  }
  waitUntil(cache.put(key, res.clone()));
  return res;
}
