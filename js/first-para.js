/* 별빛서재 · 이어지는 해설의 첫 문단 (chart-read.html)
   - 계산된 값으로 만든 실제 문장만 그립니다. 지어낸 문장을 넣지 않습니다. */
(function () {
  'use strict';
  var TR = window.TR;
  if (!TR || !window.TRCHART) return;
  var CH = window.TRCHART.live();
  if (!CH) return;
  var st = document.getElementById('chartStamp');
  if (st) st.textContent = CH.stamp;
  /* 세 줄 화면에는 세 줄만 — 뒤에 붙는 긴 문단은 다음 화면(첫 문단)에서 봅니다 */
  document.addEventListener('DOMContentLoaded', function () {
    var h = document.getElementById('summaryHost');
    if (!h) return;
    var prose = h.querySelector('.prose');
    if (prose) prose.parentNode.removeChild(prose);
  });

  var host = document.getElementById('firstPara');
  if (!host) return;
  var text = window.TRCHART.preview(CH);
  if (!text) { host.innerHTML = '<p class="chart-fine">해설 데이터를 불러오지 못했습니다. 잠시 뒤 새로 고쳐 주세요.</p>'; return; }
  var sun = CH.positions[0], moon = CH.positions[1];
  var asc = (CH.angles && CH.timeKnown) ? CH.angles.asc : null;
  host.innerHTML = '<p>' + TR.esc(text) + '</p>' +
    '<p class="chart-fine">태양 <b>' + sun.text + '</b> · 달 <b>' + moon.text + '</b> · 상승궁 <b>' + (asc ? asc.text : '시각이 없어 보지 않음') + '</b></p>' +
    '<p class="chart-fine">' + TR.esc(CH.stamp) + ' 기준입니다.</p>';
  var note = document.getElementById('firstNote');
  if (note) {
    note.hidden = false;
    note.innerHTML = '첫 문단은 여기까지입니다. 이 차트에는 이어지는 문단 <b>6개</b>와 행성 10 · 하우스 12 · 각도 이야기가 더 있습니다.';
  }
}());
