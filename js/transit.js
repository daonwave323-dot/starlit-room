/* 별빛 서재 · 지금 이 순간의 하늘 차트 — sky.html
   - 화면을 연 시각(한국 시간)의 행성 위치로 차트 원판을 그립니다. (transit wheel)
   - 값은 engine/astro.js 로 브라우저 안에서 계산합니다. 서버·외부 CDN 없음.
   - js/wheel.js 는 건드리지 않습니다. 원판 그림만 같은 판화 레이어와 같은 각도식으로
     이 파일에서 다시 그립니다(아래 PLATE·pt() 는 wheel.js 의 좌표계를 그대로 옮긴 값).
   - 새로 고치면 그 시각의 하늘로 다시 그립니다. 열어 둔 화면은 30초마다 스스로 다시 계산합니다.
*/
(function () {
  'use strict';

  var wheelHost = document.getElementById('trWheel');
  var tableHost = document.getElementById('trTable');
  var nowHost = document.getElementById('trNow');
  var moonHost = document.getElementById('trMoon');
  var aspHost = document.getElementById('trAsp');
  var basisHost = document.getElementById('trBasis');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function pad(n) { n = String(n); return n.length < 2 ? '0' + n : n; }

  /* ---------- 지금 (한국 시간) ---------- */
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function nowKST() {
    var d = new Date();
    /* 브라우저 시간대와 상관없이 KST(UTC+9)로 읽습니다 */
    var k = new Date(d.getTime() + (d.getTimezoneOffset() + 540) * 60000);
    return {
      y: k.getFullYear(), m: k.getMonth() + 1, d: k.getDate(),
      h: k.getHours(), mi: k.getMinutes(), s: k.getSeconds(), wd: WD[k.getDay()]
    };
  }
  function stampText(t) {
    return t.y + '. ' + pad(t.m) + '. ' + pad(t.d) + '. (' + t.wd + ') ' +
      pad(t.h) + ':' + pad(t.mi) + ':' + pad(t.s) + ' KST';
  }

  /* ---------- 각도 (js/chart.js 와 같은 오브 규칙) ---------- */
  var DEFS = [[0, 'conjunction'], [60, 'sextile'], [90, 'square'], [120, 'trine'], [180, 'opposition']];
  var ORB = { conjunction: [8, 6], sextile: [5, 4], square: [6, 5], trine: [7, 6], opposition: [8, 6] };
  function aspectsOf(pos) {
    var out = [];
    for (var i = 0; i < pos.length; i++) {
      for (var j = i + 1; j < pos.length; j++) {
        var d = Math.abs(pos[i].lon - pos[j].lon);
        if (d > 180) d = 360 - d;
        var lum = (pos[i].key === 'sun' || pos[i].key === 'moon' || pos[j].key === 'sun' || pos[j].key === 'moon');
        for (var k = 0; k < DEFS.length; k++) {
          var lim = ORB[DEFS[k][1]][lum ? 0 : 1];
          var diff = Math.abs(d - DEFS[k][0]);
          if (diff <= lim) {
            out.push({ a: pos[i], b: pos[j], key: DEFS[k][1], angle: DEFS[k][0], orb: +diff.toFixed(1), exact: +d.toFixed(1) });
            break;
          }
        }
      }
    }
    return out.sort(function (x, y) { return x.orb - y.orb; });
  }

  /* ---------- 달 위상 ---------- */
  var PHASE = ['신월', '초승달', '상현달', '차오르는 달', '보름달', '기우는 달', '하현달', '그믐달'];
  function phaseOf(sunLon, moonLon) {
    var el = ((moonLon - sunLon) % 360 + 360) % 360;
    var idx = Math.floor((el + 22.5) / 45) % 8;
    var illum = (1 - Math.cos(el * Math.PI / 180)) / 2;
    return { el: el, name: PHASE[idx], illum: illum };
  }

  /* ---------- 원판 (js/wheel.js 의 판화 원판 좌표계를 옮겨 적은 값) ---------- */
  var PLATE = {
    frame: 'assets/img/old-style/chart-wheel-02-frame.webp',
    disc: 'assets/img/old-style/chart-wheel-02-disc.webp',
    side: 1254, discSide: 1076, cx: 628.5, cy: 627.0, rOuter: 524.0, rInner: 264.0
  };
  function colorOf(key) {
    if (key === 'trine' || key === 'sextile') return '#C9B78A';
    if (key === 'square' || key === 'opposition') return '#8E4A32';
    return '#FBF3DC';
  }
  function widthOf(key) { return key === 'conjunction' ? 2.4 : 1.1; }
  function glyph(ch) {
    if (window.TR && window.TR.glyph) return window.TR.glyph(ch);
    return String(ch || '');
  }

  function buildSVG(c, found) {
    var W = 520, C = 260, R_OUT = 216;
    var k = R_OUT / PLATE.rOuter;
    var Cx = C + (PLATE.cx - PLATE.side / 2) * k, Cy = C + (PLATE.cy - PLATE.side / 2) * k;
    var rSign = PLATE.rInner * k;
    var rCuspIn = rSign * 0.52, rPlanet = rSign * 0.82, rNum = rSign * 0.33;
    var ASC = c.angles && c.angles.asc ? c.angles.asc.lon : 90;
    function pt(r, L) { var a = Math.PI * (180 - L + ASC) / 180; return [Cx + r * Math.cos(a), Cy + r * Math.sin(a)]; }
    function f(n) { return n.toFixed(1); }

    var s = [];
    s.push('<svg id="trChartSvg" viewBox="0 0 ' + W + ' ' + W + '" role="img" aria-label="지금 이 순간의 하늘 차트 원판">');
    s.push('<image x="' + f(Cx - PLATE.side * k / 2) + '" y="' + f(Cy - PLATE.side * k / 2) + '" width="' + f(PLATE.side * k) + '" height="' + f(PLATE.side * k) + '" href="' + PLATE.frame + '" preserveAspectRatio="none"/>');
    s.push('<g transform="rotate(' + (ASC - 90) + ' ' + f(Cx) + ' ' + f(Cy) + ')">');
    s.push('<image x="' + f(Cx - PLATE.discSide * k / 2) + '" y="' + f(Cy - PLATE.discSide * k / 2) + '" width="' + f(PLATE.discSide * k) + '" height="' + f(PLATE.discSide * k) + '" href="' + PLATE.disc + '" preserveAspectRatio="none"/>');
    s.push('</g>');

    /* 하우스 — 지금 서울의 플라시두스 커스프 */
    if (c.houses) {
      for (var h = 0; h < 12; h++) {
        var L = c.houses[h].cusp, nx = c.houses[(h + 1) % 12].cusp;
        var span = ((nx - L) % 360 + 360) % 360;
        if (span <= 0) span = 1;
        var q1 = pt(rSign - 2, L), q2 = pt(rCuspIn, L), major = (h % 3 === 0);
        s.push('<line x1="' + f(q1[0]) + '" y1="' + f(q1[1]) + '" x2="' + f(q2[0]) + '" y2="' + f(q2[1]) + '" stroke="' +
          (major ? '#2F5445' : '#B59A63') + '" stroke-width="' + (major ? 1.1 : 0.55) + '" stroke-dasharray="' +
          (major ? '0' : '2 2.6') + '" opacity="' + (major ? '.85' : '.8') + '"/>');
        var hn = pt(rNum, L + span / 2);
        s.push('<text x="' + f(hn[0]) + '" y="' + f(hn[1] + 2.8) + '" text-anchor="middle" font-size="8.2" fill="#7A5C1C" font-family="serif" opacity=".95">' + c.houses[h].n + '</text>');
      }
      var ascPt = pt(rSign - 1, c.angles.asc.lon), ascPt2 = pt(rCuspIn * 0.72, c.angles.asc.lon);
      s.push('<line x1="' + f(ascPt[0]) + '" y1="' + f(ascPt[1]) + '" x2="' + f(ascPt2[0]) + '" y2="' + f(ascPt2[1]) + '" stroke="#1E3A31" stroke-width="1.2"/>');
      var at = pt(rCuspIn * 0.52, c.angles.asc.lon);
      s.push('<text x="' + f(at[0]) + '" y="' + f(at[1] + 2.4) + '" text-anchor="middle" font-size="6.4" fill="#1E3A31" letter-spacing="0.6">ASC</text>');
    }

    /* 행성 자리 — 겹치면 안쪽 고리로 한 칸씩 내립니다 (wheel.js 와 같은 방식) */
    var P = c.planets;
    var pts = [];
    var order = P.map(function (p, i) { return { i: i, L: ((p.lon % 360) + 360) % 360 }; })
                 .sort(function (a, b) { return a.L - b.L; });
    var lastL = -999, ring = 0;
    order.forEach(function (o) {
      if (o.L - lastL < 12) { ring = 1 - ring; } else { ring = 0; }
      lastL = o.L;
      o.c = pt(rPlanet - ring * 14, o.L);
      pts[o.i] = o;
    });

    /* 각도선 */
    s.push('<g>');
    found.forEach(function (a) {
      var ia = P.indexOf(a.a), ib = P.indexOf(a.b);
      var A1 = (pts[ia] || {}).c || pt(rPlanet, a.a.lon), B1 = (pts[ib] || {}).c || pt(rPlanet, a.b.lon);
      s.push('<line x1="' + f(A1[0]) + '" y1="' + f(A1[1]) + '" x2="' + f(B1[0]) + '" y2="' + f(B1[1]) + '" stroke="' +
        colorOf(a.key) + '" stroke-width="' + widthOf(a.key) + '" opacity=".55"/>');
    });
    s.push('</g>');

    /* 행성 */
    P.forEach(function (p, i) {
      var o = pts[i], cc = o.c;
      var tick = pt(rSign - 2, o.L);
      s.push('<line x1="' + f(tick[0]) + '" y1="' + f(tick[1]) + '" x2="' + f(cc[0]) + '" y2="' + f(cc[1]) + '" stroke="#B59A63" stroke-width="0.45" opacity=".75"/>');
      s.push('<g><circle cx="' + f(cc[0]) + '" cy="' + f(cc[1]) + '" r="8.4" fill="#FBF3DC" stroke="#B59A63" stroke-width="0.6"/>');
      s.push('<text x="' + f(cc[0]) + '" y="' + f(cc[1] + 3.2) + '" text-anchor="middle" font-size="9.6" fill="#1E3A31" font-family="serif">' + glyph(p.symbol) + '</text>');
      if (p.retrograde) s.push('<text x="' + f(cc[0] + 8.5) + '" y="' + f(cc[1] - 6) + '" text-anchor="middle" font-size="6.4" fill="#8E4A32" font-family="serif">℞</text>');
      s.push('</g>');
    });

    /* 중심 */
    s.push('<circle cx="' + f(Cx) + '" cy="' + f(Cy) + '" r="1.7" fill="#8C6B22" opacity=".75"/>');
    s.push('<circle cx="' + f(Cx) + '" cy="' + f(Cy) + '" r="6.5" fill="none" stroke="#B59A63" stroke-width="0.5" opacity=".6"/>');
    s.push('</svg>');
    return s.join('');
  }

  /* ---------- 표·문단 ---------- */
  function tableHTML(c) {
    var rows = c.planets.map(function (p) {
      return '<tr>' +
        '<th scope="row"><span class="tr-g">' + glyph(p.symbol) + '</span>' + esc(p.ko) + (p.retrograde ? ' <span class="tr-r">℞</span>' : '') + '</th>' +
        '<td>' + esc(p.text) + '</td>' +
        '<td class="tr-num">' + p.lon.toFixed(2) + '°</td>' +
        '<td class="tr-num">' + (p.house ? p.house + 'H' : '—') + '</td>' +
        '</tr>';
    }).join('');
    return '<table class="tr-tbl"><thead><tr><th>행성</th><th>자리</th><th>황경</th><th>하우스</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function aspectHTML(found) {
    if (!found.length || !window.ASPECTS) return '';
    var list = window.ASPECTS.aspects || [];
    var meta = {};
    list.forEach(function (a) { meta[a.key] = a; });
    var out = '';
    found.slice(0, 3).forEach(function (a) {
      var m = meta[a.key];
      if (!m) return;
      out += '<div class="tr-asp-item">' +
        '<div class="tr-asp-hd"><span class="tr-g">' + glyph(a.a.symbol) + glyph(a.b.symbol) + '</span>' +
        '<b>' + esc(a.a.ko + ' · ' + a.b.ko) + '</b>' +
        '<span class="tr-asp-deg">' + esc(m.ko + ' ' + m.deg + '° · 오브 ' + a.orb + '°') + '</span></div>' +
        '<p>' + esc(a.a.ko + '과 ' + a.b.ko + '이 ' + m.ko + '으로 만납니다. ' + m.relation) + '</p>' +
        '</div>';
    });
    return out;
  }

  /* ---------- 그리기 ---------- */
  var lastChart = null;

  /* 원판 그리기는 다른 화면(sample.html 의 샘플 리포트)에서도 씁니다 */
  window.TRTRANSIT = { build: buildSVG, aspectsOf: aspectsOf, phaseOf: phaseOf, glyph: glyph };

  /* 이 화면(sky.html)이 아니면 그리지 않고 여기서 끝냅니다 */
  if (!wheelHost && !tableHost) return;

  function draw(c, t) {
    if (nowHost) nowHost.textContent = stampText(t);
    if (!c || c.ok === false) {
      var msg = '<div class="note-box">지금 하늘을 계산하지 못했습니다. 화면을 새로 고쳐 주세요.</div>';
      if (wheelHost) wheelHost.innerHTML = msg;
      return;
    }
    var found = aspectsOf(c.planets);
    if (wheelHost) wheelHost.innerHTML = buildSVG(c, found);
    if (tableHost) tableHost.innerHTML = tableHTML(c);

    var sun = c.planets[0], moon = c.planets[1];
    if (moonHost) {
      var ph = phaseOf(sun.lon, moon.lon);
      moonHost.innerHTML = '<b>달 위상</b> — ' + esc(ph.name) + ' · 밝기 ' + Math.round(ph.illum * 100) + '%' +
        '<span class="tr-sub">태양에서 ' + ph.el.toFixed(1) + '° 떨어져 있습니다</span>';
    }
    if (aspHost) {
      aspHost.innerHTML = aspectHTML(found) ||
        '<p class="tr-sub">지금은 오브 안에 들어오는 주요 각도가 없습니다. 행성끼리 서로 멀리 떨어져 있는 시간입니다.</p>';
    }
    if (basisHost) {
      basisHost.innerHTML = '서울 기준(위도 37.57 · 경도 126.98) · 플라시두스 하우스 · 황도 트로피컬 · ' +
        '천체력 VSOP87D / ELP-2000/82 · ' + esc(c.meta && c.meta.engine ? c.meta.engine : 'tararin-astro') +
        ' · 계산 ' + esc(stampText(t));
    }
    lastChart = c;
  }

  function refresh() {
    var t = nowKST();
    if (!window.Astro) {
      if (wheelHost) wheelHost.innerHTML = '<div class="note-box">계산 엔진을 불러오지 못해 지금 하늘을 그리지 못했습니다.</div>';
      return;
    }
    var c = null;
    try {
      c = window.Astro.computeChart({ y: t.y, m: t.m, d: t.d, h: t.h, mi: t.mi, s: t.s, city: 'seoul' });
    } catch (e) { c = null; }
    draw(c, t);
  }

  var btn = document.getElementById('trRefresh');
  if (btn) btn.addEventListener('click', refresh);

  /* 열어 둔 화면은 30초마다 다시 계산합니다 (화면이 보일 때만) */
  setInterval(function () {
    if (document.visibilityState === 'hidden') return;
    refresh();
  }, 30000);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refresh);
  else refresh();

  window.TRANSIT = { refresh: refresh, aspectsOf: aspectsOf, phaseOf: phaseOf, chart: function () { return lastChart; } };})();
