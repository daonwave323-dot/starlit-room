/* 별빛서재 · 결과 리포트 골격 (2026-12-07)
   ─────────────────────────────────────────────────────────────
   점성술의 방(루나)과 타로의 방(미라) 결과를 같은 리포트 골격으로 그립니다.
   연금술의 방(솔) 결과와 같은 순서를 씁니다.

     ① 방 주인 이름표 + 제목 한 줄
     ② 결론 한 줄 큰 글자 (화면을 열자마자 3초 안에 보이는 답)
     ③ 얇은 구분선
     ④ 도식 한 칸 — 실제 계산값으로 그립니다
     ⑤ 항목별 리포트 섹션 (유료 본문)
     ⑥ 맨 아래 '오늘 할 일' 한 칸 카드
     ⑦ 다시 보기 / 나가기

   도식은 장식이 아니라 계산값입니다.
     · 출생 차트 휠 — engine/astro.js 가 낸 행성 황경(lon)과 상승궁 각도
     · 원소 비율 막대 — 태양·달·상승궁 2점, 나머지 행성 1점 가중치 합계
     · 타로 흐름 눈금 — 카드의 원소(불·공기·물·흙)를 나아감/머묾으로 환산
   이 파일은 화면만 만듭니다. 결제·잠금은 js/flow.js 의 기존 장치 그대로입니다.
*/
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  var GOLD = '#C9B78A';
  var GOLDD = '#D9C79E';
  var INK = '#FBF3DC';
  var SAGE = '#C2D1C7';
  var MUTED = 'rgba(251,243,220,.62)';
  var LEAF = '#8FB39D';
  var BRIGHT = '#F0DCA6';
  var ELS = ['불', '물', '공기', '흙'];

  function esc(s) { return S.esc(s); }
  function fx(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function shortSign(id) { return String(S.SIGN_KO[id] || '').replace('자리', ''); }

  /* ── ① ~ ④ 공통 골격 ─────────────────────────────────────── */

  function head(kicker, title, stamp) {
    return '<header class="rpt-head">' +
      '<p class="rpt-k">' + esc(kicker) + '</p>' +
      '<h1 class="rpt-h1">' + title + '</h1>' +
      (stamp ? '<p class="rpt-stamp">' + esc(stamp) + '</p>' : '') +
      '</header>';
  }

  /* 결론 한 줄 — 큰 글자. subs 는 그 아래 작은 문장(한두 줄). */
  function verdict(text, subs) {
    return '<div class="rpt-verdict">' +
      '<p class="rpt-vk">결론</p>' +
      '<p class="rpt-big">' + text + '</p>' +
      (subs && subs.length
        ? (subs.length === 1
            ? '<p class="rpt-sub">' + esc(subs[0]) + '</p>'
            : '<ul class="rpt-subs">' + subs.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>')
        : '') +
      '</div>';
  }

  function rule() { return '<div class="rpt-rule" aria-hidden="true"></div>'; }

  function fig(title, tag, inner, cap) {
    return '<figure class="rpt-fig" data-op-taste>' +
      '<div class="rpt-fighead"><b>' + esc(title) + '</b>' +
      (tag ? '<span>' + esc(tag) + '</span>' : '') + '</div>' +
      '<div class="rpt-figbody">' + inner + '</div>' +
      (cap ? '<figcaption class="rpt-cap">' + cap + '</figcaption>' : '') +
      '</figure>';
  }

  /* ⑦ 다시 보기 / 나가기 */
  function foot() {
    return '<div class="rpt-foot">' +
      '<button class="rpt-btn" type="button" data-rpt-top>다시 보기</button>' +
      '<button class="rpt-btn ghost" type="button" data-home>나가기</button>' +
      '</div>';
  }

  /* ⑤ 항목 섹션 — 유료 본문. 제목 · 구분선 · 문단 */
  function secs(items, startNo, extra) {
    var F = window.FRAME;
    var fctx = null;
    try { fctx = F ? F.ctx() : null; } catch (e) { fctx = null; }
    var no = startNo || 1;
    var out = (extra || []).map(function (x) {
      return '<section class="rpt-sec">' +
        '<h2><i>' + (no++) + '</i><span class="rpt-sec-t">' + esc(x.t) + '</span>' +
        (x.sub ? '<em class="rpt-sec-s">' + esc(x.sub) + '</em>' : '') + '</h2>' +
        (x.dh || '') +
        (x.lines || []).map(function (p) { return '<p class="rpt-p">' + esc(p) + '</p>'; }).join('') +
        '</section>';
    }).join('');
    (items || []).forEach(function (it) {
      out += '<section class="rpt-sec">' +
        '<h2><i>' + (no++) + '</i><span class="rpt-sec-t">' + esc(it.title) + '</span></h2>' +
        (F ? F.tags(it, fctx) : '') +
        (it.paras || []).map(function (p, j) {
          return '<p class="rpt-p' + (j === 0 ? ' lead' : '') + '">' + esc(p) + '</p>';
        }).join('') +
        (it.action ? '<p class="rpt-act"><b>오늘 할 한 가지</b> ' + esc(it.action) + '</p>' : '') +
        '</section>';
    });
    return out;
  }

  /* ⑥ 오늘 할 일 한 칸 */
  function todo(action, label) {
    if (!action) return '';
    return '<section class="rpt-todo">' +
      '<p class="rpt-todo-k">' + esc(label || '오늘 할 일') + '</p>' +
      '<p class="rpt-todo-t">' + esc(action) + '</p>' +
      '</section>';
  }

  /* ── 점성술 : 출생 차트 휠 ──────────────────────────────────
     12칸(궁), 열두 별자리 띠, 행성 10개를 실제 황경에 놓습니다.
     상승궁(ASC)이 있으면 왼쪽(9시)에 두고, 없으면 양자리 0°를 왼쪽에 둡니다. */
  function wheel(ch) {
    if (!ch || !ch.planets || !ch.planets.length) return '';
    var C = 180, R_OUT = 172, R_BAND = 141, R_TICK = 137, R_HOU = 96;
    var R_P1 = 116, R_D1 = 100, R_P2 = 102, R_D2 = 88, R_HN = 78, R_CEN = 62;
    var ascObj = (ch.angles && ch.timeKnown) ? ch.angles.asc : null;
    var ascLon = ascObj ? ascObj.lon : 0;

    function rad(lon) { return (180 - (lon - ascLon)) * Math.PI / 180; }
    function px(lon, r) { return C + r * Math.cos(rad(lon)); }
    function py(lon, r) { return C - r * Math.sin(rad(lon)); }
    function line(lon, r1, r2, stroke, w, op) {
      return '<line x1="' + fx(px(lon, r1)) + '" y1="' + fx(py(lon, r1)) + '" x2="' + fx(px(lon, r2)) +
        '" y2="' + fx(py(lon, r2)) + '" stroke="' + stroke + '" stroke-width="' + w + '"' +
        (op ? ' opacity="' + op + '"' : '') + '/>';
    }
    function txt(lon, r, size, fill, str, weight) {
      return '<text x="' + fx(px(lon, r)) + '" y="' + fx(py(lon, r)) + '" text-anchor="middle" dominant-baseline="central" ' +
        'font-size="' + size + '" fill="' + fill + '"' + (weight ? ' font-weight="' + weight + '"' : '') +
        '>' + str + '</text>';
    }
    /* 별자리 띠의 이름 — 띠를 따라(접선 방향) 눕혀 써서 기호와 겹치지 않게 합니다. */
    function bandTxt(lon, r, size, fill, str) {
      var phi = 180 - (lon - ascLon);
      var rot = 90 - phi;
      while (rot > 90) rot -= 180;
      while (rot < -90) rot += 180;
      var x = px(lon, r), y = py(lon, r);
      return '<text x="' + fx(x) + '" y="' + fx(y) + '" text-anchor="middle" dominant-baseline="central" ' +
        'font-size="' + size + '" fill="' + fill + '" transform="rotate(' + rot.toFixed(1) + ' ' + fx(x) + ' ' + fx(y) + ')">' + str + '</text>';
    }

    var sun = ch.planets[0], moon = ch.planets[1];
    var aria = '출생 차트 — 태양 ' + (sun ? sun.signKo + ' ' + sun.deg + '도' : '') +
      ', 달 ' + (moon ? moon.signKo + ' ' + moon.deg + '도' : '') +
      (ascObj ? ', 상승 ' + ascObj.signKo + ' ' + ascObj.deg + '도' : ', 시각 모름') + '. 열두 별자리와 열두 집 위에 행성 열 개를 실제 각도로 놓았다.';

    var o = '<svg class="rpt-wheel" viewBox="0 0 360 360" role="img" aria-label="' + esc(aria) + '">';
    o += '<circle cx="180" cy="180" r="' + R_OUT + '" fill="#141F1A" stroke="' + GOLD + '" stroke-width=".9"/>';
    /* 안쪽에 옅은 금빛 기운 — 중심에서 바깥으로 옅어지는 금빛 섞인 딥그린. */
    o += '<defs><radialGradient id="wcg" cx="50%" cy="50%" r="52%">' +
      '<stop offset="0" stop-color="#3B4D3B"/><stop offset=".55" stop-color="#2B3E32"/>' +
      '<stop offset="1" stop-color="#1B2B22"/></radialGradient></defs>';
    o += '<circle cx="180" cy="180" r="' + R_TICK + '" fill="url(#wcg)"/>';
    o += '<circle cx="180" cy="180" r="' + R_HOU + '" fill="none" stroke="' + GOLDD + '" stroke-width=".45" opacity=".38"/>';
    o += '<circle cx="180" cy="180" r="' + R_BAND + '" fill="none" stroke="' + GOLD + '" stroke-width=".8"/>';
    o += '<circle cx="180" cy="180" r="' + R_TICK + '" fill="none" stroke="' + GOLD + '" stroke-width=".4" opacity=".7"/>';
    o += '<circle cx="180" cy="180" r="' + R_CEN + '" fill="#3A4F40" stroke="' + GOLDD + '" stroke-width=".95" opacity="1"/>';

    /* 별자리 띠 — 궁 경계선 · 기호 · 이름 */
    for (var i = 0; i < 12; i++) {
      o += line(i * 30, R_BAND, R_OUT, GOLD, 0.5, 0.8);
      o += txt(i * 30 + 15, 163, 14, GOLDD, S.SIGN_GLYPH[S.SIGNS[i]] || '');
      o += bandTxt(i * 30 + 15, 150, 9, SAGE, shortSign(S.SIGNS[i]));
    }

    /* 5도 눈금 */
    for (var d = 0; d < 360; d += 5) {
      if (d % 30 === 0) continue;
      o += line(d, R_TICK, R_TICK - (d % 15 === 0 ? 4 : 2.4), GOLD, 0.4, 0.5);
    }

    /* 열두 집 — 1·4·7·10 궁만 굵게, 집 번호 */
    (ch.houses || []).forEach(function (h) {
      var major = (h.n === 1 || h.n === 4 || h.n === 7 || h.n === 10);
      o += line(h.cusp, R_TICK, R_HOU, major ? LEAF : GOLD, major ? 1.1 : 0.4, major ? 0.9 : 0.45);
      o += txt(h.cusp, R_HN, 7.4, major ? GOLDD : MUTED, String(h.n), major ? 700 : 400);
    });

    /* 행성 — 겹치면 안쪽 고리로 내립니다 */
    var used = [];
    var list = (ch.planets || []).slice().sort(function (a, b) { return a.lon - b.lon; });
    list.forEach(function (p) {
      var r = R_P1, dr = R_D1;
      used.forEach(function (u) {
        var gap = Math.abs(((u.lon - p.lon) % 360 + 540) % 360 - 180);
        if (gap < 11 && u.r === R_P1) { r = R_P2; dr = R_D2; }
      });
      used.push({ lon: p.lon, r: r });
      var lum = (p.key === 'sun' || p.key === 'moon');
      var g = S.PGLYPH[p.key] || '·';
      o += line(p.lon, r + 7.5, r - 8, LEAF, 0.4, 0.65);
      if (lum) {
        o += '<circle cx="' + fx(px(p.lon, r)) + '" cy="' + fx(py(p.lon, r)) + '" r="9.4" fill="none" stroke="' + GOLDD + '" stroke-width=".8" opacity=".85"/>';
      }
      o += txt(p.lon, r, lum ? 14.5 : 13, lum ? BRIGHT : INK, g);
      o += txt(p.lon, dr, 8, lum ? GOLDD : LEAF, p.deg + '°' + (p.retrograde ? ' 역' : ''));
    });

    /* 상승궁 — 왼쪽에 금빛 선과 표시 (이름은 가운데 줄과 범례에 적습니다) */
    if (ascObj) {
      o += line(ascLon, R_TICK, R_HOU, GOLDD, 1.5, 1);
      o += '<circle cx="' + fx(px(ascLon, R_OUT)) + '" cy="' + fx(py(ascLon, R_OUT)) + '" r="3.2" fill="' + GOLDD + '"/>';
    }

    /* 가운데 — 세 줄 */
    o += '<text x="180" y="' + (C - 7) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + INK + '">' +
      (sun ? '☉ ' + shortSign(sun.sign) + ' ' + sun.deg + '°' : '') + '</text>';
    o += '<text x="180" y="' + (C + 12) + '" text-anchor="middle" font-size="12.5" font-weight="700" fill="' + INK + '">' +
      (moon ? '☽ ' + shortSign(moon.sign) + ' ' + moon.deg + '°' : '') + '</text>';
    o += '<text x="180" y="' + (C + 31) + '" text-anchor="middle" font-size="11.5" fill="' + GOLDD + '">' +
      (ascObj ? 'ASC ' + shortSign(ascObj.sign) + ' ' + ascObj.deg + '°' : 'ASC —') + '</text>';

    o += '</svg>';
    return o;
  }

  /* 휠 아래 세 줄 범례 — 그림만으로는 읽기 어려운 이름을 글자로 붙입니다. */
  function wheelLegend(ch) {
    if (!ch || !ch.planets) return '';
    var sun = ch.planets[0], moon = ch.planets[1];
    var asc = (ch.angles && ch.timeKnown) ? ch.angles.asc : null;
    function chip(k, ko, s) {
      return '<li><span class="rpt-lg-k">' + k + '</span><b>' + esc(ko) + '</b>' +
        (s ? '<span class="rpt-lg-s">' + esc(s) + '</span>' : '') + '</li>';
    }
    var rows = '';
    if (sun) rows += chip('☉', sun.signKo, sun.deg + '° ' + sun.min + '′');
    if (moon) rows += chip('☽', moon.signKo, moon.deg + '° ' + moon.min + '′');
    if (asc) rows += chip('ASC', asc.signKo, asc.deg + '° ' + asc.min + '′');
    else rows += chip('ASC', '시각 모름', '정오 기준');
    return '<ul class="rpt-legend">' + rows + '</ul>';
  }

  /* 점성술 결론 한 줄 — 태양 자리(겉)와 달 자리(속)에서 만듭니다. */
  function verdictLine(ch) {
    if (!ch || !ch.planets || ch.planets.length < 2) return '';
    var sun = ch.planets[0], moon = ch.planets[1];
    var A = { '불': '겉은 밀어붙이고', '흙': '겉은 쌓아 두고', '공기': '겉은 헤아리고', '물': '겉은 스며들고' };
    var B = { '불': '속은 먼저 달아오른다', '흙': '속은 천천히 가라앉는다', '공기': '속은 한 발 떨어져 본다', '물': '속은 오래 머문다' };
    var a = A[S.ELEM[sun.sign]] || '';
    var b = B[S.ELEM[moon.sign]] || '';
    if (!a || !b) return '';
    return a + ',<br>' + b + '.';
  }

  /* ── 루나의 신탁시 — 계산값에서 조립하는 4행시 ──────────────
     2026-12-08. 타로·오라클과 같은 노스트라다무스식 어법이 점성술 결과에만
     빠져 있어 새로 붙입니다. 조각은 data/chart-verse.js.
     무작위 없이 태양·달·상승궁과 원소 두께에서만 조립하므로 같은 사람은 늘 같은 시입니다. */
  function verseOf(o) {
    var V = window.CHART_VERSE;
    if (!V || !o) return null;
    var sun = V.sun[o.sun], moon = V.moon[o.moon];
    var strong = V.strong[o.strong], weak = V.weak[o.weak];
    if (!sun || !moon || !strong || !weak) return null;
    var asc = o.asc ? V.asc[o.asc] : null;
    if (o.asc && !asc) return null;
    var l2 = '달에 ' + moon + ', ' + (asc ? '문에 ' + asc : V.noAsc) + ':';
    var tpl = asc ? V.read.withAsc : V.read.noAsc;
    /* 조사 — 원소 이름의 받침에 맞춰 붙입니다 (불·물·흙 → 과/이, 공기 → 와/가) */
    function hasJong(s) {
      var ch = String(s).charCodeAt(String(s).length - 1);
      return ch >= 0xAC00 && ch <= 0xD7A3 ? (ch - 0xAC00) % 28 !== 0 : false;
    }
    var sJ = o.strong + (hasJong(o.strong) ? '과' : '와');
    var wJ = o.weak + (hasJong(o.weak) ? '이' : '가');
    var read = tpl.split('{sun}').join(o.sunKo || '').split('{strongJ}').join(sJ)
      .split('{weakJ}').join(wJ).split('{strong}').join(o.strong).split('{weak}').join(o.weak);
    return { lines: [sun, l2, strong, weak], read: read, asc: !!asc };
  }

  /* 화면 한 칸 — 결론과 구분선 아래, 출생 차트 휠 위. 네 줄은 한 덩어리. */
  function chartVerse(ch) {
    var t = tally(ch);
    if (!t || !ch || !ch.planets || !ch.planets.length) return '';
    var sun = ch.planets[0], moon = ch.planets[1];
    if (!sun || !moon) return '';
    var ascS = (ch.angles && ch.timeKnown && ch.angles.asc) ? ch.angles.asc.sign : null;
    var v = verseOf({ sun: sun.sign, moon: moon.sign, asc: ascS, sunKo: sun.signKo,
      strong: t.strongest, weak: t.weakest });
    if (!v) return '';
    return '<figure class="rpt-verse" data-rpt-verse>' +
        '<p class="rpt-verse-k">루나의 신탁시</p>' +
        '<div class="rpt-verse-p">' +
          v.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
        '</div>' +
        '<figcaption class="rpt-verse-read">' + esc(v.read) + '</figcaption>' +
      '</figure>';
  }

  /* 원소 비율 — 연금술 방과 같은 셈법(태양·달·상승 2점, 나머지 1점). */
  var WEIGHT = { sun: 2, moon: 2, asc: 2, mercury: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1, uranus: 1, neptune: 1, pluto: 1 };
  function tally(ch) {
    if (!ch || !ch.planets) return null;
    var w = { '불': 0, '물': 0, '공기': 0, '흙': 0 }, total = 0;
    ch.planets.forEach(function (p) {
      var wt = WEIGHT[p.key];
      var el = S.ELEM[p.sign];
      if (!wt || !el) return;
      w[el] += wt; total += wt;
    });
    var ascUsed = false;
    if (ch.angles && ch.timeKnown && ch.angles.asc) {
      var ae = S.ELEM[ch.angles.asc.sign];
      if (ae) { w[ae] += 2; total += 2; ascUsed = true; }
    }
    if (!total) return null;
    var pct = ELS.map(function (el) { return Math.round(w[el] * 1000 / total) / 10; });
    /* 연금술 방(elements.js)과 같은 셈법 — 합이 100.0 이 되도록 제일 큰 칸에서 차이를 뺍니다. */
    var sum = pct.reduce(function (a, x) { return a + x; }, 0);
    var big = 0;
    for (var i = 1; i < pct.length; i++) if (pct[i] > pct[big]) big = i;
    pct[big] = Math.round((pct[big] + (100 - sum)) * 100) / 100;
    var max = 0, min = 999;
    ELS.forEach(function (el) { if (w[el] > max) max = w[el]; if (w[el] < min) min = w[el]; });
    return { w: w, pct: pct, total: total, ascUsed: ascUsed, max: max, min: min,
      strongest: ELS.filter(function (el) { return w[el] === max; })[0],
      weakest: ELS.filter(function (el) { return w[el] === min; })[0] };
  }

  function elemBars(ch) {
    var t = tally(ch);
    if (!t) return '';
    var maxPct = Math.max.apply(null, t.pct);
    var rows = ELS.map(function (el, i) {
      var top = (t.w[el] === t.max);
      var width = Math.max(4, Math.round(t.pct[i] / maxPct * 100));
      return '<div class="rpt-hb' + (top ? ' top' : '') + '">' +
        '<span class="rpt-hb-n"><b>' + el + '</b><i>' + elEn(el) + '</i></span>' +
        '<span class="rpt-hb-track"><span class="rpt-hb-fill" style="width:' + width + '%"></span></span>' +
        '<span class="rpt-hb-v">' + pctText(t.pct[i]) + '<i>%</i><em>' + t.w[el] + '점</em></span>' +
        '</div>';
    }).join('');
    var label = ELS.map(function (el, i) { return el + ' ' + pctText(t.pct[i]) + '%'; }).join(', ');
    return '<div class="rpt-hbs" role="img" aria-label="사원소 비율 — ' + esc(label) + '">' + rows + '</div>' +
      '<p class="rpt-figcap">태양·달·상승궁은 2점, 나머지 행성은 1점. 합계 ' + t.total + '점' +
      (t.ascUsed ? '.' : ' (시각을 몰라 상승궁은 뺐습니다).') + '</p>';
  }

  function elEn(el) { return { '불': 'Fire', '물': 'Water', '공기': 'Air', '흙': 'Earth' }[el] || ''; }
  function pctText(v) { return (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ''); }

  /* 행성 열 개 — 이름 · 자리 · 한 줄 뜻 */
  var P_MEAN = {
    sun: '중심 세우기', moon: '속마음 기울기', mercury: '말과 생각',
    venus: '좋아하는 방식', mars: '밀어붙이기', jupiter: '넓히기',
    saturn: '버티기', uranus: '뜻밖의 전환', neptune: '경계의 흐림', pluto: '깊은 변화'
  };
  var EL_TAIL = { '불': '밀어붙인다', '물': '스며든다', '공기': '헤아린다', '흙': '쌓아 둔다' };

  function planets(ch) {
    if (!ch || !ch.planets) return '';
    var rows = ch.planets.slice(0, 10).map(function (p) {
      var el = S.ELEM[p.sign] || '';
      var mean = (P_MEAN[p.key] || '') + (el ? ' — ' + (EL_TAIL[el] || '') : '');
      return '<tr>' +
        '<th scope="row"><span class="rpt-pt-g">' + (S.PGLYPH[p.key] || '·') + '</span>' + esc(p.ko) + '</th>' +
        '<td><b>' + esc(p.signKo) + '</b><span>' + p.deg + '°' + (p.retrograde ? ' 역' : '') + '</span></td>' +
        '<td>' + esc(mean) + '</td>' +
        '</tr>';
    }).join('');
    return '<table class="rpt-pt"><thead><tr><th scope="col">행성</th><th scope="col">자리</th><th scope="col">한 줄 뜻</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>';
  }

  /* ── 타로 : 카드 · 흐름 · 눈금 ────────────────────────────── */

  /* list = [{ art, ko, rev, line, pos }] — 실제로 뽑힌 카드만 */
  function tarotCards(list, one) {
    if (!list || !list.length) return '';
    var cols = list.map(function (c) {
      return '<div class="rpt-tc">' +
        '<p class="rpt-tc-pos">' + esc(c.pos || '') + '</p>' +
        '<span class="rpt-tc-img' + (c.rev ? ' rev' : '') + '"><img src="' + esc(c.art) + '" alt="' + esc(c.ko) + '"></span>' +
        '<p class="rpt-tc-name">' + esc(c.ko) + '<em>' + (c.rev ? '역방향' : '정방향') + '</em></p>' +
        '<p class="rpt-tc-line">' + esc(c.line || '') + '</p>' +
        '</div>';
    }).join('');
    return '<div class="rpt-tcs' + (one ? ' one' : '') + '">' + cols + '</div>';
  }

  /* 세 카드가 이어지는 길 — 가는 선 하나와 화살표 하나 */
  function flow3() {
    return '<svg class="rpt-flow" viewBox="0 0 300 34" role="img" aria-label="지나온 것에서 지금 자리로, 다시 앞으로 이어지는 흐름">' +
      '<path d="M34 19 C 92 10, 208 10, 266 19" fill="none" stroke="' + GOLD + '" stroke-width="1" opacity=".7"/>' +
      '<circle cx="34" cy="19" r="3" fill="' + GOLD + '"/>' +
      '<circle cx="150" cy="13.6" r="3" fill="' + GOLD + '"/>' +
      '<circle cx="266" cy="19" r="3" fill="' + GOLD + '"/>' +
      '<path d="M259 13.4 L269 19 L259 24.6" fill="none" stroke="' + GOLDD + '" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';
  }

  /* 눈금 — 카드 원소를 '나아감 / 머묾 / 물러섬'으로 환산해 한 줄 위에 표시합니다.
     불 = 나아감, 공기 = 헤아림, 물 = 머묾, 흙 = 붙잡음. 뒤집힌 카드는 한 칸 물러섭니다. */
  var EL_POS = { '불': 0.80, '공기': 0.60, '물': 0.40, '흙': 0.24 };
  var SUIT_EL = { wands: '불', cups: '물', swords: '공기', pentacles: '흙' };

  function cardEl(c) { return c.element || SUIT_EL[c.suit] || '공기'; }
  function flowValue(cards) {
    if (!cards || !cards.length) return null;
    var sum = 0;
    cards.forEach(function (c) { sum += (EL_POS[cardEl(c)] || 0.5) - (c.rev ? 0.16 : 0); });
    var v = sum / cards.length;
    return Math.max(0.08, Math.min(0.92, v));
  }
  function flowWord(v) {
    if (v < 0.36) return '물러서는 쪽';
    if (v < 0.62) return '머무는 쪽';
    return '나아가는 쪽';
  }
  function gauge(v) {
    if (v == null) return '';
    var x0 = 26, x1 = 274, x = x0 + v * (x1 - x0);
    var o = '<svg class="rpt-gauge" viewBox="0 0 300 54" role="img" aria-label="지금 흐름의 눈금 — ' + esc(flowWord(v)) + '">';
    o += '<line x1="' + x0 + '" y1="26" x2="' + x1 + '" y2="26" stroke="' + GOLD + '" stroke-width="1" opacity=".45"/>';
    [0, 0.25, 0.5, 0.75, 1].forEach(function (t) {
      var gx = x0 + t * (x1 - x0), h = (t === 0 || t === 0.5 || t === 1) ? 5 : 3;
      o += '<line x1="' + fx(gx) + '" y1="' + (26 - h) + '" x2="' + fx(gx) + '" y2="' + (26 + h) +
        '" stroke="' + GOLD + '" stroke-width=".8" opacity=".7"/>';
    });
    o += '<path d="M' + fx(x) + ' 15 L' + fx(x + 6.4) + ' 26 L' + fx(x) + ' 37 L' + fx(x - 6.4) + ' 26 Z" fill="' + GOLDD + '"/>';
    o += '<text x="' + x0 + '" y="48" text-anchor="start" font-size="9" fill="' + MUTED + '">물러서는 쪽</text>';
    o += '<text x="150" y="48" text-anchor="middle" font-size="9" fill="' + MUTED + '">머무는 쪽</text>';
    o += '<text x="' + x1 + '" y="48" text-anchor="end" font-size="9" fill="' + MUTED + '">나아가는 쪽</text>';
    o += '</svg>';
    return o;
  }

  /* ── 리포트 조각 묶음 ─────────────────────────────────────── */
  window.REPORT = {
    head: head, verdict: verdict, rule: rule, fig: fig, foot: foot,
    secs: secs, todo: todo,
    wheel: wheel, wheelLegend: wheelLegend, tally: tally, elemBars: elemBars, planets: planets,
    verdictLine: verdictLine, chartVerse: chartVerse, verseOf: verseOf,
    tarotCards: tarotCards, flow3: flow3, gauge: gauge, flowValue: flowValue, flowWord: flowWord,
    pctText: pctText
  };

  /* '위에서 다시 보기' — 페이지 맨 위로 */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var b = t && t.closest ? t.closest('[data-rpt-top]') : null;
    if (!b) return;
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { window.scrollTo(0, 0); }
  });
}());
