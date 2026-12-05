/* 별빛 서재 · 별자리 미니 성도 (2026-12-04)
   그림이 아직 없는 별자리를 옛 판화풍 선 그래픽으로 채웁니다.
   좌표는 공개 성표(J2000)의 밝은 별을 0.1h · 0.5도로 반올림한 값입니다.
   별 이름·도수는 화면에 적지 않습니다(선과 점만). */
(function () {
  'use strict';

  /* [적경(h), 적도(deg)] — 밝은 별 4~7개 */
  var STARS = {
    aries: [[2.07, 23.5], [1.91, 20.8], [1.89, 19.3], [2.83, 27.3], [2.72, 20.6]],
    taurus: [[4.60, 16.5], [5.44, 28.6], [3.79, 24.1], [5.63, 21.1], [4.47, 15.9], [4.33, 17.9]],
    gemini: [[7.58, 31.9], [7.75, 28.0], [6.63, 16.4], [7.34, 22.0], [6.73, 25.1], [7.60, 26.9]],
    cancer: [[8.27, 9.2], [8.75, 18.2], [8.97, 11.9], [8.78, 28.8], [8.72, 21.5], [8.32, 17.4]],
    leo: [[10.14, 12.0], [11.82, 14.6], [10.33, 19.8], [11.24, 20.5], [9.76, 23.8], [10.28, 23.4], [11.14, 15.4]],
    virgo: [[13.42, -11.2], [12.70, -1.4], [13.03, 11.0], [11.84, 1.8], [13.58, -0.6], [12.33, -0.9]],
    libra: [[15.28, -9.4], [14.85, -16.0], [15.07, -25.3], [15.62, -28.1], [14.96, -14.8]],
    scorpio: [[16.49, -26.4], [17.56, -37.1], [17.62, -43.0], [16.00, -22.6], [16.09, -19.8], [17.51, -37.3], [16.35, -25.6]],
    sagittarius: [[18.40, -34.4], [18.92, -26.3], [19.05, -29.9], [18.10, -30.4], [18.35, -29.8], [18.47, -25.4]],
    capricornus: [[21.78, -16.1], [20.35, -14.8], [20.30, -12.5], [21.67, -16.7], [20.87, -26.9], [21.45, -22.4]],
    aquarius: [[21.53, -5.6], [22.10, -0.3], [22.37, -1.4], [22.92, -15.8], [20.80, -9.5], [22.60, -0.0]],
    pisces: [[1.03, 7.9], [2.03, 2.8], [22.97, 5.6], [1.52, 15.3], [1.72, 9.2], [0.98, 6.2]]
  };
  /* 잇는 순서 — 별자리 모양을 이루는 선 */
  var LINES = {
    aries: [[0, 1], [1, 2], [1, 4], [4, 3]],
    taurus: [[0, 5], [5, 2], [2, 1], [1, 3], [3, 4], [4, 0]],
    gemini: [[0, 5], [5, 3], [3, 1], [1, 4], [4, 2]],
    cancer: [[2, 5], [5, 0], [0, 4], [4, 1], [1, 3]],
    leo: [[0, 4], [4, 6], [4, 2], [2, 6], [6, 3], [3, 1]],
    virgo: [[3, 5], [5, 1], [1, 0], [1, 2], [5, 4]],
    libra: [[2, 4], [4, 0], [0, 3], [3, 1], [1, 4]],
    scorpio: [[3, 4], [4, 0], [0, 6], [6, 5], [5, 1], [1, 2]],
    sagittarius: [[3, 5], [5, 4], [4, 0], [0, 1], [1, 2], [2, 4]],
    capricornus: [[2, 1], [1, 5], [5, 0], [0, 3], [3, 4], [4, 5]],
    aquarius: [[4, 0], [0, 1], [1, 2], [2, 5], [1, 3]],
    pisces: [[5, 3], [3, 1], [1, 4], [4, 2]]
  };
  var GLYPH = { aries: '\u2648', taurus: '\u2649', gemini: '\u264A', cancer: '\u264B', leo: '\u264C', virgo: '\u264D',
    libra: '\u264E', scorpio: '\u264F', sagittarius: '\u2650', capricornus: '\u2651', aquarius: '\u2652', pisces: '\u2653' };

  /* 적경·적도를 작은 판 위 좌표로 — 별자리마다 자기 중심으로 정규화 */
  function starMap(sid) {
    var st = STARS[sid] || STARS.aries;
    var ln = LINES[sid] || LINES.aries;
    var ra = st.map(function (s) { return s[0]; }), de = st.map(function (s) { return s[1]; });
    /* 적경은 24h에서 감기므로 가장 큰 간격을 기준으로 펼칩니다 */
    var minRa = Math.min.apply(null, ra), maxRa = Math.max.apply(null, ra);
    if (maxRa - minRa > 12) {
      ra = ra.map(function (v) { return v < 12 ? v + 24 : v; });
      minRa = Math.min.apply(null, ra); maxRa = Math.max.apply(null, ra);
    }
    var minDe = Math.min.apply(null, de), maxDe = Math.max.apply(null, de);
    var W = 120, H = 150, pad = 16;
    var span = Math.max(maxRa - minRa, 0.001), spanD = Math.max(maxDe - minDe, 0.001);
    function px(i) { return pad + (ra[i] - minRa) / span * (W - pad * 2); }
    function py(i) { return H - pad - (de[i] - minDe) / spanD * (H - pad * 2); }
    var o = '<svg class="zmap" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="별자리 성도">';
    /* 옅은 격자 — 옛 성표의 눈금 */
    for (var gx = pad; gx <= W - pad + 0.1; gx += (W - pad * 2) / 4) o += '<line x1="' + gx.toFixed(1) + '" y1="' + pad + '" x2="' + gx.toFixed(1) + '" y2="' + (H - pad) + '" stroke="#B08A3E" stroke-width=".22" opacity=".35"/>';
    for (var gy = pad; gy <= H - pad + 0.1; gy += (H - pad * 2) / 5) o += '<line x1="' + pad + '" y1="' + gy.toFixed(1) + '" x2="' + (W - pad) + '" y2="' + gy.toFixed(1) + '" stroke="#B08A3E" stroke-width=".22" opacity=".35"/>';
    ln.forEach(function (a) {
      o += '<line x1="' + px(a[0]).toFixed(1) + '" y1="' + py(a[0]).toFixed(1) + '" x2="' + px(a[1]).toFixed(1) + '" y2="' + py(a[1]).toFixed(1) +
        '" stroke="#2A2723" stroke-width=".45" opacity=".55"/>';
    });
    st.forEach(function (s, i) {
      var r = (i === 0 ? 1.7 : 1.05);
      o += '<circle cx="' + px(i).toFixed(1) + '" cy="' + py(i).toFixed(1) + '" r="' + r + '" fill="#2A2723" opacity="' + (i === 0 ? '.85' : '.7') + '"/>';
      if (i === 0) o += '<circle cx="' + px(i).toFixed(1) + '" cy="' + py(i).toFixed(1) + '" r="4.2" fill="none" stroke="#B08A3E" stroke-width=".4" opacity=".8"/>';
    });
    o += '<text x="' + (W / 2) + '" y="' + (H - 4) + '" text-anchor="middle" font-size="14" fill="#B08A3E" opacity=".9">' + (GLYPH[sid] || '') + '</text>';
    o += '</svg>';
    return o;
  }

  window.STARMAP = { draw: starMap, stars: STARS };
}());
