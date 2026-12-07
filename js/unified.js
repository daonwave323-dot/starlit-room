/* =========================================================
   별빛 서재 · 통합 뽑기 (라이브, 2026-12-06)
   서재는 방이 아니라 현관입니다 — 네 방이 낸 답을 한자리에 놓습니다.
   새로 점치지 않습니다. 이 기기에 남은 네 방의 답(보관함 기록)을 그대로 모아
   네 칸에 놓고, 마지막에 서재의 한 줄로 이어 붙입니다.
     점성술 → #/chart 결과 기록 · 타로 → 뽑은 카드 기록
     해몽   → 마지막 꿈 기록   · 연금술 → 원소 진단 기록
   칸마다 앞부분(한 마디)은 무료, 그 아래 풀이는 유료 — 경계만 표시하고
   결제 전에는 유료 본문을 화면에 싣지 않습니다.
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;
  function esc(s) { return S ? S.esc(String(s == null ? '' : s)) : String(s == null ? '' : s); }
  function won(n) { return S ? S.won(n) : String(n); }

  var RECENT = 'starlit.recent';
  function recent() {
    try { var a = JSON.parse(localStorage.getItem(RECENT) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function readings() {
    try { var a = JSON.parse(localStorage.getItem('starlit.readings') || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function dateKo(at) {
    if (!at) return '';
    var d = new Date(at);
    return (d.getMonth() + 1) + '. ' + d.getDate() + '.';
  }
  function latest(kind) {
    var a = recent().filter(function (x) { return x && x.kind === kind; });
    a.sort(function (x, y) { return (y.at || 0) - (x.at || 0); });
    return a[0] || null;
  }

  /* 지금 차트 — 생년월일이 있으면 사실만 적습니다(새 해석 없음) */
  function chartStrip() {
    var b = S && S.birth ? S.birth() : null;
    if (!b) return '';
    var ch = S.chartOf(b);
    if (!ch || !ch.planets) return '';
    var sun = ch.planets[0], moon = ch.planets[1];
    var tally = (window.ELEMENTS && window.ELEMENTS.tally) ? window.ELEMENTS.tally(b) : null;
    var el = '';
    if (tally && tally.pct) {
      el = ['불', '물', '공기', '흙'].map(function (k, i) {
        return k + ' ' + (tally.pct[i] == null ? '-' : tally.pct[i]) + '%';
      }).join(' · ');
    }
    return '<div class="uni-chart">' +
      '<p class="uni-chart-k">지금 놓인 차트</p>' +
      '<p class="uni-chart-l">태양 ' + esc(S.SIGN_KO[sun.sign] || sun.sign) +
        ' · 달 ' + esc(S.SIGN_KO[moon.sign] || moon.sign) +
        (el ? ' · ' + esc(el) : '') + '</p>' +
      '<p class="uni-chart-n">' + b.y + '. ' + b.m + '. ' + b.d + '. ' +
        (b.unknown ? '시각 모름' : (b.h < 10 ? '0' + b.h : b.h) + ':00') + ' · ' + esc(b.city || '서울') +
        ' — 차트 계산값 그대로입니다.</p></div>';
  }

  function cell(opt) {
    var empty = !opt.front;
    var body = empty
      ? '<p class="uni-cell-empty">이 방에서는 아직 답을 받지 않았습니다.</p>'
      : '<p class="uni-cell-line lead">' + esc(opt.front) + '</p>' +
        '<div class="free-line" role="note"><span>여기까지 무료</span><b>아래부터 유료 · 풀이</b></div>';
    return '<li class="uni-cell' + (empty ? ' empty' : '') + '">' +
      '<div class="uni-cell-h">' +
        '<img class="uni-face" src="' + opt.face + '" alt="' + esc(opt.keeper) + ' 얼굴" decoding="async">' +
        '<div><p class="uni-cell-k">' + esc(opt.room) + ' <i>' + esc(opt.keeper) + '</i></p>' +
          '<p class="uni-cell-sub">' + esc(opt.sub || '') + '</p></div>' +
      '</div>' +
      body +
      '<p class="uni-cell-f"><span>' + esc(opt.at || '') + '</span>' +
        '<a href="' + opt.href + '">' + (empty ? '이 방으로' : '다시 보기') + ' ›</a></p>' +
      '</li>';
  }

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
        '<button class="st-back" type="button" data-uni-back aria-label="뒤로">←</button>' +
        '<span class="st-name">통합 뽑기</span><span class="st-cnt"></span>' +
        (window.SHELL ? window.SHELL.menuBtn() : '') + '</div>';
    }
    try { history.replaceState(null, '', location.pathname + location.search + '#/unified'); } catch (e) {}

    var ch = latest('chart');
    var el = latest('elements');
    var rd = readings()[0];
    var dr = (window.DREAM && window.DREAM.last) ? window.DREAM.last() : null;

    var cells = [
      { room: '점성술의 방', keeper: '루나', href: '#/room/astro', face: 'assets/img/faces/portrait-luna.jpg',
        sub: ch ? '지금 놓인 차트' : '',
        front: ch ? ch.line : '', at: ch ? dateKo(ch.at) : '' },
      { room: '타로의 방', keeper: '미라', href: '#/room/tarot', face: 'assets/img/faces/portrait-mira.jpg',
        sub: rd ? '최근 뽑은 카드' : '',
        front: rd ? (rd.line || '') : '', at: rd ? dateKo(rd.at) : '' },
      { room: '시인의 방', keeper: '바드', href: '#/room/dream', face: 'assets/img/faces/portrait-bard.jpg',
        sub: dr ? '지난 꿈' : '',
        front: dr ? (dr.name ? dr.name + ' — ' + dr.text : dr.text) : '', at: dr ? dateKo(dr.at) : '' },
      { room: '연금술의 방', keeper: '솔', href: '#/room/alchemy', face: 'assets/img/faces/portrait-sol.jpg',
        sub: el ? '원소 진단' : '',
        front: el ? el.line : '', at: el ? dateKo(el.at) : '' }
    ];
    var filled = cells.filter(function (c) { return c.front; }).length;
    var missing = cells.filter(function (c) { return !c.front; }).map(function (c) { return c.room; });

    var close = '';
    if (filled === 4) {
      close = '<div class="uni-close"><p class="uni-close-k">서재의 한 줄</p>' +
        '<p class="uni-close-l">네 방이 남긴 말을 그대로 이어 놓으면 — ' +
        cells.map(function (c) { return esc(c.front); }).join(' / ') + '</p>' +
        '<p class="uni-close-n">서재는 여기에 새 점을 더하지 않았습니다. 네 방이 한 말만 모았습니다.</p></div>';
    } else {
      close = '<div class="uni-close"><p class="uni-close-k">서재의 한 줄</p>' +
        '<p class="uni-close-l">네 방 가운데 ' + filled + '곳의 답이 모였습니다.</p>' +
        '<p class="uni-close-n">' + (missing.length ? '아직 답이 없는 방: ' + esc(missing.join(' · ')) : '') +
        ' — 네 방이 모두 답하면 서재가 그 네 줄을 한 줄로 이어 놓습니다.</p></div>';
    }

    main.innerHTML = '<div class="st-scr"><div class="op-page uni">' +
      '<p class="uni-k">STARLIT ROOM · 서재</p>' +
      '<h1 class="uni-t">네 방의 답을, <em>한 장에</em></h1>' +
      '<p class="uni-lead">서재는 방이 아니라 현관입니다. 새로 점치지 않고, 네 방이 낸 답을 한자리에 놓습니다.</p>' +
      /* 내 책장 — 네 방에서 본 결과가 책등으로 꽂히는 자리 (2026-12-07) */
      (window.STARLIT_SHELF ? window.STARLIT_SHELF.blockHTML() : '') +
      chartStrip() +
      '<ul class="uni-cells">' + cells.map(cell).join('') + '</ul>' +
      close +
      '<div class="op-foot"><button type="button" class="uni-home" data-uni-home>마을로 돌아가기</button>' +
      '<button type="button" class="uni-home" data-uni-lib>보관함 열기</button></div>' +
    '</div></div>';

    /* 뒤로·돌아가기는 상단 바(#top)에 있어서 main에 건 핸들러가 닿지 않았다.
       문서 전체에 한 번만 걸어 두고, 서재 화면일 때만 반응한다. */
    if (!window.__uniNavBound) {
      window.__uniNavBound = true;
      document.addEventListener('click', function (e) {
        var here = document.querySelector('.uni-t');
        if (!here) return;
        if (e.target.closest('[data-uni-back]') || e.target.closest('[data-uni-home]')) {
          e.preventDefault();
          location.hash = '#/village';
          return;
        }
        if (e.target.closest('[data-uni-lib]')) {
          e.preventDefault();
          if (window.STARLIT_FLOW) window.STARLIT_FLOW.library();
        }
      }, true);
    }

    window.scrollTo(0, 0);
    if (window.SHELL) window.SHELL.sync();
  }

  window.STARLIT_UNIFIED = { mount: mount };
}());
