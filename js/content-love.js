/* 별빛 서재 · 궁합 — 종합 리포트(29,900)에 포함. 앞은 무료, 정밀과 12개월은 잠금
   계산: engine/astro.js, 문장: data/synastry/synastry.js (window.SYN) */
(function () {
  'use strict';
  var S = window.SL;
  var SYN = window.SYN || null;
  var PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  var FIVE = ['sun', 'moon', 'asc', 'venus', 'mars'];
  var POS_KO = { sun: '태양', moon: '달', mercury: '수성', venus: '금성', mars: '화성', jupiter: '목성', saturn: '토성',
    uranus: '천왕성', neptune: '해왕성', pluto: '명왕성', asc: '상승궁', mc: '천정' };
  var MARK = { sun: '태', moon: '달', mercury: '수', venus: '금', mars: '화', jupiter: '목', saturn: '토',
    uranus: '천', neptune: '해', pluto: '명', asc: 'A', mc: 'M' };

  function pts(ch) {
    var out = {};
    (ch.planets || []).forEach(function (p) {
      out[p.key] = { key: p.key, ko: POS_KO[p.key] || p.ko, lon: S.norm(p.lon), sign: p.sign, signKo: p.signKo,
        deg: Math.round(p.deg), house: p.house, text: p.text };
    });
    if (ch.angles && ch.timeKnown) {
      out.asc = { key: 'asc', ko: '상승궁', lon: S.norm(ch.angles.asc.lon), sign: ch.angles.asc.sign,
        signKo: ch.angles.asc.signKo, deg: Math.round(ch.angles.asc.deg), house: null };
    }
    return out;
  }
  function listOf(ch) {
    var p = pts(ch), out = [];
    PLANETS.forEach(function (k) { if (p[k]) out.push(p[k]); });
    if (p.asc) out.push(p.asc);
    return out;
  }
  function cross(cA, cB) {
    var A = listOf(cA), B = listOf(cB), out = [];
    A.forEach(function (a) {
      B.forEach(function (b) {
        var lum = (a.key === 'sun' || a.key === 'moon' || b.key === 'sun' || b.key === 'moon');
        var asp = S.aspectBetween(a.lon, b.lon, lum);
        if (!asp) return;
        var cat = (SYN && SYN.points[a.key] && SYN.points[a.key].cat) ||
          (SYN && SYN.points[b.key] && SYN.points[b.key].cat) || 'self';
        var core = (a.key === 'sun' || a.key === 'moon' || a.key === 'venus' || a.key === 'mars' || a.key === 'asc') ? 1 : 0;
        out.push({ a: a, b: b, key: asp.key, ko: asp.ko, deg: asp.deg, orb: asp.orb, cls: asp.cls, cat: cat, core: core });
      });
    });
    out.sort(function (x, y) { return (y.core - x.core) || (x.orb - y.orb); });
    return out;
  }
  function typeOf(asp) {
    var c = { bond: 0, easy: 0, rub: 0 };
    asp.forEach(function (a) { c[a.cls] = (c[a.cls] || 0) + 1; });
    var key = 'mix';
    if (c.bond >= 2 && c.bond >= c.easy && c.bond >= c.rub) key = 'bond';
    else if (c.easy > c.rub * 1.5) key = 'easy';
    else if (c.rub > c.easy) key = 'hard';
    var t = (SYN && SYN.types && SYN.types[key]) || { ttl: '서로 다른 속도를 맞추는 사이', why: '', todo: '' };
    return { key: key, ttl: t.ttl, why: t.why, todo: t.todo, counts: c };
  }
  function readOf(x) {
    var r = SYN && SYN.read && SYN.read[x.key] && SYN.read[x.key][x.cat];
    return r || (SYN && SYN.tones && SYN.tones[x.key] && SYN.tones[x.key].line) || '';
  }
  function adviceOf(x) {
    var cls = (SYN && SYN.tones && SYN.tones[x.key] && SYN.tones[x.key].cls) || 'easy';
    return (SYN && SYN.advice && SYN.advice[x.cat] && SYN.advice[x.cat][cls]) || '';
  }
  function elemLine(a, b) {
    var ea = S.ELEM[a], eb = S.ELEM[b];
    if (!ea || !eb) return '';
    return (SYN && SYN.element && (SYN.element[ea + '-' + eb] || SYN.element[eb + '-' + ea])) || '';
  }
  function cite(p) {
    return p.signKo + ' ' + p.deg + '°' + (p.house ? ' · ' + p.house + '하우스' : '');
  }
  function basisLine(x) {
    return '내 ' + x.a.ko + ' ' + cite(x.a) + ' × 상대 ' + x.b.ko + ' ' + cite(x.b) + ' — ' + x.ko + ' ' + x.deg + '°, 오브 ' + x.orb.toFixed(1) + '°';
  }

  function personCard(b, ch, who) {
    var p = pts(ch);
    var chips = ['sun', 'moon', 'asc'].map(function (k) {
      return '<span>' + POS_KO[k] + ' ' + (p[k] ? p[k].signKo : '보지 않음') + '</span>';
    }).join('');
    return '<div class="card" style="margin-top:10px"><p class="small" style="color:var(--gold-d);font-weight:700">' + who + ' · ' + S.esc(b.name || '') + '</p>' +
      '<div class="kv">' + chips + '</div></div>';
  }

  function yearHTML(cA, cB) {
    var now = new Date();
    var rows = '', easy = [], hard = [];
    for (var i = 0; i < 12; i++) {
      var d = new Date(now.getFullYear(), now.getMonth() + i, 15, 12);
      var jd = S.jdAt(d.getFullYear(), d.getMonth() + 1, 15, 12);
      var sp = S.posAt('sun', jd);
      var a1 = S.aspectBetween(sp.lon, cA.planets[0].lon, true);
      var a2 = S.aspectBetween(sp.lon, cB.planets[0].lon, true);
      var cls = '';
      [a1, a2].forEach(function (a) { if (a && (!cls || (a.cls === 'rub' && cls !== 'rub'))) cls = a.cls; });
      if (cls === 'easy' || cls === 'bond') easy.push((d.getMonth() + 1) + '월');
      if (cls === 'rub') hard.push((d.getMonth() + 1) + '월');
      var line = cls === 'rub' ? '속도를 맞출 일이 생깁니다. 약속과 역할을 미리 말해 두세요.'
        : (cls ? '편하게 흐르는 달입니다. 같이 하려던 일을 이때 꺼내면 좋습니다.' : '큰 각이 없는 달입니다. 각자의 일에 집중하기 좋습니다.');
      rows += '<div class="row"><span class="g">' + (d.getMonth() + 1) + '월</span><span class="nm">' + sp.signKo + '</span>' +
        '<span class="tx">나 ' + (a1 ? a1.ko + ' ' + a1.orb.toFixed(0) + '°' : '—') + ' · 상대 ' + (a2 ? a2.ko + ' ' + a2.orb.toFixed(0) + '°' : '—') + ' — ' + line + '</span></div>';
    }
    var sum = (easy.length ? '편한 달은 ' + easy.join(' · ') + '입니다. ' : '') + (hard.length ? '속도를 맞출 달은 ' + hard.join(' · ') + '입니다.' : '');
    return '<section><h2>앞으로 12개월</h2><p class="small">매달 15일 낮 12시, 해의 자리로 계산했습니다.</p><div class="rows">' + rows + '</div>' +
      (sum ? '<p class="p" style="margin-top:10px">' + S.esc(sum) + '</p>' : '') + '</section>';
  }

  function partnerFormHTML() {
    var f = S.birthFormHTML({ submit: '상대 저장하고 보기' });
    return '<div class="card"><p class="small" style="color:var(--gold-d);font-weight:700">상대 정보</p>' +
      '<div class="frow" style="margin-top:8px"><span class="lbl">이름 (부르는 대로)</span>' +
      '<input type="text" data-pname placeholder="예: 미선" style="width:100%"></div>' + f + '</div>';
  }

  function build(ctx) {
    var me = ctx.birth, you = S.partner();
    if (!me) {
      return {
        free: '<div class="card"><p class="p">내 출생 정보를 먼저 넣어 주세요. 이 브라우저에만 저장됩니다.</p>' +
          S.birthFormHTML({ submit: '저장하고 보기' }) + '</div>',
        full: '', mount: function (root) { S.wireBirthForm(root, function () { document.dispatchEvent(new CustomEvent('starlit:rerender')); }); }
      };
    }
    if (!you) {
      return {
        free: '<div class="card"><p class="p">상대의 생년월일을 넣으면 두 차트를 겹쳐 읽습니다. 상대 정보도 이 브라우저에만 저장됩니다.</p>' +
          partnerFormHTML() + '</div>',
        full: '', mount: function (root) {
          S.wireBirthForm(root, function () {
            var nm = root.querySelector('[data-pname]');
            var p = S.birth();
            p.name = (nm && nm.value.trim()) || '상대';
            S.savePartner(p);
            document.dispatchEvent(new CustomEvent('starlit:rerender'));
          });
        }
      };
    }

    var cA = S.chartOf(me), cB = S.chartOf(you);
    if (!cA || !cB) return { free: '<div class="card"><p class="p">차트를 계산하지 못했습니다. 생년월일을 다시 확인해 주세요.</p></div>', full: '' };
    var asp = cross(cA, cB);
    var t = typeOf(asp);
    var a = me, b = you;
    var top = asp[0];
    var easy = asp.filter(function (x) { return x.cls === 'easy'; });
    var rub = asp.filter(function (x) { return x.cls === 'rub'; });
    var core = asp.filter(function (x) { return x.core === 2; });

    var axA0 = S.axesOf(cA), axB0 = S.axesOf(cB);
    var axMix = axA0.map(function (v, i) { return (v + axB0[i]) / 2; });
    var free = '<div class="card" style="padding:10px 8px 4px">' + S.radarSVG(axMix, (a.name || '나').slice(0, 1) + (b.name || '상').slice(0, 1)) +
      '<p class="small" style="text-align:center;margin-top:2px">두 사람을 겹친 여섯 축 — 각을 맺은 수로 셉니다</p></div>' +
      personCard(a, cA, '나') + personCard(b, cB, '상대') +
      '<div class="oneline" style="margin-top:12px"><p class="k">관계 유형</p><p class="t">' + S.esc(t.ttl) + '</p>' +
      '<p class="s">' + S.esc(t.why) + '</p></div>' +
      '<div class="card"><p class="p">' + S.esc(t.todo) + '</p>' +
      '<p class="small" style="margin-top:6px">각도 ' + asp.length + '개 · 합 ' + t.counts.bond + ' · 삼분·육분 ' + t.counts.easy + ' · 사분·대립 ' + t.counts.rub + '</p></div>' +
      ((core.length ? core : asp).slice(0, 8).length ?
        '<table class="t"><thead><tr><th>두 사람 사이</th><th>각도</th><th>오브</th></tr></thead><tbody>' +
        (core.length ? core : asp).slice(0, 8).map(function (x) {
          return '<tr><td>' + x.a.ko + ' · ' + x.b.ko + '</td><td>' + x.ko + ' ' + x.deg + '°</td><td class="num">' + x.orb.toFixed(1) + '°</td></tr>';
        }).join('') + '</tbody></table>' : '') +
      '<div class="card"><p class="small" style="color:var(--gold-d);font-weight:700">잘 맞는 점</p>' +
      (easy.slice(0, 3).map(function (x) { return '<p class="p" style="font-size:12px">' + S.esc((SYN && SYN.tones && SYN.tones[x.key] && SYN.tones[x.key].line) || '') + ' ' + S.esc(readOf(x)) + '</p>'; }).join('') || '<p class="p" style="font-size:12px">이 조합에서는 큰 편한 각이 잡히지 않았습니다.</p>') +
      '<p class="small" style="color:var(--lock);font-weight:700;margin-top:8px">부딪히는 점</p>' +
      (rub.slice(0, 3).map(function (x) { return '<p class="p" style="font-size:12px">' + S.esc((SYN && SYN.tones && SYN.tones[x.key] && SYN.tones[x.key].line) || '') + ' ' + S.esc(readOf(x)) + '</p>'; }).join('') || '<p class="p" style="font-size:12px">부딪히는 각은 많지 않습니다.</p>') +
      '</div>';

    /* 잠금 뒤 */
    var profs = asp.map(function (x) {
      return '<div class="sec" style="margin-top:14px;padding-top:12px"><h3>' + x.a.ko + ' · ' + x.b.ko + ' — ' + x.ko + ' ' + x.deg + '°</h3>' +
        '<p class="small">' + S.esc(basisLine(x)) + '</p>' +
        '<p class="p">' + S.esc(readOf(x)) + '</p>' +
        (adviceOf(x) ? '<p class="p" style="font-size:12px;color:var(--leaf)">' + S.esc(adviceOf(x)) + '</p>' : '') + '</div>';
    }).join('');
    var five = FIVE.map(function (k, i) {
      var pa = pts(cA)[k], pb = pts(cB)[k];
      var copy = (SYN && SYN.five && SYN.five[k]) || { ttl: POS_KO[k], why: '' };
      if (!pa || !pb) return '<div class="row"><span class="g">' + (i + 1) + '</span><span class="nm">' + copy.ttl + '</span>' +
        '<span class="tx">출생 시각이 없어 이 자리는 열지 않았습니다.</span></div>';
      var hit = asp.filter(function (x) { return (x.a.key === k) || (x.b.key === k); })[0];
      return '<div class="row"><span class="g">' + (i + 1) + '</span><span class="nm">' + copy.ttl + '</span>' +
        '<span class="tx">' + S.esc(elemLine(pa.sign, pb.sign)) + ' ' + (hit ? S.esc(adviceOf(hit)) : '이 자리에는 큰 각도가 잡히지 않았습니다.') + '</span></div>';
    }).join('');

    var blur = asp.slice(0, 2).map(function (x) { return readOf(x); }).join(' ');
    var axA = S.axesOf(cA), axB = S.axesOf(cB);
    return {
      free: free,
      share: { kind: '궁합', name: (a.name || '나') + ' ♥ ' + (b.name || '상대'), line: t.ttl,
        sub: '각도 ' + asp.length + '개 · 합 ' + t.counts.bond + ' · 삼분·육분 ' + t.counts.easy + ' · 사분·대립 ' + t.counts.rub,
        axes: axA.map(function (v, i) { return (v + axB[i]) / 2; }) },
      blur: blur || '두 사람 사이의 각도를 하나씩 풀어, 무엇이 겹쳤고 그래서 어떻게 되는지 문단으로 적었습니다.',
      full: '<section><h2>각도 전문</h2><p class="small">' + asp.length + '개 각도를 하나씩 풀었습니다. 문단마다 어떤 배치에서 나온 말인지 함께 적었습니다.</p>' +
        profs + '</section>' +
        '<section style="margin-top:20px"><h2>다섯 자리 조언</h2><div class="rows">' + five + '</div></section>' +
        '<div style="margin-top:22px">' + yearHTML(cA, cB) + '</div>' +
        '<div class="btn ghost" data-print style="margin-top:14px">PDF로 저장 (인쇄)</div>',
      mount: function (root) {
        var pr = root.querySelector('[data-print]');
        if (pr) pr.addEventListener('click', function () { window.print(); });
      }
    };
  }

  window.CONTENT = window.CONTENT || {};
  window.CONTENT.love = build;
}());
