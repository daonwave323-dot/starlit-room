/* =========================================================
   별빛 서재 · 시인의 방 — 바드가 시를 짓는 화면 (2026-12-07)
   ─────────────────────────────────────────────────────────────
   방은 하나, 입구는 둘입니다.
     · 꿈으로 짓기  — 간밤의 꿈 → 장면 셋과 뜻 + 그 꿈을 옮긴 시
     · 마음으로 짓기 — 마음에 걸리는 일 → 시 한 편
   엔진은 generate(mode, input) 하나입니다.

   ── 실제 서비스로 넘어갈 때 ─────────────────────────────
   지금은 data/poet-lines.js 의 조각을 골라 잇습니다(서버 없음, 원가 0).
   제미나이를 붙일 때는 generate() 의 본문만 바꿉니다 —
   window.POET_GEN.generate(mode, input) 의 반환 모양을 그대로 두고
   poem{title, lines[]} · concl · scenes[{name, mean}] · mind[] · today 를
   채우면 화면은 손대지 않아도 됩니다. 실패는 { ok:false } 로 돌려주면
   화면이 '다시 짓기' 카드를 세웁니다.

   ── 화면 골격 ───────────────────────────────────────────
   결과는 연금술의 방 리포트와 같은 한 벌입니다(css/elements.css 의 alc-*).
     ① 방 주인 이름표 + 제목 → ② 결론 한 줄(큰 글자) → ③ 시의 뼈대 눈금
     → ④ 본문 → ⑤ 오늘 할 일 카드 → ⑥ 다시 짓기
   강조는 한 곳(뼈대 눈금의 금빛 한 칸)뿐이고, 나머지는 크림 글자로 눕힙니다.

   ── 무료 경계 ───────────────────────────────────────────
   결과는 끝까지 계산해 둔 뒤 앞부분만 화면에 싣습니다.
   잠금 뒤 본문은 HTML/DOM에 넣지 않습니다(결제 전 노출 금지).
   잠금 자리에는 흐린 자리표시(글자가 아닌 막대)와 목차만 둡니다.

   ── 말투 ───────────────────────────────────────────────
   work/starlit-voices/별빛서재-캐릭터-말투-지침서-v1.pdf 바드 항목.
   해라체 · 은유 하나 · 수 없음 · 단정 없음.
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  var LINES = window.POET_LINES || {};
  var PRODUCT = 'poet';
  var MODES = {
    dream: {
      ko: '꿈으로 짓기',
      sub: '간밤의 꿈 → 장면 셋 + 시',
      h1: '간밤의 꿈을 시로 짓는다',
      lead: '꿈을 편하게 적어라. 바드가 장면 셋을 골라 뜻을 붙이고, 그 꿈으로 시를 짓는다.'
    },
    heart: {
      ko: '마음으로 짓기',
      sub: '마음에 걸리는 일 → 시 한 편',
      h1: '마음에 걸리는 일을 시로 짓는다',
      lead: '요즘 자꾸 생각나는 일을 한 줄 적어라. 바드가 그것으로 시를 짓는다.'
    }
  };

  var state = { mode: 'dream', input: { name: '', heart: '', keys: '', dream: '' }, result: null };

  function esc(s) { return S.esc ? S.esc(s) : String(s == null ? '' : s); }
  function prod() {
    var list = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === PRODUCT) return list[i];
    return { id: PRODUCT, ko: '시 한 편', sub: '바드가 짓는 시', price: 2900 };
  }
  function paidOk() {
    if (!window.PAYWALL_ON) return true;
    return !!(window.PAYWALL && window.PAYWALL.has && window.PAYWALL.has(PRODUCT));
  }

  /* ── 결정적 난수 — 같은 입력이면 같은 시 ───────────────── */
  function hash(s) {
    var h = 2166136261, t = String(s || '');
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function pick(arr, seed, k) {
    if (!arr || !arr.length) return '';
    var x = (seed ^ Math.imul(k | 0, 2654435761)) >>> 0;
    return arr[x % arr.length];
  }
  function order(arr, seed) {
    var a = (arr || []).slice(), x = seed || 7;
    for (var i = a.length - 1; i > 0; i--) {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      var j = x % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ── 받침 ───────────────────────────────────────────────── */
  function hasJong(w) {
    var t = String(w || '').trim();
    if (!t) return false;
    var c = t.charCodeAt(t.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
  function vocative(name) { return hasJong(name) ? '아' : '야'; }

  /* ── 사물 고르기 ────────────────────────────────────────── */
  function wordList(text) {
    return String(text || '').split(/[,，·\/\n]+/).map(function (w) { return w.trim(); })
      .filter(function (w) { return w.length > 0; });
  }
  function pickSet(words, seed, boost) {
    var ids = Object.keys(LINES);
    var best = null, bestScore = 0;
    var up = boost || [];
    words.forEach(function (w, wi) {
      /* 손님이 먼저 적은 낱말일수록 세게 — 순서가 곧 마음의 순서다. */
      var add = (up.indexOf(w) >= 0 ? 3 : 0) + Math.max(0, 3 - wi);
      ids.forEach(function (id) {
        var set = LINES[id];
        var score = 0;
        (set.keys || []).forEach(function (k) {
          if (w === k) score = Math.max(score, 10 + k.length);
          else if (w.length >= 2 && w.indexOf(k) >= 0) score = Math.max(score, 6 + k.length);
          else if (k.length >= 2 && k.indexOf(w) >= 0) score = Math.max(score, 4 + w.length);
        });
        if (score) score += add;
        if (score > bestScore) { bestScore = score; best = set; }
      });
    });
    if (best) return best;
    return LINES[ids[seed % ids.length]] || LINES.hand;
  }

  /* ── 시 한 편 ───────────────────────────────────────────── */
  function buildPoem(seed, set, name) {
    var lines = [];
    var mids = order(set.mids, seed + 3);
    lines.push(set.opens[0]);
    lines.push(set.opens[1]);
    lines.push(mids[0]);
    lines.push(mids[1]);
    lines.push(mids[2]);
    lines.push(pick(set.turns, seed, 11));
    lines.push(mids[3]);
    var refr = pick(set.refrains, seed, 12);
    lines.push(refr);
    var pool = order([set.opens[2], set.opts[0], set.opts[1], set.opts[2], mids[4]], seed + 7);
    var extra = 2 + (seed % 5);              /* 2~5행 더 = 모두 12~15행 */
    for (var i = 0; i < extra && i < pool.length; i++) if (pool[i]) lines.push(pool[i]);
    var addr = pick(set.addr, seed, 21);
    if (name) addr = name + vocative(name) + ', ' + addr;
    lines.push(addr);
    lines.push(refr);
    return { title: pick(set.titles, seed, 13), lines: lines.filter(Boolean) };
  }

  /* ── 꿈 장면 셋 — 이미 있는 꿈 소재 148가지에서 고름 ────── */
  function firstSentenceMean(sym) {
    var t = String(sym || '').trim();
    if (!t) return '';
    var m = t.match(/^.*?[.!?](?=\s|$)/);
    var s = m ? m[0] : t;
    var cut = s.match(/(?:다면|라면|면),\s*/);
    if (cut) s = s.slice(cut.index + cut[0].length);
    s = s.replace(/이에요\.?$/, '이다.').replace(/예요\.?$/, '이다.').replace(/에요\.?$/, '이다.');
    return s.trim();
  }
  function allItems() { return (window.DREAMS && window.DREAMS.items) || []; }
  function takeScenes(dreamText, words, seed) {
    var items = allItems(), out = [], used = {};
    function take(it, eased) { if (!it || used[it.id] || out.length >= 3) return; used[it.id] = 1; out.push({ it: it, eased: !!eased }); }
    var hits = [];
    try { hits = (window.DREAM && window.DREAM.match) ? window.DREAM.match(dreamText) : []; } catch (e) { hits = []; }
    hits.forEach(function (h) { take(h.item, false); });
    words.forEach(function (w) {
      for (var i = 0; i < items.length && out.length < 3; i++) {
        var it = items[i];
        if (it.name === w || (it.tags || []).indexOf(w) >= 0 || (w.length >= 2 && it.name.indexOf(w) >= 0)) take(it, false);
      }
    });
    if (out.length && out.length < 3) {
      var cat = out[0].it.cat;
      for (var j = 0; j < items.length && out.length < 3; j++) if (items[j].cat === cat) take(items[j], true);
    }
    return out.map(function (x) {
      return { name: x.it.title || x.it.name, mean: firstSentenceMean(x.it.symbol), eased: x.eased };
    });
  }

  /* ── 생성기 (한 함수) ────────────────────────────────────
     실제 서비스에서는 이 함수 안에서 제미나이를 부릅니다.
     반환 모양만 지키면 화면은 그대로 씁니다. */
  function generate(mode, input) {
    input = input || {};
    if (window.__POET_FAIL_ONCE) { window.__POET_FAIL_ONCE = false; return { ok: false }; }
    var words = wordList(input.keys);
    var seedStr = [mode, input.name, input.heart, input.keys, input.dream].join('|');
    var seed = hash(seedStr);
    /* 꿈으로 지을 때는 꿈에서 고른 첫 장면의 사물을 시의 사물로 먼저 봅니다. */
    var scenes = mode === 'dream' ? takeScenes(input.dream, words, seed) : [];
    var boost = scenes.length ? [scenes[0].name] : [];
    var loose = String(input.heart || '').split(/[^\uAC00-\uD7A3]+/).concat(String(input.dream || '').split(/[^\uAC00-\uD7A3]+/));
    var set = pickSet(words.concat(loose), seed, boost);
    var poem = buildPoem(seed, set, (input.name || '').trim());
    var res = {
      ok: true, mode: mode, seed: seed, set: set.ko, keys: words,
      poem: poem,
      concl: pick(set.concl, seed, 41),
      today: pick(set.today, seed, 31)
    };
    if (mode === 'dream') {
      res.scenes = scenes;
      res.mind = order(set.mind, seed + 5).slice(0, 3);
    }
    return res;
  }
  window.POET_GEN = { generate: generate, modes: MODES, product: PRODUCT };

  /* ── 화면 ──────────────────────────────────────────────── */
  var LOCK_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
    '<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<rect x="4.5" y="11" width="15" height="10" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

  function todayStr() {
    var d = (S.kstNow ? S.kstNow() : new Date());
    return d.getFullYear() + '. ' + S.pad(d.getMonth() + 1) + '. ' + S.pad(d.getDate()) + '.';
  }
  function clipped(s, n) {
    var t = String(s || '').trim();
    return t.length > n ? t.slice(0, n) + '…' : t;
  }

  /* ── 입력 화면 ─────────────────────────────────────────── */
  function formHTML() {
    var st = state.input;
    return '<div class="pt-head">' +
        '<p class="pt-kick">시인의 방 · 바드</p>' +
        '<h1 class="pt-h1" data-pt-h1>' + esc(MODES[state.mode].h1) + '</h1>' +
        '<p class="pt-lead" data-pt-lead>' + esc(MODES[state.mode].lead) + '</p>' +
      '</div>' +
      '<div class="pt-modes" role="group" aria-label="어떤 이야기로 시를 지을까">' +
        Object.keys(MODES).map(function (id) {
          return '<button class="pt-mode' + (state.mode === id ? ' on' : '') + '" type="button" data-pt-mode="' + id + '"' +
            ' aria-pressed="' + (state.mode === id ? 'true' : 'false') + '">' +
            '<b>' + esc(MODES[id].ko) + '</b><span>' + esc(MODES[id].sub) + '</span></button>';
        }).join('') +
      '</div>' +
      '<form class="pt-form" data-pt-form novalidate>' +
        '<div class="pt-fld">' +
          '<label for="ptName">이름 또는 별칭 <i>선택</i></label>' +
          '<input id="ptName" type="text" maxlength="20" autocomplete="off" data-pt-name ' +
            'placeholder="예: 무아" value="' + esc(st.name) + '">' +
          '<p class="pt-hint">시 끝에서 바드가 이 이름을 부른다.</p>' +
        '</div>' +
        '<div class="pt-fld">' +
          '<label for="ptHeart">마음에 걸리는 일 <i>한 줄</i></label>' +
          '<input id="ptHeart" type="text" maxlength="120" autocomplete="off" data-pt-heart ' +
            'placeholder="예: 가게를 옮길지 아직 못 정했다" value="' + esc(st.heart) + '">' +
          '<p class="pt-hint">요즘 자꾸 생각나는 일 하나면 된다.</p>' +
        '</div>' +
        '<div class="pt-fld">' +
          '<label for="ptKeys">기억나는 사물 <i>두세 개</i></label>' +
          '<input id="ptKeys" type="text" maxlength="60" autocomplete="off" data-pt-keys ' +
            'placeholder="예: 문, 신발, 비" value="' + esc(st.keys) + '">' +
          '<p class="pt-hint">눈에 남은 것을 쉼표로 나눠 적어라. 시가 그중 하나를 붙잡는다.</p>' +
        '</div>' +
        '<div class="pt-fld" data-pt-dreamrow' + (state.mode === 'dream' ? '' : ' hidden') + '>' +
          '<label for="ptDream">꿈 이야기 <i>편하게</i></label>' +
          '<textarea id="ptDream" rows="4" maxlength="400" data-pt-dream ' +
            'placeholder="예: 마당에 물이 차올랐는데 발이 떨어지지 않았다. 누가 뒤에서 불렀다.">' + esc(st.dream) + '</textarea>' +
          '<p class="pt-hint">어젯밤에 본 것을 그대로 적어라. 다 적지 않아도 된다.</p>' +
        '</div>' +
        '<p class="pt-err" data-pt-err hidden></p>' +
        '<button class="pt-go" type="submit">바드에게 들려주기</button>' +
        '<p class="pt-caution">적은 글은 이 기기에만 남는다.</p>' +
      '</form>' +
      '<div class="pt-wait" data-pt-wait hidden>' +
        '<span class="pt-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<p>운을 맞추는 중이다. 잠깐 기다려라.</p>' +
      '</div>' +
      '<div class="pt-fail" data-pt-fail hidden>' +
        '<p class="pt-fail-k">시가 서지 않았다.</p>' +
        '<p class="pt-fail-t">적어 둔 글은 그대로 있다. 한 번 더 불러 보겠느냐.</p>' +
        '<button class="pt-again" type="button" data-pt-retry>다시 짓기</button>' +
      '</div>' +
      '<div class="pt-out" data-pt-out hidden></div>';
  }

  /* ── 리포트 한 장 (연금술의 방과 같은 골격) ─────────────── */
  function spineHTML(r) {
    var left = (r.keys && r.keys.length) ? r.keys.slice(0, 3).join(' · ')
      : (r.mode === 'dream' ? '꿈 한 편' : '마음 한 줄');
    return '<section class="alc-block">' +
      '<h2 class="alc-bh">시의 뼈대 <span>낱말 · 사물 · 후렴</span></h2>' +
      '<ol class="au-gauge pt-spine" aria-label="낱말에서 사물로, 사물에서 후렴으로">' +
        '<li class="au-cell past"><span class="au-dot"></span><b>네가 적은 것</b>' +
          '<span class="au-c">' + esc(clipped(left, 14)) + '</span></li>' +
        '<li class="au-cell on"><span class="au-dot"></span><b>시가 붙잡은 사물</b>' +
          '<span class="au-c">' + esc(r.set) + '</span></li>' +
        '<li class="au-cell"><span class="au-dot"></span><b>후렴</b><span class="au-c">두 번</span></li>' +
      '</ol>' +
      '<p class="alc-cap">시는 사물 하나를 끝까지 끌고 간다. ' + esc(r.set) + ' 하나만 붙잡고, 끝에서 같은 줄이 한 번 더 돌아온다.</p>' +
    '</section>';
  }
  function poemHTML(poem, show) {
    var n = show == null ? poem.lines.length : show;
    return '<div class="pt-poem">' + poem.lines.slice(0, n).map(function (l) {
      return '<p>' + esc(l) + '</p>';
    }).join('') + '</div>';
  }
  function scenesHTML(scenes, show) {
    return '<ol class="pt-scenes">' + scenes.slice(0, show).map(function (s, i) {
      return '<li><b>' + esc(s.name) + (s.eased ? '<i class="pt-eased">곁들여 고름</i>' : '') + '</b>' +
        '<p><em>뜻</em>' + esc(s.mean) + '</p></li>';
    }).join('') + '</ol>';
  }

  function resultHTML() {
    var r = state.result;
    if (!r) return '';
    var paid = paidOk();
    var poem = r.poem;
    var dream = r.mode === 'dream';
    var scenes = r.scenes || [];
    var kick = dream ? '시인의 방 · 바드 — 꿈으로 지은 시' : '시인의 방 · 바드 — 마음으로 지은 시';
    var h1 = dream ? '네 꿈을 시로 옮겼다' : poem.title;
    var stamp = todayStr() + ' · ' + (dream && scenes.length ? '장면 ' + scenes.length + ' · ' : '') +
      '시 ' + poem.lines.length + '행';

    var body = '<article class="alc-sheet pt-sheet">' +
      '<header class="alc-head">' +
        '<p class="alc-kicker">' + esc(kick) + '</p>' +
        '<h1 class="alc-h1">' + esc(h1) + '</h1>' +
        '<p class="alc-stamp">' + esc(stamp) + '</p>' +
      '</header>' +
      '<p class="pt-concl">' + esc(r.concl) + '</p>' +
      spineHTML(r);

    if (dream) {
      if (scenes.length) {
        body += '<section class="alc-block">' +
          '<h2 class="alc-bh">꿈에 나온 장면 <span>셋</span></h2>' +
          scenesHTML(scenes, paid ? scenes.length : 1) + '</section>';
      } else {
        body += '<section class="alc-block">' +
          '<h2 class="alc-bh">꿈에 나온 장면</h2>' +
          '<p class="pt-nosce">네가 적은 꿈에서 낯익은 사물을 찾지 못했다. 사물 칸에 하나 적으면 다음에는 붙잡는다.</p></section>';
      }
    }

    if (paid) {
      if (dream) {
        body += '<section class="alc-block">' +
            '<h2 class="alc-bh">지금 마음이 하는 말</h2>' +
            (r.mind || []).map(function (l) { return '<p class="pt-ml">' + esc(l) + '</p>'; }).join('') +
          '</section>' +
          '<section class="alc-block">' +
            '<h2 class="alc-bh">그 꿈을 시로 옮기면 <span>' + poem.lines.length + '행</span></h2>' +
            '<p class="pt-ptitle">' + esc(poem.title) + '</p>' + poemHTML(poem) +
          '</section>';
      } else {
        body += '<section class="alc-block">' +
            '<h2 class="alc-bh">시 <span>' + poem.lines.length + '행</span></h2>' + poemHTML(poem) +
          '</section>';
      }
      body += '<div class="opc pt-today">' +
          '<p class="opc-k">오늘 할 일</p>' +
          '<p class="opc-a">' + esc(r.today) + '</p></div>' +
        '<p class="pt-done">삯은 받았다. 이 시는 네 것이다.</p>';
    } else {
      if (!dream) {
        body += '<section class="alc-block">' +
            '<h2 class="alc-bh">시 <span>' + poem.lines.length + '행 가운데 셋</span></h2>' +
            poemHTML(poem, 3) + '</section>';
      }
      body += lockHTML(r);
    }
    body += '</article>' +
      '<div class="pt-foot">' +
        '<button class="pt-again2" type="button" data-pt-restart">다시 짓기</button>' +
        '<button class="pt-dict" type="button" data-axis="dream" data-sub="dict">꿈 소재 148가지 사전</button>' +
      '</div>';
    return body;
  }

  function lockHTML(r) {
    var p = prod();
    var bars = [92, 68, 86, 54, 90, 72, 44].map(function (w) {
      return '<i style="width:' + w + '%"></i>';
    }).join('');
    return '<div class="pt-lock" data-pt-lock>' +
      '<div class="pt-ghost" aria-hidden="true">' + bars + '</div>' +
      '<p class="pt-lock-k">' + LOCK_SVG + '여기까지가 문 밖에서 보이는 것이다</p>' +
      '<p class="pt-lock-l">문 안쪽은 네가 앉아야 열린다. 아래부터는 삯을 받는다.</p>' +
      '<button class="alc-buy pt-buy" type="button" data-buy="' + PRODUCT + '">' +
        '<span class="alc-buy-tx"><b>끝까지 듣기</b>' +
          '<span>' + (r.mode === 'dream'
            ? '남은 장면 둠 · 마음의 말 · 시 ' + r.poem.lines.length + '행 · 오늘 할 일'
            : '남은 시 ' + (r.poem.lines.length - 3) + '행 · 오늘 할 일') + '</span></span>' +
        '<em>' + S.won(p.price) + '원</em></button>' +
      '<p class="pt-lock-f">한 번 내면 끝이다. 달마다 내는 게 아니다.</p>' +
    '</div>';
  }

  /* ── 붙이기 ────────────────────────────────────────────── */
  function wire(host) {
    document.title = '시인의 방 — 꿈 해몽과 시 | 별빛 서재';
    var form = host.querySelector('[data-pt-form]');
    var out = host.querySelector('[data-pt-out]');
    var wait = host.querySelector('[data-pt-wait]');
    var fail = host.querySelector('[data-pt-fail]');
    var err = host.querySelector('[data-pt-err]');
    var h1 = host.querySelector('[data-pt-h1]');
    var lead = host.querySelector('[data-pt-lead]');
    var dreamRow = host.querySelector('[data-pt-dreamrow]');

    function readInput() {
      var g = function (sel) { var el = host.querySelector(sel); return el ? el.value.trim() : ''; };
      state.input = {
        name: g('[data-pt-name]'), heart: g('[data-pt-heart]'),
        keys: g('[data-pt-keys]'), dream: g('[data-pt-dream]')
      };
      return state.input;
    }
    function paint() {
      if (!out) return;
      if (!state.result) { out.hidden = true; out.innerHTML = ''; return; }
      out.hidden = false;
      out.innerHTML = resultHTML();
    }
    function showErr(msg) {
      if (!err) return;
      if (!msg) { err.hidden = true; err.textContent = ''; return; }
      err.hidden = false; err.textContent = msg;
    }
    function scrollToOut() {
      var box = host.querySelector('[data-pt-out]');
      if (!box) return;
      var y = box.getBoundingClientRect().top + (window.pageYOffset || 0) - 52;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
    }

    function run() {
      var input = readInput();
      if (state.mode === 'dream' && !input.dream) {
        showErr('꿈 이야기를 적어라. 한 줄이면 된다.');
        var d = host.querySelector('[data-pt-dream]'); if (d) d.focus();
        return;
      }
      if (state.mode === 'heart' && !input.heart) {
        showErr('마음에 걸리는 일을 한 줄 적어라.');
        var h = host.querySelector('[data-pt-heart]'); if (h) h.focus();
        return;
      }
      showErr('');
      state.result = null;
      paint();
      if (fail) fail.hidden = true;
      if (wait) wait.hidden = false;
      var go = function () {
        var r = null;
        try { r = generate(state.mode, input); } catch (e) { r = { ok: false }; }
        if (wait) wait.hidden = true;
        if (!r || !r.ok) { if (fail) fail.hidden = false; return; }
        state.result = r;
        paint();
        scrollToOut();
      };
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(go, reduce ? 0 : 900);
    }

    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); run(); });

    [].forEach.call(host.querySelectorAll('[data-pt-mode]'), function (b) {
      b.addEventListener('click', function () {
        var m = b.getAttribute('data-pt-mode');
        if (m === state.mode) return;
        readInput();
        state.mode = m;
        state.result = null;
        [].forEach.call(host.querySelectorAll('[data-pt-mode]'), function (x) {
          var on = x.getAttribute('data-pt-mode') === m;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (h1) h1.textContent = MODES[m].h1;
        if (lead) lead.textContent = MODES[m].lead;
        if (dreamRow) dreamRow.hidden = m !== 'dream';
        if (fail) fail.hidden = true;
        showErr('');
        paint();
      });
    });

    var retry = host.querySelector('[data-pt-retry]');
    if (retry) retry.addEventListener('click', function () { run(); });

    if (out) out.addEventListener('click', function (e) {
      if (e.target.closest('[data-pt-restart]')) {
        state.result = null;
        paint();
        window.scrollTo(0, 0);
        var h = host.querySelector('[data-pt-heart]');
        if (h) { try { h.focus({ preventScroll: true }); } catch (e2) { h.focus(); } }
      }
    });

    paint();
  }

  /* ── 축 진입 ───────────────────────────────────────────── */
  function steps(sub) {
    if (sub === 'heart' || sub === 'dream') {
      if (state.mode !== sub) { state.mode = sub; state.result = null; }
    }
    return [{ id: 'poet', k: '', t: '', hideNext: true, html: formHTML(), wire: wire }];
  }

  window.POET = { steps: steps, generate: generate, state: state };
}());
