/* =========================================================
   별빛서재 · 시인의 방 — 바드에게 새로 짓게 하기 (2026-12-11 말투·골격 개편)
   ─────────────────────────────────────────────────────────────
   정해진 시(js/poet.js)는 그대로 두고, 손님이 한 번 더 누를 때만
   서버(엣지펑션 supabase/functions/verse)에 부탁해 새 시를 받습니다.

   · 키는 브라우저에 없습니다. 이 파일은 함수 주소만 압니다.
   · 말투 — 정본 work/guides/별빛서재-문지기-말투-정본-20261211.md 5장(바드).
     화면에 보이는 문구도 느린 해요체입니다.
   · 골격 — 방 이름 → 이번 회차 제목 → 핵심 한 줄 → 본문 한 덩어리 →
     오늘 해 볼 한 가지 → 다음에 볼 것 → 용어 → 출처.
     정해진 시(js/poet.js)와 같은 순서, 같은 자리입니다.

   ── 무료와 유료 ──────────────────────────────────────────
     무료 — 시 제목과 앞 세 행까지. 시 몫의 경계는 정해진 시와 같습니다.
     유료 — 시 전문(12행) + 해설 네 칸을 그 자리에서 펼칩니다.
     2,900원은 정해진 시와 같은 상품(poet)이라 두 번 내지 않습니다.

   ── 결제 전에 유료 본문이 새지 않게 ──────────────────────
     · 남은 행은 DOM에 넣지 않습니다. 서버가 준 시 전문은 이 파일의
       변수(ai)에만 두고, 결제 전에는 앞 세 행만 그립니다.
     · 해설은 결제 뒤에 한 번 부릅니다(poet-comment). 결제 전에는 요청도
       보내지 않으므로 네트워크에도 유료 문장이 없습니다.

   ── 실패 ────────────────────────────────────────────────
     서버가 막혀도 빈 화면을 두지 않습니다. 이 기기에서 지은 정해진 시가
     그 자리에 그대로 남고, 한 줄 안내만 세웁니다.

   붙이는 곳
     index.html 에서 js/poet.js 뒤, js/shell.js 앞에 한 줄.
   ========================================================= */
(function () {
  'use strict';

  /* ── 배포 후 바꾸는 한 줄 ───────────────────────────────── */
  var ENDPOINT = 'https://ggzfoswcxqqxyyfvjzam.supabase.co/functions/v1/verse';

  var S = window.SL || {};
  var TIMEOUT = 30000;
  var FREE_LINES = 3;            /* 무료로 보이는 시 행 수 — 정해진 시와 같은 경계 */
  var CACHE_KEY = 'starlit.poetcomment';
  var CACHE_MAX = 6;

  var busy = false;
  var ai = null;                 /* 서버가 준 시 결과 — 전문은 여기에만 둡니다 */
  var aiMeta = null;
  var cmt = null;
  var cmtKey = '';
  var cmtBusy = false;
  var cmtErr = '';

  /* ── 기다림 — 바드가 류트를 켜는 방 그림 ───────────────── */
  var HUMS = [
    '바드가 류트를 고르고 있어요…',
    '줄을 손끝으로 훑고 있어요…',
    '한 줄을 흥얼거리고 있어요…',
    '먹줄을 매만지고 있어요…'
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

  function isPaid() {
    if (!window.PAYWALL_ON) return true;
    return !!(window.PAYWALL && window.PAYWALL.has && window.PAYWALL.has('poet'));
  }

  function stateOf() {
    var P = window.POET && window.POET.state;
    if (!P) return null;
    return { mode: P.mode === 'dream' ? 'dream' : 'heart', input: P.input || {} };
  }

  /* ── 버튼 붙이기 ──────────────────────────────────────── */
  var AI_BTN =
    '<button class="pt-ai" type="button" data-pt-ai>' +
      '<span class="pt-ai-k">한 편 더</span>' +
      '<span class="pt-ai-t"><b>바드에게 새로 짓게 하기</b>' +
        '<i>지금 시는 그대로 두고, 적은 이야기로 한 편 더 지어요</i></span>' +
    '</button>';

  function ensureButton() {
    var out = document.querySelector('[data-pt-out]');
    if (!out || !out.querySelector('[data-pt-ai-sheet]')) document.body.classList.remove('pt-ai-open');
    if (!out || !out.querySelector('[data-pt-ai-stage]')) { stopHum(); document.body.classList.remove('pt-ai-wait'); }
    if (!out || out.hidden) return;
    if (out.querySelector('.pt-ai-wrap')) return;
    var foot = out.querySelector('.pt-foot');
    if (!foot) return;
    var wrap = document.createElement('div');
    wrap.className = 'pt-ai-wrap';
    wrap.innerHTML = AI_BTN +
      '<p class="pt-ai-note">누르면 적은 글과 지은 시가 바드의 서버(구글 제미나이)로 오가요. 누르기 전에는 이 기기 밖으로 나가지 않아요.</p>' +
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

  /* ── 해설 캐시 ────────────────────────────────────────── */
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

  /* ── 문장 자르기 — 무료는 문장 단위로, 코드에서 ──────────
     lookbehind 없이 자릅니다(iOS 사파리 옛 버전에서도 돕니다). */
  function sentences(text) {
    var m = String(text || '').replace(/\s+/g, ' ').trim().match(/[^.!?。]+[.!?。]?/g) || [];
    return m.map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 0; });
  }
  function firstSentences(text, n) {
    return sentences(text).slice(0, n).join(' ');
  }

  /* ── 새 시 한 장 ──────────────────────────────────────── */
  function poemBlockHTML(r, paid) {
    var poem = r.poem || { title: '', lines: [] };
    var lines = poem.lines || [];
    var n = lines.length;
    var show = paid ? n : Math.min(FREE_LINES, n);
    var label = paid ? n + '행' : n + '행 가운데 셋';
    var head = r.mode === 'dream' ? '적은 꿈으로 지은 시' : '적은 마음으로 지은 시';
    return '<h2 class="alc-bh">' + esc(head) + ' <span>' + label + '</span></h2>' +
      '<div class="pt-poem pt-ai-poem" data-pt-ai-lines>' +
        lines.slice(0, show).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
      '</div>';
  }

  /* 잠금 — 정해진 시(js/poet.js cutHTML)와 같은 모양·같은 상품 */
  var LOCK_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
    '<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<rect x="4.5" y="11" width="15" height="10" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

  function lockHTML(r) {
    var p = prod();
    var n = (r.poem && r.poem.lines.length) || 0;
    var rest = n > FREE_LINES ? n - FREE_LINES : 0;
    var what = (rest ? '남은 시 ' + rest + '행 · ' : '') + '해설 네 칸 · 오늘 해 볼 한 가지';
    return '<div class="pt-cut" data-pt-lock>' +
      '<p class="pt-cut-k">' + LOCK_SVG + '여기까지가 무료로 보이는 세 행이에요</p>' +
      '<p class="pt-cut-l">문 안쪽은 손님이 앉아야 열려요. 아래부터는 삯을 받아요.</p>' +
      '<button class="pt-cut-b" type="button" data-buy="' + p.id + '">' +
        '<span class="pt-cut-t"><b>이어서 듣기</b><em>' + esc(what) + '</em></span>' +
        '<span class="pt-cut-w">' + won(p.price) + '원</span></button>' +
      '<p class="pt-cut-f">한 번 내면 끝이에요. 달마다 내는 게 아니에요.</p>' +
    '</div>';
  }

  function scenesHTML(list) {
    return '<ol class="pt-scenes">' + (list || []).map(function (s) {
      return '<li><b>' + esc(s.name) + '</b>' +
        (s.mean ? '<p>' + esc(s.mean) + '</p>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  function glossHTML(dream) {
    var rows = dream ? [
      ['장면', '꿈에서 고른 사물 셋이에요. 시에서 한 연이 돼요.'],
      ['풀이', '시를 설명하는 문장들이에요. 시와 따로 써요.'],
      ['새로 짓기', '바드가 적은 글로 한 편 더 짓는 일이에요. 서버로 글이 오가요.']
    ] : [
      ['마음의 낱말', '적어 준 한 줄에서 시가 골라 안은 낱말이에요.'],
      ['풀이', '시를 설명하는 문장들이에요. 시와 따로 써요.'],
      ['새로 짓기', '바드가 적은 글로 한 편 더 짓는 일이에요. 서버로 글이 오가요.']
    ];
    return '<div class="pt-gloss"><p class="pt-gloss-k">이 화면에 나온 말</p>' +
      rows.map(function (g) {
        return '<p class="pt-gloss-r"><b>' + esc(g[0]) + '</b> ' + esc(g[1]) + '</p>';
      }).join('') + '</div>';
  }

  /* ── 유료 본문 — 핵심 한 줄은 제목 아래, 나머지는 시 뒤에 ── */
  function keyHTML() {
    if (!cmt) return '';
    var ss = sentences(String(cmt.summary || ''));
    return ss.length ? '<p class="pt-concl">' + esc(ss[0]) + '</p>' : '';
  }
  function bodyHTML(r) {
    var dream = r.mode === 'dream';
    var sum = String(cmt.summary || '');
    var ss = sentences(sum);
    var rest = ss.slice(1).join(' ');
    var head = dream ? '이 꿈이 가리키는 것' : '이 마음이 가리키는 것';
    var sceneHead = dream ? '꿈에 남은 장면' : '시에 남은 장면';
    var today = String(r.today || cmt.today || '');
    var out = '';
    if (rest) {
      out += '<section class="alc-block">' +
        '<h2 class="alc-bh">' + esc(head) + ' <span>풀이</span></h2>' +
        '<p class="pt-read">' + esc(rest) + '</p></section>';
    }
    if (cmt.scenes && cmt.scenes.length) {
      out += '<section class="alc-block">' +
        '<h2 class="alc-bh">' + esc(sceneHead) + ' <span>' +
          (cmt.scenes.length === 1 ? '하나' : cmt.scenes.length === 2 ? '둘' : '셋') + '</span></h2>' +
        scenesHTML(cmt.scenes) +
        '<p class="pt-src">장면 · 적어 준 글과 꿈 소재 148가지에서</p></section>';
    }
    if (cmt.mind) {
      out += '<section class="alc-block">' +
        '<h2 class="alc-bh">마음의 결 <span>한 단락</span></h2>' +
        '<p class="pt-read">' + esc(cmt.mind) + '</p>' +
        '<p class="pt-src">풀이 · 바드가 씀 — 시를 다시 짓지 않고 읽음</p></section>';
    }
    if (today) out += '<div class="opc pt-today">' +
      '<p class="opc-k">오늘 해 볼 한 가지</p>' +
      '<p class="opc-a">' + esc(today) + '</p></div>';
    out += '<p class="pt-done">삯은 받았어요. 이 시는 이제 여기 남아 있어요.</p>';
    return out;
  }

  function nextHTML(r) {
    var dream = r.mode === 'dream';
    return '<p class="pt-next">다음에 볼 것 — ' +
      (dream ? '<a href="#/dream/dict">꿈 소재 148가지 사전</a>에서 장면 찾아보기 · ' : '') +
      (dream ? '<a href="#/dream/heart">마음으로 짓기</a>' : '<a href="#/dream/dream">꿈으로 짓기</a>') + '</p>';
  }

  function failHTML() {
    var msg = cmtErr === 'quota'
      ? '오늘 바드가 읽어 줄 수 있는 해설이 다 떨어졌어요. 정해진 시에는 풀이가 붙어 있으니 그것을 보세요.'
      : cmtErr === 'timeout'
      ? '바드가 대답이 없어요. 정해진 시에는 풀이가 붙어 있으니 그것을 보세요.'
      : cmtErr === 'offline'
      ? '바드의 서버가 아직 붙지 않았어요. 정해진 시에는 풀이가 붙어 있으니 그것을 보세요.'
      : '바드가 이 시의 풀이를 읽지 못했어요. 정해진 시에는 풀이가 붙어 있으니 그것을 보세요.';
    return '<div class="pt-ai-fail" data-pt-ai-fail>' +
      '<p class="pt-ai-fail-t">' + esc(msg) + '</p>' +
      '<button class="pt-ai-retry" type="button" data-pt-ai-retry>한 번 더 청하기</button>' +
    '</div>';
  }

  function paidSlotHTML(r) {
    if (cmt) return bodyHTML(r) + nextHTML(r) + glossHTML(r.mode === 'dream') +
      '<p class="pt-src pt-src-foot">시와 풀이는 바드가 씀 — 장면은 꿈 소재 148가지에서 고름</p>';
    if (cmtErr) return failHTML();
    return '<p class="pt-ai-hold">바드가 이 시를 다시 읽고 있어요…</p>';
  }

  function sheetHTML(r) {
    var poem = r.poem || { title: '', lines: [] };
    var lines = poem.lines || [];
    var paid = isPaid();
    var kick = '시인의 방 · 바드';
    var head = poem.title || (r.mode === 'dream' ? '적은 꿈으로 지은 시' : '적은 마음으로 지은 시');
    return '<article class="alc-sheet pt-sheet pt-ai-sheet" data-pt-ai-sheet>' +
      '<header class="alc-head">' +
        '<p class="alc-kicker">' + esc(kick) + '</p>' +
        '<h1 class="alc-h1">' + esc(head) + '</h1>' +
        '<p class="alc-stamp">' + esc(todayStr() + ' · 바드가 새로 지은 시 · ' + lines.length + '행') + '</p>' +
      '</header>' +
      '<div data-pt-ai-key>' + (paid ? keyHTML() : '') + '</div>' +
      '<section class="alc-block" data-pt-ai-poemblock>' + poemBlockHTML(r, paid) +
        '<p class="pt-src">시 · 바드가 씀 — 적어 준 글에서 새로 지음</p></section>' +
      '<div class="pt-ai-paid" data-pt-ai-paid>' + (paid ? paidSlotHTML(r) : lockHTML(r)) + '</div>' +
      '<div class="pt-ai-tools">' +
        '<button class="pt-ai-back" type="button" data-pt-ai-back>정해진 시로 돌아가기</button>' +
      '</div>' +
    '</article>';
  }

  function paintPaid() {
    var sheet = document.querySelector('[data-pt-ai-sheet]');
    if (!sheet || !ai) return;
    var key = sheet.querySelector('[data-pt-ai-key]');
    if (key) key.innerHTML = keyHTML();
    var block = sheet.querySelector('[data-pt-ai-poemblock]');
    if (block) block.innerHTML = poemBlockHTML(ai, true) +
      '<p class="pt-src">시 · 바드가 씀 — 적어 준 글에서 새로 지음</p>';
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
    if (t) t.textContent = on ? (label || '바드가 새로 짓고 있어요…') : '바드에게 새로 짓게 하기';
  }

  function scrollTo(el) {
    if (!el) return;
    var y = el.getBoundingClientRect().top + (window.pageYOffset || 0) - 56;
    try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
  }

  /* ── 기다림 그림 ──────────────────────────────────────── */
  var humTimer = null, humIdx = 0;

  function stopHum() {
    if (humTimer) { clearInterval(humTimer); humTimer = null; }
  }

  function stageHTML() {
    return '<div class="pt-ai-stage" data-pt-ai-stage aria-busy="true">' +
      '<figure class="pt-ai-stage-art">' +
        '<img src="static/rooms/dream.jpg" width="709" height="1536" alt="시인의 방 — 깃털 모자를 쓴 바드가 무대 난간 앞에서 류트를 켜고 있어요" decoding="async">' +
      '</figure>' +
      '<div class="pt-ai-stage-cap">' +
        '<p class="pt-ai-stage-k">시인의 방 · 바드</p>' +
        '<p class="pt-ai-stage-sr" role="status" aria-live="polite">바드가 류트를 켜며 새 시를 짓고 있어요.</p>' +
        '<p class="pt-ai-stage-line" data-pt-ai-line aria-hidden="true">' + esc(HUMS[0]) + '</p>' +
        '<span class="pt-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<p class="pt-ai-stage-sub">류트 소리를 기다려 주세요. 적은 글은 이 기기에 그대로 있어요.</p>' +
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
      status('아직 바드의 서버가 붙지 않았어요. 지금은 정해진 시로만 지어요.', 'warn');
      return;
    }
    if (st.mode === 'dream' && !String(st.input.dream || '').trim()) {
      status('꿈 이야기를 먼저 적어 주세요.', 'warn'); return;
    }
    if (st.mode === 'heart' && !String(st.input.heart || '').trim()) {
      status('마음에 걸리는 일을 먼저 적어 주세요.', 'warn'); return;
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
        if (isPaid()) unlockRun();
        return;
      }
      if (r && r.code === 'quota') {
        status('오늘 바드가 지을 수 있는 시가 다 떨어졌어요. 내일 다시 와 주세요.', 'warn');
      } else if (r && r.code === 'timeout') {
        status('바드가 대답이 없어요. 잠시 뒤 다시 눌러 주세요. 지금 시는 그대로 있어요.', 'warn');
      } else if (r && r.code === 'no_input') {
        status('적은 글이 비어 있어요. 한 줄만 적고 다시 눌러 주세요.', 'warn');
      } else {
        status('아직 노래가 서지 않았어요. 지금 시는 그대로 있으니 그것을 보세요.', 'warn');
      }
    });
  }

  /* ── 해설 읽기 (결제 뒤 한 번) ─────────────────────────── */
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

  /* ── 누름 처리 ────────────────────────────────────────── */
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;

    var again = e.target.closest('[data-pt-ai]');
    if (again) { run(); return; }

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
      if (paid && window.PAYWALL) {
        document.dispatchEvent(new CustomEvent('starlit:unlock', { detail: { product: 'poet' } }));
        return;
      }
      var out = document.querySelector('[data-pt-out]');
      if (out) scrollTo(out.querySelector('.pt-sheet'));
      return;
    }
  });

  /* 결제가 끝나면 이 시 화면을 지우지 말고 그 자리에서 펼칩니다. */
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
