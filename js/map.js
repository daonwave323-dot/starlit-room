/* =========================================================
   별빛 서재 · 지도 — D2안 (가운데 서재 + 넓어진 둘레의 방)
   2026-12-06 · 라이브 반영 (홈 화면)

   D안(12-05)에서 원강 님이 지시한 두 가지를 반영했습니다.
     1) 서재 입구 단추에서 '루나의 수정구'를 뺐습니다 — 서재는 방 이름과
        '네 방의 현관' 한 줄, 그리고 '오늘의 운세'로만 들어갑니다.
        (수정구는 루나가 있는 점성술의 방 쪽입니다.)
     2) 판을 640×840 으로 넓히고 방 원을 지름 58 → 180 으로 키웠습니다.
        방 원 안에는 그 방의 그림(문지기 그림이 아니라 방 안 시점)을 넣고,
        이름은 그림 위 이름패에 얹었습니다. 방을 누르면 그 방 그림이 크게
        뜨는 미리보기 패널이 열리고, '들어가기'로 라이브 방에 갑니다.

   js/flow.js 의 home() 이 STARLIT_MAP.mount(main, { base: location.pathname + location.search }) 를 부릅니다 — 지도가 곧 홈입니다.

   방을 누르면 방 입장 화면(#/room/{id})으로 갑니다. 입장 화면에서 '시작하기'로
   입력한 값이 그 방의 실제 풀이(chart/tarot/dream/elements)로 이어집니다(js/enter.js).
   가운데 서재는 서재 문 패널을 열어 통합 뽑기·보관함·오늘의 문으로 보냅니다.
     #/unified → 통합 뽑기 (js/unified.js)
     #/library → 보관함
     #/today   → 오늘의 운세 (루나의 수정구)
   ========================================================= */
(function () {
  'use strict';

  /* ── 그림 크기 ─────────────────────────────────────────── */
  var VW = 640, VH = 860;
  var CX = 320, CY = 396;      /* 가운데 서재 */
  var CR = 100;                /* 서재 원 반지름 */
  var DX = 204, DY = 262;      /* 서재에서 방까지 (가로 · 세로) */
  var NODE = 90;               /* 방 원 반지름 (지름 180) */
  var RING = Math.round(Math.sqrt(DX * DX + DY * DY) * 10) / 10;

  var ENTRY = { ko: '서재', sub: '네 방의 현관', cta: '서재 문 열기' };

  /* 방 이름 표기는 '시인의 방'으로 통일합니다(2026-12-07 — 해몽의 방에서 이름을 바꿨습니다). */
  var ROOMS = [
    { id: 'astro',   ko: '점성술의 방', sub: '내 차트 · 별자리',  href: '#/room/astro',
      keeper: '루나', who: '마녀 누나',      dx: -1, dy: -1, pos: '50% 45%' },
    { id: 'tarot',   ko: '타로의 방',   sub: '한 장 · 세 장',     href: '#/room/tarot',
      keeper: '미라', who: '할머니',         dx: 1,  dy: -1, pos: '50% 35%' },
    { id: 'dream',   ko: '시인의 방',   sub: '꿈과 마음의 시', href: '#/room/dream',
      keeper: '바드', who: '음유시인',       dx: -1, dy: 1,  pos: '50% 45%' },
    { id: 'alchemy', ko: '연금술의 방', sub: '네 원소의 균형',    href: '#/room/alchemy',
      keeper: '솔',   who: '노인 연금술사',  dx: 1,  dy: 1,  pos: '50% 40%' }
  ];

  /* 서재 문 — 가운데 노드를 누르면 열리는 세 길 (2026-12-06) */
  var SHELF = [
    { ko: '통합 뽑기', sub: '네 방의 답을 한 장에', href: '#/unified' },
    { ko: '보관함',   sub: '지난 풀이 다시 보기',   href: '#/library' },
    { ko: '오늘의 문', sub: '루나의 수정구 · 오늘의 운세', href: '#/today' },
    { ko: '종합 리포트', sub: '오늘 · 별자리 · 차트를 한 권으로', href: '#/full' }
  ];

  /* 방 그림 — static/rooms/ 안의 웹용 사본(입장 화면과 같은 그림). */
  var ASSET = 'static/rooms/room-';

  var LIB = { note: '보관함 · 지난 풀이', href: '#/library' };
  var SOON = ['주사위', '카드 뽑기'];
  var SOON_MSG = '아직 짓지 않은 방입니다.';

  var ICON = {
    library: '<path d="M4.4 4.6h5.2a2.2 2.2 0 0 1 2.2 2.2V20a1.8 1.8 0 0 0-1.8-1.8H4.4z"/>' +
             '<path d="M19.6 4.6h-5.2A2.2 2.2 0 0 0 12.2 6.8V20a1.8 1.8 0 0 1 1.8-1.8h5.6z"/>',
    /* 서재 문 — 24 상자 안의 상대 좌표 그림 */
    door: '<path d="M-9 8V-2l9-6 9 6v10"/><path d="M-3 8V2h6v6"/>'
  };
  var SOON_TT = ' title="아직 짓지 않은 방입니다"';

  /* 이름패 — 방 이름이 그림 위에 얹히도록 폭을 넉넉히 고정합니다 */
  var PLATE_W = 186, PLATE_H = 38;

  /* ── 그림 ─────────────────────────────────────────────── */
  function svgHTML(base) {
    var o = [];
    o.push('<svg class="mp-svg" viewBox="0 0 ' + VW + ' ' + VH + '" role="group" aria-labelledby="mpCap">');
    o.push('<title id="mpCap">서재와 네 방의 지도 — 방을 누르면 방 그림과 문지기가 보입니다</title>');

    /* 방 그림을 원으로 자르는 틀 */
    o.push('<defs>');
    ROOMS.forEach(function (r) {
      var x = CX + r.dx * DX, y = CY + r.dy * DY;
      o.push('<clipPath id="mpc-' + r.id + '"><circle cx="' + x + '" cy="' + y + '" r="' + NODE + '"/></clipPath>');
    });
    o.push('</defs>');

    /* 종이 */
    o.push('<rect class="mp-paper" x=".5" y=".5" width="' + (VW - 1) + '" height="' + (VH - 1) + '" rx="2"/>');
    o.push('<rect class="mp-edge" x="14" y="14" width="' + (VW - 28) + '" height="' + (VH - 28) + '" rx="2"/>');

    /* 둘레 선 · 방사선 */
    o.push('<circle class="mp-ring" cx="' + CX + '" cy="' + CY + '" r="' + RING + '"/>');
    ROOMS.forEach(function (r) {
      o.push('<path class="mp-spoke" d="M' + CX + ' ' + CY + ' L' + (CX + r.dx * DX) + ' ' + (CY + r.dy * DY) + '"/>');
    });

    /* 가운데 — 서재 (지금 머문 방) · 오늘의 운세 입구 */
    o.push('<g class="mp-hit mp-entry" role="button" tabindex="0" data-shelf aria-label="서재 — 통합 뽑기·보관함·오늘의 문 열기">');
    o.push('<circle class="mp-cnd" cx="' + CX + '" cy="' + CY + '" r="' + CR + '"/>');
    o.push('<circle class="mp-cring" cx="' + CX + '" cy="' + CY + '" r="' + (CR + 8) + '"/>');
    o.push('<g class="mp-ic mp-ci" transform="translate(' + CX + ' ' + (CY - 74) + ') scale(1.8)">' + ICON.door + '</g>');
    o.push('<text class="mp-ct" x="' + CX + '" y="' + (CY - 16) + '">' + ENTRY.ko + '</text>');
    o.push('<text class="mp-cs" x="' + CX + '" y="' + (CY + 12) + '">' + ENTRY.sub + '</text>');
    o.push('<text class="mp-cbt" x="' + CX + '" y="' + (CY + 52) + '">' + ENTRY.cta + ' ›</text>');
    o.push('<line class="mp-cbl" x1="' + (CX - 52) + '" y1="' + (CY + 62) + '" x2="' + (CX + 52) + '" y2="' + (CY + 62) + '"/>');
    o.push('</g>');

    /* 지금 머문 방 표시 (금색) */
    o.push('<g aria-hidden="true"><rect class="mp-tag" x="' + (CX - 60) + '" y="' + (CY + CR + 14) + '" width="120" height="30" rx="15"/>' +
      '<text class="mp-tagt" x="' + CX + '" y="' + (CY + CR + 35) + '">지금 여기</text></g>');

    /* 둘레의 방 넷 — 그림 + 이름패 */
    ROOMS.forEach(function (r) {
      var x = CX + r.dx * DX, y = CY + r.dy * DY;
      o.push('<a class="mp-hit" href="' + base + r.href + '" data-room="' + r.id + '"' +
        ' aria-label="' + r.ko + ' — 방 그림과 문지기 보기">');
      o.push('<circle class="mp-nodering" cx="' + x + '" cy="' + y + '" r="' + (NODE + 8) + '"/>');
      o.push('<image class="mp-photo" x="' + (x - NODE) + '" y="' + (y - NODE) + '" width="' + (NODE * 2) +
        '" height="' + (NODE * 2) + '" href="' + ASSET + r.id + '-node.webp"' +
        ' preserveAspectRatio="xMidYMid slice" clip-path="url(#mpc-' + r.id + ')"/>');
      o.push('<circle class="mp-nodeedge" cx="' + x + '" cy="' + y + '" r="' + NODE + '"/>');
      o.push('<g class="mp-plate">' +
        '<rect x="' + (x - PLATE_W / 2) + '" y="' + (y + NODE - 14) + '" width="' + PLATE_W +
        '" height="' + PLATE_H + '" rx="' + (PLATE_H / 2) + '"/>' +
        '<text x="' + x + '" y="' + (y + NODE + 15) + '">' + r.ko + '</text></g>');
      o.push('<text class="mp-sb" x="' + x + '" y="' + (y + NODE + 58) + '">' + r.sub + '</text>');
      o.push('</a>');
    });

    o.push('</svg>');
    return o.join('');
  }

  /* ── 보관함 · 준비 중 칸 (지도 아래, 글자가 작아지지 않게 HTML 로) ── */
  function belowHTML(base) {
    var o = [];
    o.push('<div class="mp-below">');
    o.push('<a class="mp-lib" href="' + base + LIB.href + '" aria-label="보관함 — 지난 풀이 보기">' +
      '<svg class="mp-libic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"' +
      ' stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON.library + '</svg>' +
      '<span>' + LIB.note + '</span><span class="mp-libar" aria-hidden="true">›</span></a>');
    o.push('<div class="mp-soons">');
    SOON.forEach(function (ko) {
      o.push('<button class="mp-soon" type="button" data-soon="' + ko + '"' + SOON_TT +
        ' aria-label="' + ko + ' — 아직 짓지 않은 방"><b>' + ko + '</b><i>준비 중</i></button>');
    });
    o.push('</div>');
    o.push('</div>');
    return o.join('');
  }

  /* ── 안내 한 줄 ───────────────────────────────────────── */
  var toastT = null;
  function toast(msg) {
    var el = document.getElementById('mpToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mpToast';
      el.className = 'mp-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove('on'); }, 2400);
  }

  /* ── 방 미리보기 패널 ────────────────────────────────── */
  var BASE = '';
  var sheet = null, sheetParts = null, lastFocus = null;

  function buildSheet() {
    if (sheet) return sheet;
    var d = document.createElement('div');
    d.className = 'mp-sheet';
    d.id = 'mpSheet';
    d.hidden = true;
    d.innerHTML =
      '<div class="mp-sheet-bg" data-mp-close></div>' +
      '<div class="mp-sheet-card" role="dialog" aria-modal="true" aria-labelledby="mpSheetTitle">' +
        '<div class="mp-sheet-photo"><img id="mpSheetImg" alt=""></div>' +
        '<button class="mp-sheet-x" type="button" data-mp-close aria-label="닫기">' +
          '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9"' +
          ' stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
        '<div class="mp-sheet-body">' +
          '<p class="mp-sheet-kick">문지기</p>' +
          '<h2 class="mp-sheet-title" id="mpSheetTitle"></h2>' +
          '<p class="mp-sheet-keeper"><b></b><span></span></p>' +
          '<p class="mp-sheet-sub"></p>' +
          '<a class="mp-sheet-go" href="#"><span>들어가기</span><span aria-hidden="true">›</span></a>' +
        '</div>' +
      '</div>';
    document.body.appendChild(d);
    sheet = d;
    sheetParts = {
      img: d.querySelector('#mpSheetImg'),
      title: d.querySelector('#mpSheetTitle'),
      keeper: d.querySelector('.mp-sheet-keeper b'),
      who: d.querySelector('.mp-sheet-keeper span'),
      sub: d.querySelector('.mp-sheet-sub'),
      go: d.querySelector('.mp-sheet-go'),
      card: d.querySelector('.mp-sheet-card'),
      x: d.querySelector('.mp-sheet-x')
    };

    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-mp-close]')) closeRoom();
    });
    document.addEventListener('keydown', function (e) {
      if (sheet.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeRoom(); return; }
      if (e.key === 'Tab') {
        var f = sheetParts.card.querySelectorAll('button, a[href]');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    return sheet;
  }

  function openRoom(id) {
    var r = null;
    ROOMS.forEach(function (v) { if (v.id === id) r = v; });
    if (!r) return;
    buildSheet();
    lastFocus = document.activeElement;
    sheetParts.img.src = ASSET + r.id + '-full.webp';
    sheetParts.img.alt = r.ko + ' 안의 그림';
    sheetParts.img.style.objectPosition = r.pos;
    sheetParts.title.textContent = r.ko;
    sheetParts.keeper.textContent = r.keeper;
    sheetParts.who.textContent = ' · ' + r.who;
    sheetParts.sub.textContent = r.sub;
    sheetParts.go.href = BASE + r.href;
    sheet.hidden = false;
    document.documentElement.classList.add('mp-lock');
    sheetParts.x.focus();
  }

  function closeRoom() {
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    document.documentElement.classList.remove('mp-lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  }

  /* ── 서재 문 패널 — 통합 뽑기 · 보관함 · 오늘의 문 ────────── */
  var shelfSheet = null;
  function buildShelf() {
    if (shelfSheet) return shelfSheet;
    var d = document.createElement('div');
    d.className = 'mp-sheet';
    d.id = 'mpShelfSheet';
    d.hidden = true;
    d.innerHTML =
      '<div class="mp-sheet-bg" data-mp-close></div>' +
      '<div class="mp-sheet-card mp-shelf" role="dialog" aria-modal="true" aria-labelledby="mpShelfTitle">' +
        '<button class="mp-sheet-x" type="button" data-mp-close aria-label="닫기">' +
          '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9"' +
          ' stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
        '<div class="mp-sheet-body">' +
          '<p class="mp-sheet-kick">서재</p>' +
          '<h2 class="mp-sheet-title" id="mpShelfTitle">네 방의 현관</h2>' +
          '<p class="mp-shelf-lead">서재는 새로 점치지 않습니다. 네 방이 낸 답을 모으고, 묻고, 다시 꺼내는 자리입니다.</p>' +
          '<ul class="mp-shelf-list">' + SHELF.map(function (s) {
            return '<li><a href="' + base0() + s.href + '"><span><b>' + s.ko + '</b><i>' + s.sub + '</i></span>' +
              '<span class="mp-shelf-ar" aria-hidden="true">›</span></a></li>';
          }).join('') + '</ul>' +
          '<p class="mp-shelf-foot">오늘의 운세는 루나의 수정구가 있는 점성술의 방에서도 볼 수 있습니다.</p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(d);
    shelfSheet = d;
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-mp-close]')) closeShelf();
    });
    document.addEventListener('keydown', function (e) {
      if (d.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeShelf(); }
    });
    return d;
  }
  function base0() { return BASE; }
  function openShelf() {
    buildShelf();
    lastFocus = document.activeElement;
    shelfSheet.hidden = false;
    document.documentElement.classList.add('mp-lock');
    var x = shelfSheet.querySelector('.mp-sheet-x');
    if (x) x.focus();
  }
  function closeShelf() {
    if (!shelfSheet || shelfSheet.hidden) return;
    shelfSheet.hidden = true;
    document.documentElement.classList.remove('mp-lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  }

  /* ── 붙이기 ───────────────────────────────────────────── */
  function bind(host) {
    host.addEventListener('click', function (e) {
      var s = e.target.closest ? e.target.closest('.mp-soon') : null;
      if (s) { toast(SOON_MSG); return; }
      var sh = e.target.closest ? e.target.closest('[data-shelf]') : null;
      if (sh) { e.preventDefault(); openShelf(); return; }
      var a = e.target.closest ? e.target.closest('[data-room]') : null;
      if (a) { e.preventDefault(); openRoom(a.getAttribute('data-room')); }
    });
    host.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      var s = e.target.closest ? e.target.closest('.mp-soon') : null;
      if (s) { e.preventDefault(); toast(SOON_MSG); return; }
      var sh = e.target.closest ? e.target.closest('[data-shelf]') : null;
      if (sh) { e.preventDefault(); openShelf(); }
    });
  }

  function headHTML() {
    return '<div class="mp-head"><p class="st-kick">별빛 서재의 지도</p>' +
      '<h1 class="st-title mp-title">어느 <em>방</em>에 계실까요</h1>' +
      '<p class="st-lead">방을 누르면 그 방 그림과 문지기를 먼저 볼 수 있습니다.</p></div>';
  }

  function mount(host, opts) {
    if (!host) return;
    window.__gate = 'map';   /* 지도에서 방에 들어갔는지 기억 — 나가면 지도로 돌아갑니다 */
    opts = opts || {};
    var base = opts.base || '';
    BASE = base;
    host.innerHTML = '<div class="st-scr">' + headHTML() +
      '<div class="mp-frame">' + svgHTML(base) + '</div>' + belowHTML(base) + '</div>';
    bind(host);
  }

  window.STARLIT_MAP = {
    mount: mount, toast: toast,
    openRoom: openRoom, closeRoom: closeRoom,
    openShelf: openShelf, closeShelf: closeShelf,
    rooms: ROOMS, entry: ENTRY,
    soon: SOON.slice(), soonMsg: SOON_MSG
  };
}());
