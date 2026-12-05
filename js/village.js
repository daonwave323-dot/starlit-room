/* =========================================================
   별빛 서재 · 마을 (2026-12-06 · 라이브)
   지도가 '도면'이라면 마을은 '실제 밤 풍경'입니다.
   그림 한 장 위에 네 방과 서재 입구를 얹고, 누르면 그 방으로 들어갑니다.

   주소: #/village
     점성술의 방 → #/room/astro   (관측탑 — 둥근 별 관측기)
     타로의 방   → #/room/tarot   (언덕 위 집 — 커튼 친 방)
     해몽의 방   → #/room/dream   (류트가 기대인 돌집 — 음유시인)
     연금술의 방 → #/room/alchemy (왼쪽 집 — 창가의 증류기)
     서재        → #/unified      (가운데 성당 — 네 방의 현관)
     '지도로'     → #/map

   그림은 가로 16:9 한 장, 세로 9:16 한 장. 화면 비율에 맞춰 골라 쓰고
   (aspect-ratio 1:1 이하면 세로 그림), 두 그림 모두 잘리지 않게 덮습니다.
   노드 좌표는 그림마다 따로 — 가로는 --dx·--dy, 세로는 --mx·--my.
   ========================================================= */
(function () {
  'use strict';

  var WIDE = 'static/village/village-wide.webp';
  var TALL = 'static/village/village-tall.webp';

  var ICON = {
    star: '<circle cx="12" cy="12" r="3.4"/><path d="M12 3.4v2.3M12 18.3v2.3M3.4 12h2.3M18.3 12h2.3M5.9 5.9l1.6 1.6M16.5 16.5l1.6 1.6M18.1 5.9l-1.6 1.6M7.5 16.5l-1.6 1.6"/>',
    card: '<rect x="6.4" y="3.8" width="11.2" height="16.4" rx="2.2"/><path d="M12 9.2v5.6M9.6 11.2h4.8"/>',
    moon: '<path d="M15.4 4.4a7.6 7.6 0 1 0 4.2 13 8.6 8.6 0 0 1-4.2-13z"/>',
    flask: '<path d="M9.8 3.6h4.4M11 3.6v5.6L6.5 17.1a1.9 1.9 0 0 0 1.7 2.9h7.6a1.9 1.9 0 0 0 1.7-2.9L13 9.2V3.6"/><path d="M8.4 14.2h7.2"/>',
    book: '<path d="M4.6 5.4h5.6A2.4 2.4 0 0 1 12.6 7.8V20a1.9 1.9 0 0 0-1.9-1.9H4.6z"/><path d="M19.4 5.4h-5.6A2.4 2.4 0 0 0 11.4 7.8V20a1.9 1.9 0 0 1 1.9-1.9h6.1z"/>'
  };

  /* dx·dy = 가로 그림(16:9) 위 %, mx·my = 세로 그림(9:16) 위 % */
  var NODES = [
    { id: 'astro',   ko: '점성술의 방', icon: 'star',  href: '#/room/astro',
      dx: 14.2, dy: 23.2, mx: 24.6, my: 24.2 },
    { id: 'tarot',   ko: '타로의 방',   icon: 'card',  href: '#/room/tarot',
      dx: 84.0, dy: 37.6, mx: 74.0, my: 35.2 },
    { id: 'dream',   ko: '해몽의 방',   icon: 'moon',  href: '#/room/dream',
      dx: 84.0, dy: 74.2, mx: 73.6, my: 75.4 },
    { id: 'alchemy', ko: '연금술의 방', icon: 'flask', href: '#/room/alchemy',
      dx: 19.6, dy: 72.6, mx: 23.4, my: 71.6 },
    { id: 'shelf',   ko: '서재', sub: '통합 뽑기', icon: 'book', href: '#/unified', main: true,
      dx: 51.4, dy: 56.8, mx: 50.0, my: 42.0 }
  ];

  function nodeHTML(n) {
    return '<a class="vlg-n' + (n.main ? ' vlg-n-main' : '') + '" href="' + n.href + '" data-vlg="' + n.id + '"' +
      ' style="--dx:' + n.dx + '%;--dy:' + n.dy + '%;--mx:' + n.mx + '%;--my:' + n.my + '%">' +
      '<svg class="vlg-i" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor"' +
      ' stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[n.icon] + '</svg>' +
      '<span class="vlg-l"><b>' + n.ko + '</b>' +
        (n.sub ? '<i>' + n.sub + '</i>' : '') + '</span>' +
      '</a>';
  }

  function stageHTML() {
    return '<div class="vlg" id="vlgStage">' +
      '<div class="vlg-world">' +
        '<picture class="vlg-pic">' +
          '<source media="(max-aspect-ratio: 1/1)" srcset="' + TALL + '">' +
          '<img src="' + WIDE + '" alt="별빛서재의 마을 — 밤하늘 아래 관측탑과 서재, 네 채의 방" decoding="async">' +
        '</picture>' +
        '<div class="vlg-ns">' + NODES.map(nodeHTML).join('') + '</div>' +
      '</div>' +
      '<h1 class="vlg-t">별빛서재의 마을</h1>' +
      '<a class="vlg-back" href="#/map">' +
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"' +
        ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M10 6l-6 6 6 6"/><path d="M4 12h16"/></svg>' +
        '<span>지도로</span></a>' +
      '<p class="vlg-hint">방을 누르면 들어갑니다</p>' +
    '</div>';
  }

  function mount() {
    var main = document.getElementById('main');
    if (!main) return;

    /* 앞 화면의 잠금·축 상태를 끊고 시작합니다 */
    if (window.STARLIT_ENTER) window.STARLIT_ENTER.unmount();
    if (window.STARLIT_FLOW && window.STARLIT_FLOW.reset) window.STARLIT_FLOW.reset();
    document.body.classList.remove('st-room');
    document.body.classList.add('st-village');

    var top = document.getElementById('top');
    if (top) top.innerHTML = '';
    var bar = document.getElementById('bar');
    if (bar) { bar.hidden = true; bar.innerHTML = ''; }

    main.innerHTML = stageHTML();
    document.title = '별빛서재의 마을';
    try { history.replaceState(null, '', location.pathname + location.search + '#/village'); } catch (e) {}
    window.scrollTo(0, 0);
    if (window.SHELL && window.SHELL.sync) window.SHELL.sync();
  }

  function unmount() {
    var st = document.getElementById('vlgStage');
    if (st && st.parentNode) st.parentNode.removeChild(st);
    document.body.classList.remove('st-village');
  }

  window.STARLIT_VILLAGE = { mount: mount, unmount: unmount, nodes: NODES };
}());
