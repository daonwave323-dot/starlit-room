/* =========================================================
   별빛서재 · 시인의 방 — 'AI에게 새로 짓게 하기' (2026-12-08)
   ─────────────────────────────────────────────────────────────
   정해진 시(data/poet-modes.js 조립)는 그대로 두고, 손님이 한 번 더
   누를 때만 서버(엣지펑션 supabase/functions/verse)에 부탁해 새 시를 받습니다.

   · 키는 브라우저에 없습니다. 이 파일은 함수 주소만 압니다.
   · 두 입구(꿈으로 짓기 / 마음으로 짓기) 모두 결과 화면 아래 같은 버튼이 붙습니다.
   · 기다림 → 성공(새 시) / 실패(정해진 시 그대로) / 하루 한도 초과 안내.
   · 새 시는 무료입니다. 잠금·결제와 상관없이 전편을 보여 줍니다.
   · 새 시에는 아직 풀이가 없습니다. 정해진 시(풀이 포함)와 버튼 하나로 오갑니다.

   붙이는 곳
     index.html 에서 js/poet.js 뒤, js/shell.js 앞에 한 줄.
     서버를 배포한 뒤 아래 ENDPOINT 한 줄만 실제 함수 주소로 바꿉니다.
     로컬 검증에서는 미리보기 HTML 이 window.POET_AI_URL 을 먼저 심습니다.
   ========================================================= */
(function () {
  'use strict';

  /* ── 배포 후 바꾸는 한 줄 ─────────────────────────────────
     supabase functions deploy verse 를 하면 나오는 주소입니다.
     예: https://abcdefghijkl.supabase.co/functions/v1/verse           */
  var ENDPOINT = 'https://ggzfoswcxqqxyyfvjzam.supabase.co/functions/v1/verse';

  var S = window.SL || {};
  var TIMEOUT = 30000;
  var busy = false;

  /* ── 기다림 — 바드가 류트를 켜는 방 그림 ─────────────────
     시를 짓는 5~11초 동안, 방 그림 한 장 위에서 바드의 흥얼거림이
     한 줄씩 바뀝니다. 소리는 없습니다(시각 연출만). 그림은 입구 화면과
     같은 static/rooms/dream.jpg 하나뿐이고, 새로 그리지 않습니다. */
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

  /* ── 상태 값 ──────────────────────────────────────────── */
  function stateOf() {
    var P = window.POET && window.POET.state;
    if (!P) return null;
    return { mode: P.mode === 'dream' ? 'dream' : 'heart', input: P.input || {} };
  }

  /* ── 버튼 붙이기 ──────────────────────────────────────── */
  var AI_BTN =
    '<button class="pt-ai" type="button" data-pt-ai>' +
      '<span class="pt-ai-k">AI</span>' +
      '<span class="pt-ai-t"><b>AI에게 새로 짓게 하기</b>' +
        '<i>지금 시는 그대로 두고, 같은 이야기로 한 편 더 · 무료</i></span>' +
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
  function callVerse(st) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, TIMEOUT) : null;
    var body = {
      mode: st.mode,
      name: String(st.input.name || ''),
      dream: String(st.input.dream || ''),
      heart: String(st.input.heart || ''),
      keys: String(st.input.keys || '')
    };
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

  /* ── 새 시 한 장 ──────────────────────────────────────── */
  function sheetHTML(r) {
    var poem = r.poem || { title: '', lines: [] };
    var lines = poem.lines || [];
    var kick = r.mode === 'dream' ? '시인의 방 · 바드 — AI가 꿈으로 새로 지은 시' : '시인의 방 · 바드 — AI가 마음으로 새로 지은 시';
    return '<article class="alc-sheet pt-sheet pt-ai-sheet" data-pt-ai-sheet>' +
      '<header class="alc-head">' +
        '<p class="alc-kicker">' + esc(kick) + '</p>' +
        '<span class="pt-ai-free">무료 · AI가 새로 지음</span>' +
        '<h1 class="alc-h1">같은 이야기로 한 편 더 지었다</h1>' +
        '<p class="alc-stamp">' + esc(todayStr() + ' · 시 ' + lines.length + '행') + '</p>' +
      '</header>' +
      '<section class="alc-block">' +
        '<h2 class="alc-bh">' + esc(poem.title || '제목 없음') + ' <span>' + lines.length + '행</span></h2>' +
        '<div class="pt-poem pt-ai-poem">' + lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>' +
      '</section>' +
      (r.today ? '<div class="opc pt-today"><p class="opc-k">오늘 할 일</p><p class="opc-a">' + esc(r.today) + '</p></div>' : '') +
      '<p class="pt-ai-min">이 시에는 아직 풀이가 붙지 않는다. 풀이와 장면은 정해진 시에 붙어 있다.</p>' +
      '<div class="pt-ai-tools">' +
        '<button class="pt-ai-again" type="button" data-pt-ai-again>한 번 더 짓기</button>' +
        '<button class="pt-ai-back" type="button" data-pt-ai-back>정해진 시로 돌아가기</button>' +
      '</div>' +
    '</article>';
  }

  function clearSheet() {
    var out = document.querySelector('[data-pt-out]');
    if (!out) return;
    var sheet = out.querySelector('[data-pt-ai-sheet]');
    if (sheet) sheet.parentNode.removeChild(sheet);
    out.classList.remove('pt-ai-open');
    document.body.classList.remove('pt-ai-open');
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
    if (t) t.textContent = on ? (label || '바드가 새로 짓는 중이다…') : 'AI에게 새로 짓게 하기';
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

    callVerse(st).then(function (r) {
      hideStage();
      setBusy(false);
      /* 기다리는 사이 방을 나갔으면 화면에 아무것도 그리지 않는다 */
      if (out.isConnected === false) return;
      if (r && r.ok && r.poem && r.poem.lines && r.poem.lines.length) {
        out.classList.add('pt-ai-open');
        document.body.classList.add('pt-ai-open');
        out.insertAdjacentHTML('beforeend', sheetHTML(r));
        status('');
        var sheet = out.querySelector('[data-pt-ai-sheet]');
        scrollTo(sheet);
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

  /* ── 누름 처리 (결과 화면은 다시 그려지므로 위임) ──────── */
  document.addEventListener('click', function (e) {
    var again = e.target.closest && e.target.closest('[data-pt-ai]');
    if (again) { run(); return; }

    var once = e.target.closest && e.target.closest('[data-pt-ai-again]');
    if (once) { run(); return; }

    var back = e.target.closest && e.target.closest('[data-pt-ai-back]');
    if (back) {
      clearSheet();
      status('');
      var out = document.querySelector('[data-pt-out]');
      if (out) scrollTo(out.querySelector('.pt-sheet'));
      return;
    }
  });

  window.POET_AI = {
    url: url,
    run: run,
    state: function () { return { busy: busy, ready: !!url() }; }
  };
}());
