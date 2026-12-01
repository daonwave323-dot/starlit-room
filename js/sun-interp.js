/* 별자리 상세 · 태양 × 별자리 해설 — sign.html
   문장은 data/interpretations/planets.json에서 읽어 그대로 그립니다.
   (HTML에 문장을 옮겨 적지 않습니다. 데이터를 고치면 화면도 같이 바뀝니다.) */
(function () {
  'use strict';
  var host = document.getElementById('sunInterp');
  if (!host || !window.TR) return;

  var q = new URLSearchParams(location.search);
  var got = window.TR.resolveSign(q.get('id') || q.get('sign'));
  if (!got.id) return;
  var esc = window.TR.esc;

  function render(piece, planet) {
    var roleEl = document.getElementById('sunRole');
    if (roleEl) {
      roleEl.innerHTML = '해설 조각 — <b>' + esc(planet.label || '태양') + '</b>' +
        (planet.role ? ' · ' + esc(planet.role) : '');
    }
    var kw = (piece.keywords && piece.keywords.length)
      ? '<div class="sun-kw"><span class="lab">해석 근거</span>' + piece.keywords.map(function (k) {
          return '<span class="chip">' + esc(k) + '</span>';
        }).join('') + '</div>'
      : '';
    host.innerHTML =
      '<div class="sunpiece">' +
        '<p class="sun-hl">' + esc(piece.headline) + '</p>' +
        '<p class="sun-bd">' + esc(piece.body) + '</p>' +
        '<p class="sun-sh"><b>그늘</b>' + esc(piece.shadow) + '</p>' +
        kw +
      '</div>';
  }

  fetch('data/interpretations/planets.json', { cache: 'no-cache' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (data) {
      var planet = data && data.sun;
      var piece = planet && planet.signs && planet.signs[got.id];
      if (!piece) throw new Error('이 별자리의 해설 조각이 아직 없습니다');
      render(piece, planet);
    })
    .catch(function () {
      host.innerHTML = '<div class="note-box">해설 조각을 불러오지 못했습니다. ' +
        '잠시 뒤 새로 고치시거나 <a href="index.html#signs">12별자리 표</a>에서 다시 열어 주세요.</div>';
    });
})();
