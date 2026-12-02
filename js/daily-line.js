/* =========================================================
   오늘의 한 문장 — 매일 바뀌는 대문 인사 (2026-12-02)
   - 대문(index.html)과 오늘의 하늘(sky.html)의 같은 블록을 채웁니다.
   - 문장은 그날 하늘에서 계산합니다: engine/astro.js 의 겉보기 황경으로
     달의 별자리·위상(달−해 황경차)·오늘 달이 만드는 각도를 읽고,
     어제 같은 시각의 값을 같은 방식으로 계산해 무엇이 달라졌는지 씁니다.
     문장 조각은 data/daily-lines.js, 각도·행성 이름은 js/aspects.js 를 씁니다.
     (js/wheel.js 는 건드리지 않습니다.)
   - 같은 날 다시 열면 문장이 바뀌지 않습니다: 날짜(+출생정보) 키로 계산 결과를
     브라우저에 저장하고 그대로 다시 그립니다. 서버로 보내지 않습니다.
   ========================================================= */
(function () {
  'use strict';

  var D = window.LUNA_DAILY;
  var host = document.getElementById('dailyLine');
  if (!D || !host) return;

  var KEY = 'tararin.daily';       /* { d, b, s1, s2, s3, days:{ 'YYYY-MM-DD': facts } } */
  var KEEP_DAYS = 14;
  var BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  var ORBS = { conjunction: { lum: 8, other: 6 }, sextile: { lum: 5, other: 4 }, square: { lum: 6, other: 5 }, trine: { lum: 7, other: 6 }, opposition: { lum: 8, other: 6 } };
  var ANGLES = [['conjunction', 0], ['sextile', 60], ['square', 90], ['trine', 120], ['opposition', 180]];

  var $date = document.getElementById('dlDate');
  var $text = document.getElementById('dlText');

  /* ---------- 작은 도구 ---------- */
  function pad(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function read() { try { var v = localStorage.getItem(KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }
  /* 받침 유무로 조사를 고릅니다 — withB: 받침 있을 때(과/은/이), noB: 없을 때(와/는/가) */
  function josa(word, withB, noB) {
    var t = String(word || '').replace(/[^가-힣]$/, '');
    var c = t.charCodeAt(t.length - 1);
    if (!(c >= 0xAC00 && c <= 0xD7A3)) return withB;
    return ((c - 0xAC00) % 28) ? withB : noB;
  }

  /* 그날 낮 12시(이 브라우저의 지역시각)를 UT 율리우스일로 — 하루 안에서 값이 흔들리지 않게 낮으로 고정합니다. */
  function noonJD(d) {
    var off = -d.getTimezoneOffset();                       /* 분, 동쪽이 + */
    return window.Astro.julianDay(d.getFullYear(), d.getMonth() + 1, d.getDate(), 12, 0, 0) - (off / 60) / 24;
  }

  function angleKo(key) {
    var list = (window.ASPECTS && window.ASPECTS.aspects) || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i].ko;
    var fallback = { conjunction: '합', sextile: '육분', square: '사분', trine: '삼분', opposition: '대립' };
    return fallback[key] || '';
  }

  /* ---------- 그날의 하늘 ---------- */
  function factsOf(day) {
    var A = window.Astro;
    var jd = noonJD(day);
    var pos = {};
    BODIES.forEach(function (k) {
      var g = A.apparentGeo(k, jd);
      var p = A.position(g.lon);
      pos[k] = { lon: g.lon, sign: p.sign, signKo: p.signKo, signIndex: p.signIndex, deg: Math.round(p.deg) };
    });

    /* 달의 위상 — 달 황경에서 해 황경을 뺀 값 */
    var el = norm360(pos.moon.lon - pos.sun.lon);
    var ph = D.phase[0];
    for (var i = 0; i < D.phase.length; i++) { if (el < D.phase[i].max) { ph = D.phase[i]; break; } }

    /* 오늘 달이 만드는 각도 — 달이 하루 만에 지나가므로 '오늘의 각도'로 씁니다 */
    var list = [];
    for (var j = 0; j < BODIES.length; j++) {
      var other = BODIES[j];
      if (other === 'moon') continue;
      var sep = Math.abs(((pos.moon.lon - pos[other].lon) % 360 + 540) % 360 - 180);
      for (var k = 0; k < ANGLES.length; k++) {
        var type = ANGLES[k][0], deg = ANGLES[k][1];
        var lum = other === 'sun';
        var allow = ORBS[type][lum ? 'lum' : 'other'];
        var orb = Math.abs(sep - deg);
        if (orb <= allow) list.push({ key: other, type: type, ko: angleKo(type), deg: deg, orb: Math.round(orb * 100) / 100, signKo: pos[other].signKo });
      }
    }
    list.sort(function (a, b) { return a.orb - b.orb; });

    return {
      d: keyOf(day),
      moon: pos.moon,
      sun: pos.sun,
      phase: { el: Math.round(el * 10) / 10, ko: ph.ko, desc: ph.desc },
      aspects: list.slice(0, 2)
    };
  }

  /* ---------- 문장 세 개 ---------- */
  function factSentence(f) {
    var m = D.moon[f.moon.sign] || D.moon.aries;
    var s = '오늘 달은 ' + m.ko + ' ' + f.moon.deg + '도 언저리에서 ' + f.phase.desc + ' 자리에 있고';
    var a = f.aspects[0];
    if (!a) return s + ', 오늘은 어느 행성과도 큰 각을 만들지 않아요.';
    var b = (f.aspects[1] && f.aspects[1].orb <= 2) ? f.aspects[1] : null;
    s += ', ' + aspectClause(a, !!b);
    if (b) s += ', ' + aspectClause(b, false);
    return s;
  }

  function planetKo(key) {
    var list = (window.ASPECTS && window.ASPECTS.planets) || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i].ko;
    var meta = window.PLANET_META || [];
    for (var j = 0; j < meta.length; j++) if (meta[j].key === key) return meta[j].ko;
    return key;
  }

  /* 각도 한 마디 — 이어 갈 때(link=true)는 '…이며', 문장을 끝낼 때는 '…어요.' */
  function aspectClause(a, link) {
    var pk = planetKo(a.key);
    var head = a.signKo + '의 ' + pk + josa(pk, '과 ', '와 ');
    if (a.type === 'conjunction') return head + '거의 같은 자리에서 ' + (link ? '겹치며' : '겹쳐 있어요.');
    if (a.type === 'opposition') return head + '180도 대립으로 ' + (link ? '마주 보며' : '마주 보고 있어요.');
    var v = a.type === 'square' ? ['부딪히며', '부딪혀 있어요.'] : a.type === 'trine' ? ['이어지며', '이어져 있어요.'] : ['놓이며', '놓여 있어요.'];
    return head + a.deg + '도 ' + a.ko + '으로 ' + (link ? v[0] : v[1]);
  }

  function readingSentence(f) {
    var m = D.moon[f.moon.sign] || D.moon.aries;
    var a = f.aspects[0];
    var pk = a ? planetKo(a.key) : '';
    var tail = a ? (a.signKo + '의 ' + pk + josa(pk, '과의 ', '와의 ') + a.ko + josa(a.ko, '이 ', '가 ') + D.aspectHelp[a.type]) : '';
    var sun = sunSign();
    if (sun) {
      var rel = sunRelation(sun.index, f.moon.signIndex);
      return '태양이 ' + sun.ko + '인 당신에게 오늘 달은 ' + D.sunRel[rel] + '에 있고, ' + m.mid + (tail ? ', ' + tail : '');
    }
    return '달이 ' + m.ko + josa(m.ko, '을', '를') + ' 지나는 오늘은 ' + (tail ? m.mid + ', ' + tail : m.end);
  }

  function sunRelation(sunIdx, moonIdx) {
    var d = ((moonIdx - sunIdx) % 12 + 12) % 12;
    if (d === 0) return 'same';
    if (d === 1 || d === 11) return 'next';
    if (d === 2 || d === 10) return 'sextile';
    if (d === 3 || d === 9) return 'square';
    if (d === 4 || d === 8) return 'trine';
    if (d === 6) return 'opposition';
    return 'none';
  }

  function diffSentence(today, prev) {
    var tm = D.moon[today.moon.sign] || D.moon.aries;
    var head;
    if (prev.moon.sign !== today.moon.sign) {
      head = '어제는 달이 ' + (D.moon[prev.moon.sign] || { ko: prev.moon.signKo }).ko + '에 있었는데 오늘은 ' + tm.ko + josa(tm.ko, '으로', '로') + ' 옮겼고, ';
    } else {
      var moved = Math.round(norm360(today.moon.lon - prev.moon.lon));
      head = '어제도 달은 ' + tm.ko + '에 있었지만 하루 만에 ' + moved + '도쯤 더 갔고, ';
    }
    var a = today.aspects[0], b = prev.aspects[0];
    if (a && b && a.key === b.key && a.type === b.type) {
      var k = planetKo(a.key);
      return head + k + josa(k, '과의 ', '와의 ') + a.ko + josa(a.ko, '이 ', '가 ') +
        (a.orb < b.orb ? '어제보다 가까워졌어요.' : '어제보다 조금 멀어졌어요.');
    }
    if (a && b) {
      var kb = planetKo(b.key), ka = planetKo(a.key);
      return head + kb + josa(kb, '과의 ', '와의 ') + b.ko + josa(b.ko, '은 ', '는 ') + '풀리고 오늘은 ' +
        ka + josa(ka, '과의 ', '와의 ') + a.ko + josa(a.ko, '이 ', '가 ') + '잡혀요.';
    }
    if (a) { var k1 = planetKo(a.key); return head + '어제 없던 ' + k1 + josa(k1, '과의 ', '와의 ') + a.ko + josa(a.ko, '이 ', '가 ') + '오늘 잡혀요.'; }
    if (b) { var k2 = planetKo(b.key); return head + k2 + josa(k2, '과의 ', '와의 ') + b.ko + josa(b.ko, '은 ', '는 ') + '오늘 다 풀렸어요.'; }
    return head + '오늘은 어느 행성과도 큰 각이 잡히지 않아요.';
  }

  /* ---------- 출생 정보 (있으면 태양 별자리를 얹습니다) ---------- */
  function sunSign() {
    try {
      if (!window.TR || !window.TR.liveBirth) return null;
      var live = window.TR.liveBirth();
      if (!live || !live.sunId) return null;
      var signs = (window.TARARIN && window.TARARIN.signs) || [];
      for (var i = 0; i < signs.length; i++) {
        if (signs[i].id === live.sunId) return { ko: signs[i].ko, id: live.sunId, index: i };
      }
      return null;
    } catch (e) { return null; }
  }

  /* ---------- 그리기 ---------- */
  var WEEK = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  function dateText(d) { return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WEEK[d.getDay()]; }

  function paint(s1, s2, s3, day, top) {
    if ($date) $date.textContent = dateText(day);
    if ($text) $text.textContent = s1 + ' ' + s2 + ' ' + s3;
    host.setAttribute('data-date', keyOf(day));
    host.hidden = false;
    /* 상단 띠의 날짜·오늘 하늘 — 대문에서만 있습니다 */
    var t1 = document.getElementById('topToday'), t2 = document.getElementById('topSky');
    if (t1) t1.textContent = dateText(day);
    if (t2 && top) t2.textContent = top;
  }

  function fail() {
    if ($text) $text.textContent = D.fail;
    host.hidden = false;
  }

  /* ---------- 시작 ---------- */
  function run() {
    if (!window.Astro) { fail(); return; }
    var today = new Date();
    var sun = sunSign();
    var sig = keyOf(today) + (sun ? '|' + sun.id : '');
    var st = read();

    /* 같은 날 다시 열면 저장한 문장 그대로 (출생정보가 바뀌면 다시 계산) */
    if (st && st.d === keyOf(today) && st.b === sig && st.s1) {
      paint(st.s1, st.s2, st.s3, today, st.top);
      return;
    }

    var f;
    try { f = factsOf(today); } catch (e) { fail(); return; }

    /* 어제 — 저장값이 있으면 그것과, 없으면 어제 하늘을 같은 방식으로 계산해 비교합니다 */
    var y = new Date(today.getTime()); y.setDate(y.getDate() - 1);
    var prev = (st && st.days && st.days[keyOf(y)]) || null;
    if (!prev) { try { prev = factsOf(y); } catch (e) { prev = null; } }
    if (!prev) { fail(); return; }

    var s1 = factSentence(f);
    var s2 = readingSentence(f);
    var s3 = diffSentence(f, prev);
    var top = f.phase.ko + ' · ' + (D.moon[f.moon.sign] || { ko: f.moon.signKo }).ko;

    var days = (st && st.days) || {};
    days[f.d] = f;
    var keys = Object.keys(days).sort();
    while (keys.length > KEEP_DAYS) { delete days[keys.shift()]; }
    write({ d: f.d, b: sig, s1: s1, s2: s2, s3: s3, top: top, days: days });

    paint(s1, s2, s3, today, top);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
