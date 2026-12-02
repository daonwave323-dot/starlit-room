/* =========================================================
   별빛서재 · 공통 머리글 한 벌 (2026-12-02)
   페이지마다 머리글을 복사하지 않도록, 몸에 둔 빈 자리
   <header data-hub-head data-title="화면 이름"></header> 를 찾아 그립니다.
     · data-hub 이 있으면 대문용 (사이트명 + 상태)
     · 없으면 하위 화면용 (← 대문 · 가운데 화면 제목)
   ← 는 언제나 대문(index.html)으로 갑니다.
   ========================================================= */
(function () {
  'use strict';

  var host = document.querySelector('[data-hub-head]');
  if (!host) return;

  var title = host.getAttribute('data-title') || '';
  var isHub = host.hasAttribute('data-hub');
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };

  var inner;
  if (isHub) {
    inner = '<div class="hh-in hub">' +
      '<a class="hh-brand" href="index.html">별빛서재<small>STARLIT ROOM</small></a>' +
      '<div class="hh-meta">' +
        '<a class="hh-lib" href="library.html">보관함</a>' +
        '<a class="hh-lib" href="chart.html#sky">이번 달 하늘</a>' +
        '<span class="sr"><b id="topToday" data-today></b><span id="topSky" data-today-sky></span></span>' +
      '</div></div>';
  } else {
    inner = '<div class="hh-in sub">' +
      '<a class="hh-back" href="index.html" aria-label="대문으로">←</a>' +
      '<span class="hh-title" id="hubTitle">' + esc(title) + '</span>' +
      '<span class="hh-sp" aria-hidden="true"></span></div>';
  }

  var head = document.createElement('header');
  head.className = 'hub-head';
  head.setAttribute('role', 'banner');
  head.innerHTML = inner;
  host.parentNode.replaceChild(head, host);
}());
