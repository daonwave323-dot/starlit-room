/* 별빛서재 · 한 줄 요약 (chart-view.html) — 계산값과 저장된 별자리 데이터만 씁니다. */
(function () {
  'use strict';
  var host = document.getElementById('oneLine');
  if (!host || !window.TRCHART || !window.TARARIN) return;
  var CH = window.TRCHART.live() || window.TRCHART.get();
  var T = window.TARARIN;
  var byId = function (id) { for (var i = 0; i < T.signs.length; i++) if (T.signs[i].id === id) return T.signs[i]; return null; };
  if (!CH || !CH.positions) return;
  var sun = byId(CH.positions[0].sign), moon = byId(CH.positions[1].sign);
  var asc = (CH.angles && CH.angles.asc) ? byId(CH.angles.asc.sign) : null;
  if (!sun || !moon) return;
  var live = !!CH.live;
  var tag = live ? '' : '<span class="ol-ex">예시</span>';
  host.innerHTML =
    '<p class="ol-k">한 줄 요약' + tag + '</p>' +
    '<div class="chips" style="margin:0 0 8px">' +
      '<span class="chip">태양 <b>' + sun.ko + '</b></span>' +
      '<span class="chip">달 <b>' + moon.ko + '</b></span>' +
      '<span class="chip">상승궁 <b>' + (asc ? asc.ko : '보지 않음') + '</b></span>' +
    '</div>' +
    '<p class="ol-tx">' + sun.sunOne + '</p>' +
    '<p class="ol-sub">' + (live ? '입력하신 출생 정보로 계산한 값입니다.' : '아직 출생 정보가 없어 예시 차트로 보여 드립니다.') + '</p>';
  var st = document.getElementById('chartStamp');
  if (st) st.textContent = CH.stamp;
}());
