/* 별빛서재 · 연금술의 방 (2026-12-07 · 솔의 단독 풀이)
   ─────────────────────────────────────────────────────────────
   출생차트(engine/astro.js)의 행성 황경 → 12궁 → 네 원소 집계.
   새 데이터도 외부 라이브러리도 쓰지 않습니다. 이미 계산된 sign에서만 나옵니다.

   이 파일이 맡는 것
     ① 계산(원소 집계·퍼센트)과 대작업 단계·덕목 (js/content-alchemy.js 의 글)
     ② 무료 화면 — 네 원소를 읽어 주는 두 문장 · 대작업 단계 · 타고난 덕목
     ③ 무료/유료 경계 — 솔의 말로 끊고, 유료 목차(프리마 마테리아·삼원질·덕목·단계·조작법)와 분량만
     ④ 유료 본문 — 2,900원 단독. 결제 전에는 HTML/DOM에 싣지 않고, 결제 뒤 그 자리에서 만듭니다
     ⑤ 원소 궁합 (점수 무료 · 해설 2,900원)
     ⑥ 대문 '무료로 보기' 줄 한 칸 (entryHTML)

   붙는 곳: js/flow.js 의 builderOf('elements') · makeFull() 의 paidHTML() 호출.
   결제는 js/flow.js 의 openBuy( data-buy )와 js/paywall.js 의 결제 시트를 그대로 쓰고,
   결제가 끝나면 이 파일이 잠금 상자를 유료 본문으로 갈아 끼웁니다(host.__opUnlock).
*/
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  /* ── 1. 가중치 ────────────────────────────────────────────────
      · 태양·달 = 2점. 고전 점성술에서 이 둘만 '광명체(luminaries)'로 따로 부르고
        차트 해석의 중심 두 축으로 씁니다.
      · 상승궁(ASC) = 2점. 시간을 아는 경우에만 넣습니다.
      · 나머지 8행성 = 1점.
      → 합계 14점(출생시간을 알 때) / 12점(모를 때, 상승궁 없음). */
  var WEIGHT = {
    sun: 2, moon: 2, asc: 2,
    mercury: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1, uranus: 1, neptune: 1, pluto: 1
  };

  /* 화면 순서는 고전 원소 순서(불 → 물 → 공기 → 흙)로 고정합니다. */
  var ELS = ['불', '물', '공기', '흙'];

  var META = {
    '불': { en: 'Fire', suit: 'wands', suitKo: '완드', domain: '의욕과 일',
      short: '밀어붙이는 힘' },
    '물': { en: 'Water', suit: 'cups', suitKo: '컵', domain: '감정과 관계',
      short: '스며드는 감정' },
    '공기': { en: 'Air', suit: 'swords', suitKo: '소드', domain: '생각과 말',
      short: '헤아리는 생각' },
    '흙': { en: 'Earth', suit: 'pentacles', suitKo: '펜타클', domain: '생활과 돈',
      short: '붙잡아 두는 형태' }
  };

  /* ── 2. 진단 문장 씨앗 4원소 × 3상태 × 3문장 = 36개 ────────────
     인장(js/seals.js)이 이 문장을 그대로 써서 인장 해설을 만듭니다.
     화면 무료부는 솔의 말투 문장(js/content-alchemy.js)을 따로 씁니다. */
  var LINES = {
    '불': {
      low: [
        '불이 적게 잡혔어요. 시작을 미루고 조건을 더 따지는 쪽으로 기울어 있기 쉬워요.',
        '"준비가 되면 하자"며 미뤄 둔 일이 여기서 나와요. 준비는 끝나지 않으니까요.',
        '오늘은 잘 고르는 대신 하나를 먼저 시작해 보세요. 크게 아니어도 괜찮아요.'
      ],
      mid: [
        '불은 고르게 쓰고 있어요. 밀어붙일 때와 멈출 때가 나뉘어 있죠.',
        '결정이 늦지도 빠르지도 않아서, 함께 일하는 사람이 속도를 가늠하기 쉬워요.',
        '다만 몸이 지칠 때 이 균형이 먼저 흔들려요. 잠을 줄이는 날이 신호예요.'
      ],
      high: [
        '불이 많아요. 시작이 빠르고 말이 앞서는 자리죠.',
        '끝까지 끌고 가는 힘은 다른 원소가 받쳐 줘요. 지금은 그쪽이 얇죠.',
        '오늘은 하나를 끝내는 데까지 시간을 붙여 보세요. 새로 벌이는 일은 내일도 돼요.'
      ]
    },
    '물': {
      low: [
        '물이 적게 잡혔어요. 감정을 정리하기 전에 결론부터 내는 쪽이에요.',
        '"괜찮아"라고 말해 놓고 나중에 혼자 지치는 일이 여기서 생겨요.',
        '오늘은 누군가에게 한 문장만 더 물어보세요. "그때 어땠어?" 한마디면 충분해요.'
      ],
      mid: [
        '물은 고르게 있어요. 감정을 느끼되 오래 머물지는 않는 편이죠.',
        '속마음을 말로 옮기는 데 큰 저항이 없어서, 가까운 사람이 곁에 오래 남아요.',
        '대신 남의 감정까지 함께 떠안는 순간이 있어요. 그건 물이 아니라 습관이에요.'
      ],
      high: [
        '물이 많아요. 분위기를 먼저 읽고, 사람의 기분이 오래 남는 자리죠.',
        '공감이 깊은 만큼 결정이 늦어지고, 같은 장면을 오래 되짚어요.',
        '오늘은 느낀 것을 한 줄로 적어 두고 닫아 보세요. 머리 안에서 세 번 돌리는 것보다 나아요.'
      ]
    },
    '공기': {
      low: [
        '공기가 적게 잡혔어요. 설명보다 몸으로 먼저 움직이는 쪽이에요.',
        '생각을 말로 꺼내기 전에 결론이 나 버려서, 상대가 따라오지 못하는 일이 있어요.',
        '오늘은 이유를 한 줄만 붙여서 말해 보세요. 그 한 줄이 오해를 줄여요.'
      ],
      mid: [
        '공기는 고르게 있어요. 생각을 말로 옮기는 데 무리가 없죠.',
        '거리를 두고 보는 힘이 있어서, 감정이 올라온 자리에서도 한 걸음 물러설 수 있어요.',
        '다만 설명이 길어지면 결론이 흐려져요. 세 문장 안에서 끊어 보세요.'
      ],
      high: [
        '공기가 많아요. 생각이 말보다 빨라서, 아직 정하지 않은 것도 정리된 것처럼 말하게 되죠.',
        '머리로는 다 이해했는데 몸이 따라오지 않는 날이 여기서 와요.',
        '오늘은 생각을 하나만 고르고, 그 하나만 실제로 해 보세요.'
      ]
    },
    '흙': {
      low: [
        '흙이 적게 잡혔어요. 계획은 세우지만 손에 잡히는 형태로 남기는 일이 적어요.',
        '돈·시간·몸의 관리가 뒤로 밀리는 자리예요. 급하지 않아서 계속 미루게 되죠.',
        '오늘은 눈에 보이는 하나를 남겨 보세요. 정리한 서랍, 적어 둔 지출 한 줄이면 돼요.'
      ],
      mid: [
        '흙은 고르게 있어요. 해야 할 일을 순서대로 처리하는 힘이 있죠.',
        '약속을 지키는 쪽이라 사람이 일을 맡겨요.',
        '대신 익숙한 방식에서 벗어나는 데 시간이 걸려요. 새 방법은 작게 시험해 보세요.'
      ],
      high: [
        '흙이 많아요. 안전한 쪽을 먼저 고르고, 확인되지 않은 일은 시작하지 않는 편이에요.',
        '그래서 크게 잃지 않지만, 기회가 왔을 때 손이 늦게 나가요.',
        '오늘은 잘못돼도 작게 끝나는 시도 하나를 정해 두세요.'
      ]
    }
  };

  /* ── 3. 계산 ─────────────────────────────────────────────── */
  function tally(ch) {
    var w = { '불': 0, '물': 0, '공기': 0, '흙': 0 };
    var rows = [], total = 0, i, el;
    var list = (ch && ch.planets) || [];
    for (i = 0; i < list.length; i++) {
      var p = list[i];
      if (!WEIGHT[p.key]) continue;
      el = S.ELEM && S.ELEM[p.sign];
      if (!el) continue;
      w[el] += WEIGHT[p.key];
      total += WEIGHT[p.key];
      rows.push({ key: p.key, ko: p.ko, signKo: p.signKo, el: el, weight: WEIGHT[p.key] });
    }
    var asc = (ch && ch.timeKnown && ch.angles && ch.angles.asc) ? ch.angles.asc : null;
    if (asc) {
      el = S.ELEM && S.ELEM[asc.sign];
      if (el) {
        w[el] += WEIGHT.asc;
        total += WEIGHT.asc;
        rows.push({ key: 'asc', ko: '상승궁', signKo: asc.signKo, el: el, weight: WEIGHT.asc });
      }
    }
    if (!total) return null;

    /* 퍼센트 — 소수 한 자리. 남는 오차는 가장 큰 칸에서 맞춰 합이 100.0이 되게 합니다. */
    var raw = ELS.map(function (k) { return w[k] * 100 / total; });
    var pct = raw.map(function (v) { return Math.round(v * 10) / 10; });
    var sum = pct.reduce(function (a, x) { return a + x; }, 0);
    var big = 0;
    raw.forEach(function (v, idx) { if (v > raw[big]) big = idx; });
    pct[big] = Math.round((pct[big] + (100 - sum)) * 10) / 10;

    /* 상태 판정 — 원소 하나의 '기대 몫'(total/4)과 견줍니다.
       기대의 0.6배 미만 = 덜 쓰는 중, 1.5배 초과 = 많이 쓰는 중, 사이 = 고르게.
       인장(js/seals.js)이 이 값을 그대로 씁니다. */
    var share = total / 4;
    var state = {};
    ELS.forEach(function (k) {
      var r = w[k] / share;
      state[k] = r < 0.6 ? 'low' : (r > 1.5 ? 'high' : 'mid');
    });

    var weakest = ELS[0], strongest = ELS[0];
    ELS.forEach(function (k) {
      if (w[k] < w[weakest]) weakest = k;
      if (w[k] > w[strongest]) strongest = k;
    });

    return {
      weights: w, total: total, pct: pct, state: state,
      weakest: weakest, strongest: strongest,
      ascUsed: !!asc, rows: rows
    };
  }

  /* ── 4. 그림(판화풍 원소 기호) ───────────────────────────── */
  function glyphSVG(el, size) {
    var sz = size || 22, INK = '#C9B78A';
    var o = '<svg class="el-glyph" viewBox="0 0 24 24" width="' + sz + '" height="' + sz +
      '" aria-hidden="true" focusable="false" fill="none" stroke="' + INK + '" stroke-width="1.1" stroke-linejoin="round">';
    if (el === '불') {
      o += '<path d="M12 3 L21 19 H3 Z"/><path d="M12 8.5 L12 14" stroke-width=".8" opacity=".8"/>';
    } else if (el === '물') {
      o += '<path d="M12 21 L3 5 H21 Z"/><path d="M7 12 q2.5 -1.6 5 0 t5 0" stroke-width=".9"/>';
    } else if (el === '공기') {
      o += '<path d="M12 3 L21 19 H3 Z"/><path d="M5.5 11 H18.5" stroke-width=".9"/>';
    } else {
      o += '<path d="M12 21 L3 5 H21 Z"/><path d="M5.5 11 H18.5" stroke-width=".9"/>' +
        '<path d="M9 15.5 H15" stroke-width=".6" opacity=".75"/>';
    }
    return o + '</svg>';
  }

  /* ── 5. 말투 도우미 ─────────────────────────────────────── */
  function hasJong(word) {
    var c = (word || '').charCodeAt((word || '').length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
  function josa(word, withJong, noJong) { return hasJong(word) ? withJong : noJong; }
  var NUM_KO = ['영', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두', '열세', '열네', '열다섯'];
  function koNum(n) { return NUM_KO[n] || String(n); }
  /* 서수 — '첫 번째 · 두 번째 · 세 번째' */
  var ORD_KO = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'];
  function ordKo(n) { return (ORD_KO[n - 1] || String(n)) + ' 번째'; }
  function pctText(v) {
    var n = Math.round(v * 10) / 10;
    return (n % 1 === 0) ? String(n) : n.toFixed(1);
  }
  function won(n) { return S.won(n); }

  /* 연금술 화면 그림 (2026-12-04) — 이 경로 하나만 바꾸면 됩니다. */
  var ALCHEMY_ART = 'assets/img/luna-cut/alchemy-bench.jpg';
  var ALCHEMY_ALT = '마녀 루나가 작은 가마솥의 물약을 젓고, 다른 손에 빛나는 초록 물약병을 든 모습';

  /* ── 6. 무료 화면 조각 ───────────────────────────────────── */
  function barHTML(t) {
    var maxP = Math.max.apply(null, t.pct);
    var minW = Math.min(t.weights['불'], t.weights['물'], t.weights['공기'], t.weights['흙']);
    var cols = ELS.map(function (el, i) {
      var m = META[el], p = t.pct[i], w = t.weights[el];
      var h = Math.max(Math.round(p / maxP * 96), 8);
      /* 가장 얇은 원소가 둘 이상이면 둘 다 표시합니다. */
      return '<div class="el-col' + (w === minW ? ' weak' : '') + '">' +
        '<span class="el-pct">' + p + '<i>%</i></span>' +
        '<span class="el-track"><span class="el-fill" style="height:' + h + '%"></span></span>' +
        '<span class="el-g">' + glyphSVG(el) + '</span>' +
        '<span class="el-name">' + el + '</span>' +
        '<span class="el-short">' + m.short + '</span>' +
        '<span class="el-w">' + w + '점</span>' +
        '</div>';
    }).join('');
    var label = ELS.map(function (el, i) { return el + ' ' + t.pct[i] + '%'; }).join(', ');
    return '<div class="el-bars" role="img" aria-label="네 원소 비율 — ' + label + '">' + cols + '</div>';
  }

  /* 네 원소를 읽어 주는 두 문장 — 숫자 나열이 아니라 솔이 읽는 말로. */
  function readFree(t) {
    var SOLC = window.SOL;
    var order = ELS.slice().sort(function (a, b) { return t.weights[b] - t.weights[a]; });
    var count = order.map(function (k) { return k + ' ' + koNum(t.weights[k]); }).join(', ');
    var thick = t.strongest, thin = t.weakest;
    var tieThin = ELS.filter(function (k) { return k !== thin && t.weights[k] === t.weights[thin]; });
    var s1 = count + '이다. ' + thick + josa(thick, '이', '가') + ' 제일 두껍고 ' +
      thin + josa(thin, '이', '가') + ' 제일 얇다.';
    var thickLine = (SOLC && SOLC.EL_READ[thick]) ? SOLC.EL_READ[thick].thick : '';
    var thinLine = (SOLC && SOLC.EL_READ[thin]) ? SOLC.EL_READ[thin].thin : '';
    var s2 = thickLine + ' ' + thinLine;
    var s3 = tieThin.length
      ? (thin + josa(thin, '과', '와') + ' ' + tieThin.join('·') + josa(tieThin[tieThin.length - 1], '이', '가') + ' 나란히 얇다. 한쪽만 채우려 들지 마라.')
      : (thin + josa(thin, '은', '는') + ' 없어서가 아니다. 꺼내는 법을 아직 안 배운 재료다.');

    return '<div class="el-sec alc-read">' +
      '<p class="el-k">솔이 읽은 네 재료</p>' +
      '<h2 class="el-h2">' + thick + josa(thick, '이', '가') + ' 두껍고 ' + thin + josa(thin, '이', '가') + ' 얇다</h2>' +
      '<p class="el-p">' + S.esc(s1) + '</p>' +
      '<p class="el-p">' + S.esc(s2) + '</p>' +
      '<p class="el-p">' + S.esc(s3) + '</p>' +
      '<p class="el-note">점수는 태양·달·상승궁을 각 2점, 나머지 행성을 1점으로 센 값이다' +
        (t.ascUsed ? ' (합계 ' + t.total + '점).' : ' (출생시간을 몰라 상승궁은 빼고 10행성으로 셌다 · 합계 ' + t.total + '점).') +
      '</p></div>';
  }

  function ageLine(b) {
    var SOLC = window.SOL;
    if (!SOLC || !b) return '';
    var a = SOLC.ageOf(b);
    if (!a) return '';
    return '태어난 날부터 ' + SOLC.yearsText(a.years) + '. 토성 한 바퀴를 29년 6개월로 잡으면 ' +
      ordKo(a.turns + 1) + ' 바퀴를 ' + SOLC.yearsText(a.pos) + ' 지난 자리다.';
  }

  /* 대작업 단계 — 무료로 이름과 한 뜻까지 */
  function stageHTML(b) {
    var SOLC = window.SOL;
    if (!SOLC || !b) return '';
    var a = SOLC.ageOf(b);
    if (!a) return '';
    var s = a.stage;
    return '<div class="el-sec alc-stage">' +
      '<p class="el-k">대작업의 단계</p>' +
      '<h2 class="el-h2">' + S.esc(s.ko) + ' — ' + S.esc(s.short) + '</h2>' +
      '<p class="el-stage-tag"><span>' + S.esc(s.en) + '</span><span>' + S.esc(s.hanja) + '</span><span>' + S.esc(s.color) + '</span></p>' +
      '<p class="el-p">' + S.esc(s.one) + '</p>' +
      '<p class="el-note">' + S.esc(ageLine(b)) + '</p></div>';
  }

  /* 타고난 덕목 — 무료로 하나까지 */
  function virtueHTML(t) {
    var SOLC = window.SOL;
    if (!SOLC || !t) return '';
    var v = SOLC.virtueOf(t);
    if (!v) return '';
    return '<div class="el-sec alc-virtue">' +
      '<p class="el-k">타고난 덕목</p>' +
      '<h2 class="el-h2">' + S.esc(v.born.short) + ' — ' + S.esc(v.born.en) + '</h2>' +
      '<p class="el-p">' + S.esc(v.born.one) + '</p>' +
      '<p class="el-note">' + S.esc(t.strongest + josa(t.strongest, '이', '가') + ' 두꺼워서 붙은 덕목이다. 기를 덕목은 하나 더 있는데, 그건 본편에서 적었다.') + '</p></div>';
  }

  /* ── 7. 무료 경계 ──────────────────────────────────────────
     앞의 두 문장 뒤에서 끊고, 아래는 목차·분량만. 유료 본문은 여기에 싣지 않습니다. */
  var ALCHEMY_ID = 'alchemy';
  var LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#E2A88C" stroke-width="2"/><rect x="4.5" y="11" width="15" height="10" fill="none" stroke="#E2A88C" stroke-width="2"/></svg>';
  function priceOf() {
    var l = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === ALCHEMY_ID) return l[i].price;
    return 2900;
  }
  function paidOk() {
    if (!window.PAYWALL_ON) return true;
    return !!(window.PAYWALL && window.PAYWALL.has && window.PAYWALL.has(ALCHEMY_ID));
  }
  function buyHTML() {
    return '<button class="alc-buy" type="button" data-buy="' + ALCHEMY_ID + '">' +
      '<span class="alc-buy-tx"><b>연금술 단독 풀이</b>' +
      '<span>프리마 마테리아 · 삼원질 · 덕목 · 단계 · 조작법</span></span>' +
      '<em>' + won(priceOf()) + '원에 열기 ›</em></button>' +
      '<p class="alc-buy-note">한 번 결제로 끝까지 봅니다. 구독 아님. 결제 기록은 이 브라우저에만 남습니다.</p>';
  }

  function cutHTML(t, b) {
    var secs = paidSections(t, b);
    var nParas = 0, nChars = 0;
    secs.forEach(function (s) {
      nParas += s.paras.length;
      s.paras.forEach(function (p) { nChars += p.length; });
    });
    var toc = secs.map(function (s, i) {
      return '<li><span class="n">' + (i + 1) + '</span>' +
        '<span class="t">' + S.esc(s.t) + (s.sub ? '<em>' + S.esc(s.sub) + '</em>' : '') + '</span>' +
        '<span class="c">' + s.paras.length + '문장</span></li>';
    }).join('');
    var meta = secs.length + '항목 · ' + nParas + '문장 · 약 ' + (Math.round(nChars / 100) * 100) + '자';
    var line = [
      '여기까지다. 재료 넷을 세고, 단계 하나와 덕목 하나를 짚었다.',
      '이 아래는 재료를 하나씩 풀어야 한다. 볼 거면 보겠다고 해라.'
    ];
    /* flow.js 의 STARLIT_CUT 과 같은 모양입니다. 다만 이 방은 flow.js 가 다 읽히기 전에
       첫 화면을 그릴 수 있어(스크립트 순서), 같은 마크업을 여기에 한 벌 더 두었습니다. */
    return '<div class="op-cut op-lock" data-alc-lock>' +
      '<p class="op-cut-k">' + LOCK_SVG + '아래부터 유료</p>' +
      line.map(function (x) { return '<p class="op-cut-line">' + S.esc(x) + '</p>'; }).join('') +
      '<ol class="op-toc">' + toc + '</ol>' +
      '<p class="op-toc-meta">' + S.esc(meta) + '</p>' +
      '<p class="op-cut-foot">값은 ' + won(priceOf()) + '원이다. 한 번 결제로 끝까지 본다.</p>' +
      buyHTML() + '</div>';
  }

  /* ── 8. 유료 본문 (2,900원 단독) ─────────────────────────────
     결제 전에는 화면에 넣지 않습니다. 결제가 끝나면 그 자리에서 이 함수가 만듭니다.
     다섯 항목 모두 '계산 → 이게 네게는 이 뜻 → 그래서 어떻게 할지' 순서로 썼습니다. */
  function paidSections(t, b) {
    var SOLC = window.SOL;
    if (!SOLC || !t) return [];
    var thick = t.strongest, thin = t.weakest;
    var prima = SOLC.PRIMA[thick] || SOLC.PRIMA['흙'];
    var tri = SOLC.triaOf(t);
    var virt = SOLC.virtueOf(t);
    var age = SOLC.ageOf(b);
    var stage = age ? age.stage : SOLC.STAGE[1];
    var op = SOLC.OP[thin] || SOLC.OP['흙'];
    var secs = [];

    /* ① 프리마 마테리아 */
    secs.push({
      t: '프리마 마테리아 — 출발 물질',
      sub: '네가 이미 쥐고 있는 재료',
      paras: [
        prima.line,
        '차트를 세어 보면 ' + thick + josa(thick, '이', '가') + ' ' + t.weights[thick] + '점으로 제일 두껍다. ' +
          prima.meaning,
        '네게는 이 뜻이다. ' + prima.do,
        '연금술에서 출발 물질을 바꾸는 사람은 없다. 있는 재료로 시작해서, 없는 재료를 하나씩 빌려 오는 것이다. ' +
          thin + josa(thin, '은', '는') + ' 네게 없는 게 아니라, 아직 안 꺼낸 재료다. ' +
          '그 재료는 이 글의 마지막 항목에서 다시 나온다.'
      ]
    });

    /* ② 삼원질 */
    var triTop = SOLC.TRI[tri.top];
    var triAdvice = '두꺼운 쪽은 그냥 두고, 얇은 쪽에 시간을 떼어 주게. 얇은 쪽은 저절로 안 는다.';
    var triRead = {
      sulfur: '유황이 제일 두껍다. 의지가 먼저 나온다. 마음먹으면 서고, 서면 좀처럼 안 앉는다. 다만 유황만 두꺼우면 몸이 먼저 상한다. 태우는 일은 열을 쓰는 일이라서다.',
      mercury: '수은이 제일 두껍다. 이해가 빠르고 말이 잘 나온다. 남이 말하다 만 것을 먼저 알아듣는다. 그 대신 알면서 못 하는 일이 남는다.',
      salt: '소금이 제일 두껍다. 버티는 힘이 있다. 한번 자리를 잡으면 오래 간다. 그 대신 같은 자리에서 맴돈다.'
    }[tri.top];
    var triMin = Math.min(tri.sulfur, tri.mercury, tri.salt);
    var triThinList = [];
    if (tri.sulfur === triMin) triThinList.push('sulfur');
    if (tri.mercury === triMin) triThinList.push('mercury');
    if (tri.salt === triMin) triThinList.push('salt');
    var triThin = triThinList[0];
    var triFix = {
      sulfur: '유황이 가장 얇다. 의지가 없다는 말이 아니다. 정하는 데 남보다 시간이 걸린다는 말이다. 그래서 남이 정해 준 일은 잘하는데, 스스로 정한 일은 자주 흐지부지된다.',
      mercury: '수은이 가장 얇다. 머리가 나쁘다는 말이 아니다. 설명을 듣기 전에 몸이 먼저 나간다는 말이다. 그래서 해 놓고 나서 왜 했는지 모르는 일이 생긴다.',
      salt: '소금이 가장 얇다. 몸을 안 챙긴다는 말이 아니다. 해 놓은 것을 남기는 데 약하다는 말이다. 그래서 애쓴 일이 기록으로 안 남고, 남이 가져간다.'
    }[triThin];
    if (triThinList.length > 1) {
      triFix = SOLC.TRI[triThinList[0]].ko + josa(SOLC.TRI[triThinList[0]].ko, '과', '와') + ' ' +
        SOLC.TRI[triThinList[1]].ko + josa(SOLC.TRI[triThinList[1]].ko, '이', '가') + ' 나란히 얇다. ' +
        '한쪽만 붙들면 다른 쪽이 또 비어 버린다. 이번 주에는 둘 중 하나만 골라라.';
      triAdvice = '고른 하나에 시간을 떼어 주게. 둘 다 하려 들면 어느 쪽도 안 는다.';
    }
    secs.push({
      t: '삼원질 — 유황·수은·소금',
      sub: '의지 · 인식 · 몸',
      paras: [
        '유황이 ' + pctText(tri.sulfur) + '%, 수은이 ' + pctText(tri.mercury) + '%, 소금이 ' + pctText(tri.salt) + '%다. ' +
          '연금술은 사람을 셋으로 나눠 본다. ' + SOLC.TRI.sulfur.what + ' ' + SOLC.TRI.mercury.what + ' ' + SOLC.TRI.salt.what,
        triRead + ' 네게는 ' + triTop.ko + josa(triTop.ko, '이', '가') + ' 두껍다.',
        triFix + ' 그래서 네게 하는 말은 이거다. ' + triAdvice,
        SOLC.TRI.note
      ]
    });

    /* ③ 덕목 */
    secs.push({
      t: '덕목 — 타고난 것과 기를 것',
      sub: '알 것 · 의지할 것 · 감행할 것 · 침묵할 것',
      paras: [
        '덕목은 네 가지다. 알 것(To Know), 의지할 것(To Will), 감행할 것(To Dare), 침묵할 것(To Keep Silent). ' +
          '연금술은 이 넷을 사람이 원래 가진 힘으로 본다. 공기는 알 것에, 불은 의지할 것에, 물은 감행할 것에, 흙은 침묵할 것에 놓는다.',
        '타고난 덕목은 ' + virt.born.short + '(' + virt.born.en + ')' + josa(virt.born.short, '이다', '다') + '. ' + thick + josa(thick, '이', '가') + ' 두꺼워서 붙은 덕목이다. ' +
          virt.born.born,
        '기를 덕목은 ' + virt.grow.short + '(' + virt.grow.en + ')' + josa(virt.grow.short, '이다', '다') + '. ' + thin + josa(thin, '이', '가') + ' 얇아서다. ' +
          virt.grow.grow,
        '네게는 이렇게 하라는 말이다. 타고난 쪽은 그냥 써도 된다. 문제는 기를 쪽이다. 안 쓰면 그 자리가 굳는다. ' +
          '굳은 자리는 나중에 병이 아니라 습관으로 온다. 하루 한 번, 억지로라도 그 덕목을 꺼내 보게.'
      ]
    });

    /* ④ 대작업 단계 */
    secs.push({
      t: '대작업의 단계 — ' + stage.ko,
      sub: '검게 · 희게 · 노랗게 · 붉게',
      paras: [
        '지금은 ' + stage.ko + '(' + stage.en + ')다. ' + stage.what,
        (age ? '태어난 날부터 ' + SOLC.yearsText(age.years) + '. 토성 한 바퀴를 29년 6개월로 잡으면 ' +
          ordKo(age.turns + 1) + ' 바퀴를 ' + SOLC.yearsText(age.pos) + ' 지난 자리다. ' : '') +
          '연금술은 사람의 일을 이 한 바퀴 위에 놓고 본다. 한 바퀴를 돌 때마다 앞의 것이 부서지고, 부서진 것으로 다시 빚는다. 어느 칸에 있느냐가 하는 일의 종류를 정한다.',
        stage.ask,
        '그래서 네게는 이 말을 남긴다. ' + stage.do,
        '단계는 오르는 계단이 아니다. 돌아가는 바퀴다. 루베도에서 굳힌 것이 다음 바퀴에서 다시 부서진다. 그래서 지금 부서지는 것이 있다면, 그것도 순서 안에 있는 일이다.'
      ]
    });

    /* ⑤ 조작법 */
    secs.push({
      t: '조작법 — ' + op.ko,
      sub: op.sub + ' · 한 가지만',
      paras: [
        '조작은 하나만 골랐다. ' + op.ko + '(' + op.en + ')다. ' + thin + josa(thin, '이', '가') + ' 얇아서 골랐다. ' +
          '모자란 재료는 그 재료의 일을 시켜서 채운다.',
        op.lab,
        op.you,
        '네가 할 일은 이거다 — ' + op.act,
        '여기까지다. 재료 하나, 셋으로 나눈 값, 덕목 둘, 단계 하나, 조작 하나. 값을 냈다고 네가 달라지는 건 아니다. ' +
          '이번 주에 한 가지만 해 보게. 다음에 또 오면 그때 다시 재겠다.'
      ]
    });

    return secs;
  }

  /* intro 를 참으로 주면 '연금술이란'(일곱 단계 설명)을 뒤에 붙입니다.
     종합 리포트(29,900)는 이 설명을 함께 싣고, 2,900 단독 상품은 다섯 항목만 싣습니다. */
  function paidHTML(t, b, intro) {
    var secs = paidSections(t, b);
    if (!secs.length) return '';
    var body = secs.map(function (s, i) {
      return '<section class="plus-sec"><h2><i>' + (i + 1) + '</i>' + S.esc(s.t) + '</h2>' +
        s.paras.map(function (p, j) {
          return '<p class="p' + (j === 0 ? ' lead' : '') + '">' + S.esc(p) + '</p>';
        }).join('') + '</section>';
    }).join('');
    return '<p class="op-paid-k">전문 · 솔의 풀이</p>' +
      '<p class="op-opened">결제한 본편이 열렸습니다</p>' + body +
      (intro ? alchemyIntroHTML() : '');
  }

  /* ── 9. '연금술이란' — 일곱 단계 설명부 ─────────────────────
     용어 고정: Calcination = 하소(소전). Nigredo(흑화)와 다른 단계로 적습니다. */
  var STEPS7 = [
    { ko: '하소(소전)', en: 'Calcinatio', mean: '하소는 굳은 걸 태워 부수는 단계다. 오래 버티느라 단단해진 습관을 한 번 부숴 보는 자리다.', see: '버티느라 굳어 버린 습관 하나 — 흙과 토성의 자리에서 본다.' },
    { ko: '용해', en: 'Solutio', mean: '부스러진 것이 물에 풀리듯 감정으로 흘러나오는 단계다. 참아 둔 것이 말보다 먼저 새어 나오는 자리다.', see: '말로 하지 못한 감정 — 달과 물의 자리에서 본다.' },
    { ko: '분리', en: 'Separatio', mean: '섞여 있던 것에서 내 것과 아닌 것을 갈라내는 단계다. 미안함과 책임을 나눠 보는 자리다.', see: '사람과 일에서 어디까지가 내 몫인지 — 수성과 공기의 자리에서 본다.' },
    { ko: '결합', en: 'Coniunctio', mean: '갈라졌던 둘이 다시 짝을 찾는 단계다. 혼자 하던 일을 둘이 나눠 보는 자리다.', see: '관계에서 다시 맞춰 보는 지점 — 금성의 자리에서 본다.' },
    { ko: '발효', en: 'Fermentatio', mean: '익으면서 냄새가 나고, 숨어 있던 것이 드러나는 단계다. 참아 둔 말이 밖으로 나오는 자리다.', see: '오래 미뤄 둔 것이 표면으로 올라오는 자리 — 목성의 자리에서 본다.' },
    { ko: '증류', en: 'Distillatio', mean: '여러 것 중에서 순수한 것만 따라 올려 남기는 단계다. 벌여 둔 일을 하나로 좁히는 자리다.', see: '벌여 둔 일 가운데 실제로 남길 하나 — 태양의 자리에서 본다.' },
    { ko: '응고', en: 'Coagulatio', mean: '다시 단단해져 손에 잡히는 형태가 되는 단계다. 말이 아니라 결과로 남는 자리다.', see: '말이 아니라 결과로 남았는지 — 상승궁의 자리에서 본다.' }
  ];

  function alchemyIntroHTML() {
    var rows = STEPS7.map(function (s, i) {
      return '<tr><td class="n"><span class="al-n">' + (i + 1) + ' · ' + S.esc(s.ko) + '</span>' +
        '<span class="al-en">' + S.esc(s.en) + '</span></td>' +
        '<td><span class="al-mean">' + S.esc(s.mean) + '</span>' +
        '<span class="al-see">우리가 보는 것 — ' + S.esc(s.see) + '</span></td></tr>';
    }).join('');
    return '<div class="el-sec al-sec" id="alchemy">' +
      '<div class="al-body">' +
      '<p class="el-k">연금술이란</p>' +
      '<h2 class="el-h2">납을 금으로 바꾸는 이야기가 아니다</h2>' +
      '<p class="el-p">연금술이라고 하면 납을 금으로 바꾸는 이야기가 먼저 떠오를 거다. 내가 차트를 읽을 때 쓰는 연금술은 그쪽이 아니다. 오래된 연금술 문헌은 사실 무언가가 다른 무언가로 바뀌는 과정을 적어 둔 기록이었고, 그 과정을 적은 말들이 사람이 변하는 모습과 꽤 닮아 있었다.</p>' +
      '<p class="el-p">내가 보는 방식은 이렇다. 사람에게도 재료가 있고, 그 재료가 한 번에 바뀌지는 않는다. 굳어 있던 것이 부스러지고(하소), 그것이 풀리고(용해), 섞여 있던 것이 갈라지고(분리), 다시 짝을 찾고(결합), 익어서 드러나고(발효), 남길 것만 올라가고(증류), 마지막에 다시 단단해진다(응고). 이 일곱 단계가 한꺼번에 오지 않고, 사람마다 머무는 자리가 다르다.</p>' +
      '<p class="el-p">그래서 나는 우울하다, 의욕이 없다 같은 말을 먼저 쓰지 않는다. 그건 내가 판단할 일이 아니고, 연금술의 비유도 진단이나 진료를 대신하지 않는다. 대신 무엇이 아직 굳어 있는지, 무엇이 막 풀리기 시작했는지를 차트의 원소와 행성으로 짚어 본다.</p>' +
      '<p class="el-p">원소는 그 재료의 성질이다. 불은 밀어붙이는 힘, 물은 스며드는 감정, 공기는 헤아리는 생각, 흙은 붙잡아 두는 형태다. 어느 하나가 적다고 모자란 사람이 아니다. 지금 그 재료를 덜 꺼내 쓰고 있다는 뜻이고, 바뀌는 과정에서는 그 자리가 먼저 손을 뻗는 경우가 많다.</p>' +
      '<p class="el-p">용어는 하나로 맞춰 두었다. 첫 단계는 <b>하소(Calcination, 소전)</b>이고, <b>흑화(Nigredo)</b>와는 다른 단계다. 국내 글에서 이 둘을 섞어 적은 경우가 있는데, 내 글에서는 구분해서 쓴다.</p>' +
      '<table class="al-table"><caption class="al-cap">일곱 단계 — 하소에서 응고까지</caption>' +
      '<thead><tr><th scope="col">단계</th><th scope="col">뜻 · 우리가 보는 것</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="el-note">일곱 단계는 연금술의 조작 이름이다. 대작업의 네 단계(니그레도·알베도·시트리니타스·루베도)와는 다른 층이다. 그쪽은 사람의 일이 어느 자리에 있는지를 본다.</p>' +
      '</div></div>';
  }

  /* ── 10. 원소 궁합 (점수 무료 · 해설 2,900원) ──────────────── */
  var KEY_PARTNER = 'starlit.elements.partner';
  var LOVE_ID = 'elements-love';
  function pairBirth() {
    try { var v = JSON.parse(localStorage.getItem(KEY_PARTNER) || 'null'); return (v && v.y) ? v : null; }
    catch (e) { return null; }
  }
  function savePair(b) { try { localStorage.setItem(KEY_PARTNER, JSON.stringify(b)); } catch (e) {} }
  function pairScore(a, b) {
    var s = 0;
    ELS.forEach(function (el) { s += Math.min(a.pct[ELS.indexOf(el)], b.pct[ELS.indexOf(el)]); });
    return Math.max(0, Math.min(100, Math.round(s)));
  }
  function loveBand(score) {
    if (score >= 75) return '같은 재료를 많이 함께 쓰는 사이예요';
    if (score >= 50) return '겹치는 자리와 비는 자리가 반반이에요';
    return '서로 다른 재료가 많아, 채워 주는 자리가 뚜렷해요';
  }
  function lovePrice() {
    var l = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === LOVE_ID) return l[i].price;
    return 0;
  }
  function loveLines(a, b, score) {
    var sa = a.strongest, sb = b.strongest, pa = a.weakest, pb = b.weakest;
    var out = [];
    out.push('두 사람의 원소를 겹쳐 보면 ' + score + '점이에요. 같은 재료를 얼마나 함께 쓰고 있는지를 보는 숫자라, 높다고 더 좋은 사이도 낮다고 나쁜 사이도 아니에요.');
    out.push('가장 두꺼운 쪽은 ' + sa + josa(sa, '과', '와') + ' ' + sb + josa(sb, '이에요', '예요') +
      '. 이 자리에서는 서로 설명을 덜 해도 통해요. 같은 방식으로 밀어붙이거나 같은 방식으로 물러서는 때가 많아요.');
    out.push('가장 얇은 쪽은 ' + pa + josa(pa, '과', '와') + ' ' + pb + josa(pb, '이에요', '예요') +
      '. 두 사람이 함께 비어 있는 자리라, 그 자리가 필요한 순간에 서로를 탓하기 쉬워요. 한 사람이 대신 채우려 하기보다, 그 자리가 비어 있다는 걸 먼저 말해 두는 쪽이 나아요.');
    out.push(pa === pb
      ? '두 사람 모두 ' + pa + josa(pa, '이', '가') + ' 얇아요. 같은 곳이 비어 있으니 그 자리를 같이 채우는 일을 하나 정해 두면 훨씬 편해져요.'
      : '두 사람의 빈자리가 서로 달라요 — 한 사람의 ' + pa + josa(pa, '은', '는') + ' 다른 사람의 ' + pb +
        ' 쪽에서 채워질 수 있어요. 다만 늘 한쪽이 채우려 들면 지치니, 번갈아 맡아 보세요.');
    out.push('오늘 할 한 가지 — 두 사람이 함께 쓰는 원소 하나를 골라, 이번 주에 그 원소로 하는 일을 하나 정해 보세요.');
    return out;
  }
  function loveHTML(t) {
    var head = '<div class="el-sec el-love" id="elements-love">' +
      '<p class="el-k">원소 궁합</p>' +
      '<h2 class="el-h2">두 사람의 원소를 겹쳐 보기</h2>';
    var pb = pairBirth();
    if (!pb) {
      return head +
        '<p class="el-p">상대의 생년월일을 넣으면 두 사람의 원소 비율을 겹쳐 봅니다. 점수는 무료이고, 해설은 본편에서 이어집니다.</p>' +
        '<div class="op-form el-love-form"><p class="op-form-k">상대 생년월일</p>' +
        S.birthFormHTML({ value: {}, submit: '원소 궁합 보기' }) + '</div>' +
        '<p class="el-note">상대의 생년월일은 이 브라우저에만 저장되고 서버로 보내지 않아요.</p></div>';
    }
    var ch = S.chartOf(pb), pt = ch ? tally(ch) : null;
    if (!pt) {
      return head + '<p class="el-warn">상대의 출생 정보로 차트를 계산하지 못했어요. 날짜를 다시 확인해 주세요.</p>' +
        '<button class="el-rebirth" type="button" data-el-partner-reset>다시 넣기</button></div>';
    }
    var score = pairScore(t, pt);
    var lines = loveLines(t, pt, score);
    var paidOn = !!window.PAYWALL_ON;
    var bought = paidOn && window.PAYWALL && window.PAYWALL.has && window.PAYWALL.has(LOVE_ID);
    var open = !paidOn || !!bought;
    var price = lovePrice();
    return head +
      '<p class="el-p">' + S.esc(lines[0]) + '</p>' +
      '<div class="el-love-score"><b>' + score + '</b><i>점</i><span>' + S.esc(loveBand(score)) + '</span></div>' +
      (open
        ? '<div class="el-love-full">' + lines.slice(1).map(function (x) { return '<p class="el-p">' + S.esc(x) + '</p>'; }).join('') + '</div>' +
          (paidOn ? '' : '<p class="el-note">해설은 본편 ' + won(price) + '원 항목이에요. 지금은 결제 전이라 그대로 열어 두었습니다.</p>')
        : '<div class="el-love-lock"><p class="el-k">여기부터 본편</p>' +
          '<p class="el-p">두 사람이 함께 비어 있는 원소, 서로 채워 주는 방식, 오늘 할 한 가지 — 세 문단이 이어집니다.</p>' +
          '<button class="el-bridge" type="button" data-buy="' + LOVE_ID + '"><span><b>원소 궁합 해설 열기</b>' +
          '<span>' + won(price) + '원 · 한 번 결제로 끝까지</span></span><em>열기 ›</em></button></div>') +
      '<button class="el-rebirth el-love-again" type="button" data-el-partner-reset>상대 바꾸기</button>' +
      '</div>';
  }

  /* ── 11. 공유 카드 ──────────────────────────────────────── */
  function shareData(t) {
    var el = t.weakest, idx = ELS.indexOf(el);
    var si = ELS.indexOf(t.strongest);
    var a = window.SOL && window.SOL.ageOf(S.birth());
    return {
      kind: '연금술 단독 풀이',
      title: '나의 네 원소',
      sub: '가장 두꺼운 쪽은 ' + t.strongest + ' ' + pctText(t.pct[si]) +
        '% · 가장 얇은 쪽은 ' + el + ' ' + pctText(t.pct[idx]) + '%' +
        (a ? ' · ' + a.stage.ko : ''),
      ratios: ELS.map(function (e, i) { return { ko: e, pct: t.pct[i] }; }),
      weak: { ko: el, pct: t.pct[idx], line: (LINES[el] && LINES[el][t.state[el]] || [''])[0] },
      strongKo: t.strongest, strongPct: t.pct[si],
      art: 'assets/img/witch-alchemist.webp',
      fileTag: '연금술-단독-풀이',
      link: (window.PROMO ? window.PROMO.link('s/elements.html') : '')
    };
  }
  function shareBtnHTML() {
    if (!window.PROMO) return '';
    return '<button class="el-share" type="button" data-elements-share><i>↗</i>이 결과 공유 카드로 남기기</button>';
  }

  /* ── 12. 진단 화면 ───────────────────────────────────────── */
  function noticeHTML() {
    return '<div class="st-notice" style="margin-top:22px">' +
      '<span>오락과 자기 이해를 위한 참고이며, 의학적·법적·재무적 조언이 아니에요.</span>' +
      '<span>원소 해석은 사람을 규정하지 않아요. 결정은 당신의 몫이에요.</span>' +
      '<span>생년월일·출생시간은 이 브라우저에만 저장되고 서버로는 전송되지 않아요.</span></div>';
  }

  function formHTML(msg) {
    return '<div class="op-page">' +
      '<p class="el-p">생년월일부터 대라. 원소는 출생차트에서 나온다. 시각을 알면 상승궁까지 세고, 모르면 정오로 본다.</p>' +
      '<p class="el-p">점성술의 방에서 이미 넣어 두었다면 그대로 쓴다. 다시 넣지 않아도 된다.</p>' +
      '<div class="op-form" style="margin-top:14px"><p class="op-form-k">생년월일 한 번만</p>' +
      (msg ? '<p class="el-warn">' + S.esc(msg) + '</p>' : '') +
      '<p class="lead">시간과 도시는 모르면 그대로 두라 — 그때는 낮 12시·서울로 본다. 한 번 넣으면 이 브라우저에만 저장된다.</p>' +
      S.birthFormHTML({ value: S.birth() || {}, submit: '솔에게 맡기기' }) + '</div>' +
      '</div>' + noticeHTML();
  }

  function resultHTML(b, t) {
    var paid = paidOk();
    return '<img class="el-art" src="' + ALCHEMY_ART + '" width="319" height="480" ' +
      'alt="' + S.esc(ALCHEMY_ALT) + '" decoding="async">' +
      '<p class="el-lead">솔이 보는 것. ' + S.esc(b.y + '.' + S.pad(b.m) + '.' + S.pad(b.d) +
      (b.unknown ? ' · 시각 모름' : ' · ' + S.pad(b.h) + ':' + S.pad(b.mi)) +
      (b.city ? ' · ' + b.city : '')) +
      ' — 네 출생차트를 네 원소로 나눠 봤다.</p>' +
      barHTML(t) +
      shareBtnHTML() +
      readFree(t) +
      stageHTML(b) +
      virtueHTML(t) +
      (paid
        ? '<div class="alc-paid op-paid" data-alc-paid>' + paidHTML(t, b) + '</div>'
        : cutHTML(t, b)) +
      loveHTML(t) +
      '<div class="alc-back"><a href="#/chart">← 점성술의 방에서 본 차트로</a></div>' +
      '<button class="el-rebirth" type="button" data-el-rebirth>생년월일 바꿔서 다시 보기</button>';
  }

  /* ── 13. flow.js 연결 ─────────────────────────────────────── */
  var rebuildFn = null, forceForm = false;

  function make() {
    var b = S.birth();
    if (!b || forceForm) {
      return [{
        id: 'page', k: '연금술', t: '연금술의 방', hideNext: true,
        html: formHTML(''),
        wire: function (host) {
          S.wireBirthForm(host, function () { forceForm = false; if (rebuildFn) rebuildFn(); });
        }
      }];
    }
    var ch = S.chartOf(b);
    var t = ch ? tally(ch) : null;
    if (!t) {
      return [{
        id: 'page', k: '연금술', t: '연금술의 방', hideNext: true,
        html: (window.FRAME ? window.FRAME.bar({ birth: b }) : '') + formHTML('출생 정보로 차트를 계산하지 못했어요. 생년월일을 다시 확인해 주세요.'),
        wire: function (host) {
          S.wireBirthForm(host, function () { if (rebuildFn) rebuildFn(); });
        }
      }];
    }
    var fctx = { birth: b, chart: ch };
    var fr = window.FRAME;
    return [{
      id: 'page', k: '연금술', t: '연금술의 방', hideNext: true,
      html: '<div class="op-page">' + (fr ? fr.bar(fctx) : '') + resultHTML(b, t) +
        (fr ? fr.basis(fctx) : '') + noticeHTML(),
      wire: function (host) {
        var rb = host.querySelector('[data-el-rebirth]');
        if (rb) rb.addEventListener('click', function () { forceForm = true; if (rebuildFn) rebuildFn(); });
        var sb = host.querySelector('[data-elements-share]');
        if (sb) sb.addEventListener('click', function () { if (window.PROMO) window.PROMO.open(shareData(t)); });
        /* 원소 궁합 — 상대 생년월일은 따로(KEY_PARTNER) 저장하고, 내 생년월일은 그대로 둡니다. */
        var lv = host.querySelector('.el-love-form');
        if (lv) {
          var mineBirth = S.birth();
          S.wireBirthForm(lv, function (nb) {
            var you = nb || S.birth();
            if (you) savePair(you);
            if (mineBirth) S.saveBirth(mineBirth);
            if (rebuildFn) rebuildFn();
            setTimeout(function () {
              var box = document.getElementById('elements-love');
              if (!box) return;
              var y = box.getBoundingClientRect().top + (window.pageYOffset || 0) - 52;
              try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
            }, 120);
          });
        }
        var pr = host.querySelector('[data-el-partner-reset]');
        if (pr) pr.addEventListener('click', function () {
          try { localStorage.removeItem(KEY_PARTNER); } catch (e) {}
          if (rebuildFn) rebuildFn();
        });
        /* 결제 뒤 — 잠금 상자를 본문으로 갈아 끼웁니다 (flow.js 의 starlit:unlock 이 이 함수를 부릅니다) */
        host.__opUnlock = function () {
          if (!paidOk()) return;
          var lock = host.querySelector('[data-alc-lock]');
          if (!lock) {
            if (!host.querySelector('[data-alc-paid]')) rebuildFn && rebuildFn();
            return;
          }
          var bb = S.birth(); if (!bb) return;
          var cc = S.chartOf(bb); var tt = cc ? tally(cc) : null;
          if (!tt) return;
          var d = document.createElement('div');
          d.className = 'alc-paid op-paid';
          d.setAttribute('data-alc-paid', '');
          d.innerHTML = paidHTML(tt, bb);
          lock.parentNode.replaceChild(d, lock);
          var y = d.getBoundingClientRect().top + (window.pageYOffset || 0) - 54;
          try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
        };
      }
    }];
  }

  window.ELEMENTS = {
    entryHTML: function () {
      return '<div class="st-freeline">' +
        '<p class="fl-k">무료로 보기</p>' +
        '<button class="el-entry" type="button" data-axis="elements">' +
          '<span class="ee-top">' +
            '<span class="ee-marks">' + ELS.map(function (e) { return glyphSVG(e, 15); }).join('') + '</span>' +
            '<b>연금술 — 네 재료와 단계</b>' +
            '<em class="ee-go">열기 ›</em>' +
          '</span>' +
          '<span class="ee-sub">원소 비율 · 대작업 단계 · 타고난 덕목까지</span>' +
        '</button></div>';
    },
    steps: function (rebuild) { rebuildFn = rebuild || rebuildFn; return make; },
    paidHTML: paidHTML,
    paidSections: paidSections,
    alchemyIntroHTML: alchemyIntroHTML,
    /* 검증용 — 콘솔에서 계산값만 확인할 때 씁니다. 화면은 이 값을 쓰지 않습니다. */
    tally: function (birth) {
      var bb = birth || S.birth();
      var ch = bb ? S.chartOf(bb) : null;
      return ch ? tally(ch) : null;
    },
    STEPS7: STEPS7, LINES: LINES, META: META, WEIGHT: WEIGHT,
    ALCHEMY_ID: ALCHEMY_ID
  };
}());
