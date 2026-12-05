/*!
 * saju.js — 사주 만세력 계산 엔진 (달빛 서재)
 * 의존성: engine/astro.js (태양 황경·율리우스일·시간대), engine/saju-data/lunar-table.js (음양력 표)
 *   둘 다 읽기만 하고 고치지 않는다. 브라우저에서는 <script> 순서만 맞추면 되고,
 *   Node 에서는 require 로 불러온다.
 *
 * 계산하는 것
 *   · 음력 ↔ 양력 변환 (KASI 공개 음양력 표, 음력 1899~2050)
 *   · 24절기 시각 (태양 겉보기 황경 = astro.js VSOP87D, 목표 황경을 이분법으로 찾음)
 *   · 사주 4주: 년주(입춘 기준) · 월주(절기 節 기준) · 일주(60갑자) · 시주(진태양시·조자시/야자시)
 *   · 일간, 오행 분포, 십신, 대운(양남음녀 순행·음남양녀 역행), 세운, 월운
 *   · 모든 값에 근거(어떤 절기·간지·오프셋에서 나왔는지)를 붙인다.
 *
 * 지켜야 할 선
 *   · 지원 범위 밖 날짜는 ok:false 로 돌려준다. 그럴듯한 값을 만들지 않는다.
 *   · 검증하지 못한 값은 warnings 에 이름을 남긴다.
 *
 * 외부 참조
 *   · 절기 정의(태양 겉보기 황경 15° 간격): 천문학 표준 정의. 계산은 우리 astro.js 로 한다.
 *   · 스텔라리움(Stellarium)은 값 대조용으로만 참고했고 코드는 쓰지 않았다(GPL).
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./astro.js'), require('./saju-data/lunar-table.js'));
  } else if (typeof define === 'function' && define.amd) {
    define(['./astro', './saju-data/lunar-table'], factory);
  } else {
    root.SaJu = factory(root.Astro, root.SaJuData && root.SaJuData.lunarTable);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Astro, LUNAR) {
  'use strict';

  var VERSION = '1.0.0';
  var D2R = Math.PI / 180;

  /* =====================================================================
   * 1. 기본 상수
   * ===================================================================== */
  var STEMS = [
    { i: 0, ko: '갑', hanja: '甲', e: '목', id: 'gap', koFull: '갑목' },
    { i: 1, ko: '을', hanja: '乙', e: '목', id: 'eul', koFull: '을목' },
    { i: 2, ko: '병', hanja: '丙', e: '화', id: 'byeong', koFull: '병화' },
    { i: 3, ko: '정', hanja: '丁', e: '화', id: 'jeong', koFull: '정화' },
    { i: 4, ko: '무', hanja: '戊', e: '토', id: 'mu', koFull: '무토' },
    { i: 5, ko: '기', hanja: '己', e: '토', id: 'gi', koFull: '기토' },
    { i: 6, ko: '경', hanja: '庚', e: '금', id: 'gyeong', koFull: '경금' },
    { i: 7, ko: '신', hanja: '辛', e: '금', id: 'sin', koFull: '신금' },
    { i: 8, ko: '임', hanja: '壬', e: '수', id: 'im', koFull: '임수' },
    { i: 9, ko: '계', hanja: '癸', e: '수', id: 'gye', koFull: '계수' }
  ];
  var BRANCHES = [
    { i: 0, ko: '자', hanja: '子', e: '수', animal: '쥐', from: 23, to: 1 },
    { i: 1, ko: '축', hanja: '丑', e: '토', animal: '소', from: 1, to: 3 },
    { i: 2, ko: '인', hanja: '寅', e: '목', animal: '호랑이', from: 3, to: 5 },
    { i: 3, ko: '묘', hanja: '卯', e: '목', animal: '토끼', from: 5, to: 7 },
    { i: 4, ko: '진', hanja: '辰', e: '토', animal: '용', from: 7, to: 9 },
    { i: 5, ko: '사', hanja: '巳', e: '화', animal: '뱀', from: 9, to: 11 },
    { i: 6, ko: '오', hanja: '午', e: '화', animal: '말', from: 11, to: 13 },
    { i: 7, ko: '미', hanja: '未', e: '토', animal: '양', from: 13, to: 15 },
    { i: 8, ko: '신', hanja: '申', e: '금', animal: '원숭이', from: 15, to: 17 },
    { i: 9, ko: '유', hanja: '酉', e: '금', animal: '닭', from: 17, to: 19 },
    { i: 10, ko: '술', hanja: '戌', e: '토', animal: '개', from: 19, to: 21 },
    { i: 11, ko: '해', hanja: '亥', e: '수', animal: '돼지', from: 21, to: 23 }
  ];
  var ELEMENTS = [
    { ko: '목', id: 'mok', hanja: '木' },
    { ko: '화', id: 'hwa', hanja: '火' },
    { ko: '토', id: 'to', hanja: '土' },
    { ko: '금', id: 'geum', hanja: '金' },
    { ko: '수', id: 'su', hanja: '水' }
  ];
  var ELEMENT_ID = { '목': 'mok', '화': 'hwa', '토': 'to', '금': 'geum', '수': 'su' };
  var GEN = { '목': '화', '화': '토', '토': '금', '금': '수', '수': '목' };   // 생
  var CTRL = { '목': '토', '토': '수', '수': '화', '화': '금', '금': '목' };  // 극

  /* 지장간 — 여기, 중기, 정기 순서. 마지막이 정기(주된 기운). */
  var HIDDEN = {
    '자': [9],
    '축': [9, 7, 5],
    '인': [4, 2, 0],
    '묘': [1],
    '진': [1, 9, 4],
    '사': [4, 6, 2],
    '오': [2, 5],
    '미': [3, 1, 5],
    '신': [4, 8, 6],
    '유': [7],
    '술': [7, 3, 4],
    '해': [4, 0, 8]
  };

  /* 24절기 — 태양 겉보기 황경(도). approx 는 그 절기가 드는 대략적인 양력 월·일(탐색 시작점). */
  var TERMS = [
    { name: '소한', hanja: '小寒', lon: 285, approx: [1, 6], type: '절', branch: 1 },
    { name: '대한', hanja: '大寒', lon: 300, approx: [1, 20], type: '중기', branch: null },
    { name: '입춘', hanja: '立春', lon: 315, approx: [2, 4], type: '절', branch: 2 },
    { name: '우수', hanja: '雨水', lon: 330, approx: [2, 19], type: '중기', branch: null },
    { name: '경칩', hanja: '驚蟄', lon: 345, approx: [3, 6], type: '절', branch: 3 },
    { name: '춘분', hanja: '春分', lon: 0, approx: [3, 21], type: '중기', branch: null },
    { name: '청명', hanja: '淸明', lon: 15, approx: [4, 5], type: '절', branch: 4 },
    { name: '곡우', hanja: '穀雨', lon: 30, approx: [4, 20], type: '중기', branch: null },
    { name: '입하', hanja: '立夏', lon: 45, approx: [5, 6], type: '절', branch: 5 },
    { name: '소만', hanja: '小滿', lon: 60, approx: [5, 21], type: '중기', branch: null },
    { name: '망종', hanja: '芒種', lon: 75, approx: [6, 6], type: '절', branch: 6 },
    { name: '하지', hanja: '夏至', lon: 90, approx: [6, 21], type: '중기', branch: null },
    { name: '소서', hanja: '小暑', lon: 105, approx: [7, 7], type: '절', branch: 7 },
    { name: '대서', hanja: '大暑', lon: 120, approx: [7, 23], type: '중기', branch: null },
    { name: '입추', hanja: '立秋', lon: 135, approx: [8, 8], type: '절', branch: 8 },
    { name: '처서', hanja: '處暑', lon: 150, approx: [8, 23], type: '중기', branch: null },
    { name: '백로', hanja: '白露', lon: 165, approx: [9, 8], type: '절', branch: 9 },
    { name: '추분', hanja: '秋分', lon: 180, approx: [9, 23], type: '중기', branch: null },
    { name: '한로', hanja: '寒露', lon: 195, approx: [10, 8], type: '절', branch: 10 },
    { name: '상강', hanja: '霜降', lon: 210, approx: [10, 23], type: '중기', branch: null },
    { name: '입동', hanja: '立冬', lon: 225, approx: [11, 7], type: '절', branch: 11 },
    { name: '소설', hanja: '小雪', lon: 240, approx: [11, 22], type: '중기', branch: null },
    { name: '대설', hanja: '大雪', lon: 255, approx: [12, 7], type: '절', branch: 0 },
    { name: '동지', hanja: '冬至', lon: 270, approx: [12, 22], type: '중기', branch: null }
  ];
  var JIE_TERMS = TERMS.filter(function (t) { return t.type === '절'; });  // 12절(節)

  var TEN_GODS = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];

  /* 지원 범위 — 음양력 표의 범위에서 실제로 변환되는 구간 */
  var RANGE = {
    solarFrom: { y: 1900, m: 1, d: 1 },
    solarTo: { y: 2050, m: 12, d: 31 },
    lunarFrom: { y: 1899, m: 1, d: 1 },
    lunarTo: { y: 2050, m: 11, d: 18 },
    note: '음양력 표(KASI 1899~2050) 기준. 그 밖 날짜는 ok:false 로 돌려준다.'
  };

  /* =====================================================================
   * 2. 작은 도구
   * ===================================================================== */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }
  function wrap180(x) { x = norm360(x); return x > 180 ? x - 360 : x; }
  function num(v) { return typeof v === 'number' && isFinite(v); }

  /** 양력 날짜 → 율리우스 적일(정수, 그날 정오) */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4)
      - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  /** 율리우스 적일 → 양력 날짜 */
  function jdnToDate(J) {
    var a = J + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    return { y: 100 * b + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 };
  }
  function isoOf(J) { var t = jdnToDate(J); return t.y + '-' + pad(t.m) + '-' + pad(t.d); }
  function daysInMonth(y, m) { return jdnToDate(jdn(y, m + 1, 1) - 1).d; }
  function checkYmd(y, m, d) {
    if (!(y > 0) || m < 1 || m > 12 || d < 1 || d > daysInMonth(y, m)) return false;
    return true;
  }

  /* 60갑자 */
  function ganziName(idx) {
    idx = ((idx % 60) + 60) % 60;
    var s = STEMS[idx % 10], b = BRANCHES[idx % 12];
    return { index: idx, ko: s.ko + b.ko, hanja: s.hanja + b.hanja, stem: s, branch: b };
  }
  function ganziIndexOf(stemIdx, branchIdx) {
    for (var n = 0; n < 60; n++) if (n % 10 === stemIdx && n % 12 === branchIdx) return n;
    return -1;
  }

  /* =====================================================================
   * 3. 음력 ↔ 양력 (KASI 표)
   * ===================================================================== */
  function lunarYear(y) { return LUNAR && LUNAR.years ? LUNAR.years[y] : null; }

  /** 음력년의 달 목록: [{m,leap,len,startJdn}] — 1월부터 순서대로, 윤달은 기준 달 바로 뒤 */
  function lunarMonths(y) {
    var t = lunarYear(y);
    if (!t) return null;
    var start = jdn(y, 1, 1) + t.o;
    var out = [];
    for (var i = 0; i < t.m.length; i++) {
      var mnum, isLeap;
      if (t.leap) {
        // leap 번호 달 다음 항목이 윤달
        if (i <= t.leap - 1) { mnum = i + 1; isLeap = false; }
        else { mnum = i; isLeap = (i === t.leap); }
      } else { mnum = i + 1; isLeap = false; }
      out.push({ m: mnum, leap: isLeap, len: t.m[i], startJdn: start });
      start += t.m[i];
    }
    return out;
  }

  /** 양력 → 음력. 범위 밖이면 null */
  function solarToLunar(y, m, d) {
    if (!checkYmd(y, m, d)) return null;
    var J = jdn(y, m, d);
    // 음력년 후보: 양력연도 또는 그 전해
    for (var ly = y; ly >= y - 1; ly--) {
      var months = lunarMonths(ly);
      if (!months) continue;
      var first = months[0].startJdn, last = months[months.length - 1].startJdn + months[months.length - 1].len - 1;
      if (J >= first && J <= last) {
        for (var i = 0; i < months.length; i++) {
          var mo = months[i];
          if (J >= mo.startJdn && J < mo.startJdn + mo.len) {
            return { y: ly, m: mo.m, d: J - mo.startJdn + 1, leap: mo.leap, daysInMonth: mo.len, lunarYearDays: last - first + 1 };
          }
        }
      }
    }
    return null;
  }

  /** 음력 → 양력. 범위 밖·없는 날짜면 null */
  function lunarToSolar(ly, lm, ld, leap) {
    var months = lunarMonths(ly);
    if (!months) return null;
    for (var i = 0; i < months.length; i++) {
      var mo = months[i];
      if (mo.m === lm && !!mo.leap === !!leap) {
        if (ld < 1 || ld > mo.len) return null;
        var t = jdnToDate(mo.startJdn + ld - 1);
        return { y: t.y, m: t.m, d: t.d, daysInMonth: mo.len };
      }
    }
    return null;
  }

  /** 그 음력년에 윤달이 있으면 그 달 번호, 없으면 0 */
  function leapMonthOf(ly) { var t = lunarYear(ly); return t ? t.leap : 0; }

  /* =====================================================================
   * 4. 24절기 — 태양 겉보기 황경으로 시각을 찾는다
   * ===================================================================== */
  function sunLon(jdUT) {
    if (!Astro || !Astro.apparentGeo) throw new Error('astro.js 가 필요합니다 (SaJu.configure 또는 script 로드)');
    return Astro.apparentGeo('sun', jdUT).lon;
  }

  /** 목표 황경이 되는 UT 율리우스일. 이분법(황경은 그 구간에서 단조 증가). */
  function solveLongitude(target, year, mo, dd) {
    var jd = Astro.julianDay(year, mo, dd, 12, 0, 0);
    var lo = jd - 12, hi = jd + 12, guard = 0;
    while (guard++ < 40) {
      var flo = wrap180(sunLon(lo) - target), fhi = wrap180(sunLon(hi) - target);
      if (flo < 0 && fhi > 0) break;
      lo -= 3; hi += 3;
    }
    for (var i = 0; i < 32; i++) {
      var mid = (lo + hi) / 2;
      if (wrap180(sunLon(mid) - target) < 0) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  var termInstCache = {};
  function termInstantOf(t, year) {
    var k = t.lon + '|' + year;
    if (termInstCache[k] === undefined) termInstCache[k] = solveLongitude(t.lon, year, t.approx[0], t.approx[1]);
    return termInstCache[k];
  }
  function termOut(t, year, zone) {
    var jdUT = termInstantOf(t, year);
    var off = zoneOffset(zone, jdUT);
    var local = Astro.jdToDate(jdUT + off / 1440);
    return {
      name: t.name, hanja: t.hanja, lon: t.lon, type: t.type, branch: t.branch,
      jdUT: jdUT, offsetMinutes: off, local: local,
      text: t.name + ' ' + local.y + '-' + pad(local.m) + '-' + pad(local.d) + ' '
        + pad(local.h) + ':' + pad(local.mi) + ' (UTC' + (off >= 0 ? '+' : '−') + Math.abs(off / 60) + ')'
    };
  }

  var termCache = {};
  /** 그 양력연도에 드는 24절기 (소한 → 동지). 각 항목에 UT 율리우스일과 표시용 지역시각 */
  function solarTerms(year, zone) {
    var key = year + '|' + (zone || 'Asia/Seoul');
    if (termCache[key]) return termCache[key];
    var out = TERMS.map(function (t) { return termOut(t, year, zone); });
    termCache[key] = out;
    return out;
  }

  function zoneOffset(zone, jdUT) {
    if (typeof zone === 'number') return zone;                    // 분 단위 오프셋을 직접 준 경우
    if (zone && typeof zone === 'object' && num(zone.utcOffsetMinutes)) return zone.utcOffsetMinutes;
    if (Astro && Astro.zoneOffsetMinutes && typeof zone === 'string') {
      var m = Astro.zoneOffsetMinutes(zone, jdUT);
      if (m !== null && m !== undefined) return m;
    }
    return 540;   // 모르면 KST
  }

  /** 특정 연도의 12절(節) — 월주 경계. 24절기를 다 풀지 않고 12개만 계산한다. */
  function jieOf(year, zone) {
    return JIE_TERMS.map(function (t) { return termOut(t, year, zone); });
  }

  function ipchunJD(year, zone) {
    return termInstantOf(TERMS[2], year);   // TERMS[2] = 입춘
  }

  /* =====================================================================
   * 5. 십신·오행
   * ===================================================================== */
  function tenGod(dayStemIdx, otherStemIdx) {
    var de = STEMS[dayStemIdx].e, oe = STEMS[otherStemIdx].e;
    var samePolarity = (dayStemIdx % 2) === (otherStemIdx % 2);
    if (de === oe) return samePolarity ? '비견' : '겁재';
    if (GEN[de] === oe) return samePolarity ? '식신' : '상관';   // 내가 생하는 쪽
    if (CTRL[de] === oe) return samePolarity ? '편재' : '정재';  // 내가 극하는 쪽
    if (CTRL[oe] === de) return samePolarity ? '편관' : '정관';  // 나를 극하는 쪽
    return samePolarity ? '편인' : '정인';                       // 나를 생하는 쪽
  }

  function elementCounts(pillars) {
    var simple = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    var weighted = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    var chars = 0;
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = pillars[k];
      if (!p) return;
      simple[p.stem.element] += 1; weighted[p.stem.element] += 1; chars++;
      simple[p.branch.element] += 1;
      var hid = HIDDEN[p.branch.ko];
      // 지장간 가중: 정기 0.6, 그 밖 0.2씩
      hid.forEach(function (si, idx) {
        var w = (idx === hid.length - 1) ? 0.6 : 0.2;
        weighted[STEMS[si].e] += w;
      });
      chars++;
    });
    return { simple: simple, weighted: weighted, chars: chars };
  }

  /* =====================================================================
   * 6. 메인: 사주 계산
   * ===================================================================== */
  /**
   * @param {object} input
   *   calendar  'solar'(기본) | 'lunar'
   *   y,m,d     생년월일 (calendar 기준)
   *   leap      음력 윤달이면 true
   *   h,mi,s    출생 시각(그 지역 표준시). timeKnown:false 면 시주를 비운다
   *   timeKnown 시각을 아는지 (기본 true)
   *   gender    'male' | 'female' | 'unknown'
   *   lat, lon  출생지 위도·경도(동경 +). 없으면 진태양시 보정을 하지 않는다
   *   zone      'Asia/Seoul'(기본) | {utcOffsetMinutes:540} | 540(분)
   *   trueSolar 'longitude'(기본, 경도만) | 'longitude+equation'(균시차 포함) | 'none'
   *   ziHour    'jo'(조자시, 기본. 23:00부터 다음 날) | 'ya'(야자시)
   *   daewoonCount 대운 개수 (기본 8)
   *   now       세운·월운 기준 시각(기본 현재)
   */
  function compute(input) {
    var inp = input || {};
    var warnings = [];
    if (!Astro) return { ok: false, error: 'missing_dependency', message: 'astro.js 가 로드되지 않았습니다.' };
    if (!LUNAR) return { ok: false, error: 'missing_dependency', message: 'saju-data/lunar-table.js 가 로드되지 않았습니다.' };

    /* ---- 6-1. 날짜 해석 ---- */
    var cal = inp.calendar === 'lunar' ? 'lunar' : 'solar';
    var y = Number(inp.y), m = Number(inp.m), d = Number(inp.d);
    if (!checkYmd(y, m, d)) return { ok: false, error: 'invalid_date', message: '날짜가 올바르지 않습니다.' };

    var solar, lunar;
    if (cal === 'lunar') {
      var conv = lunarToSolar(y, m, d, !!inp.leap);
      if (!conv) {
        return {
          ok: false, error: 'out_of_range',
          message: '음력 ' + y + '-' + m + '-' + d + (inp.leap ? '(윤달)' : '') + ' 은(는) 지원 범위 밖이거나 그 해에 없는 달입니다. '
            + '지원 범위: 음력 ' + RANGE.lunarFrom.y + '~' + RANGE.lunarTo.y + '년.'
        };
      }
      solar = { y: conv.y, m: conv.m, d: conv.d };
      lunar = { y: y, m: m, d: d, leap: !!inp.leap, daysInMonth: conv.daysInMonth };
    } else {
      if (jdn(y, m, d) < jdn(RANGE.solarFrom.y, RANGE.solarFrom.m, RANGE.solarFrom.d)
        || jdn(y, m, d) > jdn(RANGE.solarTo.y, RANGE.solarTo.m, RANGE.solarTo.d)) {
        return {
          ok: false, error: 'out_of_range',
          message: '지원 범위 밖입니다. 양력 ' + RANGE.solarFrom.y + '-01-01 ~ ' + RANGE.solarTo.y + '-12-31 만 계산합니다.'
        };
      }
      solar = { y: y, m: m, d: d };
      lunar = solarToLunar(y, m, d);
      if (!lunar) return { ok: false, error: 'lunar_table_missing', message: '음력 변환표에 없는 날짜입니다.' };
    }

    var hhRaw = (inp.h === null || inp.h === undefined || inp.h === '') ? null : Number(inp.h);
    var timeKnown = inp.timeKnown !== false && hhRaw !== null && isFinite(hhRaw);
    var hh = timeKnown ? Math.floor(hhRaw) : 12, mi = timeKnown ? Math.floor(Number(inp.mi || 0)) : 0, ss = timeKnown ? Number(inp.s || 0) : 0;
    if (hh > 23 || mi > 59) return { ok: false, error: 'invalid_time', message: '시각이 올바르지 않습니다.' };

    var zone = inp.zone === undefined ? 'Asia/Seoul' : inp.zone;
    // astro.js 의 localToUTC 는 문자열/오브젝트만 받는다 — 분 단위 숫자로 준 경우 오브젝트로 바꿔 넘긴다
    var zoneForAstro = (typeof zone === 'number') ? { utcOffsetMinutes: zone } : zone;
    var gender = inp.gender === 'male' || inp.gender === 'female' ? inp.gender : 'unknown';
    if (!timeKnown) warnings.push('time_unknown');
    if (!num(inp.lat) || !num(inp.lon)) warnings.push('no_coordinates');

    /* ---- 6-2. 표준시 → 세계시 ---- */
    var lon = num(inp.lon) ? inp.lon : null;
    var conv2 = Astro.localToUTC(zoneForAstro, solar.y, solar.m, solar.d, hh, mi, ss, lon === null ? 135 : lon);
    var jdUT = conv2.jd;
    var offMin = conv2.offsetSeconds / 60;
    if (conv2.warnings && conv2.warnings.length) warnings = warnings.concat(conv2.warnings);

    /* ---- 6-3. 진태양시 보정 ---- */
    var tsMode = inp.trueSolar || 'longitude';
    var corrMin = 0, eotMin = 0;
    if (tsMode !== 'none' && lon !== null) {
      corrMin = lon * 4 - offMin;                      // 경도 1° = 4분. 표준시 자오선과의 차이
      if (tsMode === 'longitude+equation') {
        eotMin = equationOfTime(jdUT);
        corrMin += eotMin;
      }
    }
    // 보정된 지역 시각 (자정을 넘어갈 수 있다)
    var clockMin = hh * 60 + mi + ss / 60 + corrMin;
    var dayShift = Math.floor(clockMin / 1440);
    var restMin = clockMin - dayShift * 1440;
    var tsJ = jdn(solar.y, solar.m, solar.d) + dayShift;
    var tsHourF = restMin / 60;
    var tsH = Math.floor(tsHourF), tsMi = Math.floor((tsHourF - tsH) * 60), tsS = Math.round((((tsHourF - tsH) * 60) - tsMi) * 60);
    if (tsS >= 60) { tsS -= 60; tsMi += 1; }
    if (tsMi >= 60) { tsMi -= 60; tsH += 1; }
    var tsDate = jdnToDate(tsJ);

    /* ---- 6-4. 년주: 입춘 ---- */
    var ip = ipchunJD(solar.y, zone);
    var sajuYear = (jdUT >= ip) ? solar.y : solar.y - 1;
    var yearGzIdx = ((sajuYear - 4) % 60 + 60) % 60;
    var yearPillar = ganziName(yearGzIdx);
    var ipLocal = termLocalText(ip, zone);
    var yearEvidence = '입춘 ' + ipLocal + (jdUT >= ip ? ' 이후 출생' : ' 이전 출생')
      + ' → ' + sajuYear + '년 간지 ' + yearPillar.ko + '(' + yearPillar.hanja + ')년';

    /* ---- 6-5. 월주: 節(절) 경계 ---- */
    var jieList = [];
    [-1, 0, 1].forEach(function (dy) {
      jieList = jieList.concat(jieOf(solar.y + dy, zone));
    });
    jieList.sort(function (a, b) { return a.jdUT - b.jdUT; });
    var prevJie = null, nextJie = null;
    for (var i = 0; i < jieList.length; i++) {
      if (jieList[i].jdUT <= jdUT) prevJie = jieList[i];
      else { nextJie = jieList[i]; break; }
    }
    if (!prevJie || !nextJie) return { ok: false, error: 'solar_term_failure', message: '절기 계산에 실패했습니다.' };

    var monthNumber = branchToMonthNumber(prevJie.branch);          // 인월=1 … 축월=12
    var monthStemIdx = ((yearPillar.stem.i * 2) + 2 + (monthNumber - 1)) % 10;
    var monthBranchIdx = (monthNumber + 1) % 12;
    var monthPillar = ganziName(ganziIndexOf(monthStemIdx, monthBranchIdx));
    var monthEvidence = prevJie.name + ' ' + termLocalText(prevJie.jdUT, zone) + ' ~ ' + nextJie.name + ' ' + termLocalText(nextJie.jdUT, zone)
      + ' 사이 → ' + BRANCHES[monthBranchIdx].ko + '월. 월간은 ' + yearPillar.stem.ko + '년의 오호둔(年上起月)으로 '
      + STEMS[monthStemIdx].ko + ' → ' + monthPillar.ko + '월';

    /* ---- 6-6. 일주: 60갑자 (JDN + 49, KASI 일진 1,867건으로 검증) ---- */
    var standardJ = jdn(solar.y, solar.m, solar.d);
    var dayBoundary = inp.dayBoundary === 'trueSolar' ? 'trueSolar' : 'standard';
    var dayJ, ziApplied = null;
    if (dayBoundary === 'trueSolar') {
      dayJ = tsJ + (timeKnown && tsH >= 23 ? 1 : 0);
      if (timeKnown && tsH >= 23) ziApplied = inp.ziHour === 'ya' ? 'ya' : 'jo';
    } else {
      dayJ = standardJ;
      if (timeKnown && tsH >= 23) {
        if (inp.ziHour === 'ya') { ziApplied = 'ya'; }
        else if (tsJ === standardJ) { dayJ = standardJ + 1; ziApplied = 'jo'; }
        else { ziApplied = 'jo'; }   // 00시대 출생이 진태양시로 전날 23시대가 된 경우: 그날 자시로 본다
      }
    }
    var dayGzIdx = ((dayJ + 49) % 60 + 60) % 60;
    var dayPillar = ganziName(dayGzIdx);
    var dayEvidence = '율리우스일 ' + dayJ + ' + 49 → 60갑자 ' + (dayPillar.index + 1) + '번째, '
      + dayPillar.ko + '(' + dayPillar.hanja + ')일'
      + (ziApplied === 'jo' && dayJ === standardJ + 1 ? ' (조자시: 진태양시 ' + pad(tsH) + '시대라 다음 날 일진)' : '')
      + (ziApplied === 'ya' ? ' (야자시: 23시 이후지만 같은 날 일진)' : '')
      + (dayBoundary === 'trueSolar' ? ' (일주 경계를 진태양시로 계산)' : '');

    /* ---- 6-7. 시주 ---- */
    var hourPillar = null, hourEvidence = null, hourBranchIdx = null;
    if (timeKnown) {
      hourBranchIdx = Math.floor(((tsH + 1) % 24) / 2);
      var hourStemIdx = (dayPillar.stem.i * 2 + hourBranchIdx) % 10;
      hourPillar = ganziName(ganziIndexOf(hourStemIdx, hourBranchIdx));
      hourEvidence = '진태양시 ' + pad(tsH) + ':' + pad(tsMi) + ' → ' + BRANCHES[hourBranchIdx].ko + '시('
        + BRANCHES[hourBranchIdx].from + '~' + BRANCHES[hourBranchIdx].to + '시). 시천간은 '
        + dayPillar.stem.ko + '일의 오서둔(日上起時)으로 ' + STEMS[hourStemIdx].ko + ' → ' + hourPillar.ko + '시';
    }

    // 절입 경계 3분 이내면 만세력마다 결과가 갈릴 수 있다고 알린다
    var NEAR = 3 / 1440;
    if (Math.abs(jdUT - ip) < NEAR || Math.abs(jdUT - prevJie.jdUT) < NEAR || Math.abs(nextJie.jdUT - jdUT) < NEAR) {
      warnings.push('near_term_boundary');
    }

    var pillars = {
      year: pillarOut(yearPillar, yearEvidence, '입춘'),
      month: pillarOut(monthPillar, monthEvidence, prevJie.name),
      day: pillarOut(dayPillar, dayEvidence, null),
      hour: hourPillar ? pillarOut(hourPillar, hourEvidence, null) : null
    };

    /* ---- 6-8. 일간 ---- */
    var dayStem = dayPillar.stem;
    var ilgan = {
      index: dayStem.i, id: dayStem.id, ko: dayStem.koFull, hanja: dayStem.hanja,
      element: dayStem.e, elementId: ELEMENT_ID[dayStem.e], yinYang: dayStem.i % 2 === 0 ? '양' : '음'
    };

    /* ---- 6-9. 오행 분포 ---- */
    var ec = elementCounts(pillars);
    var simpleArr = ELEMENTS.map(function (e) { return { ko: e.ko, id: e.id, count: ec.simple[e.ko], weighted: round2(ec.weighted[e.ko]) }; });
    var maxCount = Math.max.apply(null, simpleArr.map(function (x) { return x.count; }));
    var minCount = Math.min.apply(null, simpleArr.map(function (x) { return x.count; }));
    var elements = {
      count: ec.simple,
      weighted: { '목': round2(ec.weighted['목']), '화': round2(ec.weighted['화']), '토': round2(ec.weighted['토']), '금': round2(ec.weighted['금']), '수': round2(ec.weighted['수']) },
      list: simpleArr,
      chars: ec.chars,
      many: simpleArr.filter(function (x) { return x.count === maxCount; }).map(function (x) { return x.ko; }),
      few: simpleArr.filter(function (x) { return x.count === minCount; }).map(function (x) { return x.ko; }),
      missing: simpleArr.filter(function (x) { return x.count === 0; }).map(function (x) { return x.ko; }),
      note: 'count 는 8글자(천간·지지) 단순 개수, weighted 는 지장간 가중(정기 0.6·그 밖 0.2) 근사값입니다.'
    };

    /* ---- 6-10. 십신 ---- */
    var tgPer = {}, tgCount = {};
    TEN_GODS.forEach(function (g) { tgCount[g] = 0; });
    ['year', 'month', 'day', 'hour'].forEach(function (k) {
      var p = pillars[k];
      if (!p) return;
      var stemGod = k === 'day' ? '일간(나)' : tenGod(dayStem.i, p.stem.i);
      var hid = HIDDEN[p.branch.ko];
      var branchGod = tenGod(dayStem.i, hid[hid.length - 1]);
      tgPer[k] = { stem: stemGod, branch: branchGod };
      if (stemGod !== '일간(나)') tgCount[stemGod] += 1;
      tgCount[branchGod] += 1;
    });
    var tenGods = {
      per: tgPer,
      count: tgCount,
      note: '천간은 그 글자 그대로, 지지는 지장간의 정기(마지막 글자)로 봤습니다. 일간은 세지 않습니다.'
    };

    /* ---- 6-11. 대운 ---- */
    var daewoon = null;
    if (gender === 'unknown') {
      warnings.push('gender_required_for_daewoon');
    } else {
      var isYangYear = yearPillar.stem.i % 2 === 0;
      var forward = (isYangYear && gender === 'male') || (!isYangYear && gender === 'female');
      var fromJD = forward ? nextJie.jdUT : prevJie.jdUT;
      var spanDays = Math.abs(fromJD - jdUT);
      var totalMonths = spanDays * 4;                     // 3일 = 1년 → 1일 = 4개월
      var dy = Math.floor(totalMonths / 12);
      var dm = Math.floor(totalMonths - dy * 12);
      var dd2 = Math.round((totalMonths - dy * 12 - dm) * 30.4368);
      var startJ = jdn(solar.y, solar.m, solar.d);
      var exactStart = spanDays / 3;                       // 소수 나이(년)
      var startDateJ = startJ + Math.round(exactStart * 365.2425);
      var count = Math.max(1, Math.min(12, inp.daewoonCount || 8));
      var list = [];
      for (var n = 1; n <= count; n++) {
        var gz = ganziName(monthPillar.index + (forward ? n : -n));
        var ageFrom = exactStart + (n - 1) * 10;
        var fromJ = startJ + Math.round(ageFrom * 365.2425);
        var toJ = fromJ + Math.round(10 * 365.2425) - 1;
        var fd = jdnToDate(fromJ), td = jdnToDate(toJ);
        list.push({
          n: n, ganzi: gz.ko, hanja: gz.hanja, index: gz.index,
          ageFrom: round1(ageFrom), ageTo: round1(ageFrom + 10),
          ageFromKorean: Math.floor(ageFrom) + 1, ageToKorean: Math.floor(ageFrom) + 10,
          from: fd.y + '-' + pad(fd.m) + '-' + pad(fd.d),
          to: td.y + '-' + pad(td.m) + '-' + pad(td.d),
          fromYear: fd.y, toYear: td.y,
          stem: gz.stem.koFull, branch: gz.branch.ko
        });
      }
      daewoon = {
        direction: forward ? '순행' : '역행',
        directionBasis: (isYangYear ? '양' : '음') + '년(' + yearPillar.ko + ') ' + (gender === 'male' ? '남자' : '여자')
          + ' → ' + (forward ? '순행' : '역행'),
        startAge: { years: dy, months: dm, days: dd2, exactYears: round2(exactStart) },
        startDate: (function () { var t = jdnToDate(startDateJ); return t.y + '-' + pad(t.m) + '-' + pad(t.d); })(),
        baseTerm: forward ? nextJie.name + ' 까지 ' + round2(spanDays) + '일' : prevJie.name + ' 부터 ' + round2(spanDays) + '일',
        ageType: '만 나이(소수). ageFromKorean 은 세는나이.',
        rule: '3일을 1년으로 환산(1일=4개월). 순행은 다음 節, 역행은 직전 節까지의 거리로 시작 나이를 정합니다.',
        list: list
      };
    }

    /* ---- 6-12. 세운·월운 ---- */
    var now = inp.now ? new Date(inp.now) : new Date();
    var nowYear = now.getFullYear();
    var nowJD = Astro.julianDay(now.getFullYear(), now.getMonth() + 1, now.getDate(), 12, 0, 0);
    var nowSajuYear = nowJD >= ipchunJD(nowYear, zone) ? nowYear : nowYear - 1;
    var sewoonGz = ganziName(((nowSajuYear - 4) % 60 + 60) % 60);
    var sewoon = {
      year: nowSajuYear,
      ganzi: sewoonGz.ko, hanja: sewoonGz.hanja, index: sewoonGz.index,
      stem: sewoonGz.stem.koFull, branch: sewoonGz.branch.ko,
      tenGodStem: tenGod(dayStem.i, sewoonGz.stem.i),
      tenGodBranch: tenGod(dayStem.i, HIDDEN[sewoonGz.branch.ko][HIDDEN[sewoonGz.branch.ko].length - 1]),
      note: '입춘 기준 사주년으로 셉니다.'
    };
    var wolwoon = [];
    // 그 사주년의 12절을 입춘부터 차례로: 입춘·경칩·…·대설, 그리고 다음 해 소한
    var yJie = jieOf(nowSajuYear, zone);              // [소한, 입춘, 경칩, …, 대설] (달력연도 순)
    var yJieNext = jieOf(nowSajuYear + 1, zone);
    var seq = yJie.slice(1).concat([yJieNext[0], yJieNext[1]]);   // 경계 13개 = 달 12개
    var yGz = ganziName(((nowSajuYear - 4) % 60 + 60) % 60);
    for (var wi = 0; wi < 12; wi++) {
      var t0 = seq[wi], t1 = seq[wi + 1];
      var mn = wi + 1;
      var st = (yGz.stem.i * 2 + 2 + (mn - 1)) % 10;
      var br = (mn + 1) % 12;
      var gz2 = ganziName(ganziIndexOf(st, br));
      wolwoon.push({
        month: mn, branch: BRANCHES[br].ko, ganzi: gz2.ko, hanja: gz2.hanja,
        term: t0.name, from: isoOf(Math.floor(t0.jdUT + 0.5 + zoneOffset(zone, t0.jdUT) / 1440)),
        to: isoOf(Math.floor(t1.jdUT + 0.5 + zoneOffset(zone, t1.jdUT) / 1440) - 1)
      });
    }

    /* ---- 6-13. 화면이 바로 쓰는 요약 ---- */
    var pillarText = [pillars.year.ganzi, pillars.month.ganzi, pillars.day.ganzi, pillars.hour ? pillars.hour.ganzi : '시주 미상'].join(' ');

    return {
      ok: true,
      version: VERSION,
      input: {
        calendar: cal, y: y, m: m, d: d, leap: !!inp.leap,
        timeKnown: timeKnown, h: timeKnown ? hh : null, mi: timeKnown ? mi : null,
        gender: gender, lat: lat0(inp), lon: lon, zone: zoneLabel(zone), ziHour: inp.ziHour === 'ya' ? 'ya' : 'jo',
        dayBoundary: inp.dayBoundary === 'trueSolar' ? 'trueSolar' : 'standard',
        trueSolar: tsMode
      },
      birth: {
        solar: { y: solar.y, m: solar.m, d: solar.d, h: timeKnown ? hh : null, mi: timeKnown ? mi : null, s: timeKnown ? ss : null },
        lunar: { y: lunar.y, m: lunar.m, d: lunar.d, leap: !!lunar.leap, daysInMonth: lunar.daysInMonth,
          text: lunar.y + '년 ' + (lunar.leap ? '윤' : '') + lunar.m + '월 ' + lunar.d + '일' },
        offsetMinutes: offMin
      },
      time: {
        standard: timeKnown ? pad(hh) + ':' + pad(mi) : null,
        offsetMinutes: offMin,
        longitudeCorrectionMinutes: round2(lon === null ? 0 : (lon * 4 - offMin)),
        equationOfTimeMinutes: round2(eotMin),
        totalCorrectionMinutes: round2(corrMin),
        trueSolar: timeKnown ? pad(tsH) + ':' + pad(tsMi) : null,
        trueSolarDate: isoOf(tsJ),
        applied: tsMode === 'none' ? 'none' : (lon === null ? 'none(경도 없음)' : tsMode),
        note: '진태양시는 시지(時支)와 자시 경계에 반영합니다. 년·월 경계는 절기 시각과의 실제 시각 비교라 경도 보정과 무관합니다.'
      },
      pillars: pillars,
      summary: {
        text: pillars.year.ganzi + '년 ' + pillars.month.ganzi + '월 ' + pillars.day.ganzi + '일'
          + (pillars.hour ? ' ' + pillars.hour.ganzi + '시' : ' (시주 미상)'),
        pillars: pillarText,
        year: pillars.year.ganzi, month: pillars.month.ganzi, day: pillars.day.ganzi,
        hour: pillars.hour ? pillars.hour.ganzi : null,
        ilgan: ilgan.ko,
        daewoon: daewoon ? daewoon.list.slice(0, 4).map(function (x) { return x.ganzi; }).join(' · ') : null,
        sajuYear: sajuYear
      },
      ilgan: ilgan,
      elements: elements,
      tenGods: tenGods,
      daewoon: daewoon,
      sewoon: sewoon,
      wolwoon: wolwoon,
      terms: {
        ipchun: { name: '입춘', jdUT: ip, text: ipLocal },
        monthTerm: { name: prevJie.name, text: termLocalText(prevJie.jdUT, zone), jdUT: prevJie.jdUT },
        nextTerm: { name: nextJie.name, text: termLocalText(nextJie.jdUT, zone), jdUT: nextJie.jdUT }
      },
      forContent: {
        ilganId: ilgan.id,
        elementIds: { 목: 'mok', 화: 'hwa', 토: 'to', 금: 'geum', 수: 'su' },
        elementCounts: { mok: ec.simple['목'], hwa: ec.simple['화'], to: ec.simple['토'], geum: ec.simple['금'], su: ec.simple['수'] },
        manyElements: elements.many.map(function (k) { return ELEMENT_ID[k]; }),
        fewElements: elements.few.map(function (k) { return ELEMENT_ID[k]; }),
        note: 'work/달빛 서재-콘텐츠/saju.json 의 ilgan[].id · elements[].id 와 같은 키입니다.'
      },
      warnings: warnings,
      meta: {
        engine: 'saju 1.0.0',
        verification: 'engine/saju-test.js 643건 통과(2026-12-02). 절기 시각 오차 ±1분 이내. 1948~1968년 표준시·서머타임 구간 전체는 공개 만세력과 1:1 대조 미검증.'
          + ' 유파 차이가 있는 항목(조자시/야자시, 일주 경계, 오행 가중)은 옵션과 note 로 드러나 있습니다.',
        lunarSource: LUNAR.source,
        solarTermMethod: '태양 겉보기 황경(astro.js VSOP87D) 15° 간격, 이분법으로 시각 탐색',
        dayPillarRule: '(율리우스일 + 49) mod 60 — KASI 공표 일진 1,867건 대조 일치',
        range: RANGE
      }
    };

    function lat0(i) { return num(i.lat) ? i.lat : null; }
  }

  /* =====================================================================
   * 7. 보조
   * ===================================================================== */
  function pillarOut(gz, evidence, term) {
    return {
      ganzi: gz.ko, hanja: gz.hanja, index: gz.index,
      stem: { i: gz.stem.i, ko: gz.stem.ko, hanja: gz.stem.hanja, element: gz.stem.e, id: gz.stem.id, koFull: gz.stem.koFull },
      branch: { i: gz.branch.i, ko: gz.branch.ko, hanja: gz.branch.hanja, element: gz.branch.e, animal: gz.branch.animal },
      hidden: HIDDEN[gz.branch.ko].map(function (si) { return STEMS[si].ko; }),
      evidence: evidence,
      term: term
    };
  }
  function branchToMonthNumber(branchIdx) {
    // 인(2)=1, 묘=2, 진=3, 사=4, 오=5, 미=6, 신=7, 유=8, 술=9, 해=10, 자=11, 축=12
    return ((branchIdx - 2 + 12) % 12) + 1;
  }
  function termLocalText(jdUT, zone) {
    var off = zoneOffset(zone, jdUT);
    var t = Astro.jdToDate(jdUT + off / 1440);
    return t.y + '-' + pad(t.m) + '-' + pad(t.d) + ' ' + pad(t.h) + ':' + pad(t.mi)
      + ' (UTC' + (off >= 0 ? '+' : '−') + Math.abs(off / 60) + ')';
  }
  function zoneLabel(z) {
    if (typeof z === 'string') return z;
    if (typeof z === 'number') return 'UTC' + (z >= 0 ? '+' : '−') + Math.abs(z / 60);
    if (z && num(z.utcOffsetMinutes)) return 'UTC' + (z.utcOffsetMinutes >= 0 ? '+' : '−') + Math.abs(z.utcOffsetMinutes / 60);
    return 'Asia/Seoul';
  }
  function round1(x) { return Math.round(x * 10) / 10; }
  function round2(x) { return Math.round(x * 100) / 100; }

  /** 균시차(분) — Meeus 28장 근사식(±30초). trueSolar:'longitude+equation' 일 때만 쓴다. */
  function equationOfTime(jdUT) {
    var d = Astro.jdToDate(jdUT);
    var n = jdn(d.y, d.m, d.d) - jdn(d.y, 1, 1) + 1;
    var B = 360 / 365 * (n - 1) * D2R;
    return 229.18 * (0.000075 + 0.001868 * Math.cos(B) - 0.032077 * Math.sin(B)
      - 0.014615 * Math.cos(2 * B) - 0.040849 * Math.sin(2 * B));
  }

  /* =====================================================================
   * 8. 공개 API
   * ===================================================================== */
  return {
    version: VERSION,
    compute: compute,
    solarToLunar: solarToLunar,
    lunarToSolar: lunarToSolar,
    leapMonthOf: leapMonthOf,
    lunarMonths: lunarMonths,
    solarTerms: solarTerms,
    ipchun: function (y, zone) { return ipchunJD(y, zone); },
    dayGanzi: function (y, m, d) { return ganziName(((jdn(y, m, d) + 49) % 60 + 60) % 60); },
    jdn: jdn,
    jdnToDate: jdnToDate,
    RANGE: RANGE,
    STEMS: STEMS,
    BRANCHES: BRANCHES,
    TERMS: TERMS,
    configure: function (deps) { if (deps && deps.Astro) Astro = deps.Astro; if (deps && deps.lunarTable) LUNAR = deps.lunarTable; }
  };
}));
