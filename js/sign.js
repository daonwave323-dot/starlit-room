/* 별빛서재 · 별자리 한 자리 — sign.html / sign-detail.html / sign-sun.html / sign-love.html
   한 화면 한 가지: 세 줄 → 여섯 항목 → 태양 조각 → 연애와 관계.
   이 스크립트는 페이지에 있는 것만 그립니다(없는 요소는 건너뜁니다).
*/
(function () {
  'use strict';
  var T = window.TARARIN, L = window.LOVE, C = window.CELEBS || [];
  var q = new URLSearchParams(location.search);
  var got = window.TR.resolveSign(q.get('id') || q.get('sign'));
  if (!got.id) { location.replace('signs.html'); return; }
  var id = got.id;
  var s = T.signs.filter(function (x) { return x.id === id; })[0] || window.TR.signById(id);
  function $(x) { return document.getElementById(x); }
  function pad(n) { return window.TR.pad(n); }
  function ro(w) {
    var s2 = String(w || ''); if (!s2) return '로';
    var c = s2.charCodeAt(s2.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return '로';
    return ((c - 0xAC00) % 28) ? '으로' : '로';
  }


  document.title = '별빛서재 · ' + s.ko;
  if ($('signTitle')) $('signTitle').textContent = s.ko;
  if ($('signLede')) $('signLede').textContent = s.sunOne;

  var meta = s.range + ' · ' + s.el + ' · 지배 행성 ' + s.ruler + '<br>항목 6개 · 관찰→해석→행동';
  if (got.from === 'birth') {
    var b = got.live.birth;
    meta += '<br><span style="color:var(--leaf)">' + b.y + '. ' + pad(b.m) + '. ' + pad(b.d) + '. 생년월일로 정해진 태양 자리이고, 아래 문장은 이 자리의 해설입니다 · <a href="chart.html">날짜 고치기</a></span>';
  }
  if ($('signMeta')) $('signMeta').innerHTML = meta;

  /* 하위 화면의 제목 */
  [['detailTitle', '여섯 항목'], ['sunTitle', '태양이 이 자리에 있을 때'], ['loveTitle', '연애와 관계']].forEach(function (pair) {
    var el = $(pair[0]);
    if (el) el.innerHTML = s.ko + ' · <em>' + pair[1] + '</em>';
  });
  /* 다음 화면 링크에 같은 별자리를 넘깁니다 */
  [['nextDetail', 'sign-detail.html'], ['nextSun', 'sign-sun.html'], ['nextLove', 'sign-love.html']].forEach(function (pair) {
    var el = $(pair[0]);
    if (el) el.setAttribute('href', pair[1] + '?id=' + s.id);
  });

  /* 세 줄 요약 — sign.html */
  var sumHost = $('signSummary');
  if (sumHost) {
    sumHost.innerHTML =
      '<div class="layers" style="margin-top:0">' +
      '<div class="layer"><div class="n">一</div><div class="c"><b>요약</b><p id="sumLead">' + s.sunOne + '</p></div></div>' +
      '<div class="layer"><div class="n">二</div><div class="c"><b>이유</b><p id="sumWhy">' + s.ko + '는 ' + s.el + ' 원소, 지배 행성 ' + s.ruler + '인 자리입니다. 그래서 ' + s.tag + ro(s.tag) + ' 성질이 모입니다.</p></div></div>' +
      '<div class="layer"><div class="n">三</div><div class="c"><b>오늘 할 일</b><p id="sumToday">' + s.todo + '</p></div></div>' +
      '</div>';
    if (window.TRINTERP) {
      window.TRINTERP.ready().then(function (data) {
        var piece = data && data.planets && data.planets.sun && data.planets.sun.signs[s.id];
        if (!piece) return;
        [['sumLead', piece.lead], ['sumWhy', piece.why], ['sumToday', piece.advice]].forEach(function (pair) {
          var el = document.getElementById(pair[0]);
          if (el && pair[1]) el.textContent = pair[1];
        });
      });
    }
  }

  if ($('signDisc')) $('signDisc').innerHTML = s.icon
    ? '<img src="' + s.icon + '" alt="' + s.ko + ' 표식">'
    : '<div style="width:100%;aspect-ratio:1;border:1px dashed var(--gold);display:flex;align-items:center;justify-content:center;background:var(--cream2)"><span style="font-size:38px;color:var(--gold-d)">' + s.glyph + '</span></div>';

  if ($('signNav')) $('signNav').innerHTML = T.signs.map(function (x) {
    return '<a class="chip" href="sign.html?id=' + x.id + '" style="' + (x.id === s.id ? 'border-color:var(--mid);background:var(--cream2)' : '') + '">' + x.ko + '</a>';
  }).join('');

  /* 여섯 항목 — sign-detail.html */
  var blocks = $('blocks');
  if (blocks) blocks.innerHTML = s.blocks.map(function (b) {
    return '<div class="blk"><div class="kh">' + b.k + (b.n ? ' <i>' + b.n + '</i>' : '') + '</div><p>' + b.s.join(' ') + '</p></div>';
  }).join('');

  /* 연애 — sign-love.html */
  var loveHost = $('loveBody');
  if (loveHost && L && L.bySign[s.id]) {
    var lv = L.bySign[s.id];
    loveHost.innerHTML = '<div class="prose">' + lv.body.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div>' +
      '<div class="chips" style="margin-top:10px"><span class="chip">끌리는 상대 <b>' + lv.good[0] + '</b></span>' +
      '<span class="chip soon">또 한 명 더</span><span class="chip soon">부딪히는 상대 2명 더</span></div>';
    if ($('loveGood')) $('loveGood').textContent = lv.good.join(' · ');
    if ($('loveHard')) $('loveHard').textContent = lv.hard.join(' · ');
  }

  /* 같은 별자리 유명인 미리보기 (이 화면에 자리가 있을 때만) */
  if ($('celebPeek')) {
    var ppl = C.filter(function (p) { return p.sign === s.id; }).slice(0, 3);
    $('celebPeek').innerHTML = ppl.map(function (p) {
      return '<a class="librow" href="stars.html?sign=' + s.id + '"><div class="ic">' + (p.field_ko || '·').slice(0, 1) + '</div>' +
        '<div class="tx"><b>' + p.name_ko + ' · ' + p.birth.replace(/-/g, '. ') + '</b><span>' + p.field_ko + ' · ' + (p.nationality || '') + '</span></div><span class="go">›</span></a>';
    }).join('');
    if ($('celebAll')) $('celebAll').setAttribute('href', 'stars.html?sign=' + s.id);
  }

  if ($('signsAll')) $('signsAll').innerHTML = T.signs.map(function (x) {
    var disc = x.icon ? '<span class="disc"><img src="' + x.icon + '" alt=""></span>'
      : '<span class="disc blank"><span class="gl">' + window.TR.glyph(x.glyph) + '</span></span>';
    return '<a class="sign-chip" href="sign.html?id=' + x.id + '">' + disc + '<span class="nm">' + x.ko + '</span><span class="rg">' + x.range + '</span></a>';
  }).join('');

  window.TR.pushOpened({ type: 'sign', title: s.ko + ' 해설', sub: s.tag, href: location.pathname.split('/').pop() + '?id=' + s.id, at: Date.now() });
}());
