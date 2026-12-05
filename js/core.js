/* 달빛 서재 · 공통 (2026-12-02 새 구조)
   - 출생 정보 저장/읽기, 계산 엔진 호출, 원판 그리기, 작은 서식 도구
   - 저장은 브라우저(localStorage)에만. 서버 전송 없음. */
(function () {
  'use strict';

  var KEY_BIRTH = 'starlit.birth';
  var KEY_PARTNER = 'starlit.partner';

  var CITIES = [
    { key: 'seoul', ko: '서울', lat: 37.5665, lon: 126.978, zone: 'Asia/Seoul' },
    { key: 'busan', ko: '부산', lat: 35.1796, lon: 129.0756, zone: 'Asia/Seoul' },
    { key: 'paju', ko: '파주', lat: 37.7598, lon: 126.7794, zone: 'Asia/Seoul' },
    { key: 'incheon', ko: '인천', lat: 37.4563, lon: 126.7052, zone: 'Asia/Seoul' },
    { key: 'daegu', ko: '대구', lat: 35.8714, lon: 128.6014, zone: 'Asia/Seoul' },
    { key: 'jeju', ko: '제주', lat: 33.4996, lon: 126.5312, zone: 'Asia/Seoul' },
    { key: 'tokyo', ko: '도쿄', lat: 35.6762, lon: 139.6503, zone: 'Asia/Tokyo' },
    { key: 'la', ko: '로스앤젤레스', lat: 34.0522, lon: -118.2437, zone: 'America/Los_Angeles' }
  ];

  function readRaw(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function writeRaw(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  function birth() {
    var b = readRaw(KEY_BIRTH, null);
    return b && b.y ? b : null;
  }
  function saveBirth(b) { b.at = Date.now(); return writeRaw(KEY_BIRTH, b); }
  function partner() {
    var p = readRaw(KEY_PARTNER, null);
    return p && p.y ? p : null;
  }
  function savePartner(p) { p.at = Date.now(); return writeRaw(KEY_PARTNER, p); }

  function cityOf(key) {
    for (var i = 0; i < CITIES.length; i++) if (CITIES[i].key === key) return CITIES[i];
    return CITIES[0];
  }

  /* 입력 → 엔진 입력 */
  function inputOf(b) {
    if (!b) return null;
    var c = cityOf(b.cityKey);
    var inp = { y: +b.y, m: +b.m, d: +b.d, city: c.key, lat: b.lat !== undefined ? b.lat : c.lat,
      lon: b.lon !== undefined ? b.lon : c.lon, zone: c.zone };
    if (b.unknown || b.h === null || b.h === undefined || b.h === '') inp.timeKnown = false;
    else { inp.h = +b.h || 0; inp.mi = +b.mi || 0; }
    return inp;
  }
  function chartOf(b) {
    if (!b || !window.Astro) return null;
    try {
      var ch = window.Astro.computeChart(inputOf(b));
      return ch && ch.ok !== false ? ch : null;
    } catch (e) { return null; }
  }

  var SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
  var SIGN_KO = { aries: '양자리', taurus: '황소자리', gemini: '쌍둥이자리', cancer: '게자리', leo: '사자자리', virgo: '처녀자리',
    libra: '천칭자리', scorpio: '전갈자리', sagittarius: '사수자리', capricorn: '염소자리', aquarius: '물병자리', pisces: '물고기자리' };
  var SIGN_GLYPH = { aries: '♈', taurus: '♉', gemini: '♊', cancer: '♋', leo: '♌', virgo: '♍',
    libra: '♎', scorpio: '♏', sagittarius: '♐', capricorn: '♑', aquarius: '♒', pisces: '♓' };
  var ELEM = { aries: '불', leo: '불', sagittarius: '불', taurus: '흙', virgo: '흙', capricorn: '흙',
    gemini: '공기', libra: '공기', aquarius: '공기', cancer: '물', scorpio: '물', pisces: '물' };

  var PGLYPH = { sun: '☉', moon: '☽', mercury: '☿', venus: '♀', mars: '♂', jupiter: '♃', saturn: '♄',
    uranus: '♅', neptune: '♆', pluto: '♇', node: '☊', asc: 'ASC', mc: 'MC' };

  var ASPECTS = [
    { key: 'conjunction', deg: 0, ko: '합', cls: 'bond' },
    { key: 'sextile', deg: 60, ko: '육분', cls: 'easy' },
    { key: 'square', deg: 90, ko: '사분', cls: 'rub' },
    { key: 'trine', deg: 120, ko: '삼분', cls: 'easy' },
    { key: 'opposition', deg: 180, ko: '대립', cls: 'rub' }
  ];
  var ORB = { conjunction: [8, 6], sextile: [5, 4], square: [6, 5], trine: [7, 6], opposition: [8, 6] };

  function norm(l) { l = l % 360; return l < 0 ? l + 360 : l; }
  function pad(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function won(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function signOf(id) {
    var list = (window.STARLIT_DATA && window.STARLIT_DATA.signs) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function kstNow() {
    var n = new Date();
    return new Date(n.getTime() + (n.getTimezoneOffset() + 540) * 60000);
  }
  function jdAt(y, m, d, h) {
    var off = -new Date(y, m - 1, d, h || 12).getTimezoneOffset();
    return window.Astro.julianDay(y, m, d, h || 12, 0, 0) - (off / 60) / 24;
  }
  function posAt(key, jd) {
    var g = window.Astro.apparentGeo(key, jd);
    var p = window.Astro.position(g.lon);
    return { lon: g.lon, sign: p.sign, signKo: p.signKo, deg: Math.round(p.deg), index: p.signIndex };
  }
  /* 두 황경 사이의 각도 → 가장 가까운 각도 하나 */
  function aspectBetween(lonA, lonB, lum) {
    var d = Math.abs(((lonA - lonB) % 360 + 540) % 360 - 180);
    var best = null;
    ASPECTS.forEach(function (a) {
      var allow = (ORB[a.key] || [8, 6])[lum ? 0 : 1];
      var orb = Math.abs(d - a.deg);
      if (orb <= allow && (!best || orb < best.orb)) best = { key: a.key, ko: a.ko, cls: a.cls, orb: orb, deg: a.deg };
    });
    return best;
  }

  /* ---------- 원판 (출생차트) ----------
     2026-12-04 — 카드 한 장의 격으로 다시 그림.
     12궁 칸·기호·이름, 하우스 컵스(1·4·7·10 굵게), 행성 글리프+도수, 중심 한 줄.
     그라데이션 없이 얇은 선과 글자만 씁니다. */
  function wheelSVG(ch) {
    if (!ch || !ch.planets) return '';
    var VB = 340, c = VB / 2;
    var R1 = 150, R2 = 147.5, RZ = 141, RZin = 111, RHin = 93, RC = 46;
    var INK = '#2A2723', GOLD = '#B08A3E', GOLDD = '#8C6B22', LEAF = '#3E5A4C', DIM = '#9C8B62';
    var asc = (ch.angles && ch.timeKnown) ? ch.angles.asc.lon : 0;
    function ang(lon) { return (180 - (lon - asc)) * Math.PI / 180; }
    function pt(lon, rad) { return [c + rad * Math.cos(ang(lon)), c - rad * Math.sin(ang(lon))]; }
    function fx(n) { return Number(n).toFixed(1); }
    function tx(x, y, size, fill, str, weight) {
      return '<text x="' + fx(x) + '" y="' + fx(y) + '" text-anchor="middle" font-size="' + size +
        '" fill="' + fill + '"' + (weight ? ' font-weight="' + weight + '"' : '') + '>' + str + '</text>';
    }
    var o = '<svg class="wheel" viewBox="0 0 ' + VB + ' ' + VB + '" role="img" aria-label="출생차트 원판">';
    /* 판화의 종이 질감 — 옅은 사선 해칭 (그라데이션 아님) */
    o += '<defs><pattern id="slhatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<line x1="0" y1="0" x2="0" y2="4" stroke="#2A2723" stroke-width=".3" opacity=".06"/></pattern></defs>';
    o += '<circle cx="' + c + '" cy="' + c + '" r="' + R1 + '" fill="#FFFCF3" stroke="' + GOLD + '" stroke-width="1"/>';
    o += '<circle cx="' + c + '" cy="' + c + '" r="' + R1 + '" fill="url(#slhatch)"/>';

    /* 눈금 — 1도 · 5도 · 30도(궁 경계) */
    for (var d = 0; d < 360; d++) {
      var isThirty = (d % 30 === 0), isFive = (d % 5 === 0);
      var len = isThirty ? 8 : (isFive ? 3.6 : 1.8);
      var a1 = pt(d, R2), a2 = pt(d, R2 - len);
      o += '<line x1="' + fx(a1[0]) + '" y1="' + fx(a1[1]) + '" x2="' + fx(a2[0]) + '" y2="' + fx(a2[1]) +
        '" stroke="' + GOLD + '" stroke-width="' + (isThirty ? '.8' : isFive ? '.5' : '.28') + '" opacity="' + (isFive ? '.95' : '.6') + '"/>';
    }
    [R2, RZ, RZin, RHin, RC].forEach(function (r, i) {
      o += '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="' + GOLD + '" stroke-width="' + (i === 0 ? 1 : .8) + '"/>';
      if (i === 0 || i === 2) o += '<circle cx="' + c + '" cy="' + c + '" r="' + (r - 1.7) + '" fill="none" stroke="' + GOLD + '" stroke-width=".4"/>';
    });

    /* 황도 12궁 — 띠 안에는 기호만, 이름은 띠 밖에 */
    for (var i = 0; i < 12; i++) {
      var b0 = i * 30, q1 = pt(b0, RZ), q2 = pt(b0, RZin);
      o += '<line x1="' + fx(q1[0]) + '" y1="' + fx(q1[1]) + '" x2="' + fx(q2[0]) + '" y2="' + fx(q2[1]) + '" stroke="' + GOLD + '" stroke-width=".5"/>';
      var gl = pt(b0 + 15, RZ - 9);
      o += tx(gl[0], gl[1] + 4.6, 13, GOLDD, SIGN_GLYPH[SIGNS[i]] || '');
      var nm = pt(b0 + 15, RZin + 9);
      o += tx(nm[0], nm[1] + 3.2, 9.2, GOLDD, SIGN_KO[SIGNS[i]].replace('자리', ''));
    }

    /* 하우스 — 1·4·7·10 굵게 + 컵스 도수 */
    if (ch.houses && ch.houses.length) {
      ch.houses.forEach(function (h) {
        var major = (h.n === 1 || h.n === 4 || h.n === 7 || h.n === 10);
        var p1 = pt(h.cusp, RZin), p2 = pt(h.cusp, major ? RC : RHin);
        o += '<line x1="' + fx(p1[0]) + '" y1="' + fx(p1[1]) + '" x2="' + fx(p2[0]) + '" y2="' + fx(p2[1]) +
          '" stroke="' + (major ? LEAF : GOLD) + '" stroke-width="' + (major ? 1.15 : .5) + '"/>';
        var t = pt(h.cusp + (major ? 7 : 15), 102);
        if (major) o += tx(t[0], t[1] + 3.2, 9.6, LEAF, (h.deg != null ? h.deg : Math.round(((h.cusp % 30) + 30) % 30)) + '\u00B0', 600);
        else o += tx(t[0], t[1] + 3.2, 9.2, DIM, String(h.n));
      });
    }

    /* 행성 — 겹치면 안쪽 고리로, 도수·역행(℞) 표기 */
    var list = (ch.planets || []).slice().sort(function (a, b) { return a.lon - b.lon; });
    var used = [];
    list.forEach(function (p) {
      function taken(rad) {
        return used.some(function (u) {
          var dd = Math.abs(((u.lon - p.lon) % 360 + 540) % 360 - 180);
          return u.rad === rad && dd < 9;
        });
      }
      var rad = taken(84) ? (taken(66) ? 84 : 66) : 84;
      var lon = p.lon;
      if (rad === 84 && taken(84)) lon = p.lon + 5;
      used.push({ lon: lon, rad: rad });
      var q = pt(lon, rad);
      var dq = pt(lon, rad === 84 ? 74 : 56);
      o += '<line x1="' + fx(q[0]) + '" y1="' + fx(q[1]) + '" x2="' + fx(dq[0]) + '" y2="' + fx(dq[1]) +
        '" stroke="' + LEAF + '" stroke-width=".4"/>';
      o += '<circle cx="' + fx(q[0]) + '" cy="' + fx(q[1]) + '" r=".9" fill="' + LEAF + '"/>';
      o += tx(q[0], q[1] + 4.8, 13.2, INK, PGLYPH[p.key] || '\u00B7');
      o += tx(dq[0], dq[1] + 2.8, 9.2, LEAF, p.deg + '\u00B0' + (p.retrograde ? '\u211E' : ''));
    });

    /* 중심 — 태양 · 달 · 상승 한 줄씩 */
    var sun = ch.planets[0], moon = ch.planets[1];
    var ascS = (ch.angles && ch.timeKnown) ? ch.angles.asc : null;
    o += tx(c, c - 8, 9.4, GOLDD, sun ? '\u2609 ' + sun.signKo.replace('자리', '') + ' ' + sun.deg + '\u00B0' : '');
    o += tx(c, c + 5, 9.4, GOLDD, moon ? '\u263D ' + moon.signKo.replace('자리', '') + ' ' + moon.deg + '\u00B0' : '');
    o += tx(c, c + 18, 9.4, GOLDD, ascS ? 'ASC ' + ascS.signKo.replace('자리', '') + ' ' + ascS.deg + '\u00B0' : 'ASC \u2014');
    o += '</svg>';
    return o;
  }

  /* 카드 한 장으로 감싼 출생차트 — 제목·캡션·범례 */
  function chartCard(ch, b) {
    if (!ch || !ch.planets) return '';
    var sun = ch.planets[0], moon = ch.planets[1];
    var asc = (ch.angles && ch.timeKnown) ? ch.angles.asc : null;
    var cap = '';
    if (b) {
      cap = (b.name ? esc(b.name) + ' \u00B7 ' : '') +
        b.y + '. ' + pad(b.m) + '. ' + pad(b.d) + '. \u00B7 ' +
        (b.unknown ? '\uC2DC\uAC01 \uBAA8\uB984 \u00B7 \uC815\uC624 \uAE30\uC900' : pad(b.h) + ':' + pad(b.mi)) +
        (b.calendar === 'lunar' && b.lunar ? ' \u00B7 \uC74C\uB825 ' + b.lunar.y + '. ' + pad(b.lunar.m) + '. ' + pad(b.lunar.d) + '.' + (b.lunar.leap ? '(\uC724)' : '') : '') +
        (b.city ? ' \u00B7 ' + esc(b.city) : '');
    }
    return '<div class="card astro-card">' +
      '<p class="ac-k">\uCD9C\uC0DD\uCC28\uD2B8</p>' +
      wheelSVG(ch) +
      '<p class="ac-sum">\uD0DC\uC591 ' + sun.signKo + ' \u00B7 \uB2EC ' + moon.signKo + (asc ? ' \u00B7 \uC0C1\uC2B9 ' + asc.signKo : '') + '</p>' +
      '<p class="ac-cap">' + cap + '</p>' +
      '<p class="ac-legend"><span>\uAE30\uD638 = \uD589\uC131</span><span>\uC22B\uC790 = \uD558\uC6B0\uC2A4</span><span>\uAC00\uC6B4 \uC120 = 1\u00B74\u00B77\u00B710\uAD81</span></p>' +
      '</div>';
  }

  /* 별자리 카드 — 12궁 그리드와 상세에 같이 씁니다 */
  var SIGN_SEASON = { aries: '봄', taurus: '봄', gemini: '봄', cancer: '여름', leo: '여름', virgo: '여름',
    libra: '가을', scorpio: '가을', sagittarius: '가을', capricorn: '겨울', aquarius: '겨울', pisces: '겨울' };
  var SIGN_SYM = { aries: '숫양', taurus: '황소', gemini: '쌍둥이', cancer: '게', leo: '사자', virgo: '처녀',
    libra: '저울', scorpio: '전갈', sagittarius: '궁수', capricorn: '뿔염소', aquarius: '물동이', pisces: '두 물고기' };

  function signCard(sid, o) {
    o = o || {};
    var s = signOf(sid);
    if (!s) return '';
    var glyph = SIGN_GLYPH[sid] || '';
    var cn = o.className || '';
    var idx = SIGNS.indexOf(sid);
    var from = idx * 30, to = from + 30;
    var fallback = (window.STARMAP && STARMAP.draw) ? STARMAP.draw(sid) : '<b class="zc-ph">' + glyph + '</b>';
    var hasArt = !window.ZODIAC_ART || window.ZODIAC_ART.indexOf(sid) >= 0;
    var art = o.art === false ? '' :
      '<span class="zc-art' + (hasArt ? ' has' : '') + '">' + fallback +
      (hasArt ? '<img src="assets/img/zodiac/' + sid + '.webp" alt="' + esc(s.ko) + ' \uC0C1\uC9D5 \uADF8\uB9BC" loading="lazy" decoding="async" ' +
        'onload="this.parentNode.classList.add(\'has\')" onerror="this.parentNode.classList.remove(\'has\');this.remove()">' : '') +
      '</span>';
    return '<div class="zcard ' + cn + '">' +
      (o.k ? '<p class="zc-k">' + esc(o.k) + '</p>' : '') +
      (o.art === false ? '<p class="zc-glyph">' + glyph + '</p>' : art) +
      '<p class="zc-name">' + esc(s.ko) + '</p>' +
      '<p class="zc-range">' + esc(s.range || '') + '</p>' +
      '<p class="zc-meta">' + esc(s.el || '') + ' \u00B7 ' + esc(s.ruler || '') + '</p>' +
      '<p class="zc-sub"><i>' + esc(SIGN_SEASON[sid] || '') + '</i><i>' + from + '\u00B0\u2013' + to + '\u00B0</i><i>' + esc(SIGN_SYM[sid] || '') + '</i></p>' +
      (o.line !== false ? '<p class="zc-line">' + esc(o.line || s.tag || '') + '</p>' : '') +
      (o.deg ? '<p class="zc-deg">\uD0DC\uC591 ' + esc(o.deg) + '</p>' : '') +
      '</div>';
  }

  /* ---------- 6축 (공유 카드) — 각을 맺은 수로 셉니다 ---------- */
  function axesOf(ch) {
    var keys = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter'];
    var counts = {};
    (ch && ch.aspects || []).forEach(function (a) {
      [a.a, a.b].forEach(function (p) {
        if (p && keys.indexOf(p.key) >= 0) counts[p.key] = (counts[p.key] || 0) + 1;
      });
    });
    var max = 1;
    keys.forEach(function (k) { if ((counts[k] || 0) > max) max = counts[k]; });
    return keys.map(function (k) { return 0.32 + 0.55 * ((counts[k] || 0) / max); });
  }

  /* ---------- 6축 레이더 (크림·금빛, 점성술 원판 느낌) ---------- */
  function radarSVG(values, centerText, labels) {
    var S = 300, c = S / 2, R = 100;
    var AX = (labels && labels.length === 6) ? labels : ['중심', '감정', '사고', '관계', '추진', '성장'];
    function pt(i, v, rad) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / 6;
      return [c + Math.cos(a) * (rad || R) * v, c + Math.sin(a) * (rad || R) * v];
    }
    var o = '<svg class="radar" viewBox="0 0 ' + S + ' ' + S + '" role="img" aria-label="여섯 축 그래프">';
    o += '<circle cx="' + c + '" cy="' + c + '" r="' + (R + 34) + '" fill="#FFFDF7" stroke="#C9B78A" stroke-width=".7"/>';
    o += '<circle cx="' + c + '" cy="' + c + '" r="' + (R + 26) + '" fill="none" stroke="#E3E2DC" stroke-width=".7"/>';
    for (var t = 0; t < 12; t++) {
      var a1 = -Math.PI / 2 + t * Math.PI / 6;
      o += '<line x1="' + (c + Math.cos(a1) * (R + 26)).toFixed(1) + '" y1="' + (c + Math.sin(a1) * (R + 26)).toFixed(1) +
        '" x2="' + (c + Math.cos(a1) * (R + 33)).toFixed(1) + '" y2="' + (c + Math.sin(a1) * (R + 33)).toFixed(1) +
        '" stroke="#C9B78A" stroke-width=".6"/>';
    }
    [.25, .5, .75].forEach(function (k) {
      var d = '';
      for (var i = 0; i < 6; i++) { var q = pt(i, k); d += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }
      o += '<path d="' + d + 'Z" fill="none" stroke="#EDE6D2" stroke-width=".7"/>';
    });
    for (var i2 = 0; i2 < 6; i2++) {
      var e = pt(i2, 1);
      o += '<line x1="' + c + '" y1="' + c + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '" stroke="#EFE4C8" stroke-width=".7"/>';
    }
    var path = '';
    values.forEach(function (v, i) { var q = pt(i, Math.max(.15, Math.min(1, v))); path += (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); });
    o += '<path d="' + path + 'Z" fill="rgba(110,140,94,.15)" stroke="#2F5445" stroke-width="1.2"/>';
    values.forEach(function (v, i) {
      var q = pt(i, Math.max(.15, Math.min(1, v)));
      o += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="2" fill="#8C6B22"/>';
    });
    o += '<text x="' + c + '" y="' + (c + 6) + '" text-anchor="middle" font-family="Georgia,serif" font-size="17" fill="#8C6B22">' + (centerText || '\u263E') + '</text>';
    for (var j = 0; j < 6; j++) {
      var p2 = pt(j, 1, R + 46);
      o += '<text x="' + p2[0].toFixed(1) + '" y="' + (p2[1] + 4).toFixed(1) + '" text-anchor="middle" font-family="Georgia,\'Nanum Myeongjo\',serif" font-size="10.5" fill="#4E6E5C">' + AX[j] + '</text>';
    }
    return o + '</svg>';
  }

  /* ---------- 띠 (연 단위) ---------- */
  var ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
  function zodiacOf(y) { return ZODIAC[((y - 4) % 12 + 12) % 12]; }

  /* ---------- 양력·음력 (2026-12-04) ----------
     양력/음력 단추와 윤달. 음력은 engine/saju.js(KASI 음양력 표)로 양력으로 바꿔 넘깁니다.
     저장되는 y·m·d 는 언제나 양력입니다 — 기존 화면·엔진이 그대로 쓰도록.
     음력으로 넣은 경우에만 calendar:'lunar', leap, lunar:{y,m,d,leap} 를 함께 남겨
     다시 열 때 음력 값을 그대로 되살립니다. */
  var WEEK_KO = ['일', '월', '화', '수', '목', '금', '토'];
  function solarDays(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function weekOf(y, m, d) { return WEEK_KO[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; }
  function ymdText(y, m, d) { return y + '. ' + pad(m) + '. ' + pad(d) + '.'; }
  function lunarLeapMonth(y) {
    var S = window.SaJu;
    if (!S || !S.leapMonthOf) return 0;
    try { return +S.leapMonthOf(y) || 0; } catch (e) { return 0; }
  }
  /* 그 음력 해의 달 목록. 표 범위 밖이면 null */
  function lunarMonths(y) {
    var S = window.SaJu;
    if (!S || !S.lunarMonths) return null;
    try { return S.lunarMonths(y) || null; } catch (e) { return null; }
  }
  /* 그 음력 달의 일수(29/30). 없는 달·범위 밖이면 0 */
  function lunarMonthLen(y, m, leap) {
    var ms = lunarMonths(y);
    if (!ms) return 0;
    for (var i = 0; i < ms.length; i++) if (ms[i].m === m && !!ms[i].leap === !!leap) return ms[i].len;
    return 0;
  }
  /* 음력 → 양력. 실패하면 사람이 읽을 수 있는 이유를 돌려줍니다 */
  function lunarToSolarSafe(y, m, d, leap) {
    var S = window.SaJu;
    if (!S || !S.lunarToSolar) return { ok: false, msg: '음력 변환을 불러오지 못했습니다. 양력으로 넣어 주세요.' };
    var ms = lunarMonths(y);
    if (!ms) return { ok: false, msg: '음력 ' + y + '년은 지원 범위 밖입니다. 양력으로 넣어 주세요.' };
    var len = lunarMonthLen(y, m, leap);
    if (!len) return { ok: false, msg: '음력 ' + y + '년 ' + (leap ? '윤' : '') + m + '월은 없는 달입니다. 달을 다시 골라 주세요.' };
    if (d < 1 || d > len) return { ok: false, msg: '음력 ' + (leap ? '윤' : '') + m + '월은 ' + len + '일까지입니다. 날짜를 다시 골라 주세요.' };
    var sol = null;
    try { sol = S.lunarToSolar(y, m, d, !!leap); } catch (e) { sol = null; }
    if (!sol) return { ok: false, msg: '음력 ' + ymdText(y, m, d) + ' 을(를) 양력으로 바꾸지 못했습니다. 양력으로 넣어 주세요.' };
    return { ok: true, y: sol.y, m: sol.m, d: sol.d };
  }
  function lunarLine(y, m, d, leap, sol) {
    return '음력 ' + ymdText(y, m, d) + (leap ? ' (윤달)' : '') + ' → 양력 ' + ymdText(sol.y, sol.m, sol.d) +
      ' (' + weekOf(sol.y, sol.m, sol.d) + ')';
  }

  /* ---------- 출생 정보 폼 (한 화면, 한 번) ---------- */
  function birthFormHTML(opts) {
    opts = opts || {};
    var b = opts.value || {};
    var isLunar = !!(b.calendar === 'lunar' && b.lunar && b.lunar.y);
    var src = isLunar ? b.lunar : b;
    var years = '', selY = +src.y || 1990, selM = +src.m || 0, selD = +src.d || 0;
    if (selY < 1930 || selY > 2012) years += '<option value="' + selY + '" selected>' + selY + '년</option>';
    for (var y = 2012; y >= 1930; y--) years += '<option value="' + y + '"' + (selY === y ? ' selected' : '') + '>' + y + '년</option>';
    var months = '';
    for (var m = 1; m <= 12; m++) months += '<option value="' + m + '"' + (selM === m ? ' selected' : '') + '>' + m + '월</option>';
    var days = '';
    for (var d = 1; d <= 31; d++) days += '<option value="' + d + '"' + (selD === d ? ' selected' : '') + '>' + d + '일</option>';
    var lmNum = isLunar ? lunarLeapMonth(selY) : 0;
    var showLeap = !!(isLunar && lmNum && selM === lmNum);
    var leapOn = !!(showLeap && b.lunar && b.lunar.leap);
    var hours = '<option value="">모름</option>';
    for (var h = 0; h <= 23; h++) hours += '<option value="' + h + '"' + (b.h === h ? ' selected' : '') + '>' + pad(h) + '시</option>';
    var mins = '';
    for (var mi = 0; mi <= 55; mi += 5) mins += '<option value="' + mi + '"' + (+b.mi === mi ? ' selected' : '') + '>' + pad(mi) + '분</option>';
    var all = (window.Astro && window.Astro.CITIES && window.Astro.CITIES.length) ? window.Astro.CITIES : CITIES;
    var list = all.map(function (c) {
      return '<option value="' + esc(c.ko) + '"></option>';
    }).join('');
    var g = b.gender || '';
    return '<form class="form" data-birth-form>' +
      '<div class="frow"><span class="lbl">이름 <em>별명도 좋아요 (선택)</em></span>' +
        '<input type="text" name="name" value="' + esc(b.name || '') + '" placeholder="예: 윤창" style="width:100%"></div>' +
      '<div class="frow"><span class="lbl">성별</span><div class="cal">' +
        '<button type="button" class="cal-b' + (g === 'm' ? ' on' : '') + '" data-g="m">남</button>' +
        '<button type="button" class="cal-b' + (g === 'f' ? ' on' : '') + '" data-g="f">여</button>' +
        '<input type="hidden" name="gender" value="' + esc(g) + '">' +
      '</div></div>' +
      '<div class="frow"><span class="lbl">태어난 날</span><div class="fr">' +
        '<select name="y" aria-label="태어난 해">' + years + '</select>' +
        '<select name="m" aria-label="태어난 달">' + months + '</select>' +
        '<select name="d" aria-label="태어난 날">' + days + '</select>' +
      '</div>' +
      '<div class="cal" role="group" aria-label="달력 종류">' +
        '<button type="button" class="cal-b' + (isLunar ? '' : ' on') + '" data-cal="solar" aria-pressed="' + (isLunar ? 'false' : 'true') + '">양력</button>' +
        '<button type="button" class="cal-b' + (isLunar ? ' on' : '') + '" data-cal="lunar" aria-pressed="' + (isLunar ? 'true' : 'false') + '">음력</button>' +
        '<label class="leap" data-leap-wrap' + (showLeap ? '' : ' hidden') + '>' +
          '<input type="checkbox" name="leap"' + (leapOn ? ' checked' : '') + ' aria-label="윤달로 보기">' +
          ' <span data-leap-txt>윤' + (lmNum || '') + '월</span></label>' +
      '</div>' +
      '<p class="cal-note" data-cal-note aria-live="polite" tabindex="-1" hidden></p>' +
      '</div>' +
      '<div class="frow"><span class="lbl">태어난 시간</span><div class="fr">' +
        '<select name="h" aria-label="태어난 시">' + hours + '</select>' +
        '<select name="mi" aria-label="태어난 분">' + mins + '</select>' +
      '</div></div>' +
      '<div class="frow"><span class="lbl">태어난 곳 <em>도시 이름으로 찾기</em></span>' +
        '<input type="text" name="cityText" list="sl-cities" value="' + esc(b.city || '서울') + '" ' +
        'placeholder="예: 파주, 부산, 도쿄" style="width:100%" autocomplete="off">' +
        '<datalist id="sl-cities">' + list + '</datalist></div>' +
      '<button class="btn" type="submit">' + (opts.submit || '저장하고 보기') + '</button>' +
      '</form>';
  }
  function wireBirthForm(root, onSave) {
    var f = root.querySelector('[data-birth-form]');
    if (!f) return;
    var hSel = f.querySelector('[name=h]'), mSel = f.querySelector('[name=mi]');
    function sync() {
      var unknown = hSel.value === '';
      mSel.disabled = unknown;
      mSel.style.opacity = unknown ? .45 : 1;
    }
    hSel.addEventListener('change', sync); sync();
    var gIn = f.querySelector('[name=gender]');
    [].forEach.call(f.querySelectorAll('[data-g]'), function (b) {
      b.addEventListener('click', function () {
        gIn.value = b.getAttribute('data-g');
        [].forEach.call(f.querySelectorAll('[data-g]'), function (x) { x.classList.toggle('on', x === b); });
      });
    });

    /* ---- 양력 / 음력 ---- */
    var ySel = f.querySelector('[name=y]'), mSel2 = f.querySelector('[name=m]'), dSel = f.querySelector('[name=d]');
    var calBtns = [].slice.call(f.querySelectorAll('[data-cal]'));
    var leapWrap = f.querySelector('[data-leap-wrap]'), leapIn = f.querySelector('[name=leap]');
    var leapTxt = f.querySelector('[data-leap-txt]');
    var note = f.querySelector('[data-cal-note]');
    var mode = 'solar';
    calBtns.forEach(function (btn) { if (btn.classList.contains('on')) mode = btn.getAttribute('data-cal'); });

    function leapChecked() { return !!(leapIn.checked && leapWrap && !leapWrap.hidden); }
    function maxDay() {
      var y = +ySel.value, m = +mSel2.value;
      if (mode === 'solar') return solarDays(y, m);
      return lunarMonthLen(y, m, leapChecked()) || 30;
    }
    /* 그 달에 없는 날짜는 목록에서 빼되, 고른 날이 남아 있으면 그대로 둔다 */
    function rebuildDays() {
      var max = maxDay(), cur = +dSel.value || 1;
      var want = Math.min(Math.max(cur, 1), max);
      if (dSel.options.length !== max) {
        var html = '';
        for (var i = 1; i <= max; i++) html += '<option value="' + i + '"' + (i === want ? ' selected' : '') + '>' + i + '일</option>';
        dSel.innerHTML = html;
      }
      if (+dSel.value !== want) dSel.value = String(want);
    }
    /* 지금 화면의 입력으로 음력→양력 확인 */
    function lunarCheck() {
      var y = +ySel.value, m = +mSel2.value, d = +dSel.value;
      var leap = leapChecked();
      var r = lunarToSolarSafe(y, m, d, leap);
      if (!r.ok) return r;
      return { ok: true, y: y, m: m, d: d, leap: leap, sol: { y: r.y, m: r.m, d: r.d } };
    }
    function refresh() {
      var y = +ySel.value, m = +mSel2.value;
      var lm = mode === 'lunar' ? lunarLeapMonth(y) : 0;
      var show = !!(mode === 'lunar' && lm > 0 && m === lm);
      if (!show) leapIn.checked = false;
      leapWrap.hidden = !show;
      if (leapTxt) leapTxt.textContent = '윤' + (lm || '') + '월';
      rebuildDays();
      if (mode !== 'lunar') {
        note.hidden = true; note.className = 'cal-note'; note.textContent = '';
        return;
      }
      var r = lunarCheck();
      note.hidden = false;
      if (r.ok) {
        note.className = 'cal-note';
        note.textContent = lunarLine(r.y, r.m, r.d, r.leap, r.sol);
      } else {
        note.className = 'cal-note err';
        note.textContent = r.msg;
      }
    }
    calBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        mode = btn.getAttribute('data-cal') === 'lunar' ? 'lunar' : 'solar';
        calBtns.forEach(function (x) {
          var on = x === btn;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        refresh();
      });
    });
    ySel.addEventListener('change', refresh);
    mSel2.addEventListener('change', refresh);
    dSel.addEventListener('change', refresh);
    leapIn.addEventListener('change', refresh);
    refresh();

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var cityText = (f.cityText.value || '').trim();
      var all = (window.Astro && window.Astro.CITIES) || [];
      var c = null;
      for (var i = 0; i < all.length; i++) if (all[i].ko === cityText || all[i].key === cityText) { c = all[i]; break; }
      if (!c) {
        for (var j = 0; j < CITIES.length; j++) if (CITIES[j].ko === cityText || CITIES[j].key === cityText) { c = CITIES[j]; break; }
      }
      if (!c) c = CITIES[0];
      var unknown = f.h.value === '';
      var b = {
        name: (f.name.value || '').trim(),
        y: +ySel.value, m: +mSel2.value, d: +dSel.value,
        calendar: 'solar', leap: false,
        unknown: unknown,
        h: unknown ? null : +f.h.value,
        mi: unknown ? null : (f.mi.value === '' ? 0 : +f.mi.value),
        cityKey: c.key || c.ko, city: c.ko, lat: c.lat, lon: c.lon,
        gender: gIn.value || ''
      };
      if (mode === 'lunar') {
        var r = lunarCheck();
        if (!r.ok) {
          note.hidden = false;
          note.className = 'cal-note err';
          note.textContent = r.msg;
          try { note.focus(); } catch (e2) {}
          return;
        }
        b.y = r.sol.y; b.m = r.sol.m; b.d = r.sol.d;
        b.calendar = 'lunar';
        b.leap = r.leap;
        b.lunar = { y: r.y, m: r.m, d: r.d, leap: r.leap };
        b.solarText = ymdText(r.sol.y, r.sol.m, r.sol.d);
      }
      saveBirth(b);
      if (onSave) onSave(b);
    });
  }

  window.SL = {
    CITIES: CITIES, SIGNS: SIGNS, SIGN_KO: SIGN_KO, SIGN_GLYPH: SIGN_GLYPH, ELEM: ELEM, PGLYPH: PGLYPH,
    ASPECTS: ASPECTS, ORB: ORB,
    birth: birth, saveBirth: saveBirth, partner: partner, savePartner: savePartner, cityOf: cityOf,
    inputOf: inputOf, chartOf: chartOf, signOf: signOf,
    norm: norm, pad: pad, esc: esc, won: won, dateKey: dateKey, kstNow: kstNow,
    jdAt: jdAt, posAt: posAt, aspectBetween: aspectBetween, wheelSVG: wheelSVG, chartCard: chartCard, signCard: signCard, signGlyph: function (id) { return SIGN_GLYPH[id] || ''; }, zodiacOf: zodiacOf, axesOf: axesOf, radarSVG: radarSVG,
    birthFormHTML: birthFormHTML, wireBirthForm: wireBirthForm
  };
}());
