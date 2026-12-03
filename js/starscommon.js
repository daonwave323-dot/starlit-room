/* 별빛서재 · 같은 별자리 공통점 (stars-common.html) */
(function () {
  'use strict';
  var T = window.TARARIN;
  if (!T || !window.TR) return;
  var got = window.TR.resolveSign(new URLSearchParams(location.search).get('sign'));
  if (!got.id) { location.replace('signs.html'); return; }
  var s = window.TR.signById(got.id);
  var host = document.getElementById('bySignBody');
  if (!host) return;
  var lines = (window.BY_SIGN && window.BY_SIGN[s.id]) || [];
  host.innerHTML = '<h2 style="margin-bottom:8px">' + s.ko + '</h2>' +
    '<div class="prose">' + lines.map(function (t) { return '<p>' + window.TR.esc(t) + '</p>'; }).join('') + '</div>';
  document.title = '별빛서재 · ' + s.ko + ' 공통점';
  var h1 = document.getElementById('commonTitle');
  if (h1) h1.innerHTML = s.ko + ' 사람들의 <em>공통점</em>';
})();
