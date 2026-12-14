// Where there is snow on the ground across Northern Greece, for the camera map's «Χιόνι» layer.
// A 0.25° grid (Open-Meteo snow depth + last hour's snowfall), only points with snow are returned.
// Cached 2 hours at the edge: snow cover changes slowly and this keeps the free API well within limits.
const OM = 'https://api.open-meteo.com/v1/forecast';
const LAT = [39.75, 41.75];
const LON = [20.75, 26.5];
const STEP = 0.25;

export async function onRequestGet({ request, waitUntil }) {
  const cache = caches.default;
  const key = new Request(new URL('/snow?v=1', request.url).toString());
  const hit = await cache.match(key);
  if (hit) return hit;
  const pts = [];
  for (let la = LAT[0]; la <= LAT[1] + 1e-9; la += STEP) for (let lo = LON[0]; lo <= LON[1] + 1e-9; lo += STEP) pts.push([+la.toFixed(2), +lo.toFixed(2)]);
  const out = [];
  // a few requests of ~80 points each keep the URLs short
  for (let i = 0; i < pts.length; i += 80) {
    const part = pts.slice(i, i + 80);
    const q = new URLSearchParams({
      latitude: part.map((p) => p[0]).join(','),
      longitude: part.map((p) => p[1]).join(','),
      current: 'snow_depth,snowfall',
      timezone: 'Europe/Athens'
    });
    try {
      const r = await fetch(`${OM}?${q}`);
      if (!r.ok) continue;
      const d = await r.json();
      (Array.isArray(d) ? d : [d]).forEach((x, j) => {
        const c = x.current || {};
        const depth = Math.round((c.snow_depth || 0) * 100); // m → cm
        const fall = Math.round((c.snowfall || 0) * 10) / 10; // cm in the last hour
        if (depth >= 1 || fall > 0) out.push([part[j][0], part[j][1], depth, fall]);
      });
    } catch { /* leave this part out */ }
  }
  const res = new Response(JSON.stringify({ step: STEP, at: Date.now(), pts: out }), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=7200', 'access-control-allow-origin': '*' }
  });
  waitUntil(cache.put(key, res.clone()));
  return res;
}
