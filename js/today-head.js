/* =========================================================
   오늘 머리글 — 날짜 · 달 위상 · 달 별자리 (2026-12-02)
   ---------------------------------------------------------
   머리글에 박혀 있던 날짜 문자열을 없애고, 이 파일이 브라우저에서
   오늘 값을 계산해 채웁니다.

   1) 날짜
      기기 시계를 한국 시간(Asia/Seoul)으로 읽어
        · 전체: 2026년 12월 2일 수요일   ([data-today])
        · 짧게: 12월 2일 수요일          ([data-today="short"])
      형식으로 씁니다. 사이트의 다른 시각 표기와 같이 KST 기준입니다.

   2) 달 위상과 달이 있는 별자리   ([data-today-sky])
      engine/astro.js 의 겉보기 황경(apparentGeo)으로 해·달 황경을 구해
        · 위상  = 달 황경 − 해 황경 (0° 삭 … 180° 보름 … 270° 하현 …)
        · 별자리 = 달 황경이 들어 있는 황도 12궁 (position().signKo)
      을 냅니다. 위상 이름의 경계값은 data/daily-lines.js 의 phase 표와
      같은 값을 씁니다(그 파일이 먼저 실려 있으면 그것을 그대로 읽습니다).
      js/wheel.js 는 쓰지 않습니다.

   3) astro.js 를 못 읽었을 때만
      아래 moonLonApprox/sunLonApprox 의 평균 황경 근사식(주요 항)으로
      대신 계산합니다. 이때 값은 실제와 0.03~0.3도 안팎 다를 수 있어
      별자리 경계·위상 경계에서 하루 차이가 날 수 있습니다. 정상 경로
      (astro.js 로드)에서는 쓰이지 않습니다.

   4) 하루가 지나면
      한국 시간 자정 직후에 다시 그립니다. 탭으로 돌아왔을 때도 날짜가
      바뀌었으면 다시 그립니다.
   ========================================================= */
(function () {
  'use strict';

  var WEEK = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  var SIGNS = ['양자리', '황소자리', '쌍둥이자리', '게자리', '사자자리', '처녀자리',
    '천칭자리', '전갈자리', '사수자리', '염소자리', '물병자리', '물고기자리'];
  /* data/daily-lines.js 의 phase 표와 같은 경계값 — 그 파일이 없을 때 쓰는 기본값 */
  var PHASES = [
    { max: 22.5, ko: '신월' },
    { max: 67.5, ko: '초승달' },
    { max: 112.5, ko: '상현달' },
    { max: 157.5, ko: '차오르는 달' },
    { max: 202.5, ko: '보름달' },
    { max: 247.5, ko: '기우는 달' },
    { max: 270, ko: '하현달' },
    { max: 337.5, ko: '하현달' },
    { max: 360, ko: '그믐달' }
  ];

  var timer = null;
  var shownKey = null;

  function pad(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }

  /* ---------- 한국 시간으로 오늘 읽기 ---------- */
  function kstNow(now) {
    var y, m, d, hh, mi, ss;
    try {
      var f = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
      });
      var parts = f.formatToParts(now), o = {};
      for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
      y = parseInt(o.year, 10); m = parseInt(o.month, 10); d = parseInt(o.day, 10);
      hh = parseInt(o.hour, 10) % 24; mi = parseInt(o.minute, 10); ss = parseInt(o.second, 10);
    } catch (e) {
      /* 아주 오래된 브라우저 — 기기 지역시각으로 대신합니다 */
      y = now.getFullYear(); m = now.getMonth() + 1; d = now.getDate();
      hh = now.getHours(); mi = now.getMinutes(); ss = now.getSeconds();
    }
    return {
      y: y, m: m, d: d, hh: hh, mi: mi, ss: ss,
      wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay(),
      key: y + '-' + pad(m) + '-' + pad(d)
    };
  }

  function dateText(p, short) {
    var tail = p.m + '월 ' + p.d + '일 ' + WEEK[p.wd];
    return short ? tail : (p.y + '년 ' + tail);
  }

  /* ---------- 달 (astro.js 가 없을 때만) 평균 황경 근사 ---------- */
  function approxLon(jd) {
    var T = (jd - 2451545.0) / 36525.0;
    var rad = Math.PI / 180;
    /* 해 — Meeus, Astronomical Algorithms 25.2 (겉보기 황경 근사) */
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var Ms = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Ms * rad)
      + (0.019993 - 0.000101 * T) * Math.sin(2 * Ms * rad)
      + 0.000289 * Math.sin(3 * Ms * rad);
    /* 달 — Meeus 47 (주요 항) */
    var Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
    var D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
    var Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
    var F = 93.2720950 + 483202.0175233 * T - 0.0036539 * T * T;
    var moonLon = Lp
      + 6.289 * Math.sin(Mp * rad)
      + 1.274 * Math.sin((2 * D - Mp) * rad)
      + 0.658 * Math.sin(2 * D * rad)
      + 0.214 * Math.sin(2 * Mp * rad)
      - 0.186 * Math.sin(Ms * rad)
      - 0.114 * Math.sin(2 * F * rad)
      + 0.059 * Math.sin((2 * D - 2 * Mp) * rad)
      + 0.057 * Math.sin((2 * D - Ms - Mp) * rad)
      + 0.053 * Math.sin((2 * D + Mp) * rad)
      + 0.046 * Math.sin((2 * D - Ms) * rad)
      + 0.041 * Math.sin((Ms - Mp) * rad)
      - 0.035 * Math.sin(D * rad)
      - 0.031 * Math.sin((Ms + Mp) * rad)
      - 0.015 * Math.sin((2 * F - 2 * D) * rad)
      + 0.011 * Math.sin((Mp - 4 * D) * rad);
    return { sun: norm360(L0 + C), moon: norm360(moonLon) };
  }

  /* ---------- 오늘의 달 ---------- */
  function skyOf(p) {
    var A = window.Astro, sunLon, moonLon, signKo, exact = false;
    if (A && typeof A.apparentGeo === 'function' && typeof A.position === 'function') {
      var jd = A.julianDay(p.y, p.m, p.d, p.hh, p.mi, p.ss) - 9 / 24; // KST → UT
      sunLon = A.apparentGeo('sun', jd).lon;
      moonLon = A.apparentGeo('moon', jd).lon;
      signKo = A.position(moonLon).signKo;
      exact = true;
    } else {
      var jdUT = 2440587.5 + Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mi, p.ss) / 86400000 - 9 / 24;
      var lon = approxLon(jdUT);
      sunLon = lon.sun; moonLon = lon.moon;
      signKo = SIGNS[Math.floor(norm360(moonLon) / 30) % 12];
    }
    var el = norm360(moonLon - sunLon);
    var table = (window.LUNA_DAILY && window.LUNA_DAILY.phase) || PHASES;
    var ko = table[table.length - 1].ko;
    for (var i = 0; i < table.length; i++) { if (el < table[i].max) { ko = table[i].ko; break; } }
    return { el: el, phase: ko, sign: signKo, sunLon: sunLon, moonLon: moonLon, exact: exact };
  }

  /* ---------- 화면 ---------- */
  function fill(sel, text) {
    var list = document.querySelectorAll(sel);
    for (var i = 0; i < list.length; i++) list[i].textContent = text;
    return list.length;
  }

  function paint() {
    var p = kstNow(new Date());
    var full = dateText(p, false), short = dateText(p, true);
    var all = document.querySelectorAll('[data-today]');
    for (var i = 0; i < all.length; i++) {
      all[i].textContent = all[i].getAttribute('data-today') === 'short' ? short : full;
    }
    /* 표시가 아직 없던 옛 머리글도 함께 맞춥니다 */
    if (!all.length) fill('#topToday', full);

    var s = null;
    try { s = skyOf(p); } catch (e) { s = null; }
    if (s) {
      var sky = s.phase + ' · ' + s.sign;
      if (!fill('[data-today-sky]', sky)) fill('#topSky', sky);
    }

    document.documentElement.setAttribute('data-today-key', p.key);
    shownKey = p.key;
    schedule(p);
  }

  /* 한국 시간 자정 직후에 다시 그리기 */
  function schedule(p) {
    if (timer) clearTimeout(timer);
    var next = Date.UTC(p.y, p.m - 1, p.d + 1, 0, 0, 3) - 9 * 3600 * 1000;
    var delay = next - Date.now();
    if (delay < 1000) delay = 1000;
    timer = setTimeout(paint, delay);
  }

  /* 탭으로 돌아왔을 때 날짜가 바뀌었으면 다시 그리기 */
  function check() {
    if (kstNow(new Date()).key !== shownKey) paint();
  }

  function start() {
    paint();
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') check();
    });
    window.addEventListener('focus', check);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
