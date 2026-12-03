/* 별빛서재 · 공통 (2026-12-02 새 구조)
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

  /* ---------- 원판 ---------- */
  function wheelSVG(ch) {
    if (!ch || !ch.planets) return '';
    var S = 340, c = S / 2, R = 154, r = 112, r2 = 78;
    var asc = (ch.angles && ch.timeKnown) ? ch.angles.asc.lon : 0;
    function ang(lon) { return (180 - (lon - asc)) * Math.PI / 180; }
    function pt(lon, rad) { return [c + rad * Math.cos(ang(lon)), c - rad * Math.sin(ang(lon))]; }
    var o = '<svg class="wheel" viewBox="0 0 ' + S + ' ' + S + '" role="img" aria-label="출생차트 원판">';
    o += '<circle cx="' + c + '" cy="' + c + '" r="' + R + '" fill="#FFFDF7" stroke="#C9B78A"/>';
    o += '<circle cx="' + c + '" cy="' + c + '" r="' + (r + 18) + '" fill="none" stroke="#E3E2DC"/>';
    o += '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="#C9B78A" stroke-width=".8"/>';
    for (var i = 0; i < 12; i++) {
      var a0 = i * 30, p1 = pt(a0, R), p2 = pt(a0, r);
      o += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="#C9B78A" stroke-width=".7"/>';
      var mid = pt(a0 + 15, (R + r) / 2 + 6);
      o += '<text x="' + mid[0].toFixed(1) + '" y="' + (mid[1] + 4).toFixed(1) + '" text-anchor="middle" font-size="9.5" fill="#8C6B22">' + SIGN_KO[SIGNS[i]].replace('자리', '') + '</text>';
    }
    if (ch.houses && ch.houses.length) {
      ch.houses.forEach(function (h) {
        var q = pt(h.cusp, r), q2 = pt(h.cusp, r - 16);
        o += '<line x1="' + q[0].toFixed(1) + '" y1="' + q[1].toFixed(1) + '" x2="' + q2[0].toFixed(1) + '" y2="' + q2[1].toFixed(1) + '" stroke="#8C9A93" stroke-width=".8"/>';
        var t = pt(h.cusp + 15, r - 8);
        o += '<text x="' + t[0].toFixed(1) + '" y="' + (t[1] + 3).toFixed(1) + '" text-anchor="middle" font-size="7.5" fill="#8C9A93">' + h.n + '</text>';
      });
    }
    (ch.planets || []).forEach(function (p, idx) {
      var rad = r - 30 - (idx % 2) * 13;
      var q = pt(p.lon, rad);
      o += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="1.6" fill="#2F5445"/>';
      o += '<text x="' + q[0].toFixed(1) + '" y="' + (q[1] - 5).toFixed(1) + '" text-anchor="middle" font-size="13" fill="#1E3A31">' + (PGLYPH[p.key] || '·') + '</text>';
    });
    if (ch.angles && ch.timeKnown) {
      var ap = pt(ch.angles.asc.lon, R + 12);
      o += '<text x="' + ap[0].toFixed(1) + '" y="' + (ap[1] + 3).toFixed(1) + '" text-anchor="middle" font-size="8" fill="#8E4A32">ASC</text>';
    }
    o += '</svg>';
    return o;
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

  /* ---------- 출생 정보 폼 (한 화면, 한 번) ---------- */
  function birthFormHTML(opts) {
    opts = opts || {};
    var b = opts.value || {};
    var years = '', selY = +b.y || 1990;
    for (var y = 2012; y >= 1930; y--) years += '<option value="' + y + '"' + (selY === y ? ' selected' : '') + '>' + y + '년</option>';
    var months = '';
    for (var m = 1; m <= 12; m++) months += '<option value="' + m + '"' + (+b.m === m ? ' selected' : '') + '>' + m + '월</option>';
    var days = '';
    for (var d = 1; d <= 31; d++) days += '<option value="' + d + '"' + (+b.d === d ? ' selected' : '') + '>' + d + '일</option>';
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
      '<div class="cal" role="group" aria-label="달력">' +
        '<button type="button" class="cal-b on" data-cal="solar">양력</button>' +
        '<button type="button" class="cal-b" data-cal="lunar" disabled title="준비 중">음력 <i>준비 중</i></button>' +
        '<label class="leap"><input type="checkbox" name="leap" disabled> 윤달</label>' +
      '</div></div>' +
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
        y: +f.y.value, m: +f.m.value, d: +f.d.value,
        calendar: 'solar', leap: false,
        unknown: unknown,
        h: unknown ? null : +f.h.value,
        mi: unknown ? null : (f.mi.value === '' ? 0 : +f.mi.value),
        cityKey: c.key || c.ko, city: c.ko, lat: c.lat, lon: c.lon,
        gender: gIn.value || ''
      };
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
    jdAt: jdAt, posAt: posAt, aspectBetween: aspectBetween, wheelSVG: wheelSVG, zodiacOf: zodiacOf, axesOf: axesOf, radarSVG: radarSVG,
    birthFormHTML: birthFormHTML, wireBirthForm: wireBirthForm
  };
}());
