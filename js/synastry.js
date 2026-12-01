/* 별빛 서재 · 궁합(시너스트리) — 두 차트를 겹쳐 읽습니다.
   - 계산: _engine/astro.js (브라우저 안에서만). 출생 정보는 js/profile.js 가 같은 규격으로 읽고 씁니다.
   - 해설: data/synastry/synastry.js 의 규칙 조합(각도 5 × 갈래 8).
   - 서버 전송 0건. 상대의 생년월일도 이 브라우저에만 저장됩니다.
*/
(function () {
  'use strict';

  var SYN = window.SYN || null;
  var TRP = window.TRP || null;
  if (!SYN || !TRP) return;

  var SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
  var SIGN_KO = {
    aries: '양자리', taurus: '황소자리', gemini: '쌍둥이자리', cancer: '게자리', leo: '사자자리', virgo: '처녀자리',
    libra: '천칭자리', scorpio: '전갈자리', sagittarius: '사수자리', capricorn: '염소자리', aquarius: '물병자리', pisces: '물고기자리'
  };
  var ELEM = {
    aries: '불', leo: '불', sagittarius: '불', taurus: '흙', virgo: '흙', capricorn: '흙',
    gemini: '공기', libra: '공기', aquarius: '공기', cancer: '물', scorpio: '물', pisces: '물'
  };
  var PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  var CORE = { sun: 1, moon: 1, venus: 1, mars: 1, asc: 1 };
  var GLYPH = { sun: '☉', moon: '☽', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄', uranus: '♅', neptune: '♆', pluto: '♇', asc: 'ASC', mc: 'MC' };
  /* 겹침판에서는 행성 기호 대신 한 글자를 씁니다 (기호가 글꼴에 따라 깨져 보이는 경우가 있어서) */
  var MARK = { sun: '태', moon: '달', mercury: '수', venus: '금', mars: '화', jupiter: '목', saturn: '토', uranus: '천', neptune: '해', pluto: '명', asc: 'A', mc: 'M' };
  var ASPECTS = [
    { key: 'conjunction', deg: 0, ko: '합', cls: 'bond' },
    { key: 'sextile', deg: 60, ko: '육분', cls: 'easy' },
    { key: 'square', deg: 90, ko: '사분', cls: 'rub' },
    { key: 'trine', deg: 120, ko: '삼분', cls: 'easy' },
    { key: 'opposition', deg: 180, ko: '대립', cls: 'rub' }
  ];
  var ORB = { conjunction: [8, 6], sextile: [5, 4], square: [6, 5], trine: [7, 6], opposition: [8, 6] };
  var BASIS = '플라시두스 · 트로피컬 · VSOP87/ELP2000';

  function esc(s) { return TRP.esc(s); }
  function pad(n) { return TRP.pad(n); }
  function norm(l) { l = l % 360; return l < 0 ? l + 360 : l; }
  function hasBatchim(s) { if (!s) return false; var c = s.charCodeAt(s.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 > 0 : false; }
  function josa(s, w, wo) { return s + (hasBatchim(s) ? w : wo); }

  /* ---------- 한 사람 차트 ---------- */
  function chart(birth) {
    if (!birth || !window.Astro) return null;
    var c;
    try { c = window.Astro.computeChart(TRP.inputOf(birth)); } catch (e) { return null; }
    if (!c || c.ok === false) return null;
    var pts = {};
    c.planets.forEach(function (p) {
      if (PLANETS.indexOf(p.key) < 0) return;
      pts[p.key] = {
        key: p.key, ko: (SYN.points[p.key] || {}).ko || p.ko, g: GLYPH[p.key],
        lon: norm(p.lon), sign: p.sign, signKo: p.signKo || SIGN_KO[p.sign],
        text: p.text, house: p.house === undefined ? null : p.house, retro: !!p.retrograde
      };
    });
    var angles = null;
    if (c.angles && c.angles.asc && c.timeKnown !== false) {
      angles = {
        asc: { key: 'asc', ko: '상승궁', g: 'ASC', lon: norm(c.angles.asc.lon), sign: c.angles.asc.sign, signKo: c.angles.asc.signKo, text: c.angles.asc.text },
        mc: { key: 'mc', ko: '천정', g: 'MC', lon: norm(c.angles.mc.lon), sign: c.angles.mc.sign, signKo: c.angles.mc.signKo, text: c.angles.mc.text }
      };
      pts.asc = angles.asc; pts.mc = angles.mc;
    }
    var known = c.timeKnown !== false && !!angles;
    if (!known) PLANETS.forEach(function (k) { if (pts[k]) pts[k].house = null; });
    return {
      ok: true, birth: birth, pts: pts, angles: angles,
      timeKnown: known,
      basis: BASIS,
      warnings: c.warnings || [],
      meta: c.meta || null
    };
  }

  function listOf(ch) {
    var out = [];
    PLANETS.forEach(function (k) { if (ch.pts[k]) out.push(ch.pts[k]); });
    if (ch.angles) { out.push(ch.angles.asc); out.push(ch.angles.mc); }
    return out;
  }

  /* ---------- 두 차트 크로스 각도 ---------- */
  function cross(a, b) {
    var A = listOf(a), B = listOf(b), out = [];
    A.forEach(function (p) {
      B.forEach(function (q) {
        var d = Math.abs(p.lon - q.lon); if (d > 180) d = 360 - d;
        var lum = (p.key === 'sun' || p.key === 'moon' || q.key === 'sun' || q.key === 'moon');
        var best = null, bestDiff = 999;
        ASPECTS.forEach(function (as) {
          var lim = ORB[as.key][lum ? 0 : 1];
          var diff = Math.abs(d - as.deg);
          if (diff <= lim && diff < bestDiff) { bestDiff = diff; best = as; }
        });
        if (!best) return;
        out.push({
          a: p, b: q, key: best.key, ko: best.ko, deg: best.deg, cls: best.cls,
          orb: +bestDiff.toFixed(1), exact: +d.toFixed(1),
          cat: catOf(p, q), core: (CORE[p.key] ? 1 : 0) + (CORE[q.key] ? 1 : 0)
        });
      });
    });
    out.sort(function (x, y) { return x.orb - y.orb; });
    return out;
  }

  function catOf(p, q) {
    var cp = (SYN.points[p.key] || {}).cat, cq = (SYN.points[q.key] || {}).cat;
    var order = SYN.catOrder;
    return order.indexOf(cp) <= order.indexOf(cq) ? cp : cq;
  }

  /* ---------- 문장 만들기 ---------- */
  function sideLabel(isMe) { return isMe ? '내' : '상대의'; }
  /* 배치 표기 — 해설이 어느 값에서 나왔는지 남깁니다 */
  function cite(p) {
    if (!p) return '';
    var deg = p.text ? p.text.replace(p.signKo, '').trim() : '';
    return p.signKo + (deg ? ' ' + deg : '') + (p.house ? ' · ' + p.house + '하우스' : '');
  }
  function basisLine(x, aIsMe) {
    var la = aIsMe ? '내' : '상대의', lb = aIsMe ? '상대의' : '내';
    return la + ' ' + x.a.ko + ' ' + cite(x.a) + ' × ' + lb + ' ' + x.b.ko + ' ' + cite(x.b) + ' — ' + x.ko + ' ' + x.deg + '°, 오브 ' + x.orb.toFixed(1) + '°';
  }
  function pairLine(x, aIsMe) {
    var la = sideLabel(aIsMe), lb = sideLabel(!aIsMe);
    return la + ' ' + josa(x.a.ko, '이', '가') + ' ' + lb + ' ' + josa(x.b.ko, '과', '와') +
      ' ' + x.ko + '(' + x.deg + '°)으로 놓여 있습니다. 오브 ' + x.orb + '°.';
  }
  function readOf(x) {
    var r = (SYN.read[x.key] || {})[x.cat];
    return r || (SYN.tones[x.key] || {}).line || '';
  }
  function adviceOf(x) {
    var cls = (SYN.tones[x.key] || {}).cls || 'easy';
    return ((SYN.advice[x.cat] || {})[cls]) || '';
  }
  function elemLine(signA, signB) {
    var ea = ELEM[signA], eb = ELEM[signB];
    if (!ea || !eb) return '';
    return SYN.element[ea + '-' + eb] || SYN.element[eb + '-' + ea] || '';
  }
  function pick(list, n) {
    var used = {}, out = [];
    list.forEach(function (x) { if (out.length < n && !used[x.cat]) { used[x.cat] = 1; out.push(x); } });
    if (out.length < n) list.forEach(function (x) { if (out.length < n && out.indexOf(x) < 0) out.push(x); });
    return out;
  }
  function tightest(list, pred) {
    for (var i = 0; i < list.length; i++) if (pred(list[i])) return list[i];
    return null;
  }

  /* ---------- 관계 유형 ---------- */
  function typeOf(aspects) {
    var n = { bond: 0, easy: 0, rub: 0 };
    aspects.forEach(function (x) { if (n[x.cls] !== undefined) n[x.cls]++; });
    var total = aspects.length;
    var key;
    if (total === 0) key = 'mix';
    else if (n.bond >= 3 && n.bond >= n.easy && n.bond >= n.rub) key = 'bond';
    else if (n.easy >= n.rub * 1.4 && n.easy >= 3) key = 'easy';
    else if (n.rub > n.easy) key = 'hard';
    else key = 'mix';
    var t = SYN.types[key];
    return { key: key, ttl: t.ttl, why: t.why, todo: t.todo, counts: n, total: total };
  }

  /* ---------- 그리기: 겹침판 ---------- */
  function overlayHTML(a, b, aspects) {
    var cx = 190, cy = 190, rA = 146, rB = 108, rIn = 66;
    function xy(r, lon) { var t = lon * Math.PI / 180; return [cx + r * Math.cos(t), cy - r * Math.sin(t)]; }
    function pct(p) { return [(p[0] / 380 * 100).toFixed(2) + '%', (p[1] / 380 * 100).toFixed(2) + '%']; }
    var s = [], labels = [];
    s.push('<svg viewBox="0 0 380 380" aria-hidden="true">');
    s.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + rA + '" fill="none" stroke="#C9B78A" stroke-width="0.9"/>');
    s.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + rB + '" fill="none" stroke="#C9B78A" stroke-width="0.7"/>');
    s.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + rIn + '" fill="none" stroke="#E3E2DC" stroke-width="0.7"/>');
    for (var i = 0; i < 12; i++) {
      var p1 = xy(rA - 6, i * 30), p2 = xy(rA, i * 30), p3 = xy(rB - 4, i * 30), p4 = xy(rB, i * 30);
      s.push('<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="#C9B78A" stroke-width="0.8"/>');
      s.push('<line x1="' + p3[0].toFixed(1) + '" y1="' + p3[1].toFixed(1) + '" x2="' + p4[0].toFixed(1) + '" y2="' + p4[1].toFixed(1) + '" stroke="#C9B78A" stroke-width="0.6"/>');
    }
    var color = { easy: '#4E6E5C', bond: '#C9B78A', rub: '#8E4A32' };
    aspects.forEach(function (x) {
      if (!(CORE[x.a.key] && CORE[x.b.key])) return;
      if (x.orb > 5) return;
      var pa = xy(rA, x.a.lon), pb = xy(rB, x.b.lon);
      s.push('<line x1="' + pa[0].toFixed(1) + '" y1="' + pa[1].toFixed(1) + '" x2="' + pb[0].toFixed(1) + '" y2="' + pb[1].toFixed(1) +
        '" stroke="' + color[x.cls] + '" stroke-width="' + (x.cls === 'bond' ? 1.1 : 0.8) + '" opacity="' + (x.orb < 2 ? 0.85 : 0.5) + '"/>');
    });
    /* 바깥 고리 = 나, 안쪽 고리 = 상대. 이름표는 HTML 로 얹습니다(글꼴 문제 회피). */
    function placeRing(list, baseR, step, dir, angR) {
      var sorted = list.slice().sort(function (x, y) { return x.lon - y.lon; });
      var lastLon = -999, level = 0;
      sorted.forEach(function (p) {
        var ang = (p.key === 'asc' || p.key === 'mc');
        var l;
        if (ang) {
          l = xy(angR, p.lon);          /* 상승궁·천정은 늘 같은 반지름에 */
        } else {
          if (Math.abs(p.lon - lastLon) < 7) level = Math.min(level + 1, 2); else level = 0;
          lastLon = p.lon;
          l = xy(baseR + dir * step * level, p.lon);
        }
        var q = pct(l);
        labels.push('<span class="ov-lbl ' + (dir > 0 ? 'a' : 'b') + (ang ? ' ang' : '') + '" style="left:' + q[0] + ';top:' + q[1] + '">' + (MARK[p.key] || p.g) + '</span>');
      });
    }
    listOf(a).forEach(function (p) {
      var dot = xy(rA, p.lon);
      s.push('<circle cx="' + dot[0].toFixed(1) + '" cy="' + dot[1].toFixed(1) + '" r="2.8" fill="#1E3A31"/>');
    });
    listOf(b).forEach(function (p) {
      var dot = xy(rB, p.lon);
      s.push('<circle cx="' + dot[0].toFixed(1) + '" cy="' + dot[1].toFixed(1) + '" r="2.3" fill="#8C6B22"/>');
    });
    placeRing(listOf(a), 158, 12, 1, 180);
    placeRing(listOf(b), 94, 12, -1, 56);
    s.push('</svg>');
    return '<div class="ovl">' + s.join('') + labels.join('') + '</div>';
  }

  /* ---------- 화면 ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var state = { me: null, you: null, chartMe: null, chartYou: null, aspects: null };

  function personCard(birth, ch, isMe) {
    if (!birth) return '';
    var sun = ch && ch.pts.sun, moon = ch && ch.pts.moon, asc = ch && ch.angles ? ch.angles.asc : null;
    var nm = isMe ? '나' : (birth.name || '상대');
    return '<div class="pcard">' +
      '<div class="pc-h"><b>' + esc(nm) + '</b><span>' + esc(TRP.stamp(birth)) + '</span></div>' +
      '<div class="chips">' +
      (sun ? '<span class="chip">태양 <b>' + sun.signKo + '</b></span>' : '') +
      (moon ? '<span class="chip">달 <b>' + moon.signKo + '</b></span>' : '') +
      (asc ? '<span class="chip">상승궁 <b>' + asc.signKo + '</b></span>' : '<span class="chip soon">상승궁 보지 않음</span>') +
      '</div>' +
      (sun ? '<p class="pc-pos">태양 ' + cite(sun) + (moon ? '<br>달 ' + cite(moon) : '') + '<br>상승궁 ' + (asc ? cite(asc) : '시각 모름') + '</p>' : '') +
      '</div>';
  }

  function renderSaved(sel) {
    var host = $('partnerSaved');
    if (!host) return;
    var l = TRP.partners();
    if (!l.length) { host.innerHTML = '<p class="sub" style="margin:0">저장된 상대가 없습니다. 한 번 보면 여기에 남아, 다음에 다시 넣지 않아도 됩니다.</p>'; return; }
    host.innerHTML = '<div class="savedlist">' + l.map(function (p) {
      return '<span class="savedchip' + (sel && sel === p.id ? ' on' : '') + '" data-id="' + esc(p.id) + '">' +
        '<button type="button" class="load" data-id="' + esc(p.id) + '">' + esc(p.name || '이름 없음') + ' <i>' + p.y + '.' + pad(p.m) + '.' + pad(p.d) + '</i></button>' +
        '<button type="button" class="del" data-id="' + esc(p.id) + '" aria-label="지우기">×</button></span>';
    }).join('') + '</div><p class="sub" style="margin:6px 0 0">누르면 그 사람으로 바로 겹쳐 봅니다. 지우면 이 브라우저에서만 사라집니다.</p>';
    [].forEach.call(host.querySelectorAll('button.load'), function (btn) {
      btn.addEventListener('click', function () { loadPartner(btn.getAttribute('data-id')); });
    });
    [].forEach.call(host.querySelectorAll('button.del'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        if (!confirm('저장된 상대 정보를 이 브라우저에서 지울까요?')) return;
        TRP.deletePartner(id);
        renderSaved('');
        if (state.you && state.you.id === id) { state.you = null; $('synResult').innerHTML = ''; }
      });
    });
  }

  function loadPartner(id) {
    var p = null;
    TRP.partners().forEach(function (x) { if (x.id === id) p = x; });
    if (!p) return;
    state.you = p;
    if (ctrlYou) ctrlYou.set(p);
    renderSaved(id);
    run('p=' + encodeURIComponent(id));
  }

  var ctrlMe = null, ctrlYou = null;

  function run(query) {
    var me = state.me, you = state.you;
    if (!me || !you) return;
    var cA = chart(me), cB = chart(you);
    if (!cA || !cB) { $('synResult').innerHTML = '<div class="warn">차트를 계산하지 못했습니다. 생년월일과 출생지를 다시 확인해 주세요.</div>'; return; }
    state.chartMe = cA; state.chartYou = cB;
    var asp = cross(cA, cB);
    state.aspects = asp;
    $('synResult').innerHTML = resultHTML(cA, cB, asp);
    payWire();
    if (query && window.history && history.replaceState) {
      try { history.replaceState(null, '', location.pathname + '?' + query + location.hash); } catch (e) {}
    }
    var host = $('synResult');
    try { host.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function resultHTML(cA, cB, asp) {
    var t = typeOf(asp);
    var a = cA.birth, b = cB.birth;
    var top = null;
    for (var ti = 0; ti < asp.length; ti++) { if (asp[ti].core === 2) { top = asp[ti]; break; } }
    if (!top) top = asp[0] || null;
    var easy = asp.filter(function (x) { return x.cls === 'easy'; });
    var rub = asp.filter(function (x) { return x.cls === 'rub'; });
    var bond = asp.filter(function (x) { return x.cls === 'bond'; });
    var core = asp.filter(function (x) { return x.core === 2; });
    var mainRows = (core.length ? core : asp).slice(0, 8);
    var h = '';

    /* 머리 */
    h += '<div class="syn-pair">' + personCard(a, cA, true) + personCard(b, cB, false) + '</div>';
    h += '<div class="overlay">' + overlayHTML(cA, cB, asp) +
      '<div class="legend"><span><i style="background:#4E6E5C"></i>삼분·육분</span><span><i style="background:#C9B78A"></i>합</span><span><i style="background:#8E4A32"></i>사분·대립</span>' +
      '<span class="of">바깥 고리 ' + esc(a.name || '나') + ' · 안쪽 고리 ' + esc(b.name || '상대') + '</span></div></div>';

    /* 관계 유형 */
    h += '<section class="synsec" id="synType">' +
      '<div class="bandline"><span class="lab">무료</span><span class="ln"></span><span class="hint">관계 유형</span></div>' +
      '<h2>' + t.ttl + '</h2>' +
      '<div class="layers" style="margin-top:10px">' +
      '<div class="layer"><div class="n">一</div><div class="c"><b>요약</b><p>' + t.ttl + '입니다. ' +
      (top ? '가장 정확한 접점은 ' + sideLabel(true) + ' ' + top.a.ko + ' – ' + sideLabel(false) + ' ' + top.b.ko + ' ' + top.ko + ' ' + top.orb.toFixed(1) + '°입니다. (' + cite(top.a) + ' × ' + cite(top.b) + ')' : '두 차트 사이에 눈에 띄는 각도가 잡히지 않았습니다.') +
      '</p></div></div>' +
      '<div class="layer"><div class="n">二</div><div class="c"><b>이유</b><p>' + t.why + ' 각도는 모두 ' + t.total + '개이고, 합 ' + t.counts.bond + ' · 삼분·육분 ' + t.counts.easy + ' · 사분·대립 ' + t.counts.rub + '입니다.</p></div></div>' +
      '<div class="layer"><div class="n">三</div><div class="c"><b>오늘 할 일</b><p>' + t.todo + '</p></div></div>' +
      '</div>' +
      '<p class="marginnote">' + SYN.notes.warning + '</p>' +
      '</section>';

    /* 크로스 각도 */
    h += '<section class="synsec" id="synAspects">' +
      '<div class="bandline"><span class="lab">무료</span><span class="ln"></span><span class="hint">각도 ' + asp.length + '개</span></div>' +
      '<h2>겹친 각도</h2>' +
      '<p class="sub">두 사람의 행성과 상승궁 사이에서 잡힌 각도입니다. 오브가 작을수록 정확합니다.</p>' +
      tableHTML(mainRows, true) +
      (asp.length > mainRows.length
        ? '<details class="more"><summary>각도 전체 보기 <span class="pl">' + asp.length + '개</span></summary>' + tableHTML(asp, false) + '</details>'
        : '') +
      '<p class="marginnote">' + SYN.notes.orb + '</p>' +
      (cA.timeKnown && cB.timeKnown ? '' : '<p class="marginnote">' + SYN.notes.noTime + '</p>') +
      '</section>';

    /* 잘 맞는 점 / 부딪히는 점 */
    h += '<section class="synsec" id="synGood">' +
      '<div class="bandline"><span class="lab">무료</span><span class="ln"></span><span class="hint">좋은 쪽 · 조율</span></div>' +
      '<h2>잘 맞는 점과 부딪히는 점</h2>' +
      '<div class="goodbad">' +
      '<div class="gb good"><div class="gbh">잘 맞는 점</div><ul>' + listHTML(pick(easy.length ? easy : bond, 3), true) + '</ul></div>' +
      '<div class="gb bad"><div class="gbh">부딪히는 점</div><ul>' + listHTML(pick(rub, 3), false) + '</ul></div>' +
      '</div>' +
      ((easy.length + rub.length + bond.length) === 0 ? '<p class="sub">이 조합에서는 큰 각도가 잡히지 않았습니다. 두 분의 별자리 성향만으로 읽은 해설은 아래 다섯 자리에 있습니다.</p>' : '') +
      '</section>';

    /* 다섯 자리 */
    h += '<section class="synsec" id="synFive">' +
      '<div class="bandline"><span class="lab">무료</span><span class="ln"></span><span class="hint">다섯 자리</span></div>' +
      '<h2>다섯 자리로 보는 궁합</h2>' +
      '<p class="sub">관계에서 가장 자주 쓰이는 다섯 자리만 골라 견줍니다. 별자리의 원소와 두 사람 사이 각도를 함께 읽었습니다.</p>' +
      fiveHTML(cA, cB, asp) +
      '</section>';

    /* 잠금 */
    var veilText = asp.slice(0, 2).map(function (x) {
      return basisLine(x, true) + ' ' + ((SYN.tones[x.key] || {}).line || '') + ' ' + readOf(x) + ' ' + adviceOf(x);
    }).join('  ');
    h += '<section class="synsec" id="synFull">' +
      '<div class="bandline"><span class="lab paid">잠김</span><span class="ln"></span><span class="hint">궁합 전체 해설</span></div>' +
      '<h2>각도마다 적어 둔 전문</h2>' +
      '<p class="sub">' + asp.length + '개 각도를 하나씩 풀어 쓴 문단과, 다섯 자리의 조언, 인쇄용 PDF입니다. 문단마다 어떤 배치에서 나온 말인지 함께 적었습니다.</p>' +
      '<div class="locked"><div class="veil">' + esc(veilText || '두 사람 사이의 각도를 하나씩 풀어, 무엇이 겹쳤고 그래서 어떻게 되는지, 어떻게 쓰면 좋은지를 문단으로 적었습니다.') + '</div><div class="fade"></div>' +
      '<div class="lockmark"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" fill="none" stroke="#8E4A32" stroke-width="1.3"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="#8E4A32" stroke-width="1.3"/></svg>' +
      '<div class="t">여기부터는 「궁합 해설」 단품입니다 — <b>2,900원 · 1회</b></div></div></div>' +
      '<div class="paidfield" style="margin-top:14px">' +
      '<div class="ph"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" fill="none" stroke="#2F5445" stroke-width="1.3"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="#2F5445" stroke-width="1.3"/></svg>' +
      '<div><b>궁합 해설 (시너스트리) · 2,900원 1회</b><span>각도 ' + asp.length + '개 전문 · 다섯 자리 조언 · 인쇄용 PDF</span></div></div>' +
      '<ul class="paidlist">' +
      '<li>각도 ' + asp.length + '개 — 배치·각도·오브를 적고, 무엇이 겹쳤고 어떻게 쓰면 좋은지 문단으로</li>' +
      '<li>태양·달·상승궁·금성·화성 다섯 자리의 전문과 조언</li>' +
      '<li>인쇄용 PDF (준비 중)</li></ul>' +
      '<button class="btn wide" type="button" id="synPay" style="min-height:46px;font-size:13px">결제 준비 중</button>' +
      '<div class="soonpanel" id="synSoon"><b>곧 열립니다</b><p>지금은 값과 잠금 구조만 두었습니다. 결제창은 결제 대행사 연결 뒤에 붙입니다. 그때까지는 무료 범위(관계 유형 · 각도 ' + asp.length + '개 · 잘 맞는 점 · 다섯 자리 요약)를 그대로 보실 수 있습니다.</p></div>' +
      '</div>' +
      '</section>';

    /* 준비 중 */
    h += '<section class="synsec" id="synSoonComp">' +
      '<div class="bandline"><span class="lab">준비 중</span><span class="ln"></span><span class="hint">이번 판 제외</span></div>' +
      '<h2>컴포짓 · 데이비드슨</h2>' +
      '<p class="sub">' + SYN.notes.compass + '</p>' +
      '</section>';

    /* 계산 근거 */
    h += '<details class="basis"><summary>계산 근거 — 두 사람의 행성 자리와 각도 <span class="plus">＋</span></summary><div class="bbody">' +
      '<p style="margin-bottom:8px">' + BASIS + ' — 이 브라우저 안에서 계산했습니다. <b>바깥 고리 = ' + esc(a.name || '나') + ', 안쪽 고리 = ' + esc(b.name || '상대') + '</b></p>' +
      '<table><thead><tr><th>자리</th><th>' + esc(a.name || '나') + '</th><th></th><th>' + esc(b.name || '상대') + '</th></tr></thead><tbody>' +
      posRows(cA, cB) + '</tbody></table>' +
      '<p style="margin-top:8px">각도 계산은 태양·달이 걸리면 오브 8°(삼분 7° · 사분 6° · 육분 5°)까지, 그 밖의 행성은 6°(삼분 6° · 사분 5° · 육분 4°)까지 봅니다. 한 쌍에는 가장 가까운 각도 하나만 셉니다.</p>' +
      '</div></details>';

    return h;
  }

  function posRows(cA, cB) {
    var rows = '';
    function cell(p) { return p ? p.text + (p.retro ? ' ℞' : '') : '—'; }
    PLANETS.concat(['asc', 'mc']).forEach(function (k) {
      var pa = cA.pts[k], pb = cB.pts[k];
      if (!pa && !pb) return;
      var ko = (SYN.points[k] || {}).ko || k;
      rows += '<tr><td>' + (GLYPH[k] || '') + ' ' + ko + '</td><td>' + cell(pa) + '</td><td class="num">·</td><td>' + cell(pb) + '</td></tr>';
    });
    return rows;
  }

  function tableHTML(list, main) {
    if (!list.length) return '<p class="sub">잡힌 각도가 없습니다.</p>';
    return '<table class="syntable"><thead><tr><th>두 사람 사이</th><th>각도</th><th>오브</th><th>맡는 자리</th></tr></thead><tbody>' +
      list.map(function (x) {
        var cls = x.cls;
        return '<tr class="' + cls + '"><td><b>' + sideLabel(true) + ' ' + x.a.ko + '</b> – ' + sideLabel(false) + ' ' + x.b.ko + '<span class="cite">' + cite(x.a) + ' × ' + cite(x.b) + '</span></td>' +
          '<td><span class="asp ' + cls + '">' + x.ko + ' ' + x.deg + '°</span></td>' +
          '<td class="num">' + x.orb.toFixed(1) + '°</td>' +
          '<td>' + (SYN.catName[x.cat] || '') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }

  function listHTML(list, good) {
    if (!list.length) return '<li class="none">' + (good ? '눈에 띄는 좋은 각도가 없습니다.' : '눈에 띄는 부딪히는 각도가 없습니다.') + '</li>';
    return list.map(function (x) {
      return '<li><b>' + sideLabel(true) + ' ' + x.a.ko + ' – ' + sideLabel(false) + ' ' + x.b.ko + ' · ' + x.ko + ' ' + x.orb + '°</b>' +
        '<span class="cite">' + basisLine(x, true) + '</span>' +
        '<span>' + readOf(x) + ' ' + adviceOf(x) + '</span></li>';
    }).join('');
  }

  /* 다섯 자리 */
  var FIVE = [
    { k: 'sun', ttl: '태양 — 각자의 중심', rel: ['sun', 'asc'] },
    { k: 'moon', ttl: '달 — 감정이 움직이는 방식', rel: ['moon', 'venus'] },
    { k: 'asc', ttl: '상승궁 — 처음 만났을 때의 인상', rel: ['asc', 'sun'] },
    { k: 'venus', ttl: '금성 — 좋아하고 가까워지는 방식', rel: ['venus', 'mars', 'moon'] },
    { k: 'mars', ttl: '화성 — 부딪히고 밀고 나가는 방식', rel: ['mars', 'venus', 'moon'] }
  ];
  function fiveHTML(cA, cB, asp) {
    var out = [], shownEl = {}, usedAsp = {};
    FIVE.forEach(function (f, i) {
      var pa = cA.pts[f.k], pb = cB.pts[f.k];
      var copy = SYN.five[f.k] || {};
      var ttl = copy.ttl || f.k;
      var lead = '', detail = '';
      if (!pa || !pb) {
        var who = !pa ? '내' : '상대의';
        lead = who + ' 출생 시각을 몰라 ' + (f.k === 'asc' ? '상승궁' : '이 자리') + '은 열지 않았습니다. ' + SYN.notes.noTime;
        detail = '시각을 넣으면 이 자리도 각도에 들어갑니다.';
      } else {
        var elKey = [ELEM[pa.sign], ELEM[pb.sign]].sort().join('-');
        var elSentence = '';
        if (!shownEl[elKey]) { elSentence = elemLine(pa.sign, pb.sign); shownEl[elKey] = 1; }
        lead = sideLabel(true) + ' ' + josa(pa.ko, '은', '는') + ' ' + cite(pa) + ', ' + sideLabel(false) + ' ' + josa(pb.ko, '은', '는') + ' ' + cite(pb) + '입니다. ' + elSentence;
        var mine = asp.filter(function (x) {
          if (usedAsp[x.a.key + x.b.key]) return false;
          return (x.a.key === f.k && f.rel.indexOf(x.b.key) >= 0) || (x.b.key === f.k && f.rel.indexOf(x.a.key) >= 0);
        });
        var ls = mine.slice(0, 2);
        ls.forEach(function (x) { usedAsp[x.a.key + x.b.key] = 1; });
        if (ls.length) {
          detail = ls.map(function (x) {
            return '<span class="dline"><span class="cite">' + basisLine(x, true) + '</span>' + readOf(x) + '</span>';
          }).join('') + (adviceOf(ls[0]) ? '<span class="dline">' + adviceOf(ls[0]) + '</span>' : '');
        } else {
          detail = '두 사람의 ' + pa.ko + ' 사이에 주요 각도는 잡히지 않았습니다. 그래서 이 자리는 각자의 별자리 성향으로만 읽힙니다. ' +
            ((f.k === 'venus' || f.k === 'mars') ? '애정과 추진은 각도보다 표현 방식이 더 크게 작용하는 자리라, 말로 맞추는 편이 좋습니다.' : '서로의 방식을 한 번씩 말로 확인해 두세요.');
        }
      }
      out.push('<div class="five"><div class="fh"><span class="fn">' + (i + 1) + '</span><b>' + ttl + '</b></div>' +
        (copy.why ? '<p class="why">' + copy.why + '</p>' : '') +
        '<p class="fv-lead">' + esc(lead) + '</p>' +
        '<p class="fd">' + (detail.indexOf('<span') === 0 ? detail : esc(detail)) + '</p></div>');
    });
    return out.join('');
  }

  /* ---------- 시작 ---------- */
  function mountMe() {
    var host = $('meHost');
    if (!host) return;
    var b = TRP.read();
    state.me = b;
    if (b) {
      var c = chart(b);
      host.innerHTML = personCard(b, c, true) + '<p class="altlink" style="margin-top:6px"><a href="birth.html">내 출생 정보 고치기</a> · <a href="wheel.html">내 차트 원판</a></p>';
      return;
    }
    host.innerHTML = '<div class="note-box" style="border-color:var(--gold);margin-bottom:10px"><b>먼저 내 출생 정보가 필요합니다.</b> 여기서 넣으시면 이 화면에서 바로 이어집니다.</div>' +
      TRP.formHTML({ pfx: 'me', submitText: '내 출생 정보 저장하고 이어서' });
    ctrlMe = TRP.wire(host.querySelector('[data-pform]'), {
      onSubmit: function (data) {
        TRP.save(data);
        if (!TRP.has()) { ctrlMe.err('브라우저 저장소에 쓰지 못했습니다. 시크릿 창이면 일반 창에서 다시 시도해 주세요.'); return; }
        state.me = TRP.read();
        mountMe();
        if (state.you) run('p=' + encodeURIComponent(state.you.id || ''));
      }
    });
  }

  function mountYou() {
    var host = $('youHost');
    if (!host) return;
    host.innerHTML = TRP.formHTML({
      pfx: 'you', showName: true, submitText: '이 사람과 겹쳐 보기',
      hint: '상대의 생년월일도 이 브라우저에만 저장되고 서버로 보내지 않습니다. 상대의 허락을 받은 정보만 넣어 주세요.'
    });
    ctrlYou = TRP.wire(host.querySelector('[data-pform]'), {
      onSubmit: function (data) {
        var rec = TRP.savePartner(data);
        state.you = rec || data;
        renderSaved(state.you.id || '');
        run('p=' + encodeURIComponent(state.you.id || ''));
      }
    });
  }

  function payWire() {
    var btn = $('synPay'), panel = $('synSoon');
    if (btn && panel) btn.addEventListener('click', function () { panel.classList.add('on'); panel.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  }

  function start() {
    mountMe();
    mountYou();
    renderSaved('');
    var id = new URLSearchParams(location.search).get('p') || '';
    if (id) {
      var p = null;
      TRP.partners().forEach(function (x) { if (x.id === id) p = x; });
      if (p && state.me) { state.you = p; if (ctrlYou) ctrlYou.set(p); renderSaved(p.id); run('p=' + encodeURIComponent(p.id)); }
      else renderSaved('');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.TRSYN = { chart: chart, cross: cross, typeOf: typeOf, run: run };
})();
