/* 별빛서재 · 한 화면 넘김 (2026-12-03)
   대문에서 네 축 가운데 하나를 고르면, 그 축의 단계가 한 화면씩 넘어갑니다.
   - 화면에는 그 단계 하나만 남습니다. 앞 단계의 글은 지웁니다.
   - 유료는 '여기까지 무료 · 아래부터 유료 + 값' 화면을 한 장 넘겨서 시작합니다.
   - 원고·계산은 이미 있는 js/content*.js · engine/*.js 를 그대로 씁니다. */
(function () {
  'use strict';
  var S = window.SL, C = window.CONTENT;
  if (!S || !C) return;

  var q = new URLSearchParams(location.search);
  var TEST = q.get('unlock') === '1';          /* ?unlock=1 — 잠금 없이 보는 시험 모드 */

  /* ---------- 기본 도구 ---------- */
  function prod(id) {
    var list = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function gateOf(p) { return (p && p.gate) ? (prod(p.gate) || p) : p; }
  function isOpen(p) { return bought(gateOf(p).id); }

  function orders() {
    try { var v = JSON.parse(localStorage.getItem('starlit.orders') || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function bought(id) {
    if (TEST) return true;
    return orders().some(function (o) { return o && o.product === id && o.status === 'paid'; });
  }
  function won(n) { return S.won(n); }

  var chartCache = null, chartKey = '';
  function meChart() {
    var b = S.birth();
    if (!b) return null;
    var k = [b.y, b.m, b.d, b.h, b.mi, b.cityKey, b.unknown].join('|');
    if (k !== chartKey) { chartKey = k; try { chartCache = S.chartOf(b); } catch (e) { chartCache = null; } }
    return chartCache;
  }
  function ctxOf() {
    var b = S.birth();
    return { birth: b, chart: b ? meChart() : null };
  }
  function safeContent(kind, ctx, pick) {
    try {
      var f = C[kind];
      if (f) return f(ctx, pick) || { free: '', full: '' };
    } catch (e) { if (window.console) console.warn('[flow]' + kind, e); }
    return { free: '<div class="card"><p class="p">이 화면의 글을 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.</p></div>', full: '' };
  }

  /* ---------- 긴 글을 한 장씩 자르기 ----------
     <section> 하나가 한 장. section 이 없으면 카드 하나가 한 장. */
  function paginate(html) {
    var w = document.createElement('div');
    w.innerHTML = html || '';
    var groups = [], cur = null;
    [].slice.call(w.childNodes).forEach(function (n) {
      var isEl = n.nodeType === 1;
      var isSec = isEl && n.tagName === 'SECTION';
      if (!isEl && !(n.nodeType === 3 && n.textContent.trim())) return;
      if (isSec || !cur) { cur = { nodes: [] }; groups.push(cur); }
      cur.nodes.push(n);
    });
    if (groups.length === 1) {
      var kids = groups[0].nodes.filter(function (n) { return n.nodeType === 1; });
      if (kids.length > 1) groups = kids.map(function (n) { return { nodes: [n] }; });
    }
    return groups.map(function (g) {
      var d = document.createElement('div');
      g.nodes.forEach(function (n) { d.appendChild(n.cloneNode(true)); });
      var h = d.querySelector('h2, h3, .k, .st-gate-k, .sajuhead .small, .oneline .k, .card > p.small:first-child');
      var t = h ? h.textContent.replace(/^[\s①-⑳ⓐ-ⓩ0-9.·\-]+/, '').trim() : '';
      return { html: d.innerHTML, title: t };
    });
  }

  /* 무료 장은 너무 짧은 장을 다음 장에 붙여 화면이 비지 않게 합니다. */
  function textLen(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return (d.textContent || '').replace(/\s+/g, '').length;
  }
  function paginateFree(html, skipFn) {
    var pages = paginate(html);
    if (skipFn) pages = pages.filter(function (pg) { return !skipFn(pg); });
    var hs = pages.map(function (pg) { return measureHTML(pg.html); });
    var limit = Math.max(380, Math.min(560, (window.innerHeight || 800) - 330));
    var out = [], acc = null, accH = 0;
    pages.forEach(function (pg, i) {
      if (!acc) { acc = { html: pg.html, title: pg.title }; accH = hs[i]; return; }
      if (accH + hs[i] <= limit) {
        acc.html += pg.html; accH += hs[i];
        if (!acc.title && pg.title) acc.title = pg.title;
      } else {
        out.push(acc);
        acc = { html: pg.html, title: pg.title }; accH = hs[i];
      }
    });
    if (acc) out.push(acc);
    return out.map(function (m) { return { html: m.html, title: m.title }; });
  }

  /* 화면에 넣기 전에 높이를 재서 한 장에 들어가는 만큼만 묶습니다 */
  var measurer = null;
  function measureHTML(html) {
    if (!measurer) {
      measurer = document.createElement('div');
      measurer.className = 'st-main';
      measurer.setAttribute('aria-hidden', 'true');
      measurer.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;pointer-events:none;';
      document.body.appendChild(measurer);
    }
    measurer.innerHTML = '<div class="st-body">' + html + '</div>';
    return measurer.firstChild ? measurer.firstChild.scrollHeight : 0;
  }

  /* ---------- 단계 ---------- */
  function freeSteps(pages, product, shareOut, kicker, titles) {
    return pages.map(function (pg, i) {
      var st = {
        id: 'free' + i, k: kicker || '무료', t: pg.title || (titles && titles[i]) || (product ? product.ko : ''),
        html: '<div class="st-body">' + pg.html + '</div>',
        next: { label: '다음' }
      };
      if (i === 0 && shareOut && window.SHARE) {
        var key = 's' + (shareSeq++);
        SHARE_DATA[key] = shareOut;
        st.html += '<button class="btn ghost share" type="button" data-share="' + key + '">이미지로 저장 · 공유</button>';
      }
      return st;
    });
  }
  var SHARE_DATA = {}, shareSeq = 0;

  /* 무료로 보여 주는 장수는 2~3장까지. 그 뒤는 잠금 화면으로 넘깁니다. */
  function capPages(pages, n) {
    n = n || 3;
    return pages.slice(0, n);
  }

  function gateStep(p, fullHTML, blurText, opts) {
    opts = opts || {};
    var pages = paginate(fullHTML);
    var tocHTML;
    if (opts.toc && opts.toc.length) {
      tocHTML = opts.toc.map(function (t, i) {
        return '<li><i>' + (i + 1) + '</i><span>' + S.esc(t.ko) + (t.sub ? ' — ' + S.esc(t.sub) : '') + '</span></li>';
      }).join('');
    } else if (pages.length) {
      tocHTML = pages.map(function (pg, i) {
        return '<li><i>' + (i + 1) + '</i><span>' + S.esc(pg.title || '이어서') + '</span></li>';
      }).join('');
    } else {
      tocHTML = '<li><i>·</i><span>이 상품의 본문은 아직 준비 중입니다</span></li>';
    }
    var both = '';
    if (p.id === 'tarot-one' || p.id === 'tarot-three') {
      var p1 = prod('tarot-one'), p3 = prod('tarot-three');
      if (p1 && p3) {
        both = '<p class="st-gate-two-line">한 장 ' + won(p1.price) + '원 · 세 장 ' + won(p3.price) + '원' +
          '<em>지금은 ' + (p.id === 'tarot-three' ? '세 장' : '한 장') + '</em></p>';
      }
    }
    var here = '';
    if (opts.topic) {
      here = '<p class="st-gate-here">지금 보시던 <b>' + S.esc(opts.topic.ko) + '</b>도 이 안에 들어 있습니다.</p>';
    }
    var teaser = blurText
      ? '<p class="st-blur" aria-hidden="true">' + S.esc(String(blurText).slice(0, 160)) + '</p>' + '<div class="st-blurline"></div>'
      : '';
    return {
      id: 'gate', k: opts.topic ? '잠금 · 종합 리포트' : '잠금 · 유료', t: p.ko,
      html: '<div class="st-body"><div class="st-gate">' +
        '<p class="st-gate-k">여기까지 무료 · 아래부터 유료</p>' +
        '<p class="st-gate-t">' + S.esc(p.sub || p.ko) + '</p>' +
        '<p class="st-gate-p"><b>' + won(p.price) + '</b>원 <span>한 번 결제 · 보관함에서 다시 열기</span></p>' +
        both + here + (opts.card || '') + teaser +
        '<p class="st-gate-h">이 화면부터 이어집니다</p>' +
        '<ol class="st-toc">' + tocHTML + '</ol>' +
        '<button class="st-gate-buy" type="button" data-buy="' + p.id + '"><b>' + won(p.price) + '원</b>으로 열기</button>' +
        '<p class="st-gate-fine">카드를 넘겨 이어서 읽습니다 · 결제 기록은 이 브라우저에만 저장됩니다</p>' +
        '</div></div>',
      next: { label: won(p.price) + '원으로 열기', act: function () { openBuy(p.id); return 'stay'; } }
    };
  }

  function paidSteps(p, fullHTML) {
    var pages = paginate(fullHTML).map(function (pg) {
      var d = document.createElement('div');
      d.innerHTML = pg.html;
      var first = d.firstElementChild, head = '', cand = null;
      if (first) {
        if (first.tagName === 'H2' || first.tagName === 'H3') cand = first;
        else if (first.tagName === 'SECTION') {
          var inner = first.firstElementChild;
          if (inner && (inner.tagName === 'H2' || inner.tagName === 'H3')) cand = inner;
        }
      }
      if (cand) {
        head = (cand.textContent || '').replace(/\s+/g, ' ').replace(/^[ⓐ-ⓩ①-⑳\s·\-]+/, '').trim();
        cand.parentNode.removeChild(cand);
      }
      return { html: d.innerHTML, title: head || pg.title };
    });
    return pages.map(function (pg, i) {
      return {
        id: 'paid' + i, k: p.ko + ' · ' + (i + 1) + ' / ' + pages.length, t: pg.title || p.ko,
        html: '<div class="st-body">' + pg.html + '</div>'
      };
    });
  }

  function endStep(o) {
    o = o || {};
    var links = '';
    if (o.again) links += '<button class="st-mini solid" type="button" data-again="' + o.again + '">' + o.again + '</button>';
    if (o.more) links += '<button class="st-mini" type="button" data-more="' + o.more.id + '">' + o.more.label + '</button>';
    if (o.extra) links += o.extra;
    links += '<button class="st-mini" type="button" data-lib>보관함</button>';
    links += '<button class="st-mini" type="button" data-home>처음으로</button>';
    return {
      id: 'end', k: '마침', t: o.title || '여기까지 읽으셨어요',
      html: '<div class="st-body"><div class="st-end">' +
        '<p class="moon">☾</p>' +
        '<p class="p">' + S.esc(o.line || '오늘 읽은 것은 참고로만 남겨 두세요. 별과 카드는 미래를 정하지 않습니다.') + '</p>' +
        '<div class="st-end-links">' + links + '</div>' +
        '<div class="st-notice"><span>오락과 자기 이해를 위한 참고이며, 의학적·법적·재무적 조언이 아닙니다.</span>' +
        '<span>별자리와 카드는 미래를 확정하지 않습니다. 결정은 당신의 몫입니다.</span>' +
        '<span>생년월일은 이 브라우저에만 저장되며 서버로 전송되지 않습니다.</span></div></div></div>',
      next: { label: '처음으로', act: function () { home(); return 'stay'; } }
    };
  }

  /* 축에 들어서면 먼저 그 축의 그림 한 장 — 글보다 그림이 먼저 */
  function birthLine() {
    var b = S.birth();
    if (!b) return '';
    var t = (b.unknown || b.h === null || b.h === undefined || b.h === '') ? '시간 모름' : S.pad(b.h) + ':' + S.pad(b.mi || 0);
    return '<div class="st-birthline"><span>' + b.y + '-' + S.pad(b.m) + '-' + S.pad(b.d) + ' ' + t +
      ' · ' + S.esc(b.city || '서울') + '</span>' +
      '<button type="button" data-act="birth">바꾸기</button></div>';
  }

  function openStep(axis) {
    var O = {
      today: { ko: '오늘의 운세', art: 'assets/img/poses/lantern.jpg',
        line: '오늘 하루의 온도와 한 줄, 그리고 오늘의 카드까지.' },
      tarot: { ko: '타로', art: 'assets/img/poses/card-fan.jpg',
        line: '78장에서 세 장을 뽑아 지나온 것 · 지금 · 앞으로를 읽습니다.' },
      sign: { ko: '별자리', art: 'assets/img/poses/skymap.jpg',
        line: '내 별의 자리에서 성격과 관계, 일과 돈을 봅니다.' },
      chart: { ko: '내 차트', art: 'assets/img/poses/staff.jpg',
        line: '태어난 날의 사주 네 기둥과 출생차트를 그립니다. 생일이 있어야 계산됩니다.' },
      full: { ko: '종합 리포트', art: 'assets/img/poses/two-stars.jpg',
        line: '오늘의 결, 별자리, 내 차트를 겹쳐 읽고 PDF로 남깁니다.' }
    }[axis] || { ko: '', art: 'assets/img/poses/lantern.jpg', line: '' };
    var art = O.art;
    if (axis === 'sign') {
      var ch = S.birth() ? meChart() : null;
      var idx = ch && ch.planets && ch.planets[0] ? S.SIGNS.indexOf(ch.planets[0].sign) + 1 : 0;
      if (idx > 0) art = 'assets/img/zodiac_' + (idx < 10 ? '0' + idx : idx) + '_' + S.SIGNS[idx - 1] + '.jpg';
    }
    return {
      id: 'open', k: O.ko, t: O.ko,
      html: '<div class="st-body">' + birthLine() + '<div class="st-open">' +
        '<div class="st-open-art"><img src="' + art + '" alt="' + S.esc(O.ko) + '"></div>' +
        '<p class="st-open-line">' + S.esc(O.line) + '</p></div></div>',
      next: { label: '다음' }
    };
  }

  function birthStep() {
    return {
      id: 'birth', k: '출생 정보', t: '생년월일을 한 번만 넣을게요',
      html: '<p class="st-lead">생일만 넣으면 됩니다. 시간과 도시는 모르면 그대로 두세요 — 그때는 낮 12시·서울로 계산합니다.</p>' +
        '<p class="st-hint" style="text-align:left;margin-top:4px">한 번 넣으면 이 브라우저에만 저장되고, 다음부터는 바로 열립니다.</p>' +
        '<div class="st-body"><div class="card">' + S.birthFormHTML({ value: S.birth() || {}, submit: '저장하고 계속' }) + '</div></div>',
      hideNext: true,
      wire: function (host) {
        S.wireBirthForm(host, function () {
          askBirth = false;
          rebuild();
          flow.i = 0; flow.dir = 1; render();
        });
      }
    };
  }

  function partnerStep() {
    return {
      id: 'partner', k: '궁합', t: '상대의 생년월일을 넣어 주세요',
      html: '<p class="st-lead">두 사람의 차트를 겹쳐 읽습니다. 상대 정보도 이 브라우저에만 저장됩니다.</p>' +
        '<div class="st-body"><div class="card">' +
        '<span class="lbl" style="font-size:11px;color:var(--gold-d);font-weight:800">상대를 부르는 이름</span>' +
        '<input type="text" data-pname placeholder="예: 미선" style="width:100%;margin-top:6px;padding:10px 12px;' +
        'border:1px solid var(--gold);border-radius:11px;background:#FFFDF8">' +
        '<div style="margin-top:12px"></div>' +
        S.birthFormHTML({ submit: '상대 저장하고 보기' }) + '</div></div>',
      hideNext: true,
      wire: function (host) {
        var mine = S.birth();                       /* 내 생일을 덮어쓰지 않도록 먼저 챙겨 둡니다 */
        var nm = host.querySelector('[data-pname]');
        S.wireBirthForm(host, function (nb) {
          var you = nb || S.birth();
          if (!you) return;
          you.name = ((nm && nm.value) || '').trim() || '상대';
          S.savePartner(you);
          if (mine) S.saveBirth(mine);
          rebuild();
        });
      }
    };
  }

  /* ---------- 대문 ---------- */
  var AXES = [
    { id: 'tarot', ko: '타로', sub: '78장에서 뽑아 읽는 오늘', badge: '한 장 2,900원 · 세 장 4,900원', art: 'assets/img/poses/card-fan.jpg', lead: true },
    { id: 'today', ko: '오늘의 운세', sub: '오늘 온도와 한 줄', badge: '한 줄 무료 · 상세 2,900원', art: 'assets/img/poses/lantern.jpg' },
    { id: 'sign', ko: '별자리', sub: '내 별자리의 성격·관계·일·돈', badge: '한 줄 무료 · 해설 2,900원', art: 'assets/img/poses/skymap.jpg' },
    { id: 'chart', ko: '내 차트', sub: '사주 네 기둥과 출생차트', badge: '원판 무료 · 정밀 2,900원', art: 'assets/img/poses/staff.jpg' }
  ];

  function home() {
    flow.axis = null; flow.sub = null; flow.parent = null; flow.steps = []; flow.make = null;
    history.replaceState(null, '', location.pathname + location.search);
    var top = document.getElementById('top');
    top.innerHTML = '<div class="st-top-in" style="grid-template-columns:1fr">' +
      '<span class="st-name" style="text-align:left;padding-left:8px">별빛서재 · STARLIT ROOM</span></div>';
    var main = document.getElementById('main');
    main.innerHTML = '<div class="st-scr"><div class="st-home">' +
      '<h1 class="st-title">오늘은 <em>어디를</em> 볼까요</h1>' +
      '<p class="st-lead">카드를 고르면 그 축의 화면이 한 장씩 넘어갑니다. 생년월일은 이 브라우저 안에서만 계산합니다.</p>' +
      '<div class="fhome">' + AXES.map(function (a) {
        return '<button class="fcard' + (a.lead ? ' lead' : '') + '" type="button" data-axis="' + a.id + '">' +
          '<span class="fc-art"><img src="' + a.art + '" alt=""' + (a.lead ? '' : ' loading="lazy" decoding="async"') + '></span>' +
          '<span class="fc-body"><b>' + a.ko + '</b><span class="fc-sub">' + a.sub + '</span>' +
          '<span class="fc-foot"><span class="fc-badge">' + a.badge + '</span></span></span></button>';
      }).join('') + '</div>' +
      '<button class="st-fullline" type="button" data-axis="full">' +
      '<span><b>종합 리포트</b> — 오늘 · 별자리 · 차트를 한 권으로</span><em>19,900원</em></button>' +
      '<div class="st-homelinks"><button type="button" data-lib>보관함</button><a href="terms.html">이용 규칙</a></div>' +
      '<p class="st-note">가격은 시험판 임시값입니다. 결제는 이 브라우저 안에서만 기록되고 실제 돈은 나가지 않습니다.</p>' +
      '<div class="st-notice"><span>이 서비스는 오락과 자기 이해를 위한 것이며, 의학적·법적·재무적 조언이 아닙니다.</span>' +
      '<span>별자리와 카드는 미래를 확정하지 않습니다. 결정은 당신의 몫입니다.</span>' +
      '<span>생년월일·출생시간은 이 브라우저에만 저장되며 서버로 전송되지 않습니다.</span></div>' +
      '</div></div>';
    document.getElementById('bar').innerHTML = '';
    document.getElementById('bar').hidden = true;
    window.scrollTo(0, 0);
  }

  /* ---------- 오늘의 운세 ---------- */
  function tarotDeck() { return window.TAROT78 || []; }
  function cardArt(c) { return (c && c.art) || 'assets/img/tarot-cards/back.jpg'; }
  /* 카드에 적히는 글자 — 번호·이름·영문명·키워드·아르카나/수트 */
  var SUIT_KO = { wands: '완드', cups: '컵', swords: '소드', pentacles: '펜타클' };
  function cardNum(c) {
    if (!c) return '';
    if (c.arcana === 'major') return String(c.num);
    var r = String(c.rank || '');
    if (r === 'a') return 'A';
    if (r === 'p') return 'P';
    if (r === 'n') return 'N';
    if (r === 'q') return 'Q';
    if (r === 'k') return 'K';
    return r;
  }
  function cardSuitKo(c) {
    if (!c) return '';
    if (c.arcana === 'major') return '메이저 아르카나';
    return '마이너 아르카나 · ' + (SUIT_KO[c.suit] || '');
  }
  /* 이름 뒤에 '으로/로'를 받침에 맞춰 붙입니다 */
  function josaRo(word) {
    var s = String(word || ''), ch = s.charAt(s.length - 1), jong = false;
    if (ch >= '0' && ch <= '9') jong = '013678'.indexOf(ch) >= 0;
    else { var cc = ch.charCodeAt(0); jong = (cc >= 0xAC00 && cc <= 0xD7A3) && (cc - 0xAC00) % 28 !== 0; }
    return word + (jong ? '으로' : '로');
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
      '<span class="tc-suit">' + S.esc(cardSuitKo(c)) + '</span>' +
      '</figure>';
  }
  function conclOf(c, rev) {
    var t = rev ? (c.concl_rev || c.concl) : c.concl;
    if (Array.isArray(t)) return t.join(' ');
    if (t) return t;
    return (c.kw ? c.kw + '. ' : '') + (c.line || '');
  }
  function dayKey() { return S.dateKey(S.kstNow()); }
  function drawFor(key) {
    var list = tarotDeck();
    if (!list.length) return null;
    var h = 2166136261;
    for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    var h2 = Math.abs(h);
    return { card: list[h2 % list.length], rev: (h2 >> 8) % 2 === 1 };
  }

  function todayCardStep() {
    var d = drawFor(dayKey() + '|card');
    if (!d) return null;
    var c = d.card;
    return {
      id: 'daycard', k: '오늘의 카드 · 무료', t: '오늘 한 장',
      html: '<div class="st-body"><div class="tcard-wrap">' + cardFace(c, d.rev, 'md') +
        '<span class="dir">' + (d.rev ? '역방향' : '정방향') + '</span>' +
        '<p class="line">' + S.esc(conclOf(c, d.rev)) + '</p></div>' +
        '<p class="st-hint">카드는 하루에 한 장입니다. 자세히 풀려면 타로에서 직접 뽑아 보세요.</p></div>',
      next: { label: '다음' }
    };
  }

  function makeToday() {
    if (!S.birth() || askBirth) return [birthStep()];
    var out = [openStep('today')];
    var p = prod('today');
    var o = safeContent('today', ctxOf());
    var pages = capPages(paginateFree(o.free), 2);
    freeSteps(pages, p, o.share, '오늘의 운세 · 무료', ['오늘의 온도', '오늘의 수호']).forEach(function (s) { out.push(s); });
    var dc = todayCardStep();
    if (dc) out.push(dc);
    if (isOpen(p)) paidSteps(p, o.full).forEach(function (s) { out.push(s); });
    else if (p.price) out.push(gateStep(p, o.full, o.blur || '오늘 온도가 만들어진 이유와 하루 세 박자, 이번 주 달의 자리, 주의할 때와 대응법, 질문 세 개를 이어서 적어 두었습니다.'));
    out.push(endStep({ again: '오늘 다시 보기', line: '오늘의 온도와 카드는 날마다 새로 계산됩니다. 내일 다시 열어 보세요.' }));
    return out;
  }

  /* ---------- 타로 ---------- */
  function posName(i) { return ['지나온 것', '지금 자리', '앞으로'][i] || ''; }
  function paras(v) {
    return [].concat(v || []).filter(Boolean).map(function (t) { return '<p class="p">' + S.esc(t) + '</p>'; }).join('');
  }
  function tarotOneOut(c, rev) {
    var dir = rev ? 'reversed' : 'upright';
    var sec = [];
    sec.push('<section><h2>정·역방향 의미</h2>' + paras(c[dir]) + '</section>');
    var here = [].concat((c.pos && c.pos.present) || [], [c.focus]).filter(Boolean);
    sec.push('<section><h2>이 자리에서의 뜻</h2>' + paras(here) + '</section>');
    sec.push('<section><h2>연애 · 직장 · 돈</h2><div class="rows">' +
      '<div class="row"><span class="g">연애</span><span class="tx">' + S.esc([].concat(c.love || []).join(' ')) + '</span></div>' +
      '<div class="row"><span class="g">직장</span><span class="tx">' + S.esc([].concat(c.career || []).join(' ')) + '</span></div>' +
      '<div class="row"><span class="g">돈</span><span class="tx">' + S.esc([].concat(c.money || []).join(' ')) + '</span></div></div></section>');
    sec.push('<section><h2>오늘 할 한 가지</h2>' + paras([].concat(c.action || [], [c.focus]).filter(Boolean)) + '</section>');
    var cau = [].concat(c.caution || []).filter(Boolean);
    var revFirst = [].concat(c.reversed || [])[0];
    if (revFirst) cau.push('카드가 뒤집혀 나오면 — ' + revFirst);
    sec.push('<section><h2>한 가지만 조심한다면</h2>' + paras(cau) + '</section>');
    return { free: '', blur: [].concat(c.upright || []).join(' '), full: sec.join('') };
  }
  function comboFacts(f) {
    if (!f) return '';
    var bits = [];
    if (f.majors > 0) bits.push('대아르카나 ' + f.majors + '장');
    Object.keys(f.suits || {}).forEach(function (k) { bits.push((SUIT_KO[k] || k) + ' ' + f.suits[k] + '장'); });
    Object.keys(f.elements || {}).forEach(function (k) { bits.push(k + ' ' + f.elements[k]); });
    if (f.revs) bits.push('역방향 ' + f.revs + '장');
    return '<div class="combo-facts">' + bits.slice(0, 5).map(function (b) {
      return '<span>' + S.esc(b) + '</span>';
    }).join('') + '</div>';
  }
  function tarotThreeOut(cards, revs) {
    var sec = [];
    var combo = (window.TarotCombo && window.TarotCombo.read(cards, revs, tarotDeck())) || null;
    if (combo) {
      sec.push('<section><h2>세 장이 함께 말하는 것</h2>' +
        '<div class="combo"><span class="combo-k">조합 풀이</span>' +
        '<p class="combo-lead">' + S.esc(combo.lead) + '</p>' +
        '<p class="combo-para">' + S.esc(combo.para) + '</p>' +
        '<p class="combo-advice">' + S.esc(combo.advice) + '</p>' +
        comboFacts(combo.facts) + '</div></section>');
    }
    sec.push('<section><h2>자리별로 깊이 읽기</h2>' + cards.map(function (c, i) {
      var dir = revs[i] ? 'reversed' : 'upright';
      return '<div class="sec" style="margin-top:14px;padding-top:12px"><h3>' + posName(i) + ' · ' + S.esc(c.ko) +
        ' <em style="font-style:normal;color:var(--gold-d);font-size:10.5px">' + (revs[i] ? '역방향' : '정방향') + '</em></h3>' +
        paras(c[dir]) + paras(c.pos && c.pos[['past', 'present', 'future'][i]]) +
        '<div class="rows"><div class="row"><span class="g">연애</span><span class="tx">' + S.esc([].concat(c.love || []).join(' ')) + '</span></div>' +
        '<div class="row"><span class="g">직장</span><span class="tx">' + S.esc([].concat(c.career || []).join(' ')) + '</span></div>' +
        '<div class="row"><span class="g">돈</span><span class="tx">' + S.esc([].concat(c.money || []).join(' ')) + '</span></div></div>' +
        paras([].concat(c.caution || []).map(function (t) { return '조심할 한 가지 — ' + t; })) + '</div>';
    }).join('') + '</section>');
    sec.push('<section><h2>오늘 할 한 가지</h2>' + paras([].concat(cards[1].action || [], [cards[1].focus]).filter(Boolean)) + '</section>');
    return { free: '', blur: '세 장을 겹쳐 읽은 조합 풀이와 자리별 해설, 그리고 이번 주에 해 볼 작은 일 하나를 적었습니다.', full: sec.join('') };
  }

  function makeTarot() {
    var st = { mode: null, cards: [], rev: [] };
    var need = function () { return st.mode === 'three' ? 3 : 1; };
    var prodOf = function () { return prod(st.mode === 'three' ? 'tarot-three' : 'tarot-one'); };

    function modeStep() {
      var one = prod('tarot-one'), three = prod('tarot-three');
      return {
        id: 'mode', k: '타로', t: '한 장으로 볼까요, 세 장으로 볼까요',
        html: '<p class="st-lead">78장 가운데 마음이 가는 카드를 직접 고릅니다. 그림과 이름은 무료입니다.</p>' +
          '<div class="st-choose" style="margin-top:14px">' +
          '<button class="st-pick" type="button" data-mode="one">' +
          '<span class="pk-art"><img src="assets/img/poses/deck-raise.jpg" alt="" loading="lazy" decoding="async"></span>' +
          '<span class="pk-tx"><b>한 장 뽑기</b><span>오늘 하루를 한 장으로 읽습니다</span></span>' +
          '<em>' + won(one.price) + '원</em></button>' +
          '<button class="st-pick" type="button" data-mode="three">' +
          '<span class="pk-art"><img src="assets/img/poses/card-fan.jpg" alt="" loading="lazy" decoding="async"></span>' +
          '<span class="pk-tx"><b>세 장 뽑기</b><span>지나온 것 · 지금 자리 · 앞으로 — 풀이가 더 깁니다</span></span>' +
          '<em>' + won(three.price) + '원</em></button>' +
          '</div><p class="st-hint">고르면 카드 뭉치가 펼쳐집니다.</p>',
        hideNext: true,
        wire: function (host) {
          [].forEach.call(host.querySelectorAll('[data-mode]'), function (b) {
            b.addEventListener('click', function () {
              st.mode = b.getAttribute('data-mode');
              st.cards = []; st.rev = [];
              rebuild();
            });
          });
        }
      };
    }

    function pickStep() {
      var n = need();
      var picked = st.cards.length;
      var html = '<p class="st-lead">' + (n === 1 ? '마음이 가는 카드를 한 장 고르세요.' : '카드 뭉치에서 세 장을 고릅니다 — 지나온 것, 지금 자리, 앞으로.') + '</p>' +
        '<p class="st-count"><b>' + picked + '</b> / ' + n + '</p>' +
        '<div class="st-deck' + (picked ? ' slim' : '') + '" data-deck>' +
        Array.apply(null, Array(Math.max(3, 7 - picked))).map(function (_, i) {
          return '<button type="button" data-pick="' + i + '" aria-label="' + (i + 1) + '번째 카드">' +
            '<img src="assets/img/tarot-cards/back.jpg" alt="" loading="lazy" decoding="async"></button>';
        }).join('') + '</div>';
      if (picked) {
        html += '<div class="st-picked">' + st.cards.map(function (c, i) {
          return '<span class="pc' + (st.rev[i] ? ' rev' : '') + '"><img src="' + cardArt(c) + '" alt="">' +
            '<span>' + (n === 1 ? '뽑음' : posName(i)) + '</span></span>';
        }).join('') + '</div>';
      }
      html += '<p class="st-hint">' + (picked ? '한 장 더 고르면 이어집니다 — ' + posName(picked)
        : (n === 1 ? '카드를 한 장 누르면 뒤집혀 놓입니다' : '카드를 한 장 누르면 뒤집혀 놓입니다')) + '</p>';
      return {
        id: 'pick', k: '타로 · ' + (n === 1 ? '한 장' : '세 장'), t: '카드를 고르세요',
        html: html, hideNext: true,
        wire: function (host) {
          var deck = host.querySelector('[data-deck]');
          if (!deck) return;
          deck.addEventListener('click', function (e) {
            var b = e.target.closest('[data-pick]');
            if (!b || b.disabled) return;
            b.disabled = true;
            var list = tarotDeck();
            var pick, guard = 0;
            do {
              pick = Math.floor(Math.random() * list.length);
              guard++;
            } while (st.cards.some(function (c) { return c.id === list[pick].id; }) && guard < 80);
            st.cards.push(list[pick]);
            st.rev.push(Math.random() < 0.38);
            if (st.cards.length < need()) { rebuild(); return; }
            rebuildTo('result');
          });
        }
      };
    }

    function resultStep() {
      var p = prodOf();
      var one = st.mode === 'one';
      var body, shareCards, shareLine;
      if (one) {
        var c = st.cards[0], rev = !!st.rev[0];
        body = '<div class="tcard-wrap">' + cardFace(c, rev, 'lg') +
          '<span class="dir">' + (rev ? '역방향' : '정방향') + '</span>' +
          '<p class="line">' + S.esc(conclOf(c, rev)) + '</p></div>';
        shareCards = [{ art: c.art, name: c.ko, pos: '오늘' }];
        shareLine = conclOf(c, rev);
      } else {
        body = '<div class="tcards3">' + st.cards.map(function (c, i) {
          return '<div class="col"><span class="pos">' + posName(i) + '</span>' +
            cardFace(c, st.rev[i], 'sm') +
            '<span class="dir">' + (st.rev[i] ? '역방향' : '정방향') + '</span>' +
            '<span class="line">' + S.esc(conclOf(c, st.rev[i])) + '</span></div>';
        }).join('') + '</div>' +
          '<p class="st-hint">' + S.esc(st.cards[0].ko + '에서 ' + josaRo(st.cards[1].ko) + ', 다시 ' + josaRo(st.cards[2].ko) + ' 이어집니다.') + '</p>';
        shareCards = st.cards.map(function (c, i) { return { art: c.art, name: c.ko, pos: posName(i) }; });
        shareLine = st.cards.map(function (c, i) { return posName(i) + ' ' + c.ko; }).join(' · ');
      }
      var key = 's' + (shareSeq++);
      SHARE_DATA[key] = { type: 'tarot', kind: one ? '한 장 타로' : '세 장 타로', cards: shareCards, line: shareLine, sub: '78장 가운데', art: null };
      var o = one ? tarotOneOut(st.cards[0], st.rev[0]) : tarotThreeOut(st.cards, st.rev);
      st.out = o;
      return {
        id: 'result', k: '타로 · 결과', t: one ? '뽑은 카드' : '세 장이 놓였습니다',
        html: '<div class="st-body">' + body + '</div>' +
          '<button class="btn ghost share" type="button" data-share="' + key + '">이미지로 저장 · 공유</button>',
        next: { label: p ? won(p.price) + '원 풀이 보기' : '다음' }
      };
    }

    return function make() {
      if (!S.birth() || askBirth) return [birthStep()];
      var out = [openStep('tarot')];
      if (!st.mode) { out.push(modeStep()); return out; }
      out.push(pickStep());
      if (st.cards.length >= need()) {
        out.push(resultStep());
        var p = prodOf();
        if (bought(p.id)) paidSteps(p, st.out.full).forEach(function (s) { out.push(s); });
        else out.push(gateStep(p, st.out.full, st.out.blur, {
          card: '<div class="st-gate-card">' + (
            st.mode === 'three'
              ? st.cards.map(function (c, i) {
                return '<span class="gcol"><span class="gpos">' + posName(i) + '</span>' + cardFace(c, st.rev[i], 'xs') + '</span>';
              }).join('')
              : '<span class="gcol solo">' + cardFace(st.cards[0], st.rev[0], 'sm') + '</span>'
          ) + '</div>'
        }));
        out.push(endStep({ again: '다시 뽑기', line: '카드는 같은 질문에 정답을 주지 않습니다. 오늘 읽은 한 줄만 챙겨 가세요.' }));
      }
      return out;
    };
  }

  /* ---------- 별자리 ---------- */
  function chipStep(st) {
    return {
      id: 'pick', k: '별자리', t: '어느 별자리로 볼까요',
      html: '<div class="st-body"><div class="signchips">' + S.SIGNS.map(function (id) {
        var x = S.signOf(id);
        return '<button type="button" data-sid="' + id + '" class="signchip' + (st.sid === id ? ' on' : '') + '">' +
          x.ko.replace('자리', '') + '</button>';
      }).join('') + '</div>' +
      '<p class="st-hint">내 생일을 넣으면 해와 달로 별자리를 찾아 드립니다.</p></div>',
      hideNext: true,
      wire: function (host) {
        var btns = host.querySelectorAll('[data-sid]');
        [].forEach.call(btns, function (b) {
          b.addEventListener('click', function () {
            st.sid = b.getAttribute('data-sid');
            rebuild();
            goTop();
          });
        });
      }
    };
  }

  function signData(sid) {
    var R = window.REAL || {};
    var z = ((R.zodiac && R.zodiac.signs) || []).filter(function (x) { return x.id === sid; })[0] || {};
    var b = ((R.bait && R.bait.signs) || []).filter(function (x) { return x.id === sid; })[0] || {};
    return { z: z, b: b };
  }
  function zodiacArt(sid) {
    var i = S.SIGNS.indexOf(sid) + 1;
    if (i <= 0) return 'assets/img/poses/skymap.jpg';
    return 'assets/img/zodiac_' + (i < 10 ? '0' + i : i) + '_' + sid + '.jpg';
  }

  /* 별자리 — 그림 위에 그 별자리 이름을 얹고, 바로 아래에 그 별자리 해석만 */
  function signHeroStep(sid) {
    var d = signData(sid);
    var z = d.z, b = d.b;
    var ko = b.ko || z.ko || S.SIGN_KO[sid];
    var en = (z.en || sid).toUpperCase();
    var glyph = b.glyph || z.glyph || S.SIGN_GLYPH[sid];
    var dates = b.dates || z.dates || '';
    return {
      id: 'hero', k: '내 별자리', t: ko,
      html: '<div class="st-body">' +
        '<div class="st-signhero">' +
        '<img src="' + zodiacArt(sid) + '" alt="' + S.esc(ko) + '">' +
        '<div class="st-signhero-ov"><p class="en">' + S.esc(en) + '</p>' +
        '<p class="ko">' + S.esc(ko) + '</p>' +
        '<p class="meta">' + S.esc(glyph) + ' · ' + S.esc(dates) + '</p></div>' +
        '</div>' +
        (b.one_line ? '<p class="st-open-line">' + S.esc(b.one_line) + '</p>' : '') +
        '</div>',
      next: { label: '다음' }
    };
  }

  function signFactsStep(sid) {
    var d = signData(sid);
    var z = d.z, b = d.b;
    var el = b.element || z.element || '';
    var mod = z.modality || '';
    var ruler = z.ruler || '';
    var chips = (b.strengths || []).map(function (x) { return '<span>' + S.esc(x) + '</span>'; }).join('');
    return {
      id: 'facts', k: '내 별자리 · 무료', t: (b.keyword ? b.keyword : '이 별의 결'),
      html: '<div class="st-body">' +
        (chips ? '<div class="kv">' + chips + '</div>' : '') +
        (b.watch ? '<div class="card" style="margin-top:12px"><p class="small" style="color:var(--gold-d);font-weight:800">조심할 한 가지</p><p class="p" style="margin-top:6px">' + S.esc(b.watch) + '</p></div>' : '') +
        '<div class="card" style="margin-top:12px"><div class="rows">' +
        (el ? '<div class="row"><span class="g">원소</span><span class="tx">' + S.esc(el) + '</span></div>' : '') +
        (mod ? '<div class="row"><span class="g">방식</span><span class="tx">' + S.esc(mod) + '형 — ' + S.esc(mod === '활동' ? '먼저 움직입니다' : mod === '고정' ? '붙들고 있습니다' : '상황에 맞춰 바꿉니다') + '</span></div>' : '') +
        (ruler ? '<div class="row"><span class="g">수호</span><span class="tx">' + S.esc(ruler) + '</span></div>' : '') +
        '</div></div></div>',
      next: { label: '다음' }
    };
  }

  function makeSign() {
    var st = { sid: null };
    return function make() {
      if (!S.birth() || askBirth) return [birthStep()];
      var out = [];
      var ch = meChart();
      var sid = st.sid || (ch && ch.planets && ch.planets[0] ? ch.planets[0].sign : null);
      if (!sid) { out.push(openStep('sign')); out.push(chipStep(st)); return out; }
      var p = prod('sign');
      var o = safeContent('sign', ctxOf(), sid);
      out.push(signHeroStep(sid));
      out.push(signFactsStep(sid));
      if (isOpen(p)) paidSteps(p, o.full).forEach(function (s2) { out.push(s2); });
      else out.push(gateStep(p, o.full, o.blur));
      out.push(chipStep(st));
      out.push(endStep({ again: '다시 보기',
        extra: '<button class="st-mini" type="button" data-goto="pick">다른 별자리 보기</button>',
        line: '한 별자리의 결만 읽었습니다. 다른 별은 다른 방식으로 움직입니다.' }));
      return out;
    };
  }

  /* ---------- 내 차트 · 그 아래 주제들 ---------- */
  function productOfSub(sub) {
    if (sub === 'love') return prod('love');
    if (sub === 'newyear') return prod('newyear');
    return prod('chart-' + sub);
  }
  function kindOf(p) {
    return { today: 'today', sign: 'sign', chart: 'chart', newyear: 'newyear',
      romance: 'romance', work: 'work', money: 'money', love: 'love' }[p.kind] || p.kind;
  }

  function menuStep() {
    var items = ['chart-romance', 'chart-work', 'chart-money', 'love'].map(function (id) {
      var p = prod(id);
      return p ? '<button class="st-pick" type="button" data-sub="' + p.kind + '">' +
        '<span class="pk-art"><img src="' + p.art + '" alt="" loading="lazy" decoding="async"></span>' +
        '<span class="pk-tx"><b>' + p.ko + '</b><span>' + p.sub + '</span></span>' +
        '<em>' + won(p.price) + '원</em></button>' : '';
    }).join('');
    return {
      id: 'menu', k: '내 차트에서 더', t: '같은 차트로 주제를 바꿔 볼까요',
      html: '<p class="st-lead">방금 계산한 내 차트를 그대로 씁니다. 하나를 고르면 그 주제만 넘겨 봅니다.</p>' +
        '<div class="st-choose" style="margin-top:14px">' + items + '</div>',
      hideNext: true,
      wire: function (host) {
        [].forEach.call(host.querySelectorAll('[data-sub]'), function (b) {
          b.addEventListener('click', function () {
            openAxis('chart', b.getAttribute('data-sub'), { parent: { axis: 'chart', sub: null, id: 'menu' } });
          });
        });
      }
    };
  }

  function makeChart() {
    return function make() {
      if (!S.birth() || askBirth) return [birthStep()];
      var out = [openStep('chart')];
      var p = prod('chart');
      var o = safeContent('chart', ctxOf());
      freeSteps(capPages(paginateFree(o.free), 3), p, o.share, '내 차트 · 무료', ['사주 네 기둥', '출생차트 원판', '한 줄 요약']).forEach(function (s) { out.push(s); });
      if (isOpen(p)) paidSteps(p, o.full).forEach(function (s) { out.push(s); });
      else if (p.price) out.push(gateStep(p, o.full, o.blur));
      out.push(menuStep());
      out.push(endStep({ again: '다시 보기', line: '차트는 태어난 자리의 지도입니다. 오늘의 선택을 정해 주지는 않습니다.' }));
      return out;
    };
  }

  function makeSub(sub) {
    var p = productOfSub(sub);
    return function make() {
      var out = [];
      if (!p) return [endStep({})];
      if (!S.birth() || askBirth) return [birthStep()];
      if (p.needs === 'love' && !S.partner()) return [partnerStep()];
      var o = safeContent(kindOf(p), ctxOf());
      freeSteps(capPages(paginateFree(o.free), 3), p, o.share, p.ko + ' · 무료').forEach(function (s) { out.push(s); });
      if (isOpen(p)) paidSteps(p, o.full).forEach(function (s) { out.push(s); });
      else if (p.price) out.push(gateStep(p, o.full, o.blur));
      out.push(menuStep());
      out.push(endStep({ again: '다시 보기', line: '한 주제만 깊이 본 결과입니다. 다른 주제는 차트 첫 화면에서 이어 볼 수 있습니다.' }));
      return out;
    };
  }

  /* ---------- 종합 리포트 (19,900) — 궁합을 뺀 나머지를 교차한 한 권 + PDF ---------- */
  function makeFull() {
    function crossPages() {
      var ctx = ctxOf();
      var b = ctx.birth;
      var one = b ? meChart() : null;
      var sid = one && one.planets ? one.planets[0].sign : null;
      var t = safeContent('today-line', ctx);
      var sg = safeContent('sign', ctx, sid);
      var ch = safeContent('chart', ctx);
      var pages = [];

      var tp = paginate(t.free).slice(0, 1);
      if (tp.length) pages.push({ title: '오늘의 결', html: tp[0].html });

      var sp = paginateFree(sg.free, function (pg) { return pg.html.indexOf('signchips') >= 0; }).slice(0, 1);
      if (sp.length) pages.push({ title: '내 별자리의 결', html: sp[0].html });

      var cp = paginateFree(ch.free).slice(0, 2);
      cp.forEach(function (pg, k) { pages.push({ title: k === 0 ? '내 차트의 결' : '출생차트', html: pg.html }); });

      var sun = one && one.planets ? one.planets[0] : null;
      var moon = one && one.planets ? one.planets[1] : null;
      if (sun && moon) {
        var sq = S.signOf(sun.sign), sm = S.signOf(moon.sign);
        var diff = ((S.SIGNS.indexOf(sun.sign) - S.SIGNS.indexOf(moon.sign)) % 12 + 12) % 12;
        var rel = ['같은 자리', '한 칸 이웃', '두 칸 — 편한 각', '세 칸 — 부딪히는 각', '네 칸 — 편한 각', '다섯 칸 — 큰 각 없음', '여섯 칸 — 마주 보는 자리'][Math.min(diff, 6)];
        var txt = '태양은 ' + sq.ko + ', 달은 ' + sm.ko + ' — 두 자리가 ' + rel + '에 있습니다. ' +
          sq.sunOne + ' ' + sm.moonOne +
          ' 겉으로 보이는 결(태양)과 속에서 반응하는 결(달)이 이렇게 다르면, 결정을 내릴 때 무엇이 먼저 움직이는지 알아 두는 것이 도움이 됩니다.';
        pages.push({ title: '세 자리 교차 — 태양 · 달 · 별자리', html: '<div class="card"><p class="p">' + S.esc(txt) + '</p></div>' });
      }

      pages.push({
        title: 'PDF 소장본',
        html: '<div class="card"><p class="p">이 리포트를 PDF로 저장해 두면 화면 없이도 볼 수 있습니다. 브라우저 인쇄 창에서 "PDF로 저장"을 고르세요.</p>' +
          '<button class="btn ghost" type="button" data-print style="margin-top:12px">PDF로 저장 (인쇄)</button>' +
          '<p class="small" style="margin-top:8px">저장한 PDF는 이 브라우저 밖으로 나가지 않습니다.</p></div>',
        print: true
      });
      return pages;
    }

    function introStep() {
      return {
        id: 'intro', k: '종합 리포트', t: '네 축을 교차한 한 권',
        html: '<p class="st-lead">오늘의 결과 내 별자리, 내 차트를 겹쳐 읽고 인쇄용 PDF로 남깁니다.</p>' +
          '<div class="st-body"><div class="card">' +
          '<p class="small" style="color:var(--gold-d);font-weight:800">한 권에 들어가는 것</p>' +
          '<ol class="st-toc" style="margin-top:6px">' +
          '<li><i>1</i><span>오늘의 결 — 오늘 온도와 한 줄</span></li>' +
          '<li><i>2</i><span>내 별자리의 결 — 성격과 강점</span></li>' +
          '<li><i>3</i><span>내 차트의 결 — 사주 네 기둥과 출생차트</span></li>' +
          '<li><i>4</i><span>세 자리 교차 — 태양·달·별자리를 겹쳐 읽기</span></li>' +
          '<li><i>5</i><span>PDF 소장본 — 인쇄용으로 저장</span></li>' +
          '</ol><p class="small" style="margin-top:8px">궁합과 타로는 이 리포트에 넣지 않고 따로 팝니다.</p></div></div>',
        next: { label: '다음' }
      };
    }

    return function make() {
      if (!S.birth() || askBirth) return [birthStep()];
      var out = [openStep('full')];
      var f = prod('full');
      if (!f) return [endStep({})];
      if (!bought('full')) {
        out.push(introStep());
        out.push(gateStep(f, '', '', {
          toc: [
            { ko: '오늘의 결', sub: '오늘 온도와 한 줄' },
            { ko: '내 별자리의 결', sub: '성격과 강점' },
            { ko: '내 차트의 결', sub: '사주 네 기둥과 출생차트' },
            { ko: '세 자리 교차', sub: '태양·달·별자리' },
            { ko: 'PDF 소장본', sub: '인쇄용 저장' }
          ]
        }));
        return out;
      }
      var pages = crossPages();
      pages.forEach(function (pg, i) {
        out.push({
          id: 'paid' + i, k: '종합 리포트 · ' + (i + 1) + ' / ' + pages.length, t: pg.title,
          html: '<div class="st-body">' + pg.html + '</div>',
          wire: pg.print ? function (host) {
            var pr = host.querySelector('[data-print]');
            if (pr) pr.addEventListener('click', function () { window.print(); });
          } : null
        });
      });
      out.push(endStep({ again: '다시 보기', line: '한 권으로 묶은 리포트입니다. PDF로 저장해 두면 다시 열지 않아도 됩니다.' }));
      return out;
    };
  }

  /* ---------- 보관함 ---------- */
  function renderLibrary() {
    flow.axis = 'library'; flow.make = null; flow.steps = []; flow.parent = null;
    history.replaceState(null, '', location.pathname + location.search + '#/library');
    var list = orders().filter(function (o) { return o && o.status === 'paid'; })
      .sort(function (a, b) { return b.at - a.at; });
    var seen = {};
    list = list.filter(function (o) { if (seen[o.product]) return false; seen[o.product] = 1; return true; });

    document.getElementById('top').innerHTML = '<div class="st-top-in">' +
      '<button class="st-back" type="button" data-back aria-label="뒤로">←</button>' +
      '<span class="st-name">보관함</span><span class="st-cnt">' + list.length + '건</span></div>' +
      '<div class="st-prog"><i style="width:100%"></i></div>';

    var body = '<div class="st-scr"><p class="st-kick">보관함</p><h1 class="st-title">결제한 결과를 다시 엽니다</h1>' +
      '<p class="st-lead">한 번 결제한 상품은 이 브라우저에 남아 있습니다.</p>';
    if (!list.length) {
      body += '<div class="st-empty">아직 결제한 결과가 없습니다.<br>대문에서 무엇을 볼지 골라 보세요.</div>';
    } else {
      body += '<div class="st-lib">' + list.map(function (o) {
        var p = prod(o.product);
        var d = new Date(o.at);
        return '<button class="st-lib-row" type="button" data-open-product="' + o.product + '">' +
          '<span class="ic">✦</span><span class="tx"><b>' + S.esc(o.name || (p && p.ko) || o.product) + '</b>' +
          '<span>' + won(o.price) + '원 · ' + S.esc(o.methodName || '카드') + ' · ' +
          d.getFullYear() + '. ' + S.pad(d.getMonth() + 1) + '. ' + S.pad(d.getDate()) + '.</span></span>' +
          '<span class="go">다시 보기 ›</span></button>';
      }).join('') + '</div>';
    }
    body += '</div>';
    document.getElementById('main').innerHTML = body;
    var bar = document.getElementById('bar');
    bar.hidden = false;
    bar.innerHTML = '<div class="st-bar-in single"><button class="st-prev" type="button" data-prev>처음으로</button></div>';
    window.scrollTo(0, 0);
  }

  /* ---------- 이동 ---------- */
  var flow = { axis: null, sub: null, i: 0, dir: 1, steps: [], make: null, parent: null, title: '' };
  var askBirth = false;

  function builderOf(axis, sub) {
    if (axis === 'today') return makeToday;
    if (axis === 'tarot') return makeTarot();
    if (axis === 'sign') return sub ? makeSub(sub) : makeSign();
    if (axis === 'chart') return sub ? makeSub(sub) : makeChart();
    if (axis === 'full') return sub ? makeSub(sub) : makeFull();
    return makeToday;
  }
  function titleOf(axis, sub) {
    if (axis === 'today') return '오늘의 운세';
    if (axis === 'tarot') return '타로';
    if (axis === 'sign') return sub ? (prod('newyear') || {}).ko || '신년운세' : '별자리';
    if (axis === 'chart') {
      if (!sub) return '내 차트';
      var p = productOfSub(sub);
      return p ? p.ko : '내 차트';
    }
    if (axis === 'full') {
      if (!sub) return '종합 리포트';
      var q2 = productOfSub(sub);
      return q2 ? q2.ko : '종합 리포트';
    }
    return '별빛서재';
  }
  function route(axis, sub) {
    var h = '#/' + axis + (sub ? '/' + sub : '');
    try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) {}
  }

  function openAxis(axis, sub, opts) {
    opts = opts || {};
    flow.axis = axis; flow.sub = sub || null; flow.parent = opts.parent || null;
    flow.title = titleOf(axis, sub);
    flow.make = builderOf(axis, sub);
    flow.steps = flow.make();
    flow.i = Math.min(opts.i || 0, Math.max(0, flow.steps.length - 1));
    flow.dir = 1;
    route(axis, sub);
    render();
  }

  function idxOf(id) {
    for (var i = 0; i < flow.steps.length; i++) if (flow.steps[i].id === id) return i;
    return -1;
  }
  function rebuild() {
    var id = flow.steps[flow.i] ? flow.steps[flow.i].id : null;
    flow.steps = flow.make();
    var k = id ? idxOf(id) : -1;
    if (k >= 0) flow.i = k;
    if (flow.i >= flow.steps.length) flow.i = Math.max(0, flow.steps.length - 1);
    render();
  }
  function rebuildTo(id) {
    flow.steps = flow.make();
    var k = idxOf(id);
    flow.i = k >= 0 ? k : 0;
    flow.dir = 1;
    render();
  }
  function goTop() { flow.i = 0; flow.dir = 1; render(); }

  function next() {
    var st = flow.steps[flow.i];
    if (!st) return;
    if (st.next && st.next.act) {
      if (st.next.act() === 'stay') return;
    }
    if (flow.i < flow.steps.length - 1) { flow.dir = 1; flow.i++; render(); }
    else home();
  }
  function prev() {
    if (flow.i > 0) { flow.dir = -1; flow.i--; render(); return; }
    if (flow.parent) {
      var pr = flow.parent;
      flow.parent = null;
      openAxis(pr.axis, pr.sub, { i: 0 });
      var k = idxOf(pr.id);
      if (k >= 0) { flow.i = k; render(); }
      return;
    }
    home();
  }

  function render() {
    var st = flow.steps[flow.i];
    if (!st) { home(); return; }
    var n = flow.steps.length;

    document.getElementById('top').innerHTML =
      '<div class="st-top-in">' +
        '<button class="st-back" type="button" data-back aria-label="뒤로">←</button>' +
        '<span class="st-name">' + S.esc(flow.title) + '</span>' +
        '<span class="st-cnt">' + (n > 1 ? (flow.i + 1) + ' / ' + n : '') + '</span>' +
      '</div>' +
      '<div class="st-prog"><i style="width:' + Math.round(((flow.i + 1) / n) * 100) + '%"></i></div>';

    var main = document.getElementById('main');
    main.innerHTML = '<div class="st-scr' + (flow.dir < 0 ? ' back' : '') + '">' +
      '<p class="st-kick">' + S.esc(st.k || '') + '</p>' +
      '<h1 class="st-title">' + S.esc(st.t || '') + '</h1>' +
      st.html + '</div>';

    var bar = document.getElementById('bar');
    bar.hidden = false;
    var prevLabel = flow.i === 0 ? (flow.parent ? '이전 주제' : '홈으로') : '이전';
    var nextLabel = st.next ? st.next.label : (flow.i === n - 1 ? '처음으로' : '다음');
    bar.innerHTML = '<div class="st-bar-in' + (st.hideNext ? ' single' : '') + '">' +
      '<button class="st-prev" type="button" data-prev>' + prevLabel + '</button>' +
      (st.hideNext ? '' : '<button class="st-next" type="button" data-next>' + S.esc(nextLabel) + '</button>') +
      '</div>';

    try { if (st.wire) st.wire(main); } catch (e) { if (window.console) console.warn('[wire]', e); }
    window.scrollTo(0, 0);
  }

  /* ---------- 결제 ---------- */
  function openBuy(id) {
    if (!window.PAYWALL) return;
    if (window.PAYWALL.has(id)) { rebuild(); return; }
    window.PAYWALL.open(id);
  }
  document.addEventListener('starlit:unlock', function (e) {
    if (!flow.axis || flow.axis === 'library') return;
    var gi = idxOf('gate');
    flow.steps = flow.make();
    flow.i = gi >= 0 ? Math.min(gi, flow.steps.length - 1) : Math.min(flow.i + 1, flow.steps.length - 1);
    flow.dir = 1;
    render();
  });

  /* ---------- 한 번만 붙이는 손잡이 ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('[data-back]')) { prev(); return; }
    if (t.closest('[data-prev]')) { prev(); return; }
    if (t.closest('[data-next]')) { next(); return; }
    var ax = t.closest('[data-axis]');
    if (ax) { openAxis(ax.getAttribute('data-axis')); return; }
    if (t.closest('[data-lib]')) { renderLibrary(); return; }
    if (t.closest('[data-home]')) { home(); return; }
    var eb = t.closest('[data-act="birth"]');
    if (eb) {
      askBirth = true;
      var keepAxis = flow.axis, keepSub = flow.sub, keepParent = flow.parent;
      if (keepAxis) { openAxis(keepAxis, keepSub, { parent: keepParent }); }
      return;
    }
    var buy = t.closest('[data-buy]');
    if (buy) { openBuy(buy.getAttribute('data-buy')); return; }
    var sh = t.closest('[data-share]');
    if (sh && window.SHARE) {
      var d = SHARE_DATA[sh.getAttribute('data-share')];
      if (d) { window.SHARE.open(d); return; }
    }
    var gt = t.closest('[data-goto]');
    if (gt) {
      var k = idxOf(gt.getAttribute('data-goto'));
      if (k >= 0) { flow.dir = 1; flow.i = k; render(); }
      return;
    }
    var again = t.closest('[data-again]');
    if (again) {
      if (flow.axis === 'tarot') { openAxis('tarot'); return; }
      if (flow.sub) { openAxis(flow.axis, flow.sub, { parent: flow.parent }); return; }
      openAxis(flow.axis);
      return;
    }
    var open = t.closest('[data-open-product]');
    if (open) {
      var id = open.getAttribute('data-open-product');
      var axis = { today: 'today', 'tarot-three': 'tarot', sign: 'sign', chart: 'chart', full: 'full',
        newyear: 'full', 'chart-romance': 'full', 'chart-work': 'full',
        'chart-money': 'full', love: 'full' }[id] || 'today';
      var sub = { newyear: 'newyear', 'chart-romance': 'romance', 'chart-work': 'work',
        'chart-money': 'money', love: 'love' }[id] || null;
      openAxis(axis, sub);
      return;
    }
  });

  /* ---------- 처음 열 때 ---------- */
  function fromHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    if (!h) return false;
    var parts = h.split('/');
    if (parts[0] === 'library') { renderLibrary(); return true; }
    var axis = parts[0];
    if (['today', 'tarot', 'sign', 'chart'].indexOf(axis) < 0) return false;
    openAxis(axis, parts[1] || null);
    return true;
  }

  document.addEventListener('keydown', function (e) {
    if (flow.axis === null || flow.axis === 'library') return;
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  });

  window.addEventListener('hashchange', function () {
    var h = (location.hash || '').replace(/^#\/?/, '');
    if (!h) { if (flow.axis !== null) home(); return; }
    fromHash();
  });

  if (!fromHash()) home();

  /* 진단용 — ?debug=1 일 때만 열립니다 */
  if (q.get('debug') === '1') window.__ST = { paginate: paginate, paginateFree: paginateFree, measureHTML: measureHTML, C: C, S: S };
}());
