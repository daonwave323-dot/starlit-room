/* 별빛 서재 · 한 페이지 축 (2026-12-03 · 카테고리판)
   대문에서 축 하나를 고르면, 그 축의 내용이 한 페이지에 위에서 아래로 이어집니다.
   ① 도입(그림·의식) ② 무료 두세 줄 ③ 카테고리 잠금 미리보기 ④ 결제 → 같은 자리에서 열림
   단계 넘김·'다음' 버튼은 없습니다.
   - 타로 : 주제 → 섞기 → 펼치기 → 탭 → 결과
   - 오늘 : 수정구 문지르기 → 번쩍 → 루나의 말 → 결과
   - 별자리·차트·종합·궁합 : 들어가면 바로 결과 */
(function () {
  'use strict';
  var S = window.SL, C = window.CONTENT, P = window.PLUS, F = window.FORTUNE, L = window.LONG;
  if (!S || !C) return;

  var q = new URLSearchParams(location.search);
  var TEST = q.get('unlock') === '1';

  /* ---------- 상품 ---------- */
  function prod(id) {
    var list = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function orders() {
    try { var v = JSON.parse(localStorage.getItem('starlit.orders') || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function bought(id) {
    if (TEST) return true;
    return orders().some(function (o) { return o && o.product === id && o.status === 'paid'; });
  }
  function won(n) { return S.won(n); }
  function paywallOn() { return !!window.PAYWALL_ON; }

  var chartCache = null, chartKey = '';
  /* 서재 책장에서 꺼낸 차트를 그때 생년월일로 다시 그릴 때만 씁니다 (2026-12-07) */
  var replayBirth = null;
  function meChart() {
    var b = replayBirth || S.birth();
    if (!b) return null;
    var k = [b.y, b.m, b.d, b.h, b.mi, b.cityKey, b.unknown].join('|');
    if (k !== chartKey) { chartKey = k; try { chartCache = S.chartOf(b); } catch (e) { chartCache = null; } }
    return chartCache;
  }
  function ctxOf() {
    var b = replayBirth || S.birth();
    var c = { birth: b, chart: b ? meChart() : null };
    /* 본문을 만드는 시점에 근거 태그가 쓸 문맥을 먼저 넣어 둡니다. */
    if (window.FRAME && window.FRAME.setCtx) window.FRAME.setCtx(c);
    return c;
  }
  function safeContent(kind, ctx, pick) {
    try {
      var f = C[kind];
      if (f) return f(ctx, pick) || { free: '', full: '' };
    } catch (e) { if (window.console) console.warn('[page]' + kind, e); }
    return { free: '', full: '' };
  }
  function todayFact() {
    try { return C.todayFacts ? C.todayFacts() : null; } catch (e) { return null; }
  }

  /* ---------- 루나의 신탁시 (결제한 본문 전용 · 2026-12-13) ----------
     별자리·차트·오늘·궁합·종합이 같은 차트를 쓰므로, 화면마다 focus 한 줄을 달리 넘겨
     서로 다른 각도로 짓게 합니다. 같은 차트·같은 focus 면 기기에 저장된 시를 다시 씁니다.
     결제 전 HTML/DOM에는 이 상자가 만들어지지 않습니다. */
  function chartFact(p) {
    if (!p) return null;
    return { ko: p.ko || '', sign: p.sign || '', signKo: p.signKo || '', deg: p.deg,
      house: p.house || null, retro: !!p.retro };
  }
  function astroFacts(ch) {
    if (!ch || !ch.planets || !ch.planets.length) return null;
    var t = (window.REPORT && window.REPORT.tally) ? window.REPORT.tally(ch) : null;
    var asc = (ch.angles && ch.timeKnown) ? ch.angles.asc : null;
    return {
      sun: chartFact(ch.planets[0]), moon: chartFact(ch.planets[1]), asc: chartFact(asc),
      strong: t ? t.strongest : '', weak: t ? t.weakest : '',
      pct: t ? t.pct : undefined,
      planets: ch.planets.slice(0, 10).map(chartFact).filter(Boolean),
      timeKnown: !!ch.timeKnown
    };
  }
  function lunaVerse(cfg) {
    if (!window.AIRA) return '';
    var chart = astroFacts(cfg.chart);
    if (!chart) return '';
    return window.AIRA.make({
      mode: 'astro', gate: cfg.gate,
      title: cfg.title || '루나가 지은 신탁시',
      kicker: '점성술의 방 · 루나',
      sub: cfg.sub || '놓인 차트로 지은 네 행',
      voice: 'luna',
      art: cfg.art || 'assets/img/poses/staff.jpg',
      alt: cfg.alt || '수정구에 손을 얹고 앉은 루나',
      pos: cfg.pos,
      waitSr: cfg.waitSr || '루나가 신탁시를 짓는 중입니다.',
      hums: cfg.hums || ['루나가 수정구를 문지릅니다…', '행성의 자리를 짚습니다…', '한 행씩 앉힙니다…'],
      note: cfg.note || '별자리와 각도만 보냅니다. 생일·출생시간은 보내지 않습니다.',
      body: { chart: chart, focus: cfg.focus || '', question: cfg.question || '' }
    });
  }

  /* ---------- 도구 ---------- */
  function cardWith(html, sel) {
    var w = document.createElement('div');
    w.innerHTML = html || '';
    var cards = [].slice.call(w.querySelectorAll('.card'));
    for (var i = 0; i < cards.length; i++) if (cards[i].querySelector(sel)) return cards[i].outerHTML;
    return '';
  }
  function scoreVisual(score, band, line, title) {
    return '<div class="card ov-score"><div class="gauge"><div class="g-top">' +
      '<span class="g-k">' + S.esc(title || '오늘 온도') + '</span><span class="g-v">' + score + '<i>°</i></span></div>' +
      '<div class="g-bar"><span style="width:' + score + '%"></span></div>' +
      '<div class="g-scale"><span>35</span><span>55</span><span>70</span><span>85</span><span>97</span></div>' +
      '<p class="g-band">' + S.esc(band) + '</p></div>' +
      '<p class="real-line">' + S.esc(line) + '</p></div>';
  }

  var SHARE_DATA = {}, shareSeq = 0;
  /* 홍보용 공유 카드(정사각·세로·가로) — js/promo-share.js */
  var PROMO_DATA = {}, promoSeq = 0;
  function promoBtn(data, label) {
    var key = 'pr' + (++promoSeq);
    PROMO_DATA[key] = data;
    return '<button class="el-share" type="button" data-promo="' + key + '"><i>↗</i>' +
      S.esc(label || '결과 카드 공유') + '</button>';
  }
  function promoFullData() {
    var b = S.birth();
    var t = (window.ELEMENTS && b) ? window.ELEMENTS.tally(b) : null;
    var d = { kind: '종합 리포트', title: '한 권으로 읽은 나',
      sub: '오늘 · 별자리 · 차트를 겹쳐 읽었습니다',
      art: 'assets/img/witch-alchemist.webp', fileTag: '종합-리포트',
      link: (window.PROMO ? window.PROMO.link('s/full.html') : '') };
    if (t) {
      var ELS = ['불', '물', '공기', '흙'];
      d.ratios = ELS.map(function (el, i) { return { ko: el, pct: t.pct[i] }; });
      d.weak = { ko: t.weakest, pct: t.pct[ELS.indexOf(t.weakest)] };
      d.strongKo = t.strongest;
      d.strongPct = t.pct[ELS.indexOf(t.strongest)];
    }
    return d;
  }
  function shareBtn(out) {
    if (!out || !window.SHARE) return '';
    var key = 's' + (shareSeq++);
    SHARE_DATA[key] = out;
    return '<button class="op-share" type="button" data-share="' + key + '">이미지로 저장 · 공유</button>';
  }

  /* ---------- 결제 ---------- */
  var LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#E2A88C" stroke-width="2"/><rect x="4.5" y="11" width="15" height="10" fill="none" stroke="#E2A88C" stroke-width="2"/></svg>';
  function payRow(p, note, kText) {
    var open = !paywallOn();
    return '<div class="op-pay' + (open ? ' open' : '') + '">' +
      '<p class="k">' + S.esc(kText || (open ? '지금은 무료로 열려 있어요' : '여기까지 무료')) + '</p>' +
      '<p class="t">' + S.esc(note || ((p.sub || p.ko) + ' — 결제하면 이 자리에서 바로 열립니다.')) + '</p>' +
      '<button class="op-buy" type="button" data-buy="' + p.id + '">' +
      (open ? '<b>눌러서 열기</b><i>정가 ' + won(p.price) + '원</i>'
            : '<b>' + won(p.price) + '원</b><i>으로 이어 읽기</i>') + '</button>' +
      '<p class="f">' + (open ? '결제 연결 준비 중 · 지금은 전부 무료로 열립니다' : '결제 연결 준비 중 · 기록은 이 브라우저에만 남습니다') + '</p>' +
      '</div>';
  }
  /* ---------- 무료 경계 (2026-12-06) ----------
     결과 화면의 무료 본문은 두 문장에서 끊습니다. 그 아래는 목차(항목 이름)와 분량만 싣고,
     유료 본문은 HTML/DOM에 넣지 않습니다 — 결제 전 본문 노출 금지(무아 님 규칙).
     네 방(시인의 방·점성술·타로·연금술)이 모두 이 한 벌을 씁니다. */
  function itemParas(items) {
    var n = 0;
    (items || []).forEach(function (it) { n += (it.paras || []).length; });
    return n;
  }
  function itemChars(items) {
    var n = 0;
    (items || []).forEach(function (it) { n += (it.paras || []).join('').length; });
    return n;
  }
  function volText(items) {
    var c = itemChars(items), p = itemParas(items);
    var parts = [(items || []).length + '항목'];
    if (p) parts.push(p + '문장');
    if (c) parts.push('약 ' + (c < 1000 ? c : S.won(Math.round(c / 100) * 100)) + '자');
    return parts.join(' · ');
  }
  function cutHTML(o) {
    o = o || {};
    var toc = o.toc || [];
    var rows = toc.map(function (r, i) {
      return '<li><span class="n">' + (i + 1) + '</span>' +
        '<span class="t">' + S.esc(r.t) + (r.s ? '<em>' + S.esc(r.s) + '</em>' : '') + '</span>' +
        (r.c ? '<span class="c">' + S.esc(r.c) + '</span>' : '') + '</li>';
    }).join('');
    var line = o.line ? (o.line instanceof Array ? o.line : [o.line]) : [];
    return '<div class="op-cut' + (o.lock ? ' op-lock' : '') + '"' + (o.lock ? ' data-op-lock' : ' data-op-cut') + '>' +
      '<p class="op-cut-k">' + LOCK_SVG + '아래부터 유료</p>' +
      line.map(function (t) { return '<p class="op-cut-line">' + S.esc(t) + '</p>'; }).join('') +
      (rows ? '<ol class="op-toc">' + rows + '</ol>' : '') +
      (o.meta ? '<p class="op-toc-meta">' + S.esc(o.meta) + '</p>' : '') +
      (o.foot ? '<p class="op-cut-foot">' + S.esc(o.foot) + '</p>' : '') +
      (o.after || '') + '</div>';
  }
  function lockFromItems(p, items, opts) {
    opts = opts || {};
    /* 시처럼 본문 앞머리에 오는 것을 목차 맨 앞에 (2026-12-13) */
    var toc = (opts.firstToc || []).slice();
    toc = toc.concat(items.slice(0, 6).map(function (it) {
      var n = (it.paras || []).length;
      /* 문단 수 대신 문장 수로 셀 때가 있습니다 — 화면 숫자가 본문과 어긋나지 않게 */
      if (opts.sentences) {
        n = 0;
        (it.paras || []).forEach(function (t) {
          n += (window.REPORT && window.REPORT.splitSentences) ? window.REPORT.splitSentences(t).length : 1;
        });
      }
      return { t: it.title, c: n ? n + '문장' : '' };
    }));
    if (items.length > 6) toc.push({ t: '그 밖에 ' + (items.length - 6) + '개 항목', c: '' });
    /* 결제 뒤에 이어지는 것을 목차에 한 줄 더 — 본문은 싣지 않습니다 */
    (opts.extraToc || []).forEach(function (r) { toc.push(r); });
    return cutHTML({
      lock: true,
      line: opts.line || '',
      toc: toc,
      meta: opts.meta || volText(items),
      foot: opts.note || '',
      after: (opts.beforePay || '') + (p ? payRow(p, opts.payNote, '결제') : '')
    });
  }
  function paidBlock(cfg) {
    return '<div class="op-paid" data-op-paid>' +
      '<p class="op-paid-k">전문</p>' +
      '<p class="op-opened">결제한 본편이 열렸습니다</p>' +
      (cfg.html || '') + '</div>';
  }
  function catHTML(items) {
    if (!items || !items.length) return '';
    var F = window.FRAME, fctx = F ? F.ctx() : null;
    return items.map(function (it, i) {
      return '<section class="plus-sec"><h2><i>' + (i + 1) + '</i>' + S.esc(it.title) + '</h2>' +
        (F ? F.tags(it, fctx) : '') +
        it.paras.map(function (p, j) { return '<p class="p' + (j === 0 ? ' lead' : '') + '">' + S.esc(p) + '</p>'; }).join('') +
        (it.action ? '<p class="plus-act"><b>오늘 할 한 가지</b> ' + S.esc(it.action) + '</p>' : '') +
        '</section>';
    }).join('');
  }
  function previewLines(items, n) {
    if (P && P.preview) return P.preview(items, n);
    var out = [];
    items.forEach(function (it) { it.paras.forEach(function (p) { if (out.length < n) out.push(p); }); });
    return out;
  }

  /* ---------- 화면 조각 ---------- */
  function heroHTML(o) {
    return '<div class="op-hero' + (o.tall ? ' tall' : '') + '">' +
      (o.art ? '<img src="' + o.art + '" alt="' + S.esc(o.alt || o.t || '') + '">' : '') +
      '<div class="ov"><p class="k">' + S.esc(o.k || '') + '</p>' +
      '<h1 class="t">' + S.esc(o.t || '') + '</h1>' +
      (o.s ? '<p class="s">' + S.esc(o.s) + '</p>' : '') + '</div></div>';
  }
  function planBox(o) {
    if (!o) return '';
    var chk = (o.checks || []).filter(Boolean);
    var ins = (o.inside || []).filter(Boolean);
    if (!o.hook && !chk.length && !ins.length) return '';
    return '<div class="op-plan" data-op-plan>' +
      (o.hook ? '<p class="pp-hook">' + S.esc(o.hook) + '</p>' : '') +
      (chk.length ? '<p class="pp-k">이런 분께</p><ul class="pp-checks">' +
        chk.map(function (t) { return '<li>' + S.esc(t) + '</li>'; }).join('') + '</ul>' : '') +
      (ins.length ? '<p class="pp-k">이 안에서 보는 것</p><ul class="pp-inside">' +
        ins.map(function (t) { return '<li>' + S.esc(t) + '</li>'; }).join('') + '</ul>' : '') +
      '</div>';
  }
  function tasteBox(title, lines, note) {
    if (!lines || !lines.length) return '';
    return '<div class="op-taste" data-op-taste><div class="th"><b>' + S.esc(title || '지금 읽히는 것') + '</b>' +
      '<span>' + S.esc(note || '무료') + '</span></div><ol>' +
      lines.map(function (t) { return '<li>' + S.esc(t) + '</li>'; }).join('') + '</ol></div>';
  }
  function noticeHTML() {
    return '<div class="st-notice" style="margin-top:26px">' +
      '<span>오락과 자기 이해를 위한 참고이며, 의학적·법적·재무적 조언이 아닙니다.</span>' +
      '<span>별자리와 카드는 미래를 확정하지 않습니다. 결정은 당신의 몫입니다.</span>' +
      '<span>생년월일·출생시간은 이 브라우저에만 저장되며 서버로 전송되지 않습니다.</span></div>';
  }

  function pageStep(cfg) {
    /* 모든 화면의 공통 뼈대 — ① 근거 요약 줄 ② 계산 기준 ④ 위계는 본문 렌더러가 맞춥니다. */
    var FR = window.FRAME;
    var fctx = null;
    try { fctx = ctxOf(); } catch (e) { fctx = null; }
    if (FR) FR.setCtx(fctx);
    var evHTML = (FR && cfg.ev !== false) ? FR.bar(fctx, cfg.ev) : '';
    var basisHTML = (FR && cfg.basis !== false) ? FR.basis(fctx || window.__SL_CTX) : '';
    var st = {
      id: 'page', k: cfg.k || '', t: cfg.t || '', hideNext: true,
      html: '<div class="op-page">' + evHTML + (cfg.body || '') + basisHTML +
        (cfg.notice === false ? '' : noticeHTML()) + '</div>'
    };
    st.wire = function (host) {
      if (cfg.wire) { try { cfg.wire(host); } catch (e) { if (window.console) console.warn('[wire]', e); } }
      installUnlock(host, cfg.getCfg || function () {
        return cfg.product ? { product: cfg.product, html: cfg.paidHTML } : null;
      });
    };
    return st;
  }
  function installUnlock(host, getCfg) {
    host.__opUnlock = function () {
      var cfg = null;
      try { cfg = getCfg(); } catch (e) { cfg = null; }
      /* 2026-12-13 — 이 화면의 잠금(본편)만 엽니다. 심화 잠금(.rpt-next-deep)은
         제 주인(data-deep-lock)이 따로 엽니다. 두 번 열려도 본문을 두 번 싣지 않습니다. */
      var lock = null;
      var list = host.querySelectorAll('[data-op-lock]');
      for (var i = 0; i < list.length; i++) {
        if (!list[i].closest('.rpt-next-deep')) { lock = list[i]; break; }
      }
      if (!cfg || !cfg.product || !lock) {
        if (host.querySelector('[data-op-paid]')) return;
        rebuild(); return;
      }
      if (paywallOn() && !bought(cfg.product.id)) { openBuy(cfg.product.id); return; }
      var d = document.createElement('div');
      d.innerHTML = paidBlock(cfg);
      var node = d.firstElementChild;
      lock.parentNode.replaceChild(node, lock);
      var paid = host.querySelector('[data-op-paid]');
      if (paid) {
        var y = paid.getBoundingClientRect().top + (window.pageYOffset || 0) - 54;
        try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      }
    };
  }

  /* ---------- 대문 ---------- */
  var AXES = [
    { id: 'tarot', ko: '타로', sub: '주제를 고르고 카드를 뽑아요', badge: '오늘 한 장은 무료', art: 'assets/img/poses/mira-cards.jpg', lead: true },
    { id: 'chart', ko: '내 차트', sub: '빅3와 행성으로 보는 나', badge: '요약은 무료 · 전체는 유료', art: 'assets/img/poses/staff.jpg' },
    /* 2026-12-04 — '오늘의 운세' 카드는 하단 탭과 겹쳐 홈 카드에서 제거 */
    { id: 'love', ko: '궁합', sub: '두 사람의 별을 겹쳐', badge: '점수는 무료 · 해설은 유료', art: 'assets/img/poses/thread.jpg' },
    { id: 'dream', ko: '꿈해몽', sub: '간밤의 꿈을 적으면 가까운 셋', badge: '첫 두 문장은 무료', art: 'assets/img/poses/scroll.jpg' },
    /* 2026-12-04 — 라이브 다섯 장 뒤에 세 장만 붙입니다. 앞 다섯 장의 순서·문구·art는 그대로입니다. */
    { id: 'sign', ko: '별자리', sub: '열두 별자리, 골라서 보기', badge: '요약은 무료 · 해설은 유료', art: 'assets/img/poses/moon.jpg' },
    { id: 'sky', ko: '이번 주 하늘', sub: '이번 주의 흐름, 요일별로', badge: '전부 무료', art: 'assets/img/poses/skymap.jpg' },
    { id: 'elements', ko: '연금술', sub: '지금 어느 단계인가', badge: '도식과 해설 두 줄은 무료 · 본문은 유료', art: 'static/rooms/alchemy.jpg' },
  ];

  function homeGauge() {
    if (!F) return '';
    var sid = (meChart() && meChart().planets[0]) ? meChart().planets[0].sign : 'aquarius';
    var d = F.dayScore(new Date(), sid);
    return '<button class="home-orb" type="button" data-axis="today" data-sub="me" aria-label="수정구 열기">' +
      '<div class="ho-img"><img src="assets/img/poses/orb-peek.jpg" alt="수정구에 손을 얹은 루나"></div>' +
      /* 2026-12-05 (윤창 님 지시) — 오늘의 온도·점수는 수정구와 상관없으므로 대문에서 뺍니다. */
      '<div class="ho-say"><p class="k">루나의 수정구</p>' +
      '<p class="t">오늘의 고민, 하나만 골라 물어보세요.</p>' +
      '<p class="s">연애 · 속마음 · 이직 · 재테크 — 수정구를 문지르면 그 고민의 답이 나옵니다.</p></div>' +
      '</button>';
  }

  function dailyCardHTML() {
    if (!F) return '';
    var b = S.birth();
    var d = drawFor(dayKeyStr() + '|daily|' + (b ? (b.y + '-' + b.m + '-' + b.d) : 'guest'));
    if (!d) return '';
    return '<div class="home-card"><p class="hc-k">오늘의 한 장 · 무료</p>' +
      '<div class="hc-row"><span class="hc-art">' + cardFace(d.card, d.rev, 'sm') + '</span>' +
      '<span class="hc-tx"><b>' + S.esc(d.card.ko) + '</b>' +
      '<em>' + (d.rev ? '역방향' : '정방향') + '</em>' +
      '<p>' + S.esc(conclOf(d.card, d.rev)) + '</p></span></div>' +
      '<button class="hc-go" type="button" data-topic="today">카드 해설 보기</button></div>';
  }
  function homeCalHTML() {
    if (!F || !S.birth()) return '';
    var ch = meChart();
    var sid = (ch && ch.planets && ch.planets[0]) ? ch.planets[0].sign : 'aquarius';
    var now = S.kstNow();
    var g = F.monthGrid(now.getFullYear(), now.getMonth() + 1, sid);
    var cells = g.cells.map(function (c) {
      if (!c) return '<span class="cd empty"></span>';
      return '<span class="cd' + (c.date === dayKeyStr() ? ' now' : '') + (c.score >= 86 ? ' gil' : '') + '">' +
        '<b>' + (+c.date.slice(8)) + '</b><i style="--v:' + ((c.score - 35) / 62).toFixed(2) + '"></i>' +
        (c.score >= 86 ? '<em>✦</em>' : '') + '</span>';
    }).join('');
    return '<div class="home-cal"><div class="cal-h"><b>이달의 길일</b><span>✦ 표시 · 무료</span></div>' +
      '<div class="cal-w">' + ['일','월','화','수','목','금','토'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
      '<div class="cal-g">' + cells + '</div>' +
      '<button class="hc-go" type="button" data-axis="today">날짜별 풀이 열기</button></div>';
  }
  function homeSkyHTML() {
    if (!window.SKY) return '';
    var w = null;
    try { w = window.SKY.week(); } catch (e) { return ''; }
    if (!w) return '';
    return '<button class="home-sky" type="button" data-axis="sky">' +
      '<span class="hs-top"><b>이번 주 하늘</b><em>' + S.esc(w.range) + '</em></span>' +
      '<span class="hs-line">' + S.esc(w.headline) + '</span>' +
      (w.sub ? '<span class="hs-sub">' + S.esc(w.sub) + '</span>' : '') +
      '<span class="hs-days">' + w.days.map(function (d) {
        return '<i><b>' + S.esc(d.md) + '</b><u>' + S.esc(d.dow) + '</u><em>' + S.esc(d.phase) + '</em></i>';
      }).join('') + '</span>' +
      '<span class="hs-go">행성별 짧은 해설 보기 ›</span></button>';
  }

  function homeCelebsHTML() {
    var d = window.CELEBS;
    if (!d || !d.people || !d.people.length) return '';
    var seen = {}, jobs = {}, picks = [];
    d.people.forEach(function (p) {
      if (picks.length >= 4 || seen[p.sun.s]) return;
      if (jobs[p.job] && picks.length < 4) return;
      seen[p.sun.s] = 1; jobs[p.job] = 1; picks.push(p);
    });
    if (picks.length < 4) {
      d.people.forEach(function (p) {
        if (picks.length >= 4 || seen[p.sun.s]) return;
        seen[p.sun.s] = 1; picks.push(p);
      });
    }
    return '<button class="home-celeb" type="button" data-axis="celebs">' +
      '<span class="hc-k">같은 별자리 유명인 · ' + d.meta.count + '명</span>' +
      '<span class="hce-row">' + picks.map(function (p) {
        return '<i><b>' + S.esc(p.job) + '</b><u>' + S.esc(p.sun.ko) + '</u></i>';
      }).join('') + '</span>' +
      '<span class="hce-note">직업과 별자리로만 보여 줍니다. 생년월일은 공개 자료로 확인했고, 출생시간이 없어 낮 12시 기준으로 계산했습니다.</span>' +
      '<span class="hs-go">유명인 차트 열기 ›</span></button>';
  }

  function homeReadingsHTML() {
    var recs = readings().slice(0, 2);
    if (!recs.length) return '';
    return '<div class="home-recs"><p class="hc-k">지난 점 다시 보기</p>' + recs.map(function (r) {
      var d = new Date(r.at);
      return '<button class="hr-row" type="button" data-open-reading="' + r.id + '">' +
        '<span>' + S.esc((r.mode === 'three' ? '세 장' : '한 장') + ' · ' + (r.line || '')) + '</span>' +
        '<em>' + (d.getMonth() + 1) + '.' + d.getDate() + '</em></button>';
    }).join('') + '<button class="hc-go" type="button" data-lib>전체 보기</button></div>';
  }

  /* 대문의 근거 한 줄 — 계산된 오늘 값만. 없으면 날짜만 적습니다. */
  function homeEvHTML() {
    if (!window.FRAME) return '';
    var extra = [];
    var f = todayFact();
    if (f && f.score != null) extra.push('오늘 온도 ' + f.score + '도' + (f.band && f.band.label ? ' · ' + f.band.label : ''));
    try {
      var now = S.kstNow();
      extra.push('오늘 ' + (now.getMonth() + 1) + '월 ' + now.getDate() + '일');
    } catch (e) {}
    var ctx = null;
    try { ctx = ctxOf(); } catch (e) { ctx = null; }
    if (window.FRAME) window.FRAME.setCtx(ctx);
    return window.FRAME.bar(ctx, extra);
  }

  function home() {
    replayBirth = null;
    flow.axis = null; flow.sub = null; flow.parent = null; flow.steps = []; flow.make = null;
    document.body.classList.remove('onepage');
    document.body.classList.remove('st-room');
    if (window.STARLIT_ENTER) window.STARLIT_ENTER.unmount();
    if (window.STARLIT_VILLAGE) window.STARLIT_VILLAGE.unmount();
    history.replaceState(null, '', location.pathname + location.search);
    var main = document.getElementById('main');
    main.__opUnlock = null;
    document.getElementById('top').innerHTML = '<div class="st-top-in" style="grid-template-columns:1fr auto">' +
      '<span class="st-name" style="text-align:left;padding-left:8px">별빛 서재 · STARLIT ROOM</span>' +
      (window.SHELL ? window.SHELL.menuBtn() : '') + '</div>';
    var bar = document.getElementById('bar');
    bar.innerHTML = '';
    bar.hidden = true;
    /* 대문은 마을 노드판입니다 — 밤 마을 그림 위에 방 이름표(노드) 다섯.
       2026-12-06 사용자 결정: 지도 D안이 아니라 '마을 그림 → 노드 → 방' 순서입니다. */
    if (window.STARLIT_VILLAGE) { window.STARLIT_VILLAGE.mount(); return; }
    /* 마을 모듈이 없을 때만 옛 지도 판으로 물러섭니다 */
    main.innerHTML = '<div class="st-scr"><div id="mapHost"></div></div>';
    var host = document.getElementById('mapHost');
    if (window.STARLIT_MAP) window.STARLIT_MAP.mount(host, { base: location.pathname + location.search });
    window.scrollTo(0, 0);
    if (window.SHELL) window.SHELL.sync();
  }

  /* ---------- 카드 그리기 ---------- */
  function tarotDeck() { return window.TAROT78 || []; }
  function cardArt(c) { return (c && c.art) || 'assets/img/tarot-cards/back.jpg'; }
  var SUIT_KO = { wands: '완드', cups: '컵', swords: '소드', pentacles: '펜타클' };
  function cardNum(c) {
    if (!c) return '';
    if (c.arcana === 'major') return String(c.num);
    var r = String(c.rank || '');
    return r === 'a' ? 'A' : r === 'p' ? 'P' : r === 'n' ? 'N' : r === 'q' ? 'Q' : r === 'k' ? 'K' : r;
  }
  function cardSuitKo(c) {
    if (!c) return '';
    return c.arcana === 'major' ? '메이저 아르카나' : '마이너 아르카나 · ' + (SUIT_KO[c.suit] || '');
  }
  function cardFace(c, rev, size) {
    if (!c) return '';
    return '<figure class="tcard ' + (size || 'md') + (rev ? ' rev' : '') + '">' +
      (rev ? '<span class="tc-dir">역</span>' : '') +
      '<span class="tc-num">' + S.esc(cardNum(c)) + '</span>' +
      '<span class="tc-art"><img src="' + cardArt(c) + '" alt="' + S.esc(c.ko) + '" loading="lazy"></span>' +
      '<span class="tc-kw">' + S.esc(c.kw || '') + '</span>' +
      '<span class="tc-name">' + S.esc(c.ko) + '</span>' +
      '<span class="tc-en">' + S.esc(c.en || '') + '</span>' +
      '<span class="tc-rule"></span>' +
      '<span class="tc-suit">' + S.esc(cardSuitKo(c)) + '</span></figure>';
  }
  function conclOf(c, rev) {
    var t = rev ? (c.concl_rev || c.concl) : c.concl;
    if (Array.isArray(t)) return t.join(' ');
    if (t) return t;
    return (c.kw ? c.kw + '. ' : '') + (c.line || '');
  }
  function posName(i) { return ['지나온 것', '지금 자리', '앞으로'][i] || ''; }
  function dayKeyStr() { return S.dateKey(S.kstNow()); }
  function drawFor(key) {
    var list = tarotDeck();
    if (!list.length) return null;
    var h = 2166136261;
    for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    var h2 = Math.abs(h);
    return { card: list[h2 % list.length], rev: (h2 >> 8) % 2 === 1 };
  }
  function zodiacArt(sid) {
    var i = S.SIGNS.indexOf(sid) + 1;
    return i <= 0 ? 'assets/img/poses/skymap.jpg' : 'assets/img/zodiac_' + (i < 10 ? '0' + i : i) + '_' + sid + '.jpg';
  }

  /* ---------- 출생 정보 ---------- */
  function birthPage(art, ko, lead) {
    return pageStep({
      k: '',
      body: heroHTML({ art: art, k: ko, t: ko, s: lead }) +
        '<div class="op-form"><p class="op-form-k">생년월일 한 번만</p>' +
        '<p class="lead">시간과 도시는 모르면 그대로 두세요 — 그때는 낮 12시·서울로 계산합니다. ' +
        '한 번 넣으면 이 브라우저에만 저장되고, 다음부터는 바로 열립니다.</p>' +
        S.birthFormHTML({ value: S.birth() || {}, submit: '저장하고 보기' }) + '</div>',
      wire: function (host) {
        S.wireBirthForm(host, function () {
          askBirth = false;
          pendingSel = '[data-op-taste]';
          rebuild();
        });
      }
    });
  }
  function partnerForm(p, isMine) {
    return '<div class="op-form"><p class="op-form-k">' + (isMine ? '내 출생 정보' : '상대의 생년월일') + '</p>' +
      '<p class="lead">' + (isMine ? '내 정보가 먼저 필요합니다. 이 브라우저에만 저장됩니다.' : '상대 정보도 이 브라우저에만 저장됩니다.') + '</p>' +
      (isMine ? '' : '<p class="op-consent">상대방에게 알리고 동의를 받은 뒤 입력해 주세요.</p>') +
      (isMine ? '' : '<div class="frow"><span class="lbl">상대를 부르는 이름</span>' +
        '<input type="text" data-pname placeholder="예: 미선" style="width:100%;margin-top:6px;padding:10px 12px;' +
        'border:1px solid var(--gold);border-radius:11px;background:var(--panel,#1E3A31);color:var(--ink,#FBF3DC)"></div><div style="margin-top:12px"></div>') +
      S.birthFormHTML({ submit: isMine ? '내 정보 저장' : '상대 저장하고 보기' }) + '</div>';
  }

  /* =========================================================
     오늘 — 수정구 → 번쩍 → 루나의 말 → 카테고리 → 달력 → 30일
     ========================================================= */
  function orbDone(dateStr) {
    try { return localStorage.getItem('starlit.orb.' + dateStr) === '1'; } catch (e) { return false; }
  }
  function orbMark(dateStr) {
    try { localStorage.setItem('starlit.orb.' + dateStr, '1'); } catch (e) {}
  }

  function calendarHTML(sunSign, paid) {
    var now = S.kstNow();
    var g = F.monthGrid(now.getFullYear(), now.getMonth() + 1, sunSign);
    var dow = ['일', '월', '화', '수', '목', '금', '토'];
    var cells = g.cells.map(function (c) {
      if (!c) return '<span class="cd empty"></span>';
      var isToday = c.date === dayKeyStr();
      var gil = c.score >= 86;
      return '<button class="cd' + (isToday ? ' now' : '') + (gil ? ' gil' : '') + '" type="button" data-cal-day="' + c.date + '" ' +
        'data-cal-line="' + S.esc(c.line) + '" aria-label="' + c.date + ' ' + c.score + '도">' +
        '<b>' + (+c.date.slice(8)) + '</b><i style="--v:' + ((c.score - 35) / 62).toFixed(2) + '"></i>' +
        (gil ? '<em>✦</em>' : '') + '</button>';
    }).join('');
    var nm = now.getMonth() + 1;
    var out = '<div class="cal" data-cal><div class="cal-h"><b>' + now.getFullYear() + '년 ' + nm + '월</b>' +
      '<span>이번 달 · 무료</span></div>' +
      '<div class="cal-w">' + dow.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
      '<div class="cal-g">' + cells + '</div>' +
      '<p class="cal-line" data-cal-line>날짜를 누르면 그날의 한 줄이 나옵니다. ✦ 는 길일입니다.</p></div>';
    if (paid) {
      out += '<div class="cal next"><div class="cal-h"><b>' + now.getFullYear() + '년 ' + ((nm % 12) + 1) + '월</b><span>다음 달</span></div>' +
        '<div class="cal-w">' + dow.map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div>' +
        '<div class="cal-g">' + nextMonthCells(sunSign) + '</div></div>';
    } else {
      out += '<div class="cal-lock" data-cal-lock>' +
        '<p class="lh">' + now.getFullYear() + '년 ' + ((nm % 12) + 1) + '월 길일</p>' +
        '<p class="lt">다음 달 달력과 길일은 본편에서 열립니다.</p>' +
        '<div class="cal-blur"><div class="cal-g">' + nextMonthCells(sunSign) + '</div></div></div>';
    }
    return out;
  }
  function nextMonthCells(sunSign) {
    var now = S.kstNow();
    var y = now.getFullYear(), m = now.getMonth() + 1;
    var ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1;
    var g = F.monthGrid(ny, nm, sunSign);
    return g.cells.map(function (c) {
      if (!c) return '<span class="cd empty"></span>';
      return '<span class="cd' + (c.score >= 86 ? ' gil' : '') + '"><b>' + (+c.date.slice(8)) + '</b>' +
        '<i style="--v:' + ((c.score - 35) / 62).toFixed(2) + '"></i></span>';
    }).join('');
  }

  function sparkHTML(sunSign, paid) {
    var days = F.nextDays(30, sunSign);
    var bars = days.map(function (d, i) {
      var band = d.score >= 80 ? 'hi' : d.score >= 68 ? 'mid' : 'lo';
      var locked = !paid && i >= 3;
      return '<i class="' + band + (locked ? ' ln' : '') + '" data-d="' + d.date + '">' +
        '<u>' + (+d.date.slice(8)) + '</u></i>';
    }).join('');
    return '<div class="spark" data-spark><div class="spark-h"><b>앞으로 30일</b>' +
      '<span>' + (paid ? '점수 흐름' : '3일까지 무료') + '</span></div>' +
      '<div class="spark-g">' + bars + '</div>' +
      '<p class="spark-n">' + (paid ? '날짜를 누르면 그날의 한 줄이 나옵니다.' : '네 번째 날부터는 본편에서 이어집니다.') + '</p>' +
      '</div>';
  }

  function makeToday() {
    return function make() {
      if (!S.birth() || askBirth) {
        return [birthPage('assets/img/poses/orb-peek.jpg', '루나의 수정구', '수정구를 열려면 생일 한 번만 넣어 주세요.')];
      }
      var p = prod('today');
      var ctx = ctxOf();
      var b = ctx.birth;
      var ch = ctx.chart;
      var sid = (ch && ch.planets && ch.planets[0]) ? ch.planets[0].sign : 'aquarius';
      var d = F.dayScore(new Date(), sid);
      var items = P ? P.today(ctx, { score: d.score, band: d.band }) : [];
      if (L && L.today) items = L.merge(items, L.today(ctx, { score: d.score, band: d.band }));
      var lines = previewLines(items, 3);
      var doneBefore = orbDone(dayKeyStr());
      var paid = paywallOn() && bought(p.id);

      var paidHTML = paid ? catHTML(items) : '';
      if (paid) { paidHTML += '<div class="op-visual">' + calendarHTML(sid, true) + '</div><div class="op-visual">' + sparkHTML(sid, true) + '</div>'; }

      /* 2026-12-05 (윤창 님 지시) — 오늘 온도는 수정구에서 빼고 '내 차트' 쪽 한 덩어리로 옮깁니다.
         수정구는 고민 하나를 골라 문지르면 그 고민의 답만 보여 줍니다. */
      /* 2026-12-05 (윤창 님 지시) — 청월당의 갈래를 따라 고민 카드를 넓힙니다.
         앞줄 6장은 늘 보이고, 나머지는 '다른 고민 보기'로 펼칩니다. */
      var TALK = window.ORB_TOPICS || [{ id: 'love', ko: '연애', q: '이 사람과 이어질까', on: 1 }];
      var SUN_KO = (S.SIGN_KO && S.SIGN_KO[sid]) || '';
      /* 답의 근거 — 이 사람의 실제 계산값(행성·도수·하우스)을 그대로 넘깁니다 */
      var FACTS = { sunKo: SUN_KO, pl: {}, hs: {} };
      var PK = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
      if (ch && ch.planets) ch.planets.forEach(function (x, i) {
        if (!x) return;
        var k = x.key || PK[i];
        if (k) FACTS.pl[k] = { sign: x.sign, signKo: x.signKo, deg: x.deg, house: x.house };
      });
      FACTS.ko = { sun: '태양', moon: '달', mercury: '수성', venus: '금성', mars: '화성',
        jupiter: '목성', saturn: '토성', uranus: '천왕성', neptune: '해왕성', pluto: '명왕성' };
      FACTS.sun = (FACTS.pl.sun || {}).sign || sid;
      FACTS.sunIdx = S.SIGNS.indexOf(FACTS.sun);
      FACTS.moon = (FACTS.pl.moon || {}).signKo || '';
      FACTS.moonSign = (FACTS.pl.moon || {}).sign || '';
      if (ch && ch.houses) ch.houses.forEach(function (h, i) {
        if (h && h.signKo) FACTS.hs[i + 1] = h.signKo;
      });
      FACTS.ascKo = FACTS.hs[1] || '';
      var answerOf = function (id, partner) {
        var r = window.ORB_ANSWER ? window.ORB_ANSWER(id, d, FACTS, partner) : null;
        if (r) return r;
        var it = null;
        if (items && items.forEach) items.forEach(function (x) { if (x.id === id) it = x; });
        var para = (it && it.paras && it.paras[0]) ? it.paras[0] : d.line;
        return { t: (it && it.title) || '오늘의 결', a: para };
      };

      var freeBody = tasteBox('루나가 전하는 말', lines, '무료') +
        '<div class="op-visual">' + calendarHTML(sid, false) + '</div>' +
        '<div class="op-visual">' + sparkHTML(sid, false) + '</div>';

      var lockPart = paid ? paidBlock({ html: paidHTML })
        : lockFromItems(p, items, {
          note: '아래 ' + items.length + '개 항목과 다음 달 길일, 앞으로 30일 흐름이 이어집니다.',
          payNote: '오늘의 운세 상세 — 한 번 결제로 끝까지 읽습니다.'
        });

      var pick = '<div class="orb-ask" data-orb-ask>' +
        '<p class="oa-k">오늘의 고민</p>' +
        '<p class="oa-t">하나만 골라 마음에 두세요</p>' +
        '<div class="oa-chips">' + TALK.map(function (t) {
          return '<button class="oa-chip' + (t.on ? '' : ' deep') + '" type="button" data-ask="' + t.id + '">' +
            '<b>' + t.ko + '</b><span>' + t.q + '</span></button>';
        }).join('') + '</div>' +
        (TALK.some(function (t) { return !t.on; })
          ? '<button class="oa-more" type="button" data-ask-more>다른 고민 보기 (' + TALK.length + ')</button>'
          : '') +
        '<div class="oa-step" data-oa-step>' +
        '<p class="oa-step-k">그 사람 정보 <i>선택</i></p>' +
        '<div class="oa-row"><label>상대 생일<input type="text" inputmode="numeric" data-partner-bd placeholder="예: 0314 또는 03/14" maxlength="5"></label>' +
        '<div class="oa-sex"><button type="button" data-partner-sex="M">남</button><button type="button" data-partner-sex="F">여</button></div></div>' +
        '<label class="oa-say">두 분 상황 한 줄 <i>선택</i><textarea data-say maxlength="100" placeholder="예: 헤어진 지 두 달, 연락은 없어요"></textarea></label>' +
        '</div>' +
        '</div>';

      /* 2026-12-05 (윤창 님 지시) — 하루 한 번 제한을 없앴습니다. 갈래마다, 문지를 때마다 새로 뽑힙니다. */
      var scene = '<div class="orb-scene" data-orb>' +
        '<div class="orb-stage">' +
        '<img class="orb-art" src="assets/img/poses/orb-peek.jpg" alt="수정구에 손을 얹은 루나">' +
        '<img class="orb-alt" src="assets/img/poses/orb-surprise.jpg" alt="" aria-hidden="true">' +
        '<span class="orb-ball"><i class="orb-swirl"></i></span>' +
        '<span class="orb-glow"></span>' +
        '<span class="orb-flash"></span>' +
        '<button class="orb-hit" type="button" data-orb-hit aria-label="수정구를 문질러 주세요"></button>' +
        '</div>' +
        '<div class="orb-pop" data-orb-pop role="dialog" aria-label="수정구의 답">' +
        '<p class="orb-pop-k" data-orb-pop-k>수정구의 답</p>' +
        '<p class="orb-pop-b" data-orb-pop-b>오늘의 결</p>' +
        '<div class="orb-pop-ev" data-orb-pop-ev></div>' +
        '<p class="orb-pop-l" data-orb-pop-l>' + d.line + '</p>' +
        '<p class="orb-pop-tip">위 한 줄은 오늘의 결, 자세한 이야기는 아래에서 이어집니다.</p>' +
        '<p class="orb-pop-basis" data-orb-pop-basis></p>' +
        '<div class="orb-pop-btns">' +
        '<button class="orb-pop-detail" type="button" data-orb-pop-close>확인</button>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '<p class="orb-hint" data-orb-hint>아래에서 고민을 고르고, 수정구를 문질러 보세요. 몇 번이든 괜찮아요.</p>';

      /* 2026-12-05 (윤창 님 지시) — 수정구 그림을 맨 위로 올리고, 위쪽 여백을 줄입니다. */
      /* 2026-12-05 (윤창 님 지시) — 무료로는 고른 고민의 답 하나만 보입니다.
         오늘의 온도·달력·운세 항목은 수정구와 상관없으므로 이 화면에서 뺐습니다. */
      var body = '<div class="orb-page">' + scene + pick +
        '<div class="op-read" data-op-read></div>' +
        '<div class="op-foot">' + shareBtn({ type: 'tarot', kind: '오늘의 운세', cards: [], line: d.line, sub: d.band, art: null }) +
        '<button class="op-again" type="button" data-orb-replay>수정구 다시 문지르기</button>' +
        '</div>' +
        '</div></div>';

      return [pageStep({
        k: '', body: body,
        wire: function (host) { wireOrb(host, { TALK: TALK, answerOf: answerOf, d: d, sunSign: sid, FACTS: FACTS }); },
        getCfg: function () {
          return { product: p, html: catHTML(items) + '<div class="op-visual">' + calendarHTML(sid, true) + '</div><div class="op-visual">' + sparkHTML(sid, true) + '</div>' };
        }
      })];
    };
  }

  function wireOrb(host, opt) {
    opt = opt || {};
    var scene = host.querySelector('[data-orb]');
    if (!scene) return;
    var hit = host.querySelector('[data-orb-hit]');
    var read = host.querySelector('[data-op-read]');
    var hint = host.querySelector('[data-orb-hint]');
    var ball = scene.querySelector('.orb-ball');
    var pop = host.querySelector('[data-orb-pop]');
    var popK = host.querySelector('[data-orb-pop-k]');
    var popB = host.querySelector('[data-orb-pop-b]');
    var popL = host.querySelector('[data-orb-pop-l]');
    var popEv = host.querySelector('[data-orb-pop-ev]');
    var popBasis = host.querySelector('[data-orb-pop-basis]');
    var ask = host.querySelector('[data-orb-ask]');
    var chosen = null;
    [].forEach.call(host.querySelectorAll('[data-ask]'), function (b) {
      b.addEventListener('click', function () {
        chosen = b.getAttribute('data-ask');
        [].forEach.call(host.querySelectorAll('[data-ask]'), function (x) { x.classList.toggle('on', x === b); });
        var tp = (opt.TALK || []).filter(function (x) { return x.id === chosen; })[0] || {};
        if (step) {
          step.classList.toggle('open', tp.need === 'other');
          if (tp.need === 'other' && hint) hint.innerHTML = '<b>그 사람 정보</b>를 넣으면 답이 더 좁혀집니다. 비워도 됩니다';
        }
        if (hint && tp.need !== 'other') hint.innerHTML = '<b>그 고민</b>을 마음에 두고 수정구를 문질러 보세요';
      });
    });
    var step = host.querySelector('[data-oa-step]');
    var pbd = host.querySelector('[data-partner-bd]');
    var psex = null;
    var partner = null;
    function signIdx(m, d) {
      var b = [[3,21],[4,20],[5,21],[6,22],[7,23],[8,23],[9,23],[10,23],[11,22],[12,22],[1,20],[2,19]];
      var ord = ['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces'];
      for (var i = 0; i < b.length; i++) {
        var m0 = b[i][0], d0 = b[i][1];
        var nxt = b[(i + 1) % b.length];
        var inThis = (m === m0 && d >= d0) || (m === nxt[0] && d < nxt[1]);
        if (inThis) return i;
      }
      return 0;
    }
    function readPartner() {
      if (!pbd) return null;
      var v = (pbd.value || '').replace(/[^0-9]/g, '');
      if (v.length < 3) return null;
      var m, dd;
      if (v.length === 3) { m = +v.slice(0, 1); dd = +v.slice(1); }
      else { m = +v.slice(0, 2); dd = +v.slice(2, 4); }
      if (!(m >= 1 && m <= 12 && dd >= 1 && dd <= 31)) return null;
      var idx = signIdx(m, dd);
      var ord = ['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces'];
      var ko = (S.SIGN_KO && S.SIGN_KO[ord[idx]]) || '';
      var si = (opt.FACTS && opt.FACTS.sunIdx != null) ? opt.FACTS.sunIdx : (window.SL.SIGNS ? window.SL.SIGNS.indexOf(opt.sunSign) : null);
      return { id: ord[idx], idx: idx, signKo: ko, m: m, d: dd, sunIdx: si, sex: psex };
    }
    if (pbd) pbd.addEventListener('input', function () {
      var v = pbd.value.replace(/[^0-9]/g, '');
      if (v.length > 4) v = v.slice(0, 4);
      partner = readPartner();
      pbd.classList.toggle('ok', !!partner);
    });
    [].forEach.call(host.querySelectorAll('[data-partner-sex]'), function (b) {
      b.addEventListener('click', function () {
        psex = b.getAttribute('data-partner-sex');
        [].forEach.call(host.querySelectorAll('[data-partner-sex]'), function (x) { x.classList.toggle('on', x === b); });
        partner = readPartner();
      });
    });
    var more = host.querySelector('[data-ask-more]');
    if (more) more.addEventListener('click', function () {
      if (ask) ask.classList.add('open');
      more.style.display = 'none';
    });
    var popClose = host.querySelector('[data-orb-pop-close]');
    if (popClose) popClose.addEventListener('click', function () {
      if (pop) pop.classList.remove('on');
      if (hint) hint.textContent = '아래로 내리면 루나의 말이 이어집니다';
      if (ask) ask.classList.add('done');
    });
    var glow = scene.querySelector('.orb-glow');
    var e = 0, dragging = false, lastX = 0, lastY = 0, fired = false;

    /* 고른 고민의 답 하나만 그립니다. 아래층(전문)은 결제 뒤에 열립니다. */
    function renderRead(id, ans, t) {
      /* 화면이 다시 그려지면 참조가 끊기므로 그때마다 지금 화면의 자리를 찾습니다 */
      var cur = host.querySelector('[data-op-read]');
      if (cur) read = cur;
      if (!read) return;
      var sec = (ans && ans.sec) || [];
      var ev = (ans && ans.ev) || [];
      var paidNow = !!(window.PAYWALL && window.PAYWALL.has &&
        (id && window.PAYWALL.has('orb-' + id)));
      /* 결제하고 나면 맨 위에 한 방 — 설명 전에 한 대 맞는 문장 (2026-12-05 윤창 님 지시) */
      var kickHTML = (paidNow && ans && ans.kick) ? '<div class="orb-card orb-kick"><p class="ok-t">' + S.esc(ans.kick) + '</p></div>' : '';
      /* 지난 답과 나란히 — 같은 갈래를 예전에 물었으면 그때 문장을 보여 줍니다 */
      var pastHTML = '';
      if (paidNow && id) {
        try {
          var lg = JSON.parse(localStorage.getItem('starlit.orb.log') || '[]');
          var today = new Date().toISOString().slice(0, 10);
          var prev = (lg || []).filter(function (x) {
            return x && x.topic === id && x.short && String(x.at).slice(0, 10) !== today;
          })[0];
          if (prev) {
            var dt = new Date(prev.at);
            var pd = (dt.getMonth() + 1) + '/' + dt.getDate();
            pastHTML = '<div class="orb-card orb-past"><p class="oc-k">지난번엔 이랬어요 · ' + pd + '</p>' +
              '<div class="oc-a">' + S.esc(prev.short) + '</div>' +
              '<p class="oc-basis">그때와 지금, 하늘이 달라서 답도 달라졌습니다.</p></div>';
          }
        } catch (e) { pastHTML = ''; }
      }
      var head = '<div class="orb-card">' +
        '<p class="oc-k">' + S.esc((t && t.ko) || '오늘의 고민') + '</p>' +
        '<p class="oc-q">' + S.esc((t && t.q) || (ans && ans.t) || '') + '</p>' +
        '<div class="oc-a">' + S.esc((ans && (ans.s || ans.a)) || '') + '</div>' +
        '</div>' + kickHTML + pastHTML;
      var deeper = '';
      if (sec.length) {
        /* 2026-12-05 (윤창 님 지시) — 결제 단계는 두되, 결제 버튼을 누르면 바로 열립니다. */
        if (paidNow) {
          deeper = sec.map(function (x) {
            return '<div class="orb-card"><p class="oc-k">' + S.esc(x.k || '') + '</p>' +
              '<div class="oc-a">' + S.esc(x.a || x.t || x.v || '') + '</div></div>';
          }).join('') +
          (ev.length ? '<div class="orb-card"><p class="oc-k">이 답의 근거</p><div class="oc-ev">' +
            ev.map(function (v) { return '<span class="ope">' + S.esc(v) + '</span>'; }).join('') + '</div>' +
            ((ans && ans.basis) ? '<p class="oc-basis">' + S.esc(ans.basis) + '</p>' : '') + '</div>' : '');
        } else {
          deeper = '<div class="orb-lock">' +
            '<p class="ol-k">이어지는 풀이 ' + sec.length + '단</p>' +
            '<p class="ol-t">' + S.esc(sec[0].k || '자세한 풀이') + '부터 이어집니다.</p>' +
            '<button class="ol-btn" type="button" data-orb-unlock>전문 풀이 보기 · ' +
              ((window.PAYWALL && window.PAYWALL.priceOf) ? window.PAYWALL.won(window.PAYWALL.priceOf('orb-' + id)) : '2,900') + '원</button>' +
            '</div>';
          setTimeout(function () {
            var b = read.querySelector('[data-orb-unlock]');
            if (b) b.addEventListener('click', function () {
              if (window.PAYWALL) window.PAYWALL.open('orb-' + id);
            });
          }, 0);
        }
      }
      read.innerHTML = head + deeper;
      read.classList.add('on');
      if (!read.__orbUnlockBound) {
        read.__orbUnlockBound = true;
        document.addEventListener('starlit:unlock', function (ev) {
          try {
            var dd = ev && ev.detail || {};
            var last = read.__orbLast;
            if (!last) return;
            if (dd.product && dd.product !== ('orb-' + last.id)) return;
            renderRead(last.id, last.ans, last.t);
          } catch (e) {}
        });
      }
      read.__orbLast = { id: id, ans: ans, t: t };
    }

    function paint() {
      var v = Math.min(1, e);
      scene.style.setProperty('--e', v.toFixed(3));
    }
    function flash() {
      if (fired) return;
      fired = true;
      scene.classList.add('flash');
      if (hint) hint.textContent = '수정구가 빛났습니다';
      /* 번쩍이 가장 밝은 순간(약 0.2초)에 표정이 바뀌도록 조금 늦춰 겹칩니다 */
      setTimeout(function () { scene.classList.add('blink'); }, 150);
      setTimeout(function () { scene.classList.remove('blink'); }, 1500);
      setTimeout(function () {
        orbMark(dayKeyStr());
        if (read) { read.classList.add('on'); }
        if (hint) hint.textContent = '루나가 전하는 말';
        /* 2026-12-05 — 번쩍 뒤 자동 스크롤 없음, 그 자리에서 결과 팝업(윤창 님 지시) */
        if (pop) {
          var ans = chosen && opt.answerOf ? opt.answerOf(chosen, partner) : null;
          if (ans) {
            var t = (opt.TALK || []).filter(function (x) { return x.id === chosen; })[0];
            if (popK) popK.textContent = '수정구의 답';
            if (popB) popB.textContent = t ? t.q : ans.t;
            if (popL) popL.textContent = ans.s || ans.a;
            if (popEv) {
              popEv.innerHTML = (ans.ev || []).map(function (v) {
                return '<span class="ope">' + S.esc(v) + '</span>';
              }).join('');
            }
            if (popBasis) popBasis.textContent = ans.basis || '';
            renderRead(chosen, ans, t);
            try {
              localStorage.setItem('starlit.orb.last', JSON.stringify({
                at: new Date().toISOString(), topic: chosen, q: t ? t.q : ans.t,
                ko: t ? t.ko : '', short: ans.s || ans.a, line: ans.a,
                sec: ans.sec || [], tarot: ans.tarot || null, note: ans.note || '',
                ev: ans.ev || [], basis: ans.basis || '',
                day: (opt.d && opt.d.line) || '', band: (opt.d && opt.d.band) || ''
              }));
              /* 기록 — 같은 갈래를 여러 번 물으면 그때와 지금을 나란히 봅니다 */
              try {
                var lg = JSON.parse(localStorage.getItem('starlit.orb.log') || '[]');
                if (!Array.isArray(lg)) lg = [];
                var rec = {
                  at: new Date().toISOString(), topic: chosen, ko: t ? t.ko : '', q: t ? t.q : ans.t,
                  short: ans.s || ans.a, tarot: ans.tarot ? ans.tarot.ko : ''
                };
                /* 같은 날 같은 답이면 또 쌓지 않고 시각만 갱신 */
                if (lg[0] && lg[0].topic === rec.topic && lg[0].short === rec.short &&
                    String(lg[0].at).slice(0, 10) === rec.at.slice(0, 10)) {
                  rec.at = lg[0].at;
                  lg.shift();
                }
                lg.unshift(rec);
                localStorage.setItem('starlit.orb.log', JSON.stringify(lg.slice(0, 40)));
              } catch (e2) {}
            } catch (e) {}
          } else if (opt.d) {
            if (popB) popB.textContent = opt.d.band;
            if (popL) popL.textContent = opt.d.line;
          }
          pop.classList.add('on');
        }
      }, 1050);
    }
    function move(x, y) {
      if (!dragging) return;
      var dx = x - lastX, dy = y - lastY;
      lastX = x; lastY = y;
      e += Math.min(90, Math.sqrt(dx * dx + dy * dy)) / 480;
      paint();
      if (e >= 1) flash();
    }

    if (hit) {
      hit.addEventListener('pointerdown', function (ev) {
        if (fired) return;
        dragging = true; lastX = ev.clientX; lastY = ev.clientY;
        e += 0.04; paint();
        try { hit.setPointerCapture(ev.pointerId); } catch (err) {
          if (window.console) console.warn(err);
        }
        ev.preventDefault();
      });
      hit.addEventListener('pointermove', function (ev) { move(ev.clientX, ev.clientY); ev.preventDefault(); });
      /* 2026-12-04 — 문지르기가 안 먹는 기기에서도 한 번 누르면 열리게 */
      hit.addEventListener('click', function () { if (fired) return; e = 1; paint(); flash(); });
      hit.addEventListener('pointerup', function () { dragging = false; });
      hit.addEventListener('pointercancel', function () { dragging = false; });
      hit.addEventListener('pointerleave', function () { dragging = false; });
      /* 손가락이 없어도 쓸 수 있게 — 여러 번 누르면 차오릅니다 */
      hit.addEventListener('click', function () {
        if (fired) return;
        e += 0.08; paint();
        if (e >= 1) flash();
      });
    }

    /* 달력 */
    var cal = host.querySelector('[data-cal]');
    if (cal) {
      cal.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-cal-day]');
        if (!b) return;
        /* 출력 자리는 'p.cal-line' 하나입니다. 날짜 단추도 data-cal-line 을 달고 있어서
           속성 이름만으로 찾으면 문서 순서상 첫 날짜 단추가 잡혀, 단추 안에 긴 문장이 들어가 격자를 넘칩니다. */
        var line = host.querySelector('p.cal-line[data-cal-line]');
        var cp = prod('calendar');
        var locked = paywallOn() && cp && !bought(cp.id);
        if (line) {
          if (locked) {
            line.innerHTML = b.getAttribute('data-cal-day') + ' — 날짜별 상세는 <b>정가 ' + won(cp.price) + '원</b> 항목입니다. ' +
              '<button class="cal-buy" type="button" data-buy="calendar">결제하면 이 자리에서 열립니다</button>';
          } else {
            line.textContent = b.getAttribute('data-cal-day') + ' · ' + b.getAttribute('data-cal-line') +
              (cp && paywallOn() ? '' : ' (지금은 무료로 열려 있어요)');
          }
        }
        [].forEach.call(cal.querySelectorAll('[data-cal-day]'), function (x) { x.classList.toggle('on', x === b); });
      });
    }
    var replay = host.querySelector('[data-orb-replay]');
    if (replay) replay.addEventListener('click', function () {
      try { localStorage.removeItem('starlit.orb.' + dayKeyStr()); } catch (err) {}
      pendingSel = null;
      rebuild();
    });
  }

  /* =========================================================
     별자리 · 차트 · 종합 — 들어가면 바로 결과
     ========================================================= */
  function makeSign() {
    return function make() {
      if (!S.birth() || askBirth) return [birthPage('assets/img/poses/skymap.jpg', '별자리', '내 별자리의 성격과 관계를 보려면 생일이 필요합니다.')];
      var ch = meChart();
      var sid = (ch && ch.planets && ch.planets[0]) ? ch.planets[0].sign : 'aries';
      var s = S.signOf(sid);
      var p = prod('sign');
      var ctx = ctxOf();
      var items = P ? P.sign(ctx, sid) : [];
      if (L && L.sign) items = L.merge(items, L.sign(ctx, sid));
      var lines = previewLines(items, 3);
      var paid = paywallOn() && bought(p.id);

      /* 결제한 본문 — 루나가 지은 신탁시 한 편 + 별자리 해설 (2026-12-13) */
      function signPaid() {
        return lunaVerse({
          chart: ch, gate: p.id, title: '루나가 지은 신탁시', sub: '내 별자리로 지은 네 행',
          art: zodiacArt(sid), alt: s.ko + ' 별자리 그림',
          focus: '이 화면은 내 별자리 결과다. 태양이 놓인 ' + s.ko + ' 하나를 앞세우고, 달과 상승궁은 곁들인다. 별자리 해설을 시로 옮기지 않는다.'
        }) + catHTML(items);
      }

      var myDeg = (ch && ch.planets && ch.planets[0]) ? ch.planets[0].deg : 0;
      var body = heroHTML({
        art: zodiacArt(sid), k: '내 별자리', t: s.ko,
        s: s.range + ' · ' + s.el + ' · 지배 행성 ' + s.ruler, tall: true
      }) +
        S.signCard(sid, { k: '내 별자리 · ' + s.ko, line: s.tag, deg: myDeg + '°', art: false }) +
        tasteBox('이 별의 두세 줄', lines, '무료') +
        (paid ? paidBlock({ html: signPaid() })
          : lockFromItems(p, items, {
            note: '아래 ' + items.length + '개 항목이 이어집니다.',
            payNote: '내 별자리 해설 — 한 번 결제로 끝까지 읽습니다.',
            firstToc: [{ t: '루나가 지은 신탁시 한 편', s: '내 별자리로 지은 네 행', c: '' }]
          })) +
        '<div class="op-foot">' + shareBtn({ kind: '별자리', name: s.ko, line: s.sunOne, sub: s.el + ' · ' + s.ruler, axes: ch ? S.axesOf(ch) : null }) + '</div>';
      return [pageStep({
        k: '', body: body,
        getCfg: function () { return { product: p, html: signPaid() }; }
      })];
    };
  }

  function chartDeepItems(ctx) {
    var ch = ctx.chart;
    if (!ch || !ch.planets) return [];
    var p = ch.planets;
    var ax = S.axesOf(ch), names = ['중심', '감정', '사고', '관계', '추진', '성장'];
    var maxI = 0;
    for (var i = 1; i < ax.length; i++) if (ax[i] > ax[maxI]) maxI = i;
    var sun = p[0], moon = p[1];
    var sunS = S.signOf(sun.sign), moonS = S.signOf(moon.sign);
    return [
      { title: '강한 행성 — ' + names[maxI] + ' 축', action: '그 축을 쓰는 일을 오늘 하나 해 보세요.', paras: [
        '여섯 축 가운데 ' + names[maxI] + ' 축이 가장 높게 잡혔습니다. 이 축은 ' + sunS.ko + '의 태양과 ' + moonS.ko + '의 달이 함께 만든 결과입니다.',
        sunS.sunOne,
        moonS.moonOne,
        '이 축이 강한 사람은 그 자리에서 남보다 먼저 반응합니다. 그래서 잘 쓰면 강점이 되고, 지칠 때는 같은 자리에서 과하게 소모됩니다.',
        '축은 점수가 아니라 쓰는 방식의 문제입니다. 오늘은 이 축을 한 번만 의식해서 써 보세요.'
      ] },
      { title: '잘 맞는 일의 조건', action: '조건 세 개 중 하나를 골라 이번 주에 맞춰 보세요.', paras: [
        '이 차트는 ' + S.signOf(sun.sign).el + '의 방식으로 일할 때 덜 지칩니다.',
        sunS.todo,
        '혼자 하는 일보다 순서를 세울 수 있는 일, 결과가 눈에 보이는 일에서 오래 갑니다.',
        '반대로 설명 없이 반복만 하는 자리에서는 금방 지칩니다. 그럴 때는 순서를 직접 정해 보세요.'
      ] },
      { title: '과하게 쓸 때의 약점', action: '오늘 한 번은 그 습관을 멈춰 보세요.', paras: [
        S.signOf(sun.sign).blocks && S.signOf(sun.sign).blocks[5] ? (S.signOf(sun.sign).blocks[5].s[0] || '') : '',
        S.signOf(moon.sign).blocks && S.signOf(moon.sign).blocks[5] ? (S.signOf(moon.sign).blocks[5].s[1] || '') : '',
        '강점과 약점은 같은 자리에서 나옵니다. 많이 쓰는 사람은 그만큼 그 자리에서 지칩니다.',
        '오늘은 그 습관이 나오는 순간을 한 번 알아채기만 해도 충분합니다.'
      ] }
    ];
  }

  function makeChart() {
    return function make() {
      var vb = replayBirth || S.birth();
      if (!vb || askBirth) return [birthPage('assets/img/poses/staff.jpg', '내 차트', '사주 네 기둥과 출생차트를 그리려면 생일이 필요합니다.')];
      var b = vb;
      var p = prod('chart');
      var ctx = ctxOf();
      var o = safeContent('chart', ctx);
      var items = P ? P.chart(ctx) : [];
      var ch = ctx.chart;
      var R = window.REPORT;
      var asc = (ch && ch.angles && ch.timeKnown) ? ch.angles.asc : null;
      var paid = paywallOn() && bought(p.id);
      var A = (R && R.astroRead) ? R.astroRead(ch) : null;
      /* 무료 경계 — 본문을 문장 단위로 1문장만 떼고, 핵심 한 줄과 합쳐 정확히 2줄 */
      var cut = (A && R && R.cutPreview) ? R.cutPreview(A.paras, 1) : null;

      /* 2026-12-11 — 결과지 골격 개편 (원강 님 지시).
         방 이름 → 이번 회차 제목 → 핵심 한 줄 → 본문 한 덩어리
         → 오늘 해 볼 한 가지 → 다음에 볼 것.
         '오늘의 결 59°' 같은 결과값은 걷어내고 날짜·시각·도시만 남깁니다. */
      var stamp = b.y + '. ' + S.pad(b.m) + '. ' + S.pad(b.d) + '. · ' +
        (b.unknown ? '시각 모름 · 정오 기준' : S.pad(b.h) + ':' + S.pad(b.mi)) +
        ' · ' + (b.city || '서울');

      var wheelCap = '바깥 띠가 열두 별자리, 안쪽 가는 선이 열두 집이에요. 금빛 테를 두른 두 점이 태양과 달, 왼쪽의 굵은 금빛 선이 상승궁(ASC)이에요.' +
        (asc ? '' : ' 태어난 시각이 없어 상승궁은 비웠어요.');

      /* ①②③④ 앞부분 — 방 이름 · 회차 제목 · 핵심 한 줄 · 본문 첫 문장 */
      var free;
      if (!ch || !ch.planets) {
        /* 차트를 계산하지 못한 경우 — 예전 화면 그대로 안내만 둡니다. */
        free = '<div class="op-visual">' + (o.free || '') + '</div>';
      } else if (A) {
        free = '<article class="rpt rpt-astro">' +
            R.head('점성술의 방 · 루나', A.title, stamp) +
            R.keyLine(A.key) +
            R.bodyBlock(cut.free) +
            R.rule() +
            R.fig('출생 차트', '12칸 · 실제 각도', R.wheel(ch) + R.wheelLegend(ch), wheelCap) +
          '</article>';
      } else {
        free = heroHTML({ art: 'assets/img/poses/staff.jpg', k: '내 차트', t: '내 차트', s: stamp }) +
          cardWith(o.free, 'svg.wheel') + tasteBox('핵심 한 줄', previewLines(items, 2), '무료 두 줄');
      }

      /* 무료 경계 — 2문장 아래는 목차와 결제 안내만. 유료 본문은 HTML에 싣지 않습니다. */
      function coverHTML() {
        var toc = [
          { t: '본문 — 이어지는 해설', s: '태양·달·상승·네 기운', c: '' },
          { t: '루나의 신탁시 한 편', s: '놓인 차트로 지은 네 행', c: '' },
          { t: '사원소 비율', s: '네 기운의 두께', c: '막대' },
          { t: '행성 한눈에', s: '열 개의 자리와 한 줄 뜻', c: '표' },
          { t: '오늘 해 볼 한 가지', s: '오늘 실제로 할 행동 하나', c: '' }
        ];
        return cutHTML({
          lock: true,
          line: ['여기까지가 무료예요.', '아래부터는 본문과 도식이 이어져요.'],
          toc: toc,
          meta: '도식 2개 · 시 한 편',
          foot: '',
          after: payRow(p, '내 차트 — 한 번 결제로 끝까지 읽어요.', '결제')
        });
      }

      /* ④⑤ — 본문 한 덩어리 · 시 · 도식 2개 · 오늘 해 볼 한 가지 */
      function paidBody() {
        if (!R || !A) return catHTML(items) + o.full;
        return lunaVerse({
          chart: ch, gate: p.id, title: '루나가 지은 신탁시', sub: '놓인 차트로 지은 네 행',
          focus: '이 화면은 내 차트 결과다. 태양·달·상승궁과 사원소 비율을 그대로 살려 한 편을 짓는다.'
        }) +
          '<article class="rpt rpt-paid">' +
            R.bodyBlock(cut.paid) +
            (R.chartVerse ? R.chartVerse(ch) : '') +
            R.fig('사원소 비율', '네 기운의 두께', R.elemBars(ch),
              '태양·달·상승궁은 두 번, 나머지 행성은 한 번씩 세었어요.' +
              (asc ? '' : ' 시각을 몰라 상승궁은 뺐어요.')) +
            R.fig('행성 한눈에', '별이 놓인 자리', R.planets(ch),
              '태양부터 명왕성까지, 놓인 자리 그대로 적었어요.') +
            R.todo(A.todo, '오늘 해 볼 한 가지') +
          '</article>';
      }

      /* ⑥ 다음에 볼 것 — 심화 상품(9,900) 한 줄 + 이어서 볼 곳 한 줄 */
      /* 유료 본문은 태그(근거 칩) 없이 제목·문단만 — 결과값을 붙이지 않습니다. */
      function plainSecs(list) {
        return (list || []).map(function (it, i) {
          return '<section class="rpt-sec"><h2><i>' + (i + 1) + '</i><span class="rpt-sec-t">' + S.esc(it.title) + '</span></h2>' +
            (it.paras || []).map(function (t, j) {
              return '<p class="rpt-p' + (j === 0 ? ' lead' : '') + '">' + S.esc(t) + '</p>';
            }).join('') +
            '</section>';
        }).join('');
      }

      /* 심화 분량 — 문단이 아니라 '문장' 수로 셉니다(화면 숫자가 실제와 어긋나지 않게). */
      function deepMeta(list) {
        var n = 0;
        (list || []).forEach(function (it) {
          (it.paras || []).forEach(function (t) {
            n += (R && R.splitSentences) ? R.splitSentences(t).length : 1;
          });
        });
        return (list || []).length + '항목 · 약 ' + n + '문장';
      }

      function nextInner() {
        var dp = prod('chart-deep');
        if (!dp) return '';
        var deep = (L && L.chartDeep) ? L.chartDeep(ctx) : chartDeepItems(ctx);
        var opened = !paywallOn() || bought(dp.id);
        var deepOpen = function () {
          return '<div class="op-paid" data-op-paid><p class="op-opened">열려 있습니다</p>' + plainSecs(deep) + '</div>';
        };
        if (!opened) DEEP[dp.id] = deepOpen;
        return '<div class="rpt-next-deep">' +
          '<p class="rpt-next-t">타고난 성향 심화 — 재능과 적성, 과하게 쓸 때 무너지는 자리.</p>' +
          (opened ? deepOpen()
            : lockFromItems(dp, deep, {
              note: '재능·적성 세 항목이 이어져요.',
              payNote: '타고난 성향 심화 — 결제하면 바로 열려요.',
              meta: deepMeta(deep),
              sentences: true,
              beforePay: (window.SEALS ? window.SEALS.addonHTML('chart', { price: dp.price, chart: ctx.chart }) : '')
            })).replace('<div class="op-cut op-lock" ', '<div class="op-cut op-lock" data-deep-lock="' + dp.id + '" ') +
        '</div>';
      }

      var body = '<img class="rpt-hero" src="assets/img/poses/staff.jpg" alt="수정구에 손을 얹고 앉은 루나">' +
        free +
        (paid ? paidBlock({ html: paidBody() }) : coverHTML()) +
        (A ? R.nextWrap(nextInner(), [
          { href: '#/sign', ko: '내 별자리' },
          { href: '#/today', ko: '오늘의 운세' },
          { href: '#/love', ko: '궁합' },
          { href: '#/elements', ko: '연금술의 방' },
          { href: '#/oracle', ko: '오라클 한 장' }
        ]) : '') +
        '<div class="op-foot">' + shareBtn(o.share) + '</div>' +
        (R ? R.foot() : '') +
        (R ? R.glossary() + R.sourceLine() : '');
      return [pageStep({
        k: '', body: body, ev: false,
        getCfg: function () { return { product: p, html: paidBody() }; }
      })];
    };
  }

  function makeFull() {
    function crossPages() {
      var ctx = ctxOf();
      var ch = ctx.chart;
      var sun = ch && ch.planets ? ch.planets[0] : null;
      var moon = ch && ch.planets ? ch.planets[1] : null;
      var pages = [];
      if (sun && moon) {
        var sq = S.signOf(sun.sign), sm = S.signOf(moon.sign);
        var diff = ((S.SIGNS.indexOf(sun.sign) - S.SIGNS.indexOf(moon.sign)) % 12 + 12) % 12;
        var rel = ['같은 자리', '한 칸 이웃', '두 칸 — 편한 각', '세 칸 — 부딪히는 각', '네 칸 — 편한 각', '다섯 칸 — 큰 각 없음', '여섯 칸 — 마주 보는 자리'][Math.min(diff, 6)];
        pages.push({
          title: '세 자리 교차 — 태양 · 달',
          html: '<p class="p">' + S.esc('태양은 ' + sq.ko + ', 달은 ' + sm.ko + ' — 두 자리가 ' + rel + '에 있습니다. ' +
            sq.sunOne + ' ' + sm.moonOne +
            ' 겉으로 보이는 결(태양)과 속에서 반응하는 결(달)이 이렇게 다르면, 결정을 내릴 때 무엇이 먼저 움직이는지 알아 두는 것이 도움이 됩니다.') + '</p>'
        });
      }
      pages.push({
        title: 'PDF 소장본',
        html: '<p class="p">이 리포트를 PDF로 저장해 두면 화면 없이도 볼 수 있습니다. 브라우저 인쇄 창에서 "PDF로 저장"을 고르세요.</p>' +
          '<button class="btn ghost" type="button" data-report-print style="margin-top:12px">PDF 소장본 만들기 (인쇄)</button>'
      });
      return pages;
    }
    return function make() {
      if (!S.birth() || askBirth) return [birthPage('assets/img/poses/two-stars.jpg', '종합 리포트', '오늘·별자리·차트를 겹쳐 읽으려면 생일이 필요합니다.')];
      var f = prod('full');
      var ctx = ctxOf();
      var ch = ctx.chart;
      var sid = (ch && ch.planets && ch.planets[0]) ? ch.planets[0].sign : 'aquarius';
      var items = P ? P.full(ctx) : [];
      if (L && L.full) items = L.merge(items, L.full(ctx));
      var lines = previewLines(items, 3);
      var pages = crossPages();
      var extra = pages.map(function (pg) { return '<section class="plus-sec"><h2>' + S.esc(pg.title) + '</h2>' + pg.html + '</section>'; }).join('');
      /* 무료 화면에서 걷어낸 원소 해석·수트 카드·연금술 단계를 여기(유료 본문)로 옮겨 붙입니다. */
      if (window.ELEMENTS && window.ELEMENTS.paidHTML) {
        try {
          var pt = window.ELEMENTS.tally(S.birth());
          if (pt) extra += '<section class="plus-sec">' + window.ELEMENTS.paidHTML(pt, S.birth(), true, true) + '</section>';
        } catch (e) { if (window.console) console.warn('[paid elements]', e); }
      }
      /* 인쇄본(양피지 리포트)이 쓸 재료 — 화면과 같은 items·pages 를 넘깁니다. */
      window.__SL_REPORT = { items: items, pages: pages,
        addon: (function () { try { return localStorage.getItem('starlit.addon.alchemy') === '1'; } catch (e) { return false; } })() };
      var paid = paywallOn() && bought(f.id);

      /* 결제한 본문 — 루나가 지은 신탁시 한 편 + 세 축 교차 + 인쇄본 (2026-12-13) */
      function fullPaid() {
        return lunaVerse({
          chart: ch, gate: f.id, title: '한 권의 신탁시', sub: '오늘·별자리·차트를 겹친 네 행',
          art: 'assets/img/poses/two-stars.jpg', alt: '두 별을 겹친 그림',
          focus: '이 화면은 종합 리포트다. 오늘·별자리·차트 세 축을 한 권으로 겹쳤다. 세 축을 꿰는 한 편을 짓는다.'
        }) + catHTML(items) + extra;
      }

      var body = heroHTML({
        art: 'assets/img/poses/two-stars.jpg', k: '종합 리포트', t: '한 권으로',
        s: '오늘 · 별자리 · 차트를 겹쳐 읽고 PDF로 남깁니다.'
      }) + tasteBox('세 축에서 한 줄씩', lines, '무료') +
        (paid ? paidBlock({ html: fullPaid() })
          : lockFromItems(f, items, {
            note: '아래 ' + items.length + '개 항목과 세 자리 교차, PDF 소장본이 이어집니다.',
            payNote: '종합 리포트 — 한 번 결제로 끝까지 읽습니다.',
            firstToc: [{ t: '한 권의 신탁시', s: '세 축을 겹친 네 행', c: '' }],
            beforePay: (window.SEALS ? window.SEALS.addonHTML('full', { price: f.price, chart: ch }) : '')
          })) +
        '<div class="op-foot">' + promoBtn(promoFullData(), '결과 카드 공유') + '</div>';
      return [pageStep({
        k: '', body: body,
        getCfg: function () { return { product: f, html: fullPaid() }; }
      })];
    };
  }

  /* =========================================================
     타로 — 주제 → 섞기 → 펼치기 → 탭 → 결과 (저장)
     ========================================================= */
  var TAROT_CHECKS = {
    love: ['지금 마음에 있는 사람이 있다면', '내 마음이 어느 쪽인지 정리하고 싶다면', '먼저 말을 걸지 망설이고 있다면'],
    reunion: ['끊긴 연락을 다시 이어 볼지 고민 중이라면', '상대가 지금 무엇을 생각하는지 궁금하다면', '기다릴지 먼저 할지 정하고 싶다면'],
    work: ['이직과 잔류 사이에서 망설이고 있다면', '지금 자리에서 언제까지 버틸지 궁금하다면', '평가를 앞두고 마음이 무거운 편이라면'],
    money: ['이번 달 지출이 예상보다 큰 편이라면', '큰 결정을 앞두고 미루고 있다면', '새는 돈의 자리를 찾고 싶다면'],
    relation: ['설명하지 않아 서운한 사람이 있다면', '오해를 풀고 싶은데 말이 안 나온다면', '거리를 둘지 가까이 갈지 고민 중이라면'],
    self: ['요즘 내가 어떤 상태인지 알고 싶다면', '올해 남은 시간을 어떻게 쓸지 정하고 싶다면', '남의 기준으로 나를 재고 있다면'],
    decision: ['두 갈래 앞에서 며칠째 멈춰 있다면', '지금 움직여도 되는지 알고 싶다면', '기다리는 쪽이 나은지 확인하고 싶다면'],
    today: ['오늘 하루가 유난히 무거웠다면', '오늘 조심할 것을 미리 알고 싶다면', '하루를 정리하고 잠들고 싶다면']
  };

  var TAROT_N = 12;
  var pendingTopic = null;
  var pendingQuestion = null;   /* 방 입장 화면이 들고 온 질문 한 줄 */
  var restoreTarot = null;

  function saveReading(rec) {
    try {
      var a = JSON.parse(localStorage.getItem('starlit.readings') || '[]');
      if (!Array.isArray(a)) a = [];
      a = a.filter(function (x) { return x && x.id !== rec.id; });
      a.unshift(rec);
      localStorage.setItem('starlit.readings', JSON.stringify(a.slice(0, 40)));
    } catch (e) {}
  }
  function readings() {
    try { var a = JSON.parse(localStorage.getItem('starlit.readings') || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function cardById(id) {
    var list = tarotDeck();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function makeTarot() {
    var restore = restoreTarot;
    restoreTarot = null;
    var topic = (restore && restore.topic) || pendingTopic || 'love';
    pendingTopic = null;
    var st = { mode: (restore && restore.mode) || 'one', topic: topic, picks: [], out: null, saved: false,
      table: null, pos: null };
    if (restore && restore.question) { st.question = restore.question; pendingQuestion = null; }
    else if (!restore && pendingQuestion) { st.question = pendingQuestion; pendingQuestion = null; }
    if (restore && restore.cards && restore.cards.length) {
      restore.cards.forEach(function (c) {
        var card = cardById(c.id);
        if (card) st.picks.push({ card: card, rev: !!c.rev });
      });
      st.mode = restore.mode || (st.picks.length > 1 ? 'three' : 'one');
      st.saved = true;
    }

    function need() { return st.mode === 'three' ? 3 : 1; }
    function done() { return st.picks.length >= need(); }
    function pOf() { return prod(st.mode === 'three' ? 'tarot-three' : 'tarot-one'); }
    function topicKo() { for (var i = 0; i < (P ? P.TOPICS.length : 0); i++) if (P.TOPICS[i].id === st.topic) return P.TOPICS[i].ko; return '오늘'; }

    /* 78장을 섞어 그중 서른 장만 탁자에 뿌립니다. 이미 집은 카드는 그대로 두고 나머지만 새로 뽑습니다.
       2026-12-11 — Math.random 대신 암호 난수(crypto.getRandomValues)로 섞습니다. */
    function rnd() {
      try {
        var b = new Uint32Array(1);
        (window.crypto || window.msCrypto).getRandomValues(b);
        return b[0] / 4294967296;
      } catch (e) { return Math.random(); }
    }
    function odds() { return rnd() < 0.38; }
    function dealt() {
      var taken = {};
      st.picks.forEach(function (p) { taken[p.card.id] = 1; });
      var pool = [], all = tarotDeck(), i;
      for (i = 0; i < all.length; i++) if (!taken[all[i].id]) pool.push(all[i]);
      for (i = pool.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1)), t = pool[i];
        pool[i] = pool[j]; pool[j] = t;
      }
      var rows = [];
      st.picks.forEach(function (p) { rows.push({ card: p.card, rev: !!p.rev, picked: true }); });
      for (i = 0; i < pool.length && rows.length < TAROT_N; i++) {
        rows.push({ card: pool[i], rev: odds(), picked: false });
      }
      st.table = rows;
      st.pos = scatter(rows.length);
    }

    /* 탁자 위에 일자로 쭉 펼친 자리 — 카드 한 벌을 왼쪽에서 오른쪽으로 겹쳐 펼칩니다.
       한쪽 끝으로 갈수록 조금씩 기울여, 손으로 펼친 카드처럼 보이게 합니다. */
    function scatter(n) {
      var pts = [], i, left = 9, span = 82;
      for (i = 0; i < n; i++) {
        var t = n > 1 ? i / (n - 1) : 0.5;
        var arc = Math.sin(t * Math.PI);
        pts.push({
          x: left + t * span,
          y: 52 - arc * 8,
          rot: -9 + t * 18,
          dl: Math.round(i * 34),
          dx: 0,
          z: 10 + i
        });
      }
      return pts;
    }

    function faceHTML(e) {
      return '<img src="' + cardArt(e.card) + '" alt="' + S.esc(e.card.ko) + '"' +
        (e.rev ? ' style="transform:rotate(180deg)"' : '') + '>' +
        (e.rev ? '<span class="rev">역</span>' : '');
    }

    function slotsHTML() {
      if (!st.table) dealt();
      var h = '';
      for (var i = 0; i < st.table.length; i++) {
        var e = st.table[i], p = st.pos[i] || { x: 50, y: 50, rot: 0, z: 10, dl: 0, dx: 0 };
        h += '<button class="tp-slot' + (e.picked ? ' flip' : '') + '" type="button" data-tp-i="' + i + '" ' +
          'style="left:' + p.x.toFixed(2) + '%;top:' + p.y.toFixed(2) + '%;--rot:' + p.rot.toFixed(1) + 'deg;' +
          '--dl:' + p.dl + 'ms;--dx:' + p.dx + 'px;z-index:' + (e.picked ? 90 : p.z) + '" ' +
          'aria-label="' + (i + 1) + '번째 카드">' +
          '<span class="inner"><span class="side back"><img src="assets/img/tarot-cards/back.jpg" alt=""></span>' +
          '<span class="side face">' + (e.picked ? faceHTML(e) : '') + '</span></span></button>';
      }
      return h;
    }

    /* 아직 펼치지 않은 카드 뭉치 — 왼쪽에 겹쳐 둡니다. 여기서 한 장씩 날아가 펼쳐집니다. */
    function pileHTML() {
      if (done()) return '';
      var h = '<div class="tp-pile" aria-hidden="true">';
      for (var i = 0; i < 5; i++) h += '<i style="--k:' + i + '"></i>';
      return h + '</div>';
    }

    /* 카드가 뭉치에서 한 장씩 날아와 자리를 잡도록 출발점을 잽니다. */
    function dealFrom(root) {
      var deck = root.querySelector ? root.querySelector('[data-tp-deck]') : null;
      if (!deck) return;
      var pile = deck.querySelector('.tp-pile');
      if (!pile) return;
      var pr = pile.getBoundingClientRect();
      var px = pr.left + pr.width / 2, py = pr.top + pr.height / 2;
      Array.prototype.forEach.call(deck.querySelectorAll('.tp-slot'), function (el) {
        var r = el.getBoundingClientRect();
        var dx = px - (r.left + r.width / 2);
        var dy = py - (r.top + r.height / 2);
        el.style.setProperty('--sx', Math.round(dx) + 'px');
        el.style.setProperty('--sy', Math.round(dy) + 'px');
      });
    }

    function ctHTML() {
      if (done()) return '다 놓였습니다';
      if (st.mode === 'three') {
        var no = st.picks.length + 1;
        return '<b>' + no + '</b>/3 · ' + (no >= 3 ? '마지막 카드' : '카드를 집어 보렴');
      }
      return '카드를 <b>1</b>장 집어 보렴';
    }

    function topicObj() {
      if (!P) return null;
      for (var i = 0; i < P.TOPICS.length; i++) if (P.TOPICS[i].id === st.topic) return P.TOPICS[i];
      return P.TOPICS[0];
    }
    function topicRow() {
      if (!P) return '';
      var t = topicObj();
      if (t && t.qs && !st.question) st.question = t.qs[0];
      return '<div class="tp-topics">' + P.TOPICS.map(function (x) {
        return '<button type="button" data-tp-topic="' + x.id + '" class="' + (st.topic === x.id ? 'on' : '') + '">' + x.ko + '</button>';
      }).join('') + '</div>' +
      (t && t.qs ? '<div class="tp-qs">' + t.qs.map(function (q) {
        return '<button type="button" data-tp-q="' + S.esc(q) + '" class="' + (st.question === q ? 'on' : '') + '">' + S.esc(q) + '</button>';
      }).join('') + '</div>' : '');
    }

    function sceneHTML() {
      return '<div class="tp-scene">' +
        '<div class="tp-photo"><img class="art" src="assets/img/poses/mira-table.jpg" alt="탁자에 앉아 카드를 펼쳐 놓은 미라"></div>' +
        '<div class="tp-scrim"></div>' +
        '<div class="tp-head"><p class="k">타로 · ' + S.esc(topicKo()) + '</p>' +
        '<h1>' + (done() ? '카드가 놓였구나' : '어서 오렴. 앞일이 궁금해 왔느냐') + '</h1>' +
        '<p class="s">' + (done() ? '아래로 내려 읽어 보렴' : '카드를 한 장 집어 보렴') + '</p></div>' +
        '<div class="tp-deck" data-tp-deck>' + pileHTML() + slotsHTML() + '</div>' +
        '<div class="tp-bar">' +
        '<span class="ct" data-tp-ct>' + ctHTML() + '</span>' +
        '<button class="tp-mix" type="button" data-tp-shuffle aria-label="카드를 다시 펼치기"' + (done() ? ' disabled' : '') + '>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h3.5l9 10H20M4 17h3.5l9-10H20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M17.4 4.2 20.5 7l-3.1 2.8M17.4 14.2 20.5 17l-3.1 2.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '<i>섞기</i></button>' +
        '<span class="tp-seg">' +
        '<button type="button" data-tp-mode="one" class="' + (st.mode === 'one' ? 'on' : '') + '">한 장</button>' +
        '<button type="button" data-tp-mode="three" class="' + (st.mode === 'three' ? 'on' : '') + '">세 장</button>' +
        '</span></div>' +
        '<p class="tp-rand">섞기는 무작위 — 카드는 암호 난수로 섞고, 뽑는 순서를 미리 정해 두지 않습니다.</p>' +
        '</div>';
    }

    function buildOut() {
      var one = st.mode === 'one';
      var cards = st.picks.map(function (p) { return p.card; });
      var revs = st.picks.map(function (p) { return p.rev; });
      var items;
      if (one) {
        items = P ? P.tarotOne(cards[0], revs[0], st.topic) : [];
        if (L && L.tarotOne) items = L.merge(items, L.tarotOne(cards[0], revs[0], st.topic));
      } else {
        var combo = (window.TarotCombo && window.TarotCombo.read(cards, revs, tarotDeck())) || null;
        items = P ? P.tarotThree(cards, revs, combo, st.topic) : [];
        if (L && L.tarotThree) items = L.merge(items, L.tarotThree(cards, revs, combo, st.topic));
      }
      if (st.question && items.length) {
        var qEnd = st.question.slice(-1), qJong = (qEnd.charCodeAt(0) - 0xAC00) % 28 !== 0;
        items[0].paras.unshift('질문은 "' + st.question + '"' + (qJong ? '이었습니다' : '였습니다') +
          '. 이 카드는 결론을 정해 주지 않고, 지금 어느 쪽으로 기울어 보이는지만 보여 줍니다.');
      }
      st.out = { items: items };
      if (!st.saved) {
        st.saved = true;
        var line = one ? cards[0].ko + ' — ' + (revs[0] ? '역방향' : '정방향') : cards.map(function (c, i) { return posName(i) + ' ' + c.ko; }).join(' · ');
        saveReading({
          id: 'r' + Date.now().toString(36),
          at: Date.now(),
          axis: 'tarot',
          mode: st.mode,
          topic: st.topic,
          cards: cards.map(function (c, i) { return { id: c.id, rev: revs[i] }; }),
          line: line
        });
      }
    }

    function isDaily() { return st.topic === 'today' && st.mode === 'one'; }

    /* 신탁시 — 78장 모두. 시 네 행과 미라의 풀이 전부 무료입니다(2026-12-08 지시).
       결과지 골격(2026-12-11): 방 이름 → 회차 제목 → 핵심 한 줄 → 본문 한 덩어리
       → 오늘 할 한 가지 → 다음에 볼 것 → 미라와 한마디. 그리는 일은 js/tarot-sheet.js 몫입니다.
       유료는 카드별 심화 해설뿐이라 여기서는 아무것도 숨기지 않습니다. */
    function verseHTML() {
      if (st.mode !== 'one' || !st.picks.length || !window.TAROT_SHEET) return '';
      var pk = st.picks[0];
      return window.TAROT_SHEET.one(pk.card.id, { kind: 'one', rev: !!pk.rev, topic: st.topic });
    }

    /* 세 장 조합 결과지 — 1장과 같은 골격으로 js/tarot-sheet.js 가 그립니다.
       조합 4행시와 조합 풀이는 규칙 코드(tarot-combo.js)가 엮고, 시는 78장 고정 문구입니다. */
    function verse3HTML() {
      if (st.mode !== 'three' || st.picks.length < 3 || !window.TAROT_SHEET) return '';
      var TC = window.TarotCombo;
      var vr = TC && TC.verse ? TC.verse(st.picks.map(function (p) { return p.card; })) : null;
      if (!vr) return '';
      return window.TAROT_SHEET.three(st.picks, vr);
    }

    /* 결제한 본문 끝에 붙는 한 단락 — 미라의 깊은 풀이.
       뽑기·시·조합 풀이는 그대로 두고, 그 위에 얹는 한 단락만 받습니다(2026-12-08). */
    function deepReadBlock() {
      if (!window.AIRA || !st.picks.length) return '';
      var one = st.mode === 'one';
      var p = pOf();
      var byId = window.TAROT_VERSE || {};
      var cards = st.picks.map(function (pk, i) {
        var v = byId[pk.card.id] || {};
        return {
          ko: pk.card.ko, kw: pk.card.kw || '', element: pk.card.element || '',
          pos: one ? '지금' : posName(i), rev: !!pk.rev,
          lines: (v.lines || []).slice(0, 4)
        };
      });
      return window.AIRA.make({
        mode: 'tarot', spread: one ? 'one' : 'three', gate: p && p.id,
        title: one ? '이 카드로 지은 신탁시' : '세 장으로 지은 신탁시', kicker: '타로의 방 · 미라',
        sub: one ? '규칙으로 놓인 카드 위에 한 편 더' : '놓인 세 장으로 한 편 더',
        voice: 'mira',
        art: 'static/rooms/tarot.jpg',
        alt: '탁자에 카드를 펼쳐 놓은 미라',
        waitSr: '미라가 신탁시를 짓는 중입니다.',
        hums: ['미라가 카드를 다시 뒤집는다…', '표지의 결을 살핀다…', '한 행씩 앉힌다…'],
        note: '뽑힌 카드와 적어 주신 물음은 이 시를 받기 위해 미라의 서버로 보내집니다.',
        body: { question: st.question || '', cards: cards }
      });
    }

    function resultHTML() {
      if (!done() || !st.out) return '';
      var one = st.mode === 'one';
      var p = pOf();
      var R = window.REPORT;
      var paid = paywallOn() && bought(p.id);

      /* 2026-12-07 — 타로도 점성술·연금술과 같은 리포트 한 장으로 씁니다.
         ② 결론은 카드의 결(concl)에서, ④ 도식은 실제로 뽑힌 카드 그림과 흐름·눈금입니다. */
      var headTitle, big, subs = [];
      if (one) {
        var c0 = st.picks[0].card, rv0 = !!st.picks[0].rev;
        var cv = rv0 ? (c0.concl_rev || c0.concl) : c0.concl;
        headTitle = c0.ko;
        big = (cv && cv.length) ? cv[0] : conclOf(c0, rv0);
        if (cv && cv[1]) subs.push(cv[1]);
      } else {
        var cm = st.picks[1].card, rvm = !!st.picks[1].rev;
        var cvm = rvm ? (cm.concl_rev || cm.concl) : cm.concl;
        headTitle = '세 장의 길';
        big = (cvm && cvm.length) ? cvm[0] : conclOf(cm, rvm);
        if (cvm && cvm[1]) subs.push(cvm[1]);
      }

      var stamp = topicKo() + ' · ' + (one ? '한 장' : '세 장') +
        (st.question ? ' · ' + st.question : '') + ' · ' + dayKeyStr().replace(/-/g, '.');

      var list = st.picks.map(function (pk, i) {
        return { art: cardArt(pk.card), ko: pk.card.ko, rev: !!pk.rev,
          line: (pk.card.kw || pk.card.line || ''), pos: one ? '지금' : posName(i) };
      });
      var v = R ? R.flowValue(st.picks) : null;
      var figInner = '';
      if (R) {
        figInner = R.tarotCards(list, one) + (one ? '' : R.flow3()) + R.gauge(v) +
          (v != null ? '<p class="rpt-gauge-note">불은 나아가는 쪽, 흙은 붙잡는 쪽으로 셉니다 — 지금은 <b>' + R.flowWord(v) + '</b>.</p>' : '');
      }
      var cap = one
        ? '실제로 뽑힌 카드입니다. 눈금은 카드의 원소로 계산한 지금의 흐름입니다.'
        : '실제로 뽑힌 세 장입니다. 가는 선이 지나온 것에서 지금, 앞으로 이어지는 길이고, 눈금은 카드의 원소로 계산한 지금의 흐름입니다.';

      var sheet = R
        ? '<article class="rpt rpt-tarot">' +
            R.head('타로의 방 · 미라', S.esc(headTitle), stamp) +
            R.verdict(S.esc(big), subs) +
            R.rule() +
            R.fig(one ? '뽑힌 카드' : '놓인 카드', one ? '한 장' : '세 장 · 지나온 것 → 지금 → 앞으로', figInner, cap) +
          '</article>'
        : '<p class="tp-res-k">' + S.esc(topicKo()) + ' · ' + (one ? '한 장' : '세 장') +
            (st.question ? ' · ' + S.esc(st.question) : '') + '</p>' +
          '<p class="tp-res-t">' + S.esc(st.picks[0].card.ko) + ' <em>' + (st.picks[0].rev ? '역방향' : '정방향') + '</em></p>';

      /* 이런 분께 · 이 안에서 보는 것 — 잠금 바로 위에 둡니다. */
      var basic = '';
      if (!isDaily()) {
        basic = planBox({
          checks: TAROT_CHECKS[st.topic] || TAROT_CHECKS.today,
          inside: one ? ['총운', '이 카드가 말하는 것', '지금 내 자리', '조심할 것', '이번 주에 할 한 가지', '이번 달 흐름']
                      : ['지나온 자리', '지금 자리', '앞으로 자리', '세 장 종합', '이번 달 흐름', '개운법']
        });
      }

      function paidBody() {
        if (!R) return catHTML(st.out.items);
        var act = '';
        st.out.items.forEach(function (it) {
          if (!act && it.action && /할 한 가지/.test(it.title)) act = it.action;
        });
        if (!act) {
          var last = st.out.items[st.out.items.length - 1] || {};
          act = last.action || (st.out.items[0] || {}).action || '';
        }
        return '<article class="rpt rpt-paid">' + R.secs(st.out.items, 1) + R.todo(act, '오늘 할 한 가지') + '</article>' +
          deepReadBlock();
      }

      return '<div class="tp-out" data-tp-out>' + sheet + verseHTML() + verse3HTML() +
        (isDaily() ? '<p class="tp-daily-note">오늘의 한 장은 하루 한 번, 자정에 새로 뽑힙니다.</p>' : '') +
        basic +
        (paid ? paidBlock({ html: paidBody() })
          : lockFromItems(p, st.out.items, {
            line: ['여기까지. 아래는 카드가 더 말한다.', '들을 거면 앉아라.'],
            note: '카드별 심화 해설 ' + st.out.items.length + '개 항목과 개운법이 이어집니다.',
            payNote: (isDaily() ? '한 장 타로' : (one ? '한 장 타로' : '세 장 타로')) + ' — 결제하면 바로 열립니다.',
            extraToc: [{ t: '미라의 신탁시 한 편', s: '뽑힌 카드로 새로 지은 네 행', c: '' }]
          })) +
        (window.STARLIT_ORACLE ? window.STARLIT_ORACLE.linkHTML('타로의 방 · 서재의 어른 한 마디') : '') +
        '<div class="op-foot">' + shareBtn({
          type: 'tarot', kind: (one ? '한 장' : '세 장') + ' 타로',
          cards: st.picks.map(function (pk, i) { return { art: pk.card.art, name: pk.card.ko, pos: one ? '오늘' : posName(i) }; }),
          line: one ? conclOf(st.picks[0].card, st.picks[0].rev) : st.picks.map(function (pk, i) { return posName(i) + ' ' + pk.card.ko; }).join(' · '),
          sub: topicKo() + ' · 78장 가운데', art: null
        }) +
        '<button class="op-again" type="button" data-tp-again>다시 뽑기</button></div>' +
        (R ? R.foot() : '') + '</div>';
    }

    function pageBody() {
      return topicRow() + sceneHTML() + (done() && st.out ? resultHTML() : '<div data-tp-out></div>');
    }

    function tap(btn, i) {
      if (done()) return;
      var e = st.table[i];
      if (!e || e.picked) return;
      var card = e.card, rev = e.rev;
      if (isDaily()) {
        var dd = drawFor(dayKeyStr() + '|daily|' + (S.birth() ? (S.birth().y + '-' + S.birth().m + '-' + S.birth().d) : 'guest'));
        if (dd && dd.card) { card = dd.card; rev = !!dd.rev; }
        e.card = card; e.rev = rev;
      }
      e.picked = true;
      st.picks.push({ card: card, rev: rev });
      var face = btn.querySelector('.face');
      if (face) face.innerHTML = faceHTML(e);
      btn.classList.add('flip');
      btn.disabled = true;
      btn.style.zIndex = 90;
      if (st.mode === 'one') {
        [].forEach.call(btn.parentNode.children, function (x) { if (x !== btn) x.classList.add('dim'); });
      }
      var ct = document.querySelector('[data-tp-ct]');
      if (ct) ct.innerHTML = ctHTML();
      if (done()) {
        var mx = document.querySelector('[data-tp-shuffle]');
        if (mx) mx.disabled = true;
        setTimeout(showResult, 560);
      }
    }

    function showResult() {
      var host = document.querySelector('[data-tp-out]');
      if (!host) return;
      buildOut();
      /* 서재 책장에 꽃기 — 이 방에서 방금 본 결과 (2026-12-07) */
      try {
        if (window.STARLIT_SHELF) window.STARLIT_SHELF.pinTarot({
          mode: st.mode, topic: st.topic, topicKo: topicKo(), question: st.question || '',
          rev: st.picks.length === 1 ? !!st.picks[0].rev : undefined,
          cards: st.picks.map(function (p) { return { id: p.card.id, ko: p.card.ko, rev: !!p.rev }; })
        });
      } catch (eS) {}
      host.outerHTML = resultHTML();
      var box = document.querySelector('[data-tp-out]');
      try { attachReview(document.getElementById('main'), 'tarot'); } catch (e5) {}
      var again = document.querySelector('[data-tp-again]');
      if (again) again.addEventListener('click', function () {
        st.picks = []; st.out = null; st.table = null; st.pos = null; st.saved = false;
        pendingSel = null; rebuild();
      });
      var h = document.querySelector('.tp-head h1');
      if (h) h.textContent = '카드가 놓였구나';
      if (box) {
        var y = box.getBoundingClientRect().top + (window.pageYOffset || 0) - 52;
        try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      }
    }

    function wire(host) {
      [].forEach.call(host.querySelectorAll('[data-tp-mode]'), function (b) {
        b.addEventListener('click', function () {
          var m = b.getAttribute('data-tp-mode');
          if (m === st.mode) return;
          st.mode = m; st.picks = []; st.out = null; st.table = null; st.pos = null; st.saved = false;
          pendingSel = null; rebuild();
        });
      });
      [].forEach.call(host.querySelectorAll('[data-tp-topic]'), function (b) {
        b.addEventListener('click', function () {
          var t = b.getAttribute('data-tp-topic');
          if (t === st.topic) return;
          st.topic = t; st.question = null; st.picks = []; st.out = null; st.table = null; st.pos = null; st.saved = false;
          pendingSel = null; rebuild();
        });
      });
      [].forEach.call(host.querySelectorAll('[data-tp-q]'), function (b) {
        b.addEventListener('click', function () {
          var q = b.getAttribute('data-tp-q');
          if (q === st.question) return;
          st.question = q; st.picks = []; st.out = null; st.table = null; st.pos = null; st.saved = false;
          pendingSel = null; rebuild();
        });
      });
      var deck = host.querySelector('[data-tp-deck]');
      try { dealFrom(host); } catch (e6) {}
      if (deck) deck.addEventListener('click', function (e) {
        var b = e.target.closest('[data-tp-i]');
        if (!b || b.disabled) return;
        tap(b, +b.getAttribute('data-tp-i'));
      });
      /* 섞기 — 원할 때만. 이미 집은 카드는 뒤집힌 채로 남고 나머지가 새로 뿌려집니다. */
      var mix = host.querySelector('[data-tp-shuffle]');
      if (mix) mix.addEventListener('click', function () {
        if (done()) return;
        st.out = null;
        dealt();
        if (deck) { deck.innerHTML = pileHTML() + slotsHTML(); dealFrom(host); }
        var ct = host.querySelector('[data-tp-ct]');
        if (ct) ct.innerHTML = ctHTML();
        mix.classList.add('mix-on');
        setTimeout(function () { mix.classList.remove('mix-on'); }, 620);
      });
      var again = host.querySelector('[data-tp-again]');
      if (again) again.addEventListener('click', function () {
        st.picks = []; st.out = null; st.table = null; st.pos = null; st.saved = false; rebuild();
      });
    }

    function getCfg() {
      if (!done() || !st.out) return null;
      var R = window.REPORT;
      var html;
      if (R) {
        var act = '';
        st.out.items.forEach(function (it) {
          if (!act && it.action && /할 한 가지/.test(it.title)) act = it.action;
        });
        if (!act) {
          var last = st.out.items[st.out.items.length - 1] || {};
          act = last.action || (st.out.items[0] || {}).action || '';
        }
        html = '<article class="rpt rpt-paid">' + R.secs(st.out.items, 1) + R.todo(act, '오늘 할 한 가지') + '</article>' +
          deepReadBlock();
      } else {
        html = catHTML(st.out.items) + deepReadBlock();
      }
      return { product: pOf(), html: html };
    }

    return function make() {
      if (!S.birth() || askBirth) return [birthPage('assets/img/poses/mira-cards.jpg', '타로', '카드를 펼치기 전에, 생일 한 번만 넣어 주세요.')];
      if (done() && !st.out) buildOut();
      return [pageStep({ k: '', body: pageBody(), wire: wire, getCfg: getCfg })];
    };
  }

  /* =========================================================
     궁합 — 두 사람 → 점수 → 해설
     ========================================================= */
  function makeLove() {
    return function make() {
      var p = prod('love');
      if (!S.birth() || askBirth) {
        return [pageStep({
          k: '',
          body: heroHTML({ art: 'assets/img/poses/thread.jpg', k: '궁합', t: '두 사람의 별', s: '두 사람의 생년월일을 겹쳐 읽습니다.' }) + partnerForm(p, true),
          wire: function (host) {
            S.wireBirthForm(host, function () { askBirth = false; pendingSel = '[data-op-taste]'; rebuild(); });
          }
        })];
      }
      var partner = S.partner();
      if (!partner) {
        return [pageStep({
          k: '',
          body: heroHTML({ art: 'assets/img/poses/thread.jpg', k: '궁합', t: '상대를 알려 주세요', s: '상대의 생년월일을 넣으면 두 차트를 겹쳐 점수와 해설을 냅니다.' }) + partnerForm(p, false),
          wire: function (host) {
            var mine = S.birth();
            var nm = host.querySelector('[data-pname]');
            S.wireBirthForm(host, function (nb) {
              var you = nb || S.birth();
              if (!you) return;
              you.name = ((nm && nm.value) || '').trim() || '상대';
              S.savePartner(you);
              if (mine) S.saveBirth(mine);
              pendingSel = '[data-op-taste]'; rebuild();
            });
          }
        })];
      }
      var cA = meChart(), cB = S.chartOf(partner);
      var cp = (F && cA && cB) ? F.compat(cA, cB) : null;
      var o = safeContent('love', ctxOf());
      var paid = paywallOn() && bought(p.id);

      var scoreCard = cp ? '<div class="card ov-compat"><div class="oc-top"><b>' + cp.score + '</b><i>점</i>' +
        '<span>' + S.esc(cp.band) + '</span></div>' +
        '<p class="oc-note">' + S.esc(cp.note) + '</p>' +
        '<div class="oc-bar"><span style="width:' + cp.score + '%"></span></div>' +
        '<p class="small" style="margin-top:8px">태양·달의 원소 관계와 금성·화성 각도로 계산했습니다. 점수는 오락용이며 관계를 확정하지 않습니다.</p>' +
        '</div>' : '';
      var lines = [];
      var tmp = document.createElement('div');
      tmp.innerHTML = o.free || '';
      [].forEach.call(tmp.querySelectorAll('.oneline .t, .oneline .s, .card .p'), function (n) {
        if (lines.length < 3) { var t = n.textContent.trim(); if (t && lines.indexOf(t) < 0) lines.push(t); }
      });

      /* 결제한 본문 — 루나가 지은 신탁시 한 편 + 궁합 전문 (2026-12-13) */
      function lovePaid() {
        var you = cB && cB.planets ? cB.planets[0] : null;
        return lunaVerse({
          chart: cA, gate: p.id, title: '두 사람의 신탁시', sub: '겹친 두 별로 지은 네 행',
          art: 'assets/img/poses/thread.jpg', alt: '두 사람의 별을 잇는 그림',
          focus: '이 화면은 궁합이다. 상대의 태양은 보내지 않았으니 내 차트만으로 짓는다. 점수 ' + (cp ? cp.score + '점 ' + cp.band : '계산 전') + '. 두 사람 사이의 거리만 다룬다.',
          note: '내 별자리와 각도만 보냅니다. 생일·출생시간과 상대 정보는 보내지 않습니다.'
        }) + o.full;
      }

      var body = heroHTML({
        art: 'assets/img/poses/thread.jpg', k: '궁합', t: (S.birth().name || '나') + ' · ' + (partner.name || '상대'),
        s: '두 사람의 별을 겹쳐 읽습니다.'
      }) + scoreCard + tasteBox('두 사람의 결', lines, '무료') +
        (paid ? paidBlock({ html: lovePaid() })
          : lockFromItems(p, [
            { title: '각도 전문', paras: [o.blur || '두 사람 사이의 각도를 하나씩 풀어 적었습니다.'] },
            { title: '다섯 자리 조언', paras: ['두 사람 사이 다섯 자리에서 오는 조언을 하나씩 적었습니다.'] },
            { title: '앞으로 12개월', paras: ['앞으로 열두 달의 흐름을 달마다 짚었습니다.'] }
          ], { note: '각도 전문과 다섯 자리 조언, 앞으로 12개월이 이어집니다.', payNote: '궁합 — 한 번 결제로 끝까지 읽습니다.',
            firstToc: [{ t: '루나가 지은 신탁시 한 편', s: '두 사람의 별로 지은 네 행', c: '' }] })) +
        '<div class="op-foot">' + shareBtn(o.share) +
        '<button class="op-again" type="button" data-partner-reset>상대 다시 넣기</button></div>';

      return [pageStep({
        k: '', body: body,
        wire: function (host) {
          var rs = host.querySelector('[data-partner-reset]');
          if (rs) rs.addEventListener('click', function () {
            try { localStorage.removeItem('starlit.partner'); } catch (e) {}
            rebuild();
          });
        },
        getCfg: function () { return { product: p, html: lovePaid() }; }
      })];
    };
  }

  /* =========================================================
     이번 주 하늘 — engine/astro.js 의 실제 계산값
     ========================================================= */
  function makeSky() {
    return function make() {
      var w = null;
      try { w = window.SKY ? window.SKY.week() : null; } catch (e) { w = null; }
      if (!w) {
        return [pageStep({ k: '', body: heroHTML({ art: 'assets/img/poses/skymap.jpg', k: '이번 주 하늘', t: '계산을 불러오지 못했습니다', s: '잠시 뒤 다시 열어 주세요.' }) })];
      }
      var days = '<div class="sky-days">' + w.days.map(function (d) {
        return '<div class="sk-d"><b>' + S.esc(d.md) + '</b><span>' + S.esc(d.dow) + '</span>' +
          '<em>' + S.esc(d.phase) + '</em><u>' + S.esc(d.moonKo) + '</u></div>';
      }).join('') + '</div>';

      var list = w.planets.map(function (p) {
        var read = window.SKY.read ? window.SKY.read(p) : '';
        return '<section class="sky-row">' +
          '<p class="sk-h"><b>' + S.esc(p.ko) + '</b><span>' + S.esc(p.signKo) + ' ' + p.deg + '°</span>' +
          (p.retro ? '<i class="rev">역행</i>' : '<i>순행</i>') + '</p>' +
          (read ? '<p class="sk-p">' + S.esc(read) + '</p>'
                : '<p class="sk-p">' + S.esc(window.SKY.line(p)) + '</p>') +
          '<p class="sk-tag">이번 주의 결 · ' + S.esc(p.adj) + '</p>' +
          (p.event ? '<p class="sk-ev">' + S.esc(p.event) + '</p>' : '') +
          '</section>';
      }).join('');

      var body = heroHTML({
        art: 'assets/img/poses/skymap.jpg', k: '이번 주 하늘', t: w.range,
        s: w.headline + (w.sub ? ' · ' + w.sub : ''), tall: true
      }) + days + '<div class="sky-list">' + list + '</div>' +
        '<button class="st-fullline" type="button" data-axis="chart">' +
        '<span><b>내 차트로 맞춤 심화</b> — 오늘 하늘을 내 출생차트와 겹쳐 읽기</span><em>2,900원 · 열기 ›</em></button>' +
        '<button class="st-fullline" type="button" data-axis="full">' +
        '<span><b>종합 리포트</b> — 오늘 · 별자리 · 차트를 한 권으로</span><em>29,900원 · 보기 ›</em></button>' +
        '<p class="sky-basis">' + S.esc(w.basis) + '</p>' +
        '<p class="sky-note">별자리와 역행, 달의 위상은 실제 천체 계산값입니다. 해설은 그 자리를 읽는 전통적인 방식이며 미래를 확정하지 않습니다.</p>';
      return [pageStep({ k: '', body: body })];
    };
  }

  /* =========================================================
     유명인 차트 — 같은 별자리, 다른 사람들
     ========================================================= */
  function makeCelebs() {
    return function make() {
      var data = window.CELEBS;
      var p = prod('celebs');
      if (!data || !data.people || !data.people.length || !p) {
        return [pageStep({ k: '', body: heroHTML({ art: 'assets/img/poses/two-stars.jpg', k: '유명인 차트', t: '명단을 불러오지 못했습니다', s: '잠시 뒤 다시 열어 주세요.' }) })];
      }
      var locked = paywallOn() && !bought(p.id);
      var groups = {}, order = [];
      data.people.forEach(function (x) {
        if (!groups[x.sun.s]) { groups[x.sun.s] = []; order.push(x.sun.s); }
        groups[x.sun.s].push(x);
      });
      var lockBox = locked ? ('<div class="op-lock cl-lock" data-op-lock>' +
        '<p class="op-lock-k">앞 3명은 무료</p>' +
        '<p class="op-lock-t">나머지 ' + (data.people.length - 3) + '명의 달 자리와 오행은 전체 보기에서 열립니다.</p>' +
        payRow(p, '유명인 차트 — ' + data.people.length + '명 전부 보기') + '</div>') : '';

      var n = 0, rows = '';
      order.forEach(function (sid) {
        var list = groups[sid];
        rows += '<div class="zc-head" style="margin-top:20px"><b>' + S.esc(list[0].sun.ko) + '</b><span>' + list.length + '명</span></div><div class="cgrid">';
        list.forEach(function (x) {
          var isLocked = locked && n >= 3;
          rows += '<div class="ccard' + (isLocked ? ' lk' : '') + '">' +
            '<p class="cm">' + S.esc(x.mask) + '</p>' +
            '<p class="cj">' + S.esc(x.job) + '</p>' +
            '<p class="cs"><b>해 ' + S.esc(x.sun.ko) + '</b> · 달 ' + S.esc(x.moon.ko) + '<br>' + S.esc(x.el.dayEl) + '</p></div>';
          n++;
          if (n === 3 && lockBox) rows += '</div>' + '<div class="cgrid">';
        });
        rows += '</div>';
      });

      var body = heroHTML({
        art: 'assets/img/poses/two-stars.jpg', k: '유명인 차트',
        t: '같은 별자리, ' + data.meta.count + '명',
        s: '생년월일이 공개된 분들만 골라 태양·달·오행을 계산했습니다.'
      }) +
        '<div class="cl-sum"><span>국내 <b>' + data.meta.korean + '</b>명</span><span>해외 <b>' + data.meta.global + '</b>명</span></div>' +
        '<p class="cl-note">출생시간이 공개되지 않아 <b>낮 12시 기준</b>으로 계산했습니다. 달은 하루에 약 13도를 움직여, 실제 태어난 시각에 따라 이웃 별자리일 수 있습니다.</p>' +
        rows +
        '<p class="cl-note">이름은 직업과 이니셜로만 적었습니다. 생년월일은 위키백과 문서와 위키데이터로 확인했습니다.</p>';
      return [pageStep({ k: '', body: body })];
    };
  }

  /* ---------- 내 차트 끝 주제 (보관함에서) ---------- */
  function productOfSub(sub) {
    if (sub === 'love') return prod('love');
    if (sub === 'newyear') return prod('newyear');
    return prod('chart-' + sub);
  }
  function kindOf(p) {
    return { today: 'today', sign: 'sign', chart: 'chart', newyear: 'newyear',
      romance: 'romance', work: 'work', money: 'money', love: 'love' }[p.kind] || p.kind;
  }
  function makeSub(sub) {
    var p = productOfSub(sub);
    return function make() {
      if (!p) return [pageStep({ k: '', body: heroHTML({ art: 'assets/img/poses/lantern.jpg', k: '별빛 서재', t: '이 상품을 찾지 못했습니다' }) })];
      if (!S.birth() || askBirth) return [birthPage(p.art, p.ko, p.sub || '생일 한 번만 넣어 주세요.')];
      if (p.needs === 'love' && !S.partner()) {
        return [pageStep({
          k: '', body: heroHTML({ art: p.art, k: p.ko, t: p.ko, s: p.sub }) + partnerForm(p, false),
          wire: function (host) {
            var mine = S.birth();
            var nm = host.querySelector('[data-pname]');
            S.wireBirthForm(host, function (nb) {
              var you = nb || S.birth();
              if (!you) return;
              you.name = ((nm && nm.value) || '').trim() || '상대';
              S.savePartner(you);
              if (mine) S.saveBirth(mine);
              pendingSel = '[data-op-taste]'; rebuild();
            });
          }
        })];
      }
      var o = safeContent(kindOf(p), ctxOf());
      var lines = previewLines([{ title: '', paras: [] }], 0);
      var tmp = document.createElement('div');
      tmp.innerHTML = o.free || '';
      [].forEach.call(tmp.querySelectorAll('.oneline .t, .p'), function (n) {
        if (lines.length < 3) { var t = n.textContent.trim(); if (t && lines.indexOf(t) < 0) lines.push(t); }
      });
      var paid = paywallOn() && bought(p.id);

      /* 결제한 본문 — 루나가 지은 신탁시 한 편 + 이 주제의 풀이 (2026-12-13) */
      function subPaid() {
        var subChart = ctxOf().chart;
        return lunaVerse({
          chart: subChart, gate: p.id, title: '이 주제의 신탁시', sub: p.ko + '로 지은 네 행',
          art: p.art || 'assets/img/poses/staff.jpg', alt: '수정구에 손을 얹고 앉은 루나',
          focus: '이 화면은 "' + p.ko + '" 결과다. 차트에서 그 주제의 자리만 앞세우고, 다른 주제로 넓히지 않는다.'
        }) + o.full;
      }

      var body = heroHTML({ art: p.art, k: p.ko, t: p.ko, s: p.sub }) +
        tasteBox('먼저 두세 줄', lines, '무료') +
        planBox({ hook: o.hook, checks: o.checks, inside: o.inside }) +
        (paid ? paidBlock({ html: subPaid() })
          : lockFromItems(p, [{ title: '이 주제의 나머지 풀이', paras: [o.blur || '이 주제의 풀이가 이어집니다.'] }],
            { note: '이 주제의 나머지 풀이가 이어집니다.', payNote: p.ko + ' — 한 번 결제로 끝까지 읽습니다.',
              firstToc: [{ t: '이 주제의 신탁시', s: p.ko + '로 지은 네 행', c: '' }] })) +
        '<div class="op-foot">' + shareBtn(o.share) + '</div>';
      return [pageStep({ k: '', body: body, getCfg: function () { return { product: p, html: subPaid() }; } })];
    };
  }

  /* ---------- 보관함 — 섹션별(운세 종류별) 최근 3건 · 더 보기 · 빈 자리 ---------- */
  /* 본 기록 — 운세 종류별로 최근에 본 풀이를 적어 둡니다. 같은 브라우저에만 남기고,
     로그인·서버로 옮길 때 이 두 함수만 바꾸면 보관함이 그대로 따라옵니다. */
  var RECENT_KEY = 'starlit.recent';
  function recentList() {
    try { var v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function pushRecent(kind, ko, line) {
    if (!kind || ['today', 'sign', 'elements', 'chart'].indexOf(kind) < 0) return;
    var d = new Date();
    var bucket = kind;
    var key = S.dateKey(d) + '|' + bucket;   /* 같은 날 같은 갈래는 한 줄만 */
    var list = recentList().filter(function (x) { return x && x.key !== key; });
    list.unshift({ key: key, kind: bucket, ko: ko || '', line: (line || '').slice(0, 50), at: Date.now() });
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 40))); } catch (e) {}
  }
  function recentLine() {
    try {
      var t = document.querySelector('.op-taste ol li, .op-taste .t, .el-oneline .el-h2, .td-read .td-p, .op-read .p');
      if (t) return (t.textContent || '').trim();
    } catch (e) {}
    return '';
  }

  function renderLibrary() {
    flow.axis = 'library'; flow.sub = null; flow.make = null; flow.steps = []; flow.parent = null;
    document.body.classList.remove('onepage');
    document.body.classList.remove('st-room');
    if (window.STARLIT_VILLAGE) window.STARLIT_VILLAGE.unmount();
    history.replaceState(null, '', location.pathname + location.search + '#/library');
    var list = orders().filter(function (o) { return o && o.status === 'paid'; })
      .sort(function (a, b) { return b.at - a.at; });
    var seen = {};
    list = list.filter(function (o) { if (seen[o.product]) return false; seen[o.product] = 1; return true; });
    var recs = readings();
    var recent = recentList().map(function (x) {
      /* 예전에 '연금술' 칸에 함께 담기던 내 차트 기록을 제 칸으로 옮겨 읽습니다 */
      if (x && x.kind === 'elements' && String(x.ko || '').indexOf('차트') >= 0) {
        var c = {}; for (var k in x) c[k] = x[k]; c.kind = 'chart'; return c;
      }
      return x;
    });
    var total = list.length + recs.length + recent.length;

    document.getElementById('top').innerHTML = '<div class="st-top-in">' +
      '<button class="st-back" type="button" data-back aria-label="뒤로">←</button>' +
      '<span class="st-name">보관함</span><span class="st-cnt">' + total + '건</span>' +
      (window.SHELL ? window.SHELL.menuBtn() : '') + '</div>' +
      '<div class="st-prog"><i style="width:100%"></i></div>';

    var body = '<div class="st-scr"><p class="st-kick">보관함</p><h1 class="st-title">읽은 것을 다시 엽니다</h1>' +
      '<p class="st-lead">산 풀이는 표지로 꽂히고, 필요하면 A4 PDF로 내려받습니다. 결제 기록과 지난 타로, 오늘 본 풀이는 이 브라우저에만 남습니다.</p>';

    /* 산 것 — 표지 카드 */
    function paidCards() {
      return list.map(function (o) {
        var p = prod(o.product);
        var d = new Date(o.at);
        var art = (p && p.art) || 'assets/img/poses/two-stars.jpg';
        var title = o.name || (p && p.ko) || '별빛 서재 풀이';
        return '<div class="sh-libcard">' +
          '<span class="cv"><img src="' + S.esc(art) + '" alt="" loading="lazy"></span>' +
          '<div class="tx"><b>' + S.esc(title) + '</b>' +
            '<em>' + won(o.price) + '원 · ' + S.esc(o.methodName || '카드') + '</em>' +
            '<u>' + d.getFullYear() + '. ' + S.pad(d.getMonth() + 1) + '. ' + S.pad(d.getDate()) + '.</u>' +
            '<div class="btns"><button class="go" type="button" data-open-product="' + S.esc(o.product) + '">다시 보기 ›</button>' +
            '<button class="pdf" type="button" data-pdf-order="' + S.esc(o.id) + '">⤓ PDF</button></div>' +
          '</div></div>';
      });
    }
    /* 지난 타로 — 뽑은 카드 표지 */
    function tarotCards() {
      return recs.map(function (r) {
        var d = new Date(r.at);
        var tk = '타로';
        if (P) P.TOPICS.forEach(function (t) { if (t.id === r.topic) tk = t.ko; });
        var first = (r.cards && r.cards[0]) ? cardById(r.cards[0].id) : null;
        return '<div class="sh-libcard">' +
          '<span class="cv"><img src="' + S.esc((first && cardArt(first)) || 'assets/img/tarot-cards/back.jpg') + '" alt="" loading="lazy"></span>' +
          '<div class="tx"><b>' + S.esc(tk + ' · ' + (r.mode === 'three' ? '세 장' : '한 장')) + '</b>' +
            '<em>' + S.esc(r.line || '') + '</em>' +
            '<u>' + d.getFullYear() + '. ' + S.pad(d.getMonth() + 1) + '. ' + S.pad(d.getDate()) + '.</u>' +
            '<div class="btns"><button class="go" type="button" data-open-reading="' + S.esc(r.id) + '">다시 보기 ›</button>' +
            '<button class="pdf" type="button" data-pdf-reading="' + S.esc(r.id) + '">⤓ PDF</button></div>' +
          '</div></div>';
      });
    }
    /* 오늘의 운세 · 별자리 · 연금술 — 이 브라우저에 남은 한 줄 */
    function seenRows(id) {
      return recent.filter(function (x) { return x && x.kind === id; }).map(function (r) {
        var d = new Date(r.at);
        return '<div class="sh-seen-row"><button type="button" data-axis="' + S.esc(r.kind) + '">' +
          '<b>' + S.esc(r.ko || '') + '</b>' +
          (r.line ? '<span>' + S.esc(r.line) + '</span>' : '') + '</button>' +
          '<em>' + (d.getMonth() + 1) + '.' + d.getDate() + '</em></div>';
      });
    }

    /* 운세 종류별 섹션 — 최근 3건을 보이고 나머지는 '더 보기'로 펼칩니다.
       비어 있는 섹션은 '아직 풀이가 없어요' 배너로 그 자리를 대신합니다. */
    var SEC = [
      { id: 'today', ko: '오늘의 운세', btn: '오늘의 운세 열기', axis: 'today' },
      { id: 'tarot', ko: '지난 타로', btn: '타로 열기', axis: 'tarot' },
      { id: 'sign', ko: '별자리', btn: '별자리 열기', axis: 'sign' },
      { id: 'chart', ko: '내 차트', btn: '내 차트 열기', axis: 'chart' },
      { id: 'elements', ko: '연금술', btn: '연금술 열기', axis: 'elements' },
      { id: 'paid', ko: '산 풀이', btn: '종합 리포트 보기', axis: 'full' }
    ];
    SEC.forEach(function (s) {
      var items = s.id === 'tarot' ? tarotCards() : (s.id === 'paid' ? paidCards() : seenRows(s.id));
      body += '<p class="lib-k" style="margin-top:22px">' + s.ko + '</p>';
      if (!items.length) {
        body += '<button class="sh-empty-banner" type="button" data-axis="' + s.axis + '">' +
          '<span><b>아직 풀이가 없어요</b><em>' + s.btn + '</em></span><i>›</i></button>';
        return;
      }
      var cls = (s.id === 'tarot' || s.id === 'paid') ? 'sh-libcard' : 'sh-seen-row';
      var wrapCls = (s.id === 'tarot' || s.id === 'paid') ? 'sh-lib' : 'sh-seen';
      body += '<div class="' + wrapCls + '" data-sec="' + s.id + '">' + items.map(function (h, i) {
        return i < 3 ? h : h.replace('class="' + cls + '"', 'class="' + cls + ' sh-hidden"');
      }).join('') + '</div>';
      if (items.length > 3) {
        body += '<button class="sh-more" type="button" data-more="' + s.id + '">더 보기 (' + (items.length - 3) + ')</button>';
      }
    });

    if (window.SHELL && window.SHELL.shelfHTML) body += window.SHELL.shelfHTML(total);
    body += '<p class="sh-libfoot">PDF는 A4로 인쇄되는 사본입니다. 풀이는 한 벌이고, 보는 방법만 둡니다.</p></div>';

    var main = document.getElementById('main');
    main.__opUnlock = null;
    main.innerHTML = body;
    [].forEach.call(main.querySelectorAll('[data-more]'), function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-more');
        var sec = main.querySelector('[data-sec="' + id + '"]');
        if (!sec) return;
        var open = sec.getAttribute('data-open') === '1';
        sec.setAttribute('data-open', open ? '0' : '1');
        [].forEach.call(sec.children, function (n, i) {
          if (i >= 3) n.classList.toggle('sh-hidden', open);
        });
        b.textContent = open ? ('더 보기 (' + (sec.children.length - 3) + ')') : '접기';
      });
    });
    var bar = document.getElementById('bar');
    bar.hidden = true;
    bar.innerHTML = '';
    window.scrollTo(0, 0);
    if (window.SHELL) window.SHELL.sync();
  }

  /* ---------- 이동 ---------- */
  var flow = { axis: null, sub: null, i: 0, dir: 1, steps: [], make: null, parent: null, title: '' };
  var askBirth = false;
  var pendingSel = null;

  function builderOf(axis, sub) {
    if (axis === 'today') {
      /* 2026-12-05 (윤창 님 지시) — 대표 화면은 수정구, 열두 별자리 운세는 #/today/daily */
      if (!sub || sub === 'me' || sub === 'daily') return makeToday();
      var dsub = (sub && S.SIGNS.indexOf(sub) >= 0) ? sub : null;
      return function () {
        return (window.DAILY ? window.DAILY.make(rebuild, dsub) : makeToday()());
      };
    }
    if (axis === 'tarot') return makeTarot();
    if (axis === 'sign') return sub ? makeSub(sub) : makeSign();
    if (axis === 'chart') return sub ? makeSub(sub) : makeChart();
    if (axis === 'full') return sub ? makeSub(sub) : makeFull();
    if (axis === 'love') return makeLove();
    if (axis === 'sky') return makeSky();
    if (axis === 'celebs') return makeCelebs();
    if (axis === 'elements') return (window.ELEMENTS ? window.ELEMENTS.steps(rebuild) : makeToday());
    if (axis === 'dream') {
      /* 2026-12-07 — 시인의 방. 입구 둘(꿈으로 · 마음으로), 사전은 예전 그대로 따로 엽니다. */
      if (sub === 'dict') return function () { return window.DREAM ? window.DREAM.steps() : makeToday()(); };
      return function () {
        if (window.POET) return window.POET.steps(sub);
        return window.DREAM ? window.DREAM.steps() : makeToday()();
      };
    }
    return makeToday();
  }
  function titleOf(axis, sub) {
    if (axis === 'today') return '루나의 수정구';
    if (axis === 'tarot') return '타로';
    if (axis === 'sign') return sub ? ((prod('newyear') || {}).ko || '신년운세') : '별자리';
    if (axis === 'chart') { if (!sub) return '내 차트'; var p = productOfSub(sub); return p ? p.ko : '내 차트'; }
    if (axis === 'full') { if (!sub) return '종합 리포트'; var q2 = productOfSub(sub); return q2 ? q2.ko : '종합 리포트'; }
    if (axis === 'love') return '궁합';
    if (axis === 'sky') return '이번 주 하늘';
    if (axis === 'celebs') return '유명인 차트';
    if (axis === 'elements') return '연금술의 방';
    if (axis === 'dream') return sub === 'dict' ? '꿈 소재 148가지' : '시인의 방';
    return '별빛 서재';
  }
  function route(axis, sub) {
    var h = '#/' + axis + (sub ? '/' + sub : '');
    try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) {}
  }
  function openAxis(axis, sub, opts) {
    opts = opts || {};
    if (!opts.keepBirth) replayBirth = null;
    if (window.STARLIT_VILLAGE) window.STARLIT_VILLAGE.unmount();
    flow.axis = axis; flow.sub = sub || null; flow.parent = opts.parent || null;
    flow.title = titleOf(axis, sub);
    flow.make = builderOf(axis, sub);
    flow.steps = flow.make();
    flow.i = 0;
    flow.dir = 1;
    route(axis, sub);
    render();
  }
  function rebuild() {
    var id = flow.steps[flow.i] ? flow.steps[flow.i].id : null;
    flow.steps = flow.make();
    var k = id ? idxOf(id) : -1;
    flow.i = k >= 0 ? k : 0;
    render();
  }
  function idxOf(id) {
    for (var i = 0; i < flow.steps.length; i++) if (flow.steps[i].id === id) return i;
    return -1;
  }
  function prev() {
    /* 서재 책장에서 꺼낸 화면이면 뒤로는 서재로 돌아갑니다 (2026-12-07) */
    if (flow.parent === 'shelf' && window.STARLIT_UNIFIED && window.STARLIT_UNIFIED.mount) {
      window.STARLIT_UNIFIED.mount();
      return;
    }
    home();
  }

  /* 결과 화면 아래에 후기 칸을 붙입니다 — render()와 타로 결과(showResult)가 함께 씁니다.
     로그인 전이면 js/reviews.js 가 잠금 안내만 그립니다. */
  function attachReview(host, kind) {
    if (!host || !window.REVIEWS) return;
    if (host.querySelector('[data-rv="' + kind + '"]')) return;
    var target = host.querySelector('.op-page') || host.querySelector('.st-scr') || host;
    var box = document.createElement('div');
    box.innerHTML = window.REVIEWS.blockHTML(kind);
    if (!box.firstChild) return;
    target.appendChild(box.firstChild);
    window.REVIEWS.bind(target, kind, function () { if (window.SHELL) window.SHELL.sync(); });
  }

  function render() {
    var st = flow.steps[flow.i];
    if (!st) { home(); return; }
    document.body.classList.remove('st-room');
    if (window.STARLIT_ENTER) window.STARLIT_ENTER.unmount();
    var n = flow.steps.length;
    var single = n === 1;
    document.body.classList.toggle('onepage', single);
    document.getElementById('top').innerHTML =
      '<div class="st-top-in">' +
        '<button class="st-back" type="button" data-back aria-label="뒤로">←</button>' +
        '<span class="st-name">' + S.esc(flow.title) + '</span>' +
        '<span class="st-cnt">' + (single ? '' : (flow.i + 1) + ' / ' + n) + '</span>' +
        (window.SHELL ? window.SHELL.menuBtn() : '') +
      '</div>' +
      (single ? '' : '<div class="st-prog"><i style="width:' + Math.round(((flow.i + 1) / n) * 100) + '%"></i></div>');
    var main = document.getElementById('main');
    main.__opUnlock = null;
    main.innerHTML = '<div class="st-scr">' +
      (st.k ? '<p class="st-kick">' + S.esc(st.k) + '</p>' : '') +
      (st.t ? '<h1 class="st-title">' + S.esc(st.t) + '</h1>' : '') +
      st.html + '</div>';
    var bar = document.getElementById('bar');
    bar.hidden = true;
    bar.innerHTML = '';
    try { if (st.wire) st.wire(main); } catch (e) { if (window.console) console.warn('[wire]', e); }
    /* 서재 책장 — 결과 화면이 그려지면 그 자리에서 꽂습니다 (2026-12-07) */
    try { if (window.STARLIT_SHELF) window.STARLIT_SHELF.onAxis(flow.axis, main); } catch (eShelf) {}
    /* 후기 칸 · 본 기록 — 풀이 결과 화면에만 붙입니다(폼·목록 화면은 뺍니다).
       로그인 전에는 잠금 안내만 보이고, 지어낸 후기·수치는 쓰지 않습니다(js/reviews.js). */
    try {
      var rvAxis = flow.axis;
      var rvAxes = ['tarot', 'today', 'sign', 'love', 'chart', 'elements', 'full'];
      var rvOk = rvAxes.indexOf(rvAxis) >= 0 && /op-taste|tp-res|el-oneline|td-read/.test(st.html || '');
      if (rvOk) {
        try { pushRecent(rvAxis, flow.title, recentLine()); } catch (e3) {}
        attachReview(main, rvAxis);
      }
    } catch (e2) { if (window.console) console.warn('[reviews]', e2); }
    window.scrollTo(0, 0);
    if (window.SHELL) window.SHELL.sync();
    if (pendingSel) {
      var sel = pendingSel;
      pendingSel = null;
      setTimeout(function () {
        var el = document.querySelector(sel);
        if (!el) return;
        var y = el.getBoundingClientRect().top + (window.pageYOffset || 0) - 52;
        try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      }, 60);
    }
  }

  /* ---------- 결제 ---------- */
  function openBuy(id) {
    if (!paywallOn()) {
      var host = document.getElementById('main');
      if (host && host.__opUnlock) host.__opUnlock();
      return;
    }
    if (!window.PAYWALL) return;
    if (window.PAYWALL.has(id)) {
      var main = document.getElementById('main');
      if (main && main.__opUnlock) main.__opUnlock();
      return;
    }
    window.PAYWALL.open(id);
  }
  document.addEventListener('starlit:unlock', function () {
    if (!flow.axis || flow.axis === 'library') return;
    var main = document.getElementById('main');
    if (main && typeof main.__opUnlock === 'function') { main.__opUnlock(); return; }
    rebuild();
  });

  /* ---------- 심화 상품 잠금 (2026-12-13) ----------
     내 차트 끝의 '타고난 성향 심화'처럼 본편과 다른 상품이 붙은 잠금은
     제 상품(data-deep-lock)으로 열어야 제 본문이 나옵니다. */
  var DEEP = {};
  document.addEventListener('starlit:unlock', function (e) {
    var id = e && e.detail && e.detail.product;
    if (!id || !DEEP[id]) return;
    var lock = document.querySelector('[data-deep-lock="' + id + '"]');
    if (!lock || !lock.isConnected) return;
    var d = document.createElement('div');
    d.innerHTML = DEEP[id]();
    var node = d.firstElementChild;
    if (!node) return;
    lock.parentNode.replaceChild(node, lock);
    try {
      var y = node.getBoundingClientRect().top + (window.pageYOffset || 0) - 54;
      window.scrollTo({ top: y, behavior: 'smooth' });
    } catch (err) {}
  });

  /* ---------- 손잡이 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-back]')) { prev(); return; }
    if (t.closest('[data-prev]')) { prev(); return; }
    var ax = t.closest('[data-axis]');
    if (ax) { openAxis(ax.getAttribute('data-axis'), ax.getAttribute('data-sub') || null); return; }
    var cn = t.closest('[data-cnav]');
    if (cn) {
      var target = document.querySelector('[data-op-taste]') || document.querySelector('[data-op-lock]');
      if (target) {
        var y = target.getBoundingClientRect().top + (window.pageYOffset || 0) - 52;
        try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (err) { window.scrollTo(0, y); }
      }
      return;
    }
    var tp = t.closest('[data-topic]');
    if (tp) { pendingTopic = tp.getAttribute('data-topic'); openAxis('tarot'); return; }
    if (t.closest('[data-lib]')) { renderLibrary(); return; }
    if (t.closest('[data-home]')) { home(); return; }
    var eb = t.closest('[data-act="birth"]');
    if (eb) { askBirth = true; if (flow.axis) openAxis(flow.axis, flow.sub); return; }
    var buy = t.closest('[data-buy]');
    if (buy) { openBuy(buy.getAttribute('data-buy')); return; }
    var sh = t.closest('[data-share]');
    if (sh && window.SHARE) {
      var d = SHARE_DATA[sh.getAttribute('data-share')];
      if (d) { window.SHARE.open(d); return; }
    }
    var pm = t.closest('[data-promo]');
    if (pm && window.PROMO) {
      var pd = PROMO_DATA[pm.getAttribute('data-promo')];
      if (pd) { window.PROMO.open(pd); return; }
    }
    var pr = t.closest('[data-print]');
    if (pr) { try { window.print(); } catch (err) {} return; }
    if (t.closest('[data-report-print]')) {
      if (window.REPORT_PRINT && window.__SL_REPORT) window.REPORT_PRINT.open(window.__SL_REPORT);
      else { try { window.print(); } catch (err) {} }
      return;
    }
    var op = t.closest('[data-open-product]');
    if (op) {
      var id = op.getAttribute('data-open-product');
      var axis = { today: 'today', 'tarot-one': 'tarot', 'tarot-three': 'tarot', sign: 'sign',
        chart: 'chart', full: 'full', newyear: 'full', 'chart-romance': 'full', 'chart-work': 'full',
        'chart-money': 'full', love: 'full' }[id] || 'today';
      var sub = { newyear: 'newyear', 'chart-romance': 'romance', 'chart-work': 'work',
        'chart-money': 'money', love: 'love' }[id] || null;
      openAxis(axis, sub);
      return;
    }
    var rd = t.closest('[data-open-reading]');
    if (rd) {
      var rec = readings().filter(function (x) { return x.id === rd.getAttribute('data-open-reading'); })[0];
      if (rec) { restoreTarot = rec; openAxis('tarot'); }
      return;
    }
  });

  function fromHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    if (!h) return false;
    var parts = h.split('/');
    if (parts[0] === 'map') { home(); return true; }
    if (parts[0] === 'library') { renderLibrary(); return true; }
    if (parts[0] === 'room') {
      if (window.STARLIT_ENTER) window.STARLIT_ENTER.mount(parts[1]);
      return true;
    }
    if (parts[0] === 'oracle') {
      if (window.STARLIT_ORACLE) window.STARLIT_ORACLE.mount();
      return true;
    }
    if (parts[0] === 'village') {
      if (window.STARLIT_VILLAGE) window.STARLIT_VILLAGE.mount();
      return true;
    }
    if (parts[0] === 'unified') {
      if (window.STARLIT_UNIFIED) window.STARLIT_UNIFIED.mount();
      return true;
    }
    /* #/oracle3?one=12 · #/oracle3?three=12,23,25 — 물음표 뒤는 화면이 직접 읽습니다 */
    if (parts[0] === 'oracle3' || parts[0].indexOf('oracle3?') === 0) {
      if (window.STARLIT_ORACLE3) window.STARLIT_ORACLE3.mount();
      return true;
    }
    /* #/verse?card=major_XVI — 물음표 뒤는 화면이 직접 읽습니다 */
    if (parts[0] === 'verse' || parts[0].indexOf('verse?') === 0) {
      if (window.STARLIT_VERSE) window.STARLIT_VERSE.mount();
      return true;
    }
    if (['today', 'tarot', 'sign', 'chart', 'full', 'love', 'sky', 'celebs', 'elements', 'dream'].indexOf(parts[0]) < 0) return false;
    openAxis(parts[0], parts[1] || null);
    return true;
  }
  window.addEventListener('hashchange', function () {
    var h = (location.hash || '').replace(/^#\/?/, '');
    if (!h) { if (flow.axis !== null) home(); return; }
    fromHash();
  });

  if (!fromHash()) home();

  /* 화면 껍데기(탭·드로어)가 부르는 손잡이 — 한 곳에만 둡니다 */
  window.STARLIT_FLOW = {
    home: home, openAxis: openAxis, library: renderLibrary, rebuild: rebuild,
    openBirth: function () { askBirth = true; openAxis('chart'); },
    /* 서재 책장에서 꺼낸 결과를 그때 화면으로 다시 엽니다 (2026-12-07) */
    openSaved: function (e) {
      if (!e) return;
      var k = e.kind || e.room;
      var inp = e.input || {};
      if (k === 'tarot') {
        restoreTarot = { id: e.id || '', at: e.at || Date.now(), mode: inp.mode || 'one',
          topic: inp.topic || 'love', cards: inp.cards || [], line: '', question: inp.question || '' };
        openAxis('tarot', null, { parent: 'shelf' });
        return;
      }
      if (k === 'dream') {
        if (window.DREAM) window.DREAM.pending = inp.text || '';
        /* 2026-12-07 부터 #/dream 은 시인의 방입니다 — 꿈 사전은 #/dream/dict */
        openAxis('dream', 'dict', { parent: 'shelf' });
        return;
      }
      if (k === 'poem') {
        var P = window.POET;
        var pm = inp.mode || 'heart';
        if (P && P.state && P.generate) {
          try {
            P.state.mode = pm;
            P.state.input = inp.poem || {};
            var pr = P.generate(pm, P.state.input);
            P.state.result = (pr && pr.ok !== false) ? pr : null;
          } catch (eP) {}
        }
        openAxis('dream', pm, { parent: 'shelf' });
        return;
      }
      if (k === 'elements') {
        openAxis('elements', null, { parent: 'shelf' });
        return;
      }
      replayBirth = inp.birth || null;
      openAxis('chart', null, { parent: 'shelf', keepBirth: true });
    },
    /* 입장 화면·오라클·통합 뽑기처럼 축 밖의 화면으로 갈 때 — 이전 축의 잠금 연결을 끊습니다 */
    reset: function () {
      flow.axis = null; flow.sub = null; flow.parent = null; flow.steps = []; flow.make = null; flow.title = '';
      document.body.classList.remove('onepage');
      if (window.STARLIT_VILLAGE) window.STARLIT_VILLAGE.unmount();
      var m = document.getElementById('main');
      if (m) m.__opUnlock = null;
    },
    /* 방 입장 화면(js/enter.js)이 질문을 들고 타로로 들어갈 때 */
    openTarot: function (opts) {
      opts = opts || {};
      pendingQuestion = opts.question || null;
      if (opts.topic) pendingTopic = opts.topic;
      openAxis('tarot');
    }
  };

  /* 무료 경계 한 벌 — 시인의 방·연금술도 같은 칸을 씁니다(js/poet.js · js/elements.js).
     화면 조각만 넘기고, 유료 본문은 넘기지 않습니다. */
  window.STARLIT_CUT = {
    html: cutHTML,
    vol: function (items) { return volText(items || []); },
    chars: function (texts) {
      var n = 0;
      (texts || []).forEach(function (t) { n += String(t || '').length; });
      return n;
    },
    won: won
  };

  if (q.get('debug') === '1') window.__ST = { S: S, C: C, P: P, F: F };
}());
