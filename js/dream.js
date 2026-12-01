/* 별빛 서재 · 꿈해몽 1차 판 (2026-12-02)
   - data/dreams/dreams.json 을 읽어 목록·검색·해설 카드를 그립니다.
   - 검색은 브라우저 안에서만 합니다. 서버로 보내지 않습니다.
   - 잠금 소재는 이름·상징·길조 표시까지 보이고, 해설 전문은 흐림 처리합니다.
*/
(function () {
  'use strict';

  var el = {
    find: document.getElementById('dFind'),
    clear: document.getElementById('dClear'),
    cats: document.getElementById('dCats'),
    cho: document.getElementById('dCho'),
    count: document.getElementById('dCount'),
    list: document.getElementById('dList'),
    nores: document.getElementById('dNores'),
    card: document.getElementById('dCard'),
    rand: document.getElementById('dRandom'),
    freeKeys: document.getElementById('dFreeKeys'),
    coverCount: document.getElementById('coverCount')
  };
  if (!el.list) return;

  var DATA = null;
  var items = [];
  var byId = {};
  var state = { q: '', cat: 'all', cho: 'all' };
  var CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var OME = { '길': 'good', '주의': 'warn', '양쪽': 'both' };
  var OMELABEL = { '길': '길조', '주의': '경고', '양쪽': '길조 · 경고' };
  var OMENOTE = {
    '길': '좋게 흐르는 쪽으로 읽는 꿈입니다.',
    '주의': '조심할 쪽을 함께 보는 꿈입니다. 겁낼 일은 아닙니다.',
    '양쪽': '장면에 따라 읽는 쪽이 갈리는 꿈입니다.'
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function norm(s) { return String(s || '').replace(/[\s·.,!?'"()\[\]~-]/g, '').toLowerCase(); }
  function firstCho(s) {
    var n = String(s || '').replace(/^[\s·]+/, '');
    var ch = n.charAt(0);
    var code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return CHO[Math.floor((code - 0xAC00) / 588)];
    return '';
  }
  function choSeq(s) {
    var out = '', n = String(s || '');
    for (var i = 0; i < n.length; i++) {
      var code = n.charCodeAt(i);
      if (code >= 0xAC00 && code <= 0xD7A3) out += CHO[Math.floor((code - 0xAC00) / 588)];
    }
    return out;
  }
  function isJamo(q) { return /^[ㄱ-ㅎ]+$/.test(q); }

  function matches(it, q) {
    if (!q) return true;
    var nq = norm(q);
    if (!nq) return true;
    if (isJamo(q)) {
      if (choSeq(it.name).indexOf(q) >= 0) return true;
      var ks = it.keys || [];
      for (var i = 0; i < ks.length; i++) {
        if (choSeq(ks[i]).indexOf(q) >= 0) return true;
      }
    }
    var hay = [it.name, it.symbol].concat(it.keys || []).join(' ');
    if (norm(hay).indexOf(nq) >= 0) return true;
    var cat = catName(it.cat);
    return norm(cat).indexOf(nq) >= 0;
  }
  function catName(id) {
    for (var i = 0; i < DATA.categories.length; i++) if (DATA.categories[i].id === id) return DATA.categories[i].name;
    return '';
  }
  function catOf(id) {
    for (var i = 0; i < DATA.categories.length; i++) if (DATA.categories[i].id === id) return DATA.categories[i];
    return { id: id, name: '', medal: '·', desc: '' };
  }
  function freeOf(it) { return !!it.free; }

  function filtered() {
    return items.filter(function (it) {
      if (state.cat !== 'all' && it.cat !== state.cat) return false;
      if (state.cho !== 'all' && firstCho(it.name) !== state.cho) return false;
      return matches(it, state.q);
    });
  }

  function lockSvg() {
    return '<svg class="lock" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" fill="none" stroke="#8E4A32" stroke-width="1.3"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="#8E4A32" stroke-width="1.3"/></svg>';
  }

  function renderList() {
    var shown = filtered();
    var total = items.length;
    var hasFilter = !!(state.q || state.cat !== 'all' || state.cho !== 'all');
    el.count.innerHTML = hasFilter
      ? '<b>' + total + '</b>가지 가운데 <b>' + shown.length + '</b>가지를 보여 드립니다.'
      : '<b>' + total + '</b>가지 소재가 모두 있습니다. 낱말을 치거나 주제를 골라 보세요.';
    el.nores.hidden = shown.length > 0;

    var html = '';
    DATA.categories.forEach(function (cat) {
      var group = shown.filter(function (it) { return it.cat === cat.id; });
      if (!group.length) return;
      html += '<div class="d-group"><div class="d-ghead"><span class="d-medal" aria-hidden="true">' + cat.medal + '</span>' +
        '<div class="t"><b>' + esc(cat.name) + '</b><span>' + esc(cat.desc) + '</span></div>' +
        '<span class="d-gcount">' + group.length + '</span></div>';
      group.forEach(function (it) {
        html += '<button type="button" class="d-row' + (freeOf(it) ? ' free' : '') + '" data-open="' + esc(it.id) + '">' +
          '<span class="nm">' + esc(it.name) + (freeOf(it) ? '' : lockSvg()) + '</span>' +
          '<span class="sym">' + esc(it.symbol) + '</span>' +
          '<span class="om ' + (OME[it.omen] || 'both') + '">' + esc(OMELABEL[it.omen] || '양쪽') + '</span>' +
          '</button>';
      });
      html += '</div>';
    });
    el.list.innerHTML = html;
  }

  function renderFilters() {
    var counts = {};
    items.forEach(function (it) { counts[it.cat] = (counts[it.cat] || 0) + 1; });

    var h = '<button type="button" class="d-chip" data-cat="all" aria-pressed="' + (state.cat === 'all') + '">전체<span class="n">' + items.length + '</span></button>';
    DATA.categories.forEach(function (cat) {
      h += '<button type="button" class="d-chip" data-cat="' + cat.id + '" aria-pressed="' + (state.cat === cat.id) + '">' +
        esc(cat.name) + '<span class="n">' + (counts[cat.id] || 0) + '</span></button>';
    });
    el.cats.innerHTML = h;

    var used = {};
    items.forEach(function (it) { used[firstCho(it.name)] = true; });
    var c = '<button type="button" data-cho="all" aria-pressed="' + (state.cho === 'all') + '">전체</button>';
    CHO.forEach(function (ch) {
      c += '<button type="button" data-cho="' + ch + '" aria-pressed="' + (state.cho === ch) + '"' +
        (used[ch] ? '' : ' disabled style="opacity:.35"') + '>' + ch + '</button>';
    });
    el.cho.innerHTML = c;
  }

  function cardHTML(it) {
    var cat = catOf(it.cat);
    var free = freeOf(it);
    var h = '<div class="d-card-in' + (free ? '' : ' d-locked') + '">';
    h += '<div class="d-chead"><span class="d-medal" aria-hidden="true">' + cat.medal + '</span>' +
      '<div class="who"><span class="cat">' + esc(cat.name) + (free ? ' · 무료 공개' : ' · 잠금') + '</span>' +
      '<h3 id="dCardTitle" tabindex="-1">' + esc(it.name) + '</h3></div>' +
      '<button type="button" class="d-close" data-close="1" aria-label="해설 카드 닫기">닫기 ✕</button></div>';
    h += '<p class="d-symbol">' + esc(it.symbol) + '</p>';
    h += '<div class="d-omenrow"><span class="d-omen ' + (OME[it.omen] || 'both') + '">' + esc(OMELABEL[it.omen] || '양쪽') + '</span>' +
      '<span class="d-omnote">' + esc(OMENOTE[it.omen] || '') + '</span></div>';
    h += '<p class="d-read">' + esc(it.read) + '</p>';

    if (free) {
      if (it.tip) h += '<div class="d-tip"><b>오늘의 한 줄</b>' + esc(it.tip) + '</div>';
      var sib = items.filter(function (x) { return x.cat === it.cat && x.id !== it.id && freeOf(x); });
      var same = items.filter(function (x) { return x.cat === it.cat && x.id !== it.id && !freeOf(x); });
      var more = [], seen2 = {};
      sib.concat(same).forEach(function (x) { if (!seen2[x.id] && more.length < 4) { seen2[x.id] = 1; more.push(x); } });
      if (more.length) {
        h += '<div class="d-more"><span class="lab">같은 주제의 다른 소재</span><div class="chips">';
        more.forEach(function (x) {
          h += '<button type="button" data-open="' + esc(x.id) + '">' + esc(x.name) + '</button>';
        });
        h += '</div></div>';
      }
    } else {
      h += '<div class="d-lockbox"><div class="lh">' + lockSvg().replace('class="lock"', 'class=""') + '이 소재의 해설은 잠겨 있습니다</div>' +
        '<p>이름과 상징 한 줄까지는 열어 두었습니다. 지금은 다섯 소재만 전문을 공개하고 있고, 꿈해몽 묶음의 가격과 판매 방식은 아직 정하지 않았습니다.</p>' +
        '<div class="freekeys">지금 바로 읽을 수 있는 소재 — <span data-freek></span></div>' +
        '<a class="btn ghost" href="unlock.html">잠금 해제 안내 보기</a></div>';
    }
    h += '</div>';
    return h;
  }

  function freeKeyButtons() {
    return (DATA.meta.free || []).map(function (id) {
      var it = byId[id];
      return it ? '<button type="button" data-open="' + esc(id) + '">' + esc(it.name) + '</button>' : '';
    }).join(' · ');
  }

  function openCard(id, skipScroll) {
    var it = byId[id];
    if (!it) return;
    el.card.innerHTML = cardHTML(it);
    el.card.hidden = false;
    var fk = el.card.querySelector('[data-freek]');
    if (fk) fk.innerHTML = freeKeyButtons();
    if (!skipScroll) {
      el.card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    var t = el.card.querySelector('#dCardTitle');
    if (t) t.focus({ preventScroll: true });
    try { history.replaceState(null, '', '#' + id); } catch (e) { }
  }

  function closeCard() {
    el.card.hidden = true;
    el.card.innerHTML = '';
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
  }

  function setQ(v) {
    state.q = v || '';
    el.clear.hidden = !state.q;
    renderList();
  }

  function bind() {
    var timer = null;
    el.find.addEventListener('input', function () {
      clearTimeout(timer);
      var v = el.find.value;
      timer = setTimeout(function () { setQ(v); }, 90);
    });
    el.clear.addEventListener('click', function () {
      el.find.value = '';
      setQ('');
      el.find.focus();
    });
    el.cats.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]');
      if (!b) return;
      state.cat = b.getAttribute('data-cat');
      renderFilters();
      renderList();
    });
    el.cho.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cho]');
      if (!b || b.disabled) return;
      state.cho = b.getAttribute('data-cho');
      renderFilters();
      renderList();
    });
    el.list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-open]');
      if (b) openCard(b.getAttribute('data-open'));
    });
    el.card.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { closeCard(); return; }
      var b = e.target.closest('[data-open]');
      if (b) openCard(b.getAttribute('data-open'));
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !el.card.hidden) closeCard();
    });
    el.rand.addEventListener('click', function () {
      var it = items[Math.floor(Math.random() * items.length)];
      if (!it) return;
      state.q = ''; state.cat = 'all'; state.cho = 'all';
      el.find.value = '';
      el.clear.hidden = true;
      renderFilters();
      renderList();
      openCard(it.id);
    });
    el.freeKeys.addEventListener('click', function (e) {
      var b = e.target.closest('[data-open]');
      if (b) openCard(b.getAttribute('data-open'));
    });
    window.addEventListener('hashchange', function () {
      var id = location.hash ? location.hash.slice(1) : '';
      if (id && byId[id]) openCard(id);
    });
  }

  function renderFreeKeys() {
    el.freeKeys.innerHTML = (DATA.meta.free || []).map(function (id) {
      var it = byId[id];
      return it ? '<button type="button" data-open="' + esc(id) + '">' + esc(it.name) + '</button>' : '';
    }).join('');
  }

  function ready() {
    renderFilters();
    renderList();
    renderFreeKeys();
    if (el.coverCount) el.coverCount.textContent = String(items.length);
    bind();
    var m = /[?&]id=([^&]+)/.exec(location.search);
    var id = m ? decodeURIComponent(m[1]) : (location.hash ? location.hash.slice(1) : '');
    if (id && byId[id]) openCard(id);
    var active = document.querySelector('.nav a.on');
    if (active && active.parentNode) {
      var box = active.parentNode;
      box.scrollLeft = Math.max(0, active.offsetLeft - (box.clientWidth - active.offsetWidth) / 2);
    }
  }

  fetch('data/dreams/dreams.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) {
      DATA = d;
      items = d.items || [];
      items.forEach(function (it) { byId[it.id] = it; });
      ready();
    })
    .catch(function () {
      el.count.textContent = '';
      el.list.innerHTML = '<div class="d-nores"><b>꿈 소재 사전을 불러오지 못했습니다.</b><br>잠시 뒤 새로 고쳐 주세요. 계속 그러면 인터넷 주소(http)로 열었는지 확인해 주세요.</div>';
    });
})();
