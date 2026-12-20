/*
 * Όλυμπος 3D – demo.
 * MapLibre GL with keyless sources: AWS Terrain Tiles (elevation, Terrarium encoding) and Esri World Imagery
 * (the same satellite layer as the #map on the homepage). Cameras come from /cams.js (ll + dir); each one is a
 * "window" standing on the terrain. The chosen camera plays its live stream right there on the mountain, and
 * «Μπες στην κάμερα» flies to the camera's own viewpoint and wipes from the 3D view into the real picture.
 * Weather comes from the site's own /weather function (Open-Meteo); snow or rain falls on screen when it
 * really does on Olympus. URL switches for previewing: ?sky=day|golden|dusk|night, ?fx=snow|rain, ?intro=0.
 */
(() => {
  'use strict';

  const IDS = ['litochoro', 'litochoroplateia', 'fotina', 'panteleimonas', 'platamonas', 'neoiporoi',
    'katerini', 'nokat', 'makrigialos', 'kastania', 'neraida'];
  // Two cameras on the same roof get their windows nudged apart (pixels); the dot stays on the true spot.
  const NUDGE = { litochoro: -52, litochoroplateia: 52, panteleimonas: -52, platamonas: 52, katerini: -40, nokat: 40 };
  const MYTIKAS = [22.3586, 40.0858];
  const REFRESH_MS = 60000;
  const CONE_KM = 6, CONE_HALF = 22;
  const EXAG = 1.35;

  const CAMS = (window.NHE_CAMS || []).filter((c) => IDS.includes(c.id) && c.ll)
    .sort((a, b) => IDS.indexOf(a.id) - IDS.indexOf(b.id));
  const camById = (id) => CAMS.find((c) => c.id === id);
  const $ = (s) => document.querySelector(s);
  const params = new URLSearchParams(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 700px)').matches;
  const DIRS = ['Βόρεια', 'Βορειοανατολικά', 'Ανατολικά', 'Νοτιοανατολικά', 'Νότια', 'Νοτιοδυτικά', 'Δυτικά', 'Βορειοδυτικά'];
  const dirName = (d) => DIRS[Math.round((((d % 360) + 360) % 360) / 45) % 8];
  const fmt = (n) => Number(n).toLocaleString('el-GR');
  $('#introCount').textContent = CAMS.length;

  // ── Pictures (same sources and fallback as the main site) ──
  const windyImg = (id) => `https://images-webcams.windy.com/${String(id).slice(-2)}/${id}/current/full/${id}.jpg`;
  const bucket = () => Math.floor(Date.now() / REFRESH_MS);
  const bust = (u) => u + (u.includes('?') ? '&' : '?') + 't=' + bucket();
  const snapOf = (c) => c.snap || (c.windy ? windyImg(c.windy) : '');
  const altOf = (c) => (c.snap && c.windy ? windyImg(c.windy) : '');
  function setPic(img, cam) {
    const alt = altOf(cam);
    img.onerror = () => { if (alt && !img.dataset.alt) { img.dataset.alt = '1'; img.src = bust(alt); } };
    img.src = bust(img.dataset.alt && alt ? alt : snapOf(cam));
  }
  const pics = []; // [img, cam], refreshed every minute
  setInterval(() => pics.forEach(([img, cam]) => setPic(img, cam)), REFRESH_MS);

  // ── Geometry ──
  function dest([lng, lat], km, brg) {
    const R = 6371, d = km / R, b = brg * Math.PI / 180, p1 = lat * Math.PI / 180, l1 = lng * Math.PI / 180;
    const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
    const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
    return [l2 * 180 / Math.PI, p2 * 180 / Math.PI];
  }
  const lngLat = (c) => [c.ll[1], c.ll[0]];
  const hasDir = (c) => typeof c.dir === 'number';
  const coneIdx = {}; // camera id -> feature id (for the feature-state highlight)
  function cones() {
    return {
      type: 'FeatureCollection',
      features: CAMS.filter(hasDir).map((c, i) => {
        const o = lngLat(c), ring = [o];
        for (let a = -CONE_HALF; a <= CONE_HALF; a += 4) ring.push(dest(o, CONE_KM, c.dir + a));
        ring.push(o);
        coneIdx[c.id] = i;
        return { type: 'Feature', id: i, properties: { id: c.id }, geometry: { type: 'Polygon', coordinates: [ring] } };
      })
    };
  }

  // ── Map ──
  const esri = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
  const dem = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
  const HOME = { center: [22.42, 40.12], zoom: small ? 9.9 : 10.7, pitch: 70, bearing: 250 };
  const deepLink = camById(location.hash.slice(1));
  const withIntro = !reduced && !deepLink && params.get('intro') !== '0';
  const map = new maplibregl.Map({
    container: 'map',
    ...(withIntro ? { center: [22.8, 40.4], zoom: 7.4, pitch: 0, bearing: 0 } : HOME),
    maxPitch: 85, minZoom: 7, maxZoom: 16.5,
    maxBounds: [[20.6, 39.0], [24.2, 41.3]],
    attributionControl: false,
    style: {
      version: 8,
      sources: {
        sat: { type: 'raster', tiles: [esri], tileSize: 256, maxzoom: 18,
          attribution: 'Εικόνα © Esri, Maxar, Earthstar Geographics' },
        dem: { type: 'raster-dem', tiles: [dem], tileSize: 256, maxzoom: 14, encoding: 'terrarium',
          attribution: 'Ανάγλυφο: <a href="https://registry.opendata.aws/terrain-tiles/">AWS Terrain Tiles</a> · Καιρός: <a href="https://open-meteo.com/">Open-Meteo</a>' },
        hill: { type: 'raster-dem', tiles: [dem], tileSize: 256, maxzoom: 13, encoding: 'terrarium' },
        cones: { type: 'geojson', data: cones() }
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#22324f' } },
        { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': 0.08, 'raster-contrast': 0.06, 'raster-fade-duration': 200 } },
        { id: 'hill', type: 'hillshade', source: 'hill', paint: { 'hillshade-exaggeration': 0.35, 'hillshade-shadow-color': '#0b1630', 'hillshade-highlight-color': 'rgba(255,255,255,0.15)' } },
        { id: 'cones', type: 'fill', source: 'cones', paint: { 'fill-color': ['case', ['boolean', ['feature-state', 'on'], false], '#ffb24a', '#4eabe8'], 'fill-opacity': ['case', ['boolean', ['feature-state', 'on'], false], 0.26, 0.12] } },
        { id: 'cones-line', type: 'line', source: 'cones', paint: { 'line-color': ['case', ['boolean', ['feature-state', 'on'], false], '#ffb24a', '#9fd3ff'], 'line-width': 1.2, 'line-opacity': 0.65 } }
      ],
      terrain: { source: 'dem', exaggeration: EXAG },
      sky: {
        'sky-color': '#6aa7e0', 'horizon-color': '#dbe8f6', 'fog-color': '#c9d8ea',
        'sky-horizon-blend': 0.55, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.25, 'atmosphere-blend': 0.6
      }
    }
  });
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
  // Credits start folded into the (i) button, so they don't cover the map on phones.
  const foldCredits = () => { const a = document.querySelector('.maplibregl-ctrl-attrib'); if (a) a.classList.remove('maplibregl-compact-show'); };
  foldCredits(); map.once('styledata', foldCredits); map.once('load', foldCredits); map.once('idle', foldCredits);
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  map.touchPitch.enable();
  if (!('ontouchstart' in window)) $('#hint').textContent = 'Σύρε για να μετακινηθείς · δεξί κλικ ή Ctrl + σύρσιμο για να γυρίσεις';

  // ── Peaks and places ──
  const summit = document.createElement('div');
  summit.className = 'peak'; summit.innerHTML = '<b>Μύτικας</b>2.918 μ<small id="summitT"></small>';
  new maplibregl.Marker({ element: summit, anchor: 'bottom' }).setLngLat(MYTIKAS).addTo(map);
  [
    { t: 'peak', ll: [22.7036, 39.7975], h: '<b>Κίσσαβος</b>1.978 μ' },
    { t: 'place place--town', ll: [22.5025, 40.2719], h: 'Κατερίνη' },
    { t: 'place place--town', ll: [22.1880, 39.8940], h: 'Ελασσόνα' },
    { t: 'place', ll: [22.5800, 39.8870], h: 'Κοιλάδα των Τεμπών' },
    { t: 'place place--sea', ll: [22.8200, 40.1900], h: 'ΘΕΡΜΑΪΚΟΣ ΚΟΛΠΟΣ' }
  ].forEach((l) => {
    const el = document.createElement('div');
    el.className = l.t; el.innerHTML = l.h;
    new maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '0' }).setLngLat(l.ll).addTo(map);
  });

  // ── Camera windows + strip ──
  const markers = {}, chips = {};
  let current = null;
  CAMS.forEach((cam) => {
    const el = document.createElement('div');
    el.className = 'cm';
    el.innerHTML = `<span class="cm__stem"></span><span class="cm__dot"></span>
      <button class="cm__win" type="button" style="margin-left:${NUDGE[cam.id] || 0}px" aria-label="${cam.name.el}">
        <span class="cm__pic"><img alt="" loading="lazy"></span><i class="cm__live"></i><b class="cm__t"></b><span class="cm__tag">ΤΩΡΑ</span>
        <span class="cm__name">${cam.name.el.split(' – ')[0]}</span></button>`;
    const img = el.querySelector('img');
    setPic(img, cam); pics.push([img, cam]);
    el.querySelector('.cm__win').addEventListener('click', (e) => { e.stopPropagation(); stopTour(); select(cam.id, true); });
    markers[cam.id] = { el, m: new maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '0.35' }).setLngLat(lngLat(cam)).addTo(map) };

    const chip = document.createElement('button');
    chip.className = 'chip'; chip.type = 'button';
    chip.innerHTML = `<img alt="" loading="lazy"><i></i><span>${cam.name.el}</span>`;
    const ci = chip.querySelector('img');
    setPic(ci, cam); pics.push([ci, cam]);
    chip.addEventListener('click', () => { stopTour(); select(cam.id, true); });
    $('#strip').append(chip);
    chips[cam.id] = chip;
  });
  const sizeWindows = () => {
    const s = map.getZoom() < (small ? 10.6 : 10);
    Object.values(markers).forEach(({ el }) => el.classList.toggle('is-small', s));
  };
  map.on('zoom', sizeWindows); sizeWindows();

  // ── Live player: one stream at a time, shown in the chosen window or inside the camera view ──
  const HLSJS = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.min.js';
  const live = (() => {
    const video = document.createElement('video');
    video.muted = true; video.playsInline = true; video.autoplay = true;
    video.setAttribute('playsinline', ''); video.setAttribute('disablepictureinpicture', '');
    const nativeHls = !!video.canPlayType('application/vnd.apple.mpegurl');
    let hls = null, camId = null, timer = 0, playing = false, onState = () => {};
    let hlsJs = null;
    const loadHlsJs = () => (window.Hls ? Promise.resolve() : (hlsJs ||= new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = HLSJS; s.onload = ok; s.onerror = () => { hlsJs = null; no(); };
      document.head.append(s);
    })));
    const set = (p) => { playing = p; onState(p); };
    video.addEventListener('playing', () => { clearTimeout(timer); set(true); });
    function stop() {
      clearTimeout(timer); camId = null;
      if (hls) { hls.destroy(); hls = null; }
      video.removeAttribute('src'); video.load();
      set(false);
    }
    function start(cam) {
      if (camId === cam.id) return;
      stop();
      if (!cam.hls || cam.stillOnly) return;
      camId = cam.id;
      timer = setTimeout(() => { if (camId === cam.id && !playing) stop(); }, 15000); // no picture: keep the still
      if (nativeHls) { video.src = cam.hls; video.play().catch(() => {}); return; }
      if (!(window.MediaSource || window.ManagedMediaSource)) { stop(); return; }
      loadHlsJs().then(() => {
        if (camId !== cam.id || !window.Hls || !Hls.isSupported()) return;
        hls = new Hls({ liveSyncDurationCount: 3 });
        hls.on(Hls.Events.ERROR, (e, d) => { if (d.fatal) stop(); });
        hls.loadSource(cam.hls); hls.attachMedia(video);
        video.play().catch(() => {});
      }).catch(stop);
    }
    // Moving the element keeps the stream; a nudge to play() covers browsers that pause on move.
    function mount(parent, cb) { onState = cb; parent.append(video); video.play().catch(() => {}); cb(playing); }
    return { start, stop, mount, get playing() { return playing; } };
  })();

  function mountInWindow(id) {
    const el = markers[id].el;
    live.mount(el.querySelector('.cm__pic'), (p) => {
      el.classList.toggle('is-live', p);
      el.querySelector('.cm__tag').textContent = p ? '● LIVE' : 'ΤΩΡΑ';
    });
  }

  // ── Select a camera ──
  function setCone(id, on) {
    if (id in coneIdx && map.getSource('cones')) map.setFeatureState({ source: 'cones', id: coneIdx[id] }, { on });
  }
  function unselect() {
    if (!current) return;
    markers[current].el.classList.remove('is-on', 'is-live');
    chips[current].classList.remove('is-on');
    setCone(current, false);
    current = null;
  }
  function select(id, fly) {
    const cam = camById(id);
    if (!cam) return;
    if (current !== id) unselect();
    current = id;
    markers[id].el.classList.add('is-on');
    chips[id].classList.add('is-on');
    chips[id].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    setCone(id, true);
    $('#cardName').textContent = cam.name.el;
    const meta = [cam.area && cam.area.el, cam.alt ? `${fmt(cam.alt)} μ υψόμετρο` : '', hasDir(cam) ? `κοιτάει ${dirName(cam.dir)}` : ''].filter(Boolean);
    $('#cardMeta').textContent = meta.join(' · ');
    $('#cardLive').href = `/#cam/${cam.id}`;
    $('#cardEnter').hidden = !hasDir(cam);
    paintCardWx();
    $('#card').hidden = false;
    live.start(cam);
    mountInWindow(id);
    if (fly) flyTo(cam);
  }
  function flyTo(cam, duration) {
    stopOrbit();
    const brg = hasDir(cam) ? cam.dir : map.getBearing();
    // Stand a little behind and above the camera, looking the same way it looks.
    map.flyTo({ center: dest(lngLat(cam), 1.4, brg), bearing: brg, pitch: 68, zoom: small ? 12 : 12.6,
      duration: duration || 3000, essential: true, padding: { top: 0, left: 0, right: 0, bottom: small ? 170 : 0 } });
  }
  $('#cardClose').addEventListener('click', () => { $('#card').hidden = true; live.stop(); unselect(); });

  // ── «Μπες στην κάμερα»: fly to the camera's own eye, then wipe from 3D into the real picture ──
  const real = $('#real');
  const EYE_CAMS = CAMS.filter(hasDir);
  let saved = null, inReal = null, realTimer = 0;
  function enter(cam, { tour = false } = {}) {
    cam = cam || camById(current);
    if (!cam || !hasDir(cam)) return;
    if (!tour) stopTour();
    stopOrbit();
    if (!document.body.classList.contains('is-real')) {
      saved = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
    }
    if (current !== cam.id) select(cam.id, false);
    hideReal();
    const o = lngLat(cam);
    const ground = map.queryTerrainElevation(o) ?? (cam.alt || 0) * EXAG;
    const eye = ground + 60;
    const target = dest(o, 5, cam.dir);
    const opts = map.calculateCameraOptionsFromTo(new maplibregl.LngLat(o[0], o[1]), eye,
      new maplibregl.LngLat(target[0], target[1]), Math.max(0, eye - 260));
    document.body.classList.add('is-real');
    $('#realName').textContent = cam.name.el;
    $('#realDir').textContent = `🧭 κοιτάει ${dirName(cam.dir)} · ${Math.round(cam.dir)}°`;
    real.hidden = false; // name, compass and buttons show during the flight; the picture comes after
    inReal = cam.id;
    map.stop();
    map.flyTo({ ...opts, padding: { top: 0, left: 0, right: 0, bottom: 0 }, duration: reduced ? 0 : 4200, essential: true });
    map.once('moveend', () => { if (inReal === cam.id) showReal(cam); });
  }
  function setCut(pct) { real.style.setProperty('--cut', pct + '%'); $('#realHandle').setAttribute('aria-valuenow', String(Math.round(100 - pct))); }
  function hideReal() {
    clearTimeout(realTimer);
    real.classList.remove('is-in', 'is-live', 'is-shown');
    setCut(100);
  }
  function showReal(cam) {
    if (!document.body.classList.contains('is-real')) return;
    $('#realSite').href = `/#cam/${cam.id}`;
    const img = $('#realImg'); delete img.dataset.alt; setPic(img, cam);
    live.start(cam);
    live.mount($('#realMedia'), (p) => { real.classList.toggle('is-live', p); $('#realTag').textContent = p ? '● LIVE' : 'ΤΩΡΑ'; });
    real.hidden = false;
    real.classList.add('is-in', 'is-shown');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      setCut(0); // the real picture sweeps over the 3D view…
      realTimer = setTimeout(() => { if (real.classList.contains('is-in')) setCut(50); }, 2600); // …then halves to compare
    }));
  }
  function leave() {
    stopTour();
    hideReal(); inReal = null;
    real.hidden = true;
    document.body.classList.remove('is-real');
    if (current) mountInWindow(current);
    map.stop();
    if (saved) map.flyTo({ ...saved, duration: reduced ? 0 : 2600, essential: true });
  }
  function hop(step) {
    stopTour();
    const i = EYE_CAMS.findIndex((c) => c.id === inReal);
    enter(EYE_CAMS[(i + step + EYE_CAMS.length) % EYE_CAMS.length]);
  }
  $('#cardEnter').addEventListener('click', () => enter());
  $('#realBack').addEventListener('click', leave);
  $('#realPrev').addEventListener('click', () => hop(-1));
  $('#realNext').addEventListener('click', () => hop(1));
  addEventListener('keydown', (e) => {
    if (!inReal) return;
    if (e.key === 'Escape') leave();
    if (e.key === 'PageDown' || e.key === ']') hop(1);
    if (e.key === 'PageUp' || e.key === '[') hop(-1);
  });

  // Share one camera of the 3D view
  $('#cardShare').addEventListener('click', async () => {
    const cam = camById(current);
    if (!cam) return;
    const url = `${location.origin}/3d/#${cam.id}`;
    const btn = $('#cardShare');
    try {
      if (navigator.share) await navigator.share({ title: `${cam.name.el} · Όλυμπος 3D`, text: 'Δες την κάμερα πάνω στον Όλυμπο σε 3D', url });
      else { await navigator.clipboard.writeText(url); btn.textContent = '✓'; setTimeout(() => { btn.textContent = '↗'; }, 1800); }
    } catch { /* cancelled */ }
  });
  // Drag the line to compare the 3D view with the real picture
  (() => {
    const h = $('#realHandle');
    const at = (x) => setCut(Math.min(100, Math.max(0, 100 - (x / innerWidth) * 100)));
    h.addEventListener('pointerdown', (e) => {
      real.classList.remove('is-in'); real.classList.add('is-drag'); h.setPointerCapture(e.pointerId); at(e.clientX);
    });
    h.addEventListener('pointermove', (e) => { if (h.hasPointerCapture(e.pointerId)) at(e.clientX); });
    h.addEventListener('pointerup', () => real.classList.remove('is-drag'));
    h.addEventListener('keydown', (e) => {
      const now = 100 - parseFloat(real.style.getPropertyValue('--cut') || '50');
      if (e.key === 'ArrowLeft') setCut(Math.min(100, 100 - now + 5));
      if (e.key === 'ArrowRight') setCut(Math.max(0, 100 - now - 5));
    });
  })();

  // ── Sun: sky colours, light and the mountain's shadows follow the real Sun (or the time picked on the slider) ──
  const RAD = Math.PI / 180;
  function sunPos(date, lat, lon) {
    const d = date.getTime() / 864e5 + 2440587.5 - 2451545;
    const g = (357.529 + 0.98560028 * d) * RAD, q = 280.459 + 0.98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = (23.439 - 0.00000036 * d) * RAD;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / RAD;
    const dec = Math.asin(Math.sin(e) * Math.sin(L));
    const eqt = ((((q - ra) % 360) + 540) % 360 - 180) * 4;
    const utcMin = ((date.getTime() % 864e5) + 864e5) % 864e5 / 6e4;
    const H = ((utcMin + eqt + lon * 4) / 4 - 180) * RAD, la = lat * RAD;
    const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H)) / RAD;
    const az = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) / RAD + 180) % 360;
    return { el, az };
  }
  // Colour keyframes by sun elevation (degrees), blended in between
  const KEYS = [
    { e: -14, sky: '#050a1a', hor: '#16244a', fog: '#111b38', bright: 0.34, sat: -0.4, shade: 0.15 },
    { e: -7,  sky: '#26345f', hor: '#c97a63', fog: '#4b4c70', bright: 0.55, sat: -0.15, shade: 0.3 },
    { e: -1,  sky: '#e08655', hor: '#ffcf98', fog: '#eab48c', bright: 0.82, sat: 0.18, shade: 0.75 },
    { e: 6,   sky: '#8db5df', hor: '#ffe2bb', fog: '#e6d6c4', bright: 0.95, sat: 0.14, shade: 0.6 },
    { e: 20,  sky: '#6aa7e0', hor: '#dbe8f6', fog: '#c9d8ea', bright: 1, sat: 0.08, shade: 0.38 }
  ];
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  const PRESET = { day: 30, golden: 2, dusk: -6, night: -20 };
  let pickedTime = null; // Date chosen on the slider, or null for "now"
  let skyLabel = '';
  function paintSkyChip() {
    const f = $('#skyChip').dataset.fx;
    $('#skyChip').innerHTML = skyLabel + (f === 'snow' ? ' · ❄ χιονίζει' : f === 'rain' ? ' · 🌧 βρέχει' : '');
  }
  const hm = (d) => d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false });
  function paintSky() {
    const when = pickedTime || new Date();
    const sun = sunPos(when, MYTIKAS[1], MYTIKAS[0]);
    const el = params.get('sky') in PRESET ? PRESET[params.get('sky')] : sun.el;
    let i = KEYS.findIndex((k) => k.e > el);
    const A = KEYS[Math.max(0, i < 0 ? KEYS.length - 1 : i - 1)], B = KEYS[i < 0 ? KEYS.length - 1 : i];
    const t = A === B ? 0 : (el - A.e) / (B.e - A.e);
    const num = (k) => A[k] + (B[k] - A[k]) * t;
    map.setSky({ 'sky-color': mix(A.sky, B.sky, t), 'horizon-color': mix(A.hor, B.hor, t), 'fog-color': mix(A.fog, B.fog, t),
      'sky-horizon-blend': 0.55, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.25, 'atmosphere-blend': 0.6 });
    map.setPaintProperty('sat', 'raster-brightness-max', num('bright'));
    map.setPaintProperty('sat', 'raster-saturation', num('sat'));
    // Shadows fall away from the Sun: light comes from its real compass direction
    map.setPaintProperty('hill', 'hillshade-illumination-anchor', 'map');
    map.setPaintProperty('hill', 'hillshade-illumination-direction', sun.az);
    map.setPaintProperty('hill', 'hillshade-exaggeration', num('shade'));
    map.setPaintProperty('hill', 'hillshade-highlight-color', el > 0 ? (el < 10 ? 'rgba(255,190,120,0.35)' : 'rgba(255,255,255,0.18)') : 'rgba(0,0,0,0)');
    map.setPaintProperty('hill', 'hillshade-shadow-color', el > -4 ? '#0b1630' : '#02050d');
    document.documentElement.classList.toggle('night', el < -4);
    const what = el > 6 ? '☀ Μέρα' : el > -4 ? '🌅 Χρυσή ώρα' : el > -10 ? '🌆 Σούρουπο' : '🌙 Νύχτα';
    skyLabel = `${what} · <b>${pickedTime ? hm(pickedTime) : 'τώρα'}</b>`;
    paintSkyChip();
  }
  map.once('style.load', paintSky);
  setInterval(() => { if (!pickedTime) paintSky(); }, 60 * 1000);

  // Time slider: drag the Sun across today over Olympus
  (() => {
    const panel = $('#timePanel'), range = $('#timeRange');
    const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
    const sd = window.NHE_SUN && NHE_SUN.sunDay(MYTIKAS[1], MYTIKAS[0]);
    if (sd && sd.sunrise && sd.sunset) $('#timeSun').textContent = `Ανατολή ${hm(sd.sunrise)} · Δύση ${hm(sd.sunset)}`;
    $('#skyChip').addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) { const n = pickedTime || new Date(); range.value = n.getHours() * 60 + n.getMinutes(); }
    });
    range.addEventListener('input', () => {
      pickedTime = new Date(today0().getTime() + range.value * 6e4);
      $('#timeNow').hidden = false;
      paintSky();
    });
    $('#timeNow').addEventListener('click', () => { pickedTime = null; $('#timeNow').hidden = true; panel.hidden = true; paintSky(); });
    $('#timeClose').addEventListener('click', () => { panel.hidden = true; });
  })();

  // ── Weather: temperature on every window, the summit's own reading, snow or rain on screen ──
  const wx = {};
  const wxIcon = (c, day) => (c == null ? '' : c === 0 ? (day === 0 ? '🌙' : '☀') : c <= 2 ? '⛅' : c === 3 ? '☁' : c <= 48 ? '🌫'
    : (c >= 71 && c <= 77) || c === 85 || c === 86 ? '❄' : c >= 95 ? '⛈' : '🌧');
  const isSnow = (c) => (c >= 71 && c <= 77) || c === 85 || c === 86;
  const isRain = (c) => (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95;
  const deg = (t) => `${Math.round(t)}°`.replace('-', '−');
  function paintCardWx() {
    const w = current && wx[current];
    const el = $('#cardWx');
    el.hidden = !w;
    if (w) el.textContent = `${wxIcon(w.code, w.day)} ${deg(w.temp)}${w.wind ? ` · ${w.wind} km/h` : ''}`;
  }
  async function loadWx() {
    const pts = [...CAMS.map((c) => c.ll), [MYTIKAS[1], MYTIKAS[0]]];
    try {
      const r = await fetch('/weather?ll=' + pts.map((p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`).join('|'));
      const data = r.ok ? await r.json() : null;
      if (!data || !Array.isArray(data.ll)) return;
      data.ll.forEach((w, i) => {
        if (!w || typeof w.temp !== 'number') return;
        if (i < CAMS.length) {
          const id = CAMS[i].id;
          wx[id] = w;
          markers[id].el.querySelector('.cm__t').textContent = deg(w.temp);
          chips[id].querySelector('i').textContent = `${wxIcon(w.code, w.day)} ${deg(w.temp)}`;
        } else {
          $('#summitT').textContent = deg(w.temp);
          const chip = $('#summitChip');
          chip.innerHTML = `⛰ Μύτικας τώρα: <b>${deg(w.temp)}</b> ${wxIcon(w.code, w.day)}${w.snow > 0 ? ` · ${fmt(w.snow)} εκ. χιόνι` : ''}`;
          chip.hidden = false;
        }
      });
      paintCardWx();
      // Snow or rain on screen when it really falls on the mountain (summit or any camera)
      const codes = data.ll.filter(Boolean).map((w) => w.code);
      fx.set(params.get('fx') || (codes.some(isSnow) ? 'snow' : codes.some(isRain) ? 'rain' : null));
    } catch { /* weather is a bonus: the page works without it */ }
  }

  // ── Falling snow / rain (a light canvas, only while it's falling) ──
  const fx = (() => {
    const cv = $('#fx'), ctx = cv.getContext('2d');
    let kind = null, parts = [], raf = 0, w = 0, h = 0, dpr = 1;
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = cv.width = innerWidth * dpr; h = cv.height = innerHeight * dpr; };
    function seed() {
      const n = Math.round((kind === 'snow' ? 150 : 220) * Math.min(1.6, (innerWidth * innerHeight) / (390 * 844)));
      parts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random(), s: Math.random() * 6.28 }));
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      if (kind === 'snow') {
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        for (const p of parts) {
          p.y += (0.5 + p.r * 1.2) * dpr; p.s += 0.02; p.x += Math.sin(p.s) * 0.5 * dpr;
          if (p.y > h) { p.y = -4; p.x = Math.random() * w; }
          ctx.beginPath(); ctx.arc(p.x, p.y, (0.8 + p.r * 2) * dpr, 0, 6.283); ctx.fill();
        }
      } else {
        ctx.strokeStyle = 'rgba(190,215,255,.45)'; ctx.lineWidth = dpr; ctx.beginPath();
        for (const p of parts) {
          p.y += (9 + p.r * 7) * dpr; p.x -= 1.5 * dpr;
          if (p.y > h) { p.y = -20; p.x = Math.random() * w * 1.1; }
          ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 2 * dpr, p.y - (10 + p.r * 8) * dpr);
        }
        ctx.stroke();
      }
      raf = requestAnimationFrame(frame);
    }
    function set(k) {
      k = k === 'snow' || k === 'rain' ? k : null;
      if (k === kind) return;
      kind = k; cancelAnimationFrame(raf); ctx && ctx.clearRect(0, 0, w, h);
      $('#skyChip').dataset.fx = k || '';
      paintSkyChip();
      if (!k || reduced) return;
      size(); seed(); frame();
    }
    addEventListener('resize', () => { if (kind) { size(); seed(); } });
    document.addEventListener('visibilitychange', () => {
      if (!kind) return;
      cancelAnimationFrame(raf);
      if (document.visibilityState === 'visible') frame();
    });
    return { set };
  })();
  loadWx();
  setInterval(loadWx, 10 * 60 * 1000);
  if (params.get('fx')) fx.set(params.get('fx'));

  // ── Gentle orbit around Olympus until the visitor touches the map ──
  let orbiting = false, raf = 0;
  function orbit() {
    if (!orbiting) return;
    map.setBearing(map.getBearing() - 0.04);
    raf = requestAnimationFrame(orbit);
  }
  function startOrbit() { if (reduced || orbiting) return; orbiting = true; orbit(); }
  function stopOrbit() { orbiting = false; cancelAnimationFrame(raf); }
  ['mousedown', 'touchstart', 'wheel'].forEach((ev) => map.getCanvas().addEventListener(ev, () => { stopOrbit(); stopTour(); }, { passive: true }));

  // ── Tour: from camera to camera, stepping inside each one to show its live picture ──
  let touring = false, tourTimer = 0, tourI = 0;
  const tourBtn = $('#tour');
  function step() {
    if (!touring) return;
    const cam = CAMS[tourI % CAMS.length];
    tourI++;
    $('#realTour').textContent = `Ξενάγηση · ${((tourI - 1) % CAMS.length) + 1}/${CAMS.length}`;
    if (hasDir(cam)) {
      enter(cam, { tour: true });
      map.once('moveend', () => { if (touring) tourTimer = setTimeout(step, 7500); });
    } else {
      if (document.body.classList.contains('is-real')) { hideReal(); real.hidden = true; document.body.classList.remove('is-real'); inReal = null; }
      select(cam.id, false);
      flyTo(cam, 4000);
      map.once('moveend', () => { if (touring) tourTimer = setTimeout(step, 5000); });
    }
  }
  function startTour() {
    stopOrbit(); touring = true; tourBtn.setAttribute('aria-pressed', 'true');
    tourBtn.querySelector('.ico').textContent = '❚❚'; tourBtn.querySelector('.lbl').textContent = 'Παύση';
    $('#realTour').hidden = false;
    step();
  }
  function stopTour() {
    if (!touring) return;
    touring = false; clearTimeout(tourTimer);
    $('#realTour').hidden = true;
    tourBtn.setAttribute('aria-pressed', 'false');
    tourBtn.querySelector('.ico').textContent = '▶'; tourBtn.querySelector('.lbl').textContent = 'Ξενάγηση';
  }
  tourBtn.addEventListener('click', () => (touring ? stopTour() : startTour()));

  // ── Opening: a flight from high above the Thermaic Gulf down to the summit ──
  const intro = $('#intro');
  function endIntro() {
    intro.classList.add('is-gone');
    document.body.classList.remove('is-intro');
  }
  if (withIntro) {
    document.body.classList.add('is-intro');
    let flying = false;
    const fly = () => {
      if (flying) return; flying = true;
      map.flyTo({ ...HOME, duration: 9000, curve: 1.3, essential: true });
      setTimeout(endIntro, 3200);
      map.once('moveend', () => { endIntro(); startOrbit(); });
    };
    map.once('load', () => setTimeout(fly, 900));
    setTimeout(fly, 4000); // don't wait forever on a slow connection
    intro.addEventListener('click', () => { endIntro(); if (!flying) fly(); });
  } else {
    intro.remove();
    if (deepLink) map.once('load', () => select(deepLink.id, true));
    else map.once('idle', startOrbit);
  }
})();
