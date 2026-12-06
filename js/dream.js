/* 별빛 서재 · 꿈해몽 (2026-12-06 · 무료 경계 통일)
   ─────────────────────────────────────────────────────────────
   · data/dreams.js 의 148가지를 그립니다. AI 호출 없음 — 문자열만 씁니다.
   · 꿈을 적으면 태그 일치 점수로 가까운 셋을 고릅니다(원가 0).
   · 무료는 첫 소재의 앞 두 문장까지. 그 아래는 목차·분량만 싣고 유료 본문은 화면에 넣지 않습니다
     (2026-12-06 무아 님 지시 — “그 꿈의 몽도” 한두 줄만 풀고 유료).
   · 화면 틀은 flow.js의 한 페이지(op-page) 안에 들어갑니다.
*/
(function () {
  'use strict';

  var S = window.SL;
  var D = window.DREAMS;
  if (!D || !D.items || !D.items.length) return;

  var CATS = D.categories || [];
  var ITEMS = D.items;
  var byId = {};
  var pendingText = '';      /* 방 입장 화면이 넘겨준 꿈 한 줄 */
  ITEMS.forEach(function (it) { byId[it.id] = it; });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }

  /* ── 낱말 다듬기 ────────────────────────────────────────── */
  function norm(s) {
    return String(s || '').toLowerCase()
      .replace(/[\s·.,!?'"()\[\]{}~\-—…:;]/g, '');
  }
  var HANGUL = /^[가-힣]+$/;

  /* 동사 어미에서 흔한 활용형을 만들어 둡니다. 사전형만으로는 '빠졌다'를 못 잡습니다. */
  var VOWEL = { 'ㅏ': 0, 'ㅐ': 1, 'ㅑ': 2, 'ㅒ': 3, 'ㅓ': 4, 'ㅔ': 5, 'ㅕ': 6, 'ㅖ': 7,
    'ㅗ': 8, 'ㅘ': 9, 'ㅙ': 10, 'ㅚ': 11, 'ㅛ': 12, 'ㅜ': 13, 'ㅝ': 14, 'ㅞ': 15,
    'ㅟ': 16, 'ㅠ': 17, 'ㅡ': 18, 'ㅢ': 19, 'ㅣ': 20 };
  var VOWEL_KEYS = Object.keys(VOWEL).sort(function (a, b) { return VOWEL[a] - VOWEL[b]; });
  var PAST = { 'ㅏ': 'ㅐ', 'ㅓ': 'ㅔ', 'ㅣ': 'ㅕ', 'ㅗ': 'ㅘ', 'ㅜ': 'ㅝ', 'ㅡ': 'ㅓ' };

  function splitSyl(ch) {
    var code = ch.charCodeAt(0);
    if (code < 0xAC00 || code > 0xD7A3) return null;
    var i = code - 0xAC00;
    return { cho: Math.floor(i / 588), jung: Math.floor((i % 588) / 28), jong: i % 28 };
  }
  function joinSyl(p) {
    return String.fromCharCode(0xAC00 + p.cho * 588 + p.jung * 28 + p.jong);
  }
  /* '빠지' → '빠져', '빠졌' / '자라' → '자랐' / '넘치' → '넘쳐', '넘쳤' */
  function pastForms(stem) {
    var out = [];
    var p = splitSyl(stem.charAt(stem.length - 1));
    if (!p) return out;
    /* ㅂ불규칙 — 무섭다 → 무서운 · 무서워 */
    if (p.jong === 17) {
      var soft = stem.slice(0, -1) + joinSyl({ cho: p.cho, jung: p.jung, jong: 0 });
      out.push(soft, soft + '워', soft + '웠');
    }
    var v = VOWEL_KEYS[p.jung];
    var to = PAST[v];
    if (!to) return out;
    var base = stem.slice(0, -1) + joinSyl({ cho: p.cho, jung: VOWEL[to], jong: 0 });
    out.push(base);                       /* 빠져 · 넘쳐 · 자래 */
    var pp = splitSyl(base.charAt(base.length - 1));
    out.push(base.slice(0, -1) + joinSyl({ cho: pp.cho, jung: pp.jung, jong: 20 })); /* 빠졌 · 넘쳤 */
    if (v === 'ㅏ' || v === 'ㅓ' || v === 'ㅣ' || v === 'ㅗ' || v === 'ㅜ' || v === 'ㅡ') {
      out.push(stem + (v === 'ㅏ' || v === 'ㅗ' ? '았' : '었'));  /* 자랐 · 넘쳤 · 물렸 */
    }
    return out;
  }
  function forms(tag) {
    var t = norm(tag);
    var list = [t];
    if (t.length > 1 && t.charAt(t.length - 1) === '다') {
      var stem = t.slice(0, -1);
      list.push(stem);
      pastForms(stem).forEach(function (f) { list.push(f); });
    }
    return list.filter(function (x, i) { return x && list.indexOf(x) === i; });
  }
  var FORMS = {};
  ITEMS.forEach(function (it) {
    FORMS[it.id] = (it.tags || []).map(function (t) {
      return { tag: t, forms: forms(t), verb: /다$/.test(t) };
    });
  });

  /* 초성 — 목록에서 'ㄷㅈ'로 돼지를 찾는 용도 */
  var CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ',
    'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  function choSeq(s) {
    var out = '';
    for (var i = 0; i < String(s || '').length; i++) {
      var c = String(s).charCodeAt(i);
      if (c >= 0xAC00 && c <= 0xD7A3) out += CHO[Math.floor((c - 0xAC00) / 588)];
    }
    return out;
  }

  /* ── 꿈 글 → 가까운 셋 ──────────────────────────────────── */
  function countIn(hay, needle) {
    if (!needle || needle.length < 1) return 0;
    var n = 0, at = 0;
    while ((at = hay.indexOf(needle, at)) >= 0) { n++; at += needle.length; }
    return n;
  }
  /* 낱말 단위로 자릅니다 — 한 글자 태그('이'·'물'·'개')가 아무 글자에나 걸리지 않게 */
  function words(h) {
    return h.split(/[^가-힣]+/).filter(function (w) { return w.length > 0; });
  }
  function hitIn(tokens, form, verb) {
    var n = 0;
    if (form.length === 1) {
      tokens.forEach(function (w) {
        if (verb) {
          /* '날'·'안' 같은 한 글자 동사 줄기는 두 글자 이상 낱말의 첫 글자일 때만 — '안 났고'의 '안'을 '안다'로 읽지 않게 */
          if (w.length > 1 && w.indexOf(form) === 0) n++;
          return;
        }
        if (w === form) { n++; return; }
        if (w.length === 2 && w.indexOf(form) === 0) { n++; return; }   /* '이가' → '이' */
        /* 조사를 뗀 낱말도 같은 말로 봅니다 — '물이' → '물' */
        var core = w.replace(/(이가|이는|이를|이은|이도|이에|이의|가는|이는|를|을|은|는|도|에|의|와|과|로|만|이|가)$/, '');
        if (core === form) n++;
      });
      return n;
    }
    tokens.forEach(function (w) { if (w.indexOf(form) >= 0) n++; });
    return n;
  }
  var CATW = { animal: '동물', nature: '자연', body: '몸', action: '행동',
    thing: '물건', people: '사람', place: '장소' };

  function match(text) {
    var h = norm(text);
    if (!h) return [];
    var tokens = words(String(text || ''));
    var out = [];
    ITEMS.forEach(function (it) {
      var score = 0;
      var hits = [];
      var vhits = 0;
      /* 이름이 그대로 나오면 가장 세게 */
      var nm = norm(it.name);
      if (nm.length >= 2 && h.indexOf(nm) >= 0) { score += 2; hits.push(it.name); }
      else if (nm.length === 1 && hitIn(tokens, nm, false) > 0) { score += 1.5; hits.push(it.name); }
      /* 태그 — 한 글자 태그는 낱말이 정확히 같을 때만, 두 번 나와도 1점까지만 더 */
      (FORMS[it.id] || []).forEach(function (t) {
        var best = 0;
        t.forms.forEach(function (f) {
          var c = hitIn(tokens, f, t.verb);
          if (c > best) best = c;
        });
        if (best > 0) {
          var len = norm(t.tag).length;
          score += (t.verb ? 3 : (len === 1 ? 1 : 2));
          if (best > 1 && len > 1) score += 1;
          if (t.verb) vhits += 1;
          if (hits.indexOf(t.tag) < 0) hits.push(t.tag);
        }
      });
      /* 갈래 이름이 나오면 약하게 */
      if (tokens.indexOf(CATW[it.cat] || '') >= 0) score += 1;
      if (score > 0) out.push({ item: it, score: score, hits: hits, vhits: vhits });
    });
    out.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.vhits !== a.vhits) return b.vhits - a.vhits;
      if (b.hits.length !== a.hits.length) return b.hits.length - a.hits.length;
      return b.item.name.length - a.item.name.length;
    });
    return out.slice(0, 3);
  }

  /* ── HTML ───────────────────────────────────────────────── */
  function omenChip(it) {
    return it.omen === 'care'
      ? '<span class="dm-om care">주의할 흐름</span>'
      : '<span class="dm-om good">좋은 흐름</span>';
  }
  function bodyHTML(it, withTags) {
    return '<div class="dm-body">' +
      '<p class="dm-sym">' + esc(it.symbol) + '</p>' +
      '<p class="dm-ow">' + omenChip(it) + ' ' + esc(it.omenWhy) + '</p>' +
      '<p class="dm-adv"><b>오늘의 조언</b> ' + esc(it.advice) + '</p>' +
      (withTags !== false && it.tags && it.tags.length
        ? '<p class="dm-tags">' + it.tags.map(function (t) {
            return '<span>' + esc(t) + '</span>'; }).join('') + '</p>'
        : '') +
      '</div>';
  }
  /* ── 무료 경계 ────────────────────────────────────────────
     원문은 그대로 두고 앞의 두 문장만 꺼냅니다(다시 쓰지 않음).
     그 아래는 목차와 분량만 — 유료 본문은 화면에 싣지 않습니다. */
  function sentences(s, n) {
    var t = String(s || '').trim();
    if (!t) return '';
    var out = [], buf = '';
    for (var i = 0; i < t.length; i++) {
      var ch = t.charAt(i);
      buf += ch;
      if (ch === '.' || ch === '?' || ch === '!') {
        var nx = t.charAt(i + 1);
        if (!nx || nx === ' ') {
          out.push(buf.trim()); buf = '';
          if (out.length >= n) break;
        }
      }
    }
    if (out.length < n && buf.trim()) out.push(buf.trim());
    return out.join(' ');
  }
  function freeOf(it) {
    var t = String(it.symbol || '').trim();
    var one = sentences(t, 1);
    if (!one) return '';
    if (one.length >= 70) return one;          /* 한 문장이 이미 길면 거기서 끝 */
    var two = sentences(t, 2);
    return two.length <= 110 ? two : one;     /* 두 문장을 넘나 두 문장까지 */
  }
  function charsOf(it) {
    return String(it.symbol || '').length + String(it.omenWhy || '').length + String(it.advice || '').length;
  }
  function round10(n) { return n < 100 ? n : Math.round(n / 10) * 10; }
  /* list: [{item}] — 첫 항목의 앞 두 문장은 이미 보여 준 것으로 치고 뺍니다. */
  function cutBlock(list, firstFree) {
    var CUT = window.STARLIT_CUT;
    if (!CUT) return '';
    var rest = 0, toc = [];
    list.forEach(function (r, i) {
      var it = r.item;
      var left = charsOf(it) - (firstFree && i === 0 ? freeOf(it).length : 0);
      if (left < 0) left = 0;
      rest += left;
      var label = it.title.indexOf(it.name) === 0 ? it.title : it.name + ' — ' + it.title;
      toc.push({ t: label, c: '약 ' + round10(left) + '자' });
    });
    toc.push({ t: '흐름 읽기', s: '좋은 흐름 · 주의할 흐름과 그 까닭' });
    toc.push({ t: '오늘 할 한 가지' });
    toc.push({ t: '꿈에 나온 낱말', s: '다음 꿈에서 찾을 단서' });
    return CUT.html({
      line: ['여기까지가 문 밖에서 보이는 것이다.',
        '문 안쪽은 네가 앉아야 열린다. 아래부터는 삯을 받는다.'],
      toc: toc,
      meta: list.length + '가지 · 약 ' + round10(rest) + '자',
      foot: '결제 수단을 붙이면 이 자리에서 열립니다. 지금은 목차까지만 보입니다.'
    });
  }
  function fill3(list) {
    if (list.length >= 3 || !list.length) return list;
    var have = {};
    list.forEach(function (r) { have[r.item.id] = 1; });
    var baseCat = list[0].item.cat;
    var pool = ITEMS.filter(function (it) { return !have[it.id] && it.cat === baseCat; })
      .concat(ITEMS.filter(function (it) { return !have[it.id] && it.cat !== baseCat; }));
    for (var i = 0; i < pool.length && list.length < 3; i++) {
      list.push({ item: pool[i], score: 0, hits: [], eased: true });
    }
    return list;
  }
  function cardHTML(it, hits, eased, opt) {
    opt = opt || {};
    var why = (hits && hits.length)
      ? '<p class="dm-why">이 꿈을 고른 낱말 — <b>' + hits.slice(0, 5).map(esc).join(' · ') + '</b></p>'
      : (eased ? '<p class="dm-why">같은 갈래에서 함께 놓아 둔 소재예요.</p>' : '');
    var body = opt.open
      ? bodyHTML(it)
      : (opt.free === false
        ? '<p class="dm-lk">아래부터 유료</p>'
        : '<p class="dm-free">' + esc(freeOf(it)) + '</p>');
    return '<article class="dm-card" id="dm-' + esc(it.id) + '">' +
      '<p class="dm-card-k">' + esc((CATS.filter(function (c) { return c.id === it.cat; })[0] || {}).name || '꿈') +
      ' · ' + esc(it.name) + '</p>' +
      '<h3 class="dm-card-t">' + esc(it.title) + '</h3>' + body + why + '</article>';
  }

  function resultHTML(list, text) {
    if (!list.length) {
      return '<div class="dm-empty"><b>적어 주신 글에서 아는 낱말을 찾지 못했어요.</b>' +
        '<p>아래 목록에서 소재를 직접 골라 보시거나, 꿈에 나온 사물 하나를 넣어 다시 적어 보세요. ' +
        '예: <b>뱀 · 이빨 · 물 · 돼지 · 거미</b></p></div>';
    }
    return '<div class="dm-res-head"><b>가까운 셋</b>' +
      '<span>' + ITEMS.length + '가지 가운데 골랐어요 · 점수 순</span></div>' +
      list.map(function (r, i) {
        return '<div class="dm-rank">' + (i + 1) + '</div>' +
          cardHTML(r.item, i === 0 ? r.hits : [], r.eased, { free: i === 0 });
      }).join('') + cutBlock(list, true);
  }

  function indexHTML() {
    var html = '';
    CATS.forEach(function (c) {
      var group = ITEMS.filter(function (it) { return it.cat === c.id; });
      if (!group.length) return;
      group.sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); });
      html += '<div class="dm-group" data-cat="' + c.id + '">' +
        '<p class="dm-ghead"><b>' + esc(c.name) + '</b><span>' + esc(c.desc) + '</span>' +
        '<i>' + group.length + '</i></p>' +
        group.map(function (it) {
          return '<button type="button" class="dm-row" data-dm-open="' + it.id + '">' +
            '<span class="dm-row-n">' + esc(it.name) + '</span>' +
            '<span class="dm-row-t">' + esc(it.title) + '</span>' +
            omenChip(it) + '</button>';
        }).join('') + '</div>';
    });
    return html;
  }

  function pageHTML() {
    var total = ITEMS.length;
    return '<div class="op-page dm">' +
      '<p class="dm-lead">간밤에 본 것을 떠올려 적어 보세요. 적어 주신 글에서 낱말만 뽑아 ' +
        '<b>' + total + '가지</b> 가운데 가까운 셋을 골라 드려요. 첫 소재는 앞의 두 문장까지, 그 아래는 목차만 보입니다.</p>' +

      '<form class="dm-form" data-dm-form>' +
        '<label class="dm-k" for="dmText">꿈에 나온 것</label>' +
        '<textarea id="dmText" class="dm-text" rows="4" data-dm-text ' +
          'placeholder="예: 마당 한가운데 큰 나무가 서 있었고, 나무 밑에 할머니가 앉아 계셨어요. 잎이 우수수 떨어졌는데 발이 떨어지지 않았어요.">' +
          (pendingText ? esc(pendingText) : '') + '</textarea>' +
        '<p class="dm-hint">누가 · 어디서 · 무슨 일 · 어떤 느낌 — 네 가지만 있으면 충분해요.</p>' +
        '<div class="dm-btns"><button type="submit" class="dm-go">꿈에서 가까운 셋 찾기</button>' +
        '<button type="button" class="dm-reset" data-dm-reset>지우기</button></div>' +
      '</form>' +

      '<div class="dm-out" data-dm-out hidden></div>' +

      '<section class="dm-index" id="dm-index">' +
        '<div class="dm-bar">' +
          '<div class="dm-search"><input type="search" data-dm-q autocomplete="off" ' +
            'placeholder="소재 이름으로 찾기 — 뱀, 이빨, 물, 돼지"></div>' +
          '<div class="dm-chips" data-dm-cats></div>' +
        '</div>' +
        '<p class="dm-count" data-dm-count></p>' +
        '<div class="dm-pick" data-dm-pick hidden></div>' +
        '<div class="dm-list" data-dm-list>' + indexHTML() + '</div>' +
      '</section>' +

      '<section class="dm-how">' +
        '<p class="dm-how-k">해설 읽는 법</p>' +
        '<p>꿈은 미래를 정하지 않습니다. 대신 지금 마음이 어디를 보고 있는지 알려 줍니다. ' +
        '상징에서 장면을 먼저 확인하고, 길흉은 겁이 아니라 방향으로 읽으세요. ' +
        '마지막 조언은 오늘 실제로 해 볼 수 있는 한 가지입니다.</p>' +
        '<p class="dm-note">꿈해몽은 오락과 자기 이해를 위한 글이며, 의학적·법적·재무적 조언이 아닙니다.</p>' +
      '</section>' +
    '</div>';
  }

  /* ── 화면 조립 ──────────────────────────────────────────── */
  function wire(host) {
    var out = host.querySelector('[data-dm-out]');
    var pick = host.querySelector('[data-dm-pick]');
    var list = host.querySelector('[data-dm-list]');
    var count = host.querySelector('[data-dm-count]');
    var q = host.querySelector('[data-dm-q]');
    var chips = host.querySelector('[data-dm-cats]');
    var form = host.querySelector('[data-dm-form]');
    var text = host.querySelector('[data-dm-text]');
    var state = { cat: 'all', q: '' };

    /* 갈래 칩 */
    var chipHTML = '<button type="button" class="dm-chip on" data-dm-cat="all">전체 <i>' + ITEMS.length + '</i></button>';
    CATS.forEach(function (c) {
      var n = ITEMS.filter(function (it) { return it.cat === c.id; }).length;
      chipHTML += '<button type="button" class="dm-chip" data-dm-cat="' + c.id + '">' + esc(c.name) + ' <i>' + n + '</i></button>';
    });
    chips.innerHTML = chipHTML;

    function visible(it) {
      if (state.cat !== 'all' && it.cat !== state.cat) return false;
      var s = state.q.trim();
      if (!s) return true;
      var n = norm(s);
      if (it.name.indexOf(s) >= 0 || it.title.indexOf(s) >= 0) return true;
      if (choSeq(it.name).indexOf(s) >= 0 && /^[ㄱ-ㅎ]+$/.test(s)) return true;
      var hay = norm([it.name, it.title, (it.tags || []).join(' ')].join(' '));
      return hay.indexOf(n) >= 0;
    }

    function rank(it) {
      var s = state.q.trim();
      if (!s) return 0;
      var n = norm(s);
      if (it.name === s) return 0;
      if (it.name.indexOf(s) >= 0 || norm(it.name).indexOf(n) >= 0) return 1;
      if (/^[ㄱ-ㅎ]+$/.test(s) && choSeq(it.name).indexOf(s) >= 0) return 2;
      if (it.title.indexOf(s) >= 0) return 2;
      if ((it.tags || []).some(function (t) { return t === s; })) return 3;
      if (norm([it.name, it.title, (it.tags || []).join(' ')].join(' ')).indexOf(n) >= 0) return 4;
      return 9;
    }
    function drawList() {
      var shown = 0;
      var searching = !!state.q.trim();
      var qbox = list.querySelector('.dm-qlist');
      if (!searching && qbox) { qbox.remove(); qbox = null; }
      CATS.forEach(function (c) {
        var g = list.querySelector('[data-cat="' + c.id + '"]');
        if (!g) return;
        var n = 0;
        ITEMS.forEach(function (it) {
          if (it.cat !== c.id) return;
          var row = g.querySelector('[data-dm-open="' + it.id + '"]');
          if (!row) return;
          var ok = searching ? rank(it) < 9 : visible(it);
          row.hidden = !ok;
          if (ok) n++;
        });
        g.hidden = n === 0 || searching;
        shown += n;
      });
      /* 낱말을 치면 갈래 구분 없이 관련도 순으로 한 줄씩 */
      if (searching) {
        if (!qbox) {
          qbox = document.createElement('div');
          qbox.className = 'dm-qlist';
          list.insertBefore(qbox, list.firstChild);
        }
        var arr = ITEMS.map(function (it) { return [rank(it), it]; })
          .filter(function (x) { return x[0] < 9; })
          .sort(function (a, b) {
            if (a[0] !== b[0]) return a[0] - b[0];
            return a[1].name.localeCompare(b[1].name, 'ko');
          });
        qbox.innerHTML = '';
        arr.forEach(function (x) {
          var it = x[1];
          var b2 = document.createElement('button');
          b2.type = 'button'; b2.className = 'dm-row';
          b2.setAttribute('data-dm-open', it.id);
          b2.innerHTML = '<span class="dm-row-n">' + esc(it.name) + '</span>' +
            '<span class="dm-row-t">' + esc(it.title) + '</span>' + omenChip(it);
          qbox.appendChild(b2);
        });
      }
      count.innerHTML = shown === ITEMS.length
        ? '<b>' + ITEMS.length + '</b>가지가 모두 있습니다. 이름을 치거나 갈래를 골라 보세요.'
        : '<b>' + ITEMS.length + '</b>가지 가운데 <b>' + shown + '</b>가지를 보여 드려요.';
      var empty = list.querySelector('.dm-none');
      if (!shown && !empty) {
        var p = document.createElement('p');
        p.className = 'dm-none';
        p.textContent = '찾는 소재가 없습니다. 다른 낱말로 한 번 더 쳐 보세요. 예: 뱀 · 이빨 · 물 · 돼지 · 거미';
        list.appendChild(p);
      } else if (shown && empty) {
        empty.remove();
      }
    }

    function openItem(id) {
      var it = byId[id];
      if (!it) return;
      pick.innerHTML = '<button type="button" class="dm-close" data-dm-close aria-label="닫기">✕</button>' +
        cardHTML(it, [], false, { free: true }) + cutBlock([{ item: it }], true);
      pick.hidden = false;
      var barEl = host.querySelector('.dm-bar');
      var gap = barEl ? (barEl.getBoundingClientRect().bottom + 8) : 104;
      var y = pick.getBoundingClientRect().top + (window.pageYOffset || 0) - gap;
      if (y < 0) y = 0;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      Array.prototype.forEach.call(list.querySelectorAll('.dm-row'), function (r) {
        r.classList.toggle('on', r.getAttribute('data-dm-open') === id);
      });
    }

    function run(textValue) {
      var list3 = fill3(match(textValue));
      out.hidden = false;
      out.innerHTML = resultHTML(list3, textValue);
      saveDream(textValue, list3);
      if (list3.length) {
        out.scrollIntoView({ block: 'start' });
      }
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      run(text.value);
    });
    host.querySelector('[data-dm-reset]').addEventListener('click', function () {
      text.value = '';
      out.hidden = true;
      out.innerHTML = '';
      if (!pick.hidden) { pick.hidden = true; pick.innerHTML = ''; }
      text.focus();
    });
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dm-cat]');
      if (!b) return;
      state.cat = b.getAttribute('data-dm-cat');
      Array.prototype.forEach.call(chips.querySelectorAll('.dm-chip'), function (x) {
        x.classList.toggle('on', x === b);
      });
      drawList();
    });
    q.addEventListener('input', function () {
      state.q = q.value;
      drawList();
    });
    list.addEventListener('click', function (e) {
      var r = e.target.closest('[data-dm-open]');
      if (!r) return;
      openItem(r.getAttribute('data-dm-open'));
    });
    pick.addEventListener('click', function (e) {
      if (e.target.closest('[data-dm-close]')) {
        pick.hidden = true;
        pick.innerHTML = '';
        Array.prototype.forEach.call(list.querySelectorAll('.dm-row.on'), function (r) {
          r.classList.remove('on');
        });
      }
    });

    drawList();
    /* 방 입장 화면에서 넘겨받은 꿈 한 줄이 있으면 그대로 풉니다 */
    if (pendingText) {
      var pv = pendingText;
      pendingText = '';
      text.value = pv;
      run(pv);
    }
  }

  /* 마지막 꿈 한 줄 — 통합 뽑기(js/unified.js)가 읽습니다. 이 기기에만 저장. */
  var DREAM_KEY = 'starlit.dreams';
  function saveDream(textValue, list3) {
    try {
      var a = JSON.parse(localStorage.getItem(DREAM_KEY) || '[]');
      if (!Array.isArray(a)) a = [];
      var top = list3 && list3[0] && list3[0].item;
      a.unshift({
        at: Date.now(), text: String(textValue || '').slice(0, 300),
        name: top ? top.name : '', cat: top ? top.cat : ''
      });
      localStorage.setItem(DREAM_KEY, JSON.stringify(a.slice(0, 20)));
    } catch (e) {}
  }
  function lastDream() {
    try {
      var a = JSON.parse(localStorage.getItem(DREAM_KEY) || '[]');
      return (Array.isArray(a) && a[0]) ? a[0] : null;
    } catch (e) { return null; }
  }

  window.DREAM = {
    match: match,
    last: lastDream,
    steps: function () {
      return [{
        id: 'dream',
        k: '꿈해몽 · ' + ITEMS.length + '가지',
        t: '간밤의 꿈을 한 줄 적어 보세요',
        hideNext: true,
        html: pageHTML(),
        wire: wire
      }];
    },
    get pending() { return pendingText; },
    set pending(v) { pendingText = String(v || ''); }
  };
}());
