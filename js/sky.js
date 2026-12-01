/* 오늘의 하늘 — sky.html */
(function () {
  'use strict';
  var T = window.TARARIN;
  var list = document.getElementById('skyList');
  if (list) {
    list.innerHTML = T.sky.items.map(function (it) {
      return '<div class="sky-item" style="display:flex;gap:12px;padding:13px 0;border-top:1px dotted var(--gold)">' +
        '<div style="flex:0 0 62px;font-family:var(--serif);font-size:11px;color:var(--gold-d);line-height:1.5;padding-top:2px">' + it.when +
        '<span style="display:block;color:var(--silver2);font-size:9.5px">' + it.time + '</span></div>' +
        '<div style="flex:1;min-width:0"><h3 style="font-size:13.5px;font-weight:600;color:var(--deep);margin-bottom:3px">' + it.title + '</h3>' +
        '<p style="font-size:12.5px;line-height:1.78;color:#333b32">' + it.body + '</p></div></div>';
    }).join('');
  }
  var month = document.getElementById('monthList');
  if (month) {
    month.innerHTML = T.sky.month.map(function (m) {
      return '<div class="mrow"><div class="d">' + m.d + '</div><div class="e"><b>' + m.t + '</b><span>' + m.s + '</span></div><span class="free">무료</span></div>';
    }).join('');
  }
})();
