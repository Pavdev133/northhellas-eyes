/*
 * Όλυμπος 3D – demo.
 * MapLibre GL with keyless sources: AWS Terrain Tiles (elevation, Terrarium encoding) and Esri World Imagery
 * (the same satellite layer as the #map on the homepage). Cameras come from /cams.js (ll + dir);
 * each one is a small "window" standing on the terrain with its current picture, refreshed every minute.
 */
(() => {
  'use strict';

  const IDS = ['litochoro', 'litochoroplateia', 'fotina', 'panteleimonas', 'platamonas', 'neoiporoi',
    'katerini', 'nokat', 'makrigialos', 'kastania', 'neraida'];
  // Two cameras on the same roof get their windows nudged apart (pixels), the dot stays on the true spot.
  const NUDGE = { litochoro: -52, litochoroplateia: 52, panteleimonas: -52, platamonas: 52, katerini: -40, nokat: 40 };
  const MYTIKAS = [22.3586, 40.0858];
  const REFRESH_MS = 60000;
  const CONE_KM = 6, CONE_HALF = 22;

  const CAMS = (window.NHE_CAMS || []).filter((c) => IDS.includes(c.id) && c.ll)
    .sort((a, b) => IDS.indexOf(a.id) - IDS.indexOf(b.id));
  const $ = (s) => document.querySelector(s);
  const DIRS = ['Βόρεια', 'Βορειοανατολικά', 'Ανατολικά', 'Νοτιοανατολικά', 'Νότια', 'Νοτιοδυτικά', 'Δυτικά', 'Βορειοδυτικά'];
  const dirName = (d) => DIRS[Math.round((((d % 360) + 360) % 360) / 45) % 8];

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
  const pics = []; // [img, cam]
  setInterval(() => pics.forEach(([img, cam]) => setPic(img, cam)), REFRESH_MS);

  // ── Geometry helpers ──
  function dest([lng, lat], km, brg) {
    const R = 6371, d = km / R, b = brg * Math.PI / 180, p1 = lat * Math.PI / 180, l1 = lng * Math.PI / 180;
    const p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
    const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
    return [l2 * 180 / Math.PI, p2 * 180 / Math.PI];
  }
  const lngLat = (c) => [c.ll[1], c.ll[0]];
  const coneIdx = {}; // camera id -> feature id (for feature-state highlight)
  function cones() {
    return {
      type: 'FeatureCollection',
      features: CAMS.filter((c) => typeof c.dir === 'number').map((c, i) => {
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
  const small = matchMedia('(max-width: 700px)').matches;
  const map = new maplibregl.Map({
    container: 'map',
    center: [22.42, 40.12], zoom: small ? 9.7 : 10.6, pitch: 68, bearing: 250,
    maxPitch: 85, minZoom: 8, maxZoom: 16,
    maxBounds: [[21.4, 39.6], [23.4, 40.75]],
    attributionControl: false,
    style: {
      version: 8,
      sources: {
        sat: { type: 'raster', tiles: [esri], tileSize: 256, maxzoom: 18,
          attribution: 'Εικόνα © Esri, Maxar, Earthstar Geographics' },
        dem: { type: 'raster-dem', tiles: [dem], tileSize: 256, maxzoom: 13, encoding: 'terrarium',
          attribution: 'Ανάγλυφο: <a href="https://registry.opendata.aws/terrain-tiles/">AWS Terrain Tiles</a>' },
        hill: { type: 'raster-dem', tiles: [dem], tileSize: 256, maxzoom: 13, encoding: 'terrarium' },
        cones: { type: 'geojson', data: cones() }
      },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#22324f' } },
        { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': 0.08, 'raster-contrast': 0.06 } },
        { id: 'hill', type: 'hillshade', source: 'hill', paint: { 'hillshade-exaggeration': 0.35, 'hillshade-shadow-color': '#0b1630', 'hillshade-highlight-color': 'rgba(255,255,255,0.15)' } },
        { id: 'cones', type: 'fill', source: 'cones', paint: { 'fill-color': ['case', ['boolean', ['feature-state', 'on'], false], '#ffb24a', '#4eabe8'], 'fill-opacity': ['case', ['boolean', ['feature-state', 'on'], false], 0.26, 0.14] } },
        { id: 'cones-line', type: 'line', source: 'cones', paint: { 'line-color': ['case', ['boolean', ['feature-state', 'on'], false], '#ffb24a', '#9fd3ff'], 'line-width': 1.2, 'line-opacity': 0.7 } }
      ],
      terrain: { source: 'dem', exaggeration: 1.35 },
      sky: {
        'sky-color': '#6aa7e0', 'horizon-color': '#dbe8f6', 'fog-color': '#c9d8ea',
        'sky-horizon-blend': 0.55, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.25, 'atmosphere-blend': 0.6
      }
    }
  });
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
  // Start with the credits folded into the (i) button so they don't cover the map on phones.
  const foldCredits = () => { const a = document.querySelector('.maplibregl-ctrl-attrib'); if (a) a.classList.remove('maplibregl-compact-show'); };
  foldCredits(); map.once('styledata', foldCredits); map.once('load', foldCredits);
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  map.touchPitch.enable();
  if (!('ontouchstart' in window)) $('#hint').textContent = 'Σύρε για να μετακινηθείς · δεξί κλικ ή Ctrl + σύρσιμο για να γυρίσεις';

  // Peaks and places, so the visitor knows where they are
  const LABELS = [
    { t: 'peak', ll: MYTIKAS, h: '<b>Μύτικας</b>2.918 μ' },
    { t: 'peak', ll: [22.7036, 39.7975], h: '<b>Κίσσαβος</b>1.978 μ' },
    { t: 'place place--town', ll: [22.5025, 40.2719], h: 'Κατερίνη' },
    { t: 'place place--town', ll: [22.1880, 39.8940], h: 'Ελασσόνα' },
    { t: 'place', ll: [22.5800, 39.8870], h: 'Κοιλάδα των Τεμπών' },
    { t: 'place place--sea', ll: [22.8200, 40.1900], h: 'ΘΕΡΜΑΪΚΟΣ ΚΟΛΠΟΣ' }
  ];
  LABELS.forEach((l) => {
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
        <img alt="" loading="lazy"><i class="cm__live"></i><span class="cm__name">${cam.name.el.split(' – ')[0]}</span></button>`;
    const img = el.querySelector('img');
    setPic(img, cam); pics.push([img, cam]);
    el.querySelector('.cm__win').addEventListener('click', (e) => { e.stopPropagation(); select(cam.id, true); });
    markers[cam.id] = { el, m: new maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '0.35' }).setLngLat(lngLat(cam)).addTo(map) };

    const chip = document.createElement('button');
    chip.className = 'chip'; chip.type = 'button';
    chip.innerHTML = `<img alt="" loading="lazy"><span>${cam.name.el}</span>`;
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

  // ── Select a camera ──
  function setCone(id, on) {
    if (id in coneIdx && map.getSource('cones')) map.setFeatureState({ source: 'cones', id: coneIdx[id] }, { on });
  }

  function select(id, fly) {
    const cam = CAMS.find((c) => c.id === id);
    if (!cam) return;
    if (current) { markers[current].el.classList.remove('is-on'); chips[current].classList.remove('is-on'); setCone(current, false); }
    current = id;
    markers[id].el.classList.add('is-on');
    chips[id].classList.add('is-on');
    chips[id].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    setCone(id, true);
    const card = $('#card');
    $('#cardName').textContent = cam.name.el;
    const meta = [cam.area && cam.area.el, cam.alt ? `${cam.alt.toLocaleString('el-GR')} μ υψόμετρο` : '', typeof cam.dir === 'number' ? `κοιτάει ${dirName(cam.dir)}` : ''].filter(Boolean);
    $('#cardMeta').textContent = meta.join(' · ');
    const ci = $('#cardImg');
    delete ci.dataset.alt; setPic(ci, cam);
    playLive(cam);
    $('#cardLive').href = `/#cam/${cam.id}`;
    $('#cardLook').hidden = typeof cam.dir !== 'number';
    card.hidden = false;
    if (fly) flyTo(cam, false);
  }
  const cardPic = $('#cardImg');
  setInterval(() => { if (current) setPic(cardPic, CAMS.find((c) => c.id === current)); }, REFRESH_MS);

  // ── Live video inside the card (same streams as the site; the still stays underneath until it plays) ──
  const HLSJS = 'https://cdnjs.cloudflare.com/ajax/libs/hls.js/1.5.13/hls.min.js';
  const vid = $('#cardVid'), pic = $('.card__pic'), badge = $('#cardBadge');
  let hls = null, liveTimer = 0, liveFor = null;
  const nativeHls = !!vid.canPlayType('application/vnd.apple.mpegurl');
  let hlsJs = null;
  const loadHlsJs = () => (window.Hls ? Promise.resolve() : (hlsJs ||= new Promise((ok, no) => {
    const sc = document.createElement('script'); sc.src = HLSJS; sc.onload = ok; sc.onerror = () => { hlsJs = null; no(); };
    document.head.append(sc);
  })));
  function stopLive() {
    clearTimeout(liveTimer); liveFor = null;
    if (hls) { hls.destroy(); hls = null; }
    vid.removeAttribute('src'); vid.load();
    pic.classList.remove('is-live'); badge.textContent = 'ΤΩΡΙΝΗ ΕΙΚΟΝΑ';
  }
  function playLive(cam) {
    stopLive();
    if (!cam.hls || cam.stillOnly) return;
    liveFor = cam.id;
    badge.textContent = 'ΣΥΝΔΕΣΗ…';
    liveTimer = setTimeout(() => { if (liveFor === cam.id && !pic.classList.contains('is-live')) { stopLive(); } }, 15000);
    vid.onplaying = () => { if (liveFor === cam.id) { pic.classList.add('is-live'); badge.textContent = '● LIVE'; } };
    if (nativeHls) { vid.src = cam.hls; vid.play().catch(() => {}); return; }
    if (!(window.MediaSource || window.ManagedMediaSource)) return stopLive();
    loadHlsJs().then(() => {
      if (liveFor !== cam.id || !window.Hls || !Hls.isSupported()) return;
      hls = new Hls({ lowLatencyMode: false, liveSyncDurationCount: 3 });
      hls.on(Hls.Events.ERROR, (e, d) => { if (d.fatal) stopLive(); });
      hls.loadSource(cam.hls); hls.attachMedia(vid);
      vid.play().catch(() => {});
    }).catch(stopLive);
  }

  function flyTo(cam, look, duration) {
    stopOrbit();
    const o = lngLat(cam);
    if (look && typeof cam.dir === 'number') {
      // Stand just behind the camera and look where it looks.
      map.flyTo({ center: dest(o, 2.2, cam.dir), bearing: cam.dir, pitch: 78, zoom: small ? 12.4 : 13, duration: duration || 3500, essential: true,
        padding: { bottom: small ? 200 : 0, top: 0, left: 0, right: 0 } });
    } else {
      const brg = typeof cam.dir === 'number' ? cam.dir : map.getBearing();
      map.flyTo({ center: dest(o, 1.2, brg), bearing: brg, pitch: 66, zoom: small ? 12 : 12.6, duration: duration || 3000, essential: true,
        padding: { bottom: small ? 200 : 0, top: 0, left: 0, right: 0 } });
    }
  }

  $('#cardClose').addEventListener('click', () => {
    $('#card').hidden = true;
    stopLive();
    if (current) { markers[current].el.classList.remove('is-on'); chips[current].classList.remove('is-on'); setCone(current, false); current = null; }
  });
  $('#cardLook').addEventListener('click', () => { stopTour(); if (current) flyTo(CAMS.find((c) => c.id === current), true); });

  // ── Sky and light follow the real Sun over Olympus (day, golden hour, dusk, night) ──
  const SKIES = {
    day:    { sky: '#6aa7e0', hor: '#dbe8f6', fog: '#c9d8ea', bright: 1,    sat: 0.08, label: '☀ Μέρα στον Όλυμπο' },
    golden: { sky: '#e9925a', hor: '#ffd6a3', fog: '#f0c49a', bright: 0.9,  sat: 0.2,  label: '🌅 Χρυσή ώρα στον Όλυμπο' },
    dusk:   { sky: '#33436f', hor: '#d98a6a', fog: '#59587a', bright: 0.6,  sat: -0.1, label: '🌆 Σούρουπο στον Όλυμπο' },
    night:  { sky: '#060b1d', hor: '#1d2b52', fog: '#141f3d', bright: 0.38, sat: -0.35, label: '🌙 Νύχτα στον Όλυμπο' }
  };
  const forced = new URLSearchParams(location.search).get('sky');
  const skyChip = document.createElement('div');
  skyChip.className = 'sky-chip'; document.body.append(skyChip);
  function paintSky() {
    let k = forced in SKIES ? forced : 'day';
    if (!(forced in SKIES) && window.NHE_SUN) {
      const e = NHE_SUN.elevation(new Date(), MYTIKAS[1], MYTIKAS[0]);
      k = e > 6 ? 'day' : e > -4 ? 'golden' : e > -10 ? 'dusk' : 'night';
    }
    const c = SKIES[k];
    map.setSky({ 'sky-color': c.sky, 'horizon-color': c.hor, 'fog-color': c.fog,
      'sky-horizon-blend': 0.55, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.25, 'atmosphere-blend': 0.6 });
    map.setPaintProperty('sat', 'raster-brightness-max', c.bright);
    map.setPaintProperty('sat', 'raster-saturation', c.sat);
    skyChip.textContent = c.label;
  }
  if (map.isStyleLoaded()) paintSky(); else map.once('style.load', paintSky);
  setInterval(paintSky, 5 * 60 * 1000);

  // ── Gentle orbit around Olympus until the visitor touches the map ──
  let orbiting = !matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0;
  function orbit() {
    if (!orbiting) return;
    map.setBearing(map.getBearing() - 0.04);
    raf = requestAnimationFrame(orbit);
  }
  function stopOrbit() { orbiting = false; cancelAnimationFrame(raf); }
  map.once('idle', () => { if (orbiting) orbit(); });
  ['mousedown', 'touchstart', 'wheel'].forEach((ev) => map.getCanvas().addEventListener(ev, () => { stopOrbit(); stopTour(); }, { passive: true }));

  // ── Tour: fly from camera to camera ──
  let touring = false, tourTimer = 0, tourI = 0;
  const tourBtn = $('#tour');
  function step() {
    if (!touring) return;
    const cam = CAMS[tourI % CAMS.length];
    tourI++;
    select(cam.id, false);
    flyTo(cam, true, 4500);
    map.once('moveend', () => { if (touring) tourTimer = setTimeout(step, 4000); });
  }
  function startTour() {
    touring = true; tourBtn.setAttribute('aria-pressed', 'true');
    tourBtn.querySelector('.ico').textContent = '❚❚'; tourBtn.querySelector('.lbl').textContent = 'Παύση';
    step();
  }
  function stopTour() {
    if (!touring) return;
    touring = false; clearTimeout(tourTimer);
    tourBtn.setAttribute('aria-pressed', 'false');
    tourBtn.querySelector('.ico').textContent = '▶'; tourBtn.querySelector('.lbl').textContent = 'Ξενάγηση';
  }
  tourBtn.addEventListener('click', () => (touring ? stopTour() : (stopOrbit(), startTour())));

  // Deep link: /3d/#litochoro opens that camera
  const h = location.hash.slice(1);
  if (h && CAMS.some((c) => c.id === h)) map.once('load', () => select(h, true));
})();
