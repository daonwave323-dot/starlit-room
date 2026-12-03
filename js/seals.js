/* 별빛 서재 · 행성 인장 애드온 (2026-12-04)
   ─────────────────────────────────────────────────────────────
   인장은 단독 상품이 아닙니다. 유료 결제 화면 안의 '선택 추가'입니다.

   상품 구조 (2026-12-04 원강 님 확정 — 상품마다 같은 값)
     · 인장 1장 1,900원 — 인장 1장 + 왜 이 인장인지 조합 판단 3~5줄 + 해설 1장 + 인쇄용 파일(PNG·PDF)
     · 3종 세트 4,900원 — 인장 3종 + 조합 해설. 종합 리포트(19,900원) 화면에서만 보입니다.
       (1장 1,900 × 3 = 5,700원에서 조금 깎은 값 — '두 장 값에 한 장 더'로 읽히게)

   붙는 자리 (세 곳뿐)
     · 내 차트(2,900) → 출생차트에서 각도가 가장 좁은 행성
     · 타로 세 장(4,900) → 뽑은 카드의 원소  (한 장 2,900에는 붙이지 않습니다 — 2026-12-04 원강 님 확정)
     · 종합 리포트(19,900) → 부족한 원소 + 약한 행성 (세트는 여기서만)
   같은 사람의 여러 축이 같은 인장을 가리키면 한 장으로 합칩니다(중복 금지).

   문양: assets/img/seals/{이름}.svg — work/starlit-seals/svg/ 에서 만든 창작 도안(18종).
   저작권 있는 원본 도해를 옮긴 것이 아닙니다.

   결제는 아직 열지 않았습니다(js/config.js PAYWALL_READY=false).
   여기서는 고른 값과 합계만 화면에 반영하고, 파일 전송은 붙이지 않습니다.
*/
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  /* ── 0. 값 — 이 표 하나에서만 정합니다 (2026-12-04 원강 님 확정) ─────────────
     인장 1장 1,900원 · 3종 세트 4,900원. 차트·타로·종합 리포트 모두 같은 값입니다.
     · 어떤 상품에 어떤 추가 상품이 붙는지는 js/catalog.js 의 products[].addons 가 정합니다.
     · 값은 아래 ADDON_PRICE 한 곳에만 적고, 상품별로 달라질 때만 ADDON_PRICE_BY_PRODUCT 에 적습니다.
     화면 표기·합계·결제 줄·결제 시트는 모두 이 값을 읽어 쓰므로, 숫자를 화면마다 따로 적지 않습니다. */
  var ADDON_PRICE = { seal: 1900, 'seal-set': 4900 };
  var ADDON_PRICE_BY_PRODUCT = {};         /* 예: { chart: { seal: 1900 } } — 지금은 비어 있습니다(전 상품 공통) */
  var PRICE = ADDON_PRICE.seal;            /* 1,900 — 1장 */
  var SET_PRICE = ADDON_PRICE['seal-set']; /* 4,900 — 3종 세트(종합 리포트에서만) */
  var KEY = 'starlit.addon.seal';
  var KEY_ALCHEMY = 'starlit.addon.alchemy';
  var INTENT_MAX = 256;

  /* ── 도안 경로는 이 두 줄에서만 정합니다 (2026-12-04 지시) ────────────────
     · 원본: work/starlit-seals/svg/{slug}.svg → assets/img/seals/{slug}.svg
     · 작은 크기 변형: work/starlit-seals/svg/small/{slug}.svg → assets/img/seals/small/{slug}.svg
       (작은 크기에서 테두리가 흐려지는 문제로 따로 나올 예정 — 아직 없으면 원본을 씁니다)
     그림만 새로 그려 갈아 끼울 때는 이 폴더에 같은 이름으로 넣으면 코드는 그대로입니다. */
  var ASSET = 'assets/img/seals/';
  var SMALL_ASSET = ASSET + 'small/';
  var SMALL_READY = false;      /* small 세트를 복사해 넣은 뒤 true 로 바꿉니다 */
  var SMALL_MAX = 128;          /* 이 크기(px) 이하의 카드 미리보기는 small 세트를 씁니다 */
  function sealSrc(slug, size) {
    return (SMALL_READY && size && size <= SMALL_MAX ? SMALL_ASSET : ASSET) + slug + '.svg';
  }

  /* ── 1. 인장 18종 ────────────────────────────────────────────
     이름·원소·행성·한 줄 성격은 work/starlit-seals/인장-18종-목록.md 와 같은 값입니다.
     '이 인장은 OO행성의 힘을 가진다'고 단정하지 않고 '~의 성격'으로만 적습니다. */
  var SEALS = {
    protect:  { ko: '보호',    el: '흙', pl: '토성', line: '경계를 세우고 흔들리지 않게 붙드는 성격', when: '새 일을 시작하기 전, 내 자리를 지켜야 할 때' },
    defense:  { ko: '방어',    el: '불', pl: '화성', line: '들어오는 것을 막아 서는 성격', when: '부탁이 부담스럽거나 마음이 흔들릴 때' },
    wealth:   { ko: '재물',    el: '불', pl: '목성', line: '쌓이고 넓어지는 흐름을 담는 성격', when: '돈의 흐름을 정리하고 세어 볼 때' },
    bond:     { ko: '관계',    el: '흙', pl: '금성', line: '두 사람 사이에 놓이는 자리의 성격', when: '연락이 끊긴 사이를 다시 잇고 싶을 때' },
    allure:   { ko: '매력',    el: '공기', pl: '금성', line: '사람의 시선이 머무는 성격', when: '처음 만나는 자리, 보여 주는 날' },
    wish:     { ko: '소원',    el: '불', pl: '목성', line: '바라는 쪽으로 마음을 모으는 성격', when: '바라는 것을 구체적으로 적어 둘 때' },
    heal:     { ko: '치유',    el: '물', pl: '달',   line: '천천히 채워지고 풀려 가는 성격', when: '쉬어야 하는 걸 알면서 미루고 있을 때' },
    tide:     { ko: '감정',    el: '물', pl: '달',   line: '밀물과 썰물처럼 오갔다 빠지는 성격', when: '감정의 높낮이가 심한 날' },
    purify:   { ko: '정화',    el: '불', pl: '태양', line: '묵은 것을 씻어 내리는 성격', when: '묵은 것을 버리고 방을 비울 때' },
    travel:   { ko: '여행',    el: '공기', pl: '수성', line: '길을 찾고 옮겨 가는 성격', when: '낯선 곳으로 떠나거나 길을 바꿀 때' },
    drive:    { ko: '추진',    el: '불', pl: '화성', line: '멈춰 있던 것을 밀어 올리는 성격', when: '미뤄 둔 일의 첫 단계를 열 때' },
    focus:    { ko: '집중',    el: '불', pl: '화성', line: '한 점으로 모아 좁히는 성격', when: '해야 할 일이 많아 하나도 못 잡을 때' },
    intuition:{ ko: '직관',    el: '물', pl: '달',   line: '말이 되기 전에 먼저 알아차리는 성격', when: '설명하기 어려운 느낌이 결정을 막을 때' },
    study:    { ko: '학문',    el: '공기', pl: '수성', line: '읽고 쌓아 올리는 성격', when: '배움을 오래 끌고 가야 할 때' },
    wisdom:   { ko: '지혜',    el: '공기', pl: '수성', line: '여러 조각을 하나로 꿰는 성격', when: '같은 고민이 반복되어 물음을 바꿔 볼 때' },
    honor:    { ko: '인정',    el: '불', pl: '태양', line: '드러나고 환해지는 자리의 성격', when: '애쓴 것을 스스로에게 확인해 줄 때' },
    close:    { ko: '정리',    el: '흙', pl: '토성', line: '열어 둔 것을 닫고 매듭짓는 성격', when: '끝내야 할 일에 마침표를 찍을 때' },
    begin:    { ko: '새 시작', el: '불', pl: '태양', line: '열린 자리에서 다시 일어서는 성격', when: '멈춘 뒤 다시 첫걸음을 뚫을 때' }
  };

  /* 원소 하나에 인장 하나 — '덜 꺼내 쓰는 원소'에 곧바로 붙는 자리.
     같은 원소에 여러 인장이 있어도 추천은 한 장만 냅니다(사람이 고르는 목록이 아니라 우리가 고르는 한 장). */
  var EL_PICK = { '불': 'drive', '물': 'heal', '공기': 'wisdom', '흙': 'close' };

  /* 행성 하나에 인장 하나 — 각도가 좁은(=다른 자리와 덜 이어진) 행성에 붙는 자리. */
  var PL_PICK = {
    sun: 'honor', moon: 'intuition', mercury: 'study', venus: 'bond', mars: 'focus',
    jupiter: 'wish', saturn: 'protect', uranus: 'begin', neptune: 'heal', pluto: 'close'
  };
  var PL_KO = { sun: '태양', moon: '달', mercury: '수성', venus: '금성', mars: '화성',
    jupiter: '목성', saturn: '토성', uranus: '천왕성', neptune: '해왕성', pluto: '명왕성' };
  var PL_ORDER = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

  /* 타로 수트 → 원소. 메이저 카드는 카드 데이터의 element를 그대로 씁니다. */
  var SUIT_EL = { wands: '불', cups: '물', swords: '공기', pentacles: '흙' };

  var BASE = { chart: 2900, tarot: 2900, full: 19900 };
  var SCREEN_KO = { chart: '내 차트', tarot: '타로', full: '종합 리포트' };
  var FIXED = ['효과를 보장하지 않습니다', '의학·법률·투자 조언이 아닙니다', '디지털 상품은 다운로드 후 환불되지 않습니다'];

  /* ── 2. 작은 도우미 ─────────────────────────────────────── */
  function josa(word, a, b) {
    var s = String(word || ''), c = s.charCodeAt(s.length - 1);
    var jong = (c >= 0xAC00 && c <= 0xD7A3) ? (c - 0xAC00) % 28 !== 0 : false;
    return s + (jong ? a : b);
  }
  function pctText(v) { var n = Math.round(v * 10) / 10; return (n % 1 === 0) ? String(n) : n.toFixed(1); }
  function esc(s) { return S.esc(String(s == null ? '' : s)); }
  function won(n) { return S.won(n); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); }

  /* 상품 id(js/catalog.js)로 값을 찾습니다 — catalog 의 addons 목록에 없는 상품이면 0. */
  function productById(id) {
    var list = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function addonPrice(id, kind) {
    var p = productById(id);
    if (!p || (p.addons || []).indexOf(kind) < 0) return 0;
    var row = ADDON_PRICE_BY_PRODUCT[id];
    return (row && row[kind]) || ADDON_PRICE[kind] || 0;
  }
  /* 화면 이름 ↔ 상품 id (타로는 한 장·세 장 모두 'seal' 을 답니다) */
  var SCREEN_PRODUCT = { chart: 'chart', tarot: 'tarot-one', full: 'full' };
  var PRODUCT_SCREEN = { 'chart': 'chart', 'tarot-one': 'tarot', 'tarot-three': 'tarot', 'full': 'full' };
  function sealOne(screen) { return addonPrice(SCREEN_PRODUCT[screen], 'seal') || PRICE; }
  function sealSet(screen) { return screen === 'full' ? (addonPrice('full', 'seal-set') || SET_PRICE) : 0; }

  /* ── 3. 고른 값 보관 (이 브라우저에만) ───────────────────────
     이름·의도는 사람이 직접 적은 개인 정보라 서버로 보내지 않습니다.
     공유 카드에도 넣지 않습니다(js/share.js 가 이 값을 읽지 않음). */
  function read() {
    var d = { name: '', intent: '', on: {}, set: {} };
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && typeof v === 'object') {
        d.name = typeof v.name === 'string' ? v.name.slice(0, 40) : '';
        d.intent = typeof v.intent === 'string' ? v.intent.slice(0, INTENT_MAX) : '';
        d.on = (v.on && typeof v.on === 'object') ? v.on : {};
        d.set = (v.set && typeof v.set === 'object') ? v.set : {};
      }
    } catch (e) {}
    return d;
  }
  function write(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
  }
  function isOn(screen) { return !!read().on[screen]; }
  function isSet() { return !!read().set.full; }
  function alchemyOn() { try { return localStorage.getItem(KEY_ALCHEMY) === '1'; } catch (e) { return false; } }

  /* ── 4. 축 → 인장 고르기 ────────────────────────────────── */

  /* 원소 축 : 가장 적게 잡힌 원소 */
  function pickElement(t) {
    if (!t) return null;
    var el = t.weakest, idx = ['불', '물', '공기', '흙'].indexOf(el);
    var id = EL_PICK[el];
    var lines = ['네 원소 가운데 ' + josa(el, '이', '가') + ' ' + pctText(t.pct[idx]) + '%로 가장 적게 잡혔습니다.'];
    var L = window.ELEMENTS && window.ELEMENTS.LINES;
    var s = L && L[el] && L[el][(t.state && t.state[el]) || 'low'];
    if (s && s[0]) {
      /* 원소 진단 문장이 '불이 적게 잡혔습니다'로 시작하면 바로 위 줄과 겹치므로 그 앞문장만 떼어 냅니다. */
      var tail = s[0].indexOf(el) === 0 ? s[0].replace(/^[^.]+\.[\s]*/, '') : s[0];
      if (tail) lines.push(tail);
    }
    lines.push('그래서 ' + el + '의 성격을 가진 ' + SEALS[id].ko + ' 인장을 골랐습니다 — ' + SEALS[id].when + '.');
    return { id: id, axis: 'element', axisKo: '부족한 원소', head: el + ' ' + pctText(t.pct[idx]) + '%', lines: lines, el: el, pct: t.pct[idx] };
  }

  /* 차트 축 : 각을 가장 적게 맺은 행성 */
  function aspectCounts(ch) {
    var c = {}, list = (ch && ch.aspects) || [];
    list.forEach(function (a) {
      [a.a, a.b].forEach(function (k) {
        if (PL_ORDER.indexOf(k) >= 0) c[k] = (c[k] || 0) + 1;
      });
    });
    PL_ORDER.forEach(function (k) { if (!(k in c)) c[k] = 0; });
    return c;
  }
  function weakestPlanet(ch) {
    if (!ch || !ch.planets || !ch.planets.length) return null;
    var c = aspectCounts(ch), best = null;
    PL_ORDER.forEach(function (k) { if (best === null || c[k] < c[best]) best = k; });
    var total = 0; PL_ORDER.forEach(function (k) { total += c[k]; });
    return { key: best, count: c[best], avg: Math.round(total / PL_ORDER.length * 10) / 10, all: c };
  }
  function pickChart(ch) {
    var w = weakestPlanet(ch);
    if (!w) return null;
    var ko = PL_KO[w.key], id = PL_PICK[w.key], sd = SEALS[id];
    var lines = ['출생차트에서 ' + josa(ko, '은', '는') + ' 다른 점들과 각을 ' + w.count + '개만 맺었습니다' +
      (w.count === 0 ? ' — 하나도 이어지지 않은 자리입니다.' : '.')];
    lines.push('각이 적은 행성은 다른 자리와 덜 엮여 있어, 그 기능이 혼자 쓰일 때 가장 흐려집니다(열 행성 평균 ' + w.avg + '개).');
    lines.push('그래서 ' + josa(sd.ko, '을', '를') + ' 골랐습니다 — ' + sd.line + '. ' + sd.when + ' 쓰는 자리입니다.');
    return { id: id, axis: 'chart', axisKo: '약한 행성', head: ko + ' 각 ' + w.count + '개', lines: lines, planet: ko, count: w.count };
  }

  /* 타로 축 : 뽑은 카드의 원소 (세 장이면 가장 많은 원소, 같으면 마지막 카드) */
  function cardEl(card) {
    if (!card) return null;
    if (card.element) return card.element;
    if (card.suit && SUIT_EL[card.suit]) return SUIT_EL[card.suit];
    return null;
  }
  function pickCards(cards) {
    if (!cards || !cards.length) return null;
    var cnt = {}, order = [];
    cards.forEach(function (c) {
      var el = cardEl(c);
      if (!el) return;
      if (!cnt[el]) { cnt[el] = 0; order.push(el); }
      cnt[el]++;
    });
    if (!order.length) return null;
    var el = order[0], pick = 0, lastIdx = -1;
    order.forEach(function (k) { if (cnt[k] > cnt[el]) el = k; });
    /* 동률이면 마지막에 놓인 카드(세 장이면 '앞으로 자리')의 원소를 씁니다. */
    var tie = order.filter(function (k) { return cnt[k] === cnt[el]; });
    if (tie.length > 1) {
      for (var i = cards.length - 1; i >= 0; i--) {
        if (tie.indexOf(cardEl(cards[i])) >= 0) { el = cardEl(cards[i]); lastIdx = i; break; }
      }
    }
    /* 문장에 대표로 세울 카드 — 고른 원소를 가진 카드 중 마지막에 놓인 장 */
    for (var j = cards.length - 1; j >= 0; j--) {
      if (cardEl(cards[j]) === el) { pick = j; break; }
    }
    var id = EL_PICK[el], sd = SEALS[id];
    var names = cards.map(function (c) { return c.ko || (c.card && c.card.ko) || ''; }).filter(Boolean);
    var lead = names[pick] || names[0] || '카드';
    var lines = ['뽑은 ' + lead + (names.length > 1 ? ' — 세 장 가운데 ' + el + '이 ' + cnt[el] + '장으로 가장 많은 자리입니다.' : '는 ' + el + '의 자리입니다.')];
    if (names.length > 1) lines[0] = '뽑은 ' + names.join(' · ') + ' 가운데 ' + el + '이 ' + cnt[el] + '장으로 가장 많습니다.';
    var isMajor = !(cards[pick] && cards[pick].suit);
    lines.push(el + '은 ' + (window.ELEMENTS && window.ELEMENTS.META && window.ELEMENTS.META[el] ? window.ELEMENTS.META[el].domain : '') + ' 쪽 이야기를 하는 ' + (isMajor ? '자리' : '수트') + '입니다.');
    lines.push('그래서 ' + sealtime(sd) + ' — ' + sd.when + ' 쓰는 자리입니다.');
    return { id: id, axis: 'tarot', axisKo: '뽑은 카드', head: el + ' · ' + lead, lines: lines, el: el, cards: names };
  }
  function sealtime(sd) { return josa(sd.ko, '을', '를') + ' 골랐습니다'; }

  /* ── 5. 축을 합치기 — 같은 인장이 두 축에서 나오면 한 장 ─────── */
  function merge(picks) {
    var out = [], by = {};
    picks.filter(Boolean).forEach(function (p) {
      if (by[p.id]) { by[p.id].axes.push(p); return; }
      var o = { id: p.id, axes: [p] };
      by[p.id] = o; out.push(o);
    });
    out.forEach(function (o) {
      o.seal = SEALS[o.id];
      o.primary = o.axes[0];
      if (o.axes.length > 1) {
        var extra = o.axes.slice(1).map(function (a) { return a.axisKo + '에서는 ' + a.head + ' → 같은 ' + o.seal.ko; });
        o.mergedNote = extra.join(' · ') + '. 두 축이 같은 자리를 가리켜 한 장으로 합쳤습니다.';
      }
    });
    return out;
  }

  /* 세트(3종) — 합쳐서 3종이 안 되면 원소가 적게 잡힌 순서로 채웁니다. */
  function fillSet(list, t) {
    var out = list.slice(0, 3);
    if (out.length >= 3 || !t) return out;
    var ELS = ['불', '물', '공기', '흙'].slice().sort(function (a, b) {
      return t.weights[a] - t.weights[b];
    });
    ELS.forEach(function (el) {
      if (out.length >= 3) return;
      var id = EL_PICK[el];
      if (out.some(function (o) { return o.id === id; })) return;
      out.push({ id: id, seal: SEALS[id], primary: { axis: 'element', axisKo: '덜 쓰는 원소', head: el + ' ' + pctText(t.pct[ELS_ORDER.indexOf(el)]) + '%', lines: [] }, axes: [], filled: true });
    });
    return out;
  }
  var ELS_ORDER = ['불', '물', '공기', '흙'];

  /* ── 6. 화면별 계획 ────────────────────────────────────── */
  function birthCtx(opts) {
    var ch = (opts && opts.chart) || (S.birth() ? S.chartOf(S.birth()) : null);
    var t = null;
    if (window.ELEMENTS && window.ELEMENTS.tally) {
      try { t = window.ELEMENTS.tally((opts && opts.birth) || S.birth()); } catch (e) { t = null; }
    }
    return { chart: ch, tally: t, cards: (opts && opts.cards) || null };
  }

  function plan(screen, opts) {
    var ctx = birthCtx(opts);
    var picks;
    if (screen === 'tarot') picks = [pickCards(ctx.cards)];
    else if (screen === 'chart') picks = [pickChart(ctx.chart), pickElement(ctx.tally)];
    else picks = [pickElement(ctx.tally), pickChart(ctx.chart), pickCards(ctx.cards)];
    var list = merge(picks);
    return {
      screen: screen, chart: ctx.chart, tally: ctx.tally,
      list: list,
      primary: list[0] || null,
      set: screen === 'full' ? fillSet(list, ctx.tally) : list
    };
  }

  /* 결과물에 들어갈 조합 판단 3~5줄 — 근거(원소·행성·카드)를 문장 안에 남깁니다. */
  function judge(p) {
    if (!p || !p.primary) return [];
    var o = p.primary, sd = o.seal, lines = [];
    o.axes[0].lines.forEach(function (s) { lines.push(s); });
    if (o.mergedNote) lines.push(o.mergedNote);
    else if (p.list.length > 1) {
      lines.push('나머지 축에서는 ' + p.list.slice(1).map(function (x) {
        return x.seal.ko + '(' + x.primary.head + ')';
      }).join(', ') + '을 골랐습니다 — 세트로 고르면 함께 들어갑니다.');
    }
    var st = read();
    var closing = '이 인장은 결과를 약속하는 물건이 아니라, ' + sd.line + '을 오늘 어디에 두겠다는 표식으로 씁니다';
    if (st.intent) lines.push('적어 주신 의도 "' + st.intent.slice(0, 30) + (st.intent.length > 30 ? '…' : '') + '"는 해설 1장에 그대로 새깁니다.');
    lines.push(closing + '.');
    while (lines.length > 5) lines.splice(lines.length - 2, 1);
    return lines;
  }

  /* ── 7. 화면 조각 ─────────────────────────────────────── */
  function imgHTML(id, size) {
    var sd = SEALS[id];
    return '<img class="sb-img" src="' + sealSrc(id, size) + '" width="' + size + '" height="' + size +
      '" alt="' + esc(sd.ko) + ' 인장 미리보기(회색)" loading="lazy" decoding="async">';
  }

  function previewHTML(p, setMode) {
    if (!p) return '';
    if (setMode && p.set && p.set.length) {
      return '<div class="sb-set-prev">' + p.set.map(function (o) {
        return '<figure class="sb-set-fig">' + imgHTML(o.id, 56) +
          '<figcaption>' + esc(o.seal.ko) + '</figcaption></figure>';
      }).join('') + '</div>' +
        '<p class="sb-why">세 축이 가리킨 인장을 한 장씩, 겹치는 것은 합쳐 <b>' + p.set.length + '종</b>으로 골랐습니다. ' +
        '세트는 조합 해설 한 장을 함께 보냅니다.</p>';
    }
    var o = p.primary, sd = o.seal;
    var lines = o.primary.lines.slice(0, 3);
    return '<div class="sb-prev">' +
      '<figure class="sb-fig">' + imgHTML(o.id, 84) + '<figcaption>미리보기</figcaption></figure>' +
      '<div class="sb-prev-tx">' +
        '<p class="sb-k2">' + esc(o.primary.axisKo) + ' · ' + esc(o.primary.head) + '</p>' +
        '<b class="sb-name">' + esc(sd.ko) + '의 인장</b>' +
        '<p class="sb-why">' + lines.map(esc).join(' ') + '</p>' +
      '</div></div>';
  }

  function sumHTML(screen, price) {
    var st = read(), on = !!st.on[screen];
    var set = screen === 'full' && !!st.set.full;
    var add = on ? (set && sealSet(screen) ? sealSet(screen) : sealOne(screen)) : 0;
    var alch = (screen === 'full' && alchemyOn()) ? 4900 : 0;
    var total = price + alch + add;
    var parts = [SCREEN_KO[screen] + ' ' + won(price) + '원'];
    if (alch) parts.push('연금술 단계 해석 ' + won(alch) + '원');
    if (add) parts.push('인장 ' + (set ? '3종 세트 ' : '1장 ') + won(add) + '원');
    return '<p class="sb-sum-parts">' + parts.join(' + ') + '</p>' +
      '<p class="sb-sum"><span>' + (add ? '합계' : '지금 합계') + '</span><b data-seal-sum>' + won(total) + '원</b></p>';
  }

  function blockHTML(screen, opts) {
    opts = opts || {};
    var p = plan(screen, opts);
    if (!p.primary) return '';
    var st = read();
    var on = !!st.on[screen];
    var set = screen === 'full' && !!st.set.full;
    var price = opts.price || (screen === 'tarot' ? 2900 : BASE[screen]);
    var one = sealOne(screen), setP = sealSet(screen);
    /* 접힌 줄의 값은 지금 담긴 모습을 따릅니다 — 세트를 담았으면 세트 값, 아니면 1장 값 */
    var headPrice = (on && set && setP) ? setP : one;
    var head = p.primary.seal.ko;
    return '<details class="seal-box" data-seal-box data-seal-screen="' + screen + '" data-seal-price="' + price + '"' + (on ? ' data-seal-on="1"' : '') + '>' +
      '<summary class="sb-head">' +
        '<span class="sb-head-tx">' +
          '<span class="sb-k">선택 추가</span>' +
          '<b>행성 인장</b>' +
          '<span class="sb-head-sub">추천 · ' + esc(head) + ' 인장' + (on ? ' · <em>담았습니다</em>' : '') + '</span>' +
        '</span>' +
        '<span class="sb-head-price"><b>+' + won(headPrice) + '원</b><i class="sb-chev" aria-hidden="true"></i></span>' +
      '</summary>' +
      '<div class="sb-body">' +
        '<p class="sb-lead">지금 읽은 ' + (screen === 'tarot' ? '카드' : screen === 'chart' ? '차트' : '차트와 원소') +
          '에서 한 장을 골랐습니다. 인장 1장 + 왜 이 인장인지 조합 판단 + 해설 1장 + 인쇄용 파일을 함께 보냅니다.</p>' +
        '<div data-seal-prev>' + previewHTML(p, set) + '</div>' +
        '<div class="sb-fields">' +
          '<label class="sb-field"><span>이름</span>' +
            '<input type="text" name="seal-name" maxlength="40" autocomplete="off" placeholder="인장과 해설에 새길 이름" value="' + esc(st.name) + '"></label>' +
          '<label class="sb-field"><span>의도 <i>256자 이내 · 선택</i></span>' +
            '<textarea name="seal-intent" rows="2" maxlength="' + INTENT_MAX + '" placeholder="이 인장을 어디에 두고 쓸지 한 줄">' + esc(st.intent) + '</textarea>' +
            '<em class="sb-count" data-seal-count>' + st.intent.length + ' / ' + INTENT_MAX + '</em></label>' +
        '</div>' +
        '<label class="sb-switch">' +
          '<input type="checkbox" data-seal-switch' + (on ? ' checked' : '') + '>' +
          '<span class="sb-switch-tx"><b>인장 ' + (set && on ? '3종 세트' : '1장') + ' 함께 받기</b>' +
          '<span>' + (set && on ? '인장 3종 + 조합 해설' : '인장 1장 + 조합 판단 + 해설 1장') + '</span></span>' +
          '<span class="sb-switch-p">' + won(set && on && setP ? setP : one) + '원</span>' +
        '</label>' +
        (screen === 'full'
          ? '<div class="sb-set" role="radiogroup" aria-label="인장 추가 방식">' +
              '<label class="sb-set-opt' + (set ? ' on' : '') + '"><input type="radio" name="seal-set" value="one"' + (set ? '' : ' checked') + '>' +
                '<span><b>1장</b><i>' + won(one) + '원</i></span></label>' +
              '<label class="sb-set-opt' + (set ? '' : ' on') + '"><input type="radio" name="seal-set" value="set"' + (set ? ' checked' : '') + '>' +
                '<span><b>3종 세트</b><i>' + won(setP) + '원</i></span></label>' +
            '</div>' +
            '<p class="sb-set-note">3종 세트는 종합 리포트에서만 고를 수 있습니다 — 인장 3종에 조합 해설 한 장을 더합니다.</p>'
          : '') +
        '<div class="sb-total" data-seal-total>' + sumHTML(screen, price) + '</div>' +
        '<div class="sb-howto">' +
          '<p class="sb-howto-k">쓰는 법</p>' +
          '<ol>' +
            '<li>인쇄해서 지갑이나 책상에 두거나, 휴대폰 배경으로 둡니다.</li>' +
            '<li>하루 한 번, 넣어 둔 의도를 한 줄로 되새기는 식으로 씁니다.</li>' +
            '<li>정해진 방식은 없습니다. 쓰는 사람이 정하면 됩니다.</li>' +
          '</ol>' +
        '</div>' +
        '<p class="sb-deliver">인장 인쇄용 PNG와 해설 1장은 결제가 끝나면 이 자리에서 내려받습니다. (결제 연결 준비 중)</p>' +
        '<p class="sb-fixed">' + FIXED.join(' / ') + '.</p>' +
      '</div></details>';
  }

  /* ── 8. 화면 갱신 ─────────────────────────────────────── */
  function refresh(box) {
    if (!box) return;
    var screen = box.getAttribute('data-seal-screen');
    var price = +(box.getAttribute('data-seal-price') || 0);
    if (!price) price = screen === 'tarot' ? 2900 : BASE[screen];
    var on = isOn(screen);
    box.setAttribute('data-seal-on', on ? '1' : '0');
    var sw = $('[data-seal-switch]', box);
    if (sw) sw.checked = on;
    var set = screen === 'full' && isSet();
    $$('.sb-set-opt', box).forEach(function (el, i) {
      el.classList.toggle('on', set ? i === 1 : i === 0);
    });
    var tl = $('[data-seal-total]', box);
    if (tl) {
      var html = sumHTML(screen, price);
      if (tl.innerHTML !== html) tl.innerHTML = html;
    }
    /* 접힌 줄의 문구도 담김 여부를 따라갑니다 */
    var sub = $('.sb-head-sub', box);
    if (sub) {
      var base = sub.textContent.replace(' · 담았습니다', '');
      var next = esc(base) + (on ? ' · <em>담았습니다</em>' : '');
      if (sub.innerHTML !== next) sub.innerHTML = next;
    }
    var frag = $('.sb-switch-tx b', box);
    if (frag) {
      var ft = '인장 ' + (set && on ? '3종 세트' : '1장') + ' 함께 받기';
      if (frag.textContent !== ft) frag.textContent = ft;
    }
    var sub2 = $('.sb-switch-tx span', box);
    if (sub2) {
      var st2 = set && on ? '인장 3종 + 조합 해설' : '인장 1장 + 조합 판단 + 해설 1장';
      if (sub2.textContent !== st2) sub2.textContent = st2;
    }
    /* 세트를 고르면 미리보기도 3종으로 바뀝니다. */
    if (screen === 'full') {
      var prev = $('[data-seal-prev]', box);
      if (prev) {
        var html2 = previewHTML(plan('full', { price: price }), set && on);
        if (prev.innerHTML !== html2) prev.innerHTML = html2;
      }
    }
    var pEl = $('.sb-switch-p', box);
    if (pEl) {
      var pt = won(set && on && sealSet(screen) ? sealSet(screen) : sealOne(screen)) + '원';
      if (pEl.textContent !== pt) pEl.textContent = pt;
    }
    var hpEl = $('.sb-head-price b', box);
    if (hpEl) {
      var hpt = '+' + won(set && on && sealSet(screen) ? sealSet(screen) : sealOne(screen)) + '원';
      if (hpEl.textContent !== hpt) hpEl.textContent = hpt;
    }
    box.setAttribute('data-seal-price', price);
    syncPayRow(box, price, on);
    document.dispatchEvent(new CustomEvent('starlit:seal', { detail: { screen: screen, on: on } }));
  }

  /* 바로 아래 결제 줄의 금액도 같은 숫자로 맞춥니다 — 화면마다 금액이 달라 보이면 안 됩니다. */
  function syncPayRow(box, price, on) {
    if (!box || !box.closest) return;
    var lock = box.closest('.op-lock');
    if (!lock) return;
    var i = lock.querySelector('.op-buy i');
    if (!i) return;
    var screen = box.getAttribute('data-seal-screen');
    var set = screen === 'full' && isSet();
    var add = on ? (set && sealSet(screen) ? sealSet(screen) : sealOne(screen)) : 0;
    var alch = (screen === 'full' && alchemyOn()) ? 4900 : 0;
    var txt = (add || alch) ? ('합계 ' + won(price + alch + add) + '원') : ('정가 ' + won(price) + '원');
    if (i.textContent !== txt) i.textContent = txt;
  }

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var box = t.closest('[data-seal-box]');
    if (!box) return;
    var screen = box.getAttribute('data-seal-screen');
    var st = read();
    if (t.matches('[data-seal-switch]')) {
      st.on[screen] = !!t.checked;
      write(st);
      refresh(box);
      return;
    }
    if (t.name === 'seal-set') {
      st.set.full = t.value === 'set';
      write(st);
      refresh(box);
      return;
    }
    if (t.name === 'seal-name') { st.name = t.value.slice(0, 40); write(st); return; }
    if (t.name === 'seal-intent') {
      st.intent = t.value.slice(0, INTENT_MAX); write(st);
      var c = $('[data-seal-count]', box);
      if (c) c.textContent = st.intent.length + ' / ' + INTENT_MAX;
      return;
    }
    if (t.matches('[data-addon="alchemy"]')) {
      $$('[data-seal-box][data-seal-screen="full"]').forEach(refresh);
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.matches) return;
    if (t.name === 'seal-intent') {
      var box = t.closest('[data-seal-box]');
      var c = box && $('[data-seal-count]', box);
      if (c) c.textContent = String(t.value || '').slice(0, INTENT_MAX).length + ' / ' + INTENT_MAX;
    }
  });

  /* paywall.js 가 물어보는 값 — 결제 시트의 금액에 더할 액수 */
  function addonFor(productId) {
    var screen = PRODUCT_SCREEN[productId];
    if (!screen || !isOn(screen)) return 0;
    if (screen === 'full' && isSet()) return addonPrice(productId, 'seal-set');
    return addonPrice(productId, 'seal');
  }
  /* 담긴 추가 상품의 종류 — 결제 시트가 '1장'·'3종 세트'를 고를 때 씁니다. */
  function addonKind(productId) {
    if (!addonFor(productId)) return null;
    return (PRODUCT_SCREEN[productId] === 'full' && isSet() && addonPrice(productId, 'seal-set')) ? 'seal-set' : 'seal';
  }
  function alchemyFor(productId) {
    return (productId === 'full' && alchemyOn()) ? 4900 : 0;
  }
  function sealLine(screen) {
    var p = plan(screen, {});
    if (!p.primary) return '';
    var names = (screen === 'full' && isSet() && p.set.length) ? p.set.map(function (o) { return o.seal.ko; }).join(' · ') : p.primary.seal.ko;
    return names;
  }

  /* 페이지가 다시 그려지면(화면 이동·결제 후) 블록의 합계와 결제 줄 금액을 맞춥니다. */
  /* 종합 리포트 화면에는 '연금술 단계 해석' 선택 항목 상자가 바로 위에 있습니다.
     두 상자가 서로 다른 합계를 보이면 안 되므로, 인장까지 더한 금액으로 함께 맞춥니다.
     (상자 모양·문구는 elements.js 것이고, 여기서는 합계 숫자와 '추가' 줄만 맞춥니다.) */
  function syncAlchemySum() {
    var box = document.querySelector('[data-seal-box][data-seal-screen="full"]');
    if (!box) return;
    var sum = document.querySelector('[data-addon-box] [data-addon-sum]');
    if (!sum) return;
    var base = +(box.getAttribute('data-seal-price') || 19900);
    var alch = alchemyOn() ? 4900 : 0;
    var seal = isOn('full') ? (isSet() && sealSet('full') ? sealSet('full') : sealOne('full')) : 0;
    var t = '합계 ' + won(base + alch + seal) + '원';
    if (sum.textContent !== t) sum.textContent = t;
    var part = document.querySelector('[data-addon-box] [data-addon-part]');
    if (part && seal) {
      var want = (alch ? '연금술 단계 해석 ' + won(alch) + '원' : '') + (alch ? ' + ' : '') + '인장 ' + (isSet() ? '3종 세트 ' : '1장 ') + won(seal) + '원';
      if (part.textContent !== want) part.textContent = want;
    }
  }

  function syncAll() { $$('[data-seal-box]').forEach(refresh); syncAlchemySum(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncAll);
  else setTimeout(syncAll, 0);
  var moT = null;
  if (window.MutationObserver && document.body) {
    new MutationObserver(function () {
      clearTimeout(moT);
      moT = setTimeout(syncAll, 80);
    }).observe(document.body, { childList: true, subtree: true });
  }

  window.SEALS = {
    PRICE: PRICE, SET_PRICE: SET_PRICE, SEALS: SEALS, PL_PICK: PL_PICK, EL_PICK: EL_PICK,
    addonHTML: function (screen, opts) { return blockHTML(screen, opts); },
    refresh: function () { $$('[data-seal-box]').forEach(refresh); },
    plan: plan, judge: judge, aspectCounts: aspectCounts, weakestPlanet: weakestPlanet,
    addonFor: addonFor, addonKind: addonKind, addonPrice: addonPrice, alchemyFor: alchemyFor, sealLine: sealLine,
    sealSrc: sealSrc, smallReady: function () { return SMALL_READY; },
    state: read,
    /* 검증용 — 브라우저 콘솔에서 조합 결과만 확인할 때 씁니다. */
    explain: function (screen, opts) {
      var p = plan(screen || 'full', opts || {});
      return {
        picks: p.list.map(function (o) { return { id: o.id, ko: o.seal.ko, axes: o.axes.map(function (a) { return a.axisKo + ':' + a.head; }), merged: !!o.mergedNote }; }),
        set: p.set.map(function (o) { return o.id + '/' + o.seal.ko + (o.filled ? '(보충)' : ''); }),
        judge: judge(p)
      };
    }
  };
}());
