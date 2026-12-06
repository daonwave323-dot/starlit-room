/* 별빛 서재 · '원소 균형 진단' (2026-12-06 · 무료 경계 통일)
   ─────────────────────────────────────────────────────────────
   출생차트(engine/astro.js)의 행성 황경 → 12궁 → 네 원소 집계.
   새 데이터도 외부 라이브러리도 쓰지 않습니다. 이미 계산된 sign에서만 나옵니다.

   이 파일이 맡는 것
     ① 계산(원소 집계·퍼센트·상태)
     ② 진단 화면 — 무료는 비율과 한 문장까지. 그 아래는 목차·분량만 (2026-12-06 무아 님 지시)
     ③ '연금술이란' 설명부 — 마녀 연금술사 그림을 배경으로 깔아 둔 자리
     ④ 무료/유료 경계를 밝히는 블록 (premiumNoteHTML)
     ⑤ 종합 리포트 안의 선택 항목 '연금술 단계 해석 추가 +4,900원' (optionHTML·toggleAddon)
     ⑥ 대문 '무료로 보기' 줄 한 칸 (entryHTML)

   붙는 곳: js/flow.js 의 builderOf('elements') · home() 의 entryHTML() 호출 ·
   makeFull() 의 optionHTML() 호출. 화면 배치는 그 세 줄로만 옮깁니다.
*/
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  /* ── 1. 가중치 ────────────────────────────────────────────────
     왜 이렇게 주는가 (2026-12-04 확정):
      · 태양·달 = 2점. 고전 점성술에서 이 둘만 '광명체(luminaries)'로 따로 부르고
        차트 해석의 중심 두 축으로 씁니다. 원소 배분에서도 같은 무게를 주는 관행을 따랐습니다.
      · 상승궁(ASC) = 2점. 시간을 아는 경우에만 넣습니다. '차트의 문'이라 첫인상·몸의 반응처럼
        늘 드러나는 자리이므로 행성 하나(1점)보다 무겁게 두었습니다.
      · 나머지 8행성 = 1점. 각 행성이 맡은 기능이 하나씩이라 같은 무게로 셉니다.
      → 합계 14점(출생시간을 알 때) / 12점(모를 때, 상승궁 없음).
     버린 대안: ① 행성 10개를 모두 1점 — 태양·달의 '중심'이 사라집니다.
     ② 별자리 12칸을 3칸씩 세는 방식 — 행성 위치가 아니라 목록만 세게 되어 개인차가 거의 안 납니다.
  */
  var WEIGHT = {
    sun: 2, moon: 2, asc: 2,
    mercury: 1, venus: 1, mars: 1, jupiter: 1, saturn: 1, uranus: 1, neptune: 1, pluto: 1
  };

  /* 화면 순서는 고전 원소 순서(불 → 물 → 공기 → 흙)로 고정합니다.
     비율 순으로 다시 정렬하면 사람마다 칸 위치가 바뀌어 읽기 어렵습니다. */
  var ELS = ['불', '물', '공기', '흙'];

  var META = {
    '불': { en: 'Fire', suit: 'wands', suitKo: '완드', domain: '의욕과 일',
      alchemy: '황(硫黃) · 밀어붙이는 원리 · 확장',
      alchemyLine: '불은 연금술에서 황(硫黃)에 대응합니다. 태워서 형태를 바꾸고, 밖으로 밀어붙여 넓히는 원리예요.',
      short: '밀어붙이는 힘' },
    '물': { en: 'Water', suit: 'cups', suitKo: '컵', domain: '감정과 관계',
      alchemy: '수은 · 감정 · 용해',
      alchemyLine: '물은 연금술에서 수은에 대응합니다. 굳은 것을 풀고, 감정 쪽으로 스며들어 녹이는 원리예요.',
      short: '스며드는 감정' },
    '공기': { en: 'Air', suit: 'swords', suitKo: '소드', domain: '생각과 말',
      alchemy: '호흡 · 정신 · 분리',
      alchemyLine: '공기는 연금술에서 호흡과 정신에 대응합니다. 사이를 벌려 보고, 말과 생각으로 옮기는 원리예요.',
      short: '헤아리는 생각' },
    '흙': { en: 'Earth', suit: 'pentacles', suitKo: '펜타클', domain: '생활과 돈',
      alchemy: '소금 · 고정 · 형태',
      alchemyLine: '흙은 연금술에서 소금에 대응합니다. 흩어진 것을 붙잡아 형태로 남기는 원리예요.',
      short: '붙잡아 두는 형태' }
  };

  /* ── 2. 진단 문장 씨앗 4원소 × 3상태 × 3문장 = 36개 ────────────
     화면에는 '가장 덜 쓰는 원소'의 상태에 맞는 3문장만 나옵니다.
     '부족=결핍'으로 단정하지 않고 '덜 꺼내 쓰는 중'으로 적습니다. */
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

  var STATE_KO = { low: '덜 쓰는 중', mid: '고르게 쓰는 중', high: '많이 쓰는 중' };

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

    /* 퍼센트 — 소수 한 자리로 보여 줍니다. 정수로 반올림하면 같은 3점짜리 원소가
       21%·22%로 갈려 '가장 덜 쓰는 원소'가 더 큰 숫자로 보이는 일이 생깁니다.
       한 자리 반올림 뒤 남는 오차는 가장 큰 칸에서 맞춰 합이 정확히 100.0이 되게 합니다. */
    var raw = ELS.map(function (k) { return w[k] * 100 / total; });
    var pct = raw.map(function (v) { return Math.round(v * 10) / 10; });
    var sum = pct.reduce(function (a, x) { return a + x; }, 0);
    var big = 0;
    raw.forEach(function (v, idx) { if (v > raw[big]) big = idx; });
    pct[big] = Math.round((pct[big] + (100 - sum)) * 10) / 10;
    var maxRaw = Math.max.apply(null, raw);
    var minRaw = Math.min.apply(null, raw);
    /* 상태 판정 — 원소 하나의 '기대 몫'(total/4)과 견줍니다.
       기대의 0.6배 미만 = 덜 쓰는 중, 1.5배 초과 = 많이 쓰는 중, 사이 = 고르게. */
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
      weakest: weakest, strongest: strongest, maxRaw: maxRaw, minRaw: minRaw,
      ascUsed: !!asc, rows: rows
    };
  }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function birthKey(b) {
    return [b.y, b.m, b.d, b.h == null ? 'x' : b.h, b.mi == null ? 'x' : b.mi, b.cityKey || b.city || ''].join('-');
  }
  function suitCard(suit, key) {
    var deck = window.TAROT78 || [];
    var list = deck.filter(function (c) { return c.suit === suit; });
    if (!list.length) return null;
    return list[hash(key + '|' + suit) % list.length];
  }

  /* ── 4. 그림(판화풍 원소 기호) ─────────────────────────────
     고전 연금술 기호를 얇은 선으로만 그립니다. 채움·그라데이션 없음. */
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

  /* ── 5. 화면 조각 ────────────────────────────────────────── */
  function barHTML(t) {
    /* 막대 높이는 가장 큰 칸을 기준으로 키워 그립니다(숫자는 위에 그대로 적습니다).
       퍼센트 그대로(최대 36%) 그리면 칸 차이가 눈에 안 들어와서요. */
    var maxP = Math.max.apply(null, t.pct);
    var cols = ELS.map(function (el, i) {
      var m = META[el], p = t.pct[i], w = t.weights[el];
      var h = Math.max(Math.round(p / maxP * 96), 8);
      return '<div class="el-col' + (el === t.weakest ? ' weak' : '') + '">' +
        '<span class="el-pct">' + p + '<i>%</i></span>' +
        '<span class="el-track"><span class="el-fill" style="height:' + h + '%"></span></span>' +
        '<span class="el-g">' + glyphSVG(el) + '</span>' +
        '<span class="el-name">' + el + '</span>' +
        '<span class="el-short">' + m.short + '</span>' +
        '<span class="el-w">' + w + '점</span>' +
        '</div>';
    }).join('');
    var label = ELS.map(function (el, i) { return el + ' ' + t.pct[i] + '%'; }).join(', ');
    return '<div class="el-bars" role="img" aria-label="네 원소 비율 — ' + label + '">' + cols + '</div>' +
      '<p class="el-bars-note">막대는 가장 큰 칸을 100으로 키운 그림이고, 위 숫자는 전체 ' + t.total + '점에서 차지하는 비율(%)이에요. 점수는 태양·달·상승궁을 각 2점, 나머지 행성을 1점으로 센 값이에요' +
      (t.ascUsed ? ' (합계 ' + t.total + '점)' : ' (출생시간을 몰라 상승궁은 빼고 10행성으로 셌어요 · 합계 ' + t.total + '점)') +
      '</p>';
  }

  function cardHTML(card, el) {
    if (!card) return '';
    var m = META[el];
    var num = (card.rank === 'a' ? 'A' : card.rank === 'p' ? 'P' : card.rank === 'n' ? 'N' : card.rank === 'q' ? 'Q' : card.rank === 'k' ? 'K' : card.num);
    var line = (card.read && card.read[0]) || card.line || card.kw || '';
    return '<div class="el-card-row">' +
      '<figure class="tcard md el-tcard">' +
        '<span class="tc-num">' + S.esc(String(num)) + '</span>' +
        '<span class="tc-art"><img src="' + S.esc(card.art) + '" alt="' + S.esc(card.ko) + ' 카드 그림" loading="lazy" decoding="async"></span>' +
        '<span class="tc-kw">' + S.esc(card.kw || '') + '</span>' +
        '<span class="tc-name">' + S.esc(card.ko) + '</span>' +
        '<span class="tc-rule"></span>' +
        '<span class="tc-suit">' + S.esc('마이너 아르카나 · ' + m.suitKo) + '</span>' +
      '</figure>' +
      '<div class="el-card-tx">' +
        '<p class="el-k">수트 연결 · ' + S.esc(m.suitKo) + ' · ' + S.esc(card.ko) + '</p>' +
        '<b>' + S.esc(card.kw || card.ko) + '</b>' +
        '<p>' + S.esc(line) + '</p>' +
      '</div>' +
      '</div>' +
      '<p class="el-card-note">' + S.esc(m.suitKo) + '는 ' + S.esc(m.domain) + '의 수트예요. ' +
        S.esc(el) + '이 적게 잡힌 차트라 이 수트에서 한 장만 골랐어요. ' +
        '점을 치는 카드가 아니라, 덜 꺼내 쓰는 재료를 어떻게 쓰면 좋을지 보여 주는 한 장이에요.</p>';
  }

  /* 연금술 일곱 단계 — 하소(소전)부터 응고까지.
     용어 고정: Calcination = 하소(소전). Nigredo(흑화)와 다른 단계로 적습니다. */
  var STEPS7 = [
    { ko: '하소(소전)', en: 'Calcinatio', mean: '하소는 굳은 걸 태워 부수는 단계예요. 오래 버티느라 단단해진 습관을 한 번 부숴 보는 자리죠.', see: '버티느라 굳어 버린 습관 하나 — 흙과 토성의 자리에서 봐요.' },
    { ko: '용해', en: 'Solutio', mean: '부스러진 것이 물에 풀리듯 감정으로 흘러나오는 단계예요. 참아 둔 것이 말보다 먼저 새어 나오는 자리죠.', see: '말로 하지 못한 감정 — 달과 물의 자리에서 봐요.' },
    { ko: '분리', en: 'Separatio', mean: '섞여 있던 것에서 내 것과 아닌 것을 갈라내는 단계예요. 미안함과 책임을 나눠 보는 자리죠.', see: '사람과 일에서 어디까지가 내 몫인지 — 수성과 공기의 자리에서 봐요.' },
    { ko: '결합', en: 'Coniunctio', mean: '갈라졌던 둘이 다시 짝을 찾는 단계예요. 혼자 하던 일을 둘이 나눠 보는 자리죠.', see: '관계에서 다시 맞춰 보는 지점 — 금성의 자리에서 봐요.' },
    { ko: '발효', en: 'Fermentatio', mean: '익으면서 냄새가 나고, 숨어 있던 것이 드러나는 단계예요. 참아 둔 말이 밖으로 나오는 자리죠.', see: '오래 미뤄 둔 것이 표면으로 올라오는 자리 — 목성의 자리에서 봐요.' },
    { ko: '증류', en: 'Distillatio', mean: '여러 것 중에서 순수한 것만 따라 올려 남기는 단계예요. 벌여 둔 일을 하나로 좁히는 자리죠.', see: '벌여 둔 일 가운데 실제로 남길 하나 — 태양의 자리에서 봐요.' },
    { ko: '응고', en: 'Coagulatio', mean: '다시 단단해져 손에 잡히는 형태가 되는 단계예요. 말이 아니라 결과로 남는 자리죠.', see: '말이 아니라 결과로 남았는지 — 상승궁의 자리에서 봐요.' }
  ];

  /* 연금술 화면 그림 — 이 경로 하나만 바꾸면 됩니다 (2026-12-04).
     지금은 홈 카드와 같은 루나 컷(투명 배경)을 그대로 씁니다. 새 그림이 오면 이 파일만 갈아 끼우면 됩니다. */
  var ALCHEMY_ART = 'assets/img/luna-cut/alchemy-bench.jpg';
  var ALCHEMY_ALT = '마녀 루나가 작은 가마솥의 물약을 젓고, 다른 손에 빛나는 초록 물약병을 든 모습';

  /* ③ '연금술이란' — 연금술 일곱 단계 설명부. */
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
      '<h2 class="el-h2">납을 금으로 바꾸는 이야기가 아니에요</h2>' +
      '<p class="el-p">연금술이라고 하면 납을 금으로 바꾸는 이야기가 먼저 떠오르실 거예요. 그런데 제가 차트를 읽을 때 쓰는 연금술은 그쪽이 아니에요. 오래된 연금술 문헌은 사실 "무언가가 다른 무언가로 바뀌는 과정"을 적어 둔 기록이었고, 그 과정을 적은 말들이 사람이 변하는 모습과 꽤 닮아 있었어요.</p>' +
      '<p class="el-p">제가 보는 방식은 이래요. 사람에게도 재료가 있고, 그 재료가 한 번에 바뀌지는 않아요. 굳어 있던 것이 부스러지고(하소), 그것이 풀리고(용해), 섞여 있던 것이 갈라지고(분리), 다시 짝을 찾고(결합), 익어서 드러나고(발효), 남길 것만 올라가고(증류), 마지막에 다시 단단해져요(응고). 이 일곱 단계가 한꺼번에 오지 않고, 사람마다 머무는 자리가 달라요.</p>' +
      '<p class="el-p">그래서 저는 "우울하다", "의욕이 없다" 같은 말을 먼저 쓰지 않아요. 그건 제가 판단할 일이 아니고, 연금술의 비유도 진단이나 진료를 대신하지 않아요. 대신 "무엇이 아직 굳어 있는지, 무엇이 막 풀리기 시작했는지"를 차트의 원소와 행성으로 짚어 봐요.</p>' +
      '<p class="el-p">원소는 그 재료의 성질이에요. 불은 밀어붙이는 힘, 물은 스며드는 감정, 공기는 헤아리는 생각, 흙은 붙잡아 두는 형태예요. 어느 하나가 적다고 모자란 사람이 아니에요. 지금 그 재료를 덜 꺼내 쓰고 있다는 뜻이고, 바뀌는 과정에서는 그 자리가 먼저 손을 뻗는 경우가 많아요.</p>' +
      '<p class="el-p">용어는 하나로 맞춰 두었어요. 첫 단계는 <b>하소(Calcination, 소전)</b>이고, <b>흑화(Nigredo)</b>와는 다른 단계예요. 국내 글에서 이 둘을 섞어 적은 경우가 있는데, 제 글에서는 구분해서 써요.</p>' +
      '<table class="al-table"><caption class="al-cap">일곱 단계 — 하소에서 응고까지</caption>' +
      '<thead><tr><th scope="col">단계</th><th scope="col">뜻 · 우리가 보는 것</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="el-note">이 글에서는 일곱 단계의 이름과 뜻까지만 적어요. 여기까지가 무료예요.</p>' +
      '</div></div>';
  }

  /* ④ 무료/유료 경계 — 무료를 깎아 보이게 쓰지 않습니다. 무료는 비율과 첫 문장까지. */
  function premiumNoteHTML() {
    return '<div class="el-prem">' +
      '<p class="el-k">여기까지가 무료</p>' +
      '<ul class="el-free-list">' +
        '<li><b>네 원소의 비율</b> — 불·물·공기·흙 퍼센트와 점수</li>' +
        '<li><b>가장 얇은 원소 한 문장</b> — 어느 원소를 덜 꺼내 쓰는지</li>' +
      '</ul>' +
      '<p class="el-p">그 아래는 목차까지만 보입니다 — 가장 얇은 원소의 세 문장, 오늘의 루틴, 원소로 읽는 나, 일곱 단계 가운데 지금 머문 자리, 인장 한 장.</p>' +
      '<p class="el-note">값은 아직 비어 있습니다. 지금은 원소 해석이 종합 리포트(19,900원) 안 선택 항목 4,900원으로만 있습니다.</p>' +
      '</div>';
  }

  /* ⑤ 종합 리포트 안의 선택 항목 — 결제는 연결하지 않았습니다(PAYWALL_READY=false). */
  var ADDON_KEY = 'starlit.addon.alchemy';
  var ADDON_PRICE = 4900;

  function won(n) { return S.won(n); }
  function addonOn() {
    try { return localStorage.getItem(ADDON_KEY) === '1'; } catch (e) { return false; }
  }
  function basePrice(f) { return (f && f.price) || 19900; }

  function optionHTML(f) {
    var base = basePrice(f), on = addonOn();
    var sum = base + (on ? ADDON_PRICE : 0);
    return '<div class="fo-box" data-addon-box>' +
      '<p class="fo-k">선택 항목</p>' +
      '<label class="fo-row">' +
        '<input type="checkbox" data-addon="alchemy"' + (on ? ' checked' : '') + '>' +
        '<span class="fo-tx"><b>연금술 단계 해석 추가</b>' +
        '<span>원소 구성과 겹쳐, 일곱 단계 가운데 지금 머문 자리를 한 장 더 읽습니다.</span></span>' +
        '<span class="fo-add">+' + won(ADDON_PRICE) + '원</span>' +
      '</label>' +
      '<div class="fo-sum">' +
        '<span>종합 리포트 ' + won(base) + '원</span>' +
        '<span data-addon-part>' + (on ? '연금술 단계 해석 ' + won(ADDON_PRICE) + '원' : '추가 없음') + '</span>' +
        '<b data-addon-sum>합계 ' + won(sum) + '원</b>' +
      '</div>' +
      '<p class="fo-note">체크 상태는 이 브라우저에만 저장됩니다. 결제 연결 준비 중이라 지금은 선택만 기록됩니다. ' +
        '결제가 연결되면 위 버튼의 기본 금액에 이 항목이 더해집니다.</p>' +
      '</div>';
  }

  function paintAddon(box, on) {
    var f = { price: 19900 };
    var baseEl = box.querySelector('[data-addon-part]');
    var sumEl = box.querySelector('[data-addon-sum]');
    var base = 0, m = (box.querySelector('.fo-sum span') || {}).textContent || '';
    m = m.replace(/[^0-9]/g, '');
    base = +m || 19900;
    if (baseEl) baseEl.textContent = on ? '연금술 단계 해석 ' + won(ADDON_PRICE) + '원' : '추가 없음';
    if (sumEl) sumEl.textContent = '합계 ' + won(base + (on ? ADDON_PRICE : 0)) + '원';
  }

  function toggleAddon(box, on) {
    try { localStorage.setItem(ADDON_KEY, on ? '1' : '0'); } catch (e) {}
    paintAddon(box, on);
  }

  /* ⑥ 대문 '무료로 보기' 줄 — 이 함수만 옮기면 배치가 바뀝니다. */
  function entryHTML() {
    return '<div class="st-freeline">' +
      '<p class="fl-k">무료로 보기</p>' +
      '<button class="el-entry" type="button" data-axis="elements">' +
        '<span class="ee-top">' +
          '<span class="ee-marks">' + ELS.map(function (e) { return glyphSVG(e, 15); }).join('') + '</span>' +
          '<b>원소 균형 진단</b>' +
          '<em class="ee-go">열기 ›</em>' +
        '</span>' +
        '<span class="ee-sub">네 원소 비율과 얇은 원소까지</span>' +
      '</button></div>';
  }

  /* ⑦ 공유 카드 데이터 — 생년월일·시각은 넣지 않습니다. 사이트 주소만. */
  /* 받침 유무로 조사를 고릅니다 — '공기이' 같은 어긋남을 막습니다. */
  function hasJong(word) {
    var c = (word || '').charCodeAt((word || '').length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
  function pctText(v) {
    var n = Math.round(v * 10) / 10;
    return (n % 1 === 0) ? String(n) : n.toFixed(1);
  }
  function shareData(t) {
    var el = t.weakest, idx = ELS.indexOf(el);
    var si = ELS.indexOf(t.strongest);
    return {
      kind: '원소 균형 진단',
      title: '나의 네 원소',
      sub: '가장 많이 쓰는 쪽은 ' + t.strongest + ' ' + pctText(t.pct[si]) +
        '% · 가장 덜 쓰는 쪽은 ' + el + ' ' + pctText(t.pct[idx]) + '%',
      ratios: ELS.map(function (e, i) { return { ko: e, pct: t.pct[i] }; }),
      weak: { ko: el, pct: t.pct[idx], line: LINES[el][t.state[el]][0] },
      strongKo: t.strongest, strongPct: t.pct[si],
      art: 'assets/img/witch-alchemist.webp',
      fileTag: '원소-균형-진단',
      link: (window.PROMO ? window.PROMO.link('s/elements.html') : '')
    };
  }
  function shareBtnHTML() {
    if (!window.PROMO) return '';
    return '<button class="el-share" type="button" data-elements-share><i>↗</i>이 결과 공유 카드로 남기기</button>';
  }

  /* ── 6. 진단 화면 ────────────────────────────────────────── */
  function noticeHTML() {
    return '<div class="st-notice" style="margin-top:22px">' +
      '<span>오락과 자기 이해를 위한 참고이며, 의학적·법적·재무적 조언이 아니에요.</span>' +
      '<span>원소 해석은 사람을 규정하지 않아요. 결정은 당신의 몫이에요.</span>' +
      '<span>생년월일·출생시간은 이 브라우저에만 저장되고 서버로는 전송되지 않아요.</span></div>';
  }

  function formHTML(msg) {
    return '<div class="op-page">' +
      '<p class="el-p">원소 비율은 출생차트에서 나와요. 생년월일만 넣으면 바로 계산하고, 시간을 넣으면 상승궁까지 함께 세요.</p>' +
      '<div class="op-form" style="margin-top:14px"><p class="op-form-k">생년월일 한 번만</p>' +
      (msg ? '<p class="el-warn">' + S.esc(msg) + '</p>' : '') +
      '<p class="lead">시간과 도시는 모르면 그대로 두세요 — 그때는 낮 12시·서울로 계산하고 상승궁은 빼요. 한 번 넣으면 이 브라우저에만 저장돼요.</p>' +
      S.birthFormHTML({ value: S.birth() || {}, submit: '원소 비율 보기' }) + '</div>' +
      '</div>' + noticeHTML();
  }

  /* ── 오늘의 루틴 (무료 · 날짜로 매일 바뀜) ───────────────────
     가장 얇은 원소를 기준으로 두 줄을 골라 보여 줍니다. 날짜가 바뀌면 고르는 줄도 바뀝니다.
     새 데이터를 만들지 않고, 이 파일 안의 네 원소 문장만 씁니다. */
  var ROUTINE = {
    '불': ['아침 햇빛 10분 — 창가에 서서 숨 세 번', '몸을 먼저 움직이기 — 계단 한 층, 스트레칭 3분'],
    '물': ['물 한 잔 더 — 하루 세 번 중 한 번은 따뜻하게', '한 사람에게 오늘 있었던 일 세 문장으로 말해 두기'],
    '공기': ['결정 하나를 내일로 미루고 이유를 한 줄 적기', '창문 열고 5분 — 숨을 길게 내쉬기'],
    '흙': ['눈에 보이는 일 하나 끝내기 — 서랍 한 칸, 지출 한 줄', '오늘 쓴 돈을 한 번 세어 보기']
  };
  function daySeed() {
    var d = new Date();
    return d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();
  }
  /* 받침에 따라 조사를 고릅니다 — '공기을' 같은 어긋남을 막습니다. */
  function josa(word, withJong, noJong) { return hasJong(word) ? withJong : noJong; }
  function routineHTML(t) {
    var el = t.weakest, list = ROUTINE[el] || [];
    if (!list.length) return '';
    var i = daySeed() % list.length;
    var pick = [list[i], list[(i + 1) % list.length]];
    return '<div class="el-sec el-routine">' +
      '<p class="el-k">오늘의 루틴</p>' +
      '<h2 class="el-h2">' + S.esc(el) + josa(el, '을', '를') + ' 오늘 조금 채워 볼까요</h2>' +
      '<ul class="el-rt-l">' + pick.map(function (x) {
        return '<li>' + S.esc(x) + '</li>';
      }).join('') + '</ul>' +
      '<p class="el-note">날마다 바뀝니다. 오늘은 하나만 해 보세요.</p></div>';
  }

  /* ── 원소 궁합 (점수 무료 · 해설 유료) ─────────────────────
     상대의 생년월일만 이 브라우저에 따로 저장합니다. 점수는 두 사람의 원소 비율이
     겹치는 만큼(작은 쪽을 더함)을 100점으로 셉니다. 해설은 종합 리포트와 같은 값(2,900원)
     항목이고, 결제를 연결하기 전에는 화면이 그대로 열려 있습니다. */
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

  function resultHTML(b, t) {
    var el = t.weakest, pW = pctText(t.pct[ELS.indexOf(el)]);
    /* 같은 점수로 가장 얇은 원소가 둘 이상이면 함께 적습니다(숫자가 같으니 한쪽만 말하면 어긋납니다). */
    var tie = ELS.filter(function (k) { return t.weights[k] === t.weights[el] && k !== el; });
    var who = tie.length ? (el + '·' + tie.join('·')) : el;
    var lastKo = tie.length ? tie[tie.length - 1] : el;
    var josa = hasJong(lastKo) ? '이' : '가';
    var tail = (tie.length ? ' 함께' : '') + ' 가장 얇아요';
    return '<img class="el-art" src="' + ALCHEMY_ART + '" width="319" height="480" ' +
      'alt="' + S.esc(ALCHEMY_ALT) + '" decoding="async">' +
      '<p class="el-lead">루나가 전하는 말. ' + S.esc(b.y + '.' + S.pad(b.m) + '.' + S.pad(b.d) +
      (b.unknown ? ' · 시각 모름' : ' · ' + S.pad(b.h) + ':' + S.pad(b.mi)) +
      (b.city ? ' · ' + b.city : '')) +
      ' — 네 출생차트를 네 원소로 나눠 본 비율이에요.</p>' +
      barHTML(t) +
      shareBtnHTML() +
      '<div class="el-sec el-oneline">' +
        '<p class="el-k">가장 덜 쓰는 원소</p>' +
        '<h2 class="el-h2">' + who + josa + tail + ' — ' + pW + '%</h2>' +
        '<p class="el-side">' + el + ' 하나만 더 꺼내 쓰면 균형이 조금 가까워져요.</p>' +
      '</div>' +
      loveHTML(t) +
      cutHTML(t) +
      '<button class="el-rebirth" type="button" data-el-rebirth>생년월일 바꿔서 다시 보기</button>';
  }

  /* 무료 경계 — 앞의 한 문장 뒤에서 끊고, 아래는 목차·분량만 (2026-12-06)
     유료 본문(원소로 읽는 나·일곱 단계·인장)은 이 화면에 싣지 않습니다. */
  function cutHTML(t) {
    var CUT = window.STARLIT_CUT;
    if (!CUT) return '';
    var el = t.weakest, st = t.state[el];
    var lines = LINES[el][st] || [];
    var texts = lines.slice();
    texts.push(REST[el] || '');
    (ROUTINE[el] || []).forEach(function (x) { texts.push(x); });
    STEPS7.forEach(function (s) { texts.push(s.mean); });
    var total = CUT.chars(texts);
    return CUT.html({
      line: ['여기까지. 나머지는 계산이지 이야기가 아니다.', '볼 거면 보겠다고 해라.'],
      toc: [
        { t: '가장 얇은 원소 — 세 문장', s: el + '이 얇을 때 무엇이 먼저 무너지는지', c: lines.length + '문장' },
        { t: '오늘의 루틴', s: '그 원소를 채우는 두 줄', c: (ROUTINE[el] || []).length + '줄' },
        { t: '원소로 읽는 나', s: '강한 원소 · 어울리는 원소 · 쉬어 가는 법', c: '6문장' },
        { t: '일곱 단계 가운데 지금 머문 자리', s: '하소에서 응고까지', c: '7단계' },
        { t: '인장 한 장', s: '덜 꺼내 쓰는 재료를 붙드는 표식', c: '1장' }
      ],
      meta: '5항목 · 약 ' + Math.round(total / 100) * 100 + '자',
      foot: '값은 아직 비어 있습니다 — 원소 해석은 종합 리포트(19,900원) 안 선택 항목 4,900원으로만 있습니다. 결제를 붙이면 이 자리에서 열립니다.'
    });
  }

  /* 유료(종합 리포트) 안으로 옮긴 원소 해석 — 무료에서는 위 비율·한 줄만 보입니다. */
  var PAIR = { '불': '공기', '물': '흙', '공기': '불', '흙': '물' };
  var REST = {
    '불': '불이 얇은 날은 몸을 먼저 챙기는 쪽이 나아요. 잠을 반 시간 당기고, 아침에 햇빛을 오 분만 받아 두세요. 의욕은 그다음에 따라와요.',
    '물': '물이 얇은 날은 감정을 정리하려 들지 말고, 한 사람에게 오늘 있었던 일을 세 문장으로 말해 보세요. 말로 꺼내면 머릿속에서 덜 맴돌아요.',
    '공기': '공기가 얇은 날은 결론을 서두르지 않는 편이 좋아요. 결정을 하루 미루고, 이유를 한 줄 적어 두면 다음 날 훨씬 쉽게 정해져요.',
    '흙': '흙이 얇은 날은 눈에 보이는 일 하나만 남기세요. 정리한 서랍, 적어 둔 지출 한 줄, 끝낸 작은 일 하나면 충분해요.'
  };
  var SEAL = {
    '불': '붉은 횃불 인장', '물': '은빛 물결 인장', '공기': '푸른 깃 인장', '흙': '청동 열매 인장'
  };

  function paidHTML(t, b) {
    if (!t) return '';
    var el = t.weakest, st = t.state[el], m = META[el];
    var lines = LINES[el][st];
    var pair = PAIR[el] || '공기';
    var card = suitCard(m.suit, birthKey(b || {}));
    /* 받침에 따라 조사를 고릅니다 — '공기과' 같은 어긋남을 막습니다. */
    var jWa = hasJong(el) ? '과' : '와';
    var jEun = hasJong(el) ? '은' : '는';
    var jI = hasJong(el) ? '이' : '가';
    var jEul = hasJong(el) ? '을' : '를';
    var pEun = hasJong(pair) ? '은' : '는';
    var pI = hasJong(pair) ? '이' : '가';
    var sEun = hasJong(t.strongest) ? '은' : '는';
    return '<h2>원소로 읽는 나 — ' + el + jWa + ' ' + t.strongest + '</h2>' +
      '<p class="p">' + S.esc(lines[0]) + ' ' + S.esc(lines[1]) + '</p>' +
      '<p class="p">' + S.esc(lines[2]) + '</p>' +
      '<p class="p">차트를 세어 보니 ' + t.strongest + sEun + ' ' + pctText(t.pct[ELS.indexOf(t.strongest)]) +
        '%로 제일 많아요. 태양·달·상승궁은 두 점씩, 나머지 행성은 한 점씩 세는 방식이거든요. ' +
        '그래서 ' + S.esc(META[t.strongest].short) + ' 쪽으로 기울어 있고, 그 반대편인 ' +
        S.esc(m.short) + jI + ' 얇아요. 잘 풀리는 일과 자꾸 미뤄지는 일이 같은 방향에서 갈리는 이유가 여기 있어요.</p>' +
      '<p class="p">어울리는 원소는 ' + pair + '예요. ' + el + jEul + ' 직접 채우기보다, ' + pair +
        ' 쪽 사람이나 일을 곁에 두면 같은 자리가 덜 비어 보여요. ' + pair + pEun + ' ' +
        S.esc(META[pair].domain) + '의 자리라, ' + el + jI + ' 놓치는 부분을 대신 붙잡아 줘요.</p>' +
      '<p class="p"><b>쉬어가는 법 — </b>' + S.esc(REST[el]) + '</p>' +
      '<p class="p">인장은 ' + S.esc(SEAL[el]) + jEul + ' 골랐어요. ' + el + jI + ' 얇은 차트에 ' + pair +
        '의 결을 더하는 쪽이죠. 인장은 재물이나 성공을 부르는 도구가 아니라, 오늘 어떤 재료를 꺼낼지 떠올리는 표식으로만 쓰세요.</p>' +
      (card ? cardHTML(card, el) : '') +
      alchemyIntroHTML();
  }

  /* ── 7. flow.js 연결 ─────────────────────────────────────── */
  var rebuildFn = null, forceForm = false;

  function make() {
    var b = S.birth();
    if (!b || forceForm) {
      return [{
        id: 'page', k: '원소 진단', t: '원소 균형 진단', hideNext: true,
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
        id: 'page', k: '원소 진단', t: '원소 균형 진단', hideNext: true,
        html: (window.FRAME ? window.FRAME.bar({ birth: b }) : '') + formHTML('출생 정보로 차트를 계산하지 못했어요. 생년월일을 다시 확인해 주세요.'),
        wire: function (host) {
          S.wireBirthForm(host, function () { if (rebuildFn) rebuildFn(); });
        }
      }];
    }
    /* 이 화면도 같은 뼈대 — ① 근거 요약 줄 ④ 계산 기준. 값은 방금 센 그 차트에서만 꺼냅니다. */
    var fctx = { birth: b, chart: ch };
    var fr = window.FRAME;
    return [{
      id: 'page', k: '원소 진단', t: '원소 균형 진단', hideNext: true,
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
      }
    }];
  }

  /* 선택 항목 체크 — 문서 한 곳에서 받습니다(종합 리포트 안 어디에 놓여도 동작). */
  document.addEventListener('change', function (e) {
    var inp = e.target;
    if (!inp || !inp.matches || !inp.matches('[data-addon="alchemy"]')) return;
    var box = inp.closest('[data-addon-box]');
    if (box) toggleAddon(box, !!inp.checked);
  });

  window.ELEMENTS = {
    entryHTML: entryHTML,
    steps: function (rebuild) { rebuildFn = rebuild || rebuildFn; return make; },
    premiumNoteHTML: premiumNoteHTML,
    paidHTML: paidHTML,
    alchemyIntroHTML: alchemyIntroHTML,
    optionHTML: optionHTML,
    toggleAddon: toggleAddon,
    /* 검증용 — 콘솔에서 계산값만 확인할 때 씁니다. 화면은 이 값을 쓰지 않습니다. */
    tally: function (birth) {
      var bb = birth || S.birth();
      var ch = bb ? S.chartOf(bb) : null;
      return ch ? tally(ch) : null;
    },
    STEPS7: STEPS7, LINES: LINES, META: META, WEIGHT: WEIGHT
  };
}());
