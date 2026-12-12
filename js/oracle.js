/* =========================================================
   별빛 서재 · 오라클 55장 뽑기 (라이브, 2026-12-08 판)
   · 카드 55장과 뒷면은 static/oracle/ 의 웹용 사본(600×900 webp)
   · 문구는 data/oracle.js — 카드 뜻(text)·오늘 한 가지(one)는 그대로 두고,
     신탁시 4행(verse.lines)과 루나의 풀이(verse.read)를 함께 폅니다.
   · 한 장 2,900원. PAYWALL_ON = false 인 동안에는 결제 없이 뽑힙니다.
   · 오라클 55장 주인은 루나(점성술의 방) — 2026-12-06 무아 님 확정.
     풀이 라벨도 '루나의 풀이'로 답니다.
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;
  var KEY = 'starlit.oracle';

  function deck() { return window.ORACLE_DECK || []; }
  function art(n) { return 'static/oracle/cards/' + (n < 10 ? '0' + n : n) + '.webp'; }
  function back() { return 'static/oracle/back.webp'; }
  function won(n) { return S ? S.won(n) : String(n); }
  function esc(s) { return S ? S.esc(String(s == null ? '' : s)) : String(s == null ? '' : s); }
  function paywallOn() { return !!window.PAYWALL_ON; }

  function read() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function write(a) {
    try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 20))); } catch (e) {}
  }
  function todayKo() {
    var d = new Date();
    return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.';
  }

  function draw() {
    var d = deck();
    if (!d.length) return null;
    return d[Math.floor(Math.random() * d.length)];
  }
  function pick(exclude) {
    var d = deck().filter(function (c) { return !exclude || c.n !== exclude; });
    return d.length ? d[Math.floor(Math.random() * d.length)] : deck()[0];
  }

  /* 풀이 화면 끝에 붙는 오라클 입구 — 차트·타로 결과에서 부릅니다 */
  function linkHTML(note) {
    return '<a class="orc-link" href="#/oracle">' +
      '<span><b>오라클 55장 — 한 장 더</b><span>' + esc(note || '지금 어느 쪽으로 볼지, 한 마디') + '</span></span>' +
      '<em>›</em></a>';
  }

  var pendingDraw = false;
  var activeDraw = null;   /* 지금 화면의 doDraw */

  /* 결제가 끝나면(시험 모드 포함) 뽑습니다 — 문서에 한 번만 겁니다 */
  document.addEventListener('starlit:unlock', function (e) {
    if (!pendingDraw) return;
    var pr = e && e.detail ? e.detail.product : null;
    if (pr && pr !== 'oracle-one') return;
    pendingDraw = false;
    if (activeDraw) activeDraw();
  });

  function mount() {
    document.body.classList.remove('st-room');
    if (window.STARLIT_FLOW && window.STARLIT_FLOW.reset) window.STARLIT_FLOW.reset();
    if (window.STARLIT_ENTER) window.STARLIT_ENTER.unmount();
    var top = document.getElementById('top');
    var main = document.getElementById('main');
    var bar = document.getElementById('bar');
    if (bar) { bar.hidden = true; bar.innerHTML = ''; }
    if (top) {
      top.innerHTML = '<div class="st-top-in">' +
        '<button class="st-back" type="button" data-orc-back aria-label="뒤로">←</button>' +
        '<span class="st-name">오라클 55장</span><span class="st-cnt"></span>' +
        (window.SHELL ? window.SHELL.menuBtn() : '') + '</div>';
    }
    try { history.replaceState(null, '', location.pathname + location.search + '#/oracle'); } catch (e) {}

    var recent = read();
    main.innerHTML = '<div class="st-scr"><div class="op-page orc">' +
      '<p class="orc-k">ORACLE · 55</p>' +
      '<h1 class="orc-t">한 장이 <em>한 마디</em>를 건넵니다</h1>' +
      '<p class="orc-lead">오라클은 앞일을 정하지 않습니다. 지금 어느 쪽으로 볼지, 무엇을 두고 무엇을 놓을지 — 그 방향만 건넵니다.</p>' +
      '<div class="orc-stage" data-orc-stage>' +
        '<div class="orc-card back" data-orc-card><img src="' + back() + '" alt="오라클 카드 뒷면"></div>' +
        '<button class="orc-btn" type="button" data-orc-draw>한 장 뽑기 · ' + won(2900) + '원</button>' +
        '<p class="orc-btn-note">' + (paywallOn() ? (window.PAYWALL_READY === false ? '결제 연결 준비 중입니다. 결제를 연결하면 이 값으로 열립니다.' : '결제 연결 전 시험 모드입니다. 결제창에서 바로 열리고, 기록은 이 브라우저에만 남습니다.') : '지금은 결제 연결 전이라 결제 없이 뽑힙니다.') + '</p>' +
      '</div>' +
      '<div data-orc-out></div>' +
      '<section class="orc-recent" data-orc-recent>' + recentHTML(recent) + '</section>' +
      '<div class="op-foot"><button type="button" class="orc-btn sub" data-orc-home>서재 지도로 돌아가기</button></div>' +
    '</div></div>';

    function recentHTML(list) {
      if (!list || !list.length) return '<h2>최근에 뽑은 카드</h2><p class="orc-empty">아직 없습니다. 한 장 뽑으면 날짜와 함께 여기 남습니다.</p>';
      return '<h2>최근에 뽑은 카드</h2><ul>' + list.slice(0, 5).map(function (r) {
        return '<li><img src="' + art(r.n) + '" alt="">' +
          '<span><b>' + esc(r.name) + '</b> · ' + esc(r.fam) + ' 계열</span><i>' + esc(r.date || '') + '</i></li>';
      }).join('') + '</ul>';
    }

    var out = main.querySelector('[data-orc-out]');
    var stage = main.querySelector('[data-orc-stage]');
    var cardEl = main.querySelector('[data-orc-card]');
    var btn = main.querySelector('[data-orc-draw]');

    /* 신탁시 4행 + 루나의 풀이 — 카드마다 data/oracle.js 의 verse 를 씁니다.
       2026-12-08 무아 님 지시("AI로만 만든 것만") — 손으로 쓴 시는 끄고(VERSE_LEGACY = false)
       카드 뜻 한 단락만 남깁니다. 시 자리는 아래 deepRead 가 대신합니다. data 는 그대로 둡니다. */
    function verseHTML(c) {
      var v = c.verse;
      if (window.VERSE_LEGACY === false || !v || !v.lines || v.lines.length !== 4) {
        return '<div class="orc-box"><p class="orc-say">' + esc(c.text) + '</p></div>';
      }
      return '<div class="orc-verse">' +
          v.lines.map(function (ln) { return '<p>' + esc(ln) + '</p>'; }).join('') +
        '</div>' +
        '<div class="orc-read">' +
          '<p class="orc-read-k"><img src="assets/img/faces/portrait-luna.jpg" alt="">루나의 풀이</p>' +
          '<p class="orc-read-p">' + esc((v.read || []).join(' ')) + '</p>' +
          '<p class="orc-src">오라클 55장 고정 문구 · 루나 · 고정 해설</p>' +
        '</div>';
    }

    /* 깊은 풀이 한 단락 — 결제해서 연 화면에만 붙습니다(2026-12-08).
       뽑기·가격·기록은 그대로 두고 문장만 더합니다.
       2026-12-13 — 카드 그림 바로 아래(손으로 쓴 시가 있던 자리)로 올렸습니다.
       data/oracle.js 의 옛 시는 재료로도 보내지 않습니다 — 새 시가 그 시를 베끼지 않도록. */
    function deepRead(c) {
      if (!window.AIRA) return '';
      return window.AIRA.make({
        mode: 'oracle', spread: 'one', gate: 'oracle-one',
        title: '루나가 지은 신탁시', kicker: '점성술의 방 · 루나',
        sub: '뽑힌 카드로 지은 네 행', voice: 'luna',
        art: 'static/oracle/back.webp',
        alt: '오라클 카드 뒷면',
        waitSr: '루나가 신탁시를 짓는 중입니다.',
        hums: ['루나가 카드를 오래 들여다봅니다…', '그림의 사물을 짚습니다…', '한 행씩 앉힙니다…'],
        note: '뽑힌 카드와 그림만 루나의 서버로 보냅니다.',
        body: { cards: [{ name: c.name, fam: c.fam, famKo: c.famKo, scene: c.scene }] }
      });
    }

    function reveal(c) {
      out.innerHTML = '<section class="orc-out" aria-live="polite">' +
        '<div class="orc-card"><img src="' + art(c.n) + '" alt="' + esc(c.name) + ' 카드"></div>' +
        '<p class="orc-fam">' + esc(c.fam) + ' · ' + (c.n < 10 ? '0' + c.n : c.n) + ' <i>' + esc(c.famKo) + '</i></p>' +
        '<h2 class="orc-name">' + esc(c.name) + '<small>오라클 55장</small></h2>' +
        '<p class="orc-scene">' + esc(c.scene) + '</p>' +
        deepRead(c) +
        verseHTML(c) +
        '<div class="orc-talk"><span class="orc-face">서재</span>' +
          '<p>이 카드는 결과를 약속하지 않습니다. 오늘 어디에 눈을 둘지 정하는 표식으로만 쓰세요.</p></div>' +
        '<p class="orc-btn-note" style="margin-top:12px">' + todayKo() + ' 뽑음 · ' + won(2900) + '원</p>' +
        '<div class="orc-stage" style="margin-top:14px"><button class="orc-btn sub" type="button" data-orc-again>한 장 더 뽑기</button></div>' +
      '</section>';
      var recent = read();
      recent.unshift({ n: c.n, name: c.name, fam: c.fam, date: todayKo(), at: Date.now() });
      write(recent);
      var r = main.querySelector('[data-orc-recent]');
      if (r) r.innerHTML = recentHTML(recent);
      try { out.scrollIntoView({ block: 'start' }); } catch (e) { }
    }

    function go(except) {
      if (paywallOn()) {
        /* 한 장 2,900원 — 라이브 결제 시트를 그대로 씁니다(PAYWALL_READY 시험 모드에서는 바로 열림) */
        if (window.PAYWALL && window.PAYWALL_READY !== false && window.PAYWALL.open) {
          pendingDraw = true;
          window.PAYWALL.open('oracle-one');
          return;
        }
        var note = main.querySelector('.orc-btn-note');
        if (note) note.textContent = '결제 연결 준비 중입니다. 결제를 연결하면 이 값으로 뽑을 수 있습니다.';
        return;
      }
      doDraw(except);
    }

    function doDraw(except) {
      btn.disabled = true;
      if (cardEl) {
        cardEl.classList.remove('shake');
        void cardEl.offsetWidth;
        cardEl.classList.add('shake');
      }
      setTimeout(function () {
        var c = pick(except);
        if (!c) { btn.disabled = false; return; }
        reveal(c);
        btn.disabled = false;
        btn.textContent = '한 장 더 · ' + won(2900) + '원';
      }, 480);
    }

    activeDraw = function () { doDraw(null); };

    main.addEventListener('click', function (e) {
      if (e.target.closest('[data-orc-back]') || e.target.closest('[data-orc-home]')) {
        if (window.STARLIT_FLOW) window.STARLIT_FLOW.home();
        return;
      }
      if (e.target.closest('[data-orc-draw]')) { go(null); return; }
      if (e.target.closest('[data-orc-again]')) { go(null); return; }
    });

    window.scrollTo(0, 0);
    if (window.SHELL) window.SHELL.sync();
  }

  window.STARLIT_ORACLE = { mount: mount, linkHTML: linkHTML, deck: deck };
}());
