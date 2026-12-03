#!/usr/bin/env node
/*!
 * saju-test.js — 사주 만세력 엔진 검증 스크립트
 *
 * 실행:  node saju-test.js          (engine 폴더 안에서)
 *        node engine/saju-test.js   (저장소 루트에서)
 *
 * 검증하는 것
 *   [1] 음력↔양력 변환 53건 — 한국천문연구원(KASI) 공표 음양력 대조표 값
 *   [2] 일진(日辰) 60갑자 30건 — KASI 공표 일진 (1900-01-01 앵커 포함)
 *   [3] 24절기 시각 192건 — KASI 달력자료 2021~2028년 값 (분 단위, ±1분 허용)
 *   [4] 사주 네 기둥 5건 — 공개 만세력(시크릿사주) 화면값과 대조
 *   [5] 경계·오류 처리 — 지원 범위 밖, 없는 윤달, 시각 미상, 조자시/야자시
 *   [6] 전 기간 회귀 — 1900-01-31~2050-12-31 55,122일 음→양→음 왕복
 *
 * 참고 데이터 출처
 *   · KASI 음양력 정보 API  https://astro.kasi.re.kr/life/lunc/between
 *   · KASI 달력자료(월력요항)  https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=YYYY
 *   · 시크릿사주 만세력  https://secretsaju.com/manseryeok  (2026-12-02 화면값)
 *   KASI 달력자료 페이지는 "공식 발표 자료가 아니다"라고 밝히고 있으므로, 값의 성격은 '공표 참고값'이다.
 *   GPL 코드(스텔라리움 등)는 쓰지 않았다. 절기 계산은 우리 astro.js 의 VSOP87D 태양 황경으로 한다.
 */
'use strict';

var S = require('./saju.js');

/* ===================== 참조 데이터 (KASI 공표값) ===================== */

/* 음력 각 달 1일의 양력 날짜와 그날 일진. l=음력년, m=음력월, leap=윤달, s=[양력 y,m,d] */
var LUNAR_CASES = [
  { l:1900, m:1, d:1, leap:false, s:[1900,1,31], len:29, iljin:'갑진' },
  { l:1900, m:8, d:1, leap:true, s:[1900,9,24], len:29, iljin:'경자' },
  { l:1905, m:1, d:1, leap:false, s:[1905,2,4], len:30, iljin:'갑술' },
  { l:1910, m:1, d:1, leap:false, s:[1910,2,10], len:29, iljin:'병오' },
  { l:1911, m:6, d:1, leap:true, s:[1911,7,26], len:29, iljin:'정유' },
  { l:1915, m:1, d:1, leap:false, s:[1915,2,14], len:30, iljin:'병자' },
  { l:1920, m:1, d:1, leap:false, s:[1920,2,20], len:29, iljin:'무신' },
  { l:1922, m:5, d:1, leap:true, s:[1922,6,25], len:29, iljin:'갑자' },
  { l:1925, m:1, d:1, leap:false, s:[1925,1,24], len:30, iljin:'무신' },
  { l:1930, m:1, d:1, leap:false, s:[1930,1,30], len:29, iljin:'경진' },
  { l:1933, m:5, d:1, leap:true, s:[1933,6,23], len:30, iljin:'경신' },
  { l:1935, m:1, d:1, leap:false, s:[1935,2,4], len:29, iljin:'신해' },
  { l:1940, m:1, d:1, leap:false, s:[1940,2,8], len:30, iljin:'신사' },
  { l:1944, m:4, d:1, leap:true, s:[1944,5,22], len:30, iljin:'병술' },
  { l:1945, m:1, d:1, leap:false, s:[1945,2,13], len:29, iljin:'계축' },
  { l:1950, m:1, d:1, leap:false, s:[1950,2,17], len:30, iljin:'계미' },
  { l:1950, m:8, d:1, leap:false, s:[1950,9,12], len:29, iljin:'경술' },
  { l:1955, m:1, d:1, leap:false, s:[1955,1,24], len:30, iljin:'을유' },
  { l:1955, m:3, d:1, leap:true, s:[1955,4,22], len:30, iljin:'계축' },
  { l:1960, m:1, d:1, leap:false, s:[1960,1,28], len:30, iljin:'을묘' },
  { l:1961, m:8, d:1, leap:false, s:[1961,9,10], len:30, iljin:'병오' },
  { l:1965, m:1, d:1, leap:false, s:[1965,2,2], len:29, iljin:'정해' },
  { l:1966, m:3, d:1, leap:true, s:[1966,4,21], len:29, iljin:'경술' },
  { l:1970, m:1, d:1, leap:false, s:[1970,2,6], len:30, iljin:'정사' },
  { l:1975, m:1, d:1, leap:false, s:[1975,2,11], len:30, iljin:'무자' },
  { l:1975, m:8, d:1, leap:false, s:[1975,9,6], len:29, iljin:'을묘' },
  { l:1976, m:8, d:1, leap:true, s:[1976,9,24], len:29, iljin:'기묘' },
  { l:1980, m:1, d:1, leap:false, s:[1980,2,16], len:30, iljin:'기미' },
  { l:1985, m:1, d:1, leap:false, s:[1985,2,20], len:29, iljin:'경인' },
  { l:1987, m:6, d:1, leap:true, s:[1987,7,26], len:29, iljin:'병자' },
  { l:1988, m:8, d:1, leap:false, s:[1988,9,11], len:30, iljin:'기사' },
  { l:1990, m:1, d:1, leap:false, s:[1990,1,27], len:29, iljin:'임진' },
  { l:1995, m:1, d:1, leap:false, s:[1995,1,31], len:29, iljin:'임술' },
  { l:1998, m:5, d:1, leap:true, s:[1998,6,24], len:29, iljin:'임인' },
  { l:1999, m:8, d:1, leap:false, s:[1999,9,10], len:29, iljin:'을축' },
  { l:2000, m:1, d:1, leap:false, s:[2000,2,5], len:30, iljin:'계사' },
  { l:2005, m:1, d:1, leap:false, s:[2005,2,9], len:29, iljin:'갑자' },
  { l:2009, m:5, d:1, leap:true, s:[2009,6,23], len:29, iljin:'기해' },
  { l:2010, m:1, d:1, leap:false, s:[2010,2,14], len:30, iljin:'을미' },
  { l:2011, m:8, d:1, leap:false, s:[2011,8,29], len:29, iljin:'병진' },
  { l:2015, m:1, d:1, leap:false, s:[2015,2,19], len:29, iljin:'병인' },
  { l:2020, m:1, d:1, leap:false, s:[2020,1,25], len:30, iljin:'정묘' },
  { l:2020, m:4, d:1, leap:true, s:[2020,5,23], len:29, iljin:'병인' },
  { l:2022, m:8, d:1, leap:false, s:[2022,8,27], len:30, iljin:'임자' },
  { l:2025, m:1, d:1, leap:false, s:[2025,1,29], len:30, iljin:'무술' },
  { l:2030, m:1, d:1, leap:false, s:[2030,2,3], len:29, iljin:'기사' },
  { l:2031, m:3, d:1, leap:true, s:[2031,4,22], len:29, iljin:'임진' },
  { l:2035, m:1, d:1, leap:false, s:[2035,2,8], len:30, iljin:'경자' },
  { l:2040, m:1, d:1, leap:false, s:[2040,2,12], len:30, iljin:'경오' },
  { l:2042, m:2, d:1, leap:true, s:[2042,3,22], len:29, iljin:'기미' },
  { l:2044, m:8, d:1, leap:false, s:[2044,9,21], len:30, iljin:'계유' },
  { l:2045, m:1, d:1, leap:false, s:[2045,2,17], len:30, iljin:'임인' },
  { l:2050, m:1, d:1, leap:false, s:[2050,1,23], len:30, iljin:'계묘' }
];

/* 그 양력 날짜의 일진 (KASI) */
var DAY_CASES = [
  { s:[1899,2,10], iljin:'기유' },
  { s:[1961,2,15], iljin:'기묘' },
  { s:[2023,1,22], iljin:'경진' },
  { s:[1933,2,24], iljin:'신유' },
  { s:[1995,3,1], iljin:'신묘' },
  { s:[1905,4,5], iljin:'갑술' },
  { s:[1967,4,10], iljin:'갑진' },
  { s:[2029,4,14], iljin:'갑술' },
  { s:[1939,5,19], iljin:'병진' },
  { s:[2001,4,24], iljin:'정사' },
  { s:[1911,5,28], iljin:'무술' },
  { s:[1973,6,1], iljin:'무진' },
  { s:[2035,6,6], iljin:'무술' },
  { s:[1945,7,9], iljin:'기묘' },
  { s:[2007,7,14], iljin:'기유' },
  { s:[1917,8,18], iljin:'임진' },
  { s:[1979,8,23], iljin:'임술' },
  { s:[2041,7,28], iljin:'임술' },
  { s:[1951,9,1], iljin:'갑진' },
  { s:[2013,9,5], iljin:'갑술' },
  { s:[1923,10,10], iljin:'병진' },
  { s:[1985,10,14], iljin:'병술' },
  { s:[2047,10,19], iljin:'병진' },
  { s:[1957,11,22], iljin:'무술' },
  { s:[2019,10,28], iljin:'무술' },
  { s:[1929,12,1], iljin:'경진' },
  { s:[1991,12,6], iljin:'경술' },
  { s:[1902,1,10], iljin:'계사' },
  { s:[1964,1,15], iljin:'계해' },
  { s:[2026,1,19], iljin:'계사' }
];

/* KASI 달력자료 24절기 (2021~2028). [이름, 월, 일, 시, 분] — 한국 표준시 */
var TERM_CASES = {
  2021: [['소한',1,5,12,23], ['대한',1,20,5,40], ['입춘',2,3,23,59], ['우수',2,18,19,44], ['경칩',3,5,17,54], ['춘분',3,20,18,37], ['청명',4,4,22,35], ['곡우',4,20,5,33], ['입하',5,5,15,47], ['소만',5,21,4,37], ['망종',6,5,19,52], ['하지',6,21,12,32], ['소서',7,7,6,5], ['대서',7,22,23,26], ['입추',8,7,15,54], ['처서',8,23,6,35], ['백로',9,7,18,53], ['추분',9,23,4,21], ['한로',10,8,10,39], ['상강',10,23,13,51], ['입동',11,7,13,59], ['소설',11,22,11,34], ['대설',12,7,6,57], ['동지',12,22,0,59]],
  2022: [['소한',1,5,18,14], ['대한',1,20,11,39], ['입춘',2,4,5,51], ['우수',2,19,1,43], ['경칩',3,5,23,44], ['춘분',3,21,0,33], ['청명',4,5,4,20], ['곡우',4,20,11,24], ['입하',5,5,21,26], ['소만',5,21,10,23], ['망종',6,6,1,26], ['하지',6,21,18,14], ['소서',7,7,11,38], ['대서',7,23,5,7], ['입추',8,7,21,29], ['처서',8,23,12,16], ['백로',9,8,0,32], ['추분',9,23,10,4], ['한로',10,8,16,22], ['상강',10,23,19,36], ['입동',11,7,19,45], ['소설',11,22,17,20], ['대설',12,7,12,46], ['동지',12,22,6,48]],
  2023: [['소한',1,6,0,5], ['대한',1,20,17,30], ['입춘',2,4,11,43], ['우수',2,19,7,34], ['경칩',3,6,5,36], ['춘분',3,21,6,24], ['청명',4,5,10,13], ['곡우',4,20,17,14], ['입하',5,6,3,19], ['소만',5,21,16,9], ['망종',6,6,7,18], ['하지',6,21,23,58], ['소서',7,7,17,31], ['대서',7,23,10,50], ['입추',8,8,3,23], ['처서',8,23,18,1], ['백로',9,8,6,27], ['추분',9,23,15,50], ['한로',10,8,22,16], ['상강',10,24,1,21], ['입동',11,8,1,36], ['소설',11,22,23,3], ['대설',12,7,18,33], ['동지',12,22,12,27]],
  2024: [['소한',1,6,5,49], ['대한',1,20,23,7], ['입춘',2,4,17,27], ['우수',2,19,13,13], ['경칩',3,5,11,23], ['춘분',3,20,12,6], ['청명',4,4,16,2], ['곡우',4,19,23,0], ['입하',5,5,9,10], ['소만',5,20,22,0], ['망종',6,5,13,10], ['하지',6,21,5,51], ['소서',7,6,23,20], ['대서',7,22,16,44], ['입추',8,7,9,9], ['처서',8,22,23,55], ['백로',9,7,12,11], ['추분',9,22,21,44], ['한로',10,8,4,0], ['상강',10,23,7,15], ['입동',11,7,7,20], ['소설',11,22,4,56], ['대설',12,7,0,17], ['동지',12,21,18,21]],
  2025: [['소한',1,5,11,33], ['대한',1,20,5,0], ['입춘',2,3,23,10], ['우수',2,18,19,7], ['경칩',3,5,17,7], ['춘분',3,20,18,1], ['청명',4,4,21,49], ['곡우',4,20,4,56], ['입하',5,5,14,57], ['소만',5,21,3,55], ['망종',6,5,18,57], ['하지',6,21,11,42], ['소서',7,7,5,5], ['대서',7,22,22,29], ['입추',8,7,14,52], ['처서',8,23,5,34], ['백로',9,7,17,52], ['추분',9,23,3,19], ['한로',10,8,9,41], ['상강',10,23,12,51], ['입동',11,7,13,4], ['소설',11,22,10,36], ['대설',12,7,6,5], ['동지',12,22,0,3]],
  2026: [['소한',1,5,17,23], ['대한',1,20,10,45], ['입춘',2,4,5,2], ['우수',2,19,0,52], ['경칩',3,5,22,59], ['춘분',3,20,23,46], ['청명',4,5,3,40], ['곡우',4,20,10,39], ['입하',5,5,20,49], ['소만',5,21,9,37], ['망종',6,6,0,48], ['하지',6,21,17,25], ['소서',7,7,10,57], ['대서',7,23,4,13], ['입추',8,7,20,43], ['처서',8,23,11,19], ['백로',9,7,23,41], ['추분',9,23,9,5], ['한로',10,8,15,29], ['상강',10,23,18,38], ['입동',11,7,18,52], ['소설',11,22,16,23], ['대설',12,7,11,53], ['동지',12,22,5,50]],
  2027: [['소한',1,5,23,10], ['대한',1,20,16,30], ['입춘',2,4,10,46], ['우수',2,19,6,33], ['경칩',3,6,4,40], ['춘분',3,21,5,25], ['청명',4,5,9,17], ['곡우',4,20,16,18], ['입하',5,6,2,25], ['소만',5,21,15,18], ['망종',6,6,6,26], ['하지',6,21,23,11], ['소서',7,7,16,37], ['대서',7,23,10,5], ['입추',8,8,2,27], ['처서',8,23,17,14], ['백로',9,8,5,28], ['추분',9,23,15,2], ['한로',10,8,21,17], ['상강',10,24,0,33], ['입동',11,8,0,39], ['소설',11,22,22,16], ['대설',12,7,17,38], ['동지',12,22,11,42]],
  2028: [['소한',1,6,4,55], ['대한',1,20,22,22], ['입춘',2,4,16,31], ['우수',2,19,12,26], ['경칩',3,5,10,25], ['춘분',3,20,11,17], ['청명',4,4,15,3], ['곡우',4,19,22,9], ['입하',5,5,8,12], ['소만',5,20,21,10], ['망종',6,5,12,16], ['하지',6,21,5,2], ['소서',7,6,22,30], ['대서',7,22,15,54], ['입추',8,7,8,21], ['처서',8,22,23,1], ['백로',9,7,11,22], ['추분',9,22,20,45], ['한로',10,8,3,9], ['상강',10,23,6,13], ['입동',11,7,6,27], ['소설',11,22,3,54], ['대설',12,6,23,25], ['동지',12,21,17,20]]
};

/* 공개 만세력 화면값 대조 (시크릿사주, 2026-12-02 확인). 진태양시에 균시차를 넣는 기준이라
   우리 엔진도 trueSolar:'longitude+equation' 으로 맞춰 비교한다. */
var SAJU_CASES = [
  { who: 'A', input: { y: 1990, m: 5, d: 15, h: 10, mi: 30, gender: 'male', lat: 37.5665, lon: 126.978 },
    expect: '경오 신사 경진 신사', ts: '10:01', site: 'https://secretsaju.com/manseryeok' },
  { who: 'B', input: { y: 1985, m: 3, d: 10, h: 0, mi: 30, gender: 'female', lat: 37.5665, lon: 126.978 },
    expect: '을축 기묘 무신 임자', ts: '23:46', site: 'https://secretsaju.com/manseryeok' },
  { who: 'C', input: { y: 2000, m: 1, d: 1, h: 12, mi: 30, gender: 'male', lat: 37.5665, lon: 126.978 },
    expect: '기묘 병자 무오 무오', ts: '11:55', site: 'https://secretsaju.com/manseryeok' },
  { who: 'D', input: { y: 1955, m: 8, d: 15, h: 23, mi: 40, gender: 'female', lat: 37.5665, lon: 126.978 },
    expect: '을미 갑신 무신 계해', ts: '22:34', site: 'https://secretsaju.com/manseryeok' },
  { who: 'E', input: { y: 2024, m: 2, d: 4, h: 12, mi: 40, gender: 'female', lat: 37.5665, lon: 126.978 },
    expect: '계묘 을축 무술 무오', ts: '11:54', site: 'https://secretsaju.com/manseryeok' }
];

/* ===================== 검사 도구 ===================== */
var results = [];
var failures = [];
function section(name) { results.push({ name: name, pass: 0, fail: 0, note: '' }); return results[results.length - 1]; }
function ok(sec, cond, detail) {
  if (cond) { sec.pass++; } else { sec.fail++; if (failures.length < 40) failures.push(sec.name + ' — ' + detail); }
}
function pillarsOf(r) {
  return [r.pillars.year.ganzi, r.pillars.month.ganzi, r.pillars.day.ganzi, r.pillars.hour ? r.pillars.hour.ganzi : '—'].join(' ');
}
function pad(n) { return (n < 10 ? '0' : '') + n; }

console.log('');
console.log('=== 사주 만세력 엔진 검증 ===');
console.log('엔진 saju ' + S.version + ' · 지원 범위 양력 ' + S.RANGE.solarFrom.y + '~' + S.RANGE.solarTo.y);
console.log('');

/* ===================== [1] 음양력 변환 ===================== */
(function () {
  var sec = section('[1] 음양력 변환 (KASI 공표 대조표)');
  LUNAR_CASES.forEach(function (c) {
    var toSolar = S.lunarToSolar(c.l, c.m, c.d, c.leap);
    var good1 = !!toSolar && toSolar.y === c.s[0] && toSolar.m === c.s[1] && toSolar.d === c.s[2];
    ok(sec, good1, '음 ' + c.l + '-' + c.m + '-' + c.d + (c.leap ? '(윤)' : '') + ' → 기대 ' + c.s.join('-') + ', 실제 ' + (toSolar ? [toSolar.y, toSolar.m, toSolar.d].join('-') : 'null'));
    var back = S.solarToLunar(c.s[0], c.s[1], c.s[2]);
    var good2 = !!back && back.y === c.l && back.m === c.m && back.d === c.d && !!back.leap === !!c.leap;
    ok(sec, good2, '양 ' + c.s.join('-') + ' → 기대 음 ' + c.l + '-' + c.m + '-' + c.d + (c.leap ? '(윤)' : '') + ', 실제 ' + (back ? back.y + '-' + back.m + '-' + back.d + (back.leap ? '(윤)' : '') : 'null'));
    // 달 길이(29/30)도 KASI 값과 같아야 한다
    var months = S.lunarMonths(c.l);
    var mo = months.filter(function (x) { return x.m === c.m && !!x.leap === !!c.leap; })[0];
    ok(sec, mo && mo.len === c.len, '음 ' + c.l + '-' + c.m + ' 달 길이 기대 ' + c.len + ', 실제 ' + (mo ? mo.len : 'null'));
  });
  sec.note = LUNAR_CASES.length + '건 × (음→양, 양→음, 달 길이)';
})();

/* ===================== [2] 일진 ===================== */
(function () {
  var sec = section('[2] 일진 60갑자 (KASI 공표 일진)');
  var anchor = S.dayGanzi(1900, 1, 1);
  ok(sec, anchor.ko === '갑술', '1900-01-01 앵커: 기대 갑술, 실제 ' + anchor.ko);
  sec.note = '1900-01-01 = ' + anchor.ko + '일 (JDN+49)';
  DAY_CASES.forEach(function (c) {
    var g = S.dayGanzi(c.s[0], c.s[1], c.s[2]);
    ok(sec, g.ko === c.iljin, c.s.join('-') + ' 기대 ' + c.iljin + ', 실제 ' + g.ko);
  });
})();

/* ===================== [3] 24절기 ===================== */
(function () {
  var sec = section('[3] 24절기 시각 (KASI 2021~2028)');
  var n = 0, maxDiff = 0, maxAt = '';
  Object.keys(TERM_CASES).forEach(function (y) {
    var terms = S.solarTerms(Number(y), 'Asia/Seoul');
    TERM_CASES[y].forEach(function (t) {
      var name = t[0], mo = t[1], dd = t[2], hh = t[3], mi = t[4];
      var got = terms.filter(function (x) { return x.name === name; })[0];
      if (!got) { ok(sec, false, y + ' ' + name + ' 절기를 찾지 못함'); return; }
      var sameDay = got.local.m === mo && got.local.d === dd;
      var diffSec = ((got.local.h * 60 + got.local.mi + got.local.s / 60) - (hh * 60 + mi)) * 60;
      if (sameDay) { n++; if (Math.abs(diffSec) > Math.abs(maxDiff)) { maxDiff = diffSec; maxAt = y + ' ' + name; } }
      ok(sec, sameDay && Math.abs(diffSec) <= 60,
        y + ' ' + name + ' 기대 ' + mo + '/' + dd + ' ' + pad(hh) + ':' + pad(mi) + ', 실제 ' + got.local.m + '/' + got.local.d + ' ' + pad(got.local.h) + ':' + pad(got.local.mi) + ':' + pad(got.local.s) + ' (차 ' + Math.round(diffSec) + '초)');
    });
  });
  sec.note = n + '건, 최대 차이 ' + Math.round(maxDiff) + '초 (' + maxAt + ')';
})();

/* ===================== [4] 사주 네 기둥 ===================== */
(function () {
  var sec = section('[4] 사주 네 기둥 (공개 만세력 대조)');
  SAJU_CASES.forEach(function (c) {
    var inp = Object.assign({}, c.input, { trueSolar: 'longitude+equation' });
    var r = S.compute(inp);
    var got = r.ok ? pillarsOf(r) : 'ERR';
    ok(sec, got === c.expect, c.who + ' ' + c.input.y + '-' + c.input.m + '-' + c.input.d + ' ' + pad(c.input.h) + ':' + pad(c.input.mi) + ' 기대 [' + c.expect + '] 실제 [' + got + ']');
    if (r.ok && c.ts) {
      // 표시 분 단위는 ±1분까지 같은 값으로 본다(균시차 근사식 오차). 기둥이 같으면 결과에는 영향이 없다.
      var toMin = function (s) { var p = s.split(':'); return Number(p[0]) * 60 + Number(p[1]); };
      var diff = Math.abs(toMin(r.time.trueSolar) - toMin(c.ts));
      ok(sec, diff <= 1, c.who + ' 진태양시 기대 ' + c.ts + ', 실제 ' + r.time.trueSolar + ' (차 ' + diff + '분)');
    }
  });
})();

/* ===================== [5] 경계·오류 처리 ===================== */
(function () {
  var sec = section('[5] 경계·오류 처리');
  var r1 = S.compute({ y: 1899, m: 12, d: 31, gender: 'male' });
  ok(sec, r1.ok === false && r1.error === 'out_of_range', '1899-12-31 은 out_of_range 여야 함 (' + r1.error + ')');
  var r2 = S.compute({ y: 2051, m: 1, d: 1, gender: 'male' });
  ok(sec, r2.ok === false && r2.error === 'out_of_range', '2051-01-01 은 out_of_range 여야 함 (' + r2.error + ')');
  var r3 = S.compute({ calendar: 'lunar', y: 2026, m: 6, d: 15, leap: true, h: 7, gender: 'male' });
  ok(sec, r3.ok === false, '2026년 윤6월(없는 달) 은 오류여야 함 (' + r3.error + ')');
  var r4 = S.compute({ calendar: 'lunar', y: 2025, m: 6, d: 15, leap: true, h: 7, gender: 'male', lat: 37.5, lon: 127 });
  ok(sec, r4.ok && r4.birth.solar.y === 2025 && r4.birth.solar.m === 8 && r4.birth.solar.d === 8,
    '음 2025 윤6-15 = 양 2025-08-08 이어야 함 (' + (r4.ok ? r4.birth.solar.y + '-' + r4.birth.solar.m + '-' + r4.birth.solar.d : r4.error) + ')');
  var r5 = S.compute({ y: 1980, m: 6, d: 10, timeKnown: false, gender: 'male', lat: 37.5, lon: 127 });
  ok(sec, r5.ok && r5.pillars.hour === null && r5.warnings.indexOf('time_unknown') >= 0, '시각 미상이면 시주가 비어야 함');
  var r6 = S.compute({ y: 2026, m: 12, d: 2, h: 23, mi: 50, gender: 'male', lat: 37.5, lon: 127, ziHour: 'jo' });
  var r7 = S.compute({ y: 2026, m: 12, d: 2, h: 23, mi: 50, gender: 'male', lat: 37.5, lon: 127, ziHour: 'ya' });
  ok(sec, r6.ok && r7.ok && r6.pillars.day.ganzi !== r7.pillars.day.ganzi,
    '조자시/야자시는 23시대 출생에서 일주가 달라야 함 (' + (r6.pillars && r6.pillars.day.ganzi) + ' vs ' + (r7.pillars && r7.pillars.day.ganzi) + ')');
  var r8 = S.compute({ y: 2026, m: 2, d: 4, h: 5, mi: 0, gender: 'male', lat: 37.5, lon: 127 });
  ok(sec, r8.ok && r8.warnings.indexOf('near_term_boundary') >= 0, '입춘 1분 전 출생은 near_term_boundary 경고가 있어야 함');
  var r9 = S.compute({ y: 2026, m: 2, d: 4, h: 5, mi: 2, gender: 'male', lat: 37.5, lon: 127 });
  ok(sec, r9.ok && r9.pillars.year.ganzi === '병오', '입춘(05:02) 뒤 출생은 병오년이어야 함');
  var r10 = S.compute({ y: 2026, m: 2, d: 4, h: 4, mi: 58, gender: 'male', lat: 37.5, lon: 127 });
  ok(sec, r10.ok && r10.pillars.year.ganzi === '을사', '입춘 전 출생은 을사년이어야 함');
  var r11 = S.compute({ y: 1990, m: 5, d: 15, h: 10, mi: 30, lat: 37.5, lon: 127 });
  ok(sec, r11.ok && r11.daewoon === null && r11.warnings.indexOf('gender_required_for_daewoon') >= 0,
    '성별이 없으면 대운을 만들지 않고 경고해야 함');
})();

/* ===================== [6] 절입 경계 전환 ===================== */
(function () {
  var sec = section('[6] 절입 경계에서 월주·년주가 바뀌는지');
  var years = [1900, 1935, 1962, 1979, 1995, 2008, 2017, 2026, 2044, 2050];
  var checks = 0, bad = 0;
  years.forEach(function (y) {
    var terms = S.solarTerms(y, 'Asia/Seoul');
    terms.forEach(function (t) {
      var off = t.offsetMinutes;
      function at(deltaMin) {
        var jd = t.jdUT + deltaMin / 1440 + off / 1440;   // 그 지역 표준시로 환산한 율리우스일
        var J = Math.floor(jd + 0.5);                      // 그 지역 날짜의 율리우스 적일
        var frac = jd + 0.5 - J;                           // 자정부터 흐른 날의 비율
        var d = S.jdnToDate(J);
        var mins = Math.round(frac * 1440) % 1440;
        return { y: d.y, m: d.m, d: d.d, h: Math.floor(mins / 60) % 24, mi: mins % 60 };
      }
      var a = at(-3), b = at(3);
      var ra = S.compute({ y: a.y, m: a.m, d: a.d, h: a.h, mi: a.mi, gender: 'male', lat: 37.5, lon: 127 });
      var rb = S.compute({ y: b.y, m: b.m, d: b.d, h: b.h, mi: b.mi, gender: 'male', lat: 37.5, lon: 127 });
      if (!ra.ok || !rb.ok) return;
      checks++;
      var changed = ra.pillars.month.ganzi !== rb.pillars.month.ganzi;
      var yearChanged = ra.pillars.year.ganzi !== rb.pillars.year.ganzi;
      // 節 12개는 월주가 바뀌고, 중기 12개는 월주가 그대로여야 한다
      var want = t.type === '절';
      var good = (changed === want) && (t.name !== '입춘' || yearChanged);
      if (!good) bad++;
      ok(sec, good, y + ' ' + t.name + ' 경계: 월주 변화 ' + changed + ' (기대 ' + want + ')' + (t.name === '입춘' ? ', 년주 변화 ' + yearChanged : ''));
    });
  });
  sec.note = years.length + '개 해 × 24절기 = ' + checks + '개 경계 전후 비교';
})();

/* ===================== [7] 전 기간 왕복 ===================== */
(function () {
  var sec = section('[7] 전 기간 음↔양 왕복 (1900-01-31 ~ 2050-12-31)');
  var start = S.jdn(1900, 1, 31), end = S.jdn(2050, 12, 31);
  var n = 0, bad = 0, firstBad = null;
  for (var J = start; J <= end; J++) {
    var d = S.jdnToDate(J);
    var l = S.solarToLunar(d.y, d.m, d.d);
    if (!l) { bad++; if (!firstBad) firstBad = d.y + '-' + d.m + '-' + d.d + ' → null'; continue; }
    var back = S.lunarToSolar(l.y, l.m, l.d, l.leap);
    if (!back || back.y !== d.y || back.m !== d.m || back.d !== d.d) {
      bad++; if (!firstBad) firstBad = d.y + '-' + d.m + '-' + d.d + ' → ' + JSON.stringify(back);
    }
    n++;
  }
  ok(sec, bad === 0, '왕복 실패 ' + bad + '건, 첫 실패 ' + firstBad);
  sec.note = n.toLocaleString() + '일 왕복';
})();

/* ===================== 결과 ===================== */
var totalPass = 0, totalFail = 0;
console.log('검사                                                      통과   실패');
console.log('----------------------------------------------------------------------');
results.forEach(function (r) {
  totalPass += r.pass; totalFail += r.fail;
  var name = r.name;
  while (name.length < 54) name += ' ';
  console.log(name + ' ' + String(r.pass).padStart(5) + '  ' + String(r.fail).padStart(5) + (r.note ? '   ' + r.note : ''));
});
console.log('----------------------------------------------------------------------');
console.log('합계 ' + (totalPass + totalFail) + '건 — 통과 ' + totalPass + ', 실패 ' + totalFail);
if (failures.length) {
  console.log('');
  console.log('실패 목록:');
  failures.forEach(function (f) { console.log('  · ' + f); });
}

console.log('');
console.log('=== 사주 네 기둥 대조표 (공개 만세력: 시크릿사주, 2026-12-02 확인) ===');
console.log('출생(양력)                 성별   참조 사이트   우리 엔진     일치');
SAJU_CASES.forEach(function (c) {
  var inp = Object.assign({}, c.input, { trueSolar: 'longitude+equation' });
  var r = S.compute(inp);
  var got = r.ok ? pillarsOf(r) : 'ERR';
  var when = c.input.y + '-' + pad(c.input.m) + '-' + pad(c.input.d) + ' ' + pad(c.input.h) + ':' + pad(c.input.mi);
  while (when.length < 26) when += ' ';
  var gender = c.input.gender === 'male' ? '남' : '여';
  console.log(when + '  ' + gender + '     ' + c.expect + '   ' + got + '   ' + (got === c.expect ? '○' : '×'));
});

process.exit(totalFail === 0 ? 0 : 1);
