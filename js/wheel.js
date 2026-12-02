/* 차트 원판 · 각도 · 행성 · 하우스 — wheel.html / report.html
   값은 js/chart.js(TRCHART)에서 옵니다 — 실제 계산(engine/astro.js) 또는 예시 차트. */
(function () {
  'use strict';
  var T = window.TARARIN, A = window.ASPECTS;
  var CH = window.TRCHART ? window.TRCHART.get() : null;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!CH) return;   /* 엔진도 예시 데이터도 없으면 아무것도 그리지 않습니다 */

  var LIVE = !!CH.live;
  var HAS_TIME = !!(CH.angles && CH.timeKnown);
  var P = CH.positions;
  var ASPECTS_FOUND = CH.aspects;

  /* ---- 날짜·기준 표시 ---- */
  var stampEl = document.getElementById('chartStamp');
  if (stampEl) {
    stampEl.textContent = CH.stamp + (LIVE && !HAS_TIME ? ' · 상승궁·하우스는 열지 않음' : '');
  }
  var capEl = document.getElementById('wheelCaption');
  if (capEl) {
    capEl.textContent = LIVE
      ? (HAS_TIME ? '출생 정보로 계산' : '시각 모름 · 태양·달·행성만')
      : '예시 값 · 실제 계산 아님';
  }

  var SIGN_ORDER = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
  function sig(id) { return T.signs[window.TR.signIndex(id)]; }
  function nodePos(lon) {
    lon = ((lon % 360) + 360) % 360;
    var idx = Math.floor(lon / 30);
    var s = sig(SIGN_ORDER[idx]) || {};
    return { lon: lon, sign: SIGN_ORDER[idx], signKo: s.ko || '', text: window.TRCHART.posText(lon) };
  }
  var NODE_N = nodePos(CH.node ? CH.node.lon : 0);
  var NODE_S = nodePos((CH.node ? CH.node.lon : 0) + 180);

  var ASP = {};
  A.aspects.forEach(function (a) { ASP[a.key] = a; });

  function colorOf(key) {
    if (key === 'trine' || key === 'sextile') return '#C9B78A';
    if (key === 'square' || key === 'opposition') return '#8E4A32';
    return '#FBF3DC';
  }
  function widthOf(key) { return key === 'conjunction' ? 2.6 : 1.1; }

  /* ---- 원판 ---- */
  /* 판화 원판. 원본 PNG에서 좌우 반전해 잘라 낸 원판(disc)과 그 자리를 메운 틀(frame)을 씁니다.
     원판은 상승궁이 9시에 오도록 돌려 얹고, 그 위에 하우스·행성·각도를 같은 각도식으로 그립니다.
     다른 판으로 바꾸려면 아래 PLATE_KEY 한 줄만 고치면 됩니다. */
  var PLATES = {
    '02': { frame: 'assets/img/old-style/chart-wheel-02-frame.webp',
            disc: 'assets/img/old-style/chart-wheel-02-disc.webp',
            side: 1254, discSide: 1076, cx: 628.5, cy: 627.0, rOuter: 524.0, rInner: 264.0 },
    '01': { frame: 'assets/img/old-style/chart-wheel-01-frame.webp',
            disc: 'assets/img/old-style/chart-wheel-01-disc.webp',
            side: 1254, discSide: 1016, cx: 626.0, cy: 626.0, rOuter: 487.0, rInner: 285.0 }
  };
  var PLATE_KEY = '02';
  /* 상승궁(도). 시각이 없으면 상승궁이 없으므로 양자리 0°를 12시에 두는 고정 방향(90)을 씁니다. */
  var ASC_DEG = (CH.timeKnown && CH.angles && CH.angles.asc) ? CH.angles.asc.lon : 90;

  function buildWheel() {
    /* 원판 기하 — 판화 원판 이미지에 맞춘 값. 아래 그리기 코드는
       Cx, Cy, P, R_OUT, rSign, rCuspIn, rPlanet, rNode, rNum, pt() 만 씁니다. */
    var W = 520, C = 260, R_OUT = 216;   /* 원판 틀까지 잘리지 않게 520 상자에 꽉 차는 값 */
    var PL = PLATES[PLATE_KEY] || PLATES['02'];      /* 판화 원판 이미지 (행성 위치 배열 P와 이름이 겹치지 않게 PL) */
    var k = R_OUT / PL.rOuter;                      /* 이미지 px → SVG 단위 */
    var Cx = C + (PL.cx - PL.side / 2) * k, Cy = C + (PL.cy - PL.side / 2) * k;
    var rSign = PL.rInner * k;                      /* 12궁 띠 안쪽 반지름 */
    var rCuspIn = rSign * 0.52, rPlanet = rSign * 0.82, rNode = rSign * 0.62, rNum = rSign * 0.33;
    /* 화면 각도 φ = 180 - L + ASC (φ는 오른쪽 0°, 화면 기준 시계 방향). 상승궁이 9시에 옵니다. */
    function pt(r, L) { var a = Math.PI * (180 - L + ASC_DEG) / 180; return [Cx + r * Math.cos(a), Cy + r * Math.sin(a)]; }
    function f(n) { return n.toFixed(1); }
    var s = [];
    s.push('<svg id="chartSvg" viewBox="0 0 ' + W + ' ' + W + '" role="img" aria-label="출생차트 원판">');
    /* 1) 장식 틀 */
    s.push('<image x="' + f(Cx - PL.side * k / 2) + '" y="' + f(Cy - PL.side * k / 2) + '" width="' + f(PL.side * k) + '" height="' + f(PL.side * k) + '" href="' + PL.frame + '" preserveAspectRatio="none"/>');
    /* 2) 12궁 판화 원판 — 상승궁이 9시로 오도록 회전 */
    s.push('<g transform="rotate(' + (ASC_DEG - 90) + ' ' + f(Cx) + ' ' + f(Cy) + ')">');
    s.push('<image x="' + f(Cx - PL.discSide * k / 2) + '" y="' + f(Cy - PL.discSide * k / 2) + '" width="' + f(PL.discSide * k) + '" height="' + f(PL.discSide * k) + '" href="' + PL.disc + '" preserveAspectRatio="none"/>');
    s.push('</g>');

    /* 하우스 — 플라시두스 커스프(계산값). 시각을 모르면 그리지 않습니다. */
    if (CH.houses && HAS_TIME) {
      for (var h = 0; h < 12; h++) {
        var L = CH.houses[h].cusp;
        var nx = CH.houses[(h + 1) % 12].cusp;
        var span = ((nx - L) % 360 + 360) % 360;
        if (span <= 0) span = 1;
        var q1 = pt(rSign - 2, L), q2 = pt(rCuspIn, L), major = (h % 3 === 0);
        s.push('<line x1="' + q1[0].toFixed(1) + '" y1="' + q1[1].toFixed(1) + '" x2="' + q2[0].toFixed(1) + '" y2="' + q2[1].toFixed(1) + '" stroke="' + (major ? '#2F5445' : '#B59A63') + '" stroke-width="' + (major ? 1.1 : 0.55) + '" stroke-dasharray="' + (major ? '0' : '2 2.6') + '" opacity="' + (major ? '.85' : '.8') + '"/>');
        var hn = pt(rNum, L + span / 2);
        s.push('<text x="' + hn[0].toFixed(1) + '" y="' + (hn[1] + 2.8).toFixed(1) + '" text-anchor="middle" font-size="8.2" fill="#7A5C1C" font-family="serif" opacity=".95">' + CH.houses[h].n + '</text>');
      }
      var asc = CH.angles.asc.lon;
      var ap = pt(rSign - 1, asc), ap2 = pt(rCuspIn * 0.72, asc);
      s.push('<line x1="' + ap[0].toFixed(1) + '" y1="' + ap[1].toFixed(1) + '" x2="' + ap2[0].toFixed(1) + '" y2="' + ap2[1].toFixed(1) + '" stroke="#1E3A31" stroke-width="1.2"/>');
      var at = pt(rCuspIn * 0.52, asc);
      s.push('<text x="' + at[0].toFixed(1) + '" y="' + (at[1] + 2.4).toFixed(1) + '" text-anchor="middle" font-size="6.4" fill="#1E3A31" letter-spacing="0.6">ASC</text>');
    }

    /* 각도선 — 행성 자리를 먼저 정하고, 그 점끼리 잇습니다 */
    var ptsPl = [];
    var order = P.map(function (p, i) { return { i: i, L: ((p.lon % 360) + 360) % 360 }; })
                   .sort(function (a, b) { return a.L - b.L; });
    var lastL = -999, ring = 0;
    order.forEach(function (o) {
      if (o.L - lastL < 12) { ring = 1 - ring; } else { ring = 0; }
      lastL = o.L;
      o.c = pt(rPlanet - ring * 14, o.L);
      o.ring = ring;
      ptsPl[o.i] = o;
    });
    s.push('<g id="aspectLines">');
    ASPECTS_FOUND.forEach(function (a, idx) {
      var ia = P.indexOf(a.a), ib = P.indexOf(a.b);
      var A1 = (ptsPl[ia] || {}).c || pt(rPlanet, a.a.lon), B1 = (ptsPl[ib] || {}).c || pt(rPlanet, a.b.lon);
      var len = Math.hypot(A1[0] - B1[0], A1[1] - B1[1]);
      s.push('<line class="asline" data-i="' + idx + '" data-key="' + a.key + '" x1="' + A1[0].toFixed(1) + '" y1="' + A1[1].toFixed(1) +
        '" x2="' + B1[0].toFixed(1) + '" y2="' + B1[1].toFixed(1) + '" stroke="' + colorOf(a.key) + '" stroke-width="' + widthOf(a.key) +
        '" stroke-dasharray="' + len.toFixed(0) + '" stroke-dashoffset="' + (reduce ? 0 : len.toFixed(0)) + '" opacity="' + (reduce ? 0.9 : 0.9) + '"/>');
    });
    s.push('</g>');

    /* 행성 — 겹치는 것은 안쪽 고리로 한 칸씩 내리고, 원래 각도까지 짧은 선을 긋습니다 */
    P.forEach(function (p, i) {
      var o = ptsPl[i], c = o.c;
      var tick = pt(rSign - 2, o.L);
      s.push('<line x1="' + tick[0].toFixed(1) + '" y1="' + tick[1].toFixed(1) + '" x2="' + c[0].toFixed(1) + '" y2="' + c[1].toFixed(1) + '" stroke="#B59A63" stroke-width="0.45" opacity=".75"/>');
      s.push('<g class="pl" data-i="' + i + '"><circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="8.4" fill="#FBF3DC" stroke="#B59A63" stroke-width="0.6"/>');
      s.push('<text x="' + c[0].toFixed(1) + '" y="' + (c[1] + 3.2).toFixed(1) + '" text-anchor="middle" font-size="9.6" fill="#1E3A31" font-family="serif">' + window.TR.glyph(p.g) + '</text>');
      if (p.retrograde) s.push('<text x="' + (c[0] + 8.5).toFixed(1) + '" y="' + (c[1] - 6).toFixed(1) + '" text-anchor="middle" font-size="6.4" fill="#8E4A32" font-family="serif">℞</text>');
      s.push('</g>');
    });

    /* 노드 — 평균 노드와 그 반대쪽 */
    [[NODE_N, 'north'], [NODE_S, 'south']].forEach(function (pair) {
      var n = pair[0], c = pt(rNode, n.lon);
      s.push('<g class="node" data-n="' + pair[1] + '" style="cursor:pointer"><circle class="nodepulse" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="4.2" fill="#6E8C5E" opacity=".85"/>' +
        '<circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="9" fill="transparent"/></g>');
    });

    /* 중심 — 판화 원판 가운데의 작은 표식 (글자는 아래 캡션에 그대로 있습니다) */
    s.push('<circle cx="' + Cx.toFixed(1) + '" cy="' + Cy.toFixed(1) + '" r="1.7" fill="#8C6B22" opacity=".75"/>');
    s.push('<circle cx="' + Cx.toFixed(1) + '" cy="' + Cy.toFixed(1) + '" r="6.5" fill="none" stroke="#B59A63" stroke-width="0.5" opacity=".6"/>');

    /* 검증용 격자 (?grid=1) — 12궁 경계와 판화 칸 경계가 겹치는지 눈으로 확인합니다. */
    if (/(^|[?&])grid=1/.test(location.search)) {
      s.push('<g id="debugGrid">');
      for (var gq = 0; gq < 12; gq++) {
        var g1 = pt(rCuspIn * 0.85, gq * 30), g2 = pt(R_OUT * 1.01, gq * 30);
        s.push('<line x1="' + g1[0].toFixed(1) + '" y1="' + g1[1].toFixed(1) + '" x2="' + g2[0].toFixed(1) + '" y2="' + g2[1].toFixed(1) + '" stroke="#C0392B" stroke-width="0.9"/>');
        var gl = pt(R_OUT * 1.05, gq * 30);
        s.push('<text x="' + gl[0].toFixed(1) + '" y="' + (gl[1] + 2).toFixed(1) + '" text-anchor="middle" font-size="6" fill="#C0392B" font-family="serif">' + (gq * 30) + '</text>');
      }
      s.push('<circle cx="' + Cx.toFixed(1) + '" cy="' + Cy.toFixed(1) + '" r="' + R_OUT.toFixed(1) + '" fill="none" stroke="#C0392B" stroke-width="0.7" stroke-dasharray="3 3"/>');
      s.push('<circle cx="' + Cx.toFixed(1) + '" cy="' + Cy.toFixed(1) + '" r="' + rSign.toFixed(1) + '" fill="none" stroke="#C0392B" stroke-width="0.7" stroke-dasharray="3 3"/>');
      s.push('</g>');
    }
    s.push('</svg>');
    return s.join('');
  }

  var host = document.getElementById('wheel');
  var highlight = null;   /* 원판을 그린 뒤에 채워지는 함수 — 목록에서 각도를 골라도 부를 수 있게 바깥에 둡니다 */
  if (host) {
    host.innerHTML = buildWheel();
    var svg = document.getElementById('chartSvg');

    /* 선 긋기 애니메이션 */
    if (!reduce) {
      [].forEach.call(svg.querySelectorAll('.asline'), function (ln, i) {
        var len = parseFloat(ln.getAttribute('stroke-dasharray'));
        setTimeout(function () {
          ln.style.transition = 'stroke-dashoffset .6s ease-out';
          ln.setAttribute('stroke-dashoffset', '0');
        }, 120 + i * 40);
      });
    }

    /* 노드 호흡 */
    if (!reduce) {
      [].forEach.call(svg.querySelectorAll('.nodepulse'), function (c) {
        c.style.animation = 'nodeBreath 3.6s ease-in-out infinite';
      });
    }

    function clearHi() {
      [].forEach.call(svg.querySelectorAll('.asline'), function (l) { l.style.opacity = ''; l.style.strokeWidth = ''; });
      [].forEach.call(svg.querySelectorAll('.pl'), function (p) { p.style.transform = ''; });
    }
    function highlightLine(idx) {
      var a = ASPECTS_FOUND[idx];
      if (!a) return;
      [].forEach.call(svg.querySelectorAll('.asline'), function (l) {
        l.style.opacity = (+l.getAttribute('data-i') === idx) ? '1' : '.18';
        if (+l.getAttribute('data-i') === idx) l.style.strokeWidth = '2.4';
      });
      [].forEach.call(svg.querySelectorAll('.pl'), function (p) {
        var i = +p.getAttribute('data-i');
        p.style.transform = (P[i] === a.a || P[i] === a.b) ? 'scale(1.18)' : 'scale(.9)';
        p.style.transformOrigin = 'center';
      });
    }

    highlight = highlightLine;

    svg.addEventListener('click', function (e) {
      var ln = e.target.closest('.asline');
      if (ln) { selectAspect(+ln.getAttribute('data-i')); return; }
      var nd = e.target.closest('.node');
      if (nd) { showNode(nd.getAttribute('data-n')); }
    });
  }

  /* ---- 각도 목록 ---- */
  var alist = document.getElementById('aspectList');
  function josa(word, withBatchim, without) {
    var s = String(word || '');
    if (!s) return without;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return without;
    return ((c - 0xAC00) % 28) ? withBatchim : without;
  }
  function aspectSentence(a) {
    var pa = A.planets.filter(function (p) { return p.ko === a.a.ko; })[0] || { phrase: a.a.ko };
    var pb = A.planets.filter(function (p) { return p.ko === a.b.ko; })[0] || { phrase: a.b.ko };
    var asp = ASP[a.key];
    return pa.phrase + josa(pa.phrase, '과', '와') + ' ' + pb.phrase + josa(pb.phrase, '이', '가') + ' ' + asp.ko + '(' + asp.deg + '°)로 만납니다. ' + asp.relation + ' ' + asp.action;
  }
  if (alist) {
    alist.innerHTML = ASPECTS_FOUND.map(function (a, i) {
      var asp = ASP[a.key];
      return '<button class="pitem" type="button" data-i="' + i + '">' +
        '<span class="g" style="color:' + colorOf(a.key) + '">' + a.a.g + a.b.g + '</span>' +
        '<span class="nm">' + a.a.ko + ' · ' + a.b.ko + '<span>' + asp.ko + ' ' + asp.deg + '° · 오브 ' + a.orb + '°</span></span>' +
        '<span class="st" style="border-color:' + colorOf(a.key) + ';color:' + colorOf(a.key) + '">' + asp.ko + '</span></button>';
    }).join('');
  }
  function selectAspect(i) {
    var a = ASPECTS_FOUND[i];
    if (!a) return;
    if (window.TRINTERP && !window.TRINTERP.get()) { var li = i; window.TRINTERP.ready().then(function (d) { if (d) selectAspect(li); }); return; }
    var out = document.getElementById('aspectRead');
    if (out.tagName === 'DIV') { out.style.display = 'block'; }
    var foot = '<p style="font-size:11px;color:#4E6E5C;margin-top:8px">정확한 각 ' + a.exact + '° · 오브 ' + a.orb + '° (허용 오브: 합·대립 8°/6°, 삼분 7°/6°, 사각 6°/5°, 육분 5°/4° — 태양·달/행성)</p>';
    var richAsp = window.TRINTERP ? window.TRINTERP.aspect(a.key) : null;
    if (richAsp) {
      var pairLine = window.TRINTERP.pair(a.a.key, a.b.key);
      out.innerHTML = window.TRINTERP.aspectHTML(richAsp, pairLine,
        a.a.ko + ' · ' + a.b.ko + ' · ' + ASP[a.key].ko + ' ' + ASP[a.key].deg + '°') + foot;
    } else {
      out.innerHTML = '<b>' + a.a.ko + ' · ' + a.b.ko + ' · ' + ASP[a.key].ko + ' ' + ASP[a.key].deg + '°</b>' +
        '<p>' + aspectSentence(a) + '</p>' + foot;
    }
    if (document.getElementById('chartSvg') && highlight) highlight(i);
    try { window.TR.write('tararin.lastAspect', { key: a.key, a: a.a.ko, b: a.b.ko }); } catch (e) {}
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  if (alist) alist.addEventListener('click', function (e) {
    var b = e.target.closest('.pitem'); if (b) selectAspect(+b.getAttribute('data-i'));
  });

  /* ---- 노드 ---- */
  var nb = document.getElementById('nodeButtons');
  if (nb) {
    nb.innerHTML = '<button class="pitem" style="border:1px solid var(--gold);padding:9px 10px" data-n="south"><span class="g">◐</span><span class="nm">익숙한 쪽<span>남쪽 노드 · ' + NODE_S.text + '</span></span></button>' +
      '<button class="pitem" style="border:1px solid var(--gold);padding:9px 10px" data-n="north"><span class="g">◑</span><span class="nm">낯선 쪽<span>북쪽 노드 · ' + NODE_N.text + '</span></span></button>';
    nb.addEventListener('click', function (e) {
      var b = e.target.closest('.pitem'); if (b) showNode(b.getAttribute('data-n'));
    });
  }
  function showNode(side) {
    var out = document.getElementById('nodeRead');
    if (!out) return;
    out.style.display = 'block';
    var n = side === 'south' ? NODE_S : NODE_N;
    var body = (A.nodes[side] || {})[n.sign] || '';
    var label = side === 'south' ? '익숙한 쪽 · 남쪽 노드' : '낯선 쪽 · 북쪽 노드';
    out.innerHTML = '<b>' + label + ' · ' + n.text + '</b><p>' + body + '</p>' +
      '<p style="font-size:11px;color:#4E6E5C;margin-top:6px">노드는 ' + (side === 'south' ? '이미 익숙한 쪽' : '아직 낯선 쪽') + '으로만 읽습니다. 좋고 나쁨이 없습니다. (트루 노드 기준)</p>';
    if (document.getElementById('chartSvg')) {
      var svg2 = document.getElementById('chartSvg');
      [].forEach.call(svg2.querySelectorAll('.asline'), function (l) { l.style.opacity = '.18'; });
    }
    out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---- 행성 목록 ---- */
  var plist = document.getElementById('planetList');
  if (plist) {
    plist.innerHTML = A.planets.map(function (p, i) {
      var pos = P.filter(function (x) { return x.ko === p.ko; })[0];
      var sub = pos
        ? pos.text + (pos.house ? ' · ' + pos.house + '하우스' : '') + (pos.retrograde ? ' · 역행' : '')
        : '—';
      return '<button class="pitem" type="button" data-i="' + i + '"><span class="g">' + p.glyph + '</span>' +
        '<span class="nm">' + p.ko + ' · ' + p.fn + '<span>' + sub + '</span></span>' +
        '<span class="st">열림</span></button>';
    }).join('');
    plist.addEventListener('click', function (e) {
      var b = e.target.closest('.pitem'); if (!b) return;
      if (window.TRINTERP && !window.TRINTERP.get()) { window.TRINTERP.ready().then(function (d) { if (d) b.click(); }); return; }
      var p = A.planets[+b.getAttribute('data-i')];
      var pos = P.filter(function (x) { return x.ko === p.ko; })[0];
      var bySign = (window.PLANET_SIGN && pos) ? window.PLANET_SIGN[p.key][pos.sign] : null;
      var meta = (window.PLANET_META || []).filter(function (m) { return m.key === p.key; })[0];
      var rich = (window.TRINTERP && pos) ? window.TRINTERP.planet(p.key, pos.sign) : null;
      var out = document.getElementById('planetRead');
      out.style.display = 'block';
      if (rich) {
        var hp = (pos && pos.house) ? window.TRINTERP.house(pos.house) : null;
        out.innerHTML = '<p style="font-family:var(--serif);font-size:14px;color:var(--deep);margin-bottom:8px">' + p.glyph + ' ' + p.ko + ' · ' + (pos ? pos.text : '') +
          (pos && pos.house ? ' · ' + pos.house + '하우스' + (pos.retrograde ? ' · 역행 중' : '') : '') + '</p>' +
          window.TRINTERP.planetHTML(rich, { hideHeadline: true }) +
          (hp ? '<p class="marginnote" style="margin-top:10px">이 행성은 ' + pos.house + '하우스(' + hp.ko + ')에 놓여 있어 — ' + window.TRINTERP.esc(hp.lead) + '</p>' : '') +
          '<p style="font-size:11px;color:#4E6E5C;margin-top:8px">' + (meta ? meta.axis : p.fn) + '</p>';
      } else {
        out.innerHTML = '<b>' + p.glyph + ' ' + p.ko + ' · ' + (pos ? pos.text : '') + '</b>' +
          (pos && pos.house ? '<p style="font-size:11px;color:#4E6E5C;margin:2px 0 6px">' + pos.house + '하우스' + (pos.retrograde ? ' · 역행 중' : '') + '</p>' : '') +
          '<p>' + (bySign ? bySign.join(' ') : '해설을 불러오지 못했습니다.') + '</p>' +
          '<p style="font-size:11px;color:#4E6E5C;margin-top:6px">' + (meta ? meta.axis : p.fn) + '</p>';
      }
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  /* ---- 하우스 목록 ---- */
  var hlist = document.getElementById('houseList');
  if (hlist && window.HOUSES) {
    var hasTime = HAS_TIME;
    hlist.innerHTML = window.HOUSES.houses.map(function (h, i) {
      var hs = (hasTime && CH.houses) ? CH.houses[i] : null;
      var sub = hs ? (hs.text + ' · ' + h.sub) : h.sub;
      return '<button class="pitem" type="button" data-i="' + i + '"><span class="g" style="font-family:var(--serif);font-size:12px">' + h.n + '</span>' +
        '<span class="nm">' + h.ko + '<span>' + sub + '</span></span>' +
        '<span class="st' + (hasTime ? '' : ' lock') + '">' + (hasTime ? '열림' : '시각 필요') + '</span></button>';
    }).join('');
    hlist.addEventListener('click', function (e) {
      var btn = e.target.closest('.pitem'); if (!btn) return;
      if (window.TRINTERP && !window.TRINTERP.get()) { window.TRINTERP.ready().then(function (d) { if (d) btn.click(); }); return; }
      var h = window.HOUSES.houses[+btn.getAttribute('data-i')];
      var out = document.getElementById('houseRead');
      out.style.display = 'block';
      if (!hasTime || !CH.houses) {
        out.innerHTML = '<b>' + h.n + '하우스 · ' + h.ko + '</b><p>출생 시간이 없으면 하우스는 열지 않습니다. 상승궁이 정해져야 하우스가 정해지기 때문입니다. <a href="chart.html#birth">출생시간을 넣으면 열립니다.</a></p>';
      } else {
        var hs = CH.houses[+btn.getAttribute('data-i')];
        var temper = '';
        (window.HOUSES.signTemper || []).forEach(function (t) { if (t.sign === hs.sign) temper = t.text; });
        var richHouse = window.TRINTERP ? window.TRINTERP.house(h.n) : null;
        var richTemper = window.TRINTERP ? window.TRINTERP.temper(hs.sign) : '';
        if (richHouse) {
          out.innerHTML = window.TRINTERP.houseHTML(richHouse, richTemper || temper, hs.signKo) +
            '<p style="font-size:11px;color:#4E6E5C;margin-top:8px">커스프 ' + hs.text + '</p>';
        } else {
          out.innerHTML = '<b>' + h.n + '하우스 · ' + h.ko + '</b>' +
            '<p style="font-size:11px;color:#4E6E5C;margin-bottom:6px">커스프 ' + hs.text + '</p>' +
            '<p>' + h.body + '</p>' +
            '<p style="font-size:11px;color:#4E6E5C;margin-top:6px">이 하우스에 ' + hs.signKo + josa(hs.signKo, '이', '가') + ' 와서 — ' + temper + '</p>';
        }
      }
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    if (LIVE && !HAS_TIME) {
      var note = document.getElementById('houseLockNote');
      if (note) note.style.display = 'block';
    }
  }
})();
