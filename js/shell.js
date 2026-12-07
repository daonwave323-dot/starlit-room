/* 별빛 서재 · 화면 껍데기 — 하단 탭 · 프로필 드로어 · 은화 · 보관함 (2026-12-04)
   ─────────────────────────────────────────────────────────────
   모든 화면이 같은 탭과 같은 드로어를 씁니다. 화면마다 따로 만들지 않습니다.
     ① 하단 고정 탭 4개 : 홈 · 오늘의 운세 · 타로 · 보관함   (기본 A안 '먹띠')
        B안(봉랍알약) · C안(칸구분)은 아래 TAB_VARIANT 한 글자로 바꿉니다.
     ② 상단 오른쪽 세 줄 → 프로필 드로어 : 프로필 카드 · 은화 한 줄 · 접히는 다섯 줄 · 계정 메뉴
     ③ 은화 : 1은화 = 1원. 보이는 곳은 세 곳뿐 — 드로어 카드 · 결제 시트 · 충전 시트.
        충전은 네 단계까지만 보여 주고 버튼은 '결제 준비 중'입니다. PG·OAuth는 만들지 않았습니다.
     ④ 보관함 : 산 것마다 표지로 쌓기 · 다시 보기 · PDF(A4)
   값은 이 파일 한 곳에서만 바꿉니다(은화 시작 잔액·탭 모양·보관함 빈 자리).
*/
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  /* ── 한 곳에서 바꾸는 값 ─────────────────────────────────── */
  var TAB_VARIANT = window.SHELL_TAB_VARIANT || 'A';   /* 'A' 먹띠(기본) · 'B' 봉랍알약 · 'C' 칸구분 */
  var SHELF_B = window.SHELL_SHELF_B === true;         /* false = A안(산 것만) · true = B안(서가 빈 책등) */
  var COIN_KEY = 'starlit.coins';
  var COIN_START = 5000;      /* 처음 보이는 잔액 — 결제 연결 전 시험값 */
  var COIN_LOG = 'starlit.coinLog';

  /* ── 은화 ────────────────────────────────────────────────── */
  function coinBalance() {
    var v = NaN;
    try { v = parseInt(localStorage.getItem(COIN_KEY), 10); } catch (e) { v = NaN; }
    return isNaN(v) ? COIN_START : v;
  }
  function coinText(n) { return S.won(n == null ? coinBalance() : n) + ' 은화'; }
  function coinLog() {
    try { var a = JSON.parse(localStorage.getItem(COIN_LOG) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function coinImg(size) {
    var px = size || 24;
    return '<img class="sh-coin" src="assets/img/ui/coin-' + px + '.png" ' +
      'srcset="assets/img/ui/coin-' + px + '@2x.png 2x" width="' + px + '" height="' + px + '" alt="" decoding="async">';
  }

  /* ── 아이콘 (플랫 단색 · currentColor) ──────────────────── */
  function ic(name) {
    var P = {
      home: '<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
      today: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/>',
      tarot: '<rect x="5.2" y="3.4" width="10" height="15.2" rx="1.6" transform="rotate(-9 10.2 11)"/><rect x="9.4" y="5.4" width="9.6" height="14.2" rx="1.6"/>',
      library: '<path d="M4.4 4.6h5.2a2.2 2.2 0 0 1 2.2 2.2V20a1.8 1.8 0 0 0-1.8-1.8H4.4z"/><path d="M19.6 4.6h-5.2A2.2 2.2 0 0 0 12.2 6.8V20a1.8 1.8 0 0 1 1.8-1.8h5.6z"/>',
      menu3: '<path d="M4 7h16M4 12h16M4 17h16"/>',
      close: '<path d="M6 6l12 12M18 6 6 18"/>',
      plus: '<path d="M12 5.5v13M5.5 12h13"/>',
      chev: '<path d="M8 10l4 4 4-4"/>',
      coin: '<circle cx="12" cy="12" r="8.4"/><path d="M14.4 9.4a3.2 3.2 0 0 0-4.9 1.1c-.6 1.6.4 3.3 2.1 3.6"/>'
    };
    return '<svg class="sh-ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" ' +
      'stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
  }

  /* ── 하단 탭 ────────────────────────────────────────────── */
  var TABS = [
    { id: 'home', ko: '홈', ic: 'home' },
    { id: 'today', ko: '수정구', ic: 'today' },
    { id: 'tarot', ko: '타로', ic: 'tarot' },
    { id: 'library', ko: '보관함', ic: 'library' }
  ];
  function mountTabs() {
    if (document.getElementById('shtabs')) return;
    var nav = document.createElement('nav');
    nav.id = 'shtabs';
    nav.className = 'shtabs v' + TAB_VARIANT;
    nav.setAttribute('aria-label', '주요 화면');
    nav.innerHTML = '<div class="shtabs-in">' + TABS.map(function (t) {
      return '<button class="shtab" type="button" data-tab="' + t.id + '">' +
        ic(t.ic) + '<span>' + t.ko + '</span></button>';
    }).join('') + '</div>';
    document.body.appendChild(nav);
  }
  function activeTab() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var p = h ? h.split('/')[0] : '';
    if (!p) return 'home';
    if (p === 'today') return 'today';
    if (p === 'tarot') return 'tarot';
    if (p === 'dream') return '';   /* 꿈해몽은 탭 없는 네 번째 갈래 — 타로 탭을 켜 두지 않습니다 */
    if (p === 'library') return 'library';
    if (p === 'unified') return 'library';   /* 서재 방 — 보관함 자리가 서재로 이어집니다 */
    return '';
  }
  function paintTabs() {
    var nav = document.getElementById('shtabs');
    if (!nav) return;
    var a = activeTab();
    [].forEach.call(nav.querySelectorAll('[data-tab]'), function (b) {
      var on = b.getAttribute('data-tab') === a;
      b.classList.toggle('on', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
  }
  function goTab(id) {
    closeDrawer();
    var f = window.STARLIT_FLOW;
    if (id === 'home') { f ? f.home() : (location.hash = ''); return; }
    if (id === 'library') {
      /* 보관함 자리는 서재 방으로 — 그 안에 '내 책장'이 있습니다 (2026-12-07) */
      if (window.STARLIT_UNIFIED) { window.STARLIT_UNIFIED.mount(); return; }
      f ? f.library() : (location.hash = '#/library');
      return;
    }
    if (id === 'today') { f ? f.openAxis('today') : (location.hash = '#/today'); return; }
    if (id === 'tarot') { f ? f.openAxis('tarot') : (location.hash = '#/tarot'); return; }
  }

  /* ── 드로어 ─────────────────────────────────────────────── */
  var drawer = null;

  var GROUPS = [
    { id: 'sign', ko: '별자리', open: true, items: [
      { ko: '오늘의 하늘', axis: 'sky', val: '무료' },
      { ko: '내 차트', axis: 'chart', val: '2,900' },
      { ko: '열두 별자리', axis: 'sign', val: '무료' },
      { ko: '궁합', axis: 'love', val: '2,900' },
      { ko: '유명인 120명', axis: 'celebs', val: '2,900' }
    ] },
    { id: 'tarot', ko: '타로', items: [
      { ko: '한 장 타로', axis: 'tarot', val: '2,900' },
      { ko: '세 장 타로', axis: 'tarot', val: '2,900' }
    ] },
    { id: 'alchemy', ko: '연금술', items: [
      { ko: '원소와 단계', axis: 'elements', val: '무료' },
      { ko: '인장', axis: 'full', val: '애드온' }
    ] },
    { id: 'dream', ko: '시인의 방', items: [
      { ko: '꿈으로 시 짓기', axis: 'dream', sub: 'dream', val: '2,900' },
      { ko: '마음으로 시 짓기', axis: 'dream', sub: 'heart', val: '2,900' },
      { ko: '꿈 소재 148가지', axis: 'dream', sub: 'dict', val: '무료' }
    ] },
    { id: 'shop', ko: '상품·가격', items: [
      { ko: '가격 안내', act: 'price', val: '' },
      { ko: '종합 리포트', axis: 'full', val: '29,900' }
    ] },
    { id: 'etc', ko: '기타', items: [
      { ko: '이용 안내', href: 'terms.html', val: '' },
      { ko: '약관', href: 'terms.html', val: '' },
      { ko: '홈 화면에 추가', act: 'install', val: '' }
    ] }
  ];

  function libCount() {
    var o = 0, r = 0;
    try { o = (window.PAYWALL && window.PAYWALL.orders ? window.PAYWALL.orders() : []).filter(function (x) { return x && x.status === 'paid'; }).length; } catch (e) { o = 0; }
    try { r = (JSON.parse(localStorage.getItem('starlit.readings') || '[]') || []).length; } catch (e2) { r = 0; }
    return o + r;
  }

  function profileHTML() {
    var b = S.birth();
    var ch = null;
    try { ch = b ? S.chartOf(b) : null; } catch (e) { ch = null; }
    var name = (b && b.name) ? b.name + ' 님' : '손님';
    var tag = '# 생일을 넣으면 태양·달 자리가 채워집니다';
    if (ch && ch.planets && ch.planets[0]) {
      tag = '# 태양 ' + ch.planets[0].signKo + (ch.planets[1] ? ' · 달 ' + ch.planets[1].signKo : '');
    }
    var bd = '생년월일 넣기';
    if (b) {
      bd = b.y + '. ' + S.pad(b.m) + '. ' + S.pad(b.d) + '.';
      bd += (b.unknown || b.h == null) ? ' · 시각 모름' : ' · ' + S.pad(b.h) + ':' + S.pad(b.mi || 0);
      if (b.city) bd += ' · ' + b.city;
    }
    return '<div class="shd-card">' +
      '<button class="shd-pf" type="button" data-act="birth" aria-label="생년월일 고치기">' +
        '<img class="shd-av" src="static/luna/avatar-256.png" alt="" width="52" height="52">' +
        '<span class="shd-pf-tx"><b>' + S.esc(name) + '</b>' +
          '<em>' + S.esc(tag) + '</em><u>' + S.esc(bd) + '</u></span>' +
      '</button>' +
      '<div class="shd-coinrow">' + coinImg(24) +
        '<b>' + coinText() + '</b><span class="shd-rate">1은화 = 1원</span>' +
        '<button class="shd-charge" type="button" data-act="recharge">은화 충전</button>' +
      '</div></div>';
  }

  function groupsHTML() {
    return GROUPS.map(function (g) {
      var sub = g.items.map(function (it) {
        var attrs = '';
        if (it.axis) attrs += ' data-axis="' + it.axis + '"';
        if (it.sub) attrs += ' data-sub="' + it.sub + '"';
        if (it.act) attrs += ' data-act="' + it.act + '"';
        if (it.href) attrs += ' data-href="' + it.href + '"';
        return '<button class="shd-it" type="button"' + attrs + '>' +
          '<span>' + S.esc(it.ko) + '</span>' +
          (it.val ? '<em>' + S.esc(it.val) + '</em>' : '') + '</button>';
      }).join('');
      return '<div class="shd-grp" data-grp="' + g.id + '">' +
        '<button class="shd-grp-h" type="button" data-grp-h="' + g.id + '" aria-expanded="' + (g.open ? 'true' : 'false') + '">' +
          '<span>' + S.esc(g.ko) + '</span><i class="shd-chev">' + ic('chev') + '</i></button>' +
        '<div class="shd-sub"' + (g.open ? '' : ' hidden') + '>' + sub + '</div></div>';
    }).join('');
  }

  function drawerHTML() {
    return '<div class="shd-bg" data-shd-close></div>' +
      '<aside class="shd-panel" role="dialog" aria-modal="true" aria-label="프로필과 전체 메뉴">' +
        '<header class="shd-hd">' +
          '<span class="shd-brand"><b>별빛 서재</b><i>STARLIT ROOM</i></span>' +
          '<button class="shd-x" type="button" data-shd-close aria-label="닫기">' + ic('close') + '</button>' +
        '</header>' +
        '<div class="shd-body">' +
          profileHTML() +
          '<button class="shd-librow" type="button" data-lib>' +
            '<span class="shd-librow-k">' + ic('library') + '운세 보관함</span>' +
            '<em>' + libCount() + '</em><i>›</i></button>' +
          '<nav class="shd-menu" aria-label="전체 메뉴">' + groupsHTML() + '</nav>' +
          '<section class="shd-friends">' +
            '<div class="shd-fh"><span>나의 친구</span><b>0 / 10</b>' +
              '<button class="shd-plus" type="button" data-act="invite" aria-label="친구 초대">' + ic('plus') + '</button></div>' +
            '<p>초대한 친구가 들어오면 이 자리에 함께 남습니다.</p>' +
          '</section>' +
          '<section class="shd-list">' +
            '<button class="shd-row" type="button" data-lib><span>운세 보관함</span><em>' + libCount() + '</em><i>›</i></button>' +
            '<button class="shd-row" type="button" data-act="coupons"><span>쿠폰함</span><em>0</em><i>›</i></button>' +
          '</section>' +
          '<section class="shd-list">' +
            '<p class="shd-cap">은화</p>' +
            '<button class="shd-row" type="button" data-act="recharge"><span>충전</span><em>' + coinText() + '부터</em><i>›</i></button>' +
            '<button class="shd-row" type="button" data-act="coinlog"><span>내역</span><em>' + (coinLog().length ? coinLog().length + '건' : '아직 없음') + '</em><i>›</i></button>' +
            '<button class="shd-row" type="button" data-act="invite"><span>친구 초대<i class="shd-badge">친구마다 1,000 은화</i></span><em></em><i>›</i></button>' +
          '</section>' +
          '<section class="shd-list">' +
            '<p class="shd-cap">계정 설정</p>' +
            '<button class="shd-row" type="button" data-act="birth"><span>생년월일</span><em>' + (S.birth() ? S.birth().y + '. ' + S.pad(S.birth().m) + '. ' + S.pad(S.birth().d) + '.' : '넣기') + '</em><i>›</i></button>' +
            '<button class="shd-row" type="button" data-act="install"><span>홈 화면에 추가</span><em></em><i>›</i></button>' +
          '</section>' +
          '<p class="shd-note">생년월일과 결제 기록은 이 브라우저에만 저장됩니다. 서버로 보내지 않습니다.</p>' +
        '</div>' +
      '</aside>';
  }

  function openDrawer() {
    if (!drawer) {
      drawer = document.createElement('div');
      drawer.id = 'shd';
      drawer.className = 'shd';
      document.body.appendChild(drawer);
      drawer.addEventListener('click', onDrawerClick);
    }
    drawer.innerHTML = drawerHTML();
    drawer.classList.add('on');
    document.body.classList.add('shd-open');
    var x = drawer.querySelector('.shd-x');
    if (x) setTimeout(function () { try { x.focus(); } catch (e) {} }, 40);
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('on');
    document.body.classList.remove('shd-open');
  }
  function toggleGroup(id, btn) {
    var grp = drawer.querySelector('[data-grp="' + id + '"]');
    if (!grp) return;
    var sub = grp.querySelector('.shd-sub');
    var on = sub.hasAttribute('hidden');
    if (on) sub.removeAttribute('hidden'); else sub.setAttribute('hidden', '');
    btn.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function onDrawerClick(e) {
    if (e.target.closest('[data-shd-close]')) { closeDrawer(); return; }
    var gh = e.target.closest('[data-grp-h]');
    if (gh) { toggleGroup(gh.getAttribute('data-grp-h'), gh); return; }
    var hf = e.target.closest('[data-href]');
    if (hf) { location.href = hf.getAttribute('data-href'); return; }
    var ac = e.target.closest('[data-act]');
    if (ac) {
      var a = ac.getAttribute('data-act');
      setTimeout(function () { act(a); }, 0);
      return;
    }
    /* 화면 이동(data-axis · data-lib)은 flow 의 공통 손잡이가 맡습니다 */
    if (e.target.closest('[data-axis]') || e.target.closest('[data-lib]')) {
      setTimeout(closeDrawer, 0);
    }
  }
  function act(a) {
    if (a === 'recharge') { closeDrawer(); openRecharge(); return; }
    if (a === 'price') { closeDrawer(); openPrice(); return; }
    if (a === 'coinlog') { closeDrawer(); openCoinLog(); return; }
    if (a === 'invite') { closeDrawer(); openInvite(); return; }
    if (a === 'coupons') { closeDrawer(); openCoupons(); return; }
    if (a === 'birth') { closeDrawer(); if (window.STARLIT_FLOW) window.STARLIT_FLOW.openBirth(); return; }
    if (a === 'install') {
      closeDrawer();
      /* js/install.js 가 [data-install] 클릭을 받습니다 — 어느 화면에서든 같은 안내가 뜨게 임시 단추로 넘깁니다 */
      var t = document.createElement('button');
      t.setAttribute('data-install', '');
      t.style.display = 'none';
      document.body.appendChild(t);
      t.click();
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 20);
      return;
    }
  }

  /* ── 시트 (한 장) ──────────────────────────────────────── */
  var sheetEl = null;
  function ensureSheet() {
    if (sheetEl) return sheetEl;
    sheetEl = document.createElement('div');
    sheetEl.className = 'shs';
    sheetEl.id = 'shs';
    sheetEl.innerHTML = '<div class="shs-bg" data-shs-close></div>' +
      '<div class="shs-panel" role="dialog" aria-modal="true" aria-labelledby="shsTitle">' +
        '<header class="shs-hd"><h2 id="shsTitle"></h2>' +
          '<button class="shs-x" type="button" data-shs-close aria-label="닫기">' + ic('close') + '</button></header>' +
        '<div class="shs-body"></div></div>';
    document.body.appendChild(sheetEl);
    sheetEl.addEventListener('click', function (e) {
      if (e.target.closest('[data-shs-close]')) closeSheet();
      var cp = e.target.closest('[data-copy]');
      if (cp) copyText(cp.getAttribute('data-copy'), cp);
    });
    return sheetEl;
  }
  function openSheet(title, body) {
    var el = ensureSheet();
    el.querySelector('#shsTitle').textContent = title;
    el.querySelector('.shs-body').innerHTML = body;
    el.classList.add('on');
    document.body.classList.add('shs-open');
  }
  function closeSheet() {
    if (!sheetEl) return;
    sheetEl.classList.remove('on');
    document.body.classList.remove('shs-open');
  }
  function copyText(txt, btn) {
    function done() {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = '복사했어요';
      setTimeout(function () { btn.textContent = old; }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { done(); });
    } else { done(); }
  }

  /* 충전 — 네 단계, 결제는 열지 않습니다 */
  function openRecharge() {
    var tiers = [3000, 5000, 10000, 30000];
    openSheet('은화 충전',
      '<div class="shs-balance">' + coinImg(32) +
        '<span><b>' + coinText() + '</b><i>지금 잔액</i></span></div>' +
      '<p class="shs-lead">1은화 = 1원입니다. 충전한 은화는 만료 없이 남습니다.</p>' +
      '<ul class="shs-tiers">' + tiers.map(function (n) {
        return '<li><b>' + S.won(n) + ' 은화</b><span>' + S.won(n) + '원</span></li>';
      }).join('') + '</ul>' +
      '<button class="shs-pay" type="button" disabled>결제 준비 중</button>' +
      '<p class="shs-fine">결제 연결 전이라 지금은 충전이 열리지 않습니다. 충전하면 잔액이 이 자리에 쌓입니다.</p>');
  }
  function openCoinLog() {
    var log = coinLog();
    openSheet('은화 내역', log.length
      ? '<ul class="shs-log">' + log.map(function (x) {
        return '<li><span>' + S.esc(x.ko || '기록') + '</span><b>' + S.won(x.n) + ' 은화</b></li>';
      }).join('') + '</ul>'
      : '<p class="shs-empty">아직 내역이 없어요.<br>충전이 열리면 이 자리에 쌓입니다.</p>');
  }
  function openInvite() {
    var url = (window.SITE && window.SITE.url) || location.origin + location.pathname;
    openSheet('친구 초대',
      '<p class="shs-lead">친구가 이 링크로 처음 들어오면 <b>1,000 은화</b>를 드립니다. 초대는 무제한이 아니라 한 명씩 쌓입니다.</p>' +
      '<p class="shs-link"><span>' + S.esc(url) + '</span>' +
        '<button class="shs-copy" type="button" data-copy="' + S.esc(url) + '">링크 복사</button></p>' +
      '<p class="shs-fine">지금은 링크만 보낼 수 있습니다. 1,000 은화 지급은 계정과 결제가 연결된 뒤에 열립니다.</p>');
  }
  function openCoupons() {
    openSheet('쿠폰함',
      '<p class="shs-empty">아직 쿠폰이 없어요.<br>이벤트 쿠폰을 열면 이 자리에 담깁니다.</p>');
  }
  function openPrice() {
    var rows = [
      ['2,900', '단독 풀이 전부 — 오늘의 운세 · 내 별자리 · 내 차트 · 궁합 · 타로 한 장·세 장 · 연금술 · 오라클 · 날짜별 상세'],
      ['9,900', '타고난 성향 심화'],
      ['29,900', '종합 리포트 + PDF 소장본']
    ];
    openSheet('상품·가격',
      '<ul class="shs-price">' + rows.map(function (r) {
        return '<li><b>' + r[0] + '원</b><span>' + S.esc(r[1]) + '</span></li>';
      }).join('') + '</ul>' +
      '<p class="shs-fine">가격은 항목 안에서만 보여 줍니다. 지금은 결제 없이 모든 풀이가 열려 있어요.</p>' +
      '<button class="shs-more" type="button" data-axis="full">종합 리포트 열기</button>');
  }

  /* ── 보관함 : PDF (A4) ─────────────────────────────────── */
  function pad2(n) { return S.pad(n); }
  function ymd(d) { return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function ymdDot(d) { return d.getFullYear() + '. ' + pad2(d.getMonth() + 1) + '. ' + pad2(d.getDate()) + '.'; }
  function slug(t) { return String(t || '').replace(/\s+/g, '').replace(/[\\/:*?"<>|]/g, ''); }
  function myName() { var b = S.birth(); return (b && b.name) ? b.name : '손님'; }
  function productArt(id) {
    var list = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function cardById(id) {
    var list = window.TAROT78 || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function printHTML(it) {
    return '<div class="shp">' +
      '<section class="shp-cover">' +
        (it.art ? '<img src="' + S.esc(it.art) + '" alt="">' : '') +
        '<p class="shp-brand">별빛 서재 · STARLIT ROOM</p>' +
        '<h1>' + S.esc(it.title) + '</h1>' +
        (it.sub ? '<p class="shp-sub">' + S.esc(it.sub) + '</p>' : '') +
        '<p class="shp-name">' + S.esc(myName()) + '</p>' +
        '<p class="shp-date">' + S.esc(it.dateDot) + '</p>' +
      '</section>' +
      '<section class="shp-body">' +
        '<h2>' + S.esc(it.title) + '</h2>' +
        '<table class="shp-tbl"><tbody>' + it.rows.map(function (r) {
          return '<tr><th>' + S.esc(r[0]) + '</th><td>' + S.esc(r[1]) + '</td></tr>';
        }).join('') + '</tbody></table>' +
        (it.paras && it.paras.length ? it.paras.map(function (p) {
          return '<p class="shp-p">' + S.esc(p) + '</p>';
        }).join('') : '') +
        (it.cards && it.cards.length ? '<h2>뽑은 카드</h2><div class="shp-cards">' + it.cards.map(function (c) {
          return '<figure><img src="' + S.esc(c.art) + '" alt="">' +
            '<figcaption><b>' + S.esc(c.ko) + (c.rev ? ' (역방향)' : '') + '</b>' +
            (c.note ? '<span>' + S.esc(c.note) + '</span>' : '') + '</figcaption></figure>';
        }).join('') + '</div>' : '') +
        '<p class="shp-fine">이 PDF는 보관함의 풀이를 그대로 옮긴 사본입니다. 풀이는 한 벌이고, 보는 방법만 둘입니다.</p>' +
      '</section>' +
      '<footer class="shp-foot">별빛 서재 · ' +
        S.esc((window.SITE && window.SITE.host) || 'daonwave323-dot.github.io/starlit-room') +
        ' · ' + S.esc(it.dateDot) + '</footer>' +
      '</div>';
  }

  function printDoc(it) {
    var host = document.getElementById('sh-print');
    if (!host) { host = document.createElement('div'); host.id = 'sh-print'; document.body.appendChild(host); }
    host.innerHTML = printHTML(it);
    var name = myName();
    var prev = document.title;
    document.title = it.file;
    document.body.classList.add('sh-printing');
    var done = function () {
      document.body.classList.remove('sh-printing');
      document.title = prev;
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () { try { window.print(); } catch (e) {} setTimeout(done, 2000); }, 120);
  }

  function pdfOrder(id) {
    var orders = [];
    try { orders = JSON.parse(localStorage.getItem('starlit.orders') || '[]'); } catch (e) { orders = []; }
    var o = null;
    for (var i = 0; i < orders.length; i++) if (orders[i] && orders[i].id === id) o = orders[i];
    if (!o) return;
    var p = productArt(o.product);
    var d = new Date(o.at);
    var title = o.name || (p && p.ko) || '별빛 서재 풀이';
    var rows = [
      ['산 날', ymdDot(d)],
      ['값', S.won(o.price) + '원'],
      ['결제수단', o.methodName || '카드'],
      ['주문번호', o.id]
    ];
    if (o.addons && o.addons.seal) rows.push(['인장', (o.addons.seal.set ? '3종 세트' : '1장') + ' · ' + (o.addons.seal.name || '')]);
    /* 이 사람의 계산값 — 생일이 있으면 PDF에도 함께 남깁니다(화면과 같은 엔진). */
    var paras = [];
    var b = S.birth();
    if (b) {
      try {
        var ch = S.chartOf(b);
        if (ch && ch.planets) {
          rows.push(['태양', ch.planets[0].signKo + ' ' + ch.planets[0].deg + '°']);
          rows.push(['달', ch.planets[1].signKo + ' ' + ch.planets[1].deg + '°']);
          if (ch.angles && ch.timeKnown && ch.angles.asc) rows.push(['상승', ch.angles.asc.signKo + ' ' + ch.angles.asc.deg + '°']);
          paras.push('이 풀이는 ' + b.y + '. ' + pad2(b.m) + '. ' + pad2(b.d) + '. ' +
            (b.unknown || b.h == null ? '시각 모름(정오 기준)' : pad2(b.h) + ':' + pad2(b.mi || 0)) +
            (b.city ? ' · ' + b.city : '') + ' 출생 정보로 계산한 값 위에 쓰였습니다.');
        }
      } catch (e) {}
    }
    paras.push('같은 풀이의 본문은 사이트의 같은 화면에서 다시 열 수 있습니다. 보관함 › 다시 보기.');
    printDoc({
      title: title, sub: (p && p.sub) || '', art: (p && p.art) || '',
      dateDot: ymdDot(d), rows: rows,
      paras: paras,
      file: '별빛 서재_' + slug(title) + '_' + slug(myName()) + '_' + ymd(d)
    });
  }
  function pdfReading(id) {
    var recs = [];
    try { recs = JSON.parse(localStorage.getItem('starlit.readings') || '[]'); } catch (e) { recs = []; }
    var r = null;
    for (var i = 0; i < recs.length; i++) if (recs[i] && recs[i].id === id) r = recs[i];
    if (!r) return;
    var d = new Date(r.at);
    var topic = '오늘';
    if (window.PLUS && window.PLUS.TOPICS) {
      window.PLUS.TOPICS.forEach(function (t) { if (t.id === r.topic) topic = t.ko; });
    }
    var cards = (r.cards || []).map(function (c) {
      var card = cardById(c.id);
      if (!card) return null;
      var concl = c.rev ? (card.concl_rev || card.concl) : card.concl;
      if (Array.isArray(concl)) concl = concl.join(' ');
      var note = (card.kw ? card.kw + '. ' : '') + (concl || card.line || '');
      return { art: card.art || 'assets/img/tarot-cards/back.jpg', ko: card.ko, rev: !!c.rev, note: note };
    }).filter(Boolean);
    printDoc({
      title: topic + ' · ' + (r.mode === 'three' ? '세 장 타로' : '한 장 타로'),
      sub: r.line || '', art: (cards[0] && cards[0].art) || 'assets/img/poses/mira-cards.jpg',
      dateDot: ymdDot(d),
      rows: [['본 날', ymdDot(d)], ['주제', topic], ['카드', cards.length + '장']],
      paras: r.line ? [r.line] : [],
      cards: cards,
      file: '별빛 서재_타로' + (r.mode === 'three' ? '세장' : '한장') + '_' + slug(topic) + '_' + ymd(d)
    });
  }

  /* ── 보관함 빈 자리 B안 (스위치) ───────────────────────── */
  function shelfHTML(n) {
    if (!SHELF_B) return '';
    var slots = [];
    for (var i = 0; i < 10; i++) slots.push('<li class="shshelf-b' + (i < (n || 0) ? ' filled' : '') + '"></li>');
    return '<div class="shshelf"><p class="shshelf-k">서가</p><ul>' + slots.join('') + '</ul></div>';
  }

  /* ── 흐름 쪽에서 부르는 손잡이 ─────────────────────────── */
  function menuBtn() {
    return '<button class="sh-menu" type="button" data-shd-open aria-label="프로필과 전체 메뉴">' + ic('menu3') + '</button>';
  }
  function sync() {
    var top = document.querySelector('#top .st-top-in');
    if (top) {
      top.classList.add('sh-hasmenu');
      if (!top.querySelector('.sh-menu')) top.insertAdjacentHTML('beforeend', menuBtn());
    }
    paintTabs();
  }

  /* ── 시작 ──────────────────────────────────────────────── */
  function init() {
    mountTabs();
    sync();
    /* 처음부터 #/library 로 들어온 경우 flow 가 먼저 그렸습니다 — 서가(B안)만 늦게 붙으므로 한 번 다시 그립니다. */
    if (SHELF_B && window.STARLIT_FLOW && activeTab() === 'library' && !document.querySelector('.shshelf')) {
      try { window.STARLIT_FLOW.library(); } catch (e) {}
    }

    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-shd-open]')) { openDrawer(); return; }
      var tb = e.target.closest('[data-tab]');
      if (tb) { goTab(tb.getAttribute('data-tab')); return; }
      var po = e.target.closest('[data-pdf-order]');
      if (po) { pdfOrder(po.getAttribute('data-pdf-order')); return; }
      var pr = e.target.closest('[data-pdf-reading]');
      if (pr) { pdfReading(pr.getAttribute('data-pdf-reading')); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (sheetEl && sheetEl.classList.contains('on')) { closeSheet(); return; }
      if (drawer && drawer.classList.contains('on')) closeDrawer();
    });

    window.addEventListener('hashchange', function () { setTimeout(sync, 0); });
  }

  window.SHELL = {
    sync: sync, menuBtn: menuBtn, coinBalance: coinBalance, coinText: coinText, coinImg: coinImg,
    openDrawer: openDrawer, closeDrawer: closeDrawer, openRecharge: openRecharge, openPrice: openPrice,
    shelfHTML: shelfHTML, printDoc: printDoc,
    variant: TAB_VARIANT, shelfB: SHELF_B
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
