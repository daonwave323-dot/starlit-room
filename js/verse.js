/* =========================================================
   별빛 서재 · 신탁시 (라이브, 2026-12-06)
   타로 한 장에 붙은 신탁시를 한 화면으로 보여 줍니다.
   사용자 지시: 2행과 3행 사이, 풀이 앞의 가로 구분선을 없애고
   네 줄이 한 덩어리로 이어지게. 행간은 넉넉히.
   시는 data/tarot-verse.js 의 탑(XVI) 정본 그대로. 새로 쓰지 않았습니다.
   무료 경계: 1·2행 무료 / 3·4행 + 쉬운 풀이는 유료 —
   결제 전에는 유료 본문을 화면(DOM)에 싣지 않고 경계만 표시합니다.
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;
  function esc(s) { return S ? S.esc(String(s == null ? '' : s)) : String(s == null ? '' : s); }

  var KEY = 'major_XVI';
  var CARD = { art: 'assets/img/tarot-art/16-maj_XVI.jpg', ko: '탑', sub: '무너지는 성벽' };

  function mount() {
    document.body.classList.remove('st-room');
    if (window.STARLIT_FLOW && window.STARLIT_FLOW.reset) window.STARLIT_FLOW.reset();
    if (window.STARLIT_ENTER) window.STARLIT_ENTER.unmount();
    if (window.STARLIT_VILLAGE) window.STARLIT_VILLAGE.unmount();
    var top = document.getElementById('top');
    var main = document.getElementById('main');
    var bar = document.getElementById('bar');
    if (bar) { bar.hidden = true; bar.innerHTML = ''; }
    if (top) {
      top.innerHTML = '<div class="st-top-in">' +
        '<button class="st-back" type="button" data-vs-back aria-label="뒤로">←</button>' +
        '<span class="st-name">신탁시 · 탑</span><span class="st-cnt"></span>' +
        (window.SHELL ? window.SHELL.menuBtn() : '') + '</div>';
    }
    try { history.replaceState(null, '', location.pathname + location.search + '#/verse'); } catch (e) {}

    var v = (window.TAROT_VERSE || {})[KEY];
    if (!v) { main.innerHTML = '<p>시 데이터를 찾지 못했습니다.</p>'; return; }

    /* 네 줄은 가로 구분선 없이 한 덩어리로 — 무료 경계는 2행 끝의 작은 표로만 답니다.
       3·4행은 유료라 결제 전에는 싣지 않습니다. */
    var verse =
      '<p>' + esc(v.lines[0]) + '<br>' + esc(v.lines[1]) + '<span class="free-tag">여기까지 무료</span></p>' +
      '<p class="free-note">1·2행까지 무료 · 3·4행과 쉬운 풀이는 유료</p>';

    main.innerHTML = '<div class="st-scr"><div class="op-page vs">' +
      '<p class="vs-k">TAROT · 타로의 방</p>' +
      '<h1 class="vs-t">' + esc(v.ko) + ', <em>' + esc(v.sub) + '</em></h1>' +
      '<p class="vs-lead">미라가 이 카드에 붙여 둔 신탁시입니다. 네 줄이 끊기지 않고 한 덩어리로 이어집니다.</p>' +
      '<div class="vs-card"><img src="' + CARD.art + '" alt="탑 카드"></div>' +
      '<div class="vs-head"><p class="vs-name">' + esc(v.ko) + '<small>' + esc(v.sub) + '</small></p>' +
        '<span class="vs-free">정방향 · 1·2행 무료</span></div>' +
      '<div class="vs-verse"><p class="o3-poem-k" style="margin-bottom:9px">신탁시 · 미라가 전하는 시</p>' + verse + '</div>' +
      '<button class="o3-btn sub" type="button" data-vs-back>서재로 돌아가기</button>' +
      '</div></div>';

    main.addEventListener('click', function (e) {
      if (e.target.closest('[data-vs-back]')) location.hash = '#/village';
    });
    document.title = '별빛 서재 · 탑의 신탁시';
    window.scrollTo(0, 0);
    if (window.SHELL) window.SHELL.sync();
  }

  window.STARLIT_VERSE = { mount: mount };
}());
