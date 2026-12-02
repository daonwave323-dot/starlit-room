/* 별자리 상세 · 태양 × 별자리 해설 — sign.html
   문장은 data/interpretations/planets.json에서 읽어 그대로 그립니다.
   (HTML에 문장을 옮겨 적지 않습니다. 데이터를 고치면 화면도 같이 바뀝니다.)
   한 조각 = 정석 의미 → 실생활 → 좋을 때 / 흐릴 때 → 오늘 한 줄. */
(function () {
  'use strict';
  var host = document.getElementById('sunInterp');
  if (!host || !window.TR) return;

  var q = new URLSearchParams(location.search);
  var got = window.TR.resolveSign(q.get('id') || q.get('sign'));
  if (!got.id) return;
  var esc = window.TR.esc;

  function render(piece, body) {
    var roleEl = document.getElementById('sunRole');
    if (roleEl) {
      roleEl.innerHTML = '해설 조각 — <b>' + esc(body.label || '태양') + '</b>' +
        (body.role ? ' · ' + esc(body.role) : '');
    }
    host.innerHTML = window.TRINTERP
      ? window.TRINTERP.planetHTML(piece)
      : '<div class="sunpiece"><p class="sun-hl">' + esc(piece.headline) + '</p>' +
        '<p class="sun-bd">' + esc(piece.body) + '</p></div>';
  }

  function fail() {
    host.innerHTML = '<div class="note-box">해설 조각을 불러오지 못했습니다. ' +
      '잠시 뒤 새로 고치시거나 <a href="index.html#signs">12별자리 표</a>에서 다시 열어 주세요.</div>';
  }

  if (!window.TRINTERP) { fail(); return; }
  window.TRINTERP.ready().then(function (data) {
    if (!data) { fail(); return; }
    var body = data.planets && data.planets.sun;
    var piece = body && body.signs && body.signs[got.id];
    if (!piece) { fail(); return; }
    render(piece, body);
  });
})();
