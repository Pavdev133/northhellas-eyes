// Sunrise, sunset and golden hour per camera, computed in the browser (no external service).
// Sun position: NOAA low-precision formulas (good to about a minute at these latitudes).
// Golden hour = the Sun between −4° and +6° above the horizon (the warm, soft light photographers use).
(() => {
  const rad = Math.PI / 180;
  const DAY = 864e5;

  // Declination and equation of time (minutes) for a moment.
  function solar(date) {
    const d = date.getTime() / DAY + 2440587.5 - 2451545;
    const g = (357.529 + 0.98560028 * d) * rad;
    const q = 280.459 + 0.98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
    const e = (23.439 - 0.00000036 * d) * rad;
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad;
    const dec = Math.asin(Math.sin(e) * Math.sin(L));
    let eqt = (((q - ra) % 360) + 540) % 360 - 180; // degrees
    return { dec, eqt: eqt * 4 };
  }

  // Elevation of the Sun (degrees) at a place and moment.
  function elevation(date, lat, lon) {
    const { dec, eqt } = solar(date);
    const utcMin = (date.getTime() % DAY + DAY) % DAY / 6e4;
    const ha = ((utcMin + eqt + lon * 4) / 4 - 180) * rad;
    const la = lat * rad;
    return Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha)) / rad;
  }

  // Moment(s) on the UTC day of `date` when the Sun crosses altitude h: { rise, set } (Date or null).
  function crossing(date, lat, lon, h) {
    const day0 = Math.floor(date.getTime() / DAY) * DAY;
    const out = {};
    for (const side of [-1, 1]) {
      // start at solar noon, refine twice with the declination of the moment found
      let t = day0 + (720 - lon * 4 - solar(new Date(day0 + 43200000)).eqt) * 6e4;
      let ok = true;
      for (let i = 0; i < 3; i++) {
        const { dec, eqt } = solar(new Date(t));
        const la = lat * rad;
        const cosH = (Math.sin(h * rad) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec));
        if (cosH < -1 || cosH > 1) { ok = false; break; }
        const H = Math.acos(cosH) / rad;
        t = day0 + (720 - lon * 4 - eqt + side * H * 4) * 6e4;
      }
      out[side < 0 ? 'rise' : 'set'] = ok ? new Date(t) : null;
    }
    return out;
  }

  // Compass bearing (0 = north, clockwise) where the Sun crosses altitude h at moment `date`.
  function azimuthAt(date, lat, h, rising) {
    const { dec } = solar(date);
    const la = lat * rad;
    const c = (Math.sin(dec) - Math.sin(la) * Math.sin(h * rad)) / (Math.cos(la) * Math.cos(h * rad));
    const A = Math.acos(Math.max(-1, Math.min(1, c))) / rad;
    return rising ? A : 360 - A;
  }

  // Everything for one camera for today (the Greek day, which is the UTC day here at noon).
  function sunDay(lat, lon, now = new Date()) {
    const noon = new Date(Math.floor(now.getTime() / DAY) * DAY + 43200000);
    const sun = crossing(noon, lat, lon, -0.833); // sunrise/sunset: upper limb + refraction
    const low = crossing(noon, lat, lon, -4);
    const high = crossing(noon, lat, lon, 6);
    const el = elevation(now, lat, lon);
    return {
      sunrise: sun.rise, sunset: sun.set,
      riseAz: sun.rise ? azimuthAt(sun.rise, lat, -0.833, true) : null,
      setAz: sun.set ? azimuthAt(sun.set, lat, -0.833, false) : null,
      morning: low.rise && high.rise ? [low.rise, high.rise] : null,
      evening: high.set && low.set ? [high.set, low.set] : null,
      elevation: el,
      golden: el >= -4 && el <= 6,
      up: el > -0.833
    };
  }

  window.NHE_SUN = { sunDay, elevation };
})();
