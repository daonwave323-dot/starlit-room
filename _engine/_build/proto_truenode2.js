function vec(jdTT) {
  const m = Astro.apparentGeo('moon', jdTT);
  const d2r = Math.PI / 180, L = m.lon * d2r, B = m.lat * d2r, R = m.dist;
  return [R * Math.cos(B) * Math.cos(L), R * Math.cos(B) * Math.sin(L), R * Math.sin(B)];
}
function nodeMean(jdTT, h) {
  h = h || 0.05;
  const a = vec(jdTT - 2 * h), b = vec(jdTT - h), c = vec(jdTT + h), d = vec(jdTT + 2 * h), r = vec(jdTT);
  const f = 1 / (12 * h);
  const vx = (a[0] - 8 * b[0] + 8 * c[0] - d[0]) * f;
  const vy = (a[1] - 8 * b[1] + 8 * c[1] - d[1]) * f;
  const vz = (a[2] - 8 * b[2] + 8 * c[2] - d[2]) * f;
  const hx = r[1] * vz - r[2] * vy, hy = r[2] * vx - r[0] * vz;
  let o = Math.atan2(hx, -hy) * 180 / Math.PI;
  o = (o % 360 + 360) % 360;
  const nut = Astro.nutation(jdTT);
  return { nodeApparent: o, dpsi: nut.dpsi, nodeMean: (o - nut.dpsi + 720) % 360 };
}
const cases = [
  ['1950-06-15T00:00 TT', 1950, 6, 15, 0, 0],
  ['1988-02-15T00:00 TT', 1988, 2, 15, 0, 0],
  ['2000-01-01T00:00 TT', 2000, 1, 1, 0, 0],
  ['2026-12-02T00:00 TT', 2026, 12, 2, 0, 0],
  ['2040-01-01T00:00 TT', 2040, 1, 1, 0, 0],
];
return cases.map(([lab, y, m, d, hh, mi]) => {
  const jdUT = Astro.julianDay(y, m, d, hh, mi, 0);
  const jdTT = jdUT + Astro.deltaTSeconds(jdUT) / 86400;
  const r = nodeMean(jdTT);
  return { lab, jdTT: +jdTT.toFixed(6), nodeMean: +r.nodeMean.toFixed(5), nodeApparent: +r.nodeApparent.toFixed(5), dpsiArcsec: +(r.dpsi * 3600).toFixed(2), meanFormula: +Astro.meanNode(jdTT).toFixed(4) };
});
