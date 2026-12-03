/* 별빛서재 · 내 차트 화면은 출생 정보가 먼저입니다 (2026-12-03).
   저장된 출생 정보가 없으면 결과를 그리지 않고 입력 화면으로 보냅니다. */
(function () {
  'use strict';
  var ok = false;
  try { ok = !!localStorage.getItem('tararin.birth'); } catch (e) { ok = false; }
  if (!ok) location.replace('chart.html');
}());
