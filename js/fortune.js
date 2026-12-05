/* 달빛 서재 · 점수 계산 (2026-12-03)
   - 하루 점수 : 태어난 해의 별자리(태양)와 그날 달이 지나는 자리의 거리 + 달의 위상 + 요일
   - 한 달 달력 : 같은 규칙으로 날마다 계산 (없는 날을 지어내지 않습니다)
   - 30일 흐름 : 같은 규칙
   - 궁합 점수 : 두 사람의 태양·달 원소 관계 + 금성·화성의 교차 각도
   화면에는 계산 규칙을 함께 적습니다. 점수는 오락용이며 미래를 확정하지 않습니다. */
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  var PHASE = [
    { max: 22.5, ko: '신월', add: 2 },
    { max: 67.5, ko: '초승달', add: 3 },
    { max: 112.5, ko: '상현', add: 1 },
    { max: 157.5, ko: '차오르는 달', add: 3 },
    { max: 202.5, ko: '보름달', add: 5 },
    { max: 247.5, ko: '기우는 달', add: -1 },
    { max: 270, ko: '하현', add: -2 },
    { max: 337.5, ko: '하현', add: -2 },
    { max: 360, ko: '그믐달', add: -4 }
  ];
  var REL = [8, 3, 6, -9, 9, 1, -6];   /* 같은 · 옆 · 육분 · 사분 · 삼분 · 없음 · 대립 */
  var REL_KO = ['같은 자리', '한 자리 옆', '두 자리 옆(육분)', '세 자리 옆(사분)', '네 자리 옆(삼분)', '다섯 자리 옆', '정반대'];
  var DOW = [ -2, 1, 0, 1, 2, 0, -1 ];  /* 일 월 화 수 목 금 토 */

  function pad(n) { return S.pad(n); }
  function key(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  function phaseOf(jd) {
    var sun = S.posAt('sun', jd), moon = S.posAt('moon', jd);
    var diff = ((moon.lon - sun.lon) % 360 + 360) % 360;
    for (var i = 0; i < PHASE.length; i++) if (diff < PHASE[i].max) return PHASE[i];
    return PHASE[PHASE.length - 1];
  }

  /* 하루 점수 — sunSign 은 태어난 날의 해 자리 */
  function dayScore(date, sunSign, jd) {
    if (!sunSign) sunSign = 'aquarius';
    var d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
    var j = jd || S.jdAt(d.getFullYear(), d.getMonth() + 1, d.getDate(), 12);
    var moon = S.posAt('moon', j);
    var diff = ((S.SIGNS.indexOf(moon.sign) - S.SIGNS.indexOf(sunSign)) % 12 + 12) % 12;
    var rel = Math.min(diff, 6);
    if (diff > 6) rel = 12 - diff === 6 ? 6 : 12 - diff;
    var relIdx = Math.min(((S.SIGNS.indexOf(moon.sign) - S.SIGNS.indexOf(sunSign)) % 12 + 12) % 12, 6);
    var ph = phaseOf(j);
    var raw = 62 + (REL[relIdx] || 0) + ph.add + DOW[d.getDay()];
    var score = Math.max(35, Math.min(97, Math.round(raw)));
    return {
      date: key(d), score: score, moon: moon.sign, moonKo: moon.signKo,
      phase: ph.ko, rel: REL_KO[relIdx], band: bandOf(score), line: lineOf(score, moon.signKo, ph.ko)
    };
  }

  function bandOf(v) {
    if (v >= 88) return '아주 좋은 날';
    if (v >= 80) return '편하게 흐르는 날';
    if (v >= 70) return '무난한 날';
    if (v >= 60) return '조심스러운 날';
    return '힘을 빼는 날';
  }
  function lineOf(v, moonKo, phaseKo) {
    var head = moonKo + '의 달이 ' + phaseKo + '으로 지나는 날, ';
    if (v >= 88) return head + '미뤄 둔 일을 꺼내기에 좋습니다. 오늘 결정한 하나는 오래 갑니다.';
    if (v >= 80) return head + '편하게 흐르는 날입니다. 작은 표현 하나면 충분해요.';
    if (v >= 70) return head + '무난하게 흐릅니다. 정한 순서대로 하루를 보내 보세요.';
    if (v >= 60) return head + '한 박자 늦추는 게 좋습니다. 중요한 결정은 내일로 미뤄도 됩니다.';
    return head + '힘을 빼는 날입니다. 새로 벌이기보다 쉬는 쪽을 골라 보세요.';
  }

  /* 이번 달 + 다음 달 */
  function monthGrid(year, month, sunSign) {
    var first = new Date(year, month - 1, 1);
    var last = new Date(year, month, 0);
    var startPad = first.getDay();
    var cells = [];
    for (var i = 0; i < startPad; i++) cells.push(null);
    for (var d = 1; d <= last.getDate(); d++) {
      var dt = new Date(year, month - 1, d);
      cells.push(dayScore(dt, sunSign));
    }
    return { year: year, month: month, cells: cells };
  }

  function nextDays(n, sunSign, from) {
    var out = [];
    var base = from || new Date();
    for (var i = 0; i < n; i++) {
      var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      out.push(dayScore(d, sunSign));
    }
    return out;
  }

  /* 궁합 — 두 사람의 태양·달 원소 + 금성·화성 교차 각도 */
  var FRIEND = { '불-공기': 1, '공기-불': 1, '흙-물': 1, '물-흙': 1 };
  var TENSE = { '불-물': 1, '물-불': 1, '흙-공기': 1, '공기-흙': 1 };
  function elPair(a, b) {
    if (a === b) return 10;
    if (FRIEND[a + '-' + b]) return 8;
    if (TENSE[a + '-' + b]) return -6;
    return 1;
  }
  function compat(chA, chB) {
    if (!chA || !chB || !chA.planets || !chB.planets) return null;
    var aSun = chA.planets[0], bSun = chB.planets[0];
    var aMoon = chA.planets[1], bMoon = chB.planets[1];
    var aVen = chA.planets[3], aMar = chA.planets[4];
    var bVen = chB.planets[3], bMar = chB.planets[4];
    var sunAdd = elPair(S.ELEM[aSun.sign], S.ELEM[bSun.sign]);
    var moonAdd = elPair(S.ELEM[aMoon.sign], S.ELEM[bMoon.sign]);
    var aspects = [], add = 0;
    [[aVen, bMar], [bVen, aMar]].forEach(function (pair) {
      var x = S.aspectBetween(pair[0].lon, pair[1].lon, true);
      if (!x) return;
      aspects.push(x);
      if (x.key === 'trine' || x.key === 'sextile') add += 6;
      else if (x.key === 'conjunction') add += 5;
      else if (x.key === 'square' || x.key === 'opposition') add -= 5;
    });
    var score = Math.max(25, Math.min(96, Math.round(55 + sunAdd + moonAdd + add)));
    var band = score >= 85 ? '아주 잘 맞는 사이' : score >= 75 ? '편하게 가는 사이' : score >= 62 ? '맞춰 가는 사이' : score >= 50 ? '속도를 맞추는 사이' : '서로 다른 것을 배우는 사이';
    return {
      score: score, band: band,
      sun: S.ELEM[aSun.sign], moon: S.ELEM[aMoon.sign],
      aspects: aspects, sunAdd: sunAdd, moonAdd: moonAdd, venusAdd: add,
      note: '태양 ' + aSun.signKo + ' × ' + bSun.signKo + ' · 달 ' + aMoon.signKo + ' × ' + bMoon.signKo +
        ' · 금성·화성 각도 ' + aspects.length + '개'
    };
  }

  window.FORTUNE = {
    dayScore: dayScore, monthGrid: monthGrid, nextDays: nextDays,
    compat: compat, bandOf: bandOf, key: key, phaseOf: phaseOf
  };
}());
