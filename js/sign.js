/* 별자리 상세 — sign.html */
(function () {
  'use strict';
  var T = window.TARARIN, L = window.LOVE, C = window.CELEBS || [];
  /* 주소의 id(또는 sign)가 없으면 저장된 생년월일로 계산한 태양 자리로 엽니다. 둘 다 없을 때만 12별자리 선택으로 보냅니다. */
  var q = new URLSearchParams(location.search);
  var got = window.TR.resolveSign(q.get('id') || q.get('sign'));
  if (!got.id) { location.replace('index.html?pick=sign#signs'); return; }
  var id = got.id;
  var s = T.signs.filter(function (x) { return x.id === id; })[0] || window.TR.signById(id);

  document.title = '별빛서재 · ' + s.ko;
  document.getElementById('topSign').textContent = s.ko;
  document.getElementById('signTitle').textContent = s.ko;
  document.getElementById('signLede').textContent = s.sunOne;
  var meta = s.range + ' · ' + s.el + ' · 지배 행성 ' + s.ruler + '<br>항목 6개 · 관찰→해석→행동';
  if (got.from === 'birth') {
    var b = got.live.birth;
    meta += '<br><span style="color:var(--leaf)">' + b.y + '. ' + window.TR.pad(b.m) + '. ' + window.TR.pad(b.d) + '. 생년월일로 정해진 태양 자리이고, 아래 문장은 이 자리의 해설입니다 · <a href="chart.html#birth">날짜 고치기</a></span>';
  }
  document.getElementById('signMeta').innerHTML = meta;

  /* 세 줄 요약 — 상세 해설보다 먼저 */
  var sumHost = document.getElementById('signSummary');
  if (sumHost) {
    sumHost.innerHTML =
      '<div class="layers" style="margin-top:0">' +
      '<div class="layer"><div class="n">一</div><div class="c"><b>요약</b><p id="sumLead">' + s.sunOne + '</p></div></div>' +
      '<div class="layer"><div class="n">二</div><div class="c"><b>이유</b><p id="sumWhy">' + s.ko + '는 ' + s.el + ' 원소에 ' + s.ruler + '가 지배하는 자리입니다. 그래서 ' + s.tag + '으로 성질이 모입니다.</p></div></div>' +
      '<div class="layer"><div class="n">三</div><div class="c"><b>오늘 할 일</b><p id="sumToday">' + s.todo + '</p></div></div>' +
      '</div>';

    /* 해설 데이터가 오면 세 줄을 그 자리의 문장으로 바꿉니다(태양 조각의 lead·why·advice). */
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
  document.getElementById('signDisc').innerHTML = s.icon
    ? '<img src="' + s.icon + '" alt="' + s.ko + ' 표식">'
    : '<div style="width:100%;aspect-ratio:1;border:1px dashed var(--gold);display:flex;align-items:center;justify-content:center;background:var(--cream2)"><span style="font-size:38px;color:var(--gold-d)">' + s.glyph + '</span></div>';

  /* 12칸 내비 */
  document.getElementById('signNav').innerHTML = T.signs.map(function (x) {
    return '<a class="chip' + (x.id === s.id ? '' : '') + '" href="sign.html?id=' + x.id + '" style="' + (x.id === s.id ? 'border-color:var(--mid);background:var(--cream2)' : '') + '">' + x.ko + '</a>';
  }).join('');

  /* 6항목 */
  document.getElementById('blocks').innerHTML = s.blocks.map(function (b) {
    return '<div class="blk"><div class="kh">' + b.k + (b.n ? ' <i>' + b.n + '</i>' : '') + '</div><p>' + b.s.join(' ') + '</p></div>';
  }).join('');

  /* 연애 */
  var lv = L.bySign[s.id];
  document.getElementById('loveBody').innerHTML =
    '<div class="prose">' + lv.body.map(function (t) { return '<p>' + t + '</p>'; }).join('') + '</div>' +
    '<div class="chips" style="margin-top:10px"><span class="chip">끌리는 상대 <b>' + lv.good[0] + '</b></span>' +
    '<span class="chip soon">또 한 명 더</span><span class="chip soon">부딪히는 상대 2명 더</span></div>';

  /* 유명인 3명 */
  var ppl = C.filter(function (p) { return p.sign === s.id; }).slice(0, 3);
  document.getElementById('celebPeek').innerHTML = ppl.map(function (p) {
    return '<a class="librow" href="stars.html?sign=' + s.id + '"><div class="ic">' + (p.field_ko || '·').slice(0, 1) + '</div>' +
      '<div class="tx"><b>' + p.name_ko + ' · ' + p.birth.replace(/-/g, '. ') + '</b><span>' + p.field_ko + ' · ' + (p.nationality || '') + '</span>' +
      '<span style="color:#232920;font-size:11.5px;margin-top:2px">' + p.line + '</span></div><span class="go">›</span></a>';
  }).join('') + '<p style="font-size:10.5px;line-height:1.7;color:#4E6E5C;margin-top:8px">공개된 생년월일만 씁니다. 사진·초상은 쓰지 않고, 앞일도 쓰지 않습니다.</p>';

  document.getElementById('celebAll').setAttribute('href', 'stars.html?sign=' + s.id);

  /* 다른 별자리 */
  document.getElementById('signsAll').innerHTML = T.signs.map(function (x) {
    var disc = x.icon ? '<span class="disc"><img src="' + x.icon + '" alt=""></span>'
      : '<span class="disc blank"><span class="gl">' + window.TR.glyph(x.glyph) + '</span></span>';
    return '<a class="sign-chip" href="sign.html?id=' + x.id + '">' + disc + '<span class="nm">' + x.ko + '</span><span class="rg">' + x.range + '</span></a>';
  }).join('');

  window.TR.pushOpened({ type: 'sign', title: s.ko + ' 해설', sub: s.tag, href: 'sign.html?id=' + s.id, at: Date.now() });
})();
