/* 같은 별자리 유명인 — stars.html */
(function () {
  'use strict';
  var T = window.TARARIN, C = window.CELEBS || [];
  /* sign이 없으면 저장된 생년월일의 태양 자리 유명인으로 엽니다. 둘 다 없으면 12별자리 선택으로 보냅니다. */
  var got = window.TR.resolveSign(new URLSearchParams(location.search).get('sign'));
  if (!got.id) { location.replace('index.html?pick=sign#signs'); return; }
  var id = got.id;
  var s = T.signs.filter(function (x) { return x.id === id; })[0] || window.TR.signById(id);

  document.getElementById('topSign').textContent = s.ko;
  document.getElementById('starTitle').innerHTML = s.ko + ' <em>유명인</em> 10인';
  document.getElementById('freeTitle').textContent = '먼저 ' + s.ko + ' 세 사람';
  document.getElementById('signNav').innerHTML = T.signs.map(function (x) {
    return '<a class="chip" href="stars.html?sign=' + x.id + '" style="' + (x.id === id ? 'border-color:var(--mid);background:var(--cream2)' : '') + '">' + x.ko + '</a>';
  }).join('');

  var mine = C.filter(function (p) { return p.sign === id; });
  var free = mine.slice(0, 3), rest = mine.slice(3);

  function row(p, blurred) {
    return '<div class="librow"' + (blurred ? ' style="filter:blur(3.4px);opacity:.55;user-select:none"' : '') + '>' +
      '<div class="ic">' + (p.field_ko || '').slice(0, 1) + '</div>' +
      '<div class="tx"><b>' + p.name_ko + (p.name_en ? ' <span style="font-weight:400;font-size:10px;color:var(--silver2)">' + p.name_en + '</span>' : '') + '</b>' +
      '<span>' + p.birth.replace(/-/g, '. ') + ' · ' + p.field_ko + (p.nationality ? ' · ' + p.nationality : '') + '</span>' +
      '<span style="color:#232920;font-size:11.5px;line-height:1.6;margin-top:3px;display:block">' + p.line + '</span></div>' +
      '<a class="go" href="#" onclick="return false">↗</a></div>';
  }

  document.getElementById('freeList').innerHTML = free.map(function (p) { return row(p, false); }).join('') +
    '<p style="font-size:10.5px;line-height:1.7;color:#4E6E5C;margin-top:10px">출처: ' + free.map(function (p) { return p.source.replace('https://', ''); })[0] + ' 외 위키백과. 생년월일은 공개된 값만 씁니다.</p>';

  document.getElementById('lockRows').innerHTML = rest.map(function (p) { return row(p, true); }).join('');

  document.getElementById('bySignBody').innerHTML = '<div class="prose"><p>' + window.BY_SIGN[id].join(' ') + '</p></div>';

  window.TR.pushOpened({ type: 'stars', title: s.ko + ' 유명인 10인', sub: '무료 3인 · 유료 10인', href: 'stars.html?sign=' + id, at: Date.now() });
})();
