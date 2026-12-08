/* =========================================================
   별빛서재 · 시인의 방 — 바드에게 새로 짓게 하기 (2026-12-08)
   ─────────────────────────────────────────────────────────────
   정해진 시(data/poet-modes.js 조립)는 그대로 두고, 손님이 한 번 더
   누를 때만 서버(엣지펑션 supabase/functions/verse)에 부탁해 새 시를 받습니다.

   · 키는 브라우저에 없습니다. 이 파일은 함수 주소만 압니다.
   · 두 입구(꿈으로 짓기 / 마음으로 짓기) 모두 결과 화면 아래 같은 버튼이 붙습니다.
   · 기다림 → 성공(새 시) / 실패(정해진 시 그대로) / 하루 한도 초과 안내.

   ── 무료와 유료 (2026-12-08 무아 님 지시: "유료를 했을 때 다 보여주게") ──
     무료  — 시 제목과 앞 세 행까지. 정해진 시와 같은 경계입니다.
     유료  — 그 자리에서 남은 행 전부 + 해설 네 칸(가리키는 것·장면 셋·
             마음의 결·오늘 할 일)을 한 화면에 펼칩니다. 2,900원은 정해진
             시와 같은 상품(poet)이라 두 번 내지 않습니다.

   ── 결제 전에 유료 본문이 새지 않게 ──────────────────────
     · 남은 행은 DOM에 넣지 않습니다. 서버가 준 시 전문은 이 파일의
       변수(ai)에만 두고, 결제 전에는 앞 세 행만 그립니다.
     · 해설은 결제 뒤에 한 번 부릅니다(poet-comment). 결제 전에는 요청도
       보내지 않으므로 네트워크에도 유료 문장이 없습니다.
     · 시 자체는 무료 상품이라 생성 응답에 전문이 실려 옵니다(전에는 그
       전문을 그대로 다 보여 주었습니다). 이제 화면과 저장소에는 세 행만
       남기고, 나머지는 결제 때 같은 시를 그대로 이어 그립니다.

   붙이는 곳
     index.html 에서 js/poet.js 뒤, js/shell.js 앞에 한 줄.
     로컬 검증에서는 미리보기 HTML 이 window.POET_AI_URL 을 먼저 심습니다.
   ========================================================= */
(function () {
  'use strict';

  /* ── 배포 후 바꾸는 한 줄 ─────────────────────────────────
     supabase functions deploy verse 를 하면 나오는 주소입니다.           */
  var ENDPOINT = 'https://ggzfoswcxqqxyyfvjzam.supabase.co/functions/v1/verse';

  var S = window.SL || {};
  var TIMEOUT = 30000;
  var FREE_LINES = 3;            /* 무료로 보이는 시 행 수 — 정해진 시와 같습니다 */
  var CACHE_KEY = 'starlit.poetcomment';
  var CACHE_MAX = 6;             /* 기기에 남기는 해설 수 (한도 아끼기) */

  var busy = false;

  /* 이 시 — 전문은 여기에만 둡니다(DOM·localStorage에 남기지 않습니다) */
  var ai = null;                 /* 서버가 준 시 결과 */
  var aiMeta = null;             /* 어느 입구로 무엇을 적었는지 */
  var cmt = null;                /* 이 시의 해설 */
  var cmtKey = '';
  var cmtBusy = false;
  var cmtErr = '';

  /* ── 기다림 — 바드가 류트를 켜는 방 그림 ─────────────────
     시를 짓는 5~11초 동안, 방 그림 한 장 위에서 바드의 흥얼거림이
     한 줄씩 바뀝니다. 소리는 없습니다(시각 연출만). 그림은 입구 화면과
     같은 static/rooms/dream.jpg 하나뿐이고, 새로 그리지 않습니다.
     해설을 읽는 동안에도 같은 그림을 씁니다. */
  var HUMS = [
    '바드가 류트를 고른다…',
    '줄을 손끝으로 훑는다…',
    '한 줄을 흥얼거린다…',
    '먹줄을 매만진다…'
  ];
  var HUM_EVERY = 1900;

  function url() {
    if (window.POET_AI_URL) return String(window.POET_AI_URL);
    return ENDPOINT && ENDPOINT.indexOf('<project-ref>') < 0 ? ENDPOINT : '';
  }
  function esc(s) {
    if (S.esc) return S.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function todayStr() {
    var d = (S.kstNow ? S.kstNow() : new Date());
    var p = S.pad || function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '. ' + p(d.getMonth() + 1) + '. ' + p(d.getDate()) + '.';
  }
  function prod() {
    var list = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === 'poet') return list[i];
    return { id: 'poet', ko: '시 한 편', sub: '바드가 꿈과 마음으로 짓는 시', price: 2900 };
  }
  function won(n) { return S.won ? S.won(n) : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* 결제는 정해진 시와 같은 상품입니다 — 한 번 내면 이 방의 두 결과가 함께 열립니다. */
  function isPaid() {
    if (!window.PAYWALL_ON) return true;
    return !!(window.PAYWALL && window.PAYWALL.has && window.PAYWALL.has('poet'));
  }

  /* ── 상태 값 ──────────────────────────────────────────── */
  function stateOf() {
    var P = window.POET && window.POET.state;
    if (!P) return null;
    return { mode: P.mode === 'dream' ? 'dream' : 'heart', input: P.input || {} };
  }

  /* ── 버튼 붙이기 ──────────────────────────────────────── */
  var AI_BTN =
    '<button class="pt-ai" type="button" data-pt-ai>' +
      '<span class="pt-ai-k">무료</span>' +
      '<span class="pt-ai-t"><b>바드에게 새로 짓게 하기</b>' +
        '<i>지금 시는 그대로 두고, 적은 이야기로 한 편 더</i></span>' +
    '</button>';

  function ensureButton() {
    var out = document.querySelector('[data-pt-out]');
    /* AI 시가 화면에서 사라지면(다른 방으로 나감·다시 짓기) 입력 화면을 되돌립니다 */
    if (!out || !out.querySelector('[data-pt-ai-sheet]')) document.body.classList.remove('pt-ai-open');
    /* 기다림 그림도 같은 방식으로 — 화면에서 사라지면 흥얼거림을 멈춥니다 */
    if (!out || !out.querySelector('[data-pt-ai-stage]')) { stopHum(); document.body.classList.remove('pt-ai-wait'); }
    if (!out || out.hidden) return;
    if (out.querySelector('.pt-ai-wrap')) return;
    var foot = out.querySelector('.pt-foot');
    if (!foot) return;
    var wrap = document.createElement('div');
    wrap.className = 'pt-ai-wrap';
    wrap.innerHTML = AI_BTN +
      '<p class="pt-ai-note">누르면 적은 글과 지은 시가 바드의 서버(구글 제미나이)로 오간다. 누르기 전에는 이 기기 밖으로 나가지 않는다.</p>' +
      '<p class="pt-ai-status" data-pt-ai-status role="status" aria-live="polite" hidden></p>';
    foot.parentNode.insertBefore(wrap, foot);
  }

  var mo = new MutationObserver(function () { ensureButton(); });
  function boot() {
    mo.observe(document.body, { childList: true, subtree: true });
    ensureButton();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* ── 부르기 ───────────────────────────────────────────── */
  function post(body) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, TIMEOUT) : null;
    return fetch(url(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl ? ctl.signal : undefined
    }).then(function (res) {
      return res.json();
    }).then(function (data) {
      if (timer) clearTimeout(timer);
      return data || { ok: false, code: 'empty' };
    }, function (err) {
      if (timer) clearTimeout(timer);
      return { ok: false, code: err && err.name === 'AbortError' ? 'timeout' : 'network' };
    });
  }

  function callPoem(st) {
    return post({
      mode: st.mode,
      name: String(st.input.name || ''),
      dream: String(st.input.dream || ''),
      heart: String(st.input.heart || ''),
      keys: String(st.input.keys || '')
    });
  }

  function callComment() {
    if (!ai || !aiMeta) return null;
    var poem = ai.poem || { title: '', lines: [] };
    return post({
      mode: 'poet-comment',
      sub: aiMeta.mode,
      name: String(aiMeta.input.name || ''),
      dream: String(aiMeta.input.dream || ''),
      heart: String(aiMeta.input.heart || ''),
      keys: String(aiMeta.input.keys || ''),
      poem: { title: poem.title || '', lines: (poem.lines || []).slice(0, 20) }
    });
  }

  /* ── 해설 캐시 (같은 시·같은 입력이면 다시 부르지 않습니다) ── */
  function hashStr(s) {
    var h = 2166136261, t = String(s || '');
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function readCache() {
    try { var v = localStorage.getItem(CACHE_KEY); var o = v ? JSON.parse(v) : {}; return o && typeof o === 'object' ? o : {}; }
    catch (e) { return {}; }
  }
  function writeCache(o) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(o)); } catch (e) {} }
  function keyOf() {
    if (!ai || !aiMeta) return '';
    var poem = ai.poem || {};
    return 'p' + hashStr([
      aiMeta.mode, aiMeta.input.name, aiMeta.input.dream, aiMeta.input.heart, aiMeta.input.keys,
      poem.title || '', (poem.lines || []).join('\n')
    ].join('|'));
  }
  function cacheGet(k) {
    if (!k) return null;
    var hit = readCache()[k];
    return hit && hit.comment && hit.comment.summary ? hit.comment : null;
  }
  function cachePut(k, c) {
    if (!k || !c) return;
    var o = readCache();
    o[k] = { comment: c, at: Date.now() };
    var keys = Object.keys(o).sort(function (a, b) { return (o[b].at || 0) - (o[a].at || 0); });
    for (var i = CACHE_MAX; i < keys.length; i++) delete o[keys[i]];
    writeCache(o);
  }

  /* ── 새 시 한 장 ──────────────────────────────────────── */
  function poemBlockHTML(r, paid) {
    var poem = r.poem || { title: '', lines: [] };
    var lines = poem.lines || [];
    var n = lines.length;
    var show = paid ? n : Math.min(FREE_LINES, n);
    var label = paid ? n + '행' : n + '행 가운데 셋';
    return '<h2 class="alc-bh">' + esc(poem.title || '제목 없음') + ' <span>' + label + '</span></h2>' +
      '<div class="pt-poem pt-ai-poem" data-pt-ai-lines>' +
        lines.slice(0, show).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
      '</div>';
  }

  /* 잠금 — 정해진 시(js/poet.js lockHTML)와 같은 모양·같은 상품 */
  var LOCK_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
    '<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<rect x="4.5" y="11" width="15" height="10" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

  function lockHTML(r) {
    var p = prod();
    var n = (r.poem && r.poem.lines.length) || 0;
    var rest = n > FREE_LINES ? n - FREE_LINES : 0;
    var what = (r.mode === 'dream' ? '꿈이 가리키는 것' : '마음이 가리키는 것') +
      ' · 장면 셋 · 마음의 결 · 남은 시 ' + rest + '행 · 오늘 할 일';
    var bars = [92, 68, 86, 54, 90, 72, 44].map(function (w) {
      return '<i style="width:' + w + '%"></i>';
    }).join('');
    return '<div class="pt-lock" data-pt-lock>' +
      '<div class="pt-ghost" aria-hidden="true">' + bars + '</div>' +
      '<p class="pt-lock-k">' + LOCK_SVG + '여기까지가 문 밖에서 보이는 것이다</p>' +
      '<p class="pt-lock-l">문 안쪽은 네가 앉아야 열린다. 아래부터는 삯을 받는다.</p>' +
      '<button class="alc-buy pt-buy" type="button" data-buy="' + p.id + '">' +
        '<span class="alc-buy-tx"><b>끝까지 듣기</b><span>' + esc(what) + '</span></span>' +
        '<em>' + won(p.price) + '원</em></button>' +
      '<p class="pt-lock-f">한 번 내면 끝이다. 달마다 내는 게 아니다.</p>' +
    '</div>';
  }

  function scenesHTML(list) {
    return '<ol class="pt-scenes">' + (list || []).map(function (s) {
      return '<li><b>' + esc(s.name) + '</b><p><em>뜻</em>' + esc(s.mean) + '</p></li>';
    }).join('') + '</ol>';
  }

  /* 유료 본문 — 남은 행(시 칸에서) 위에 해설 네 칸과 오늘 할 일 */
  function commentHTML(r) {
    var dream = r.mode === 'dream';
    var head = dream ? '이 꿈이 가리키는 것' : '이 마음이 가리키는 것';
    var sceneHead = dream ? '꿈에 남은 장면' : '시에 남은 장면';
    var today = String(r.today || cmt.today || '');
    return '<section class="alc-block">' +
        '<h2 class="alc-bh">' + esc(head) + ' <span>3~4문장</span></h2>' +
        '<p class="pt-ai-read">' + esc(cmt.summary) + '</p></section>' +
      '<section class="alc-block">' +
        '<h2 class="alc-bh">' + esc(sceneHead) + ' <span>셋</span></h2>' + scenesHTML(cmt.scenes) + '</section>' +
      '<section class="alc-block">' +
        '<h2 class="alc-bh">마음의 결 <span>한 단락</span></h2>' +
        '<p class="pt-lean">' + esc(cmt.mind) + '</p></section>' +
      (today ? '<div class="opc pt-today"><p class="opc-k">오늘 할 일</p><p class="opc-a">' + esc(today) + '</p></div>' : '') +
      '<p class="pt-done">삯은 받았다. 이 시는 네 것이다.</p>';
  }

  function failHTML() {
    var msg = cmtErr === 'quota'
      ? '오늘 바드가 읽어 줄 수 있는 해설이 다 떨어졌다. 정해진 시에는 풀이가 붙어 있으니 그것을 보아라.'
      : cmtErr === 'timeout'
      ? '바드가 대답이 없다. 정해진 시에는 풀이가 붙어 있으니 그것을 보아라.'
      : cmtErr === 'offline'
      ? '바드의 서버가 아직 붙지 않았다. 정해진 시에는 풀이가 붙어 있으니 그것을 보아라.'
      : '바드가 이 시의 풀이를 읽지 못했다. 정해진 시에는 풀이가 붙어 있으니 그것을 보아라.';
    return '<div class="pt-ai-fail" data-pt-ai-fail>' +
      '<p class="pt-ai-fail-t">' + esc(msg) + '</p>' +
      '<button class="pt-ai-retry" type="button" data-pt-ai-retry>한 번 더 청하기</button>' +
    '</div>';
  }

  function paidSlotHTML(r) {
    if (cmt) return commentHTML(r);
    if (cmtBusy) return '<p class="pt-ai-hold">바드가 이 시를 다시 읽는 중이다…</p>';
    if (cmtErr) return failHTML();
    return '<p class="pt-ai-hold">바드가 이 시를 다시 읽는 중이다…</p>';
  }

  function sheetHTML(r) {
    var poem = r.poem || { title: '', lines: [] };
    var lines = poem.lines || [];
    var paid = isPaid();
    var kick = r.mode === 'dream' ? '시인의 방 · 바드 — 꿈으로 지은 시' : '시인의 방 · 바드 — 마음으로 지은 시';
    var head = r.mode === 'dream' ? '적은 꿈으로 시를 지었다' : '적은 마음으로 시를 지었다';
    return '<article class="alc-sheet pt-sheet pt-ai-sheet" data-pt-ai-sheet>' +
      '<header class="alc-head">' +
        '<p class="alc-kicker">' + esc(kick) + '</p>' +
        '<h1 class="alc-h1">' + esc(head) + '</h1>' +
        '<p class="alc-stamp">' + esc(todayStr() + ' · 시 ' + lines.length + '행') + '</p>' +
      '</header>' +
      '<section class="alc-block" data-pt-ai-poemblock>' + poemBlockHTML(r, paid) + '</section>' +
      '<div class="pt-ai-paid" data-pt-ai-paid>' + (paid ? paidSlotHTML(r) : lockHTML(r)) + '</div>' +
      '<div class="pt-ai-tools">' +
        '<button class="pt-ai-back" type="button" data-pt-ai-back>정해진 시로 돌아가기</button>' +
      '</div>' +
    '</article>';
  }

  /* 잠금이 열렸을 때 — 같은 자리에서 시 전문과 해설을 함께 그립니다 */
  function paintPaid() {
    var sheet = document.querySelector('[data-pt-ai-sheet]');
    if (!sheet || !ai) return;
    var block = sheet.querySelector('[data-pt-ai-poemblock]');
    if (block) block.innerHTML = poemBlockHTML(ai, true);
    var slot = sheet.querySelector('[data-pt-ai-paid]');
    if (slot) slot.innerHTML = paidSlotHTML(ai);
  }

  function clearSheet() {
    var out = document.querySelector('[data-pt-out]');
    if (out) {
      var sheet = out.querySelector('[data-pt-ai-sheet]');
      if (sheet) sheet.parentNode.removeChild(sheet);
      out.classList.remove('pt-ai-open');
    }
    document.body.classList.remove('pt-ai-open');
    ai = null; aiMeta = null; cmt = null; cmtKey = ''; cmtBusy = false; cmtErr = '';
  }

  function status(msg, kind) {
    var el = document.querySelector('[data-pt-ai-status]');
    if (!el) return;
    if (!msg) { el.hidden = true; el.textContent = ''; el.className = 'pt-ai-status'; return; }
    el.hidden = false;
    el.textContent = msg;
    el.className = 'pt-ai-status' + (kind ? ' is-' + kind : '');
  }

  function setBusy(on, label) {
    busy = on;
    var b = document.querySelector('[data-pt-ai]');
    if (!b) return;
    b.disabled = on;
    b.classList.toggle('is-busy', on);
    var t = b.querySelector('.pt-ai-t b');
    if (t) t.textContent = on ? (label || '바드가 새로 짓는 중이다…') : '바드에게 새로 짓게 하기';
  }

  function scrollTo(el) {
    if (!el) return;
    var y = el.getBoundingClientRect().top + (window.pageYOffset || 0) - 56;
    try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
  }

  /* ── 기다림 그림 — 붙이고 걷고, 흥얼거림 돌리기 ─────────── */
  var humTimer = null, humIdx = 0;

  function stopHum() {
    if (humTimer) { clearInterval(humTimer); humTimer = null; }
  }

  function stageHTML() {
    return '<div class="pt-ai-stage" data-pt-ai-stage aria-busy="true">' +
      '<figure class="pt-ai-stage-art">' +
        '<img src="static/rooms/dream.jpg" width="709" height="1536" alt="시인의 방 — 깃털 모자를 쓴 바드가 무대 난간 앞에서 류트를 켜고 있다" decoding="async">' +
      '</figure>' +
      '<div class="pt-ai-stage-cap">' +
        '<p class="pt-ai-stage-k">시인의 방 · 바드</p>' +
        '<p class="pt-ai-stage-sr" role="status" aria-live="polite">바드가 류트를 켜며 새 시를 짓는 중이다.</p>' +
        '<p class="pt-ai-stage-line" data-pt-ai-line aria-hidden="true">' + esc(HUMS[0]) + '</p>' +
        '<span class="pt-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<p class="pt-ai-stage-sub">류트 소리를 기다려라. 적은 글은 이 기기에 그대로 있다.</p>' +
      '</div>' +
    '</div>';
  }

  function hideStage() {
    stopHum();
    document.body.classList.remove('pt-ai-wait');
    var st = document.querySelector('[data-pt-ai-stage]');
    if (st && st.parentNode) st.parentNode.removeChild(st);
  }

  function showStage() {
    var out = document.querySelector('[data-pt-out]');
    if (!out) return;
    hideStage();
    out.insertAdjacentHTML('afterbegin', stageHTML());
    document.body.classList.add('pt-ai-wait');
    humIdx = 0;
    var line = out.querySelector('[data-pt-ai-line]');
    if (line) line.textContent = HUMS[0];
    humTimer = setInterval(function () {
      var el = document.querySelector('[data-pt-ai-line]');
      if (!el) { stopHum(); return; }
      el.classList.add('is-out');
      setTimeout(function () {
        var el2 = document.querySelector('[data-pt-ai-line]');
        if (!el2) return;
        humIdx = (humIdx + 1) % HUMS.length;
        el2.textContent = HUMS[humIdx];
        el2.classList.remove('is-out');
      }, 280);
    }, HUM_EVERY);
    scrollTo(out.querySelector('[data-pt-ai-stage]'));
  }

  /* ── 시 짓기 ──────────────────────────────────────────── */
  function run() {
    if (busy) return;
    var st = stateOf();
    if (!st) return;
    if (!url()) {
      status('아직 바드의 서버가 붙지 않았다. 지금은 정해진 시로만 짓는다.', 'warn');
      return;
    }
    if (st.mode === 'dream' && !String(st.input.dream || '').trim()) {
      status('꿈 이야기를 먼저 적어라.', 'warn'); return;
    }
    if (st.mode === 'heart' && !String(st.input.heart || '').trim()) {
      status('마음에 걸리는 일을 먼저 적어라.', 'warn'); return;
    }
    var out = document.querySelector('[data-pt-out]');
    if (!out) return;

    clearSheet();
    showStage();
    setBusy(true);
    status('');

    var meta = {
      mode: st.mode,
      input: {
        name: String(st.input.name || ''), dream: String(st.input.dream || ''),
        heart: String(st.input.heart || ''), keys: String(st.input.keys || '')
      }
    };

    callPoem(st).then(function (r) {
      hideStage();
      setBusy(false);
      /* 기다리는 사이 방을 나갔으면 화면에 아무것도 그리지 않는다 */
      if (out.isConnected === false) return;
      if (r && r.ok && r.poem && r.poem.lines && r.poem.lines.length) {
        ai = r;
        aiMeta = meta;
        cmt = null; cmtKey = ''; cmtErr = '';
        out.classList.add('pt-ai-open');
        document.body.classList.add('pt-ai-open');
        out.insertAdjacentHTML('beforeend', sheetHTML(r));
        status('');
        scrollTo(out.querySelector('[data-pt-ai-sheet]'));
        /* 이미 이 방의 삯을 낸 손님이면 시 전문과 해설을 바로 펼친다 */
        if (isPaid()) unlockRun();
        return;
      }
      /* 실패 — 정해진 시를 그대로 둔다 */
      if (r && r.code === 'quota') {
        status('오늘 바드가 지을 수 있는 시가 다 떨어졌다. 내일 다시 오너라.', 'warn');
      } else if (r && r.code === 'timeout') {
        status('바드가 대답이 없다. 잠시 뒤 다시 눌러라. 지금 시는 그대로 있다.', 'warn');
      } else if (r && r.code === 'no_input') {
        status('적은 글이 비어 있다. 한 줄만 적고 다시 눌러라.', 'warn');
      } else {
        status('시가 서지 않았다. 지금 시는 그대로 있으니 그것을 보아라.', 'warn');
      }
    });
  }

  /* ── 해설 읽기 (결제 뒤 한 번) ─────────────────────────────
     같은 시·같은 입력은 기기에 남긴 해설을 그대로 씁니다. */
  function unlockRun() {
    if (!ai || !aiMeta || cmtBusy) return;
    if (!isPaid()) return;
    var key = keyOf();
    if (cmt && cmtKey === key) { paintPaid(); return; }
    var hit = cacheGet(key);
    if (hit) {
      cmt = hit; cmtKey = key; cmtErr = '';
      paintPaid();
      return;
    }
    if (!url()) {
      cmt = null; cmtKey = ''; cmtErr = 'offline';
      paintPaid();
      return;
    }
    cmtBusy = true;
    cmtErr = '';
    paintPaid();
    showStage();
    callComment().then(function (res) {
      hideStage();
      cmtBusy = false;
      /* 읽는 사이 방을 나갔으면 아무것도 그리지 않는다 */
      if (!document.querySelector('[data-pt-ai-sheet]')) return;
      if (res && res.ok && res.comment && res.comment.summary) {
        cmt = res.comment;
        cmtKey = key;
        cmtErr = '';
        cachePut(key, cmt);
      } else {
        cmt = null; cmtKey = '';
        cmtErr = (res && res.code) || 'unknown';
      }
      paintPaid();
    });
  }

  /* ── 누름 처리 (결과 화면은 다시 그려지므로 위임) ──────── */
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;

    var again = e.target.closest('[data-pt-ai]');
    if (again) { run(); return; }

    /* 결제 — 이 방(poet)은 정해진 시와 같은 상품입니다.
       AI 시 화면이 열려 있으면 여기서 받아 flow 의 화면 갈아엎기를 막습니다. */
    var buy = e.target.closest('[data-buy]');
    if (buy && buy.getAttribute('data-buy') === 'poet' && document.querySelector('[data-pt-ai-sheet]')) {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      if (isPaid()) { unlockRun(); return; }
      if (window.PAYWALL && window.PAYWALL.open) window.PAYWALL.open('poet');
      return;
    }

    var retry = e.target.closest('[data-pt-ai-retry]');
    if (retry) {
      var k = keyOf();
      var hit = cacheGet(k);
      if (hit) { cmt = hit; cmtKey = k; cmtErr = ''; paintPaid(); return; }
      cmt = null; cmtKey = ''; cmtErr = '';
      unlockRun();
      return;
    }

    var back = e.target.closest('[data-pt-ai-back]');
    if (back) {
      var paid = isPaid();
      clearSheet();
      status('');
      /* 삯을 낸 손님이면 정해진 시도 그 자리에서 열린 모습으로 다시 그립니다 */
      if (paid && window.PAYWALL) {
        document.dispatchEvent(new CustomEvent('starlit:unlock', { detail: { product: 'poet' } }));
        return;
      }
      var out = document.querySelector('[data-pt-out]');
      if (out) scrollTo(out.querySelector('.pt-sheet'));
      return;
    }
  });

  /* 결제가 끝나면 이 시 화면을 지우지 말고 그 자리에서 펼칩니다.
     (flow 는 이 신호를 받으면 화면을 다시 그립니다 — 여기서 먼저 받아 막습니다) */
  document.addEventListener('starlit:unlock', function (e) {
    if (!e.detail || e.detail.product !== 'poet') return;
    if (!ai || !document.querySelector('[data-pt-ai-sheet]')) return;
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    unlockRun();
  });

  window.POET_AI = {
    url: url,
    run: run,
    unlock: unlockRun,
    state: function () { return { busy: busy, ready: !!url(), paid: isPaid(), comment: !!cmt, loading: cmtBusy }; }
  };
}());
