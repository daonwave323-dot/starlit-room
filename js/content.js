/* 달빛 서재 · 상세 화면의 본문 (2026-12-02)
   상품마다 { free, blur, full } 세 조각을 돌려줍니다.
     free — 앞부분, 그대로 보이는 전문
     blur — 잠금 위에 흐리게 깔 미리보기 (본문의 첫 문장)
     full — 결제 뒤에 열리는 심화
   문장은 엔진(engine/astro.js)과 이미 있는 콘텐츠 파일(data/*.js)에서만 가져옵니다. */
(function () {
  'use strict';
  var S = window.SL;

  /* 다른 작업이 원고를 data/*.json 으로 보내면 여기서 먼저 읽습니다 (없으면 내장 문장). */
  var SOURCES = {
    signs: 'data/signs.json',     /* { signs: [{id, ko, blocks:[{k,s:[...]}]}] } */
    tarot: 'data/tarot.json'      /* { cards: [{id, ko, kw, line, daily:[...]}] } */
  };

  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  var ELEM_LINE = {
    '불': '말과 행동이 먼저 나가기 쉬운 시간입니다. 보내기 전에 한 번만 더 읽어 보세요.',
    '흙': '몸이 하는 일에 마음이 따라오는 시간입니다. 손으로 정리하는 일이 잘 맞습니다.',
    '공기': '대화로 풀리는 시간입니다. 혼자 결론을 내리기보다 한 사람에게 말해 보세요.',
    '물': '기분의 결이 깊어지는 시간입니다. 예민해지면 자리를 잠깐 떠나 보세요.'
  };

  function phaseOf(el) {
    var list = (window.LUNA_DAILY && window.LUNA_DAILY.phase) || [{ max: 360, desc: '', ko: '' }];
    for (var i = 0; i < list.length; i++) if (el < list[i].max) return list[i];
    return list[0];
  }
  function planetKo(k) {
    var list = (window.PLANET_META || []);
    for (var i = 0; i < list.length; i++) if (list[i].key === k) return list[i].ko;
    return { sun: '해', moon: '달', mercury: '수성', venus: '금성', mars: '화성', jupiter: '목성', saturn: '토성',
      uranus: '천왕성', neptune: '해왕성', pluto: '명왕성' }[k] || k;
  }
  var ADVICE = {
    conjunction: '그 흐름을 한 방향으로 더 밀어 줍니다.',
    sextile: '그 흐름에 힘을 보태 줍니다.',
    square: '그 흐름을 잠깐 멈추고 순서를 보게 합니다.',
    trine: '그 흐름을 힘들이지 않고 이어지게 합니다.',
    opposition: '그 흐름의 반대편도 함께 보게 합니다.'
  };

  /* ---------- 오늘 ---------- */
  function todayFacts() {
    var now = S.kstNow();
    var y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
    var jd = S.jdAt(y, m, d, 12);
    var sun = S.posAt('sun', jd), moon = S.posAt('moon', jd);
    var list = [];
    ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].forEach(function (k) {
      var p = S.posAt(k, jd);
      var a = S.aspectBetween(moon.lon, p.lon, k === 'sun');
      if (a) list.push({ k: k, signKo: p.signKo, ko: a.ko, orb: a.orb, type: a.key });
    });
    list.sort(function (a, b) { return a.orb - b.orb; });
    var ph = phaseOf(S.norm(moon.lon - sun.lon));
    return { y: y, m: m, d: d, jd: jd, sun: sun, moon: moon, aspects: list.slice(0, 2), phase: ph };
  }

  function todayLineParagraphs(f) {
    var moonD = window.LUNA_DAILY.moon[f.moon.sign];
    var p1 = '오늘 낮 12시(한국 시간)에 달은 ' + f.moon.signKo + ' ' + f.moon.deg + '도 언저리, ' + f.phase.desc +
      ' 자리에 있습니다. ' + moonD.end;
    var p2 = '';
    if (f.aspects.length) {
      p2 = f.aspects.map(function (a) {
        return f.moon.signKo + '의 달과 ' + a.signKo + '의 ' + planetKo(a.k) + '가 ' + a.ko + ' ' + a.orb.toFixed(1) + '°';
      }).join(', ') + '으로 놓여 ' + (ADVICE[f.aspects[0].type] || '') +
        (f.aspects[1] ? ' ' + ADVICE[f.aspects[1].type] : '');
    } else {
      p2 = '오늘은 달이 큰 각을 만들지 않습니다. 흐름이 한쪽으로 크게 쏠리지 않는 날입니다.';
    }
    var p3 = '해는 ' + f.sun.signKo + ' ' + f.sun.deg + '도에 있습니다. ' + f.phase.ko + '의 하루라, 벌이기보다 정리하기에 맞는 쪽입니다.';
    return [p1, p2, p3];
  }

  function card(html, cls) { return '<div class="' + (cls || 'card') + '">' + html + '</div>'; }

  /* 오늘의 한 문장 — 전부 무료 */
  function buildTodayLine(ctx) {
    var f = todayFacts();
    var ps = todayLineParagraphs(f);
    var mine = '';
    if (ctx && ctx.chart) {
      var sun = ctx.chart.planets[0];
      mine = '<p class="small" style="margin-top:8px">' + ctx.birth.y + '년 ' + S.zodiacOf(+ctx.birth.y) + '띠 · ' +
        S.SIGN_KO[sun.sign] + ' — 생일로 함께 계산했습니다.</p>';
    }
    var free = card(
      '<div class="oneline" style="margin-top:0"><p class="k">오늘의 한 문장</p>' +
      '<p class="t">' + S.esc(ps[2]) + '</p>' +
      '<p class="s">' + f.moon.signKo + ' ' + f.moon.deg + '° · ' + f.phase.ko + ' · ' + f.y + '. ' + f.m + '. ' + f.d + '. 낮 12시 기준</p></div>' +
      '<div class="kv"><span>해 · ' + f.sun.signKo + '</span><span>달 · ' + f.moon.signKo + '</span>' +
      (f.aspects[0] ? '<span>달 ' + f.aspects[0].ko + '</span>' : '<span>큰 각도 없음</span>') + '</div>' + mine
    );
    return {
      free: free + card('<p class="p">' + S.esc(ps[0]) + '</p><p class="p">' + S.esc(ps[1]) + '</p>'),
      full: '',
      share: { kind: '오늘의 한 문장', name: ctx && ctx.birth ? ctx.birth.name : '', line: ps[2],
        sub: f.moon.signKo + ' ' + f.moon.deg + '° · ' + f.phase.ko, axes: ctx && ctx.chart ? S.axesOf(ctx.chart) : [.5,.5,.5,.5,.5,.5] }
    };
  }

  /* 오늘의 운세 상세 — 앞은 무료, 내 자리·시간대·이번 주는 잠금 */
  function buildToday(ctx) {
    var f = todayFacts();
    var ps = todayLineParagraphs(f);
    var moonD = window.LUNA_DAILY.moon[f.moon.sign];
    var ch = ctx.chart;
    var b = ctx.birth;

    var zod = S.zodiacOf(+b.y);
    var free = card('<p class="p">' + S.esc(ps[0]) + '</p><p class="p">' + S.esc(ps[1]) + '</p>' +
      '<p class="small" style="margin-top:8px">' + b.y + '년 ' + zod + '띠 · ' + S.SIGN_KO[ch.planets[0].sign] + '</p>');

    /* 잠금 뒤 — 시간대 · 내 자리 · 이번 주 */
    var now = new Date();
    var bands = [[9, '오전'], [15, '오후'], [21, '저녁']].map(function (t) {
      var p = S.posAt('moon', S.jdAt(f.y, f.m, f.d, t[0]));
      var md = window.LUNA_DAILY.moon[p.sign];
      return '<div class="row"><span class="g">' + t[1] + '</span><span class="nm">' + p.signKo + ' ' + p.deg + '°</span>' +
        '<span class="tx">' + S.esc(ELEM_LINE[md.el] || '') + '</span></div>';
    }).join('');

    var mine = '';
    if (ch && ch.planets) {
      var sun = ch.planets[0];
      var sign = S.signOf(sun.sign);
      var diff = ((S.SIGNS.indexOf(f.moon.sign) - S.SIGNS.indexOf(sun.sign)) % 12 + 12) % 12;
      var rel = window.LUNA_DAILY.sunRel[['same', 'next', 'sextile', 'square', 'trine', 'none', 'opposition'][Math.min(diff, 6)]];
      mine = '<p class="p">태어난 날의 해가 ' + sign.ko + '인 당신에게 오늘 달은 그 자리에서 ' + rel + '에 있습니다. ' +
        sign.sunOne + ' 오늘은 ' + sign.todo + '</p>';
    }

    var week = '';
    for (var i = 0; i < 7; i++) {
      var d = new Date(f.y, f.m - 1, f.d + i);
      var p = S.posAt('moon', S.jdAt(d.getFullYear(), d.getMonth() + 1, d.getDate(), 12));
      var md = window.LUNA_DAILY.moon[p.sign];
      week += '<div class="row"><span class="g">' + (i === 0 ? '오늘' : WEEK[d.getDay()]) + '</span>' +
        '<span class="nm">' + (d.getMonth() + 1) + '/' + d.getDate() + ' · ' + p.signKo + '</span>' +
        '<span class="tx">' + S.esc(md.end) + '</span></div>';
    }

    var full = '<section><h2>내 자리에서</h2>' + (mine || '<p class="p">출생 정보를 넣으면 내 자리로 다시 읽습니다.</p>') + '</section>' +
      '<section style="margin-top:18px"><h2>시간대</h2><div class="rows">' + bands + '</div></section>' +
      '<section style="margin-top:18px"><h2>이번 주 달</h2><div class="rows">' + week + '</div></section>';
    if (b) {
      full += '<p class="small" style="margin-top:12px">태어난 날 ' + b.y + '. ' + S.pad(b.m) + '. ' + S.pad(b.d) + '.로 계산했습니다.</p>';
    }
    var blur = '오전과 오후에 달이 옮겨 가는 만큼 말의 온도도 달라집니다. 시간대별로 무엇을 꺼내면 좋은지, 이번 주 달이 어디를 지나는지까지 이어서 적었습니다.';
    return { free: free, blur: blur, full: full,
      share: { kind: '오늘의 운세', name: b.name || '', line: ps[2],
        sub: f.moon.signKo + ' ' + f.moon.deg + '° · ' + f.phase.ko, axes: S.axesOf(ch) } };
  }

  /* ---------- 별자리 — 앞 두 토막 무료, 해설은 잠금 ---------- */
  var RIVAL = { aries: 'libra', taurus: 'scorpio', gemini: 'sagittarius', cancer: 'capricorn', leo: 'aquarius',
    virgo: 'pisces', libra: 'aries', scorpio: 'taurus', sagittarius: 'gemini', capricorn: 'cancer', aquarius: 'leo', pisces: 'virgo' };

  function signBlocks(s) { return (s.blocks || []); }

  function buildSign(ctx, pick) {
    var mine = null;
    if (ctx.chart && ctx.chart.planets) mine = ctx.chart.planets[0].sign;
    var chosen = pick || mine || 'aries';
    var s = S.signOf(chosen);
    var chips = S.SIGNS.map(function (id) {
      var x = S.signOf(id);
      return '<button type="button" data-sign="' + id + '" class="signchip' + (id === chosen ? ' on' : '') + '">' + x.ko.replace('자리', '') + '</button>';
    }).join('');

    var B = signBlocks(s);
    var e1 = B[0] || { s: [] }, e2 = B[1] || { s: [] }, r1 = B[2] || { s: [] }, r2 = B[3] || { s: [] };
    var w1 = B[4] || { s: [] }, c1 = B[5] || { s: [] };

    var free = '<div class="signwrap"><div class="signchips">' + chips + '</div>' +
      '<div class="oneline" style="margin-top:12px"><p class="k">' + s.ko + ' · ' + s.range + '</p>' +
      '<p class="t">' + S.esc(s.sunOne) + '</p><p class="s">' + s.el + ' · 지배 행성 ' + s.ruler + ' · ' + s.tag + '</p></div>' +
      '<div class="card"><h3>성격</h3><p class="p">' + S.esc(e1.s[0] || '') + '</p></div>' +
      '<div class="card"><h3>관계</h3><p class="p">' + S.esc(r1.s[0] || '') + '</p></div>' +
      '<div data-sign-panel></div>';

    /* 잠금 뒤 — 다섯 목차 */
    var good = S.SIGNS.filter(function (id) { return S.ELEM[id] === S.ELEM[chosen] && id !== chosen; }).slice(0, 3);
    var bad = [RIVAL[chosen]].concat(S.SIGNS.filter(function (id) {
      return S.ELEM[id] !== S.ELEM[chosen] && id !== RIVAL[chosen];
    }).slice(0, 2));
    var table = '<table class="t"><thead><tr><th>관계</th><th>별자리</th><th>이유</th></tr></thead><tbody>' +
      good.map(function (id) {
        return '<tr><td>잘 맞는</td><td>' + S.SIGN_KO[id] + '</td><td>같은 ' + S.ELEM[id] + ' — 온도가 비슷합니다.</td></tr>';
      }).join('') +
      bad.map(function (id) {
        return '<tr><td>부딪히는</td><td>' + S.SIGN_KO[id] + '</td><td>' +
          (id === RIVAL[chosen] ? '정반대 자리 — 같은 것을 다르게 봅니다.' : S.ELEM[id] + ' — 속도를 맞추는 데 시간이 걸립니다.') + '</td></tr>';
      }).join('') + '</tbody></table>';

    var now = S.kstNow(), months = '';
    for (var m = 0; m < 6; m++) {
      var d = new Date(now.getFullYear(), now.getMonth() + m, 15, 12);
      var jd = S.jdAt(d.getFullYear(), d.getMonth() + 1, 15, 12);
      var sp = S.posAt('sun', jd);
      var a = S.aspectBetween(sp.lon, S.SIGNS.indexOf(chosen) * 30 + 15, true);
      months += '<div class="row"><span class="g">' + (d.getMonth() + 1) + '월</span><span class="nm">' + sp.signKo + '</span>' +
        '<span class="tx">' + (a ? '해가 ' + a.ko + ' ' + a.orb.toFixed(0) + '° — ' + (a.cls === 'rub' ? '속도를 늦추고 순서를 보세요.' : '편하게 밀고 나가기 좋습니다.') : '큰 각이 없는 달 — 각자의 일에 집중하세요.') + '</span></div>';
    }
    var money = '<p class="p">' + S.esc('돈은 ' + s.el + '의 방식으로 움직입니다. ') +
      S.esc((w1.s[1] || '') + ' ' + (c1.s[2] || '')) + '</p>';
    var advices = [e2.s[2], r2.s[2], c1.s[2]].filter(Boolean);

    var full = '<section><h2>① 성격 심화</h2>' + e1.s.slice(1).concat(e2.s).map(function (t) { return '<p class="p">' + S.esc(t) + '</p>'; }).join('') + '</section>' +
      '<section style="margin-top:18px"><h2>② 잘 맞는 별자리 · 부딪히는 별자리</h2>' + table + '</section>' +
      '<section style="margin-top:18px"><h2>③ 일 · 돈 흐름</h2>' + money + '</section>' +
      '<section style="margin-top:18px"><h2>④ 올해 남은 달</h2><div class="rows">' + months + '</div></section>' +
      '<section style="margin-top:18px"><h2>⑤ 이 별자리 사람에게</h2>' +
      advices.map(function (t, i) { return '<div class="row"><span class="g">' + (i + 1) + '</span><span class="tx">' + S.esc(t) + '</span></div>'; }).join('') + '</section>';

    /* 목차 제목은 잠금 위에서도 보이게 — 무엇이 더 있는지 알 수 있게 */
    var menu = '<div class="card soft"><p class="small" style="color:var(--gold-d);font-weight:700">잠금 뒤에 있는 것</p>' +
      '<ol class="signmenu"><li>성격 심화</li><li>잘 맞는 별자리 · 부딪히는 별자리 표</li><li>일 · 돈 흐름</li><li>올해 남은 달</li><li>이 별자리 사람에게 하는 조언 3줄</li></ol></div>';

    /* 궁합으로 넘어가는 유도 — 잠금과 무관하게 늘 보입니다 */
    var fl = '<div class="card soft"><p class="small" style="color:var(--gold-d);font-weight:700">다른 별자리 해설</p>' +
      '<div class="signchips" style="margin-top:8px">' + S.SIGNS.map(function (id) {
        return '<a class="signchip" href="free/' + id + '.html">' + S.SIGN_KO[id].replace('자리', '') + '</a>';
      }).join('') + '</div></div>';
    var cross = '';

    return {
      free: free,
      blur: '성격의 나머지 두 문장과, 같은 원소에서 잘 맞는 별자리 셋, 정반대에서 부딪히는 별자리 셋을 표로 적었습니다. 이어서 일과 돈이 움직이는 방식, 올해 남은 여섯 달, 이 별자리 사람에게 하는 조언 세 줄이 있습니다.',
      full: full,
      tail: menu + cross + fl,
      share: { kind: '별자리', name: s.ko, line: s.sunOne, sub: s.el + ' · ' + s.ruler, axes: ctx.chart ? S.axesOf(ctx.chart) : [.5,.5,.5,.5,.5,.5] },
      mount: function (root) {
        root.addEventListener('click', function (e) {
          var c = e.target.closest('[data-sign]');
          if (!c) return;
          var id = c.getAttribute('data-sign');
          if (window.STARLIT_PICK_SIGN) window.STARLIT_PICK_SIGN(id);
        });
      }
    };
  }

  /* ---------- 사주 · 출생차트 ---------- */
  function buildChart(ctx) {
    var ch = ctx.chart, b = ctx.birth;
    if (!ch) return { free: card('<p class="p">차트를 계산하지 못했습니다. 출생 정보를 다시 확인해 주세요.</p>'), full: '' };
    var sun = ch.planets[0], moon = ch.planets[1];
    var asc = ch.angles && ch.timeKnown ? ch.angles.asc : null;
    var sSun = S.signOf(sun.sign), sMoon = S.signOf(moon.sign);
    var ascSign = asc ? S.signOf(asc.sign) : null;

    var head = '<div class="oneline" style="margin-top:0"><p class="k">한 줄 요약</p>' +
      '<p class="t">' + S.esc(sSun.sunOne) + '</p>' +
      '<p class="s">' + b.y + '. ' + S.pad(b.m) + '. ' + S.pad(b.d) + '. ' + (b.unknown ? '시각 모름 · 정오 기준' : S.pad(b.h) + ':' + S.pad(b.mi)) + ' · ' + (b.city || '서울') + '</p></div>' +
      '<div class="kv"><span>태양 ' + sun.signKo + '</span><span>달 ' + moon.signKo + '</span>' +
      '<span>상승궁 ' + (ascSign ? ascSign.ko : '보지 않음') + '</span></div>';

    var three = '<p class="p">태양은 ' + sSun.ko + '. ' + S.esc(sSun.sunOne) + ' ' + S.esc((PLANET_SIGN('sun', sun.sign))[1] || '') + '</p>' +
      '<p class="p">달은 ' + sMoon.ko + '. ' + S.esc(sMoon.moonOne) + ' ' + S.esc((PLANET_SIGN('moon', moon.sign))[1] || '') + '</p>' +
      (ascSign ? '<p class="p">상승궁은 ' + ascSign.ko + '. ' + S.esc(ascSign.risOne) + ' 처음 만나는 사람에게는 이 자리가 먼저 보입니다.</p>' : '');

    var free = (S.chartCard ? S.chartCard(ch, b) : card(S.wheelSVG(ch))) +
      head + card(three) +
      '<details class="basis"><summary>계산 근거 보기 ＋</summary><div class="b">VSOP87D · ELP2000 · IAU1980 — 이 브라우저에서 계산했습니다. ' +
      (ch.timeKnown ? '출생지 ' + (b.city || '서울') + '의 표준시로 계산했습니다.' : '출생 시각을 몰라 정오 12시로 계산하고 상승궁·하우스를 열지 않았습니다.') + '</div></details>';

    /* 잠금 뒤 */
    var planets = ch.planets.map(function (p) {
      var tx = PLANET_SIGN(p.key, p.sign);
      return '<div class="row"><span class="g">' + (S.PGLYPH[p.key] || '·') + '</span>' +
        '<span class="nm">' + p.ko + ' · ' + p.signKo + '</span>' +
        '<span class="tx">' + S.esc(tx.join(' ')) + (p.house ? ' ' + p.house + '하우스에 있습니다.' : '') + '</span></div>';
    }).join('');
    var houses = (ch.houses && ch.houses.length) ? ch.houses.map(function (h) {
      var H = (window.HOUSES && window.HOUSES.houses || [])[h.n - 1];
      return '<div class="row"><span class="g">' + h.n + '</span><span class="nm">' + (H ? H.ko : h.n + '하우스') + ' · ' + h.signKo + '</span>' +
        '<span class="tx">' + S.esc(H ? H.body : '') + '</span></div>';
    }).join('') : '<p class="p">출생 시각이 없어 하우스는 열지 않았습니다.</p>';
    var aspects = (ch.aspects || []).slice(0, 24).map(function (a) {
      return '<tr><td>' + (a.a.ko || a.a.key) + ' – ' + (a.b.ko || a.b.key) + '</td><td>' + a.ko + '</td><td class="num">' + a.orb.toFixed(1) + '°</td></tr>';
    }).join('');
    var node = ch.node ? '<p class="p">달의 노드는 ' + ch.node.signKo + ' ' + Math.round(ch.node.deg) + '도에 있습니다. ' +
      ((window.HOUSES && window.HOUSES.signTemper || []).filter(function (x) { return x.sign === ch.node.sign; })[0] || {}).text +
      '</p>' : '';

    var full = '<section><h2>행성 열 개</h2><div class="rows">' + planets + '</div></section>' +
      '<section style="margin-top:18px"><h2>하우스 열두 개</h2><div class="rows">' + houses + '</div></section>' +
      '<section style="margin-top:18px"><h2>각도</h2>' + (aspects ? '<table class="t"><thead><tr><th>두 자리</th><th>각도</th><th>오브</th></tr></thead><tbody>' + aspects + '</tbody></table>' : '<p class="p">잡힌 각도가 없습니다.</p>') + '</section>' +
      '<section style="margin-top:18px"><h2>노드</h2>' + (node || '') + '</section>' +
      '<div class="btn ghost" data-print style="margin-top:14px">PDF로 저장 (인쇄)</div>';

    var blur = '행성 열 개가 놓인 자리를 하나씩 풀어, 태양은 무엇을 향해 움직이는 사람인지, 달은 어떤 장면에서 마음이 먼저 반응하는지 적었습니다. 하우스 열두 칸으로 그 힘이 사는 자리 어디에 쓰이는지도 이어집니다.';
    return { free: free, blur: blur, full: full,
      /* 카드에는 무료로 공개한 것만 싣습니다 — 원판, 세 자리의 별자리, 그 별자리의 기본 성격 한 줄.
         결제로 연 본편 문장·이름·생년월일시는 넣지 않습니다(2026-12-05). */
      share: { type: 'chart', kind: '출생차트', title: '내 출생차트', line: sSun.sunOne,
        sub: '태양 ' + sun.signKo + ' · 달 ' + moon.signKo + ' · 상승궁 ' + (ascSign ? ascSign.ko : '보지 않음'),
        art: 'assets/img/luna-cut/skymap.webp',
        lines: [
          { k: '태양', sign: sun.signKo, t: sSun.sunOne },
          { k: '달', sign: moon.signKo, t: sMoon.moonOne },
          { k: '상승궁', sign: ascSign ? ascSign.ko : '보지 않음',
            t: ascSign ? ascSign.risOne : '출생 시각을 몰라 이 자리는 비워 두었습니다.' }
        ],
        chart: { timeKnown: !!ch.timeKnown,
          asc: asc ? { lon: asc.lon, deg: asc.deg, signKo: asc.signKo } : null,
          houses: (ch.houses || []).map(function (h) { return { n: h.n, cusp: h.cusp, deg: h.deg }; }),
          planets: (ch.planets || []).map(function (p) { return { key: p.key, lon: p.lon, deg: p.deg, signKo: p.signKo, retro: !!p.retrograde }; }) },
        axes: S.axesOf(ch) },
      mount: function (root) {
      var pr = root.querySelector('[data-print]');
      if (pr) pr.addEventListener('click', function () { window.print(); });
    } };
  }
  function PLANET_SIGN(planet, sign) {
    var M = window.PLANET_SIGN || {};
    return (M[planet] && M[planet][sign]) || ['', '', ''];
  }

  /* ---------- 타로 ---------- */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function dayKey(d) { return d.getFullYear() + '-' + S.pad(d.getMonth() + 1) + '-' + S.pad(d.getDate()); }
  function tarotDeck() { return window.TAROT78 || []; }
  function guest(b) { return b ? (b.y + '-' + b.m + '-' + b.d) : 'guest'; }
  function cardFor(key, g, salt) {
    var list = tarotDeck();
    return list[hash(key + '|' + g + (salt || '')) % list.length];
  }
  function cardFace(c, w) {
    if (c.art) return '<img src="' + c.art + '" alt="' + S.esc(c.ko) + '">';
    return '<span class="ph"><i>' + (c.num || '✦') + '</i>' + S.esc(c.ko) + '</span>';
  }
  function weeklyHTML(g) {
    var out = '';
    var now = S.kstNow();
    for (var i = 0; i < 7; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      var c = cardFor(dayKey(d), g, '#week');
      out += '<div class="row"><span class="g">' + (i === 0 ? '오늘' : WEEK[d.getDay()]) + '</span>' +
        '<span class="nm">' + (d.getMonth() + 1) + '/' + d.getDate() + ' · ' + c.ko + '</span>' +
        '<span class="tx">' + S.esc(c.line) + '</span></div>';
    }
    return out;
  }

  function buildTarot(ctx, mode) {
    var g = guest(ctx.birth);
    var todayKey = dayKey(S.kstNow());
    var free = '<div class="deck" data-deck>' + Array.apply(null, Array(7)).map(function (_, i) {
      return '<button type="button" data-i="' + i + '" aria-label="' + (i + 1) + '번째 카드"><img src="assets/img/tarot_back.jpg" alt=""></button>';
    }).join('') + '</div>' +
      '<p class="small" data-hint style="text-align:center">' + (mode === 'three' ? '세 번 고릅니다 — 첫 장부터' : '마음에 드는 한 장을 누르세요') + '</p>' +
      '<div data-result></div>';

    function mount(root) {
      var deck = root.querySelector('[data-deck]');
      var hint = root.querySelector('[data-hint]');
      var out = root.querySelector('[data-result]');
      var picked = [];
      var need = mode === 'three' ? 3 : 1;
      var POS = ['지나온 것', '지금 자리', '앞으로'];

      deck.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-i]');
        if (!btn || btn.disabled) return;
        btn.disabled = true;
        var c = mode === 'three' ? cardFor(todayKey, g, '#3#' + picked.length) : cardFor(todayKey, g);
        picked.push(c);
        if (picked.length < need) {
          hint.textContent = '한 장 더 — ' + POS[picked.length];
          showPicked();
          return;
        }
        hint.textContent = '';
        render();
      });

      function pickedHTML() {
        return '<div class="picked">' + picked.map(function (c, i) {
          return '<div class="pcard"><div class="frame">' + cardFace(c) + '</div>' +
            (mode === 'three' ? '<span class="pos">' + POS[i] + '</span>' : '') +
            '<span class="nm">' + S.esc(c.ko) + '</span></div>';
        }).join('') + '</div>';
      }
      function showPicked() { out.innerHTML = pickedHTML(); }

      function render() {
        if (mode === 'one') {
          var c = picked[0];
          out.innerHTML = pickedHTML() +
            '<div class="kv" style="justify-content:center"><span>' + S.esc(c.kw || '') + '</span></div>' +
            '<div class="oneline" style="margin-top:12px"><p class="k">오늘의 카드 · 정방향</p><p class="t">' +
            S.esc(c.kw ? c.kw + '. ' + c.line : c.line) + '</p></div>' +
            '<div class="card"><p class="p">' + S.esc(c.daily[0]) + '</p><p class="p">' + S.esc(c.daily[1]) + '</p><p class="p">' + S.esc(c.daily[2]) + '</p>' +
            (c.love ? '<p class="p"><b style="font-family:var(--serif);color:var(--deep)">연애</b> — ' + S.esc(c.love) + '</p>' : '') +
            (c.career ? '<p class="p"><b style="font-family:var(--serif);color:var(--deep)">일</b> — ' + S.esc(c.career) + '</p>' : '') + '</div>' +
            '<button class="btn ghost share" type="button" data-share-tarot>이미지로 저장 · 공유</button>';
          return;
        }
        var flow = picked[0].ko + '(' + picked[0].kw + ')에서 ' + picked[1].ko + '(' + picked[1].kw + ')로, 다시 ' + picked[2].ko + '(' + picked[2].kw + ')로 이어집니다.';
        out.innerHTML = pickedHTML() +
          '<div class="oneline" style="margin-top:12px"><p class="k">세 장의 흐름</p><p class="t">' + S.esc(flow) + '</p></div>' +
          '<div class="card">' + picked.map(function (c, i) {
            return '<p class="p"><b style="font-family:var(--serif);color:var(--deep)">' + POS[i] + ' · ' + c.ko + '</b> — ' + S.esc(c.daily[0]) + '</p>';
          }).join('') + '</div>' +
          '<button class="btn ghost share" type="button" data-share-tarot>이미지로 저장 · 공유</button>' +
          '<div class="pw" data-product="tarot-three">' +
            '<p class="pw-blur">' + S.esc(picked.map(function (c) { return c.daily[1]; }).join(' ')) + '</p>' +
            '<div class="pw-fade"></div>' +
            '<div class="pw-gate"><p class="k"><i>유료</i> 여기부터 <b>세 장 풀이</b>입니다</p>' +
            '<button class="pw-cta" type="button" data-pw-buy="tarot-three"></button>' +
            '<p class="pw-note">결제하면 이 화면에서 바로 열립니다 · 보관함에 남습니다</p></div>' +
            '<p class="pw-owned">구매함 — 보관함에서 다시 열 수 있습니다</p>' +
            '<div class="pw-full">' +
              '<div class="card" style="margin-top:14px">' + picked.map(function (c, i) {
                return '<div class="sec" style="margin-top:12px;padding-top:10px"><h3>' + POS[i] + ' · ' + c.ko + '</h3>' +
                  '<p class="p">' + S.esc(c.daily[1]) + '</p><p class="p">' + S.esc(c.daily[2]) + '</p>' +
                  (c.love ? '<p class="p"><b style="font-family:var(--serif);color:var(--deep)">연애</b> — ' + S.esc(c.love) + '</p>' : '') +
                  (c.career ? '<p class="p"><b style="font-family:var(--serif);color:var(--deep)">일과 돈</b> — ' + S.esc(c.career) + '</p>' : '') +
                  (c.focus ? '<p class="p" style="color:var(--leaf)">' + S.esc(c.focus) + '</p>' : '') + '</div>';
              }).join('') + '</div>' +
              '<section style="margin-top:18px"><h2>이번 주 흐름</h2><p class="small">같은 방식으로 이레를 미리 뽑았습니다.</p><div class="rows">' + weeklyHTML(g) + '</div></section>' +
              '<p class="p" style="margin-top:12px">오늘 할 한 가지 — ' + S.esc(picked[1].daily[2] || picked[1].line) + '</p>' +
            '</div>' +
          '</div>';
        if (window.PAYWALL) window.PAYWALL.apply(out);
      }
      /* 뽑은 카드로 공유 카드 만들기 */
      out.addEventListener('click', function (e) {
        if (!e.target.closest('[data-share-tarot]') || !window.SHARE || !picked.length) return;
        var cards = picked.map(function (c, i) {
          return { art: c.art, name: c.ko, pos: mode === 'three' ? POS[i] : '오늘' };
        });
        var flow2 = mode === 'three'
          ? picked[0].ko + '에서 ' + picked[1].ko + '로, 다시 ' + picked[2].ko + '로 이어집니다.'
          : (picked[0].kw ? picked[0].kw + '. ' + picked[0].line : picked[0].line);
        window.SHARE.open({ type: 'tarot', kind: mode === 'three' ? '세 장 타로' : '오늘의 카드',
          cards: cards, line: flow2, sub: '', art: null });
      });

      /* 이미 오늘 뽑아 둔 카드가 있으면 그대로 열어 둡니다 */
      try {
        var saved = JSON.parse(localStorage.getItem('starlit.draw.' + mode) || 'null');
        if (saved && saved.date === todayKey && saved.ids) {
          picked = saved.ids.map(function (id) {
            var list = tarotDeck();
            for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
            return list[0];
          });
          if (picked.length === need) {
            [].forEach.call(deck.querySelectorAll('[data-i]'), function (b, i) { if (i < need) b.disabled = true; });
            hint.textContent = '';
            if (mode === 'one') { render(); } else { /* 세 장은 심화까지 이어서 그립니다 */ render(); }
            return;
          }
        }
      } catch (e) {}
      deck.addEventListener('click', function () {
        if (picked.length === need) {
          try { localStorage.setItem('starlit.draw.' + mode, JSON.stringify({ date: todayKey, ids: picked.map(function (c) { return c.id; }) })); } catch (e) {}
        }
      }, true);
    }

    return { free: free, mount: mount, noLock: mode === 'one' };
  }

  /* ---------- 신년 운세 2027 ---------- */
  function buildNewyear(ctx) {
    var ch = ctx.chart;
    if (!ch) return { free: card('<p class="p">차트를 계산하지 못했습니다.</p>'), full: '' };
    var sun = ch.planets[0];
    var sSun = S.signOf(sun.sign);
    var jd = S.jdAt(2027, 6, 1, 12);
    var jup = S.posAt('jupiter', jd), sat = S.posAt('saturn', jd);
    var aJ = S.aspectBetween(jup.lon, sun.lon, true), aS = S.aspectBetween(sat.lon, sun.lon, true);

    var p1 = '2027년에 목성은 ' + jup.signKo + '를, 토성은 ' + sat.signKo + '를 지납니다. ' + sSun.ko + '인 당신의 해와 이 두 행성이 어떻게 놓이는지가 한 해의 뼈대입니다.';
    var p2 = '목성은 ' + (aJ ? '당신의 태양과 ' + aJ.ko + '(' + aJ.orb.toFixed(1) + '도)으로 놓여 ' + (aJ.cls === 'rub' ? '커지려는 힘과 속도가 어긋나기 쉽습니다.' : '판을 넓히는 쪽으로 힘을 보탭니다.') : '당신의 태양과 큰 각을 만들지 않아, 커지는 힘이 한 곳으로 쏠리지 않습니다.') +
      ' 토성은 ' + (aS ? '태양과 ' + aS.ko + '으로 놓여 ' + (aS.cls === 'rub' ? '오래 걸리는 일을 먼저 정리하게 합니다.' : '해 온 일이 자리를 잡는 쪽으로 작용합니다.') : '태양과 큰 각이 없어, 버티는 힘이 특정 영역에만 걸리지 않습니다.');
    var p3 = '한 해의 문장은 하나입니다 — ' + sSun.todo;

    var months = '';
    var easy = [], hard = [];
    for (var m = 1; m <= 12; m++) {
      var jdM = S.jdAt(2027, m, 15, 12);
      var sp = S.posAt('sun', jdM);
      var a = S.aspectBetween(sp.lon, sun.lon, true);
      var key = a ? a.cls : 'none';
      if (key === 'easy' || key === 'bond') easy.push(m + '월');
      if (key === 'rub') hard.push(m + '월');
      months += '<div class="row"><span class="g">' + m + '월</span><span class="nm">' + sp.signKo + '</span>' +
        '<span class="tx">' + (a ? '해와 ' + a.ko + ' ' + a.orb.toFixed(0) + '° — ' + (key === 'rub' ? '속도를 맞출 일이 생깁니다.' : '편하게 흐르는 달입니다.') : '큰 각이 없는 달입니다. 각자의 일에 집중하기 좋습니다.') + '</span></div>';
    }
    var sum = (easy.length ? '편한 달은 ' + easy.join(' · ') + '이고, ' : '') + (hard.length ? '속도를 맞출 달은 ' + hard.join(' · ') + '입니다.' : '');

    return {
      free: card('<p class="p">' + S.esc(p1) + '</p><p class="p">' + S.esc(p2) + '</p><p class="p">' + S.esc(p3) + '</p>'),
      blur: '열두 달을 하나씩 놓고, 그달 해가 어느 자리를 지나며 당신의 태양과 어떤 각을 만드는지 적었습니다. 편한 달과 속도를 맞출 달도 함께 표시했습니다.',
      full: '<section><h2>2027년 열두 달</h2><p class="small">매달 15일 낮 12시(한국 시간) 기준입니다.</p><div class="rows">' + months + '</div></section>' +
        (sum ? '<p class="p" style="margin-top:12px">' + S.esc(sum) + '</p>' : '')
    };
  }

  window.CONTENT = {
    SOURCES: SOURCES,
    'today-line': buildTodayLine,
    today: buildToday,
    sign: buildSign,
    chart: buildChart,
    'tarot-today': function (ctx) { var r = buildTarot(ctx, 'one'); return { free: r.free, full: '', mount: r.mount }; },
    'tarot-three': function (ctx) { return buildTarot(ctx, 'three'); },
    newyear: buildNewyear,
    todayFacts: todayFacts
  };
}());
