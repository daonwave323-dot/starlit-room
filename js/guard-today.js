/* 별빛서재 · 오늘의 별자리도 출생 정보가 먼저입니다. 없으면 입력 화면으로. */
(function () {
  'use strict';
  var ok = false;
  try { ok = !!localStorage.getItem('tararin.birth'); } catch (e) { ok = false; }
  if (!ok) location.replace('chart.html?next=today');
}());
