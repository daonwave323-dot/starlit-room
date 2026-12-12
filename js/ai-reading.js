/* =========================================================
   별빛서재 · 신탁시 한 편 (2026-12-08)
   ─────────────────────────────────────────────────────────────
   타로·점성술·오라클의 결제 본문 안에만 붙습니다.
   뽑기·차트 계산·가격 잠금은 기존 규칙 코드 그대로이고,
   여기서는 이미 놓인 결과(카드·차트) 위에 얹는 사행시 한 편과
   그 시를 풀어 주는 짧은 해설을 받아 그립니다. (시가 본문, 해설은 곁들임)
   기다림 연출(방 그림 + 한 줄 + 점)은 세 방이 이 파일 하나를 같이 씁니다.

   · 무료 경계 — 이 블록은 유료 본문(op-paid)에서만 만들어집니다.
     결제 전 HTML/DOM에는 한 글자도 실리지 않습니다.
   · 한도 아끼기 — 같은 재료(카드 조합·차트)는 이 기기에 저장해 두고
     다시 부르지 않습니다(localStorage). 서버 응답에는 cache:false 가 찍힙니다.
   · 실패 — 화면의 규칙 풀이는 그대로 두고, 한 줄 안내와 '다시 청하기'만 둡니다.

   붙이는 곳
     index.html 에서 js/poet-ai.js 뒤, js/flow.js 앞에 한 줄.
     부르는 쪽(flow.js·oracle.js)은
       var html = window.AIRA.make({ mode:'tarot', spread:'one',
         title:'미라의 깊은 풀이', kicker:'타로의 방 · 미라', voice:'mira',
         art:'static/rooms/tarot.jpg', alt:'…', hums:[…], body:{…} });
     로 자리표시 HTML 한 줄을 받아 유료 본문에 넣습니다.
   ========================================================= */
(function () {
  'use strict';

  var S = window.SL || {};
  var TIMEOUT = 30000;
  var CACHE_KEY = 'starlit.deepread.v2';
  var CACHE_MAX = 60;
  var BUSY = {};      /* 같은 재료를 두 번 부르지 않습니다 */
  var FRESH = {};     /* 이번 화면에서 막 받은 재료 — 저장된 풀이라는 표를 달지 않습니다 */
  var CFG = {};       /* make() 가 등록한 재료 */
  var SEQ = 0;

  function endpoint() {
    if (window.VERSE_AI_URL) return String(window.VERSE_AI_URL);
    if (window.POET_AI_URL) return String(window.POET_AI_URL);
    if (window.POET_AI && window.POET_AI.url) return window.POET_AI.url();
    return '';
  }
  function esc(s) {
    if (S.esc) return S.esc(String(s == null ? '' : s));
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function hash(s) {
    var h = 2166136261, t = String(s || '');
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function sigOf(cfg) { return cfg.mode + '-' + hash(JSON.stringify(cfg.body || {})); }

  /* ── 이 기기에 저장해 둔 풀이 ───────────────────────────── */
  function cacheRead() {
    try {
      var v = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
      return (v && typeof v === 'object') ? v : {};
    } catch (e) { return {}; }
  }
  function cacheGet(sig) {
    var row = cacheRead()[sig];
    return (row && row.lines && row.lines.length) ? row : null;
  }
  function cachePut(sig, data, prompt) {
    try {
      var all = cacheRead();
      all[sig] = { lines: (data.lines || []).slice(0, 4), read: String(data.read || ''), at: Date.now(), p: prompt || '' };
      var keys = Object.keys(all);
      if (keys.length > CACHE_MAX) {
        keys.sort(function (a, b) { return (all[a].at || 0) - (all[b].at || 0); });
        for (var i = 0; i < keys.length - CACHE_MAX; i++) delete all[keys[i]];
      }
      localStorage.setItem(CACHE_KEY, JSON.stringify(all));
    } catch (e) { /* 저장이 막혀 있으면 부를 때마다 새로 받습니다 */ }
  }

  /* ── 자리표시 만들기 — 부르는 쪽이 이 HTML 한 줄을 넣습니다 ── */
  function make(cfg) {
    var key = 'air' + (++SEQ);
    cfg = cfg || {};
    cfg.body = cfg.body || {};
    if (cfg.spread) cfg.body.spread = cfg.spread;
    CFG[key] = cfg;
    var ids = Object.keys(CFG);
    if (ids.length > 60) { for (var i = 0; i < ids.length - 60; i++) delete CFG[ids[i]]; }
    return '<div class="air-mount" data-air-key="' + key + '"></div>';
  }

  /* ── 한 벌의 모양 ───────────────────────────────────────── */
  function boxHTML(cfg, key) {
    var hums = (cfg.hums && cfg.hums.length) ? cfg.hums : ['잠시 글을 고르는 중이다…'];
    return '<section class="air" data-air-box aria-labelledby="' + key + '-h">' +
      '<header class="air-head">' +
        (cfg.kicker ? '<p class="air-k">' + esc(cfg.kicker) + '</p>' : '') +
        '<h2 class="air-h" id="' + key + '-h">' + esc(cfg.title || '깊은 풀이') + '</h2>' +
        (cfg.sub ? '<p class="air-s">' + esc(cfg.sub) + '</p>' : '') +
        '<span class="air-cache" data-air-cache hidden>이 기기에 저장된 풀이</span>' +
      '</header>' +
      '<div class="air-stage" data-air-stage aria-busy="true">' +
        '<figure class="air-art">' +
          '<img src="' + esc(cfg.art || 'static/rooms/tarot.jpg') + '" alt="' + esc(cfg.alt || '') + '" decoding="async"' +
            (cfg.pos ? ' style="object-position:' + esc(cfg.pos) + '"' : '') + '>' +
        '</figure>' +
        '<div class="air-cap">' +
          '<p class="air-sr" role="status" aria-live="polite">' + esc(cfg.waitSr || '풀이를 받는 중입니다.') + '</p>' +
          '<p class="air-line" data-air-line aria-hidden="true">' + esc(hums[0]) + '</p>' +
          '<span class="air-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '</div>' +
      '</div>' +
      '<div class="air-text" data-air-text hidden></div>' +
      '<p class="air-msg" data-air-msg role="status" aria-live="polite" hidden></p>' +
      '<div class="air-foot">' +
        (cfg.note ? '<p class="air-note">' + esc(cfg.note) + '</p>' : '') +
        '<button class="air-retry" type="button" data-air-retry hidden>다시 청하기</button>' +
      '</div>' +
    '</section>';
  }

  /* ── 부르기 ─────────────────────────────────────────────── */
  function call(cfg) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, TIMEOUT) : null;
    var body = cfg.body || {};
    body.mode = cfg.mode;
    return fetch(endpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctl ? ctl.signal : undefined
    }).then(function (res) { return res.json(); }).then(function (data) {
      if (timer) clearTimeout(timer);
      return data || { ok: false, code: 'empty' };
    }, function (err) {
      if (timer) clearTimeout(timer);
      return { ok: false, code: err && err.name === 'AbortError' ? 'timeout' : 'network' };
    });
  }

  /* ── 그리기 ─────────────────────────────────────────────── */
  function hum(mount, hums) {
    var i = 0, timer = null;
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    timer = setInterval(function () {
      var el = mount.querySelector('[data-air-line]');
      if (!el || !el.isConnected) { stop(); return; }
      el.classList.add('is-out');
      setTimeout(function () {
        var el2 = mount.querySelector('[data-air-line]');
        if (!el2) return;
        i = (i + 1) % hums.length;
        el2.textContent = hums[i];
        el2.classList.remove('is-out');
      }, 260);
    }, 1900);
    if (mount.__airStop) mount.__airStop();
    mount.__airStop = stop;
    return stop;
  }

  function settle(mount, cfg) {
    var stage = mount.querySelector('[data-air-stage]');
    var text = mount.querySelector('[data-air-text]');
    var msgEl = mount.querySelector('[data-air-msg]');
    var retry = mount.querySelector('[data-air-retry]');
    var badge = mount.querySelector('[data-air-cache]');

    var cached = cacheGet(sigOf(cfg));
    if (cached) {
      if (stage) stage.hidden = true;
      if (text) { text.hidden = false; text.innerHTML = verseHTML(cached); }
      if (badge) badge.hidden = !!FRESH[sigOf(cfg)];
      if (msgEl) msgEl.hidden = true;
      if (retry) { retry.hidden = true; }
      if (mount.__airStop) mount.__airStop();
      return;
    }
    if (!endpoint()) {
      fail(mount, cfg, '곧 붙을 예정입니다'); return;
    }
    var sig = sigOf(cfg);
    if (BUSY[sig]) { BUSY[sig].push(mount); return; }
    BUSY[sig] = [];

    var hums = (cfg.hums && cfg.hums.length) ? cfg.hums : ['잠시 글을 고르는 중이다…'];
    hum(mount, hums);

    call(cfg).then(function (r) {
      var group = BUSY[sig] || [];
      delete BUSY[sig];
      var list = [mount].concat(group);
      if (r && r.ok && r.lines && r.lines.length) {
        cachePut(sig, r, r.prompt);
        FRESH[sig] = 1;
        list.forEach(function (m) {
          if (!m.isConnected) return;
          var st = m.querySelector('[data-air-stage]');
          var tx = m.querySelector('[data-air-text]');
          var ms = m.querySelector('[data-air-msg]');
          var rt = m.querySelector('[data-air-retry]');
          var bd = m.querySelector('[data-air-cache]');
          if (m.__airStop) m.__airStop();
          if (st) st.hidden = true;
          if (tx) { tx.hidden = false; tx.innerHTML = verseHTML(r); }
          if (ms) ms.hidden = true;
          if (rt) { rt.hidden = true; }
          if (bd) bd.hidden = true;
        });
        return;
      }
      list.forEach(function (m) { if (m.isConnected) fail(m, cfg, r && r.code); });
    });
  }

  /* 네 행 + 짧은 해설 — 시가 본문, 해설은 그 아래 한두 문장 */
  function verseHTML(data) {
    var lines = (data && data.lines) || [];
    var out = '<div class="air-poem">' +
      lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') +
      '</div>';
    if (data && data.read) out += '<p class="air-read">' + esc(data.read) + '</p>';
    return out;
  }

  function fail(mount, cfg, code) {
    if (mount.__airStop) mount.__airStop();
    var stage = mount.querySelector('[data-air-stage]');
    var msgEl = mount.querySelector('[data-air-msg]');
    var retry = mount.querySelector('[data-air-retry]');
    if (stage) stage.hidden = true;
    var voice = cfg.voice === 'mira' ? 'mira' : (cfg.voice === 'sol' ? 'sol' : 'luna');
    var line;
    if (voice === 'sol') {
      /* 솔 — 퉁명스러운 반말. 위로하지 않는다. */
      if (code === 'quota') line = '오늘은 여기까지다. 솥의 값은 그대로 있으니 그것으로 족하다.';
      else if (code === 'timeout' || code === 'network') line = '대답이 늦다. 잠시 뒤 다시 걸어라. 아래 값은 그대로 있다.';
      else line = '지금은 쓸 말이 없다. 아래 값은 그대로 있다.';
      if (msgEl) { msgEl.hidden = false; msgEl.textContent = line; }
      if (retry) { retry.hidden = false; retry.textContent = '다시 청하기'; }
      return;
    }
    if (code === 'quota') {
      line = voice === 'mira'
        ? '오늘은 여기까지 읽었다. 위의 풀이는 그대로 있으니 그것으로 족하다.'
        : '오늘은 여기까지 읽었습니다. 위의 풀이는 그대로 있으니 그것으로 충분합니다.';
    } else if (code === 'timeout' || code === 'network') {
      line = voice === 'mira'
        ? '대답이 늦다. 잠시 뒤 다시 청해 보렴. 위의 풀이는 그대로 있다.'
        : '대답이 늦습니다. 잠시 뒤 다시 청해 보십시오. 위의 풀이는 그대로 있습니다.';
    } else {
      line = voice === 'mira'
        ? '지금은 더 쓸 말이 떠오르지 않는구나. 위의 풀이는 그대로 있다.'
        : '지금은 풀이가 오지 않습니다. 위의 풀이는 그대로 있습니다.';
    }
    if (msgEl) { msgEl.hidden = false; msgEl.textContent = line; }
    if (retry) { retry.hidden = false; retry.textContent = '다시 청하기'; }
  }

  function mountOne(el) {
    if (!el || el.getAttribute('data-air-mounted') === '1') return;
    var key = el.getAttribute('data-air-key');
    var cfg = CFG[key];
    if (!cfg) return;
    el.setAttribute('data-air-mounted', '1');
    /* 결제 전 본문에는 아예 만들어지지 않지만, 혹시 섞여 들어와도 열지 않습니다 */
    if (cfg.gate && window.PAYWALL_ON && window.PAYWALL && !window.PAYWALL.has(cfg.gate)) {
      el.parentNode && el.parentNode.removeChild(el);
      return;
    }
    /* 같은 재료의 자리가 화면에 둘 있으면(본문·심화 잠금 자리) 하나만 세웁니다 */
    var sig = sigOf(cfg);
    var dupes = document.querySelectorAll('[data-air-sig="' + sig + '"]');
    for (var i = 0; i < dupes.length; i++) {
      if (dupes[i] !== el && dupes[i].isConnected) {
        if (dupes[i].parentNode) dupes[i].parentNode.removeChild(dupes[i]);
      }
    }
    el.setAttribute('data-air-sig', sig);
    el.innerHTML = boxHTML(cfg, key);
    settle(el, cfg);
  }

  function scan() {
    var list = document.querySelectorAll('[data-air-key]:not([data-air-mounted])');
    for (var i = 0; i < list.length; i++) mountOne(list[i]);
  }

  /* 다시 청하기 — 저장된 풀이를 지우고 새로 부릅니다 */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-air-retry]');
    if (!b) return;
    var mount = b.closest('[data-air-box]');
    var box = mount && mount.parentNode;
    if (!mount || !box) return;
    var key = box.getAttribute('data-air-key');
    var cfg = CFG[key];
    if (!cfg) return;
    var sig = sigOf(cfg);
    try {
      var all = cacheRead(); delete all[sig];
      localStorage.setItem(CACHE_KEY, JSON.stringify(all));
    } catch (err) {}
    box.removeAttribute('data-air-mounted');
    box.innerHTML = '';
    mountOne(box);
  });

  function boot() {
    scan();
    if (!window.MutationObserver) return;
    var t = null;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(scan, 60);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.AIRA = {
    make: make, scan: scan,
    ready: function () { return !!endpoint(); },
    clear: function () { try { localStorage.removeItem(CACHE_KEY); } catch (e) {} }
  };
}());
