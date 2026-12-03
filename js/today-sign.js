/* 별빛서재 · 오늘의 별자리 결과 (today.html)
   - 출생 정보가 없으면 결과를 그리지 않습니다(guard-today.js 가 먼저 보냅니다).
   - 태양 자리와 오늘 할 일 세 줄까지만 그립니다. 이어지는 해설은 chart-paid.html.
*/
(function () {
  'use strict';
  var T = window.TARARIN || {};
  var TR = window.TR;
  if (!TR) return;
  function pad(n) { return TR.pad(n); }
  var birth = TR.read(TR.KEY.birth, null);
  if (!birth || !birth.y) { location.replace('chart.html?next=today'); return; }

  var CH = window.TRCHART ? (window.TRCHART.live() || null) : null;
  var dateSun = TR.sunFromDate(birth.m, birth.d);
  var sunPos = CH ? CH.positions[0] : null;
  var signId = sunPos ? sunPos.sign : dateSun.id;
  var s = TR.signById(signId);
  var moonPos = CH ? CH.positions[1] : null;
  var asc = (CH && CH.angles && CH.timeKnown) ? CH.angles.asc : null;

  document.title = '별빛서재 · 오늘의 ' + s.ko;
  var h1 = document.getElementById('todayH1');
  if (h1) h1.innerHTML = '오늘의 <em>' + s.ko + '</em>';
  var st = document.getElementById('todayStamp');
  if (st) st.textContent = birth.y + '. ' + pad(birth.m) + '. ' + pad(birth.d) + '. ' +
    (birth.unknown ? '시각 모름' : pad(birth.h) + ':' + pad(birth.mi)) + ' · ' + birth.city +
    (CH ? ' — 출생지 기준으로 계산했습니다.' : ' — 날짜로 태양 자리만 계산했습니다.');

  var disc = s.icon
    ? '<span class="disc"><img src="' + s.icon + '" alt="' + s.ko + ' 표식"></span>'
    : '<span class="disc"><span class="gl" aria-hidden="true">' + TR.glyph(s.glyph) + '</span></span>';
  var pos = ['<span>태양 <b>' + (sunPos ? sunPos.text : s.range) + '</b></span>'];
  if (moonPos) pos.push('<span>달 <b>' + moonPos.text + '</b></span>');
  pos.push('<span>상승궁 <b>' + (asc ? asc.text : '시각이 없어 보지 않음') + '</b></span>');
  var card = document.getElementById('todayCard');
  if (card) card.innerHTML =
    '<div class="row">' + disc + '<div><h3>' + s.ko + '</h3><div class="meta">' + s.range + ' · ' + s.el + ' 원소 · 지배 행성 ' + s.ruler + '</div></div></div>' +
    '<div class="pos">' + pos.join('') + '</div>' +
    '<p class="stamp">' + (sunPos ? '해가 ' + sunPos.text + '에 있습니다. ' : '') +
      '태양 자리는 태어난 날 해가 있던 자리이고, 오늘의 문장은 이 자리의 해설에서 가져옵니다.' +
      (dateSun.cusp ? ' 경계일이라 하루 차이로 이웃 별자리가 될 수 있습니다.' : '') + '</p>';

  var lead = s.sunOne;
  var why = s.ko + '는 ' + s.el + ' 원소, 지배 행성 ' + s.ruler + '인 자리입니다. 그래서 ' + s.tag + ro(s.tag) + ' 성질이 모입니다.';
  var today = s.todo;
  function paint(piece) {
    var lines = [['요약', piece && piece.lead ? piece.lead : lead],
                 ['이유', piece && piece.why ? piece.why : why],
                 ['오늘 할 일', piece && piece.advice ? piece.advice : today]];
    var host = document.getElementById('todayLines');
    if (host) host.innerHTML = lines.map(function (l, i) {
      return '<div class="layer"><div class="n">' + ['一', '二', '三'][i] + '</div><div class="c"><b>' + l[0] + '</b><p>' + l[1] + '</p></div></div>';
    }).join('');
  }
  paint(null);
  if (window.TRINTERP) {
    window.TRINTERP.ready().then(function (data) {
      var piece = data && data.planets && data.planets.sun && data.planets.sun.signs[s.id];
      if (piece) paint(piece);
    });
  }

  var free = [
    '태양 자리 판정과 계산 근거 (해가 어느 자리에 있었는지)',
    '세 줄 요약 — 요약 · 이유 · 오늘 할 일',
    '태양 별자리 12궁 해설 — 항목 6개 × 3문장, <a href="sign.html?id=' + s.id + '">' + s.ko + ' 해설</a>',
    '오늘의 하늘과 오늘의 카드 한 장 (하루 한 번)',
    '출생차트 원판 — 행성 10 · 하우스 12 · 각도'
  ];
  var fl = document.getElementById('freeList');
  if (fl) fl.innerHTML = free.map(function (t) { return '<li>' + t + '</li>'; }).join('');

  if (birth.unknown) {
    var note = document.getElementById('todayNote');
    if (note) {
      note.hidden = false;
      note.innerHTML = '태어난 시각을 모른다고 하셔서 상승궁과 하우스는 열지 않았습니다. 태양과 달, 행성은 그날 정오(12:00, 출생지 기준) 자리로 계산했습니다. 시각을 아시면 <a href="chart.html?next=today">출생 정보</a>에서 다시 넣어 주세요.';
    }
  }
  TR.pushOpened({ type: 'sign', title: '오늘의 ' + s.ko, sub: '태양 자리 · 세 줄', href: 'today.html', at: Date.now() });
}());
