/* 별빛서재 · 연금술의 방 (2026-12-11 v3 · 솔의 단독 풀이 · 리포트형)
   ─────────────────────────────────────────────────────────────
   출생차트(engine/astro.js)의 행성 황경 → 12궁 → 네 원소 집계.
   새 데이터도 외부 라이브러리도 쓰지 않습니다. 이미 계산된 sign에서만 나옵니다.

   이 파일이 맡는 것
     ① 계산(원소 집계·퍼센트)과 대작업 단계·덕목 (js/content-alchemy.js 의 글)
     ② 무료 화면 — 방 이름 · 이번 회차 제목 · 도식(사원소 막대·대작업 눈금) · 해설 두 줄
     ③ 무료/유료 경계 — 해설 두 문장에서 코드로 자르고, 그 아래는 결제 안내
     ④ 유료 본문 — 2,900원 단독. 골격은 네 방 공통(본문 → 오늘 해 볼 한 가지 → 다음에 볼 것)
     ⑤ 결과 하단 — 초보자용 용어 설명 세 줄, 그 아래 출처 한 줄
     ⑥ 대문 '무료로 보기' 줄 한 칸 (entryHTML)

   정본: work/guides/별빛서재-문지기-말투-정본-20261211.md
     · 솔 — 퉁명스런 노인 반말. 느리고 무게 있게. 한 문장 10~35자, 세 문장을 넘기지 않음.
     · 칭찬하지 않고 단정하지 않음. 과정과 재료로 말함. 위로·설교·확신 금지.
     · 원소 수치는 변하지 않음 — 단계·이행·남긴 문장으로만 쌓음.
     · 무료는 정확히 두 줄(문장 단위), 그 아래 결제 안내.

   궁합(두 사람)은 이 방에서 뺐습니다 — 점성술의 방과 겹칩니다(2026-12-07 지시).
   그래서 love* 함수는 남겨 두되 화면에서 부르지 않습니다.

   붙는 곳: js/flow.js 의 builderOf('elements') · makeFull() 의 paidHTML() 호출.
   결제는 js/flow.js 의 openBuy( data-buy )와 js/paywall.js 의 결제 시트를 그대로 쓰고,
   결제가 끝나면 이 파일이 잠금 상자를 유료 본문으로 갈아 끼웁니다(host.__opUnlock).
*/(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  /* ── 1. 가중치 ────────────────────────────────────────────────
      · 태양·달 = 2점. 고전 점성술에서 이 둘만 '광명체'로 따로 부릅니다.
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
    '불': { en: 'Fire', short: '밀어붙이는 힘', domain: '의욕과 일' },
    '물': { en: 'Water', short: '스며드는 감정', domain: '감정과 관계' },
    '공기': { en: 'Air', short: '헤아리는 생각', domain: '생각과 말' },
    '흙': { en: 'Earth', short: '붙잡아 두는 형태', domain: '생활과 돈' }
  };

  /* ── 2. 예전 진단 문장 36개 ──────────────────────────────────
     이 방 화면에서는 더 이상 쓰지 않습니다(2026-12-11 v3 — 솔의 반말로 교체).
     인장(js/seals.js)이 '부족한 원소' 해설에 그대로 쓰고 있어 지우지 않았습니다. */
  var LINES = {
    '불': {
      low: ['불이 적게 잡혔어요. 시작을 미루고 조건을 더 따지는 쪽으로 기울어 있기 쉬워요.',
        '"준비가 되면 하자"며 미뤄 둔 일이 여기서 나와요. 준비는 끝나지 않으니까요.',
        '오늘은 잘 고르는 대신 하나를 먼저 시작해 보세요. 크게 아니어도 괜찮아요.'],
      mid: ['불은 고르게 쓰고 있어요. 밀어붙일 때와 멈출 때가 나뉘어 있죠.',
        '결정이 늦지도 빠르지도 않아서, 함께 일하는 사람이 속도를 가늠하기 쉬워요.',
        '다만 몸이 지칠 때 이 균형이 먼저 흔들려요. 잠을 줄이는 날이 신호예요.'],
      high: ['불이 많아요. 시작이 빠르고 말이 앞서는 자리죠.',
        '끝까지 끌고 가는 힘은 다른 원소가 받쳐 줘요. 지금은 그쪽이 얇죠.',
        '오늘은 하나를 끝내는 데까지 시간을 붙여 보세요. 새로 벌이는 일은 내일도 돼요.']
    },
    '물': {
      low: ['물이 적게 잡혔어요. 감정을 정리하기 전에 결론부터 내는 쪽이에요.',
        '"괜찮아"라고 말해 놓고 나중에 혼자 지치는 일이 여기서 생겨요.',
        '오늘은 누군가에게 한 문장만 더 물어보세요. "그때 어땠어?" 한마디면 충분해요.'],
      mid: ['물은 고르게 있어요. 감정을 느끼되 오래 머물지는 않는 편이죠.',
        '속마음을 말로 옮기는 데 큰 저항이 없어서, 가까운 사람이 곁에 오래 남아요.',
        '대신 남의 감정까지 함께 떠안는 순간이 있어요. 그건 물이 아니라 습관이에요.'],
      high: ['물이 많아요. 분위기를 먼저 읽고, 사람의 기분이 오래 남는 자리죠.',
        '공감이 깊은 만큼 결정이 늦어지고, 같은 장면을 오래 되짚어요.',
        '오늘은 느낀 것을 한 줄로 적어 두고 닫아 보세요. 머리 안에서 세 번 돌리는 것보다 나아요.']
    },
    '공기': {
      low: ['공기가 적게 잡혔어요. 설명보다 몸으로 먼저 움직이는 쪽이에요.',
        '생각을 말로 꺼내기 전에 결론이 나 버려서, 상대가 따라오지 못하는 일이 있어요.',
        '오늘은 이유를 한 줄만 붙여서 말해 보세요. 그 한 줄이 오해를 줄여요.'],
      mid: ['공기는 고르게 있어요. 생각을 말로 옮기는 데 무리가 없죠.',
        '거리를 두고 보는 힘이 있어서, 감정이 올라온 자리에서도 한 걸음 물러설 수 있어요.',
        '다만 설명이 길어지면 결론이 흐려져요. 세 문장 안에서 끊어 보세요.'],
      high: ['공기가 많아요. 생각이 말보다 빨라서, 아직 정하지 않은 것도 정리된 것처럼 말하게 되죠.',
        '머리로는 다 이해했는데 몸이 따라오지 않는 날이 여기서 와요.',
        '오늘은 생각을 하나만 고르고, 그 하나만 실제로 해 보세요.']
    },
    '흙': {
      low: ['흙이 적게 잡혔어요. 계획은 세우지만 손에 잡히는 형태로 남기는 일이 적어요.',
        '돈·시간·몸의 관리가 뒤로 밀리는 자리예요. 급하지 않아서 계속 미루게 되죠.',
        '오늘은 눈에 보이는 하나를 남겨 보세요. 정리한 서랍, 적어 둔 지출 한 줄이면 돼요.'],
      mid: ['흙은 고르게 있어요. 해야 할 일을 순서대로 처리하는 힘이 있죠.',
        '약속을 지키는 쪽이라 사람이 일을 맡겨요.',
        '대신 익숙한 방식에서 벗어나는 데 시간이 걸려요. 새 방법은 작게 시험해 보세요.'],
      high: ['흙이 많아요. 안전한 쪽을 먼저 고르고, 확인되지 않은 일은 시작하지 않는 편이에요.',
        '그래서 크게 잃지 않지만, 기회가 왔을 때 손이 늦게 나가요.',
        '오늘은 잘못돼도 작게 끝나는 시도 하나를 정해 두세요.']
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
  function pctText(v) {
    var n = Math.round(v * 10) / 10;
    return (n % 1 === 0) ? String(n) : n.toFixed(1);
  }
  function won(n) { return S.won(n); }

  /* 방 그림 — 솔의 기존 원본(static/rooms/alchemy.jpg)을 그대로 씁니다.
     새로 그리지 않습니다. 이 경로 하나만 바꾸면 됩니다. */
  var ALCHEMY_ART = 'static/rooms/alchemy.jpg';
  var ALCHEMY_ALT = '은회색 수염의 솔이 놋쇠 증류기와 약병이 늘어선 작업대 앞에서 플라스크를 들고 서 있다';

  /* ── 6. 도식 ─────────────────────────────────────────────── */

  /* 사원소 가로 막대 — 값과 점수를 함께 보여 줍니다. */
  function hbarsHTML(t) {
    var maxP = Math.max.apply(null, t.pct);
    var rows = ELS.map(function (el, i) {
      var p = t.pct[i], w = t.weights[el];
      var width = Math.max(6, Math.round(p / maxP * 100));
      var weak = (w === Math.min.apply(null, ELS.map(function (k) { return t.weights[k]; })));
      return '<div class="hb' + (weak ? ' weak' : '') + '">' +
        '<span class="hb-n">' + glyphSVG(el, 14) + '<b>' + el + '</b></span>' +
        '<span class="hb-track"><span class="hb-fill" style="width:' + width + '%"></span></span>' +
        '<span class="hb-v">' + pctText(p) + '<i>%</i><em>' + w + '점</em></span>' +
        '</div>';
    }).join('');
    var label = ELS.map(function (el, i) { return el + ' ' + pctText(t.pct[i]) + '%'; }).join(', ');
    return '<div class="hbars" role="img" aria-label="사원소 비율 — ' + label + '">' + rows + '</div>';
  }

  /* 대작업 네 칸 눈금 — 지금 자리에 표시를 둡니다. */
  function gaugeHTML(stage) {
    var idx = 0;
    (window.SOL ? window.SOL.STAGE : []).forEach(function (s, i) { if (s.key === stage.key) idx = i; });
    var cells = (window.SOL ? window.SOL.STAGE : []).map(function (s, i) {
      return '<li class="au-cell' + (i === idx ? ' on' : '') + (i < idx ? ' past' : '') + '">' +
        '<span class="au-dot" aria-hidden="true"></span>' +
        '<b>' + S.esc(s.ko) + '</b>' +
        '<span class="au-c">' + S.esc(s.color) + '</span></li>';
    }).join('');
    return '<ol class="au-gauge" aria-label="대작업 네 단계 — 지금은 ' + S.esc(stage.ko) + '">' + cells + '</ol>';
  }

  /* 삼원질 가로 막대 — 셋을 한 줄에 놓고 제일 두꺼운 칸을 금빛으로. */
  function tribarsHTML(tri) {
    var order = [
      { key: 'sulfur', ko: '유황', sub: '의지' },
      { key: 'mercury', ko: '수은', sub: '인식' },
      { key: 'salt', ko: '소금', sub: '몸' }
    ];
    var rows = order.map(function (o) {
      var v = tri[o.key];
      var top = (tri.top === o.key);
      return '<div class="hb tb' + (top ? ' top' : '') + '">' +
        '<span class="hb-n"><b>' + o.ko + '</b><i>' + o.sub + '</i></span>' +
        '<span class="hb-track"><span class="hb-fill" style="width:' + Math.max(5, Math.round(v)) + '%"></span></span>' +
        '<span class="hb-v">' + pctText(v) + '<i>%</i></span></div>';
    }).join('');
    return '<div class="hbars">' + rows + '</div>';
  }

  /* 출발 재료 카드 — 제일 두꺼운 원소 한 칸. */
  function primacardHTML(t) {
    var el = t.strongest;
    return '<div class="pri">' +
      '<span class="pri-g">' + glyphSVG(el, 34) + '</span>' +
      '<div class="pri-tx"><p class="pri-k">제일 두꺼운 재료</p>' +
      '<b>' + el + ' <em>' + META[el].en + '</em></b>' +
      '<span class="pri-s">' + pctText(t.pct[ELS.indexOf(el)]) + '% · ' + t.weights[el] + '점</span></div>' +
      '</div>';
  }

  /* 덕목 두 칸 — 타고난 것 / 기를 것. */
  function duoHTML(v) {
    return '<div class="duo">' +
      '<div class="duo-c born"><p class="duo-k">타고난 덕목</p>' +
      '<b>' + S.esc(v.born.short) + '</b><em>' + S.esc(v.born.en) + '</em>' +
      '<p class="duo-p">' + S.esc(v.born.one) + '</p></div>' +
      '<div class="duo-c grow"><p class="duo-k">기를 덕목</p>' +
      '<b>' + S.esc(v.grow.short) + '</b><em>' + S.esc(v.grow.en) + '</em>' +
      '<p class="duo-p">' + S.esc(v.grow.one) + '</p></div></div>';
  }

  /* 처방 카드 — 일곱 조작 가운데 하나. */
  function opcardHTML(op) {
    return '<div class="opc">' +
      '<p class="opc-k">일곱 조작 가운데 하나</p>' +
      '<p class="opc-n">' + S.esc(op.ko) + '</p>' +
      '<p class="opc-l">' + S.esc(op.en) + ' · ' + S.esc(op.sub) + '</p>' +
      '<p class="opc-a"><b>오늘 할 일</b>' + S.esc(op.act) + '</p></div>';
  }

  /* ── 7. 이번 회차 — 제목·핵심·본문 ─────────────────────────
     본문은 문단 묶음으로 만들고, 무료는 그 가운데 '핵심 한 줄 + 첫 문장' 두 줄만
     코드에서 잘라 냅니다(slice). 문장 중간에서 자르지 않습니다. */
  function pairOf(t) {
    var maxW = Math.max.apply(null, ELS.map(function (k) { return t.weights[k]; }));
    var minW = Math.min.apply(null, ELS.map(function (k) { return t.weights[k]; }));
    return {
      thicks: ELS.filter(function (k) { return t.weights[k] === maxW; }),
      thins: ELS.filter(function (k) { return t.weights[k] === minW; }),
      even: maxW === minW
    };
  }

  function groupText(list) {
    if (list.length === 1) return list[0];
    if (list.length === 2) return list[0] + josa(list[0], '과', '와') + ' ' + list[1];
    return list.slice(0, -1).join(', ') + ', ' + list[list.length - 1];
  }

  /* 이번 회차 제목 — 단계 이름과 재료의 두께 한 줄. */
  function titleOf(t, a) {
    var p = pairOf(t);
    var st = a ? a.stage : (window.SOL ? window.SOL.STAGE[1] : null);
    var head = st ? st.plain : '지금 자리';
    if (p.even) return head + ' — 네 재료가 고른 차례';
    var th = groupText(p.thicks), tn = groupText(p.thins);
    return head + ' — ' + th + josa(th, '이', '가') + ' 두껍고 ' + tn + '이 얇은 차례';
  }

  /* 핵심 한 줄 — 재어 둔 값 그대로. 문장 하나.
     두 재료가 같은 점수로 묶이면 점수로, 하나만 제일이면 비율로 말한다. */
  function coreLine(t) {
    var p = pairOf(t);
    if (p.even) {
      return '네 재료가 ' + t.weights[ELS[0]] + '점씩 고르게 잡혔다.';
    }
    var th = groupText(p.thicks), tn = groupText(p.thins);
    var unit = function (k) { return pctText(t.pct[ELS.indexOf(k)]) + '%로'; };
    var thv = p.thicks.length > 1 ? t.weights[p.thicks[0]] + '점으로' : unit(p.thicks[0]);
    var tnv = p.thins.length > 1 ? t.weights[p.thins[0]] + '점으로' : unit(p.thins[0]);
    return th + josa(th, '이', '가') + ' ' + thv + ' 제일 두껍고, ' +
      tn + josa(tn, '이', '가') + ' ' + tnv + ' 제일 얇다.';
  }

  /* 본문 — 문단마다 두세 문장. 유료 본문과 무료 두 줄이 같은 글에서 나옵니다. */
  function narrative(t, b) {
    var SOLC = window.SOL;
    if (!SOLC || !t) return null;
    var thick = t.strongest, thin = t.weakest;
    var prima = SOLC.PRIMA[thick] || SOLC.PRIMA['흙'];
    var tri = SOLC.triaOf(t);
    var virt = SOLC.virtueOf(t);
    var age = SOLC.ageOf(b);
    var stage = age ? age.stage : SOLC.STAGE[1];
    var op = SOLC.OP[thin] || SOLC.OP['흙'];
    var th = groupText(pairOf(t).thicks), tn = groupText(pairOf(t).thins);

    var triKo = { sulfur: '유황', mercury: '수은', salt: '소금' };
    var triMin = Math.min(tri.sulfur, tri.mercury, tri.salt);
    var thinKeys = [];
    if (tri.sulfur === triMin) thinKeys.push('sulfur');
    if (tri.mercury === triMin) thinKeys.push('mercury');
    if (tri.salt === triMin) thinKeys.push('salt');
    var triFixOne = {
      sulfur: ['의지가 없다는 말이 아니다.', '정하는 데 남보다 시간이 걸린다는 말이다.'],
      mercury: ['머리가 나쁘다는 말이 아니다.', '설명보다 몸이 먼저 나간다는 말이다.'],
      salt: ['몸을 안 챙긴다는 말이 아니다.', '해 놓은 것을 남기는 데 약하다는 말이다.']
    };
    var triFix = thinKeys.length > 1
      ? [triKo[thinKeys[0]] + josa(triKo[thinKeys[0]], '과', '와') + ' ' + triKo[thinKeys[1]] +
        josa(triKo[thinKeys[1]], '이', '가') + ' 나란히 제일 얇다.', '두 자리가 같이 비어 있다는 말이다.']
      : triFixOne[thinKeys[0]];
    var triAdvice = thinKeys.length > 1
      ? '이번 주에는 그중 하나만 붙들어라. 둘 다 하려 들면 어느 쪽도 안 는다.'
      : '두꺼운 쪽은 그냥 두고, 얇은 쪽에 시간을 떼라. 얇은 쪽은 저절로 안 는다.';

    return {
      title: titleOf(t, age),
      core: coreLine(t),
      blocks: [
        {
          t: '출발 재료', sub: '네가 이미 쥔 것 — ' + thick,
          dh: primacardHTML(t),
          paras: [
            prima.line,
            prima.meaning,
            prima.do
          ]
        },
        {
          t: '삼원질', sub: '유황 · 수은 · 소금 — 의지 · 인식 · 몸',
          dh: tribarsHTML(tri),
          paras: [
            ['유황 ' + pctText(tri.sulfur) + '%, 수은 ' + pctText(tri.mercury) + '%, 소금 ' + pctText(tri.salt) + '%다. 셋을 합치면 100이다.'],
            [SOLC.TRI[tri.top].what],
            triFix,
            [triAdvice]
          ]
        },
        {
          t: '덕목', sub: '타고난 것과 기를 것',
          dh: duoHTML(virt),
          paras: [
            (function () {
              var head = '타고난 덕목은 ' + virt.born.short + ', 기를 덕목은 ' +
                virt.grow.short + josa(virt.grow.short, '이다', '다') + '.';
              return [head].concat(virt.born.born);
            }()),
            virt.grow.grow
          ]
        },
        {
          t: '지금 단계', sub: stage.ko + ' · ' + stage.plain,
          dh: gaugeHTML(stage),
          paras: [
            stage.body,
            stage.ask
          ]
        },
        {
          t: '오늘 해 볼 한 가지', sub: '처방 — ' + op.ko,
          dh: opcardHTML(op),
          paras: [
            [tn + josa(tn, '이', '가') + ' 제일 얇다.'].concat(SOLC.EL_READ[thin].thin),
            op.one,
            op.you
          ]
        }
      ],
      close: [
        '이 기록은 이 브라우저에만 남는다.',
        '일주일 뒤에 같은 자리에서 다시 재 봐라. 단계가 움직였는지 보이면 된다.'
      ]
    };
  }

  /* 무료 두 줄 — 본문에서 문장 단위로 정확히 두 개(핵심 한 줄 + 본문 첫 문장). */
  function freeTwo(narr) {
    var first = narr.blocks[0].paras[0][0];
    return [narr.core, first];
  }

  /* ── 8. 무료 화면 ───────────────────────────────────────── */
  function freeHTML(b, t) {
    var narr = narrative(t, b);
    if (!narr) return '';
    var stamp = b.y + '.' + S.pad(b.m) + '.' + S.pad(b.d) +
      (b.unknown ? ' · 시각 모름' : ' · ' + S.pad(b.h) + ':' + S.pad(b.mi)) + (b.city ? ' · ' + b.city : '');
    var two = freeTwo(narr);
    var a = window.SOL ? window.SOL.ageOf(b) : null;
    return '<article class="alc-sheet">' +
      '<header class="alc-head">' +
        '<p class="alc-kicker">연금술의 방 · 솔</p>' +
        '<h1 class="alc-h1">' + S.esc(narr.title) + '</h1>' +
        '<p class="alc-stamp">' + S.esc(stamp) + '</p>' +
      '</header>' +
      '<section class="alc-block">' +
        '<h2 class="alc-bh">사원소 <span>네 재료</span></h2>' +
        hbarsHTML(t) +
        '<p class="alc-cap">태양·달·상승궁은 2점, 나머지 행성은 1점. 합계 ' + t.total + '점' +
          (t.ascUsed ? '이다.' : '이다. 시각을 몰라 상승궁은 뺐다.') + '</p>' +
      '</section>' +
      (a ? '<section class="alc-block">' +
        '<h2 class="alc-bh">대작업 <span>지금 자리</span></h2>' +
        gaugeHTML(a.stage) +
        '<p class="alc-stage-n">' + S.esc(a.stage.ko) + ' <em>' + S.esc(a.stage.en) + ' · ' + S.esc(a.stage.hanja) + '</em></p>' +
        '<p class="alc-stage-p">' + S.esc(a.stage.plain) + '</p>' +
      '</section>' : '') +
      '<section class="alc-block alc-read">' +
        '<h2 class="alc-bh">판정 <span>먼저 두 줄</span></h2>' +
        '<div class="alc-say"><span class="alc-say-k">솔</span>' +
          two.map(function (s) { return '<p>' + S.esc(s) + '</p>'; }).join('') +
        '</div>' +
      '</section>' +
      '</article>';
  }

  /* ── 9. 무료 경계 ──────────────────────────────────────────
     두 줄에서 끊고, 목차와 분량만 보여 줍니다. 유료 본문은 여기에 싣지 않습니다. */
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
      '<span class="alc-buy-tx"><b>본문 열기</b>' +
      '<span>출발 재료 · 삼원질 · 덕목 · 지금 단계 · 오늘 해 볼 한 가지</span></span>' +
      '<em>' + won(priceOf()) + '원</em></button>' +
      '<p class="alc-buy-note">한 번 결제하면 끝이다. 매달 내는 게 아니다. 기록은 이 브라우저에만 남는다.</p>';
  }

  function cutHTML(narr) {
    var secs = narr ? narr.blocks : [];
    var nLines = 0, nDh = 0;
    secs.forEach(function (s) {
      (s.paras || []).forEach(function (p) { nLines += p.length; });
      if (s.dh) nDh++;
    });
    var toc = secs.map(function (s, i) {
      return '<li><span class="n">' + (i + 1) + '</span>' +
        '<span class="t">' + S.esc(s.t) + (s.sub ? '<em>' + S.esc(s.sub) + '</em>' : '') + '</span></li>';
    }).join('');
    var meta = secs.length + '항목 · 문장 ' + nLines + '개 · 도식 ' + nDh + '개';
    return '<div class="op-cut op-lock" data-alc-lock>' +
      '<p class="op-cut-k">' + LOCK_SVG + '여기까지가 무료</p>' +
      '<p class="op-cut-line">앞의 두 줄까지 읽었다.</p>' +
      '<p class="op-cut-line">아래는 본문이다. 더 볼 사람만 열어라.</p>' +
      '<ol class="op-toc">' + toc + '</ol>' +
      '<p class="op-toc-meta">' + S.esc(meta) + '</p>' +
      '<p class="op-cut-line">솔이 지은 신탁시 네 행도 함께 열린다.</p>' +
      buyHTML() + '</div>';
  }

  /* ── 10. 유료 본문 (2,900원 단독) ────────────────────────────
     다섯 항목. 항목마다 도식 하나와 문단 몇 개. 문단은 두세 문장.
     결제 전에는 만들지 않습니다. 결제가 끝나면 그 자리에서 이 함수가 만듭니다. */
  function paidSections(t, b) {
    var narr = narrative(t, b);
    return narr ? narr.blocks : [];
  }

  function blocksHTML(secs) {
    return secs.map(function (s, i) {
      return '<section class="plus-sec alc-psec"><h2><i>' + (i + 1) + '</i>' + S.esc(s.t) +
        (s.sub ? '<em class="alc-psub">' + S.esc(s.sub) + '</em>' : '') + '</h2>' +
        (s.dh || '') +
        (s.paras || []).map(function (p, j) {
          return '<p class="p' + (j === 0 ? ' lead' : '') + '">' + S.esc(p.join(' ')) + '</p>';
        }).join('') + '</section>';
    }).join('');
  }

  /* intro 를 참으로 주면 '연금술이란'(일곱 단계 설명)을 뒤에 붙입니다.
     종합 리포트(19,900)는 이 설명을 함께 싣고, 2,900 단독 상품은 다섯 항목만 싣습니다. */
  function paidHTML(t, b, intro, noVerse) {
    var narr = narrative(t, b);
    if (!narr) return '';
    return '<p class="op-paid-k">전문 · 솔의 풀이</p>' +
      '<p class="op-opened">문을 열었다. 읽어라</p>' +
      (noVerse ? '' : solVerse(b, t)) +
      blocksHTML(narr.blocks) +
      '<section class="plus-sec alc-psec alc-next"><h2>다음에 볼 것</h2>' +
        '<p class="p lead">' + S.esc(narr.close.join(' ')) + '</p></section>' +
      (intro ? alchemyIntroHTML() : '');
  }

  /* ── 10-1. 솔의 신탁시 — 결제한 본문 머리에만 붙습니다 (2026-12-13) ──
     사원소 비율과 대작업 단계는 이미 센 값입니다. 서버는 시만 짓습니다.
     실패·한도 초과면 이 상자에 한 줄이 남고, 아래 본문은 그대로 있습니다. */
  function solVerse(b, t) {
    if (!window.AIRA || !t) return '';
    var age = window.SOL ? window.SOL.ageOf(b) : null;
    var st = age ? age.stage : null;
    return window.AIRA.make({
      mode: 'alchemy', gate: ALCHEMY_ID,
      title: '솔이 지은 신탁시', kicker: '연금술의 방 · 솔', sub: '놓인 재료와 단계로 지은 네 행',
      voice: 'sol',
      art: ALCHEMY_ART, alt: ALCHEMY_ALT,
      waitSr: '솔이 솥을 살피는 중입니다.',
      hums: ['솔이 솥의 재를 털어 봅니다…', '가장 얇은 재료를 짚습니다…', '한 행씩 식힙니다…'],
      note: '계산이 끝난 원소 비율과 단계만 솔의 서버로 보냅니다. 생일·태어난 시각은 보내지 않습니다.',
      body: {
        alchemy: {
          pct: t.pct, strong: t.strongest, weak: t.weakest, total: t.total, timeKnown: !!t.ascUsed,
          stage: st ? { ko: st.ko, en: st.en, hanja: st.hanja, plain: st.plain } : null
        }
      }
    });
  }

  /* ── 11. 용어 설명 · 출처 ───────────────────────────────── */
  var GLOSSARY = [
    '원소는 사람을 네 재료로 나눈 것이다. 불은 미는 힘, 물은 감정, 공기는 생각, 흙은 형태다.',
    '태양은 겉으로 드러나는 방식, 달은 속에서 먼저 반응하는 방식, 상승궁은 태어난 시각 동쪽 하늘의 별자리다. 셋은 2점으로 센다.',
    '니그레도·알베도·시트리니타스·루베도는 태우고, 씻고, 익히고, 굳히는 네 단계다.'
  ];

  function glossaryHTML() {
    return '<section class="alc-gloss">' +
      '<h2 class="alc-bh">처음 보는 말 <span>세 줄</span></h2>' +
      GLOSSARY.map(function (g) { return '<p>' + S.esc(g) + '</p>'; }).join('') +
      '</section>';
  }
  function sourceHTML() {
    return '<p class="alc-src">계산은 천문 엔진, 해설은 솔.</p>';
  }

  /* ── 12. '연금술이란' — 일곱 단계 설명부 ─────────────────────
     용어 고정: Calcination = 하소(소전). Nigredo(흑화)와 다른 단계로 적습니다. */
  var STEPS7 = [
    { ko: '하소(소전)', en: 'Calcinatio', mean: '하소는 굳은 걸 태워 부수는 단계다. 오래 버티느라 단단해진 습관을 한 번 부숴 보는 자리다.', see: '버티느라 굳어 버린 습관 하나 — 흙과 토성의 자리에서 본다.' },
    { ko: '용해', en: 'Solutio', mean: '부스러진 것이 물에 풀리듯 감정으로 나오는 단계다. 참아 둔 것이 말보다 먼저 새어 나오는 자리다.', see: '말로 하지 못한 감정 — 달과 물의 자리에서 본다.' },
    { ko: '분리', en: 'Separatio', mean: '섞여 있던 것에서 내 것과 아닌 것을 갈라내는 단계다. 미안함과 책임을 나눠 보는 자리다.', see: '사람과 일에서 어디까지가 내 몫인지 — 수성과 공기의 자리에서 본다.' },
    { ko: '결합', en: 'Coniunctio', mean: '갈라졌던 둘이 다시 짝을 찾는 단계다. 혼자 하던 일을 둘이 나눠 보는 자리다.', see: '관계에서 다시 맞춰 보는 지점 — 금성의 자리에서 본다.' },
    { ko: '발효', en: 'Fermentatio', mean: '익으면서 숨어 있던 것이 드러나는 단계다. 참아 둔 말이 밖으로 나오는 자리다.', see: '오래 미뤄 둔 것이 표면으로 올라오는 자리 — 목성의 자리에서 본다.' },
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
      '<p class="el-p">연금술이라고 하면 납을 금으로 바꾸는 이야기가 먼저 떠오를 거다. 내가 차트를 읽을 때 쓰는 연금술은 그쪽이 아니다. 오래된 연금술 문헌은 무언가가 다른 무언가로 바뀌는 과정을 적어 둔 기록이었고, 그 과정을 적은 말들이 사람이 변하는 모습과 꽤 닮아 있었다.</p>' +
      '<p class="el-p">내가 보는 방식은 이렇다. 사람에게도 재료가 있고, 그 재료가 한 번에 바뀌지는 않는다. 굳어 있던 것이 부스러지고(하소), 그것이 풀리고(용해), 섞여 있던 것이 갈라지고(분리), 다시 짝을 찾고(결합), 익어서 드러나고(발효), 남길 것만 올라가고(증류), 마지막에 다시 단단해진다(응고). 이 일곱 단계가 한꺼번에 오지 않고, 사람마다 머무는 자리가 다르다.</p>' +
      '<p class="el-p">그래서 나는 우울하다, 의욕이 없다 같은 말을 먼저 쓰지 않는다. 그건 내가 판단할 일이 아니고, 연금술의 비유도 진단이나 진료를 대신하지 않는다. 대신 무엇이 아직 굳어 있는지, 무엇이 막 풀리기 시작했는지를 차트의 원소와 행성으로 짚어 본다.</p>' +
      '<p class="el-p">원소는 그 재료의 성질이다. 불은 밀어붙이는 힘, 물은 스며드는 감정, 공기는 헤아리는 생각, 흙은 붙잡아 두는 형태다. 어느 하나가 적다고 모자란 사람이 아니다. 지금 그 재료를 덜 꺼내 쓰고 있다는 뜻이고, 바뀌는 과정에서는 그 자리가 먼저 손을 뻗는 경우가 많다.</p>' +
      '<p class="el-p">용어는 하나로 맞춰 두었다. 첫 단계는 <b>하소(Calcination, 소전)</b>이고, <b>흑화(Nigredo)</b>와는 다른 단계다. 국내 글에서 이 둘을 섞어 적은 경우가 있는데, 내 글에서는 구분해서 쓴다.</p>' +
      '<table class="al-table"><caption class="al-cap">일곱 단계 — 하소에서 응고까지</caption>' +
      '<thead><tr><th scope="col">단계</th><th scope="col">뜻 · 우리가 보는 것</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="el-note">일곱 단계는 연금술의 조작 이름이다. 대작업의 네 단계(니그레도·알베도·시트리니타스·루베도)와는 다른 층이다. 그쪽은 사람의 일이 어느 자리에 있는지를 본다.</p>' +
      '</div></div>';
  }

  /* ── 13. 원소 궁합 (이 방에서는 부르지 않음) ─────────────────
     2026-12-07 지시로 궁합은 이 방에서 뺐습니다(점성술의 방과 겹침).
     아래 코드는 되살릴 때를 위해 남겨 둡니다. resultHTML 에서 loveHTML(t) 을 부르면 다시 나옵니다. */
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
    if (score >= 75) return '같은 재료를 많이 함께 쓰는 사이다';
    if (score >= 50) return '겹치는 자리와 비는 자리가 반반이다';
    return '서로 다른 재료가 많아, 채워 주는 자리가 뚜렷하다';
  }
  function lovePrice() {
    var l = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < l.length; i++) if (l[i].id === LOVE_ID) return l[i].price;
    return 0;
  }
  function loveLines(a, b, score) {
    var sa = a.strongest, sb = b.strongest, pa = a.weakest, pb = b.weakest;
    return [
      '두 사람의 원소를 겹쳐 보면 ' + score + '점이다. 같은 재료를 얼마나 함께 쓰는지 보는 숫자다. 높다고 더 좋은 사이도, 낮다고 나쁜 사이도 아니다.',
      '제일 두꺼운 쪽은 ' + sa + josa(sa, '과', '와') + ' ' + sb + '다. 여기서는 설명을 덜 해도 통한다.',
      '제일 얇은 쪽은 ' + pa + josa(pa, '과', '와') + ' ' + pb + '다. 함께 비어 있는 자리라, 그 자리가 필요할 때 서로를 탓하기 쉽다.',
      '오늘 할 한 가지 — 두 사람이 함께 쓰는 원소 하나를 골라, 이번 주에 그 원소로 하는 일을 하나 정해라.'
    ];
  }
  function loveHTML(t) {
    var head = '<div class="el-sec el-love" id="elements-love">' +
      '<p class="el-k">원소 궁합</p>' +
      '<h2 class="el-h2">두 사람의 원소를 겹쳐 보기</h2>';
    var pb = pairBirth();
    if (!pb) {
      return head +
        '<p class="el-p">상대의 생년월일을 넣으면 두 사람의 원소 비율을 겹쳐 본다. 점수는 무료다.</p>' +
        '<div class="op-form el-love-form"><p class="op-form-k">상대 생년월일</p>' +
        S.birthFormHTML({ value: {}, submit: '원소 궁합 보기' }) + '</div>' +
        '<p class="el-note">상대의 생년월일은 이 브라우저에만 남는다.</p></div>';
    }
    var ch = S.chartOf(pb), pt = ch ? tally(ch) : null;
    if (!pt) {
      return head + '<p class="el-warn">상대의 출생 정보로 차트를 세지 못했다. 날짜를 다시 보라.</p>' +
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
          (paidOn ? '' : '<p class="el-note">해설은 본편 ' + won(price) + '원 항목이다. 지금은 결제 전이라 그대로 열어 두었다.</p>')
        : '<div class="el-love-lock"><p class="el-k">여기부터 본편</p>' +
          '<p class="el-p">두 사람이 함께 비어 있는 원소, 서로 채워 주는 방식, 오늘 할 한 가지 — 세 문단이 이어진다.</p>' +
          '<button class="el-bridge" type="button" data-buy="' + LOVE_ID + '"><span><b>원소 궁합 해설 열기</b>' +
          '<span>' + won(price) + '원 · 한 번 결제로 끝까지</span></span><em>열기 ›</em></button></div>') +
      '<button class="el-rebirth el-love-again" type="button" data-el-partner-reset>상대 바꾸기</button>' +
      '</div>';
  }

  /* ── 14. 공유 카드 ──────────────────────────────────────── */
  function shareData(t) {
    var el = t.weakest, idx = ELS.indexOf(el);
    var si = ELS.indexOf(t.strongest);
    var a = window.SOL && window.SOL.ageOf(S.birth());
    var thinLine = (window.SOL && window.SOL.EL_READ[el]) ? window.SOL.EL_READ[el].thin : '';
    return {
      kind: '연금술 단독 풀이',
      title: '네 재료와 지금 자리',
      sub: '제일 두꺼운 쪽은 ' + t.strongest + ' ' + pctText(t.pct[si]) +
        '% · 제일 얇은 쪽은 ' + el + ' ' + pctText(t.pct[idx]) + '%' +
        (a ? ' · ' + a.stage.ko : ''),
      ratios: ELS.map(function (e, i) { return { ko: e, pct: t.pct[i] }; }),
      weak: { ko: el, pct: t.pct[idx], line: thinLine },
      strongKo: t.strongest, strongPct: t.pct[si],
      art: ALCHEMY_ART,
      fileTag: '연금술-단독-풀이',
      link: (window.PROMO ? window.PROMO.link('s/elements.html') : '')
    };
  }
  function shareBtnHTML() {
    if (!window.PROMO) return '';
    return '<button class="el-share" type="button" data-elements-share><i>↗</i>이 결과를 공유 카드로 남기기</button>';
  }

  /* ── 15. 진단 화면 ───────────────────────────────────────── */
  function noticeHTML() {
    return '<div class="alc-notice">' +
      '<p>재는 값이다. 병을 진단하지 않는다. 결정은 네 몫이다.</p>' +
      '<p>생년월일과 태어난 시각은 이 브라우저에만 남는다. 서버로 보내지 않는다.</p></div>';
  }

  function formHTML(msg) {
    return '<div class="op-page alc-form-page">' +
      '<p class="alc-form-lead">생년월일부터 대라. 원소는 출생차트로 센다. 시각을 알면 상승궁까지 세고, 모르면 낮 12시로 잰다.</p>' +
      '<p class="alc-form-lead">점성술의 방에서 이미 넣어 뒀다면 그대로 쓴다. 다시 넣지 않아도 된다.</p>' +
      '<div class="op-form alc-form"><p class="op-form-k">생년월일 한 번만</p>' +
      (msg ? '<p class="el-warn">' + S.esc(msg) + '</p>' : '') +
      '<p class="lead">이름은 받지 않는다. 생년월일과 태어난 시각만 쓴다.</p>' +
      S.birthFormHTML({ value: S.birth() || {}, submit: '솔에게 맡기기' }) + '</div>' +
      '</div>' + noticeHTML();
  }

  function resultHTML(b, t) {
    var narr = narrative(t, b);
    return '<img class="alc-hero" src="' + ALCHEMY_ART + '" width="700" height="1500" ' +
      'alt="' + S.esc(ALCHEMY_ALT) + '" decoding="async">' +
      freeHTML(b, t) +
      (paidOk()
        ? '<div class="alc-paid op-paid" data-alc-paid>' + paidHTML(t, b) + '</div>'
        : cutHTML(narr)) +
      glossaryHTML() +
      sourceHTML() +
      shareBtnHTML() +
      '<div class="alc-back"><a href="#/chart">← 점성술의 방 차트로</a></div>' +
      '<button class="el-rebirth" type="button" data-el-rebirth>생년월일 바꿔서 다시 보기</button>';
  }

  /* ── 16. flow.js 연결 ─────────────────────────────────────── */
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
        html: (window.FRAME ? window.FRAME.bar({ birth: b }) : '') + formHTML('그건 내 솥에 없는 재료다. 생년월일을 다시 대라.'),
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
        /* 원소 궁합은 화면에서 뺐지만, 되살릴 때를 위해 배선은 남겨 둡니다. */
        var lv = host.querySelector('.el-love-form');
        if (lv) {
          var mineBirth = S.birth();
          S.wireBirthForm(lv, function (nb) {
            var you = nb || S.birth();
            if (you) savePair(you);
            if (mineBirth) S.saveBirth(mineBirth);
            if (rebuildFn) rebuildFn();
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
            '<b>연금술 — 지금 어느 단계인가</b>' +
            '<em class="ee-go">열기 ›</em>' +
          '</span>' +
          '<span class="ee-sub">네 재료 비율 · 대작업 단계 · 해설 두 줄까지 무료</span>' +
        '</button></div>';
    },
    steps: function (rebuild) { rebuildFn = rebuild || rebuildFn; return make; },
    paidHTML: paidHTML,
    paidSections: paidSections,
    alchemyIntroHTML: alchemyIntroHTML,
    narrative: narrative,
    freeTwo: freeTwo,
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
