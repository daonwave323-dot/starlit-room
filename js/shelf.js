/* =========================================================
   별빛 서재 · 내 책장 (2026-12-07)
   서재 방(#/unified) 안에 붙는 책장입니다. 새 화면을 만들지 않고
   통합 뽑기 화면의 한 자리를 씁니다(2026-12-07 20:15 사용자 지시).

   · 네 칸 — 점성술의 방 · 타로의 방 · 시인의 방 · 연금술의 방.
     방 이름은 js/rooms.js 값을 그대로 읽습니다(이름을 여기서 짓지 않음).
   · 그 방에서 본 결과가 책등(좁은 종이 카드)으로 꽂힙니다.
   · 결과를 볼 때마다 starlit.shelf 에 한 줄씩 꽂습니다 — 최근 20권.
     같은 결과는 두 번 꽂지 않고, 넘치면 오래된 것부터 정리합니다.
   · 잠긴 본문은 저장하지 않습니다. 제목·날짜·방·다시 여는 데 필요한 입력값만
     남기고, 잠금 여부는 결과 화면이 그때처럼 스스로 다시 판단합니다.
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  var KEY = 'starlit.shelf';
  var MAX = 20;

  /* 네 칸 — 방 id · 방으로 가는 길 · 그 방의 결과 축 */
  var ROOMS = [
    { id: 'astro',   axis: 'chart',    href: '#/room/astro',   fallback: '점성술의 방' },
    { id: 'tarot',   axis: 'tarot',    href: '#/room/tarot',   fallback: '타로의 방' },
    { id: 'dream',   axis: 'dream',    href: '#/room/dream',   fallback: '시인의 방' },
    { id: 'alchemy', axis: 'elements', href: '#/room/alchemy', fallback: '연금술의 방' }
  ];

  /* ── 저장 ────────────────────────────────────────────── */
  function all() {
    try {
      var a = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (!Array.isArray(a)) return [];
      return a.filter(function (x) { return x && x.id && x.room; });
    } catch (e) { return []; }
  }
  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch (e) {}
  }
  function newId() {
    return 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  }
  function birthKey(b) {
    if (!b) return '';
    return [b.y, b.m, b.d, b.unknown ? 'x' : (b.h == null ? 'x' : b.h), b.mi == null ? '' : b.mi,
      b.cityKey || b.city || ''].join('-');
  }

  /* 한 권 꽂기 — 같은 결과(sig)가 이미 있으면 새로 꽂지 않고 맨 앞으로 올립니다. */
  function pin(entry) {
    if (!entry || !entry.room) return null;
    var list = all();
    var it = {
      id: newId(),
      room: entry.room,
      kind: entry.kind || entry.room,
      title: String(entry.title || '').slice(0, 40) || '이름 없는 책',
      note: String(entry.note || '').slice(0, 60),
      at: entry.at || Date.now(),
      locked: !!entry.locked,
      sig: String(entry.sig || ''),
      input: entry.input || {}
    };
    var old = null;
    if (it.sig) {
      for (var i = 0; i < list.length; i++) if (list[i].sig === it.sig) { old = i; break; }
    }
    if (old != null) {
      /* 이미 꽂힌 책 — 자리만 맨 앞으로, 처음 꽂은 날짜는 그대로 둡니다 */
      it.id = list[old].id;
      it.at = list[old].at || it.at;
      list.splice(old, 1);
    }
    list.unshift(it);
    write(list);
    return it;
  }

  /* ── 이름·날짜 ───────────────────────────────────────── */
  function roomInfo(id) {
    var R = (window.STARLIT_ROOMS || {})[id] || {};
    for (var i = 0; i < ROOMS.length; i++) if (ROOMS[i].id === id) {
      var r = ROOMS[i];
      return { id: r.id, axis: r.axis, href: r.href,
        name: R.name || r.fallback, keeper: R.keeper || '' };
    }
    return null;
  }
  function dateKo(at) {
    var d = new Date(at || Date.now());
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }
  function dateDot(at) {
    var d = new Date(at || Date.now());
    return (d.getMonth() + 1) + '.' + d.getDate();
  }

  /* ── 결과에서 책 한 권 만들기 ────────────────────────── */
  function chartTitle(ch) {
    if (!ch || !ch.planets) return '';
    var p = ch.planets;
    var sun = p[0] ? (S.SIGN_KO[p[0].sign] || '') : '';
    var moon = p[1] ? (S.SIGN_KO[p[1].sign] || '') : '';
    return (sun ? '태양 ' + sun : '') + (moon ? ' · 달 ' + moon : '');
  }
  function alcStage(b) {
    try {
      if (window.SOL && window.SOL.ageOf && b) {
        var a = window.SOL.ageOf(b);
        if (a && a.stage && a.stage.ko) return a.stage.ko;
      }
    } catch (e) {}
    return '';
  }
  function paid(product) {
    if (!window.PAYWALL_ON) return true;
    try {
      var o = JSON.parse(localStorage.getItem('starlit.orders') || '[]');
      return (Array.isArray(o) ? o : []).some(function (x) {
        return x && x.product === product && x.status === 'paid';
      });
    } catch (e) { return false; }
  }

  /* 결과 화면이 그려질 때 — 점성술(차트) · 연금술 */
  function onAxis(axis, main) {
    if (!main) return;
    try {
      if (axis === 'chart') {
        var b = S.birth();
        if (!b || main.querySelector('.op-form')) return;        /* 생일 입력 화면은 꽂지 않습니다 */
        if (!main.querySelector('.chart-nav')) return;
        var ch = null;
        try { ch = S.chartOf(b); } catch (e) {}
        pin({
          room: 'astro', kind: 'chart',
          title: '내 차트', note: chartTitle(ch),
          locked: !paid('chart'),
          sig: 'chart|' + birthKey(b),
          input: { birth: { y: b.y, m: b.m, d: b.d, h: b.h, mi: b.mi, unknown: b.unknown,
            cityKey: b.cityKey, city: b.city, lat: b.lat, lon: b.lon } }
        });
        return;
      }
      if (axis === 'elements') {
        var bb = S.birth();
        if (!bb || main.querySelector('.op-form')) return;
        if (!main.querySelector('.alc-hero')) return;
        var st = alcStage(bb);
        var t = null;
        try { t = (window.ELEMENTS && window.ELEMENTS.tally) ? window.ELEMENTS.tally(bb) : null; } catch (e2) {}
        pin({
          room: 'alchemy', kind: 'elements',
          title: '네 재료',
          note: (st ? st + ' 단계' : '') + (t && t.weakest ? (st ? ' · ' : '') + '제일 얇은 쪽 — ' + t.weakest : ''),
          locked: !paid('alchemy'),
          sig: 'elements|' + birthKey(bb),
          input: { birth: { y: bb.y, m: bb.m, d: bb.d, h: bb.h, mi: bb.mi, unknown: bb.unknown,
            cityKey: bb.cityKey, city: bb.city, lat: bb.lat, lon: bb.lon } }
        });
      }
    } catch (e) { if (window.console) console.warn('[shelf]' + axis, e); }
  }

  /* 시인의 방 — 꿈 한 줄을 적어 결과가 나온 순간 */
  function pinDream(text) {
    var t = String(text || '').trim();
    if (!t) return;
    var top = null;
    try { top = window.DREAM && window.DREAM.match ? (window.DREAM.match(t)[0] || null) : null; } catch (e) {}
    var item = top && top.item;
    pin({
      room: 'dream', kind: 'dream',
      title: (item && item.title) || '꿈 한 줄',
      note: item ? (item.name || '') : '',
      locked: !!window.PAYWALL_ON,
      sig: 'dream|' + t.slice(0, 120),
      input: { text: t.slice(0, 300) }
    });
  }

  /* 시인의 방 — 바드가 시를 지은 순간 (js/poet.js 는 다른 작업이 만들고 있어
     바깥에서 보이는 값(window.POET)만 조심스럽게 읽습니다) */
  function pinPoem() {
    var P = window.POET;
    if (!P || !P.state || !P.state.result) return;
    var r = P.state.result;
    if (r.ok === false || !r.poem) return;
    var inp = P.state.input || {};
    var mode = P.state.mode || 'heart';
    var prod = (window.POET_GEN && window.POET_GEN.product && window.POET_GEN.product.id) || 'poet';
    pin({
      room: 'dream', kind: 'poem',
      title: (r.poem.title || '마음의 시'),
      note: (mode === 'dream' ? '꿈으로 지은 시' : '마음으로 지은 시') +
        (inp.keys ? ' · ' + String(inp.keys).slice(0, 18) : ''),
      locked: !paid(prod),
      sig: 'poem|' + mode + '|' + [inp.name, inp.heart, inp.keys, inp.dream].join('|'),
      input: { mode: mode, poem: { name: inp.name || '', heart: inp.heart || '', keys: inp.keys || '', dream: inp.dream || '' } }
    });
  }

  /* ── 그리기 ──────────────────────────────────────────── */
  function esc(s) { return S.esc ? S.esc(String(s == null ? '' : s)) : String(s == null ? '' : s); }

  function bookHTML(e, i) {
    var r = roomInfo(e.room) || { name: '', keeper: '' };
    var h = 150 - (i % 3) * 5;
    /* 책등에는 날짜만 (2026-12-07 20:08 통화 — 제목·방 이름·결과 요약 모두 뺌).
       무엇이 꽂힌 책인지는 화면에 보이지 않는 읽기용 이름(label)에만 남깁니다. */
    var label = r.name + ' · ' + String(e.title || '') + ' · ' + dateKo(e.at) +
      (e.locked ? ' · 아래는 잠긴 채로 봤어요' : '');
    return '<button class="sf-book" type="button" data-sf-open="' + esc(e.id) + '" ' +
      'style="--h:' + h + 'px" aria-label="' + esc(label) + '">' +
      '<span class="sf-bd">' + esc(dateDot(e.at)) + '</span>' +
      '</button>';
  }

  function rowHTML(list, room) {
    var books = list.filter(function (x) { return x.room === room.id; });
    var r = roomInfo(room.id) || room;
    var head = '<p class="sf-rk"><b>' + esc(r.name) + '</b>' +
      (r.keeper ? '<i>' + esc(r.keeper) + '</i>' : '') +
      (books.length ? '<span>' + books.length + '권</span>' : '') + '</p>';
    if (!books.length) {
      /* 빈 칸 — 한 줄만, 그 줄을 누르면 그 방으로 갑니다 */
      return '<li class="sf-row" data-room="' + room.id + '">' + head +
        '<div class="sf-shelf"><a class="sf-em" href="' + r.href + '">' +
        '<span>아직 꽂힌 게 없어요 — ' + esc(r.name) + '에 다녀오세요</span><i aria-hidden="true">›</i></a>' +
        '<span class="sf-board" aria-hidden="true"></span></div></li>';
    }
    return '<li class="sf-row" data-room="' + room.id + '">' + head +
      '<div class="sf-shelf"><div class="sf-books">' +
      books.map(bookHTML).join('') +
      '</div><span class="sf-board" aria-hidden="true"></span></div></li>';
  }

  /* 서재 화면에 끼워 넣는 한 덩어리 */
  function blockHTML() {
    var list = all();
    return '<section class="sf" aria-labelledby="sfTitle">' +
      '<div class="sf-h">' +
        '<p class="sf-k" id="sfTitle">내 책장</p>' +
        (list.length ? '<span class="sf-n">' + list.length + '권</span>' : '') +
        '<p class="sf-line">네가 다녀온 방에서 나온 것들이 여기 꽂혀 있어요. 하나를 누르면 그때 보던 화면이 다시 열려요.</p>' +
      '</div>' +
      '<ul class="sf-rows">' + ROOMS.map(function (r) { return rowHTML(list, r); }).join('') + '</ul>' +
      '<p class="sf-foot">최근 20권까지 꽂혀요. 이 브라우저에만 남아요.</p>' +
      '</section>';
  }

  /* ── 책등을 눌러 그때 화면 다시 열기 ────────────────── */
  function openById(id) {
    var e = null;
    all().forEach(function (x) { if (x.id === id) e = x; });
    if (!e) return false;
    var F = window.STARLIT_FLOW;
    if (F && F.openSaved) { F.openSaved(e); return true; }
    var r = roomInfo(e.room);
    if (r) location.hash = r.href;
    return true;
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-sf-open]') : null;
    if (!b) return;
    e.preventDefault();
    openById(b.getAttribute('data-sf-open'));
  });

  /* 시인의 방 폼이 결과를 내면 그 자리에서 꽂습니다 (결과 화면을 고치지 않고 듣습니다) */
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.matches) return;
    if (f.matches('[data-dm-form]')) {
      var ta = f.querySelector('[data-dm-text]');
      var text = ta ? ta.value : '';
      if (!String(text || '').trim()) return;
      setTimeout(function () { pinDream(text); }, 0);
      return;
    }
    /* 시인의 방 — 시가 서고 나면 그 자리에서 꽂습니다 */
    if (f.matches('[data-pt-form]')) {
      setTimeout(pinPoem, 1300);
    }
  });

  /* 타로 결과 — js/flow.js 가 결과를 그린 직후에 부릅니다 */
  function pinTarot(o) {
    if (!o || !o.cards || !o.cards.length) return;
    var cards = o.cards.map(function (c) { return { id: c.id, rev: !!c.rev }; });
    var names = o.cards.map(function (c) { return c.ko || ''; });
    var one = (o.mode || 'one') === 'one';
    var title = one ? names[0] : names[0] + ' 외 ' + (names.length - 1) + '장';
    pin({
      room: 'tarot', kind: 'tarot',
      title: title || '타로',
      note: (o.topicKo || '') + (one ? ' · 한 장' : ' · 세 장') +
        (one && o.rev !== undefined ? (o.rev ? ' · 역방향' : ' · 정방향') : ''),
      locked: !paid(one ? 'tarot-one' : 'tarot-three'),
      sig: 'tarot|' + (o.mode || 'one') + '|' + (o.topic || '') + '|' +
        cards.map(function (c) { return c.id + (c.rev ? 'r' : ''); }).join(','),
      input: { mode: o.mode || 'one', topic: o.topic || '', cards: cards, question: o.question || '' }
    });
  }

  window.STARLIT_SHELF = {
    blockHTML: blockHTML,
    onAxis: onAxis,
    pin: pin,
    pinDream: pinDream,
    pinTarot: pinTarot,
    pinPoem: pinPoem,
    all: all,
    count: function () { return all().length; },
    clear: function () { write([]); },
    ROOMS: ROOMS
  };
}());
