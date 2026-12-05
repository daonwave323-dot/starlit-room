/* 달빛 서재 · 후기 (2026-12-04 · 라이브판)
   ─────────────────────────────────────────────────────────────
   서버가 없으므로 이 브라우저(localStorage)에만 쌓습니다.
   로그인·서버가 붙으면 add / list / user 만 바꾸면 같은 화면이 그대로 붙습니다.

   · 저장하는 것 : 별점 · 한 줄 후기 · 닉네임(없으면 '익명') · 남긴 풀이 이름 · 시각
   · 저장하지 않는 것 : 생년월일 · 출생시각 · 금액 · 결제 정보
   · 지어낸 후기와 지어낸 수치는 넣지 않습니다. 화면에 보이는 수는 이 브라우저에
     실제로 남은 기록(결제한 풀이 수 · 뽑은 타로 수)에서만 셉니다.

   로그인 : 카카오 로그인(Supabase 무료판)을 붙일 자리입니다. 키가 등록되기 전에는
   잠금 화면만 보이고, 버튼은 로그인 시트를 엽니다(js/login.js — '키 등록 후 사용').

   후기 보상 : 1건당 1,000은화. 같은 풀이에는 1회, 한국 시간(KST) 기준 하루 1건까지.
   은화는 shell.js 와 같은 저장소(starlit.coins · starlit.coinLog)를 씁니다.
*/
(function () {
  'use strict';

  var KEY = 'starlit.reviews';
  var COIN_KEY = 'starlit.coins';
  var COIN_LOG = 'starlit.coinLog';
  var COIN_START = 5000;
  var REWARD = 1000;
  var REWARD_KEY = 'starlit.reviewReward';   /* { 'kind|today': at, 'day|2026-12-04': at } */
  var LOCK_TXT = '로그인하면 후기를 남길 수 있어요';
  var KIND_KO = {
    tarot: '타로', today: '오늘의 운세', sign: '별자리', love: '궁합',
    chart: '내 차트', elements: '연금술', full: '종합 리포트'
  };

  /* ── 로그인 ─────────────────────────────────────────────── */
  function user() {
    try {
      var s = window.LOGIN && window.LOGIN.session ? window.LOGIN.session() : null;
      return (s && s.name) ? String(s.name) : null;
    } catch (e) { return null; }
  }
  function signedIn() { return !!user(); }

  /* ── 저장 ───────────────────────────────────────────────── */
  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50))); } catch (e) {}
  }
  function add(r) {
    var list = read();
    var item = {
      id: r.id || ('r' + Date.now()),
      stars: Math.max(1, Math.min(5, +r.stars || 5)),
      text: String(r.text || '').slice(0, 60),
      name: (String(r.name || '').trim() || '익명').slice(0, 12),
      user: r.user || user() || null,
      kind: r.kind || 'today',
      at: Date.now()
    };
    var i = -1;
    for (var k = 0; k < list.length; k++) if (list[k] && list[k].id === item.id) { i = k; break; }
    if (i >= 0) list[i] = item; else list.unshift(item);
    write(list);
    return item;
  }
  function remove(id) {
    write(read().filter(function (x) { return x && x.id !== id; }));
  }
  function list(n) {
    var l = read();
    return n ? l.slice(0, n) : l;
  }
  function mine(kind) {
    return list().filter(function (x) { return x && x.kind === kind; })[0] || null;
  }

  /* ── 은화 · 보상 ────────────────────────────────────────── */
  function coinBalance() {
    var v = NaN;
    try { v = parseInt(localStorage.getItem(COIN_KEY), 10); } catch (e) { v = NaN; }
    return isNaN(v) ? COIN_START : v;
  }
  /* 한국 시간(KST) 기준 날짜 — 기기 시간대와 상관없이 같은 날을 셉니다. */
  function kstDayKey() {
    var d = new Date(Date.now() + 9 * 3600 * 1000);
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate());
  }
  function rewardMap() {
    try { var v = JSON.parse(localStorage.getItem(REWARD_KEY) || '{}'); return (v && typeof v === 'object') ? v : {}; }
    catch (e) { return {}; }
  }
  /* 지급했으면 true. 조건 — 로그인 상태 · 같은 풀이 1회 · KST 하루 1건 */
  function reward(kind) {
    if (!signedIn()) return false;
    var map = rewardMap(), day = kstDayKey();
    if (map['day|' + day]) return false;
    if (map['kind|' + kind]) return false;
    try {
      localStorage.setItem(COIN_KEY, String(coinBalance() + REWARD));
      var log = JSON.parse(localStorage.getItem(COIN_LOG) || '[]');
      if (!Array.isArray(log)) log = [];
      log.unshift({ ko: '후기 남기기', n: REWARD, at: Date.now() });
      localStorage.setItem(COIN_LOG, JSON.stringify(log.slice(0, 50)));
      map['day|' + day] = Date.now();
      map['kind|' + kind] = Date.now();
      localStorage.setItem(REWARD_KEY, JSON.stringify(map));
    } catch (e) { return false; }
    if (window.SHELL && window.SHELL.sync) { try { window.SHELL.sync(); } catch (e2) {} }
    return true;
  }
  /* 이미 받은 보상인지 — 잠금 안내에 쓰지 않고, 남길 때만 확인합니다. */
  function rewardLeft(kind) {
    var map = rewardMap();
    return !(map['day|' + kstDayKey()] || map['kind|' + kind]);
  }

  /* ── 실제 이용 횟수 (지어내지 않고 이 브라우저 기록만 셉니다) ── */
  function counts() {
    var paid = 0, draws = 0;
    try {
      var o = JSON.parse(localStorage.getItem('starlit.orders') || '[]');
      if (Array.isArray(o)) paid = o.filter(function (x) { return x && x.status === 'paid'; }).length;
    } catch (e) {}
    try {
      var r = JSON.parse(localStorage.getItem('starlit.readings') || '[]');
      if (Array.isArray(r)) draws = r.length;
    } catch (e2) {}
    return { paid: paid, draws: draws };
  }
  function useCount() { var c = counts(); return c.paid + c.draws; }
  function usesLine() {
    var c = counts(), out = [];
    if (c.paid) out.push('결제한 풀이 ' + c.paid + '건');
    if (c.draws) out.push('뽑은 타로 ' + c.draws + '번');
    return out.length ? '이 브라우저에서 ' + out.join(' · ') + ' — 지어낸 수는 넣지 않습니다.' : '';
  }

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* ── 결과 화면 아래 후기 칸 — 로그인 전에는 잠금 안내만 ──── */
  function blockHTML(kind) {
    var uses = usesLine();
    if (!signedIn()) {
      return '<div class="rv rv-locked" data-rv="' + kind + '">' +
        '<p class="rv-k">후기</p>' +
        '<p class="rv-t">이 풀이는 어땠나요</p>' +
        '<p class="rv-lock-line">' + LOCK_TXT + '</p>' +
        '<button class="rv-login" type="button" data-rv-login>카카오로 시작</button>' +
        '<p class="rv-msg" data-rv-msg></p>' +
        '<p class="rv-note">후기를 남기면 1,000은화를 드립니다. 같은 풀이 1회, 하루 1건까지.</p>' +
        (uses ? '<p class="rv-note">' + esc(uses) + '</p>' : '') +
        '</div>';
    }
    var m = mine(kind);
    var n = m ? m.stars : 0;
    var left = rewardLeft(kind);
    return '<div class="rv" data-rv="' + kind + '">' +
      '<p class="rv-k">후기</p>' +
      '<p class="rv-t">이 풀이는 어땠나요</p>' +
      '<div class="rv-stars" data-rv-stars role="radiogroup" aria-label="별점">' +
        [1, 2, 3, 4, 5].map(function (i) {
          return '<button type="button" class="rv-star' + (i <= n ? ' on' : '') + '" data-rv-star="' + i + '" ' +
            'role="radio" aria-checked="' + (i === n) + '" aria-label="별 ' + i + '개">★</button>';
        }).join('') +
      '</div>' +
      '<input class="rv-name" data-rv-name maxlength="12" placeholder="닉네임 (비우면 익명)" value="' +
        (m && m.name !== '익명' ? esc(m.name) : '') + '">' +
      '<textarea class="rv-text" data-rv-text maxlength="60" rows="2" placeholder="한 줄로 남겨 주세요 (60자까지)">' +
        (m ? esc(m.text) : '') + '</textarea>' +
      '<div class="rv-acts">' +
        '<button class="rv-b" type="button" data-rv-save>' + (m ? '고치기' : '남기기') + '</button>' +
        (m ? '<button class="rv-b2" type="button" data-rv-del>지우기</button>' : '') +
      '</div>' +
      '<p class="rv-msg" data-rv-msg></p>' +
      '<p class="rv-note">' + (m
        ? '고쳐도 은화는 다시 드리지 않습니다. 후기는 이 브라우저에만 저장됩니다.'
        : (left ? '남기면 1,000은화를 드립니다. 같은 풀이 1회, 하루 1건까지.' : '오늘 몫의 은화는 이미 받았습니다. 후기는 그대로 남길 수 있어요.')) +
        ' 지어낸 후기는 쓰지 않습니다.</p>' +
      (uses ? '<p class="rv-note">' + esc(uses) + '</p>' : '') +
      '</div>';
  }

  /* 같은 자리에서 칸만 다시 그립니다(남기기 ↔ 고치기). */
  function repaint(root, kind, said, after) {
    var host = root || document;
    var box = host.querySelector('[data-rv="' + kind + '"]');
    if (!box || !box.parentNode) return false;
    var tmp = document.createElement('div');
    tmp.innerHTML = blockHTML(kind);
    if (!tmp.firstChild) return false;
    box.parentNode.replaceChild(tmp.firstChild, box);
    bind(host, kind, after);
    var m2 = host.querySelector('[data-rv="' + kind + '"] [data-rv-msg]');
    if (m2 && said) m2.textContent = said;
    return true;
  }

  /* ── 화면 안 동작 ───────────────────────────────────────── */
  function bind(root, kind, after) {
    var box = (root || document).querySelector('[data-rv="' + kind + '"]');
    if (!box) return;
    var msg = box.querySelector('[data-rv-msg]');
    var loginBtn = box.querySelector('[data-rv-login]');
    if (loginBtn) loginBtn.addEventListener('click', function () {
      if (window.LOGIN && window.LOGIN.open) {
        window.LOGIN.open(function () { if (after) after(); });
        return;
      }
      if (msg) msg.textContent = '카카오 로그인은 준비 중입니다.';
    });
    var m = mine(kind);
    var cur = m ? m.stars : 0;
    function paint(n) {
      [].forEach.call(box.querySelectorAll('[data-rv-star]'), function (b) {
        var v = +b.getAttribute('data-rv-star');
        b.classList.toggle('on', v <= n);
        b.setAttribute('aria-checked', String(v === n));
      });
    }
    [].forEach.call(box.querySelectorAll('[data-rv-star]'), function (b) {
      b.addEventListener('click', function () {
        cur = +b.getAttribute('data-rv-star');
        paint(cur);
      });
    });
    var save = box.querySelector('[data-rv-save]');
    if (save) save.addEventListener('click', function () {
      var ta = box.querySelector('[data-rv-text]');
      var text = ((ta && ta.value) || '').trim();
      if (!cur) { if (msg) msg.textContent = '별점을 먼저 눌러 주세요.'; return; }
      if (!text) { if (msg) msg.textContent = '한 줄만 적어 주세요.'; return; }
      var isNew = !m;
      var nm = box.querySelector('[data-rv-name]');
      add({ id: m ? m.id : null, stars: cur, text: text, name: nm ? nm.value : '', kind: kind });
      var paid = isNew ? reward(kind) : false;
      var said = isNew
        ? (paid ? '고맙습니다. 후기가 쌓였어요 · 1,000은화를 넣었습니다.' : '고맙습니다. 후기가 쌓였어요.')
        : '고쳤습니다. 고맙습니다.';
      /* 남긴 뒤에는 칸을 다시 그립니다 — 단추가 '고치기'로 바뀌고, 또 눌러 두 번 쌓이지 않습니다. */
      if (!repaint(root, kind, said, after) && msg) msg.textContent = said;
      if (after) after();
    });
    var del = box.querySelector('[data-rv-del]');
    if (del) del.addEventListener('click', function () {
      if (m) remove(m.id);
      if (!repaint(root, kind, '지웠습니다.', after) && msg) msg.textContent = '지웠습니다.';
      if (after) after();
    });
  }

  window.REVIEWS = {
    add: add, list: list, remove: remove, blockHTML: blockHTML, bind: bind,
    signedIn: signedIn, user: user, useCount: useCount, counts: counts,
    rewardLeft: rewardLeft, reward: reward, kstDayKey: kstDayKey,
    KIND_KO: KIND_KO
  };
}());
