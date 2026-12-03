/* 별빛 서재 · 연애운 · 직장운 · 재물운 · 주역 (2026-12-02)
   모두 계산으로 만듭니다 — 행성 자리와 이번 달 이동, 팔괘 조합. */
(function () {
  'use strict';
  var S = window.SL;
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  var TRIGRAM = {
    '111': { ko: '건', nat: '하늘', line: '강하게 밀고 나가는 자리' },
    '110': { ko: '태', nat: '못', line: '기뻐하고 나누는 자리' },
    '101': { ko: '리', nat: '불', line: '밝히고 드러내는 자리' },
    '100': { ko: '진', nat: '우레', line: '먼저 움직이는 자리' },
    '011': { ko: '손', nat: '바람', line: '스며들어 흔드는 자리' },
    '010': { ko: '감', nat: '물', line: '깊이 흐르며 견디는 자리' },
    '001': { ko: '간', nat: '산', line: '멈추고 지키는 자리' },
    '000': { ko: '곤', nat: '땅', line: '받아들이고 기르는 자리' }
  };
  var PURE = { '111111': '건(乾)', '000000': '곤(坤)', '101101': '리(離)', '010010': '감(坎)',
    '100100': '진(震)', '011011': '손(巽)', '001001': '간(艮)', '110110': '태(兌)' };

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function psign(key, sign) {
    var M = window.PLANET_SIGN || {};
    return (M[key] && M[key][sign]) || ['', '', ''];
  }
  function house(n) {
    var H = (window.HOUSES && window.HOUSES.houses) || [];
    return H[n - 1] || null;
  }
  function planetKo(k) {
    var list = window.PLANET_META || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === k) return list[i].ko;
    return k;
  }

  /* ---------- 연애운 · 직장운 · 재물운 ---------- */
  var AREAS = {
    romance: {
      ko: '연애운',
      points: ['venus', 'mars', 'moon'],
      houses: [5, 7],
      transit: 'venus',
      freeTitle: '끌리는 방식',
      actions: ['좋아하는 것을 한 번 구체적으로 말해 보세요.', '연락을 미루지 말고 오늘 한 번 먼저 보내 보세요.', '상대의 속도를 한 번 물어보세요.']
    },
    work: {
      ko: '직장운',
      points: ['sun', 'saturn', 'mars'],
      houses: [6, 10],
      transit: 'mars',
      freeTitle: '일하는 자리',
      actions: ['오늘 끝낼 일 하나를 정해 그것만 끝내세요.', '미뤄 둔 답장 하나를 지금 보내세요.', '내 몫의 끝을 한 번 말해 두세요.']
    },
    money: {
      ko: '재물운',
      points: ['venus', 'jupiter', 'saturn'],
      houses: [2, 8],
      transit: 'jupiter',
      freeTitle: '들어오고 나가는 자리',
      actions: ['이번 달 나간 돈을 한 번 세어 보세요.', '새로 시작할 것보다 하던 것 하나를 마무리하세요.', '큰 지출은 하루 묵혔다가 결정하세요.']
    }
  };

  function monthLine(area, natalLon, natalKey) {
    var now = S.kstNow();
    var jd = S.jdAt(now.getFullYear(), now.getMonth() + 1, 15, 12);
    var tp = S.posAt(area.transit, jd);
    var a = S.aspectBetween(tp.lon, natalLon, true);
    var line = a
      ? '이번 달 ' + planetKo(area.transit) + '는 ' + tp.signKo + '를 지나며 내 ' + planetKo(natalKey) + '과 ' + a.ko +
        '(' + a.orb.toFixed(1) + '도)으로 놓입니다. ' + (a.cls === 'rub' ? '속도를 늦추고 순서를 보게 하는 달입니다.' : '힘을 보태는 달입니다.')
      : '이번 달 ' + planetKo(area.transit) + '는 ' + tp.signKo + '에 있습니다. 내 ' + planetKo(natalKey) + '과는 큰 각을 만들지 않아, 흐름이 한쪽으로 쏠리지 않습니다.';
    return { text: line, signKo: tp.signKo, aspect: a };
  }

  function buildFortune(areaKey) {
    return function (ctx) {
      var ch = ctx.chart, b = ctx.birth;
      var A = AREAS[areaKey];
      if (!ch) return { free: '<div class="card"><p class="p">차트를 계산하지 못했습니다.</p></div>', full: '' };
      var pts = {};
      (ch.planets || []).forEach(function (p) { pts[p.key] = p; });

      var lines = A.points.map(function (k) {
        var p = pts[k];
        if (!p) return '';
        var tx = psign(k, p.sign);
        return '<p class="p"><b style="font-family:var(--serif);color:var(--deep)">' + planetKo(k) + ' · ' + p.signKo + '</b> — ' +
          S.esc(tx[0]) + ' ' + S.esc(tx[1]) + '</p>';
      }).join('');

      var houseLines = A.houses.map(function (n) {
        if (!ch.houses || !ch.houses.length) return '';
        var h = ch.houses[n - 1], H = house(n);
        if (!h || !H) return '';
        return '<p class="p"><b style="font-family:var(--serif);color:var(--deep)">' + n + '하우스 · ' + H.ko + '</b> — ' +
          S.esc(H.sub) + '. 이 자리는 ' + h.signKo + '에 놓여 있습니다. ' + S.esc(H.body.split('.')[1] || '') + '</p>';
      }).join('');

      var trans = monthLine(A, pts[A.points[0]].lon, A.points[0]);
      var free = '<div class="card"><p class="small" style="color:var(--gold-d);font-weight:700">' + A.freeTitle + '</p>' + lines + '</div>' +
        (houseLines ? '<div class="card">' + houseLines + '</div>' : '') +
        '<div class="oneline"><p class="k">이번 달</p><p class="t">' + S.esc(trans.text) + '</p></div>';

      /* 12개월 */
      var rows = '', easy = [], hard = [];
      var now = S.kstNow();
      for (var i = 0; i < 12; i++) {
        var d = new Date(now.getFullYear(), now.getMonth() + i, 15, 12);
        var jd = S.jdAt(d.getFullYear(), d.getMonth() + 1, 15, 12);
        var sp = S.posAt('sun', jd);
        var a = S.aspectBetween(sp.lon, pts[A.points[0]].lon, true);
        var line = a ? (a.cls === 'rub' ? '속도를 맞출 일이 생깁니다.' : '편하게 흐르는 달입니다.') : '큰 각이 없는 달입니다.';
        if (a && a.cls === 'rub') hard.push((d.getMonth() + 1) + '월');
        else if (a) easy.push((d.getMonth() + 1) + '월');
        rows += '<div class="row"><span class="g">' + (d.getMonth() + 1) + '월</span><span class="nm">' + sp.signKo + '</span>' +
          '<span class="tx">' + (a ? planetKo(A.points[0]) + '과 ' + a.ko + ' ' + a.orb.toFixed(0) + '° — ' : '') + line + '</span></div>';
      }
      var sum = (easy.length ? '편한 달은 ' + easy.join(' · ') + '입니다. ' : '') + (hard.length ? '속도를 맞출 달은 ' + hard.join(' · ') + '입니다.' : '');

      return {
        free: free,
        blur: '이번 달 흐름을 열두 달로 늘려, 어느 달에 밀고 어느 달에 멈출지 적었습니다. 오늘 바로 해볼 세 가지도 함께 있습니다.',
        full: '<section><h2>앞으로 12개월</h2><p class="small">매달 15일 낮 12시, 해의 자리로 계산했습니다.</p><div class="rows">' + rows + '</div>' +
          (sum ? '<p class="p" style="margin-top:10px">' + S.esc(sum) + '</p>' : '') + '</section>' +
          '<section style="margin-top:18px"><h2>오늘 해볼 세 가지</h2>' +
          A.actions.map(function (t, i) { return '<div class="row"><span class="g">' + (i + 1) + '</span><span class="tx">' + S.esc(t) + '</span></div>'; }).join('') +
          '</section>'
      };
    };
  }

  /* ---------- 주역 : 여섯 효 ---------- */
  function buildIching(ctx) {
    var now = S.kstNow();
    var seed = S.dateKey(now);
    var g = ctx.birth ? (ctx.birth.y + '-' + ctx.birth.m + '-' + ctx.birth.d) : 'guest';
    var lines = [];
    for (var i = 0; i < 6; i++) {
      var v = 6 + (hash(seed + '|' + g + '|' + i) % 4);   /* 6 · 7 · 8 · 9 */
      lines.push(v);
    }
    var bits = lines.map(function (v) { return v === 7 || v === 9 ? '1' : '0'; });
    var lower = TRIGRAM[bits.slice(0, 3).join('')] || TRIGRAM['111'];
    var upper = TRIGRAM[bits.slice(3, 6).join('')] || TRIGRAM['111'];
    var pure = PURE[bits.join('')];
    var moving = lines.map(function (v, i) { return (v === 6 || v === 9) ? i + 1 : 0; }).filter(Boolean);

    var bars = lines.slice().reverse().map(function (v) {
      var yang = (v === 7 || v === 9);
      return '<div style="display:flex;gap:6px;justify-content:center;margin:3px 0">' +
        (yang ? '<i style="display:block;width:120px;height:9px;background:var(--deep)"></i>'
              : '<i style="display:block;width:56px;height:9px;background:var(--deep)"></i><i style="display:block;width:56px;height:9px;background:var(--deep)"></i>') +
        '</div>';
    }).join('');

    var p1 = '오늘 세운 괘는 아래 ' + lower.ko + '(' + lower.nat + ') · 위 ' + upper.ko + '(' + upper.nat + ')입니다.' +
      (pure ? ' 여덟 괘 가운데 ' + pure + '입니다.' : '') +
      ' 아래는 ' + lower.line + ', 위는 ' + upper.line + '입니다.';
    var p2 = '아래가 ' + lower.nat + '의 성질을 띠고 위가 ' + upper.nat + '의 성질을 띠니, 오늘의 일은 ' + lower.line + '는 쪽에서 시작해 ' +
      upper.line + '는 쪽으로 흘러갑니다.';
    var p3 = moving.length
      ? '움직이는 효가 ' + moving.join(' · ') + '번째에 있습니다. 그 자리에서 결정이 한 번 바뀝니다.'
      : '움직이는 효가 없습니다. 오늘은 세운 그대로 두는 편이 낫습니다.';

    var eff = ['아래에서 첫 자리 — 시작을 서두르지 마세요.', '둘째 자리 — 가까운 사람의 말을 먼저 들어 보세요.',
      '셋째 자리 — 멈출 때를 정해 두세요.', '넷째 자리 — 밖으로 나가는 말을 한 번 줄이세요.',
      '다섯째 자리 — 중심을 잡고 한 가지만 고르세요.', '맨 위 자리 — 끝을 맺고 다음을 보세요.'];

    return {
      free: '<div class="card" style="text-align:center"><p class="small" style="color:var(--gold-d);font-weight:700">' +
        (pure || lower.ko + ' · ' + upper.ko) + '</p>' + bars +
        '<p class="small" style="margin-top:6px">아래 ' + lower.ko + ' · 위 ' + upper.ko + ' · ' + S.dateKey(now) + '</p></div>' +
        '<div class="card"><p class="p">' + S.esc(p1) + '</p><p class="p">' + S.esc(p2) + '</p><p class="p">' + S.esc(p3) + '</p></div>',
      blur: '여섯 효를 하나씩 놓고, 오늘 어느 자리에서 결정이 바뀌는지와 그 자리에서 할 말을 적었습니다.',
      full: '<section><h2>여섯 효</h2><p class="small">아래에서부터 첫 효입니다.</p><div class="rows">' +
        eff.map(function (t, i) {
          return '<div class="row"><span class="g">' + (i + 1) + '</span><span class="nm">' + (lines[i] === 7 ? '양' : lines[i] === 8 ? '음' : lines[i] === 9 ? '양 · 움직임' : '음 · 움직임') + '</span>' +
            '<span class="tx">' + S.esc(t) + '</span></div>';
        }).join('') + '</div></section>' +
        '<section style="margin-top:18px"><h2>오늘의 한 가지</h2><p class="p">' + S.esc(eff[(moving[0] || 3) - 1]) + '</p></section>'
    };
  }

  /* ---------- 자미두수 (원고 준비 중) ---------- */
  function buildZiwei(ctx) {
    return {
      free: '<div class="card"><p class="p">자미두수 명반은 원고를 준비하고 있습니다. 열두 궁에 별을 놓는 표와 해설 문장이 갖춰지면 이 자리에서 열립니다.</p>' +
        '<p class="small" style="margin-top:8px">열두 궁 · 주성과 보성 · 대한(大限) 흐름으로 읽는 명반입니다. 지금은 값과 결제 없이 안내만 둡니다.</p></div>',
      full: ''
    };
  }

  window.CONTENT = window.CONTENT || {};
  window.CONTENT.romance = buildFortune('romance');
  window.CONTENT.work = buildFortune('work');
  window.CONTENT.money = buildFortune('money');
  window.CONTENT.ziwei = buildZiwei;
}());
