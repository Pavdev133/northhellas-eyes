/*
 * Όλυμπος 3D – demo.
 * MapLibre GL with keyless sources: AWS Terrain Tiles (elevation, Terrarium encoding) and Esri World Imagery
 * (the same satellite layer as the #map on the homepage). Cameras come from /cams.js (ll + dir); each one is a
 * "window" standing on the terrain. The chosen camera plays its live stream right there on the mountain, and
 * «Μπες στην κάμερα» flies to the camera's own viewpoint and wipes from the 3D view into the real picture.
 * Weather comes from the site's own /weather function (Open-Meteo); snow or rain falls on screen when it
 * really does on Olympus. Lightning (/lightning, EUMETSAT MTG) is drawn as 3D strikes at the real spots. URL switches for previewing: ?sky=day|golden|dusk|night, ?fx=snow|rain, ?bolt=demo, ?intro=0.
 */
(() => {
  'use strict';

  // Areas of the network. Olympus is the opening scene; the others are one tap away.
  const AREAS = {
    olympus: { name: 'Όλυμπος', ids: ['litochoro', 'litochoroplateia', 'fotina', 'panteleimonas', 'platamonas', 'neoiporoi',
      'katerini', 'nokat', 'makrigialos', 'kastania', 'neraida'] },
    west: { name: 'Δυτική Μακεδονία', ids: ['psarades', 'florina', 'agiosathanasios', 'xinonero', 'kastoria', 'kastorialake', 'nestorio', 'naousa'] },
    thess: { name: 'Θεσσαλονίκη & Χαλκιδική', ids: ['noth', 'derveni', 'liti', 'kerkini', 'afytos', 'palaiochori', 'ouranoupoli'] },
    thrace: { name: 'Θράκη', ids: ['alexfaros', 'alexport', 'soufli', 'dikaia'] },
    all: { name: 'Όλη η Βόρεια Ελλάδα', ids: [] }
  };
  const ORDER = ['olympus', 'west', 'thess', 'thrace'];
  AREAS.all.ids = ORDER.flatMap((k) => AREAS[k].ids);
  // Cameras on the same roof (or close) get their windows nudged apart (pixels); the dot stays on the true spot.
  const NUDGE = { litochoro: -52, litochoroplateia: 52, panteleimonas: -52, platamonas: 52, katerini: -40, nokat: 40,
    kastoria: -48, kastorialake: 48, alexfaros: -52, alexport: 52, derveni: -44, liti: 44 };
  const MYTIKAS = [22.3586, 40.0858];
  const REFRESH_MS = 60000;
  const CONE_KM = 6, CONE_HALF = 22;
  const EXAG = 1.35;

  const IDS = AREAS.all.ids;
  const CAMS = (window.NHE_CAMS || []).filter((c) => IDS.includes(c.id) && c.ll)
    .sort((a, b) => IDS.indexOf(a.id) - IDS.indexOf(b.id));
  let area = 'olympus';
  const areaCams = () => CAMS.filter((c) => AREAS[area].ids.includes(c.id));
  const camById = (id) => CAMS.find((c) => c.id === id);
  const $ = (s) => document.querySelector(s);
  const params = new URLSearchParams(location.search);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 700px)').matches;
  const DIRS = ['Βόρεια', 'Βορειοανατολικά', 'Ανατολικά', 'Νοτιοανατολικά', 'Νότια', 'Νοτιοδυτικά', 'Δυτικά', 'Βορειοδυτικά'];
  const dirName = (d) => DIRS[Math.round((((d % 360) + 360) % 360) / 45) % 8];
  const fmt = (n) => Number(n).toLocaleString('el-GR');
  $('#introCount').textContent = CAMS.filter((c) => AREAS.olympus.ids.includes(c.id)).length;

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
  AREAS.olympus.view = HOME;
  // The opening shot: right behind the Litochoro camera, its window big with the Northellas.eyes sticker, Olympus behind it
  const INTRO_CAM = 'litochoro';
  const introCam = (window.NHE_CAMS || []).find((c) => c.id === INTRO_CAM);
  const INTRO_VIEW = introCam
    ? { center: dest([introCam.ll[1], introCam.ll[0]], 0.3, introCam.dir + 180), zoom: small ? 14.6 : 15.2, pitch: 66, bearing: introCam.dir }
    : { center: [22.8, 40.4], zoom: 7.4, pitch: 0, bearing: 0 };
  AREAS.west.view = { center: [21.45, 40.62], zoom: small ? 8.1 : 8.8, pitch: 60, bearing: 300 };
  AREAS.thess.view = { center: [23.3, 40.55], zoom: small ? 7.8 : 8.5, pitch: 55, bearing: 340 };
  AREAS.thrace.view = { center: [26.08, 41.2], zoom: small ? 7.8 : 8.4, pitch: 50, bearing: 0 };
  AREAS.all.view = { center: [23.5, 40.6], zoom: small ? 6.5 : 7.2, pitch: 42, bearing: 0 };
  const deepLink = camById(location.hash.slice(1));
  const withIntro = !reduced && !deepLink && params.get('intro') !== '0';
  const map = new maplibregl.Map({
    container: 'map',
    ...(withIntro ? INTRO_VIEW : HOME),
    maxPitch: 85, minZoom: 6, maxZoom: 16.5,
    maxBounds: [[19.6, 38.4], [27.8, 42.6]],
    attributionControl: false,
    style: {
      version: 8,
      sources: {
        sat: { type: 'raster', tiles: [esri], tileSize: 256, maxzoom: 18,
          attribution: 'Εικόνα © Esri, Maxar, Earthstar Geographics' },
        dem: { type: 'raster-dem', tiles: [dem], tileSize: 256, maxzoom: 14, encoding: 'terrarium',
          attribution: 'Ανάγλυφο: <a href="https://registry.opendata.aws/terrain-tiles/">AWS Terrain Tiles</a> · Καιρός: <a href="https://open-meteo.com/">Open-Meteo</a>' },
        hill: { type: 'raster-dem', tiles: [dem], tileSize: 256, maxzoom: 13, encoding: 'terrarium' },
        cones: { type: 'geojson', data: cones() },
        // OpenStreetMap vector tiles (OpenFreeMap, free, no key): village names, peaks, roads, buildings
        osm: { type: 'vector', url: 'https://tiles.openfreemap.org/planet',
          attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' },
        // City lights at night (NASA Black Marble, served by NASA GIBS, free, no key)
        lights: { type: 'raster', tileSize: 256, maxzoom: 8,
          tiles: ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'],
          attribution: 'Φώτα: NASA Black Marble' }
      },
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#22324f' } },
        { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-saturation': 0.08, 'raster-contrast': 0.06, 'raster-fade-duration': 200 } },
        { id: 'lights', type: 'raster', source: 'lights', paint: { 'raster-opacity': 0, 'raster-fade-duration': 0, 'raster-contrast': 0.25 } },
        { id: 'hill', type: 'hillshade', source: 'hill', paint: { 'hillshade-exaggeration': 0.35, 'hillshade-shadow-color': '#0b1630', 'hillshade-highlight-color': 'rgba(255,255,255,0.15)' } },
        { id: 'cones', type: 'fill', source: 'cones', paint: { 'fill-color': ['case', ['boolean', ['feature-state', 'on'], false], '#ffb24a', '#4eabe8'], 'fill-opacity': ['case', ['boolean', ['feature-state', 'on'], false], 0.26, 0.12] } },
        { id: 'cones-line', type: 'line', source: 'cones', paint: { 'line-color': ['case', ['boolean', ['feature-state', 'on'], false], '#ffb24a', '#9fd3ff'], 'line-width': 1.2, 'line-opacity': 0.65 } },
        // Snow on the high peaks, only when there really is snow (opacity set from the weather)
        { id: 'snowcap', type: 'color-relief', source: 'hill', paint: { 'color-relief-opacity': 0,
          'color-relief-color': ['interpolate', ['linear'], ['elevation'], 0, 'rgba(255,255,255,0)', 1500, 'rgba(255,255,255,0)', 1900, 'rgba(240,246,255,0.55)', 2400, 'rgba(250,252,255,0.85)'] } },
        // Night: street lights along every road, lit windows, glowing villages (all from OpenStreetMap, sharp at any zoom)
        { id: 'n-glow', type: 'circle', source: 'osm', 'source-layer': 'place', minzoom: 7,
          filter: ['match', ['get', 'class'], ['city', 'town', 'village', 'hamlet', 'suburb', 'neighbourhood'], true, false],
          paint: { 'circle-color': '#ffb85c', 'circle-blur': 1, 'circle-opacity': 0, 'circle-pitch-alignment': 'map',
            'circle-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 7, ['match', ['get', 'class'], 'city', 22, 'town', 9, 3], 13, ['match', ['get', 'class'], 'city', 260, 'town', 110, 'village', 45, 22]] } },
        { id: 'n-roads-glow', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 8,
          filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'street'], true, false],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': '#ff9d3c', 'line-blur': 3, 'line-opacity': 0,
            'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 8, 2, 14, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 16, 9]] } },
        { id: 'n-roads', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 8,
          filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'street'], true, false],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk'], '#ffe3a8', '#ffd08a'], 'line-opacity': 0,
            'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 8, 0.4, 14, ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], 3, 1.4]] } },
        { id: 'n-buildings', type: 'fill', source: 'osm', 'source-layer': 'building', minzoom: 12,
          paint: { 'fill-color': '#ffcf86', 'fill-opacity': 0, 'fill-antialias': true } },
        { id: 'roads', type: 'line', source: 'osm', 'source-layer': 'transportation', minzoom: 9,
          filter: ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], true, false],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': ['match', ['get', 'class'], ['motorway', 'trunk'], 'rgba(255,214,150,0.75)', 'rgba(255,240,215,0.5)'],
            'line-width': ['interpolate', ['linear'], ['zoom'], 9, ['match', ['get', 'class'], ['motorway', 'trunk'], 1.4, 0.5], 14, ['match', ['get', 'class'], ['motorway', 'trunk'], 5, 2.2]] } },
        { id: 'buildings', type: 'fill-extrusion', source: 'osm', 'source-layer': 'building', minzoom: 14,
          paint: { 'fill-extrusion-color': '#e9dfcf', 'fill-extrusion-opacity': 0.88,
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 7], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0] } },
        { id: 'peaks', type: 'symbol', source: 'osm', 'source-layer': 'mountain_peak', minzoom: 10,
          filter: ['all', ['has', 'name'], ['>', ['coalesce', ['get', 'ele'], 0], 600]],
          layout: { 'text-field': ['format', '▲ ', { 'text-color': '#ffb24a' }, ['coalesce', ['get', 'name:el'], ['get', 'name']], { 'font-scale': 1 }, '\n', {}, ['concat', ['to-string', ['get', 'ele']], ' μ'], { 'font-scale': 0.8 }],
            'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-anchor': 'bottom', 'text-max-width': 9, 'symbol-sort-key': ['-', 0, ['coalesce', ['get', 'ele'], 0]] },
          paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(5,10,25,0.85)', 'text-halo-width': 1.6 } },
        { id: 'places', type: 'symbol', source: 'osm', 'source-layer': 'place',
          filter: ['match', ['get', 'class'], ['city', 'town', 'village'], true, false],
          minzoom: 9.5,
          layout: { 'text-field': ['coalesce', ['get', 'name:el'], ['get', 'name']], 'text-font': ['match', ['get', 'class'], 'village', ['literal', ['Noto Sans Regular']], ['literal', ['Noto Sans Bold']]],
            'text-size': ['match', ['get', 'class'], 'city', 15, 'town', 13.5, 11.5], 'text-max-width': 8,
            'symbol-sort-key': ['match', ['get', 'class'], 'city', 0, 'town', 1, 2], 'text-variable-anchor': ['top', 'bottom', 'left', 'right'], 'text-radial-offset': 0.4 },
          paint: { 'text-color': ['match', ['get', 'class'], 'village', '#e8eefb', '#ffffff'], 'text-halo-color': 'rgba(5,10,25,0.85)', 'text-halo-width': 1.5 } }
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
  // MapLibre unfolds them again whenever a source adds its credit; keep them folded unless the visitor opened them.
  (() => {
    const box = document.querySelector('.maplibregl-ctrl-attrib');
    if (!box) return;
    let userOpen = false;
    box.addEventListener('click', (e) => { if (e.target.closest('.maplibregl-ctrl-attrib-button')) userOpen = !userOpen; }, true);
    const fold = () => { if (!userOpen && box.classList.contains('maplibregl-compact-show')) box.classList.remove('maplibregl-compact-show'); };
    new MutationObserver(fold).observe(box, { attributes: true, attributeFilter: ['class'] });
    fold();
  })();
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
    { t: 'place place--sea', ll: [22.8200, 40.1900], h: 'ΘΕΡΜΑΪΚΟΣ ΚΟΛΠΟΣ' },
    { t: 'peak', ll: [21.8000, 40.9330], h: '<b>Καϊμακτσαλάν</b>2.524 μ' },
    { t: 'peak', ll: [24.3264, 40.1572], h: '<b>Άθως</b>2.033 μ' },
    { t: 'place place--sea', ll: [21.0600, 40.9000], h: 'ΜΕΓΑΛΗ ΠΡΕΣΠΑ' },
    { t: 'place place--sea', ll: [23.1300, 41.2100], h: 'ΛΙΜΝΗ ΚΕΡΚΙΝΗ' },
    { t: 'place place--sea', ll: [25.1000, 40.5500], h: 'ΘΡΑΚΙΚΟ ΠΕΛΑΓΟΣ' },
    { t: 'place place--town', ll: [22.9444, 40.6401], h: 'Θεσσαλονίκη' },
    { t: 'place place--town', ll: [22.2025, 40.5241], h: 'Βέροια' },
    { t: 'place place--town', ll: [23.5480, 41.0855], h: 'Σέρρες' },
    { t: 'place place--town', ll: [24.4019, 40.9396], h: 'Καβάλα' },
    { t: 'place place--town', ll: [24.8800, 41.1349], h: 'Ξάνθη' },
    { t: 'place place--town', ll: [25.4052, 41.1224], h: 'Κομοτηνή' }
  ].forEach((l) => {
    const el = document.createElement('div');
    el.className = l.t + (/sea/.test(l.t) || l.t === 'place' ? '' : ' far-only'); el.innerHTML = l.h;
    new maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '0' }).setLngLat(l.ll).addTo(map);
  });
  // Up close the OpenStreetMap names (every village and peak) take over from these hand-placed ones
  const nearLabels = () => document.body.classList.toggle('is-near', map.getZoom() >= 9.6);
  map.on('zoom', nearLabels); nearLabels();

  // ── Camera windows + strip ──
  const markers = {}, chips = {};
  let current = null;
  CAMS.forEach((cam) => {
    const el = document.createElement('div');
    el.className = 'cm';
    el.innerHTML = `<span class="cm__stem"></span><span class="cm__dot"></span>
      <button class="cm__win" type="button" style="margin-left:${NUDGE[cam.id] || 0}px" aria-label="${cam.name.el}">
        <span class="cm__pic"><img alt="" loading="lazy"></span><i class="cm__live"></i><b class="cm__t"></b><span class="cm__tag">ΤΩΡΑ</span>
        <img class="cm__sticker" src="/img/logo-128.webp" alt="" width="40" height="40" loading="lazy">
        <span class="cm__name">${cam.name.el.split(' – ')[0]}</span></button>`;
    const img = el.querySelector('img');
    setPic(img, cam); pics.push([img, cam]);
    el.addEventListener('click', (e) => { e.stopPropagation(); stopTour(); if (!AREAS[area].ids.includes(cam.id)) setArea(areaOf(cam.id), false); select(cam.id, true); });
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
    const z = map.getZoom();
    const s = z < (small ? 10.6 : 10), tiny = z < (small ? 7.3 : 7.1);
    Object.values(markers).forEach(({ el }) => { el.classList.toggle('is-small', s); el.classList.toggle('is-tiny', tiny); });
  };
  map.on('zoom', sizeWindows); sizeWindows();

  // ── Areas: a row of buttons flies between parts of the network; the strip shows that area's cameras ──
  const areaOf = (id) => ORDER.find((k) => AREAS[k].ids.includes(id)) || 'olympus';
  const areaBar = $('#areas');
  Object.entries(AREAS).forEach(([k, a]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.k = k; b.textContent = a.name;
    b.addEventListener('click', () => { stopTour(); setArea(k, true); });
    areaBar.append(b);
  });
  function setArea(k, fly) {
    area = k;
    areaBar.querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b.dataset.k === k));
    CAMS.forEach((c) => { chips[c.id].hidden = !AREAS[k].ids.includes(c.id); });
    $('#strip').scrollTo({ left: 0 });
    if (fly) {
      $('#card').hidden = true; live.stop(); unselect(); stopOrbit(); drone.stop();
      map.flyTo({ ...AREAS[k].view, duration: reduced ? 0 : 4500, curve: 1.5, essential: true });
      if (k === 'olympus') map.once('moveend', startOrbit);
    }
  }

  setArea('olympus', false);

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
    if (!AREAS[area].ids.includes(id)) setArea(areaOf(id), false);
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
  let saved = null, inReal = null, realTimer = 0;
  function enter(cam, { tour = false } = {}) {
    cam = cam || camById(current);
    if (!cam || !hasDir(cam)) return;
    if (!tour) stopTour();
    stopOrbit(); drone.stop();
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
    const eyes = areaCams().filter(hasDir);
    const list = eyes.some((c) => c.id === inReal) ? eyes : CAMS.filter(hasDir);
    const i = list.findIndex((c) => c.id === inReal);
    enter(list[(i + step + list.length) % list.length]);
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
    { e: -14, sky: '#0c1733', hor: '#2c4272', fog: '#1d2c52', bright: 0.66, sat: -0.28, shade: 0.5 },
    { e: -7,  sky: '#2b3a68', hor: '#c97a63', fog: '#4b4c70', bright: 0.74, sat: -0.12, shade: 0.45 },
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
    // After dusk the towns light up: Black Marble city lights fade in as the Sun goes down
    const night = Math.max(0, Math.min(1, (-el - 3) / 9));
    // NASA lights only from far away (they are coarse); up close the sharp OpenStreetMap lights take over
    map.setPaintProperty('lights', 'raster-opacity', ['interpolate', ['linear'], ['zoom'], 7, 0.75 * night, 8.6, 0]);
    map.setPaintProperty('n-glow', 'circle-opacity', ['interpolate', ['linear'], ['zoom'], 7, 0.35 * night, 9, 0.5 * night, 13, 0.32 * night]);
    map.setPaintProperty('n-roads-glow', 'line-opacity', 0.38 * night);
    map.setPaintProperty('n-roads', 'line-opacity', ['interpolate', ['linear'], ['zoom'], 8, 0.55 * night, 12, 0.95 * night]);
    map.setPaintProperty('n-buildings', 'fill-opacity', 0.55 * night);
    map.setPaintProperty('roads', 'line-opacity', 1 - night);
    map.setPaintProperty('buildings', 'fill-extrusion-color', night > 0.5 ? '#8a7a62' : '#e9dfcf');
    // Shadows fall away from the Sun: light comes from its real compass direction
    map.setPaintProperty('hill', 'hillshade-illumination-anchor', 'map');
    // by day the light comes from the Sun; at night a soft blue moonlight from the south-west keeps the relief readable
    map.setPaintProperty('hill', 'hillshade-illumination-direction', el > -4 ? sun.az : 225);
    map.setPaintProperty('hill', 'hillshade-exaggeration', num('shade'));
    map.setPaintProperty('hill', 'hillshade-highlight-color', el > 0 ? (el < 10 ? 'rgba(255,190,120,0.35)' : 'rgba(255,255,255,0.18)') : 'rgba(170,200,255,0.32)');
    map.setPaintProperty('hill', 'hillshade-shadow-color', el > -4 ? '#0b1630' : '#050a1c');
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
  function snowcap(on) { if (map.getLayer('snowcap')) map.setPaintProperty('snowcap', 'color-relief-opacity', on ? 1 : 0); }
  if (params.get('snow') === '1') map.once('style.load', () => snowcap(true));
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
          snowcap(w.snow > 0 || params.get('snow') === '1');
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

  // ── Live weather layers draped on the terrain: rain radar (RainViewer) and lightning (EUMETSAT MTG) ──
  const RADAR_JSON = 'https://api.rainviewer.com/public/weather-maps.json';
  const wxOn = { radar: true, bolt: true };
  try { Object.assign(wxOn, JSON.parse(localStorage.getItem('nhe-3d-wx') || '{}')); } catch { /* defaults */ }
  const hmA = (d) => d.toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Athens' });
  function wxButtons() {
    $('#tRadar').classList.toggle('is-on', wxOn.radar);
    $('#tBolt').classList.toggle('is-on', wxOn.bolt);
    $('#tRadar').setAttribute('aria-pressed', wxOn.radar);
    $('#tBolt').setAttribute('aria-pressed', wxOn.bolt);
  }
  function setLayer(id, url, opts) {
    if (map.getLayer(id)) map.removeLayer(id);
    if (map.getSource(id)) map.removeSource(id);
    map.addSource(id, { type: 'raster', tiles: [url], tileSize: 256, maxzoom: opts.maxzoom, attribution: opts.attribution });
    map.addLayer({ id, type: 'raster', source: id, paint: { 'raster-opacity': opts.opacity, 'raster-fade-duration': 300 } }, 'cones');
  }
  async function radar() {
    if (!wxOn.radar) return;
    try {
      const d = await (await fetch(RADAR_JSON)).json();
      const past = d.radar && d.radar.past, f = past && past[past.length - 1];
      if (!f) return;
      setLayer('radar', `${d.host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`, { maxzoom: 7, opacity: 0.72,
        attribution: 'Ραντάρ: <a href="https://www.rainviewer.com/">RainViewer</a>' });
      $('#tRadar').querySelector('small').textContent = hmA(new Date(f.time * 1000));
    } catch { $('#tRadar').querySelector('small').textContent = '✕'; }
  }
  // Lightning as 3D strikes: positions come from the satellite's recent-flash image (via /lightning),
  // and each spot gets a bolt that drops from the sky onto the ground, flickers and lights the land.
  const LI_BOX = [19.5, 38.5, 28, 42.8];
  const strikes = []; // { m: Marker, el, timer }
  function clearStrikes() { strikes.forEach((s) => { clearTimeout(s.timer); s.m.remove(); }); strikes.length = 0; }
  function boltPath(h) {
    // a jagged bolt from the top (y=0) to the ground (y=h), with one short branch
    let x = 30, y = 0, d = `M${x} 0`;
    const pts = [];
    while (y < h) { y = Math.min(h, y + 8 + Math.random() * 16); x = Math.max(6, Math.min(54, x + (Math.random() - 0.5) * 22)); d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; pts.push([x, y]); }
    const b = pts[Math.floor(pts.length * (0.25 + Math.random() * 0.3))] || [30, h / 3];
    let bx = b[0], by = b[1], br = `M${bx.toFixed(1)} ${by.toFixed(1)}`;
    const dir = Math.random() < 0.5 ? -1 : 1;
    for (let i = 0; i < 4; i++) { by += 8 + Math.random() * 10; bx += dir * (4 + Math.random() * 8); br += ` L${bx.toFixed(1)} ${by.toFixed(1)}`; }
    return { d, br };
  }
  function strikeHeight() { return Math.round(Math.max(70, Math.min(260, 90 * Math.pow(1.45, map.getZoom() - 7.5)))); }
  function flash(s) {
    const h = strikeHeight();
    const { d, br } = boltPath(h);
    s.el.style.height = h + 'px';
    s.el.querySelector('svg').setAttribute('viewBox', `0 0 60 ${h}`);
    s.el.querySelectorAll('.bolt__main').forEach((p) => p.setAttribute('d', d));
    s.el.querySelectorAll('.bolt__br').forEach((p) => p.setAttribute('d', br));
    s.el.classList.remove('is-flash'); void s.el.offsetWidth; s.el.classList.add('is-flash');
    // a near, on-screen strike lights the whole scene for an instant
    const pt = map.project(s.ll);
    if (pt.x > 0 && pt.y > 0 && pt.x < innerWidth && pt.y < innerHeight && Math.random() < 0.5) {
      document.body.classList.remove('is-thunder'); void document.body.offsetWidth; document.body.classList.add('is-thunder');
    }
    s.timer = setTimeout(() => flash(s), 1200 + Math.random() * 3300);
  }
  function placeStrikes(points) {
    clearStrikes();
    points.slice(0, 60).forEach((ll, i) => {
      const el = document.createElement('div');
      el.className = 'bolt';
      el.innerHTML = '<svg preserveAspectRatio="none" aria-hidden="true"><path class="bolt__glow bolt__main"/><path class="bolt__glow bolt__br"/><path class="bolt__core bolt__main"/><path class="bolt__core bolt__br"/></svg><i class="bolt__hit"></i>';
      const s = { el, ll, m: new maplibregl.Marker({ element: el, anchor: 'bottom', opacityWhenCovered: '0.25' }).setLngLat(ll).addTo(map) };
      strikes.push(s);
      s.timer = setTimeout(() => flash(s), 300 + i * 180 + Math.random() * 2500);
    });
    const n = points.length;
    $('#tBolt').querySelector('small').textContent = n ? `${n} τώρα` : 'κανένας τώρα';
  }
  async function bolt() {
    if (!wxOn.bolt) return;
    const demo = params.get('bolt') === 'demo';
    if (demo) {
      const pts = Array.from({ length: 14 }, () => [22.15 + Math.random() * 0.75, 39.9 + Math.random() * 0.45]);
      placeStrikes(pts);
      return;
    }
    try {
      const r = await fetch('/lightning?t=' + Math.floor(Date.now() / 300000));
      if (!r.ok) throw new Error('no data');
      const bmp = await createImageBitmap(await r.blob());
      const cv = document.createElement('canvas');
      cv.width = bmp.width; cv.height = bmp.height;
      const cx = cv.getContext('2d', { willReadFrequently: true });
      cx.drawImage(bmp, 0, 0);
      const { data, width, height } = cx.getImageData(0, 0, cv.width, cv.height);
      // group lit pixels into ~10 px cells (≈ 12 km), one strike spot per cell
      const CELL = 10, seen = new Map();
      for (let y = 0; y < height; y += 2) {
        for (let x = 0; x < width; x += 2) {
          if (data[(y * width + x) * 4 + 3] < 40) continue;
          const k = `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
          const c = seen.get(k) || { x: 0, y: 0, n: 0 };
          c.x += x; c.y += y; c.n++; seen.set(k, c);
        }
      }
      const pts = [...seen.values()].filter((c) => c.n >= 2).sort((a, b) => b.n - a.n).map((c) => [
        LI_BOX[0] + ((c.x / c.n) / width) * (LI_BOX[2] - LI_BOX[0]),
        LI_BOX[3] - ((c.y / c.n) / height) * (LI_BOX[3] - LI_BOX[1])
      ]);
      placeStrikes(pts);
    } catch { $('#tBolt').querySelector('small').textContent = '✕'; }
  }
  function toggleWx(k) {
    wxOn[k] = !wxOn[k];
    try { localStorage.setItem('nhe-3d-wx', JSON.stringify(wxOn)); } catch { /* private mode */ }
    wxButtons();
    if (wxOn[k]) (k === 'radar' ? radar() : bolt());
    else {
      if (k === 'bolt') clearStrikes();
      if (map.getLayer(k)) map.removeLayer(k); if (map.getSource(k)) map.removeSource(k);
      $(k === 'radar' ? '#tRadar' : '#tBolt').querySelector('small').textContent = '';
    }
  }
  $('#tRadar').addEventListener('click', () => toggleWx('radar'));
  $('#tBolt').addEventListener('click', () => toggleWx('bolt'));
  wxButtons();
  map.once('load', () => { radar(); bolt(); });
  setInterval(() => { if (document.visibilityState === 'visible') { radar(); bolt(); } }, 5 * 60 * 1000);

  // ── Compass mode: turn the phone and the mountains turn with you; tilt it up to look at the horizon ──
  (() => {
    const btn = $('#tCompass');
    if (!('DeviceOrientationEvent' in window) || !('ontouchstart' in window)) { btn.remove(); return; }
    let on = false, target = null, tilt = null, raf = 0;
    const evName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    function onOri(e) {
      let heading = null;
      if (typeof e.webkitCompassHeading === 'number') heading = e.webkitCompassHeading; // iPhone
      else if (e.absolute && typeof e.alpha === 'number') heading = 360 - e.alpha;      // Android
      if (heading == null) return;
      const so = (screen.orientation && screen.orientation.angle) || 0;
      target = (heading + so + 360) % 360;
      if (typeof e.beta === 'number') tilt = Math.max(0, Math.min(85, e.beta));
    }
    function loop() {
      if (!on) return;
      if (target != null) {
        const b = map.getBearing();
        const diff = ((target - b + 540) % 360) - 180;
        const p = map.getPitch();
        map.jumpTo({ bearing: b + diff * 0.15, pitch: tilt == null ? p : p + (tilt - p) * 0.1 });
      }
      raf = requestAnimationFrame(loop);
    }
    function stop() { on = false; cancelAnimationFrame(raf); removeEventListener(evName, onOri); btn.classList.remove('is-on'); btn.setAttribute('aria-pressed', 'false'); }
    btn.addEventListener('click', async () => {
      if (on) return stop();
      try {
        if (typeof DeviceOrientationEvent.requestPermission === 'function' && (await DeviceOrientationEvent.requestPermission()) !== 'granted') return;
      } catch { return; }
      stopOrbit(); stopTour();
      on = true; btn.classList.add('is-on'); btn.setAttribute('aria-pressed', 'true');
      addEventListener(evName, onOri);
      loop();
    });
    map.getCanvas().addEventListener('touchstart', () => { if (on) stop(); }, { passive: true });
  })();

  // ── 🚁 Drone: a slow circle around Mytikas, rising and falling, always looking at the summit ──
  const drone = (() => {
    const btn = $('#tDrone');
    let raf = 0, on = false;
    function frame(t0, a0) {
      return (now) => {
        if (!on) return;
        const t = (now - t0) / 1000;
        const top = map.queryTerrainElevation(MYTIKAS) ?? 2918 * EXAG;
        const eye = dest(MYTIKAS, 6.5 + 1.8 * Math.sin(t / 11), a0 + t * 5);
        const opts = map.calculateCameraOptionsFromTo(new maplibregl.LngLat(eye[0], eye[1]), top + 700 + 450 * Math.sin(t / 8),
          new maplibregl.LngLat(MYTIKAS[0], MYTIKAS[1]), top - 500);
        map.jumpTo(opts);
        raf = requestAnimationFrame(frame(t0, a0));
      };
    }
    function start() {
      stopOrbit(); stopTour();
      if (inReal) leave();
      $('#card').hidden = true; live.stop(); unselect();
      on = true; btn.classList.add('is-on'); btn.setAttribute('aria-pressed', 'true');
      const a0 = (map.getBearing() + 180) % 360; // start from where we stand
      const top = map.queryTerrainElevation(MYTIKAS) ?? 2918 * EXAG;
      const eye = dest(MYTIKAS, 6.5, a0);
      const first = map.calculateCameraOptionsFromTo(new maplibregl.LngLat(eye[0], eye[1]), top + 700,
        new maplibregl.LngLat(MYTIKAS[0], MYTIKAS[1]), top - 500);
      map.flyTo({ ...first, duration: reduced ? 0 : 3500, essential: true });
      map.once('moveend', () => { if (on) raf = requestAnimationFrame(frame(performance.now(), a0)); });
    }
    function stop() { if (!on) return; on = false; cancelAnimationFrame(raf); btn.classList.remove('is-on'); btn.setAttribute('aria-pressed', 'false'); }
    btn.addEventListener('click', () => (on ? stop() : start()));
    ['mousedown', 'touchstart', 'wheel'].forEach((ev) => map.getCanvas().addEventListener(ev, stop, { passive: true }));
    return { stop };
  })();

  // ── 📸 Postcard: the current 3D view as a picture with the logo, place, weather and date, ready to share ──
  (() => {
    const btn = $('#tShot');
    const logo = new Image(); logo.src = '/img/logo-256.png';
    btn.addEventListener('click', () => {
      btn.disabled = true;
      map.once('render', () => {
        let out;
        try {
          const src = map.getCanvas();
          const W = src.width, H = src.height, k = W / innerWidth;
          out = document.createElement('canvas'); out.width = W; out.height = H;
          const c = out.getContext('2d');
          c.drawImage(src, 0, 0);
          const g = c.createLinearGradient(0, H * 0.62, 0, H);
          g.addColorStop(0, 'rgba(7,13,26,0)'); g.addColorStop(1, 'rgba(7,13,26,0.88)');
          c.fillStyle = g; c.fillRect(0, H * 0.62, W, H * 0.38);
          const cam = current && camById(current);
          const w = current && wx[current];
          const pad = 18 * k;
          if (logo.complete) c.drawImage(logo, pad, H - pad - 64 * k, 64 * k, 64 * k);
          c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
          c.font = `600 ${22 * k}px 'Noto Serif Display', Georgia, serif`;
          c.fillText(cam ? cam.name.el : AREAS[area].name, pad + 76 * k, H - pad - 36 * k);
          c.font = `500 ${13 * k}px Commissioner, system-ui, sans-serif`;
          c.fillStyle = '#ffb24a';
          const when = new Date().toLocaleString('el-GR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false });
          c.fillText(`${w ? `${deg(w.temp)} · ` : ''}${when} · northellaseyes.gr/3d`, pad + 76 * k, H - pad - 14 * k);
          c.fillStyle = 'rgba(255,255,255,.75)'; c.textAlign = 'right';
          c.font = `600 ${12 * k}px Commissioner, system-ui, sans-serif`;
          c.fillText('NORTHELLAS.EYES · 3D', W - pad, pad + 12 * k);
        } catch { btn.disabled = false; return; }
        out.toBlob(async (blob) => {
          btn.disabled = false;
          if (!blob) return;
          const file = new File([blob], 'northellaseyes-3d.jpg', { type: 'image/jpeg' });
          try {
            if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Northellas.eyes 3D' }); return; }
          } catch { return; }
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        }, 'image/jpeg', 0.9);
      });
      map.triggerRepaint();
    });
  })();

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
    const list = areaCams();
    const cam = list[tourI % list.length];
    tourI++;
    $('#realTour').textContent = `Ξενάγηση · ${((tourI - 1) % list.length) + 1}/${list.length}`;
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
    stopOrbit(); drone.stop(); touring = true; tourI = 0; tourBtn.setAttribute('aria-pressed', 'true');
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
    // The opening camera: big window, sticker, live picture if it plays
    const ic = markers[INTRO_CAM];
    if (ic) {
      ic.el.classList.add('is-on', 'is-intro-cam');
      ic.m.setOpacity('1', '1');
      live.start(camById(INTRO_CAM));
      mountInWindow(INTRO_CAM);
    }
    let flying = false;
    const fly = () => {
      if (flying) return; flying = true;
      // pull back from the camera, up over Litochoro, until all of Olympus is in view
      map.flyTo({ ...HOME, duration: reduced ? 0 : 11000, curve: 1.15, essential: true });
      setTimeout(endIntro, 3600);
      map.once('moveend', () => {
        endIntro();
        if (ic && !current) { ic.el.classList.remove('is-on', 'is-live'); live.stop(); }
        if (ic) { ic.el.classList.remove('is-intro-cam'); ic.m.setOpacity('1', '0.35'); }
        startOrbit();
      });
    };
    // Once the ground is known, stand 500 m behind the camera, a little above it, looking where it looks
    const frame = () => {
      if (!introCam || flying) return;
      const o = [introCam.ll[1], introCam.ll[0]];
      const g = map.queryTerrainElevation(o);
      if (g == null) return;
      const eye = dest(o, 0.5, introCam.dir + 180);
      const ge = map.queryTerrainElevation(eye) ?? g;
      map.jumpTo(map.calculateCameraOptionsFromTo(new maplibregl.LngLat(eye[0], eye[1]), Math.max(g, ge) + 140,
        new maplibregl.LngLat(o[0], o[1]), g - 20));
    };
    map.once('load', () => { frame(); setTimeout(fly, 3400); }); // hold the close-up for a moment first
    setTimeout(fly, 9000); // don't wait forever on a slow connection
    intro.addEventListener('click', () => { endIntro(); if (!flying) fly(); });
  } else {
    intro.remove();
    if (deepLink) map.once('load', () => select(deepLink.id, true));
    else map.once('idle', startOrbit);
  }
})();
