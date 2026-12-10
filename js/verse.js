/* =========================================================
   별빛 서재 · 신탁시 (라이브, 2026-12-06 / 78장 일반화 2026-12-08)
   타로 한 장에 붙은 신탁시를 한 화면으로 보여 줍니다.
   사용자 지시: 2행과 3행 사이, 풀이 앞의 가로 구분선을 없애고
   네 줄이 한 덩어리로 이어지게. 행간은 넉넉히.
   시는 data/tarot-verse.js — 탑·별·달 세 편은 원강 님 작 그대로이고
   나머지 75장은 같은 어법으로 새로 지었습니다.
   풀이는 78장 전부 미라의 짧은 해라체입니다.
   무료 경계: 시 네 행과 풀이 모두 무료. 유료는 카드별 심화 해설뿐이라
   이 화면에는 잠금도, 결제 전 숨김도 두지 않습니다.
   주소: #/verse?card=major_XVI  (카드 id를 안 주면 탑)
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;
  function esc(s) { return S ? S.esc(String(s == null ? '' : s)) : String(s == null ? '' : s); }

  var FALLBACK = 'major_XVI';

  function cardOf(id) {
    var list = window.TAROT78 || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* 주소에서 카드 id를 읽습니다. 없거나 모르는 id면 탑. */
  function keyFromHash() {
    var m = /[?&]card=([A-Za-z0-9_]+)/.exec(location.hash || '');
    var v = window.TAROT_VERSE || {};
    if (m && v[m[1]]) return m[1];
    return FALLBACK;
  }

  function mount() {
    document.body.classList.remove('st-room');
    if (window.STARLIT_FLOW && window.STARLIT_FLOW.reset) window.STARLIT_FLOW.reset();
    if (window.STARLIT_ENTER) window.STARLIT_ENTER.unmount();
    if (window.STARLIT_VILLAGE) window.STARLIT_VILLAGE.unmount();

    var KEY = keyFromHash();
    var v = (window.TAROT_VERSE || {})[KEY];
    var c = cardOf(KEY) || {};

    var top = document.getElementById('top');
    var main = document.getElementById('main');
    var bar = document.getElementById('bar');
    if (bar) { bar.hidden = true; bar.innerHTML = ''; }
    if (top) {
      top.innerHTML = '<div class="st-top-in">' +
        '<button class="st-back" type="button" data-vs-back aria-label="뒤로">←</button>' +
        '<span class="st-name">신탁시 · ' + esc(v ? v.ko : '') + '</span><span class="st-cnt"></span>' +
        (window.SHELL ? window.SHELL.menuBtn() : '') + '</div>';
    }
    try { history.replaceState(null, '', location.pathname + location.search + '#/verse?card=' + KEY); } catch (e) {}

    if (!v) { main.innerHTML = '<p>시 데이터를 찾지 못했습니다.</p>'; return; }

    /* 2026-12-11 — 결과지 골격을 js/tarot-sheet.js 한 벌로 모았습니다.
       방 이름 → 제목 → 핵심 한 줄 → 본문 한 덩어리 → 오늘 할 한 가지 → 다음에 볼 것
       → 미라와 한마디 → 질문 칸 → 용어. 시와 이름·부제는 이 파일의 값을 그대로 넘깁니다. */
    if (!window.TAROT_SHEET) {
      main.innerHTML = '<p>결과지를 그리지 못했습니다. 잠시 뒤 다시 열어 보세요.</p>';
      return;
    }
    main.innerHTML = '<div class="st-scr"><div class="op-page vs">' +
      window.TAROT_SHEET.one(KEY, { kind: 'one' }) +
      '<button class="o3-btn sub" type="button" data-vs-back>서재로 돌아가기</button>' +
      '</div></div>';

    main.addEventListener('click', function (e) {
      if (e.target.closest('[data-vs-back]')) location.hash = '#/village';
    });
    document.title = '별빛 서재 · ' + v.ko + '의 신탁시';
    window.scrollTo(0, 0);
    if (window.SHELL) window.SHELL.sync();
  }

  window.STARLIT_VERSE = { mount: mount };
}());
