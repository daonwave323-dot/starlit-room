// 트루 노드 프로토타입 — apparentGeo('moon') 만 써서 r×v 로 승교점을 구한다
function vec(jdTT) {
  const m = Astro.apparentGeo('moon', jdTT);
  const d2r = Math.PI / 180, L = m.lon * d2r, B = m.lat * d2r, R = m.dist;
  return [R * Math.cos(B) * Math.cos(L), R * Math.cos(B) * Math.sin(L), R * Math.sin(B)];
}
function nodeAt(jdTT, h) {
  h = h || 0.05;
  const a = vec(jdTT - 2 * h), b = vec(jdTT - h), c = vec(jdTT + h), d = vec(jdTT + 2 * h), r = vec(jdTT);
  const f = 1 / (12 * h);
  const vx = (a[0] - 8 * b[0] + 8 * c[0] - d[0]) * f;
  const vy = (a[1] - 8 * b[1] + 8 * c[1] - d[1]) * f;
  const vz = (a[2] - 8 * b[2] + 8 * c[2] - d[2]) * f;
  const hx = r[1] * vz - r[2] * vy, hy = r[2] * vx - r[0] * vz;
  let o = Math.atan2(hx, -hy) * 180 / Math.PI;
  return (o % 360 + 360) % 360;
}
const cases = [
  ['1950-06-15', 1950, 6, 15, 0, 0],
  ['1988-02-15', 1988, 2, 15, 0, 0],
  ['2000-01-01', 2000, 1, 1, 0, 0],
  ['2026-12-02', 2026, 12, 2, 0, 0],
  ['2040-01-01', 2040, 1, 1, 0, 0],
];
return cases.map(([lab, y, m, d, hh, mi]) => {
  const jdUT = Astro.julianDay(y, m, d, hh, mi, 0);      // UT
  const jdTT = jdUT + Astro.deltaTSeconds(jdUT) / 86400; // TT
  const out = {};
  [0.05, 0.02, 0.01, 0.2].forEach(h => { out['h' + h] = +nodeAt(jdTT, h).toFixed(4); });
  out.mean = +Astro.meanNode ? null : null;
  return { lab, jdTT: +jdTT.toFixed(6), node_h005: +nodeAt(jdTT, 0.05).toFixed(4), node_h002: +nodeAt(jdTT, 0.02).toFixed(4), node_h001: +nodeAt(jdTT, 0.01).toFixed(4), node_h02: +nodeAt(jdTT, 0.2).toFixed(4), all: out };
});
