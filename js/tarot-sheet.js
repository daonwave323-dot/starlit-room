/* =========================================================
   별빛 서재 · 타로 결과지 한 벌 + 미라와 한마디 (2026-12-11)
   ─────────────────────────────────────────────────────────────
   결과지 골격은 다른 운세 사이트의 결과지를 보고 맞췄습니다.
     방 이름 → 이번 회차 제목 → 핵심 한 줄 → 본문 한 덩어리
       → 오늘 할 한 가지 → 다음에 볼 것 → (대화) → (질문 칸) → (용어)
   · 시 네 행은 data/tarot-verse.js 값 그대로입니다. AI가 짓지 않습니다.
     탑·별·달 세 편은 원강 님 작이며 이름·부제·네 행을 손대지 않았습니다.
   · 풀이(read)는 78장 모두 세 문장 한 덩어리입니다 — 카드가 하는 말 ·
     지금 네 형편 · 오늘 할 한 가지. 문장마다 <p>를 찍지 않습니다.
   · 글만 그립니다. 그림·색·여백은 기존 css/tarot.css 규칙을 그대로 씁니다.

   미라와 한마디
     · 카드를 뽑으면 미라가 시 한 줄을 집어 먼저 말을 겁니다(기기에서 조립,
       서버 없이도 뜹니다).
     · 무료 세 마디까지. 그 뒤는 심화 상품(2,900원) 안내로 넘깁니다.
       경계는 화면 코드와 서버(엣지펑션 verse · tarot-chat) 양쪽에서 자릅니다.
     · 서버가 막히면 빈 화면 대신 미라 말투의 대체 문구를 놓습니다.
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL || {};
  function esc(s) {
    if (S.esc) return S.esc(String(s == null ? '' : s));
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* 앞에서부터 n문장만 남깁니다(문장 중간에서 자르지 않음). */
  function cutSentences(text, n) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    var parts = t.match(/[^.!?]+[.!?]/g) || (t ? [t] : []);
    return parts.slice(0, n).join(' ').trim();
  }
  function won(n) { return S.won ? S.won(n) : String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  var FREE_TURNS = 3;      /* 무료로 미라가 받아 주는 마디 수 */
  var PAID_TURNS = 12;     /* 삯을 낸 손님의 상한 (서버도 같은 값으로 자릅니다) */
  var MAX_LEN = 120;       /* 한 마디 길이 */
  var TIMEOUT = 25000;

  function verseOf(id) { return (window.TAROT_VERSE || {})[id] || null; }
  function cardOf(id) {
    var list = window.TAROT78 || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function productOf(kind) {
    var id = kind === 'three' ? 'tarot-three' : 'tarot-one';
    var list = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return { id: id, ko: '타로 심화 해설', price: 2900 };
  }
  function isPaid(product) {
    if (!window.PAYWALL_ON) return true;
    return !!(window.PAYWALL && window.PAYWALL.has && window.PAYWALL.has(product));
  }
  function endpoint() {
    if (window.VERSE_AI_URL) return String(window.VERSE_AI_URL);
    if (window.POET_AI_URL) return String(window.POET_AI_URL);
    if (window.POET_AI && window.POET_AI.url) return window.POET_AI.url();
    return '';
  }

  /* ── 결과지 ─────────────────────────────────────────────── */

  /* 시 한 줄을 고르는 일은 기기에서 합니다(같은 카드면 늘 같은 줄). */
  function pickLine(v) {
    var lines = (v && v.lines) || [];
    var pool = [];
    for (var i = 0; i < lines.length; i++) if (lines[i] && lines[i].length > 8) pool.push(lines[i]);
    if (!pool.length) return '';
    var h = 0, t = String(v.ko || '');
    for (var k = 0; k < t.length; k++) h = (h * 31 + t.charCodeAt(k)) % 9973;
    return pool[h % pool.length];
  }

  /* 미라의 첫 마디 — 시 한 줄을 집어 말을 겁니다. AI 없이 조립합니다. */
  function opening(v, card) {
    var line = pickLine(v);
    var read = (v && v.read) || [];
    var tail = read[1] || '';
    var opener = line ? '‘' + line + '’' : '';
    var head = opener ? opener + ' — 이 줄에서 손이 멈췄다.' : '카드가 놓였다.';
    return head + (tail ? ' ' + tail : '');
  }

  function fallback(kind) {
    if (kind === 'quota') return '오늘은 여기까지다. 위의 풀이는 그대로 있으니 그것으로 족하다.';
    if (kind === 'timeout' || kind === 'network') return '말이 늦게 온다. 잠시 뒤 다시 걸어라. 위의 풀이는 그대로 있다.';
    if (kind === 'turns') return '오늘은 여기까지다. 더 말하려면 삯을 내야 한다.';
    return '그건 카드가 말을 안 하네. 위의 풀이를 다시 보아라.';
  }

  var GLOSSARY = [
    ['정방향 · 역방향', '카드가 똑바로 나오면 정방향, 거꾸로 나오면 역방향입니다. 같은 카드라도 결이 반대로 읽힙니다.'],
    ['원소', '카드의 결을 불·물·공기·흙 네 가지로 나눈 것입니다. 불은 나아가는 쪽, 흙은 붙잡는 쪽으로 셉니다.'],
    ['신탁시', '미라가 카드마다 붙여 둔 네 행짜리 시입니다. 78장 모두 정해져 있고 AI가 새로 짓지 않습니다.'],
    ['대아르카나 · 마이너', '0~21번 스물두 장이 큰 흐름을, 완드·컵·소드·펜타클 마흔여덟 장이 하루의 결을 맡습니다.']
  ];

  function glossaryHTML() {
    return '<div class="ts-gloss"><p class="ts-gloss-k">이 화면에 나온 말</p>' +
      GLOSSARY.map(function (g) {
        return '<p class="ts-gloss-r"><b>' + esc(g[0]) + '</b> ' + esc(g[1]) + '</p>';
      }).join('') + '</div>';
  }

  function questionHTML() {
    return '<div class="ts-q"><p class="ts-q-k">미라에게 따로 묻고 싶은 것</p>' +
      '<div class="ts-q-row"><input class="ts-q-in" type="text" maxlength="120" placeholder="한 줄로 적어 두어라" aria-label="개인 질문 한 줄">' +
      '<button class="ts-q-btn" type="button" disabled>준비 중</button></div>' +
      '<p class="ts-q-note">가격이 정해지면 열립니다. 지금은 받지 않습니다.</p></div>';
  }

  /* 한 장 결과지 — 시 · 풀이 · 오늘 · 출처 · 대화 · 질문 · 용어 */
  function one(id, opts) {
    opts = opts || {};
    var v = verseOf(id), c = cardOf(id) || {};
    if (!v) return '';
    var key = c.kw || c.line || '';
    var read = v.read || [];
    var kind = opts.kind === 'three' ? 'three' : 'one';
    var prod = productOf(kind);
    var paid = isPaid(prod.id);
    /* 무료 미리보기는 정확히 두 문장(2026-12-11 지시). 문장 중간에서 자르지 않습니다.
       셋째 문장('오늘 할 한 가지')부터는 삯을 낸 손님에게만 폅니다. */
    var body = paid ? read.slice(0, 2).filter(Boolean).join(' ') : cutSentences(read.filter(Boolean).join(' '), 2);
    var today = paid ? (read[2] || '') : '';
    var todayLock = !paid && read[2];
    var art = c.art || ('assets/img/tarot-art/' + id + '.jpg');

    return '<section class="ts" data-ts="' + esc(id) + '">' +
      '<p class="ts-k">타로의 방 · 미라</p>' +
      '<h2 class="ts-t">' + esc(v.ko) + ' <em>' + esc(v.sub) + '</em></h2>' +
      '<p class="ts-key">' + esc(key) + '</p>' +
      '<figure class="ts-art"><img src="' + esc(art) + '" alt="' + esc(v.ko) + ' 카드"' +
        (opts.rev ? ' class="rev"' : '') + '></figure>' +
      '<div class="ts-body">' +
        '<p class="ts-poem">' + v.lines.map(esc).join('<br>') + '</p>' +
        '<p class="ts-src">신탁시 네 행 · 78장 고정 문구 — AI가 짓지 않습니다</p>' +
        '<p class="ts-read">' + esc(body) + '</p>' +
        '<p class="ts-src">미라 · 고정 해설</p>' +
      '</div>' +
      (today ? '<div class="ts-today"><span>오늘 할 한 가지</span><p>' + esc(today) + '</p></div>' : '') +
      (todayLock ? '<div class="ts-cut"><p class="ts-cut-l">여기까지가 두 문장이다. 오늘 할 한 가지와 카드별 심화 해설은 삯을 내면 이어진다.</p>' +
        '<button class="ts-cut-b" type="button" data-buy="' + esc(prod.id) + '">이어서 듣기 · ' + won(prod.price) + '원</button></div>' : '') +
      '<p class="ts-next">다음에 볼 것 — <a href="#/verse?card=' + esc(id) + '">신탁시만 크게 보기</a> · ' +
        (paid ? '카드별 심화 해설은 결제 뒤에 이어집니다' : '카드별 심화 해설 ' + won(prod.price) + '원') + '</p>' +
      chatHTML(id, { product: prod.id, kind: kind, rev: !!opts.rev }) +
      questionHTML() + glossaryHTML() +
      '<p class="ts-src">출처 — 신탁시와 풀이는 78장 고정 문구(미라) · 카드 그림은 별빛 서재 타로 78장</p>' +
      '</section>';
  }

  /* 세 장 조합 결과지 — 같은 골격으로 */
  function three(picks, vr) {
    if (!picks || picks.length < 3 || !vr) return '';
    var mid = cardOf(picks[1].card.id) || picks[1].card;
    var midV = verseOf(picks[1].card.id) || {};
    var read = (midV.read || []);
    var prod = productOf('three');
    var paid = isPaid(prod.id);
    var combo = (vr.read || []);
    var comboBody = paid ? combo.join(' ') : cutSentences(combo.join(' '), 2);
    var cards = picks.map(function (pk, i) {
      var v = verseOf(pk.card.id) || { lines: [], read: [] };
      return '<article class="ts-card">' +
        '<p class="ts-card-k">' + esc(['지나온 것', '지금 자리', '앞으로'][i]) + ' · <b>' + esc(pk.card.ko) + '</b>' +
          (pk.rev ? ' <em>역방향</em>' : '') + '</p>' +
        '<p class="ts-poem sm">' + v.lines.map(esc).join('<br>') + '</p>' +
        '<p class="ts-read">' + esc((v.read || []).slice(0, 2).join(' ')) + '</p>' +
        '<p class="ts-src">78장 고정 문구 · 미라 · 고정 해설</p>' +
      '</article>';
    }).join('');

    return '<section class="ts ts-three" data-ts="three">' +
      '<p class="ts-k">타로의 방 · 미라</p>' +
      '<h2 class="ts-t">세 장의 길 <em>지나온 것 → 지금 → 앞으로</em></h2>' +
      '<p class="ts-key">' + esc(mid.kw || '') + '</p>' +
      '<div class="ts-body">' +
        '<p class="ts-poem">' + vr.lines.map(esc).join('<br>') + '</p>' +
        '<p class="ts-src">조합 신탁시 · 78장 고정 문구로 엮습니다</p>' +
        '<p class="ts-read">' + esc(comboBody) + '</p>' +
        '<p class="ts-src">미라 · 고정 해설</p>' +
      '</div>' +
      (paid && read[2] ? '<div class="ts-today"><span>오늘 할 한 가지</span><p>' + esc(read[2]) + '</p></div>' : '') +
      (!paid ? '<div class="ts-cut"><p class="ts-cut-l">여기까지가 두 문장이다. 남은 풀이와 카드별 심화 해설은 삯을 내면 이어진다.</p>' +
        '<button class="ts-cut-b" type="button" data-buy="' + esc(prod.id) + '">이어서 듣기 · ' + won(prod.price) + '원</button></div>' : '') +
      '<p class="ts-next">다음에 볼 것 — 카드별 심화 해설 ' +
        (paid ? '은 결제 뒤에 이어집니다' : won(prod.price) + '원') + '</p>' +
      '<div class="ts-cards3">' + cards + '</div>' +
      chatHTML(picks[1].card.id, { product: prod.id, kind: 'three', rev: !!picks[1].rev }) +
      questionHTML() + glossaryHTML() +
      '<p class="ts-src">출처 — 신탁시와 조합 풀이는 78장 고정 문구(미라) · 카드 그림은 별빛 서재 타로 78장</p>' +
      '</section>';
  }

  /* ── 미라와 한마디 ──────────────────────────────────────── */
  var SESS = {};           /* 카드별 대화 — 다시 그려져도 이어집니다 */
  function session(id, product) {
    var k = id + '|' + product;
    if (!SESS[k]) SESS[k] = { msgs: [], used: 0, busy: false, done: false };
    return SESS[k];
  }

  function chatHTML(id, opts) {
    var v = verseOf(id) || {};
    var c = cardOf(id) || {};
    var st = session(id, opts.product);
    var open = opening(v, c);
    if (!st.msgs.length) st.msgs.push({ who: 'mira', text: open, fixed: 1 });
    var paid = isPaid(opts.product);
    var left = paid ? (PAID_TURNS - st.used) : (FREE_TURNS - st.used);
    var gate = paid ? '' : '<div class="ts-gate" data-ts-gate' + (left > 0 ? ' hidden' : '') + '>' +
      '<p class="ts-gate-k">여기까지가 문 밖이다</p>' +
      '<p class="ts-gate-l">더 말하려면 삯을 내라. 카드별 심화 해설도 그때 함께 열린다.</p>' +
      '<button class="ts-gate-b" type="button" data-buy="' + esc(opts.product) + '">미라와 더 말하기 · ' + won(productOf(opts.kind).price) + '원</button>' +
      '</div>';
    return '<section class="ts-chat" data-ts-chat data-card="' + esc(id) + '" data-product="' + esc(opts.product) + '" data-kind="' + esc(opts.kind || 'one') + '" data-rev="' + (opts.rev ? '1' : '0') + '">' +
      '<div class="ts-chat-h"><p class="ts-chat-t">미라에게 한마디</p>' +
        '<span class="ts-chat-c" data-ts-count>' + countText(paid, st.used) + '</span></div>' +
      '<div class="ts-msgs" data-ts-msgs>' + st.msgs.map(bubble).join('') + '</div>' +
      '<p class="ts-chat-note">여기 적은 말은 미라의 서버로 가서 답을 받습니다. 이름·질문과 함께 카드 이름과 시가 오갑니다.</p>' +
      '<div class="ts-in-row"><input class="ts-in" data-ts-in type="text" maxlength="' + MAX_LEN + '" placeholder="한 줄만 적어라" aria-label="미라에게 한마디"' + (left <= 0 && !paid ? ' disabled' : '') + '>' +
        '<button class="ts-send" type="button" data-ts-send' + (left <= 0 && !paid ? ' disabled' : '') + '>보내기</button></div>' +
      '<p class="ts-msg" data-ts-msg role="status" aria-live="polite" hidden></p>' +
      gate +
      '</section>';
  }
  function countText(paid, used) {
    if (paid) return '삯을 냈다 · ' + Math.max(0, PAID_TURNS - used) + '마디 남음';
    return '무료 ' + Math.max(0, FREE_TURNS - used) + '마디 남음';
  }
  function bubble(m) {
    var fb = m.fallback ? '<span class="ts-fb">서버가 막혀 대신 놓은 문장</span>' : '';
    return '<div class="ts-m ' + (m.who === 'me' ? 'me' : 'mira') + '">' +
      '<p class="ts-b">' + esc(m.text) + '</p>' + fb + '</div>';
  }

  function post(body) {
    var url = endpoint();
    if (!url) return Promise.resolve({ ok: false, code: 'offline' });
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, TIMEOUT) : null;
    return fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined
    }).then(function (res) { return res.json(); }).then(function (d) {
      if (timer) clearTimeout(timer);
      return d || { ok: false, code: 'empty' };
    }, function (err) {
      if (timer) clearTimeout(timer);
      return { ok: false, code: err && err.name === 'AbortError' ? 'timeout' : 'network' };
    });
  }

  /* 답이 길게 오면 화면에서도 세 문장·160자에서 자릅니다(서버와 이중). */
  function trimReply(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    if (t.length > 160) t = t.slice(0, 160).replace(/[^.다라요]$/, '') + '…';
    var parts = t.match(/[^.!?]+[.!?]?/g) || [t];
    if (parts.length > 3) t = parts.slice(0, 3).join('').trim();
    return t;
  }

  function send(sec) {
    var id = sec.getAttribute('data-card');
    var product = sec.getAttribute('data-product');
    var kind = sec.getAttribute('data-kind') || 'one';
    var rev = sec.getAttribute('data-rev') === '1';
    var st = session(id, product);
    if (st.busy || st.done) return;
    var input = sec.querySelector('[data-ts-in]');
    var msg = sec.querySelector('[data-ts-msg]');
    var paid = isPaid(product);
    var cap = paid ? PAID_TURNS : FREE_TURNS;
    if (st.used >= cap) { showGate(sec, paid); return; }
    var text = String(input.value || '').trim().slice(0, MAX_LEN);
    if (!text) { input.focus(); return; }
    var v = verseOf(id) || {}, c = cardOf(id) || {};

    st.msgs.push({ who: 'me', text: text });
    st.used += 1;
    input.value = '', input.disabled = true;
    var send2 = sec.querySelector('[data-ts-send]'); if (send2) send2.disabled = true;
    var host = sec.querySelector('[data-ts-msgs]');
    host.innerHTML = st.msgs.map(bubble).join('') +
      '<div class="ts-m mira ts-typing" data-ts-typing><p class="ts-b"><i></i><i></i><i></i></p></div>';
    host.scrollTop = host.scrollHeight;
    var cnt = sec.querySelector('[data-ts-count]'); if (cnt) cnt.textContent = countText(paid, st.used);
    if (msg) { msg.hidden = true; msg.textContent = ''; }
    st.busy = true;

    var history = st.msgs.slice(0, -1).map(function (m) {
      return { role: m.who === 'me' ? 'user' : 'mira', text: m.text };
    }).slice(-10);

    post({
      mode: 'tarot-chat',
      cards: [{ ko: c.ko || '', element: c.element || '', kw: c.kw || '', lines: (v.lines || []).slice(0, 4), rev: !!rev }],
      read: (v.read || []).slice(0, 3),
      question: (window.TAROT_CHAT_Q || ''),
      paid: paid, turn: st.used,
      history: history.concat([{ role: 'user', text: text }])
    }).then(function (r) {
      st.busy = false;
      if (!sec.isConnected) return;
      var reply = '';
      if (r && r.ok && r.reply) {
        reply = trimReply(r.reply);
        st.msgs.push({ who: 'mira', text: reply });
      } else {
        var code = (r && r.code) || 'unknown';
        st.msgs.push({ who: 'mira', text: fallback(code), fallback: 1 });
        if (msg && code === 'quota') {
          msg.hidden = false;
          msg.textContent = '오늘 미라가 받아 줄 수 있는 말이 다 떨어졌습니다. 풀이는 위에 그대로 있습니다.';
        }
        if (code === 'turns') st.done = true;
      }
      if (st.used >= (isPaid(product) ? PAID_TURNS : FREE_TURNS)) st.done = true;
      host.innerHTML = st.msgs.map(bubble).join('');
      host.scrollTop = host.scrollHeight;
      var paidNow = isPaid(product);
      var left = paidNow ? PAID_TURNS - st.used : FREE_TURNS - st.used;
      var cnt2 = sec.querySelector('[data-ts-count]'); if (cnt2) cnt2.textContent = countText(paidNow, st.used);
      if (left > 0 && !st.done) { input.disabled = false; if (send2) send2.disabled = false; input.focus(); }
      else showGate(sec, paidNow);
    });
  }

  function showGate(sec, paid) {
    var gate = sec.querySelector('[data-ts-gate]');
    if (paid) {          /* 삯을 냈으면 같은 자리에서 다시 열립니다 */
      var st = session(sec.getAttribute('data-card'), sec.getAttribute('data-product'));
      var input = sec.querySelector('[data-ts-in]'), sb = sec.querySelector('[data-ts-send]');
      if (st.used < PAID_TURNS) { st.done = false; if (input) input.disabled = false; if (sb) sb.disabled = false; }
      if (gate) gate.hidden = true;
      var c = sec.querySelector('[data-ts-count]');
      if (c) c.textContent = countText(true, st.used);
      return;
    }
    if (gate) gate.hidden = false;
    var i2 = sec.querySelector('[data-ts-in]'), b2 = sec.querySelector('[data-ts-send]');
    if (i2) i2.disabled = true;
    if (b2) b2.disabled = true;
  }

  document.addEventListener('click', function (e) {
    var sec = e.target.closest ? e.target.closest('[data-ts-chat]') : null;
    if (!sec) return;
    if (e.target.closest('[data-ts-send]')) { e.preventDefault(); send(sec); return; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var sec = e.target.closest ? e.target.closest('[data-ts-chat]') : null;
    if (!sec || !e.target.matches('[data-ts-in]')) return;
    e.preventDefault(); send(sec);
  });
  /* 결제가 끝나면 화면을 갈아엎지 말고 그 자리에서 대화를 엽니다(시인의 방과 같은 방식) */
  document.addEventListener('starlit:unlock', function (e) {
    if (!e.detail || String(e.detail.product || '').indexOf('tarot') < 0) return;
    var secs = document.querySelectorAll('[data-ts-chat]');
    for (var i = 0; i < secs.length; i++) if (secs[i].isConnected) showGate(secs[i], true);
  });

  window.TAROT_SHEET = {
    one: one, three: three, chatHTML: chatHTML, opening: opening, fallback: fallback,
    FREE_TURNS: FREE_TURNS, PAID_TURNS: PAID_TURNS
  };
}());
