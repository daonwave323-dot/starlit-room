/*!
 * astro.js — 출생차트 계산 엔진 (별빛 서재)
 * 의존성 없음(외부 CDN·라이브러리 0). 브라우저 <script> 또는 CommonJS/AMD 로 쓸 수 있다.
 *
 * 행성  : VSOP87D 축약판 (Bretagnon & Francou 1988, IMCCE) — 황도·춘분점 of date
 * 명왕성: Goffin 1989 / Meeus 37장 43항 (J2000 황도 → 세차 회전)
 * 달    : ELP-2000/82 축약(Meeus 47장 60+60항)
 * 영점  : IAU1980 장동 63항, Laskar 평균 황경사
 * 시각  : UT1≈UTC, ΔT 표(1850~2060) 보간 → TT
 * 하우스: 플라시두스(황도 위 근의 탐색), MC/ASC 는 겉보기 항성시 + 진황경사
 * 노드  : 기본은 진노드(트루 노드) = 달의 순간 궤도면과 황도면의 승교점,
 *         nodeType:'mean' 이면 평균 노드. 출생 시각 미상이면 정오(12:00) 차트.
 *
 * 자세한 방법·정확도·검증은 같은 폴더 README.md 참고.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else if (typeof define === 'function' && define.amd) define([], factory);
  else root.Astro = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* =====================================================================
   * 0. 상수·데이터
   * ===================================================================== */
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var J2000 = 2451545.0;
  var C_AUDAY = 173.1446327;        // 빛의 속도 (AU/일)
  var JD_1890 = 2411368.5;          // 1890-01-01T00:00Z (시간대 표의 원점)

  var SIGNS = [
    { key: 'aries', ko: '양자리', en: 'Aries', symbol: '♈', element: '불', mode: '활동' },
    { key: 'taurus', ko: '황소자리', en: 'Taurus', symbol: '♉', element: '흙', mode: '고정' },
    { key: 'gemini', ko: '쌍둥이자리', en: 'Gemini', symbol: '♊', element: '공기', mode: '변통' },
    { key: 'cancer', ko: '게자리', en: 'Cancer', symbol: '♋', element: '물', mode: '활동' },
    { key: 'leo', ko: '사자자리', en: 'Leo', symbol: '♌', element: '불', mode: '고정' },
    { key: 'virgo', ko: '처녀자리', en: 'Virgo', symbol: '♍', element: '흙', mode: '변통' },
    { key: 'libra', ko: '천칭자리', en: 'Libra', symbol: '♎', element: '공기', mode: '활동' },
    { key: 'scorpio', ko: '전갈자리', en: 'Scorpio', symbol: '♏', element: '물', mode: '고정' },
    { key: 'sagittarius', ko: '사수자리', en: 'Sagittarius', symbol: '♐', element: '불', mode: '변통' },
    { key: 'capricorn', ko: '염소자리', en: 'Capricorn', symbol: '♑', element: '흙', mode: '활동' },
    { key: 'aquarius', ko: '물병자리', en: 'Aquarius', symbol: '♒', element: '공기', mode: '고정' },
    { key: 'pisces', ko: '물고기자리', en: 'Pisces', symbol: '♓', element: '물', mode: '변통' }
  ];

  var BODIES = [
    { key: 'sun', ko: '태양', symbol: '☉', type: 'luminary' },
    { key: 'moon', ko: '달', symbol: '☾', type: 'luminary' },
    { key: 'mercury', ko: '수성', symbol: '☿', type: 'planet' },
    { key: 'venus', ko: '금성', symbol: '♀', type: 'planet' },
    { key: 'mars', ko: '화성', symbol: '♂', type: 'planet' },
    { key: 'jupiter', ko: '목성', symbol: '♃', type: 'planet' },
    { key: 'saturn', ko: '토성', symbol: '♄', type: 'planet' },
    { key: 'uranus', ko: '천왕성', symbol: '♅', type: 'planet' },
    { key: 'neptune', ko: '해왕성', symbol: '♆', type: 'planet' },
    { key: 'pluto', ko: '명왕성', symbol: '♇', type: 'planet' }
  ];

  var DATA = /*@DATA@*/;

  /* =====================================================================
   * 1. 작은 수학 도구
   * ===================================================================== */
  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }
  function wrap180(x) { x = norm360(x); return x > 180 ? x - 360 : x; }
  function sind(x) { return Math.sin(x * D2R); }
  function cosd(x) { return Math.cos(x * D2R); }
  function asind(x) { return Math.asin(Math.max(-1, Math.min(1, x))) * R2D; }
  function atan2d(y, x) { return Math.atan2(y, x) * R2D; }

  /* =====================================================================
   * 2. 율리우스일
   * ===================================================================== */
  /** 율리우스일(UT). 시각은 시·분·초 실수. 달력은 그레고리력 기준(1582-10-15 이후). */
  function julianDay(y, m, d, hh, mm, ss) {
    hh = hh || 0; mm = mm || 0; ss = ss || 0;
    var day = d + (hh + mm / 60 + ss / 3600) / 24;
    var yy = y, mm2 = m;
    if (mm2 <= 2) { yy -= 1; mm2 += 12; }
    var a = Math.floor(yy / 100), b = 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (yy + 4716)) + Math.floor(30.6001 * (mm2 + 1)) + day + b - 1524.5;
  }

  /** 율리우스일 → {y,m,d,h,mi,s} (UT) */
  function jdToDate(jd) {
    var z = Math.floor(jd + 0.5), f = jd + 0.5 - z;
    var a = z;
    if (z >= 2299161) {
      var alpha = Math.floor((z - 1867216.25) / 36524.25);
      a = z + 1 + alpha - Math.floor(alpha / 4);
    }
    var b = a + 1524, c = Math.floor((b - 122.1) / 365.25);
    var dd = Math.floor(365.25 * c), e = Math.floor((b - dd) / 30.6001);
    var day = b - dd - Math.floor(30.6001 * e) + f;
    var month = e < 14 ? e - 1 : e - 13;
    var year = month > 2 ? c - 4716 : c - 4715;
    var di = Math.floor(day);
    var frac = (day - di) * 24;
    var hh = Math.floor(frac), mi = Math.floor((frac - hh) * 60);
    var ss = Math.round(((frac - hh) * 60 - mi) * 60);
    if (ss >= 60) { ss -= 60; mi += 1; }
    if (mi >= 60) { mi -= 60; hh += 1; }
    return { y: year, m: month, d: di, h: hh, mi: mi, s: ss };
  }

  function decimalYear(jd) {
    var d = jdToDate(jd);
    var y0 = julianDay(d.y, 1, 1), y1 = julianDay(d.y + 1, 1, 1);
    return d.y + (jd - y0) / (y1 - y0);
  }

  /* =====================================================================
   * 3. 시간대 (IANA tzdata 에서 뽑은 전이표)
   * ===================================================================== */
  /** 해당 UT 시각의 UTC 오프셋(초). IANA tzdata 전이표에서 찾는다. */
  function zoneOffsetSeconds(zone, jdUT) {
    var tab = DATA.tz[zone];
    if (!tab) return null;
    var x = (jdUT - JD_1890) * 1440;      // 표의 시각 키는 '분' 단위
    var lo = 0, hi = tab.length - 1;
    if (x < tab[0][0]) return tab[0][1];
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (tab[mid][0] <= x) lo = mid; else hi = mid - 1;
    }
    return tab[lo][1];
  }

  /**
   * 지역시각 → UT 율리우스일.
   * @param {string|object} zone  'Asia/Seoul' | {utcOffsetMinutes:n} | 'LMT'
   * @param {number} lon          'LMT' 일 때 경도(동경 +)
   * @return {{jd:number, offsetMinutes:number, warnings:string[]}}
   */
  function localToUTC(zone, y, m, d, hh, mi, ss, lon) {
    var warnings = [];
    if (zone === 'LMT') {
      var offLmtSec = (lon || 0) * 240;    // 지방평균태양시 = 경도 1°당 4분
      return { jd: julianDay(y, m, d, hh, mi, ss) - offLmtSec / 86400, offsetSeconds: offLmtSec, warnings: warnings };
    }
    if (zone && typeof zone === 'object' && typeof zone.utcOffsetMinutes === 'number') {
      var offSec = zone.utcOffsetMinutes * 60;
      return { jd: julianDay(y, m, d, hh, mi, ss) - offSec / 86400, offsetSeconds: offSec, warnings: warnings };
    }
    var base = julianDay(y, m, d, hh, mi, ss);
    var cands = [zoneOffsetSeconds(zone, base - 1.5), zoneOffsetSeconds(zone, base), zoneOffsetSeconds(zone, base + 1.5)];
    var uniq = [];
    for (var i = 0; i < cands.length; i++) {
      if (cands[i] === null) return { jd: base, offsetSeconds: 0, warnings: ['unknown_zone'] };
      if (uniq.indexOf(cands[i]) < 0) uniq.push(cands[i]);
    }
    uniq.sort(function (a, b) { return b - a; });   // 큰 값(서머타임) 먼저
    var ok = null;
    for (var k = 0; k < uniq.length; k++) {
      var jdTry = base - uniq[k] / 86400;
      if (zoneOffsetSeconds(zone, jdTry) === uniq[k]) { ok = { jd: jdTry, off: uniq[k] }; break; }
    }
    if (!ok) {
      // 존재하지 않는 지역시각(서머타임 시작 직후). 직전 오프셋으로 계산하고 경고.
      var before = zoneOffsetSeconds(zone, base - 1.5);
      warnings.push('nonexistent_local_time');
      return { jd: base - before / 86400, offsetSeconds: before, warnings: warnings };
    }
    return { jd: ok.jd, offsetSeconds: ok.off, warnings: warnings };
  }

  function utcToLocal(zone, jdUT) {
    var off = zoneOffsetSeconds(zone, jdUT);
    if (off === null) return null;
    return jdToDate(jdUT + off / 86400);
  }

  /* =====================================================================
   * 4. ΔT (TT - UT1)
   * ===================================================================== */
  function deltaTSeconds(jdUT) {
    var v = DATA.deltaT.values, s = DATA.deltaT.start;
    var y = decimalYear(jdUT);
    var idx = y - s;
    if (idx <= 0) return v[0] + idx * (v[1] - v[0]);
    if (idx >= v.length - 1) {
      var n = v.length - 1;
      var slope = (v[n] - v[n - 1]) / 5;      // 마지막 5년 평균 기울기
      return v[n] + (idx - n) * Math.max(0.2, slope);
    }
    var i = Math.floor(idx), f = idx - i;
    return v[i] + f * (v[i + 1] - v[i]);
  }

  /* =====================================================================
   * 5. VSOP87D (축약, 스케일 정수)
   * ===================================================================== */
  function vsopSum(planet, key, T, Tp) {
    var powers = DATA.vsop[planet][key];
    if (!powers) return 0;
    var total = 0;
    for (var i = 0; i < powers.length; i++) {
      var pw = powers[i][0], arr = powers[i][1], s = 0;
      for (var j = 0; j < arr.length; j += 3) {
        s += arr[j] * Math.cos(arr[j + 1] * 1e-7 + arr[j + 2] * 1e-6 * T);
      }
      total += s * Tp[pw];
    }
    return total * 1e-7;
  }

  /** 태양중심 황도(황경 rad, 황위 rad, 거리 AU) — 날짜의 황도·춘분점 */
  function helio(planet, jdTT) {
    var T = (jdTT - J2000) / 365250;              // 율리우스 천년
    var Tp = [1, T, T * T, T * T * T, T * T * T * T, T * T * T * T * T];
    return {
      L: norm360(vsopSum(planet, 'l', T, Tp) * R2D),
      B: vsopSum(planet, 'b', T, Tp) * R2D,
      R: vsopSum(planet, 'r', T, Tp)
    };
  }

  function helioXYZ(planet, jdTT) {
    var h = helio(planet, jdTT);
    var cb = cosd(h.B);
    return [h.R * cb * cosd(h.L), h.R * cb * sind(h.L), h.R * sind(h.B)];
  }

  /* ---- 명왕성 (Meeus 37장, J2000 황도 → 날짜 황도) ---- */
  function plutoHelioJ2000(jdTT) {
    var t = (jdTT - J2000) / 36525;
    var J = (34.35 + 3034.9057 * t) * D2R;
    var S = (50.08 + 1222.1138 * t) * D2R;
    var P = (238.96 + 144.9600 * t) * D2R;
    var sl = 0, sb = 0, sr = 0, tab = DATA.pluto;
    for (var i = 0; i < tab.length; i++) {
      var t9 = tab[i];
      var a = t9[0] * J + t9[1] * S + t9[2] * P;
      var sa = Math.sin(a), ca = Math.cos(a);
      sl += t9[3] * sa + t9[4] * ca;
      sb += t9[5] * sa + t9[6] * ca;
      sr += t9[7] * sa + t9[8] * ca;
    }
    return {
      L: norm360(238.958116 + 144.9600 * t + sl * 1e-6),
      B: -3.908239 + sb * 1e-6,
      R: 40.7241346 + sr * 1e-7
    };
  }

  function precessJ2000ToDate(L, B, jdTT) {
    // J2000 황도 → J2000 적도
    var eps0 = 23.4392911;
    var alpha = atan2d(sind(L) * cosd(eps0) - Math.tan(B * D2R) * sind(eps0), cosd(L));
    var delta = asind(sind(B) * cosd(eps0) + cosd(B) * sind(eps0) * sind(L));
    // IAU 1976 세차 (Meeus 21.2)
    var T = (jdTT - J2000) / 36525;
    var zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T * T * T) / 3600;
    var z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T * T * T) / 3600;
    var th = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T * T * T) / 3600;
    var A = cosd(delta) * sind(alpha + zeta);
    var Bm = cosd(th) * cosd(delta) * cosd(alpha + zeta) - sind(th) * sind(delta);
    var Cc = sind(th) * cosd(delta) * cosd(alpha + zeta) + cosd(th) * sind(delta);
    var alpha2 = norm360(atan2d(A, Bm) + z);
    var delta2 = asind(Cc);
    // 날짜 적도 → 날짜 황도(평균)
    var eps = meanObliquity(jdTT);
    var cl = atan2d(sind(alpha2) * cosd(eps) + Math.tan(delta2 * D2R) * sind(eps), cosd(alpha2));
    var cb = asind(sind(delta2) * cosd(eps) - cosd(delta2) * sind(eps) * sind(alpha2));
    return { L: norm360(cl), B: cb, R: null };
  }

  /* =====================================================================
   * 6. 달 (ELP-2000/82 축약, Meeus 47장)
   * ===================================================================== */
  function moonGeo(jdTT) {
    var t = (jdTT - J2000) / 36525, t2 = t * t, t3 = t2 * t, t4 = t3 * t;
    var lp = 218.3164477 + 481267.88123421 * t - 0.0015786 * t2 + t3 / 538841 - t4 / 65194000;
    var D = 297.8501921 + 445267.1114034 * t - 0.0018819 * t2 + t3 / 545868 - t4 / 113065000;
    var M = 357.5291092 + 35999.0502909 * t - 0.0001536 * t2 + t3 / 24490000;
    var Mp = 134.9633964 + 477198.8675055 * t + 0.0087414 * t2 + t3 / 69699 - t4 / 14712000;
    var F = 93.2720950 + 483202.0175233 * t - 0.0036539 * t2 - t3 / 3526000 + t4 / 863310000;
    var A1 = 119.75 + 131.849 * t, A2 = 53.09 + 479264.290 * t, A3 = 313.45 + 481266.484 * t;
    var E = 1 - 0.002516 * t - 0.0000074 * t2, E2 = E * E;
    var dr = D * D2R, mr = M * D2R, mpr = Mp * D2R, fr = F * D2R;
    var sl = 0, sr = 0, sb = 0, i, r, arg, ef;
    var A = DATA.moonA, Bt = DATA.moonB;
    for (i = 0; i < A.length; i++) {
      r = A[i];
      arg = r[0] * dr + r[1] * mr + r[2] * mpr + r[3] * fr;
      ef = r[1] === 0 ? 1 : (r[1] === 1 || r[1] === -1 ? E : E2);
      sl += r[4] * ef * Math.sin(arg);
      sr += r[5] * ef * Math.cos(arg);
    }
    for (i = 0; i < Bt.length; i++) {
      r = Bt[i];
      arg = r[0] * dr + r[1] * mr + r[2] * mpr + r[3] * fr;
      ef = r[1] === 0 ? 1 : (r[1] === 1 || r[1] === -1 ? E : E2);
      sb += r[4] * ef * Math.sin(arg);
    }
    sl += 3958 * Math.sin(A1 * D2R) + 1962 * Math.sin(lp * D2R - fr) + 318 * Math.sin(A2 * D2R);
    sb += -2235 * Math.sin(lp * D2R) + 382 * Math.sin(A3 * D2R)
      + 175 * Math.sin(A1 * D2R - fr) + 175 * Math.sin(A1 * D2R + fr)
      + 127 * Math.sin(lp * D2R - mpr) - 115 * Math.sin(lp * D2R + mpr);
    return { L: norm360(lp + sl * 1e-6), B: sb * 1e-6, R: (385000.56 + sr * 0.001) / 149597870.7 };
  }

  /* =====================================================================
   * 7. 장동·황경사·항성시
   * ===================================================================== */
  function nutation(jdTT) {
    var T = (jdTT - J2000) / 36525;
    var D = 297.85036 + 445267.111480 * T - 0.0019142 * T * T + T * T * T / 189474;
    var M = 357.52772 + 35999.050340 * T - 0.0001603 * T * T - T * T * T / 300000;
    var Mp = 134.96298 + 477198.867398 * T + 0.0086972 * T * T + T * T * T / 56250;
    var F = 93.27191 + 483202.017538 * T - 0.0036825 * T * T + T * T * T / 327270;
    var Om = 125.04452 - 1934.136261 * T + 0.0020708 * T * T + T * T * T / 450000;
    var dr = D * D2R, mr = M * D2R, mpr = Mp * D2R, fr = F * D2R, or = Om * D2R;
    var dpsi = 0, deps = 0, tab = DATA.nut;
    for (var i = 0; i < tab.length; i++) {
      var r = tab[i];
      var arg = r[0] * dr + r[1] * mr + r[2] * mpr + r[3] * fr + r[4] * or;
      dpsi += (r[5] + r[6] * T) * Math.sin(arg);
      deps += (r[7] + r[8] * T) * Math.cos(arg);
    }
    return { dpsi: dpsi * 1e-4 / 3600, deps: deps * 1e-4 / 3600 };  // 도
  }

  function meanObliquity(jdTT) {
    var u = (jdTT - J2000) / 36525 / 100, u2 = u * u, u3 = u2 * u;
    var e = 84381.448 - 4680.93 * u - 1.55 * u2 + 1999.25 * u2 * u - 51.38 * u2 * u2
      + u2 * u3 * (-249.67 - 39.05 * u + 7.12 * u2 + 27.87 * u3 + 5.79 * u2 * u2 + 2.45 * u2 * u3);
    return e / 3600;
  }

  function gmst(jdUT) {
    var T = (jdUT - J2000) / 36525;
    return norm360(280.46061837 + 360.98564736629 * (jdUT - J2000)
      + 0.000387933 * T * T - T * T * T / 38710000);
  }

  /* =====================================================================
   * 8. 행성 겉보기 지심 황경
   * ===================================================================== */
  function xyzOf(L, B, R) {
    var cb = cosd(B);
    return [R * cb * cosd(L), R * cb * sind(L), R * sind(B)];
  }

  function helioOf(key, jdTT) {
    if (key === 'sun') return [0, 0, 0];
    if (key === 'pluto') {
      var h = plutoHelioJ2000(jdTT);
      var p = precessJ2000ToDate(h.L, h.B, jdTT);
      return xyzOf(p.L, p.B, h.R);
    }
    return helioXYZ(key, jdTT);
  }

  /* 지구 위치·속도 캐시 (같은 시각에 행성 10개를 연달아 계산하므로 한 칸 캐시로 충분) */
  var earthCache = { jd: null, pos: null, vel: null };
  function earthState(jdTT) {
    if (earthCache.jd === jdTT) return earthCache;
    var p = helioXYZ('earth', jdTT);
    var p1 = helioXYZ('earth', jdTT - 0.5), p2 = helioXYZ('earth', jdTT + 0.5);
    earthCache = { jd: jdTT, pos: p, vel: [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]] };
    return earthCache;
  }

  /** 겉보기 지심 황경·황위(도) + 거리(AU). 빛의 시간 1회 반복 + 연주광행차. */
  function apparentGeo(key, jdTT, nut) {
    var dpsi = nut.dpsi;
    if (key === 'moon') {
      var m = moonGeo(jdTT);
      return { lon: norm360(m.L + dpsi), lat: m.B, dist: m.R };
    }
    var e = earthState(jdTT);
    var p0 = helioOf(key, jdTT);
    var dx0 = p0[0] - e.pos[0], dy0 = p0[1] - e.pos[1], dz0 = p0[2] - e.pos[2];
    var d0 = Math.sqrt(dx0 * dx0 + dy0 * dy0 + dz0 * dz0);
    var p = helioOf(key, jdTT - d0 / C_AUDAY);     // 빛이 떠난 시각의 행성
    var dx = p[0] - e.pos[0], dy = p[1] - e.pos[1], dz = p[2] - e.pos[2];
    var r = Math.sqrt(dx * dx + dy * dy + dz * dz);
    var ux = dx / r + e.vel[0] / C_AUDAY, uy = dy / r + e.vel[1] / C_AUDAY, uz = dz / r + e.vel[2] / C_AUDAY;
    var r2 = Math.sqrt(ux * ux + uy * uy + uz * uz);
    ux /= r2; uy /= r2; uz /= r2;
    return {
      lon: norm360(atan2d(uy, ux) + dpsi),
      lat: asind(uz),
      dist: r2
    };
  }

  /* =====================================================================
   * 9. 하우스 (플라시두스)
   * ===================================================================== */
  function riseSetArc(lon, eps, phi) {
    var dec = asind(sind(eps) * sind(lon));
    var t = -Math.tan(phi * D2R) * Math.tan(dec * D2R);
    if (t <= -1 || t >= 1) return null;
    return Math.acos(t) * R2D;               // 반일주호(도)
  }

  function placidus(ramc, eps, phi) {
    var mc = norm360(atan2d(sind(ramc), cosd(ramc) * cosd(eps)));

    // 동쪽 시간각 0..360 (MC=0, 상승점=반일주호). 구간 안에서 단조증가.
    function eastHA(lon) {
      var alpha = norm360(atan2d(sind(lon) * cosd(eps), cosd(lon)));
      return norm360(alpha - ramc);
    }
    function solve(lo, hi, frac) {
      // 구간 끝은 정의상 f=0(MC·ASC)이거나 norm360의 불연속점(IC)이므로 살짝 안쪽에서 시작한다.
      if (hi <= lo) hi += 360;          // 360° 를 넘어가는 구간
      var d = 1e-4;
      if (hi - lo < 4 * d) return null;
      var a = lo + d, b = hi - d;
      var f = function (L) {
        var s = riseSetArc(norm360(L), eps, phi);
        if (s === null) return null;
        var v = frac(s);
        if (v === null) return null;
        return eastHA(norm360(L)) - v;
      };
      var flo = f(a), fhi = f(b);
      if (flo === null || fhi === null || (flo > 0) === (fhi > 0)) return null;
      for (var i = 0; i < 60; i++) {
        var mid = (a + b) / 2, fm = f(mid);
        if (fm === null) return null;
        if ((fm > 0) === (flo > 0)) { a = mid; flo = fm; } else { b = mid; }
      }
      return norm360((a + b) / 2);
    }

    var ic = norm360(mc + 180);
    var asc = solve(mc, mc + 180, function (s) { return s; });
    if (asc === null) return null;
    var span = norm360(asc - mc);
    var c11 = solve(mc, asc, function (s) { return s / 3; });
    var c12 = solve(mc, asc, function (s) { return 2 * s / 3; });
    var span2 = norm360(ic - asc);
    var f2 = function (s) { return s + (180 - s) / 3; };
    var f3 = function (s) { return s + 2 * (180 - s) / 3; };
    var c2 = solve(asc, asc + span2, f2);
    var c3 = solve(asc, asc + span2, f3);
    if (c11 === null || c12 === null || c2 === null || c3 === null) return null;
    return {
      mc: mc, asc: asc,
      cusps: [asc, c2, c3, ic, norm360(c11 + 180), norm360(c12 + 180),
        norm360(asc + 180), norm360(c2 + 180), norm360(c3 + 180), mc, c11, c12],
      ramc: ramc
    };
  }

  /** 지평좌표(고도) — 하우스 검산용 */
  function altitude(lon, lat, ramc, eps, phi) {
    var alpha = norm360(atan2d(sind(lon) * cosd(eps), cosd(lon)));
    var dec = asind(sind(eps) * sind(lon));
    var H = wrap180(ramc - alpha) * D2R;
    return asind(sind(phi) * sind(dec) + cosd(phi) * cosd(dec) * Math.cos(H));
  }

  /* =====================================================================
   * 10. 별자리·포맷
   * ===================================================================== */
  function signIndex(lon) { return Math.floor(norm360(lon) / 30) % 12; }
  function position(lon) {
    lon = norm360(lon);
    var si = signIndex(lon), deg = lon - si * 30;
    var d = Math.floor(deg), mf = (deg - d) * 60, m = Math.floor(mf), s = Math.round((mf - m) * 60);
    if (s === 60) { s = 0; m += 1; }
    if (m === 60) { m = 0; d += 1; }
    return {
      lon: lon, signIndex: si, sign: SIGNS[si].key, signKo: SIGNS[si].ko,
      signSymbol: SIGNS[si].symbol, deg: d, min: m, sec: s,
      degInSign: deg, text: d + '°' + (m < 10 ? '0' : '') + m + "' " + SIGNS[si].ko
    };
  }

  /* =====================================================================
   * 11. 각도(aspects)
   * ===================================================================== */
  var ASPECTS = [
    { key: 'conjunction', ko: '합', angle: 0, type: 'major' },
    { key: 'sextile', ko: '육분', angle: 60, type: 'major' },
    { key: 'square', ko: '사각', angle: 90, type: 'major' },
    { key: 'trine', ko: '삼분', angle: 120, type: 'major' },
    { key: 'opposition', ko: '대립', angle: 180, type: 'major' }
  ];
  var DEFAULT_ORBS = {
    conjunction: { lum: 8, other: 6 },
    sextile: { lum: 5, other: 4 },
    square: { lum: 6, other: 5 },
    trine: { lum: 7, other: 6 },
    opposition: { lum: 8, other: 6 }
  };

  function computeAspects(points, opts) {
    var orbs = (opts && opts.orbs) || DEFAULT_ORBS;
    var list = points.filter(function (p) { return p && typeof p.lon === 'number'; });
    var out = [];
    for (var i = 0; i < list.length; i++) {
      for (var j = i + 1; j < list.length; j++) {
        var a = list[i], b = list[j];
        var sep = Math.abs(wrap180(a.lon - b.lon));
        for (var k = 0; k < ASPECTS.length; k++) {
          var asp = ASPECTS[k];
          var lum = (a.type === 'luminary' || b.type === 'luminary' || a.type === 'angle' || b.type === 'angle');
          var allow = orbs[asp.key][lum ? 'lum' : 'other'];
          var orb = sep - asp.angle;
          if (Math.abs(orb) <= allow) {
            var sepLater = Math.abs(wrap180((a.lon + (a.speed || 0) * 0.1) - (b.lon + (b.speed || 0) * 0.1)));
            out.push({
              a: a.key, b: b.key, type: asp.key, ko: asp.ko, angle: asp.angle,
              orb: Math.round(orb * 1e4) / 1e4, orbAbs: Math.round(Math.abs(orb) * 1e4) / 1e4,
              applying: Math.abs(sepLater - asp.angle) < Math.abs(orb)
            });
          }
        }
      }
    }
    out.sort(function (x, y) { return x.orbAbs - y.orbAbs; });
    return out;
  }

  /* =====================================================================
   * 12. 메인: 출생차트
   * ===================================================================== */
  /**
   * @param {object} input
   *   y,m,d         필수 (연,월,일)
   *   h,mi,s        출생 시각(지역시). 시간을 모르면 timeKnown:false → 정오(12:00) 차트
   *   timeKnown     false 면 정오 12:00 으로 행성·노드를 계산하고 상승궁·MC·하우스는 비운다
   *   nodeType      'true'(기본, 진노드) | 'mean'(평균 노드)
   *   city          도시 키('seoul' …) — lat/lon/zone 을 채운다
   *   lat, lon      위도·경도(동경 +). city 보다 우선
   *   zone          'Asia/Seoul' | {utcOffsetMinutes:n} | 'LMT' (기본: city의 zone)
   */
  function computeChart(input) {
    var inp = input || {};
    var warnings = [];
    var city = inp.city ? cityByKey(inp.city) : null;
    var lat = typeof inp.lat === 'number' ? inp.lat : (city ? city.lat : null);
    var lon = typeof inp.lon === 'number' ? inp.lon : (city ? city.lon : null);
    var zone = inp.zone !== undefined ? inp.zone : (city ? city.zone : 'Asia/Seoul');
    var timeKnown = inp.timeKnown !== false && inp.h !== null && inp.h !== undefined;

    if (lat === null || lon === null) warnings.push('no_coordinates');
    if (typeof inp.y !== 'number' || typeof inp.m !== 'number' || typeof inp.d !== 'number') {
      return { ok: false, error: 'invalid_date', warnings: warnings };
    }

    var hh = timeKnown ? (inp.h || 0) : 12;   // 시각 미상 → 정오 차트(지침서 기준)
    var mi = timeKnown ? (inp.mi || 0) : 0;
    var ss = timeKnown ? (inp.s || 0) : 0;

    if (inp.y < 1800 || inp.y > 2200) warnings.push('out_of_vsop_range');
    if (inp.y < 1885 || inp.y > 2099) warnings.push('pluto_extrapolated');

    var conv = localToUTC(zone, inp.y, inp.m, inp.d, hh, mi, ss, lon || 0);
    warnings = warnings.concat(conv.warnings);
    var jdUT = conv.jd;
    var dT = deltaTSeconds(jdUT);
    var jdTT = jdUT + dT / 86400;
    var nut = nutation(jdTT);
    var nutM = nutation(jdTT - 0.5), nutP = nutation(jdTT + 0.5);
    var epsMean = meanObliquity(jdTT);
    var epsTrue = epsMean + nut.deps;

    var bodies = [];
    var i, k;
    // 세 시각(전·현재·후)을 바깥 루프로 두어 지구 위치 캐시를 재사용한다.
    var times = [jdTT - 0.5, jdTT, jdTT + 0.5];
    var nuts = [nutM, nut, nutP];
    var geo = [];
    for (k = 0; k < 3; k++) {
      geo[k] = [];
      for (i = 0; i < BODIES.length; i++) geo[k][i] = apparentGeo(BODIES[i].key, times[k], nuts[k]);
    }
    for (i = 0; i < BODIES.length; i++) {
      var meta = BODIES[i];
      var g = geo[1][i];
      var speed = wrap180(geo[2][i].lon - geo[0][i].lon);   // 도/일
      var pos = position(g.lon);
      bodies.push({
        key: meta.key, ko: meta.ko, symbol: meta.symbol, type: meta.type,
        lon: pos.lon, lat: g.lat, dist: g.dist, speed: speed,
        retrograde: speed < 0, sign: pos.sign, signKo: pos.signKo,
        signSymbol: pos.signSymbol, signIndex: pos.signIndex,
        deg: pos.deg, min: pos.min, degInSign: pos.degInSign, text: pos.text,
        house: null
      });
    }

    // 달의 노드 — 기본은 진노드(트루 노드). nodeType:'mean' 이면 평균 노드.
    var nodeType = inp.nodeType === 'mean' ? 'mean' : 'true';
    var nodeMeanLon = nodeType === 'mean' ? meanNode(jdTT) : trueNode(jdTT);
    var nodeStep = nodeType === 'mean' ? -0.0529 : wrap180(trueNode(jdTT + 0.5) - trueNode(jdTT - 0.5));
    var nodeLon = norm360(nodeMeanLon + nut.dpsi);   // 행성과 같이 겉보기(장동 반영)
    var nodePos = position(nodeLon);
    var node = {
      key: nodeType === 'mean' ? 'meanNode' : 'trueNode',
      ko: nodeType === 'mean' ? '달의 노드(평균)' : '달의 노드(트루)',
      symbol: '☊', type: 'point',
      lon: nodePos.lon, sign: nodePos.sign, signKo: nodePos.signKo, signSymbol: nodePos.signSymbol,
      signIndex: nodePos.signIndex, deg: nodePos.deg, min: nodePos.min, text: nodePos.text,
      speed: nodeStep, retrograde: nodeStep < 0, house: null
    };

    var angles = null, houses = null;
    if (timeKnown && lat !== null && lon !== null && Math.abs(lat) < 89.9) {
      var ramc = norm360(gmst(jdUT) + lon + nut.dpsi * cosd(epsTrue));
      var ph = placidus(ramc, epsTrue, lat);
      if (ph) {
        var ascPos = position(ph.asc), mcPos = position(ph.mc);
        var dscPos = position(ph.asc + 180), icPos = position(ph.mc + 180);
        angles = {
          asc: merge({ key: 'asc', ko: '상승궁', type: 'angle', symbol: 'ASC' }, ascPos),
          mc: merge({ key: 'mc', ko: '천정(MC)', type: 'angle', symbol: 'MC' }, mcPos),
          dsc: merge({ key: 'dsc', ko: '하강궁', type: 'angle', symbol: 'DSC' }, dscPos),
          ic: merge({ key: 'ic', ko: '천저(IC)', type: 'angle', symbol: 'IC' }, icPos),
          ramc: ramc
        };
        houses = [];
        for (var n = 0; n < 12; n++) {
          var cp = position(ph.cusps[n]);
          houses.push({
            n: n + 1, cusp: cp.lon, sign: cp.sign, signKo: cp.signKo,
            signSymbol: cp.signSymbol, deg: cp.deg, min: cp.min, text: cp.text
          });
        }
        for (var b = 0; b < bodies.length; b++) bodies[b].house = houseOf(bodies[b].lon, ph.cusps);
        node.house = houseOf(node.lon, ph.cusps);
      } else {
        warnings.push('placidus_undefined');
      }
    } else if (!timeKnown) {
      warnings.push('time_unknown');   // 정오 차트로 계산했고 상승궁·하우스를 비웠다
    }

    var points = bodies.concat([node]);
    if (angles) points = points.concat([angles.asc, angles.mc]);
    var aspects = computeAspects(points, { orbs: inp.orbs });

    return {
      ok: true,
      timeKnown: timeKnown,
      birth: {
        local: { y: inp.y, m: inp.m, d: inp.d, h: hh, mi: mi, s: ss },
        zone: zone, offsetMinutes: conv.offsetSeconds / 60,
        dst: isDST(zone, jdUT, conv.offsetSeconds),
        utc: jdToDate(jdUT), utcText: utcText(jdUT),
        jdUT: jdUT, jdTT: jdTT, deltaT: dT,
        lat: lat, lon: lon, city: city ? city.key : null,
        assumedNoon: !timeKnown
      },
      planets: bodies,
      node: node,
      angles: angles,
      houses: houses,
      aspects: aspects,
      meta: {
        engine: 'tararin-astro 1.0', method: 'VSOP87D+ELP82+IAU1980',
        nutation: nut, obliquity: { mean: epsMean, true: epsTrue },
        warnings: warnings
      },
      warnings: warnings
    };
  }

  function merge(a, b) {
    for (var k in b) { if (Object.prototype.hasOwnProperty.call(b, k)) a[k] = b[k]; }
    return a;
  }

  /** 서머타임 여부: 앞뒤 6개월 오프셋보다 1시간 가까이 크면 서머타임으로 본다.
   *  (연중 최소 오프셋과만 비교하면 표준시가 바뀌는 해의 경계일 — 1954-03-20, 1961-08-10 이후 —
   *   를 서머타임으로 잘못 표시한다.) */
  function isDST(zone, jdUT, offSec) {
    if (typeof zone !== 'string' || !DATA.tz[zone]) return false;
    var before = zoneOffsetSeconds(zone, jdUT - 183);
    var after = zoneOffsetSeconds(zone, jdUT + 183);
    if (before === null || after === null) return false;
    return offSec > before + 1800 && offSec > after + 1800;
  }

  function houseOf(lon, cusps) {
    for (var i = 0; i < 12; i++) {
      var a = cusps[i], b = cusps[(i + 1) % 12];
      var span = norm360(b - a), rel = norm360(lon - a);
      if (rel < span) return i + 1;
    }
    return 12;
  }

  function utcText(jd) {
    var d = jdToDate(jd);
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return d.y + '-' + p(d.m) + '-' + p(d.d) + ' ' + p(d.h) + ':' + p(d.mi) + ':' + p(d.s) + ' UT';
  }

  function meanNode(jdTT) {
    var T = (jdTT - J2000) / 36525;
    return norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T
      + T * T * T / 467441 - T * T * T * T / 60616000);
  }

  /** 달의 지심 황도 직교좌표(AU) — 진노드 계산용(장동 없음: 평균 황도계). */
  function moonVec(jdTT) {
    var m = moonGeo(jdTT);
    var cb = cosd(m.B);
    return [m.R * cb * cosd(m.L), m.R * cb * sind(m.L), m.R * sind(m.B)];
  }

  /** 진노드(트루 노드) — 달의 순간 궤도면과 황도면이 만나는 승교점의 황경.
   *  위치 r(중심)과 속도 v = dr/dt(5점 중심차분, O(h⁴))로 h = r × v 를 만들고
   *  Ω = atan2(h_x, −h_y) 로 읽는다. 궤도 경사가 5° 남짓이라 황경·황위를 따로 다루는
   *  것보다 직교좌표 외적이 안정적이다. 반환값은 날짜 평균황도 기준 → 화면에는 +Δψ. */
  function trueNode(jdTT, h) {
    h = h || 0.05;                     // 0.05일 = 1.2시간
    var a = moonVec(jdTT - 2 * h), b = moonVec(jdTT - h);
    var c = moonVec(jdTT + h), d = moonVec(jdTT + 2 * h), r = moonVec(jdTT);
    var f = 1 / (12 * h);
    var vx = (a[0] - 8 * b[0] + 8 * c[0] - d[0]) * f;
    var vy = (a[1] - 8 * b[1] + 8 * c[1] - d[1]) * f;
    var vz = (a[2] - 8 * b[2] + 8 * c[2] - d[2]) * f;
    var hx = r[1] * vz - r[2] * vy, hy = r[2] * vx - r[0] * vz;
    return norm360(atan2d(hx, -hy));
  }

  function cityByKey(key) {
    var tab = DATA.cities;
    for (var i = 0; i < tab.length; i++) {
      if (tab[i][0] === key) {
        return { key: tab[i][0], ko: tab[i][1], country: tab[i][2], lat: tab[i][3], lon: tab[i][4], zone: tab[i][5] };
      }
    }
    return null;
  }

  /* =====================================================================
   * 13. 공개 API
   * ===================================================================== */
  return {
    version: '1.0.0',
    SIGNS: SIGNS,
    BODIES: BODIES,
    ASPECTS: ASPECTS,
    DEFAULT_ORBS: DEFAULT_ORBS,
    CITIES: DATA.cities.map(function (c) {
      return { key: c[0], ko: c[1], country: c[2], lat: c[3], lon: c[4], zone: c[5] };
    }),
    ZONES: Object.keys(DATA.tz),
    computeChart: computeChart,
    position: position,
    signIndex: signIndex,
    julianDay: julianDay,
    jdToDate: jdToDate,
    deltaTSeconds: deltaTSeconds,
    // 저수준(트랜짓·검증용)
    gmst: gmst,
    nutation: nutation,
    meanObliquity: meanObliquity,
    meanNode: meanNode,
    trueNode: trueNode,
    apparentGeo: function (key, jdUT) {
      var jdTT = jdUT + deltaTSeconds(jdUT) / 86400;
      return apparentGeo(key, jdTT, nutation(jdTT));
    },
    houses: function (jdUT, lat, lon) {
      var jdTT = jdUT + deltaTSeconds(jdUT) / 86400;
      var nut = nutation(jdTT);
      var eps = meanObliquity(jdTT) + nut.deps;
      var ramc = norm360(gmst(jdUT) + lon + nut.dpsi * cosd(eps));
      var h = placidus(ramc, eps, lat);
      if (!h) return null;
      h.obliquity = eps; h.ramc = ramc;
      return h;
    },
    zoneOffsetMinutes: function (zone, jdUT) {
      var s = zoneOffsetSeconds(zone, jdUT);
      return s === null ? null : s / 60;
    },
    localToUTC: localToUTC,
    altitude: altitude
  };
}));
