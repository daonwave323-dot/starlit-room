/* 별빛 서재 · 이번 주 하늘 (2026-12-03)
   engine/astro.js 의 실제 천체 계산만 씁니다. 지어낸 위치·역행·달 위상은 없습니다.
   - 기준: 매일 낮 12시(KST·서울). 태양~명왕성 10개의 황경 → 별자리·역행
   - 별자리 이동(ingress)과 역행 시작·끝은 날마다 값을 비교해 찾습니다.
   - 달 위상은 달 황경 − 태양 황경으로 계산합니다(0° 신월 · 180° 보름달). */
(function () {
  'use strict';
  var A = window.Astro;
  if (!A) return;

  var SIGNS_KO = ['양자리', '황소자리', '쌍둥이자리', '게자리', '사자자리', '처녀자리',
    '천칭자리', '전갈자리', '사수자리', '염소자리', '물병자리', '물고기자리'];

  /* 행성별 한 줄 — 별자리 이름을 받아 문장을 만든다 */
  var PLANET_LINE = {
    sun: '이번 주의 중심은 {sign}에 있습니다. 해가 지나는 자리가 그 주의 주제가 된다고 읽습니다.',
    moon: '달이 {sign}를 지나며 그날의 기분을 만듭니다. 하루 단위로 마음의 결이 바뀝니다.',
    mercury: '생각과 말, 오가는 연락이 {sign}의 방식으로 움직입니다.',
    venus: '마음과 관계, 그리고 돈을 쓰는 결이 {sign} 쪽으로 기웁니다.',
    mars: '행동의 속도와 부딪히는 방식이 {sign}의 결을 띱니다.',
    jupiter: '넓히고 늘리는 일은 {sign}에서 자랍니다.',
    saturn: '세워 두고 오래 가는 것들을 {sign}에서 다시 봅니다.',
    uranus: '예상하지 못한 변화가 {sign}에서 올라옵니다.',
    neptune: '경계가 흐려지는 자리가 {sign}에 있습니다. 확인이 필요한 주입니다.',
    pluto: '깊은 곳에서 바뀌는 것이 {sign}에 있습니다.'
  };
  var SIGN_ADJ = {
    aries: '먼저 움직이는', taurus: '천천히 단단해지는', gemini: '가볍게 오가는',
    cancer: '품고 지키는', leo: '드러내고 빛나는', virgo: '정확하게 다듬는',
    libra: '균형을 맞추는', scorpio: '깊이 파고드는', sagittarius: '넓게 보고 멀리 가는',
    capricorn: '쌓아 올리는', aquarius: '다르게 보는', pisces: '스며들어 느끼는'
  };
  var PRIORITY = ['mercury', 'venus', 'mars', 'sun', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

  function kstDate(offset) {
    var n = new Date();
    var k = new Date(n.getTime() + (n.getTimezoneOffset() + 540) * 60000);
    return new Date(k.getFullYear(), k.getMonth(), k.getDate() + (offset || 0), 12, 0, 0);
  }
  function md(d) { return (d.getMonth() + 1) + '/' + d.getDate(); }
  function dow(d) { return ['일', '월', '화', '수', '목', '금', '토'][d.getDay()]; }

  function dayChart(d) {
    var ch = A.computeChart({
      y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(),
      h: 12, mi: 0, city: 'seoul'
    });
    return ch && ch.ok !== false ? ch : null;
  }

  function phaseOf(ch) {
    var sun = ch.planets[0].lon, moon = ch.planets[1].lon;
    var diff = ((moon - sun) % 360 + 360) % 360;
    var label;
    if (diff < 11.25 || diff >= 348.75) label = '신월';
    else if (diff < 78.75) label = '초승달';
    else if (diff < 101.25) label = '상현달';
    else if (diff < 168.75) label = '차오르는 달';
    else if (diff < 191.25) label = '보름달';
    else if (diff < 258.75) label = '기우는 달';
    else if (diff < 281.25) label = '하현달';
    else label = '그믐달';
    return { diff: diff, label: label };
  }

  var cache = null, cacheKey = '';

  function week(fromOffset) {
    var start = kstDate(fromOffset || 0);
    var key = start.getFullYear() + '-' + (start.getMonth() + 1) + '-' + start.getDate();
    if (cache && cacheKey === key) return cache;

    var days = [], charts = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12, 0, 0);
      var ch = dayChart(d);
      charts.push(ch);
      if (!ch) continue;
      var ph = phaseOf(ch);
      days.push({
        date: d, md: md(d), dow: dow(d),
        phase: ph.label, phaseDiff: ph.diff,
        moonKo: ch.planets[1].signKo, sunKo: ch.planets[0].signKo
      });
    }
    if (!charts[0]) return null;

    var planets = [], events = [];

    for (var k = 0; k < charts[0].planets.length; k++) {
      var p0 = charts[0].planets[k], p1 = charts[charts.length - 1].planets[k];
      var moved = p0.sign !== p1.sign;
      var notes = [];
      var isMoon = p0.key === 'moon';   /* 달은 일주일에 두세 번 별자리를 옮겨 사건으로 세지 않는다 */
      /* 별자리 이동 — 날마다 별자리를 비교해 넘어간 날을 잡는다 */
      for (var j = 1; j < charts.length; j++) {
        if (!charts[j]) continue;
        var prev = charts[j - 1].planets[k], cur = charts[j].planets[k];
        if (prev.sign !== cur.sign && !isMoon) {
          var wd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + j, 12, 0, 0);
          var ev = { planet: cur.ko, key: cur.key, kind: 'ingress', date: md(wd),
            text: cur.ko + ', ' + md(wd) + ' ' + cur.signKo + '로' };
          events.push(ev); notes.push(ev.text);
        }
        if (prev.retrograde !== cur.retrograde) {
          var ws = new Date(start.getFullYear(), start.getMonth(), start.getDate() + j, 12, 0, 0);
          var st = { planet: cur.ko, key: cur.key, kind: 'station', date: md(ws),
            text: cur.ko + ' ' + (cur.retrograde ? '역행 시작' : '역행 끝') };
          events.push(st); notes.push(st.text);
        }
      }
      /* 화면에는 이번 주 시작일(오늘) 자리를 적고, 옮겨 간 행성은 event 에 따로 남긴다 */
      planets.push({
        key: p0.key, ko: p0.ko, sign: p0.sign, signKo: p0.signKo, deg: p0.deg,
        adj: SIGN_ADJ[p0.sign] || '', retro: p0.retrograde, moved: moved, event: notes.join(' · ')
      });
    }

    /* 달 위상 사건 — 신월(0°)과 보름달(180°) 경계를 지나는 날 */
    var moonEvents = [];
    for (var n = 1; n < days.length; n++) {
      var a = days[n - 1].phaseDiff, b = days[n].phaseDiff;
      if (a > b && a > 300 && b < 60) moonEvents.push({ date: days[n].md, text: days[n].md + ' 신월' });
      if (a < b && a < 180 && b >= 180) moonEvents.push({ date: days[n].md, text: days[n].md + ' 보름달' });
    }

    /* 대표 문장 — 개인 행성의 이동 → 역행 → 달 위상 → 지금 위치 */
    function pickByPriority(list) {
      for (var q = 0; q < PRIORITY.length; q++) {
        for (var r = 0; r < list.length; r++) if (list[r].key === PRIORITY[q]) return list[r];
      }
      return list[0] || null;
    }
    var ingress = events.filter(function (e) { return e.kind === 'ingress'; })
      .sort(function (x, y) { var a = +x.date.split('/')[1], b = +y.date.split('/')[1]; return a - b; });
    var ing = ingress[0] || null;   /* 이번 주에 가장 먼저 옮겨 간 행성을 대표 문장으로 */
    var sta = events.filter(function (e) { return e.kind === 'station'; })[0] || null;
    var moo = moonEvents[0] || null;
    var headline = '';
    var used = [];
    if (ing) { headline = ing.text; used.push(ing); }
    else if (sta) { headline = sta.date + ' ' + sta.text; used.push(sta); }
    else if (moo) { headline = moo.text; used.push(moo); }
    else {
      var pm = planets.filter(function (p) { return p.key === 'mercury'; })[0] || planets[0];
      headline = pm.ko + ' ' + pm.signKo + ' ' + (pm.retro ? '역행' : '순행');
    }
    var extras = [];
    if (moo && used.indexOf(moo) < 0) extras.push(moo.text);
    events.forEach(function (e) {
      if (used.indexOf(e) >= 0) return;
      if (e.kind === 'ingress') extras.push(e.text);
      else if (e.kind === 'station' && extras.length < 2) extras.push(e.date + ' ' + e.text);
    });
    var sub = extras.slice(0, 2).join(' · ');

    var out = {
      range: md(start) + '~' + md(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)),
      startMd: md(start), endMd: md(new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)),
      headline: headline,
      sub: sub,
      days: days,
      planets: planets,
      events: events,
      moonEvents: moonEvents,
      basis: start.getFullYear() + '년 ' + (start.getMonth() + 1) + '월 ' + start.getDate() + '일 12:00 KST 기준 · engine/astro.js(VSOP87D) 계산'
    };
    cache = out; cacheKey = key;
    return out;
  }

  function planetLine(p) {
    var tpl = PLANET_LINE[p.key] || '{sign}에 있습니다.';
    var line = tpl.replace(/\{sign\}/g, p.signKo);
    if (p.retro) line += ' 지금은 역행 중이라 겉으로 드러나는 속도가 느립니다.';
    return line;
  }

  window.SKY = { week: week, line: planetLine, SIGN_ADJ: SIGN_ADJ, SIGNS_KO: SIGNS_KO };
}());
