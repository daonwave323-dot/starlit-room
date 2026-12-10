/* 별빛 서재 · 풀이 문장 (2026-12-03 · 카테고리판)
   결과를 카테고리 블록으로 나눕니다. 한 블록 = { id, title, paras(4~6문장), action(한 가지) }.
   순서: 총운 → 애정·연애 → 금전·재물 → 일·직업 → 관계·사람 → 주의 → 개운법 → 행운 3종
   타로는 주제(애정·재물·직업·관계)마다 해설 문단이 따로 붙습니다.
   문체는 루나의 존댓말(~해요). 단정·공포 조장·미래 확정·의학·법률·투자 조언 금지.
   같은 문장이 한 화면에서 두 번 나오지 않도록 uniq() 로 거릅니다. */
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  function H(str) {
    var h = 2166136261;
    str = String(str || '');
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function pick(arr, seed) { return arr[seed % arr.length]; }
  function kst() { return S.kstNow(); }
  function seedOf(salt) { return H(S.dateKey(kst()) + '|' + (salt || '')); }
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  var EL = {
    '불': {
      pace: '빠른 쪽', heat: '마음이 먼저 달아오르는',
      love: '좋아하는 마음이 얼굴에 먼저 나오는 편이라, 상대가 아직 마음을 정하지 않았을 때 이 속도가 조금 빠르게 닿을 수 있어요.',
      work: '일은 벌이는 힘이 좋아서 시작이 빠르지만, 마무리에서 힘이 빠지는 순간이 와요.',
      money: '쓰는 폭이 넓어지는 결이라, 큰 지출보다 작은 지출이 겹치는 쪽을 먼저 살펴보세요.',
      care: '말이 먼저 나가고 설명이 뒤따르는 순서를 오늘만 바꿔 보세요.',
      color: '붉은 주황', item: '가벼운 겉옷', place: '볕이 드는 창가'
    },
    '흙': {
      pace: '느린 쪽', heat: '몸이 편해야 마음이 풀리는',
      love: '한 번 정한 마음을 오래 가는 편이라, 오늘은 말보다 함께 있는 시간이 더 잘 통해요.',
      work: '일은 순서를 세우는 데 강하지만, 새로 들어온 일에 자리를 내주기까지 시간이 걸려요.',
      money: '들어오고 나가는 것을 세는 데 강한 결이라, 미뤄 둔 고정 지출을 한 번 정리해 보세요.',
      care: '이미 정해 둔 것을 오늘 안에 바꾸려 하면 하루가 무거워져요.',
      color: '올리브 초록', item: '손에 쥐는 작은 수첩', place: '익숙한 책상 앞'
    },
    '공기': {
      pace: '가벼운 쪽', heat: '말로 옮기면서 정리되는',
      love: '설명이 잘 통하는 대신, 설명이 길어지면 마음이 흐려져요. 오늘은 한 문장으로 줄여 보세요.',
      work: '일은 사람을 잇고 정보를 옮기는 쪽에서 빛나요. 다만 확인하지 않은 것을 옮기면 오해가 생겨요.',
      money: '정보를 비교하다 지출이 늘 수 있는 결이라, 예산을 먼저 정하고 보는 편이 좋아요.',
      care: '머릿속에서만 정리하고 말하지 않으면, 상대는 아무것도 모른 채 하루를 보내요.',
      color: '옅은 하늘', item: '메모 한 장', place: '사람이 적은 자리'
    },
    '물': {
      pace: '깊은 쪽', heat: '기억이 오래 남는',
      love: '상대의 기분을 자기 것처럼 받는 결이라, 다정함과 휩쓸림 사이에 선을 하나 그어 두세요.',
      work: '일은 눈치로 먼저 알아채는 힘이 좋아요. 다만 혼자 다 떠안으면 마지막에 지쳐요.',
      money: '마음이 흔들릴 때 지출이 따라 흔들리는 결이라, 결제 전에 하루만 두고 보세요.',
      care: '괜찮은 척하는 말이 오늘 가장 비싼 지출이에요. 한 사람에게는 사실대로 말해 보세요.',
      color: '짙은 청록', item: '따뜻한 물 한 잔', place: '조용한 저녁'
    }
  };
  function elOf(sign) { return EL[S.ELEM[sign] || '공기'] || EL['공기']; }

  var LUCK = {
    aries: ['붉은 주황', '3', '가벼운 겉옷', '볕이 드는 창가'],
    taurus: ['올리브 초록', '6', '손에 쥐는 작은 수첩', '익숙한 책상 앞'],
    gemini: ['옅은 하늘', '5', '메모 한 장', '사람이 적은 자리'],
    cancer: ['은은한 은색', '2', '따뜻한 물 한 잔', '집 안의 조용한 구석'],
    leo: ['금빛 노랑', '1', '작은 거울', '사람이 모이는 자리'],
    virgo: ['연한 베이지', '8', '정리한 서랍 하나', '정돈된 책상'],
    libra: ['연분홍', '7', '향이 옅은 손수건', '창가의 두 사람 자리'],
    scorpio: ['짙은 자주', '9', '오래 쓴 펜', '불을 낮춘 방'],
    sagittarius: ['짙은 남색', '4', '가벼운 신발', '익숙하지 않은 길'],
    capricorn: ['짙은 회갈색', '10', '오래된 시계', '한 번도 않았던 자리'],
    aquarius: ['푸른 보라', '11', '작은 공책', '낯선 사람이 있는 자리'],
    pisces: ['물빛 청록', '12', '손에 쥔 조약돌', '물가나 조용한 밤']
  };

  var VOICE = {
    aries: ['먼저 움직이는 사람은 가끔 혼자 남아요. 그래서 오늘은 한 사람에게 먼저 물어보는 쪽을 골라 보세요.',
      '빠른 걸음이 늘 정답은 아니에요. 오늘은 한 번 쉬어 가는 걸음이 더 멀리 가요.'],
    taurus: ['오래 지키는 사람은 바꾸는 데 시간이 걸려요. 그 시간이 느린 게 아니라 단단한 거예요.',
      '오늘은 새로 무엇을 더하기보다, 이미 가진 것 하나를 오래 쓰는 쪽이 잘 맞아요.'],
    gemini: ['말로 정리하는 사람은 말이 끝나야 마음이 정리돼요. 오늘은 한 사람에게 끝까지 말해 보세요.',
      '생각이 많다는 건 방향이 많다는 뜻이에요. 오늘은 그중 하나만 골라 걸어 보세요.'],
    cancer: ['기억이 오래 남는 사람은 오늘의 작은 말도 오래 들고 가요. 그래서 다정한 말을 먼저 골라 보세요.',
      '돌보는 마음이 큰 만큼, 오늘은 자기 몫을 남겨 두는 것도 필요해요.'],
    leo: ['잘한 일을 스스로 알아봐 주는 말 한마디가 오늘을 오래 데워 줘요.',
      '오늘은 누군가의 인정을 기다리기 전에, 내가 먼저 나를 알아봐 주세요.'],
    virgo: ['정리하는 사람은 어지러운 자리에서 먼저 지쳐요. 오늘은 한 칸만 정리해도 충분해요.',
      '고치고 싶은 게 많아도 오늘은 하나만 고르면 돼요. 그 하나가 나머지를 데려가거든요.'],
    libra: ['맞추는 사람은 자기 목소리를 늦게 내요. 오늘은 한 번은 먼저 말해 보세요.',
      '두 사람 사이의 균형은 한쪽이 참는 것으로는 오래 못 가요. 오늘은 하고 싶은 것을 말해 보세요.'],
    scorpio: ['깊이 보는 사람은 겉으로 드러나지 않는 것을 먼저 알아요. 오늘은 그중 하나를 말로 꺼내 보세요.',
      '덮어 둔 마음은 사라지지 않고 자리만 옮겨요. 오늘은 한 줄만 적어 두세요.'],
    sagittarius: ['멀리 보는 사람은 지금 자리가 답답할 때가 많아요. 오늘은 떠날 이유를 한 줄 적어 두세요.',
      '넓히는 마음이 좋아도, 오늘은 한 자리에 오래 앉아 있는 연습이 도움이 돼요.'],
    capricorn: ['오래 쌓는 사람은 쉬는 것도 일처럼 해요. 오늘은 아무것도 하지 않는 시간을 하나 두세요.',
      '책임을 먼저 배운 사람은 자기를 마지막에 두기 쉬워요. 오늘은 자기 몫을 먼저 챙겨 보세요.'],
    aquarius: ['한 걸음 떨어져 보는 사람은 정리가 늦어도 결론은 정확해요. 오늘은 결론을 서두르지 마세요.',
      '다르게 보는 것이 무기라면, 오늘은 그 이유를 한 줄 덧붙여 보세요. 그게 설명이 돼요.'],
    pisces: ['경계가 얇은 사람은 남의 기분을 먼저 받아요. 오늘은 이건 내 감정이 아니라는 말을 한 번 해 보세요.',
      '느끼는 힘은 좋지만, 오늘은 느낀 것과 해야 할 것을 종이에 나눠 적어 보세요.']
  };

  var CARE = {
    '불': '오늘은 한 번 더 듣는 쪽이 이겨요. 대답하기 전에 숨을 한 번 세어 보세요.',
    '흙': '오늘은 바꾸지 않아도 되는 것을 그대로 두는 연습이 필요해요.',
    '공기': '오늘은 설명을 줄이고 확인을 늘려 보세요. 같은 말을 두 번 하는 편이 나아요.',
    '물': '오늘은 감정과 사실을 한 줄씩 나눠 적어 보세요. 그 사이에서 답이 보여요.'
  };

  /* 공감 문장 — 상황을 짚어 주되 단정하지는 않는 말 */
  var EMPATHY = {
    total: [
      '요즘 아침에 일어나자마자 밀린 일부터 세고 있다면, 오늘은 그 순서를 한 번 바꿔 보세요.',
      '하루가 길게 느껴지는 날이 있다면, 그건 게을러서가 아니라 안고 있는 것이 많아서예요.',
      '잘하고 있는데도 자꾸 뒤처지는 느낌이 든다면, 오늘은 남의 속도가 아니라 내 속도를 재 보세요.',
      '아무 일도 없는데 마음이 무거운 날이 있어요. 그런 날은 이유를 찾기보다 몸을 먼저 쉬게 해 주세요.'
    ],
    love: [
      '요즘 누군가에게 보낼 말을 쓰다가 지운 적이 있다면, 오늘은 짧게라도 보내 보세요.',
      '좋아하는데 표현이 늦어서 손해를 본 적이 있다면, 오늘은 한 문장만 먼저 꺼내 보세요.',
      '연락이 뜸해진 사람이 마음에 남아 있다면, 그 사람을 재촉하기보다 이유를 한 번 물어보세요.',
      '괜찮다고 말하고 돌아서서 혼자 정리한 밤이 있었다면, 오늘은 그 마음을 한 사람에게 보여 주세요.'
    ],
    money: [
      '요즘 결제 알림을 확인하기 싫어서 미루고 있다면, 오늘은 한 번만 눈으로 세어 보세요.',
      '사고 싶은 것을 장바구니에만 두고 닫은 적이 있다면, 그 습관이 이미 돈을 지키고 있어요.',
      '이번 달에 예상보다 많이 나간 곳이 하나 있다면, 그 한 곳만 정리해도 다음 달이 달라져요.',
      '남에게 쓰는 돈은 아끼지 않으면서 내 것에는 인색한 편이라면, 오늘은 나에게 작은 하나를 사 주세요.'
    ],
    work: [
      '요즘 하기 싫은 일을 미루다가 밤에 몰아서 한 적이 있다면, 오늘은 그 일을 아침으로 옮겨 보세요.',
      '열심히 하는데 알아봐 주는 사람이 없다고 느낀다면, 오늘은 한 사람에게 내가 한 일을 말해 보세요.',
      '같은 일을 반복하는 것 같아 지루하다면, 그 반복 안에서 하나만 다르게 해 보세요.',
      '회의에서 하고 싶은 말을 삼킨 적이 있다면, 오늘은 한 문장으로 준비해 가 보세요.'
    ],
    relation: [
      '답장을 미뤄 둔 사람이 한 명 있다면, 오늘 그 사람에게 짧게 안부를 물어보세요.',
      '가까운 사람에게 고맙다는 말을 아직 못 했다면, 오늘은 그 말을 먼저 꺼내 보세요.',
      '설명하지 않아도 알 거라고 생각했던 사람이 서운해한 적이 있다면, 오늘은 한 번 설명해 주세요.',
      '사람을 만나고 나면 기운이 빠지는 날이 있다면, 만나는 수를 줄이는 것도 방법이에요.'
    ],
    care: [
      '요즘 잠들기 전에 하지 않은 말을 다시 하는 날이 많다면, 그중 하나만 종이에 적어 두세요.',
      '화가 났을 때 말이 아니라 표정이 먼저 굳는 편이라면, 오늘은 입으로 한 번 말해 보세요.',
      '괜찮다는 말을 습관처럼 하고 있다면, 오늘은 한 번만 다르게 대답해 보세요.',
      '누군가의 기분을 살피느라 내 기분을 마지막에 두고 있다면, 오늘은 순서를 바꿔 보세요.'
    ]
  };

  function item(id, title, paras, action) {
    return { id: id, title: title, paras: [].concat(paras || []).filter(Boolean), action: action || '' };
  }

  function signBlocks(sid) {
    var s = S.signOf(sid) || {};
    var B = s.blocks || [];
    function find(k, i) {
      var list = B.filter(function (b) { return b.k === k; });
      return list[i || 0] || { s: [] };
    }
    return { s: s, ego1: find('성격', 0), ego2: find('성격', 1), rel1: find('관계', 0), rel2: find('관계', 1), work: find('일', 0), care: find('조심할 점', 0) };
  }

  function weekBlock() {
    var now = kst(), rows = [];
    for (var i = 1; i <= 6; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      var p = S.posAt('moon', S.jdAt(d.getFullYear(), d.getMonth() + 1, d.getDate(), 12));
      rows.push({ d: d, ko: p.signKo, el: S.ELEM[p.sign] });
    }
    var easy = [], hard = [];
    rows.forEach(function (r) {
      if (r.el === '불' || r.el === '공기') easy.push(WEEK[r.d.getDay()] + '요일'); else hard.push(WEEK[r.d.getDay()] + '요일');
    });
    var firstEl = EL[rows[0].el] || EL['공기'];
    return [
      '이번 주는 ' + WEEK[rows[0].d.getDay()] + '요일, 달이 ' + rows[0].ko + '에 있는 날부터 시작해서 ' + rows[rows.length - 1].ko + ' 쪽으로 넘어가요.',
      '초반은 ' + firstEl.heat + ' 결이 이어져서, ' + ((rows[0].el === '물' || rows[0].el === '흙') ? '말보다 손이 먼저 움직이는 쪽이 편해요.' : '말과 움직임이 함께 빨라지는 쪽이 편해요.'),
      '속도를 내기 좋은 날은 ' + (easy.length ? easy.join(' · ') + '이고, ' : '') +
        (hard.length ? '한 박자 늦추는 게 좋은 날은 ' + hard.join(' · ') + '이에요.' : '모든 날이 무난한 편이에요.'),
      '주 중반에 한 번은 미뤄 둔 연락을 보내 보세요. 이번 주 안에 답이 오는 쪽이 많아요.',
      '주말에는 새로 시작하기보다 이번 주에 벌인 일 하나를 접어 두면 다음 주가 가벼워져요.'
    ];
  }

  function luckBlock(sid) {
    var L = LUCK[sid] || LUCK.aquarius;
    var el = EL[S.ELEM[sid] || '공기'];
    return [
      '오늘의 색은 ' + josa(L[0], '이에요', '예요') + '. 옷이나 손에 닿는 것 하나만 그 색으로 두어도 마음이 정돈되는 쪽이라, 오늘 눈에 잘 띄는 자리 하나에 두어 보세요.',
      '숫자는 ' + josa(L[1], '을', '를') + ' 기억해 두세요. 시각이나 고르는 자리에서 이 숫자가 보이면 그쪽을 골라도 좋아요.',
      '작은 물건은 ' + josa(L[2], '이', '가') + ' 잘 맞아요. 오늘 새로 사기보다 이미 가진 것 중에서 고르세요.',
      '머무는 자리는 ' + josa(L[3], '이', '가') + ' 편해요. ' + el.color + ' 계열의 빛이 있는 곳이면 더 좋아요.',
      '행운은 멀리 있는 게 아니라 손에 닿는 작은 것에서 와요. 오늘은 그 하나만 챙겨 보세요.'
    ];
  }

  function voiceBlock(sid, seed) {
    var v = VOICE[sid] || VOICE.aquarius;
    var second = pick([v[0], v[1]], seed);
    var first = second === v[0] ? v[1] : v[0];
    return [first, second,
      '오늘 하루가 길게 느껴지면, 이 두 문장 중 하나만 기억해 두세요. 나머지는 내일의 제가 이어서 말해 드릴게요.'];
  }

  /* ---------- 오늘 ---------- */
  function todayCats(ctx, o) {
    o = o || {};
    var ch = ctx.chart;
    var sid = (ch && ch.planets && ch.planets[0]) ? ch.planets[0].sign : 'aquarius';
    var sb = signBlocks(sid), el = elOf(sid), seed = seedOf('today' + sid);
    var f = (window.CONTENT && CONTENT.todayFacts) ? CONTENT.todayFacts() : null;
    var moonEl = f ? (EL[S.ELEM[f.moon.sign]] || EL['공기']) : el;
    var lunar = (window.LUNA_DAILY && LUNA_DAILY.moon && f && LUNA_DAILY.moon[f.moon.sign]) || null;
    var score = o.score || 70, band = o.band || '무난한 날';
    var phaseKo = f && f.phase ? f.phase.ko : '오늘의 달';

    return [
      item('total', '총운', [
        '오늘 온도는 ' + score + '도, ' + band + ' 쪽이에요. 이 숫자는 하루를 재는 자가 아니라, 오늘 어느 쪽으로 힘을 쓰면 덜 지치는지 알려 주는 눈금이에요.',
        lunar ? lunar.end : '오늘은 마음이 한쪽으로 크게 기울지 않고 평소의 결을 지켜요.',
        (f && f.aspects && f.aspects[0])
          ? '달이 만드는 ' + f.aspects[0].ko + '의 각이 오늘의 흐름을 거들어요. ' +
            ((window.LUNA_DAILY && LUNA_DAILY.aspectHelp && LUNA_DAILY.aspectHelp[f.aspects[0].key]) || '')
          : '오늘은 큰 각 없이 흘러가서, 정한 순서대로 하루를 보내기 좋아요.',
        '태어난 날의 해가 ' + S.SIGN_KO[sid] + '인 당신에게 오늘은 ' + phaseKo + '의 결이 겹쳐요. 그래서 ' + sb.s.sunOne,
        pick(EMPATHY.total, seed)
      ], '오늘 아침에 할 일을 셋에서 둘로 줄여 보세요.'),

      item('love', '애정 · 연애', [
        sb.rel1.s[0],
        '오늘은 ' + moonEl.love,
        sb.rel1.s[1],
        pick(EMPATHY.love, seed + 1),
        '오늘은 좋아한다는 말 대신, 상대가 편해지는 자리를 하나 만들어 주는 쪽이 오래 남아요.'
      ], '마음에 있는 사람에게 짧은 안부 한 줄을 보내 보세요.'),

      item('money', '금전 · 재물', [
        '오늘 돈의 결은 ' + (f && (f.moon.sign === 'taurus' || f.moon.sign === 'virgo' || f.moon.sign === 'capricorn') ? '세는 쪽에 힘이 붙는 날이에요. 들어오고 나간 것을 정리하기 좋아요.' : '쓰는 쪽에 마음이 먼저 가는 날이에요. 결제 전에 한 번 멈추는 것만으로 충분해요.'),
        el.money,
        pick(EMPATHY.money, seed + 2),
        '오늘 새로 결제할 것이 있다면 장바구니에 하루만 두고 보세요. 내일도 필요하면 그때 사도 늦지 않아요.',
        '돈은 버는 것보다 새는 곳을 아는 쪽이 오래 남아요. 오늘은 정기 결제 하나만 확인해 보세요.'
      ], '지출 앱에서 이번 달 반복 결제 한 건을 확인해 보세요.'),

      item('work', '일 · 직업', [
        sb.work.s[0],
        '오늘 하루는 ' + ((kst().getDay() === 0 || kst().getDay() === 6) ? '쉬는 날의 결이라, 일을 새로 벌이기보다 정리하는 쪽이 잘 맞아요.' : WEEK[kst().getDay()] + '요일의 결이라, 미뤄 둔 하나를 꺼내기 좋아요.'),
        sb.work.s[1],
        pick(EMPATHY.work, seed + 3),
        el.work
      ], '미뤄 둔 일 하나를 십 분만 손대 보세요.'),

      item('relation', '관계 · 사람', [
        sb.rel2.s[0],
        sb.rel2.s[1],
        pick(EMPATHY.relation, seed + 4),
        '오늘은 사람을 많이 만나는 것보다, 한 사람과 오래 이야기하는 쪽이 남는 게 있어요.',
        '가까운 사람에게 고맙다고 말할 일이 하나쯤은 있었을 거예요. 오늘 그 말을 꺼내 보세요.'
      ], '고맙다고 말하지 못한 사람에게 한 줄을 보내 보세요.'),

      item('care', '주의', [
        sb.care.s[0],
        sb.care.s[1],
        CARE[S.ELEM[sid] || '공기'],
        pick(EMPATHY.care, seed + 5),
        '오늘 하루만은 결론을 내리기 전에 한 사람에게 먼저 물어보세요. 혼자 정한 답이 틀렸을 때보다, 물어본 답이 늦었을 때 후회가 적어요.'
      ], '오늘은 중요한 결정을 하나만 미뤄 두세요.'),

      item('action', '개운법', [
        '오늘의 개운법은 하나예요. 아침에 물 한 잔을 마시고, 오늘 꼭 해야 할 일을 종이에 하나만 적는 것.',
        '적을 때는 "해야 한다"가 아니라 "오늘 이것만 하면 된다"로 써 보세요. 같은 일도 문장이 바뀌면 무게가 달라져요.',
        '저녁에는 그 한 줄 옆에 했는지 안 했는지만 표시하면 돼요. 못 했으면 내일로 옮기면 되고요.',
        '이 작은 의식이 하루의 방향을 잡아 줘요. 크게 바꾸지 않아도 돼요.'
      ], '아침에 물 한 잔, 오늘 할 일 한 줄 적기.'),

      item('week', '이번 주 흐름', weekBlock(), '이번 주 안에 미뤄 둔 연락 하나를 보내 보세요.'),

      item('luck', '행운 3종', luckBlock(sid), '오늘의 색을 손에 닿는 것 하나에 두어 보세요.'),

      item('voice', '마녀의 한마디', voiceBlock(sid, seed), '')
    ];
  }

  /* ---------- 별자리 ---------- */
  function signCats(ctx, sid) {
    var sb = signBlocks(sid), s = sb.s, el = elOf(sid), seed = seedOf('sign' + sid);
    var other = S.SIGNS.filter(function (x) { return S.ELEM[x] === S.ELEM[sid] && x !== sid; }).slice(0, 3);
    var rival = { aries: 'libra', taurus: 'scorpio', gemini: 'sagittarius', cancer: 'capricorn', leo: 'aquarius', virgo: 'pisces', libra: 'aries', scorpio: 'taurus', sagittarius: 'gemini', capricorn: 'cancer', aquarius: 'leo', pisces: 'virgo' }[sid];

    return [
      item('total', '총운', [
        s.ko + '의 오늘은 ' + el.pace + '으로 흘러요. ' + s.sunOne,
        sb.ego1.s[0], sb.ego1.s[1],
        pick(EMPATHY.total, seed),
        '당신은 하루의 결이 크게 흔들리지 않는 대신, 한 번 정한 방향을 오래 가요. 그래서 오늘 정한 작은 하나가 다음 주까지 이어질 수 있어요.',
        '오늘은 ' + s.todo
      ], '오늘의 방향을 한 줄로 적어 두세요.'),

      item('love', '애정 · 연애', [
        sb.rel1.s[0], sb.rel1.s[1],
        pick(EMPATHY.love, seed + 1),
        '같은 원소인 ' + other.map(function (x) { return S.SIGN_KO[x]; }).join(' · ') + '와는 설명을 덜 해도 통해요. 반대로 ' + S.SIGN_KO[rival] + '는 같은 것을 다르게 봐서, 오늘은 확인하는 말이 특히 필요해요.',
        '오늘은 좋아한다는 말보다, 상대가 편해지는 자리를 하나 만들어 주는 쪽이 오래 남아요.'
      ], '좋아하는 사람에게 편한 자리 하나를 만들어 주세요.'),

      item('money', '금전 · 재물', [
        '돈은 ' + s.el + '의 방식으로 움직여요. 크게 벌이는 것보다 어디서 새는지가 먼저 보이는 자리예요.',
        el.money,
        pick(EMPATHY.money, seed + 2),
        '당신은 돈을 크게 쓰기보다 결정을 미루는 쪽에서 손해를 봐요. 오늘은 하나만 정해 보세요.',
        '고정 지출과 변동 지출을 나눠 적어 보면, 어디서 마음이 흔들리는지 보여요.'
      ], '이번 달 고정 지출을 종이에 한 번 적어 보세요.'),

      item('work', '일 · 직업', [
        sb.work.s[0], sb.work.s[1],
        '일에서 쓰는 힘은 ' + el.work,
        pick(EMPATHY.work, seed + 3),
        sb.work.s[2]
      ], '오늘 미뤄 둔 일 하나에 십 분만 쓰세요.'),

      item('relation', '관계 · 사람', [
        sb.rel2.s[0], sb.rel2.s[1],
        pick(EMPATHY.relation, seed + 4),
        '여기서 자주 놓치는 건 상대의 속도예요. 오늘은 내 속도를 한 번 설명해 보세요.',
        '관계는 맞히는 게 아니라 확인하는 쪽에 가까워요. 모르면 물어보세요.'
      ], '서운했던 일 하나를 사실과 감정으로 나눠 말해 보세요.'),

      item('care', '주의', [
        sb.care.s[0], sb.care.s[1],
        CARE[s.el || '공기'],
        pick(EMPATHY.care, seed + 5),
        '오늘은 혼자 결론을 내리지 마세요. 한 사람에게 말하는 것만으로도 절반은 정리돼요.'
      ], '오늘은 결론을 내일로 미뤄 두세요.'),

      item('action', '개운법', [
        '이 별에게 오늘 맞는 개운법은 "하나만 남기기"예요. 책상 위, 휴대폰 첫 화면, 가방 안 중 한 곳을 골라 하나만 남겨 보세요.',
        '비우는 게 아니라 고르는 쪽이에요. 무엇을 남길지 고르면, 나머지는 따라 정리돼요.',
        '저녁에 그 자리를 다시 보면 아침보다 마음이 가벼워져 있을 거예요.',
        '이 별은 정돈된 자리에서 힘을 내요. 오늘은 그 자리를 하나만 만들어 주세요.'
      ], '책상·휴대폰 첫 화면·가방 중 한 곳만 정리하기.'),

      item('week', '이번 주 흐름', weekBlock(), '이번 주 안에 한 사람에게 먼저 연락해 보세요.'),

      item('luck', '행운 3종', luckBlock(sid), '오늘의 색을 하나 골라 두세요.'),

      item('voice', '마녀의 한마디', voiceBlock(sid, seed), '')
    ];
  }

  /* ---------- 차트 ---------- */
  function chartCats(ctx) {
    var ch = ctx.chart, p = (ch && ch.planets) || [];
    if (!p.length) return [];
    var sun = p[0], moon = p[1], ven = p[3], mars = p[4], sat = p[6];
    var sunS = signBlocks(sun.sign), moonS = signBlocks(moon ? moon.sign : sun.sign);
    var el = elOf(sun.sign), seed = seedOf('chart' + sun.sign);

    return [
      item('total', '총운', [
        '태양은 ' + sun.signKo + '. ' + sunS.s.sunOne,
        '달은 ' + moon.signKo + '. ' + moonS.s.moonOne,
        '이 둘이 함께 있으면 겉으로 보이는 결과 속에서 반응하는 결이 달라요. 그래서 결정을 내릴 때 무엇이 먼저 움직이는지 알아 두는 것이 도움이 돼요.',
        pick(EMPATHY.total, seed),
        '오늘은 ' + sunS.s.todo
      ], '오늘의 결정 하나를 적고, 내일 다시 보세요.'),

      item('love', '애정 · 연애', [
        '관계는 금성과 달이 함께 봐요. 금성은 ' + (ven ? ven.signKo : sun.signKo) + '에 있어서 ' + (ven ? signBlocks(ven.sign).rel1.s[0] : sunS.rel1.s[0]),
        moonS.rel1.s[0],
        pick(EMPATHY.love, seed + 1),
        '좋아하는 마음이 드러나는 방식과, 마음이 상했을 때 물러나는 방식이 서로 다를 수 있어요. 오늘은 그 둘을 한 번 나눠서 말해 보세요.',
        '가까운 사람에게는 설명을 조금 더 붙이는 편이 오해를 줄여요.'
      ], '좋아하는 사람에게 내가 편해지는 방식을 한 줄로 알려 주세요.'),

      item('money', '금전 · 재물', [
        '돈은 ' + sun.signKo + '와 ' + (sat ? sat.signKo : sun.signKo) + '의 자리가 함께 봐요.',
        el.money,
        pick(EMPATHY.money, seed + 2),
        '이 자리는 버는 힘보다 지키는 습관을 먼저 봐요. 오늘은 새는 곳 하나만 막아 보세요.',
        '큰 결정은 하루 두고 보는 편이 이 자리에 잘 맞아요.'
      ], '이번 달 새는 돈 한 곳을 찾아 막아 보세요.'),

      item('work', '일 · 직업', [
        '일은 화성과 토성이 봐요. 화성은 ' + (mars ? mars.signKo : sun.signKo) + ', 토성은 ' + (sat ? sat.signKo : sun.signKo) + '에 있어요.',
        signBlocks(mars ? mars.sign : sun.sign).work.s[0],
        signBlocks(sat ? sat.sign : sun.sign).work.s[1],
        pick(EMPATHY.work, seed + 3),
        '오늘은 새로 벌이기보다 이미 하고 있는 일의 순서를 한 번 정리해 보세요.'
      ], '하고 있는 일의 순서를 종이에 한 번 적어 보세요.'),

      item('relation', '관계 · 사람', [
        sunS.rel2.s[0],
        moonS.rel2.s[0],
        pick(EMPATHY.relation, seed + 4),
        '가까운 사람에게 설명을 아끼는 쪽이에요. 오늘은 한 번 더 설명해 보세요.',
        '관계에서 반복되는 장면이 있다면, 상대를 바꾸기보다 내 문장을 바꾸는 쪽이 빨라요.'
      ], '반복되는 장면에서 하던 말 하나를 바꿔 보세요.'),

      item('care', '주의', [
        sunS.care.s[0], sunS.care.s[1],
        CARE[S.ELEM[sun.sign] || '공기'],
        pick(EMPATHY.care, seed + 5),
        '차트는 타고난 자리를 보여 줄 뿐, 오늘의 선택을 정해 주지는 않아요. 오늘의 결정은 오늘의 당신 몫이에요.'
      ], '오늘은 중요한 결정을 하나만 남겨 두세요.'),

      item('action', '개운법', [
        '이 차트에 오늘 맞는 개운법은 "몸을 먼저 움직이기"예요. 결정이 안 될 때 십 분만 걸어 보세요.',
        '걸으면서 떠오른 것을 잊지 않도록 한 줄 적어 두면 좋아요. 결론은 그 뒤에 오는 쪽이 많아요.',
        '몸이 먼저 움직이면 머리의 순서도 따라 정리돼요.',
        '오늘은 앉아서 고민하는 시간을 십 분 줄이고, 걷는 시간을 십 분 늘려 보세요.'
      ], '십 분만 걸으면서 오늘의 결정을 한 번 생각해 보세요.'),

      item('week', '이번 주 흐름', weekBlock(), '이번 주에 몸을 움직이는 시간을 한 번 두세요.'),

      item('luck', '행운 3종', luckBlock(sun.sign), '오늘의 색을 하나 골라 두세요.'),

      item('voice', '마녀의 한마디', voiceBlock(sun.sign, seed), '')
    ];
  }

  /* ---------- 종합 ---------- */
  function fullCats(ctx) {
    var ch = ctx.chart;
    var sid = (ch && ch.planets && ch.planets[0]) ? ch.planets[0].sign : 'aquarius';
    var sunS = signBlocks(sid), el = elOf(sid), seed = seedOf('full' + sid);
    var moonS = (ch && ch.planets && ch.planets[1]) ? signBlocks(ch.planets[1].sign) : sunS;
    var f = (window.CONTENT && CONTENT.todayFacts) ? CONTENT.todayFacts() : null;
    var lunar = (window.LUNA_DAILY && LUNA_DAILY.moon && f) ? LUNA_DAILY.moon[f.moon.sign] : null;

    return [
      item('total', '총운 — 세 축을 겹쳐', [
        '오늘의 하늘은 ' + (lunar ? lunar.end : '평소의 결을 지켜요.'),
        '당신의 해는 ' + S.SIGN_KO[sid] + '예요. ' + sunS.s.sunOne,
        '이번 주 흐름은 ' + el.pace + '이에요. 그래서 오늘은 ' + sunS.s.todo,
        pick(EMPATHY.total, seed),
        '세 축이 같은 쪽을 가리키는 날은 크게 벌이기보다 하나를 골라 깊이 가는 편이 잘 맞아요.',
        '오늘 고른 하나가 이번 주 기준이 돼요.'
      ], '세 축이 함께 가리키는 일 하나를 골라 오늘 시작해 보세요.'),

      item('love', '애정 · 연애', [
        sunS.rel1.s[0], moonS.rel1.s[0],
        pick(EMPATHY.love, seed + 1),
        '겉으로 보이는 방식과 속에서 반응하는 방식이 다르면, 상대는 당신을 두 사람처럼 느껴요.',
        '오늘은 그 둘 중 하나만 골라 설명해 보세요. 둘 다 설명하려 하면 말이 길어져요.',
        sunS.rel2.s[2]
      ], '좋아하는 사람에게 내 방식 하나만 설명해 보세요.'),

      item('money', '금전 · 재물', [
        '돈은 ' + el.money,
        pick(EMPATHY.money, seed + 2),
        '이번 주 흐름은 ' + el.work,
        '오늘은 수입을 늘리는 일보다 새는 곳을 막는 쪽이 빨라요. 정기 결제 하나만 확인해 보세요.',
        '큰 지출은 하루 두고 보고, 작은 지출은 오늘 한 번 세어 보세요.'
      ], '정기 결제 목록을 한 번 훑어보세요.'),

      item('work', '일 · 직업', [
        sunS.work.s[0],
        '이번 주 흐름은 ' + el.work,
        sunS.work.s[1],
        pick(EMPATHY.work, seed + 3),
        '오늘은 새로 시작하는 일보다, 벌여 둔 일 하나를 끝내는 쪽이 다음 주를 가볍게 만들어요.'
      ], '벌여 둔 일 하나를 오늘 끝내 보세요.'),

      item('relation', '관계 · 사람', [
        sunS.rel2.s[0], moonS.rel2.s[0],
        pick(EMPATHY.relation, seed + 4),
        '사람 사이 일은 대개 설명이 모자라서 어긋나요. 오늘은 한 번 더 설명해 보세요.',
        '가까운 사람에게 고맙다는 말을 아직 못 했다면, 오늘이 그날이에요.'
      ], '고맙다고 말하지 못한 사람에게 한 줄을 보내 보세요.'),

      item('care', '주의', [
        sunS.care.s[0], sunS.care.s[1],
        CARE[S.ELEM[sid] || '공기'],
        pick(EMPATHY.care, seed + 5),
        '세 축을 한 번에 보면 무엇을 먼저 해야 할지 헷갈리기 쉬워요. 오늘은 하나만 고르세요.'
      ], '오늘은 하나만 고르고 나머지는 내일로 넘기세요.'),

      item('action', '개운법', [
        '종합 리포트의 개운법은 "순서를 정하기"예요. 오늘 할 일을 셋만 적고, 그중 하나에 표시해 두세요.',
        '표시한 하나를 오전에 끝내면 나머지 둘은 자연스럽게 따라와요.',
        '반대로 셋 다 미루면 저녁에 한꺼번에 몰려와요. 그래서 순서가 중요해요.',
        '오늘은 가장 하기 싫은 것부터 표시해 보세요. 그게 하루를 가장 가볍게 만들어요.'
      ], '오늘 할 일 셋을 적고 가장 하기 싫은 것부터 표시하세요.'),

      item('week', '이번 주 흐름', weekBlock(), '이번 주에 미뤄 둔 연락 하나를 보내 보세요.'),

      item('luck', '행운 3종', luckBlock(sid), '오늘의 색을 하나 골라 두세요.'),

      item('voice', '마녀의 한마디', voiceBlock(sid, seed), '')
    ];
  }

  /* ---------- 타로 ---------- */
  var TOPICS = [
    { id: 'love', ko: '애정', hint: '좋아하는 마음', qs: ['짝사랑 상대 속마음', '지금 만나는 사람과의 진도', '새 인연이 올 시기'] },
    { id: 'reunion', ko: '재회', hint: '끊어진 연락', qs: ['재회 가능성', '상대가 지금 하는 생각', '내가 먼저 연락해도 될까'] },
    { id: 'work', ko: '직장', hint: '일과 처신', qs: ['이직 시기', '상사·동료와의 관계', '면접·평가 결과'] },
    { id: 'money', ko: '재물', hint: '돈과 지출', qs: ['이번 달 수입 흐름', '큰 지출 결정', '새는 돈 주의'] },
    { id: 'relation', ko: '관계', hint: '사람과 거리', qs: ['갈등의 원인', '오해 풀기', '손절할까 말까'] },
    { id: 'self', ko: '자아', hint: '나의 방향', qs: ['지금 내 상태', '올해 남은 흐름', '내년 방향'] },
    { id: 'decision', ko: '선택', hint: '두 갈래 앞에서', qs: ['A냐 B냐', '지금 움직여도 되나', '기다리는 게 나은가'] },
    { id: 'today', ko: '하루', hint: '오늘 하루', qs: ['오늘 하루 총운', '오늘 조심할 것', '오늘 행운 한 줄'] }
  ];
  var POS_LINE = {
    0: '지나온 자리에 놓였어요. 그때 이 결이 어떻게 쓰였는지부터 봐요.',
    1: '지금 자리에 놓였어요. 오늘 당신이 서 있는 곳에서 이 결이 어떻게 드러나는지 봐요.',
    2: '앞으로 자리에 놓였어요. 아직 오지 않은 장면에 이 결이 어떤 모양으로 올지 봐요.'
  };
  var SUIT_HINT = {
    wands: '완드의 카드는 의욕과 일의 방향을 말해요.',
    cups: '컵의 카드는 마음과 관계의 방향을 말해요.',
    swords: '소드의 카드는 생각과 말의 방향을 말해요.',
    pentacles: '펜타클의 카드는 돈과 몸의 방향을 말해요.',
    '': '메이저 아르카나는 이 일의 큰 방향을 말해요.'
  };
  var TOPIC_LINE = {
    love: {
      what: '이 카드를 애정 자리에서 읽으면, 마음이 어느 쪽으로 기우는지가 먼저 보여요.',
      here: '지금 마음에 있는 사람과의 거리를 이 카드에 비추어 보세요.',
      care: '좋아하는 마음이 급해질 때 이 카드의 결이 가장 흐려져요.',
      act: '이번 주에는 마음에 있는 사람에게 한 번 먼저 말을 걸어 보세요.',
      emp: '요즘 답장을 쓰다가 지운 적이 있다면, 이 카드는 그 이유를 말해 줘요.'
    },
    money: {
      what: '이 카드를 재물 자리에서 읽으면, 들어오고 나가는 흐름의 결이 먼저 보여요.',
      here: '지금 통장과 지갑의 상태를 이 카드에 비추어 보세요.',
      care: '돈이 급할 때 이 카드의 결이 반대로 뒤집히기 쉬워요.',
      act: '이번 주에는 이번 달 지출을 한 번 세어 보세요.',
      emp: '요즘 결제 알림을 확인하기 싫어서 미뤘다면, 이 카드는 그 자리를 짚어요.'
    },
    work: {
      what: '이 카드를 직업 자리에서 읽으면, 일의 방향과 쓰는 힘의 결이 먼저 보여요.',
      here: '지금 맡고 있는 일을 이 카드에 비추어 보세요.',
      care: '일이 몰릴 때 이 카드의 결이 가장 흐려져요.',
      act: '이번 주에는 미뤄 둔 업무 하나에 십 분만 쓰세요.',
      emp: '요즘 하기 싫은 일을 밤에 몰아서 했다면, 이 카드는 그 순서를 봐요.'
    },
    relation: {
      what: '이 카드를 관계 자리에서 읽으면, 사람과의 거리가 어떻게 잡히는지가 먼저 보여요.',
      here: '지금 가까운 사람과의 거리를 이 카드에 비추어 보세요.',
      care: '설명을 아낄 때 이 카드의 결이 오해로 바뀌기 쉬워요.',
      act: '이번 주에는 답장을 미룬 사람에게 짧게 안부를 물어보세요.',
      emp: '설명하지 않아도 알 거라고 생각했던 사람이 있다면, 이 카드는 그 장면을 봐요.'
    },
    mind: {
      what: '이 카드를 속마음 자리에서 읽으면, 겉으로 나온 말 뒤에 있는 결이 먼저 보여요.',
      here: '지금 마음에 걸리는 사람이 말하지 않은 것을 이 카드에 비추어 보세요.',
      care: '상대의 속을 짐작으로 채울 때 이 카드의 결이 흐려져요.',
      act: '이번 주에는 짐작 대신 한 번 물어보세요. 짧게 물어도 충분해요.',
      emp: '그 사람이 요즘 말수가 줄었다면, 이 카드는 그 이유를 짚어 줘요.'
    },
    reunion: {
      what: '이 카드를 재회 자리에서 읽으면, 끊어진 연락이 다시 이어질 때의 결이 보여요.',
      here: '지금 끊긴 그 사람과의 시간을 이 카드에 비추어 보세요.',
      care: '그리움과 미련을 구분하지 못할 때 이 카드의 결이 흔들려요.',
      act: '이번 주에는 연락하기 전에, 왜 연락하고 싶은지 먼저 적어 보세요.',
      emp: '지우지 못한 대화를 다시 열어 본 적이 있다면, 이 카드는 그 마음을 봐요.'
    },
    decision: {
      what: '이 카드를 결정 자리에서 읽으면, 두 갈래 중 어느 쪽에 무게가 실리는지가 보여요.',
      here: '지금 앞에 놓인 두 갈래를 이 카드에 비추어 보세요.',
      care: '결정을 미루는 것도 결정이라는 점을 잊을 때 이 카드가 흔들려요.',
      act: '이번 주에는 두 선택의 결과를 종이에 나란히 적어 보세요.',
      emp: '며칠째 같은 자리에서 결정을 미루고 있다면, 이 카드는 그 자리를 봐요.'
    },
    self: {
      what: '이 카드를 자아 자리에서 읽으면, 지금 나를 움직이는 힘이 어느 쪽인지가 먼저 보여요.',
      here: '지금의 상태를 이 카드에 비추어 보세요.',
      care: '남의 기준으로 나를 잴 때 이 카드의 결이 흐려져요.',
      act: '이번 주에는 나를 위한 시간을 한 번, 짧게라도 떼어 두세요.',
      emp: '요즘 나를 돌보는 일이 마지막 순서가 되어 있다면, 이 카드는 그 자리를 봐요.'
    },
    today: {
      what: '이 카드를 오늘 자리에서 읽으면, 하루의 결이 어느 쪽으로 흐르는지가 먼저 보여요.',
      here: '지금 이 시간의 상태를 이 카드에 비추어 보세요.',
      care: '오늘의 기분을 오늘의 결론으로 착각할 때 이 카드가 흐려져요.',
      act: '이번 주에는 하루에 한 번, 오늘 한 일 하나를 스스로 알아봐 주세요.',
      emp: '오늘 아침부터 마음이 무거웠다면, 이 카드는 그 무게가 어디서 왔는지 봐요.'
    }
  };

  function josa(word, a, b) {
    var s = String(word || '');
    if (!s) return s + b;
    var ch = s.charAt(s.length - 1), cc = ch.charCodeAt(0);
    if (cc >= 0xAC00 && cc <= 0xD7A3) return s + (((cc - 0xAC00) % 28 !== 0) ? a : b);
    /* 숫자로 끝나면 읽는 소리로 조사를 고른다 — '컵 3은' · '소드 10은' · '컵 2는' */
    var DIGIT = { '0': '영', '1': '일', '2': '이', '3': '삼', '4': '사', '5': '오', '6': '육', '7': '칠', '8': '팔', '9': '구' };
    var read = DIGIT[ch];
    if (read) return s + ('영일삼육칠팔'.indexOf(read) >= 0 ? a : b);
    return s + b;
  }
  function cardRead(c) { return [].concat(c.read || c.daily || []).filter(Boolean); }

  function cardItems(card, rev, pos, topic) {
    var T = TOPIC_LINE[topic] || TOPIC_LINE.love;
    var read = cardRead(card);
    var suit = card.suit || '';
    return [
      item('what', '이 카드가 말하는 것', [
        '이 카드의 결은 ' + josa(card.kw || card.line || '한 자리', '이에요', '예요') + '.',
        T.what,
        read[0], read[1],
        SUIT_HINT[suit],
        '카드가 ' + (rev ? '뒤집힌' : '바른') + ' 방향으로 놓였으니, 이 결을 그대로 밀기보다 한 번 살펴보는 쪽으로 읽어요.'
      ], '이 카드의 결을 한 줄로 적어 두세요.'),

      item('here', '지금 내 자리', [
        POS_LINE[pos],
        pos === 1 ? T.here
          : (pos === 0 ? '지나온 그 장면에서 이 카드가 어떤 역할을 했는지 한 번 떠올려 보세요.'
                      : '아직 오지 않은 장면에 이 카드의 결이 어떻게 들어올지 그려 보세요.'),
        read[2],
        T.emp,
        '이 카드가 ' + (pos === 0 ? '지나온 자리' : pos === 1 ? '지금 자리' : '앞으로 자리') + '에서 말하는 건 결론이 아니라 방향이에요. 그래서 오늘의 선택을 대신 정해 주지는 않아요.'
      ], '이 카드가 보이는 장면 하나를 떠올려 보세요.'),

      item('care', '조심할 것', [
        rev ? '카드가 뒤집혀 나왔어요. 같은 결이 안쪽으로 향하면 설명 없이 혼자 결론을 내리기 쉬워요.'
          : '카드가 바르게 나왔어요. 결이 앞으로 나오는 만큼, 속도를 조금 늦추는 편이 좋아요.',
        T.care,
        '이 카드의 결을 핑계로 이미 정해 둔 일을 미루지는 마세요.',
        CARE[card.element || '공기'] || CARE['공기'],
        '오늘 하루만은 이 카드가 말한 것을 한 줄로 적어 두세요. 적어 둔 문장은 내일 다시 읽으면 다르게 보여요.'
      ], '오늘은 이 카드가 말한 것과 반대되는 선택을 한 번 피해 보세요.'),

      item('act', '이번 주에 할 한 가지', [
        '이 카드가 말한 결을 아주 작게, 한 번만 해 보세요. ' + josa(card.kw || card.line || '이 카드의 결', '을', '를') + ' 곁들이면 충분해요.',
        T.act,
        (card.daily && card.daily[2]) || read[2],
        '크게 하지 않아도 돼요. 하루에 십 분이면 충분해요.'
      ], '십 분만 이 카드의 결대로 해 보세요.')
    ];
  }

  function tarotCats(card, rev, pos, topic) { return cardItems(card, rev, pos, topic); }

  function tarotThreeCats(cards, revs, combo, topic) {
    var items = [];
    cards.forEach(function (c, i) {
      cardItems(c, revs[i], i, topic).forEach(function (it) {
        /* 세 장에서는 '할 한 가지'를 마지막 카드에만 붙입니다 — 같은 안내가 세 번 반복되지 않게 */
        if (it.id === 'act' && i < cards.length - 1) return;
        var t = it.title === '지금 내 자리' ? '이 자리의 결' : it.title;
        items.push({ id: it.id + i, title: posName(i) + ' · ' + t, paras: it.paras.slice(0, 4), action: it.action });
      });
    });
    var paras = [];
    if (combo) { paras.push(combo.lead); paras.push(combo.para); paras.push(combo.advice); }
    paras.push('세 장을 한 줄로 놓고 보면, ' + cards[0].ko + '에서 시작해 ' + josa(cards[2].ko, '으로', '로') + ' 넘어가는 사이에 ' +
      (revs.some(Boolean) ? '뒤집힌 카드가 있어 속도를 한 번 늦추는 자리가 있어요.' : '세 장이 모두 바르게 놓여 흐름이 한 방향으로 이어져요.'));
    paras.push('이번 주에는 세 장 중 가운데 카드가 말한 것을 기준으로 삼아 보세요. 나머지 두 장은 그 기준을 거들어 줘요.');
    paras.push('카드는 답을 정해 주지 않아요. 오늘 읽은 세 문장 중 하나만 남겨도 충분해요.');
    items.push({ id: 'sum', title: '세 장을 엮은 종합 해설', paras: paras, action: '세 장 중 하나를 골라 이번 주에 한 번 해 보세요.' });
    return items;
  }

  function posName(i) { return ['지나온 것', '지금 자리', '앞으로'][i] || ''; }

  /* ---------- 조립 ---------- */
  function uniq(items) {
    var seen = {};
    return items.map(function (it) {
      var paras = [];
      (it.paras || []).forEach(function (p) {
        var t = String(p || '').replace(/\s+/g, ' ').trim();
        if (!t) return;
        var k = t.slice(0, 26);
        if (seen[k]) return;
        seen[k] = 1;
        paras.push(t);
      });
      return { id: it.id, title: it.title, paras: paras, action: it.action || '' };
    }).filter(function (it) { return it.paras.length; });
  }

  function html(items) {
    return items.map(function (it, i) {
      return '<section class="plus-sec"><h2><i>' + (i + 1) + '</i>' + S.esc(it.title) + '</h2>' +
        it.paras.map(function (p) { return '<p class="p">' + S.esc(p) + '</p>'; }).join('') +
        (it.action ? '<p class="plus-act"><b>오늘 할 한 가지</b> ' + S.esc(it.action) + '</p>' : '') +
        '</section>';
    }).join('');
  }

  /* 무료 미리보기 — 2026-12-11 원강 님 지시로 '정확했 두 문장'으로 통일했습니다.
     문장 중간에서 자르지 않고(… 없음), 마침표·물음표 뒤에서만 끊습니다.
     네 방(시인의 방·점성술· 타로·연금술)이 모두 이 함수를 씁니다. */
  function splitSent(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return [];
    var out = [], buf = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      buf += c;
      if (c === '.' || c === '?' || c === '!') {
        var nx = s.charAt(i + 1);
        if (!nx || nx === ' ') { out.push(buf.trim()); buf = ''; }
      }
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  }

  function preview(items, lines) {
    var need = Math.max(1, lines || 2);
    var out = [];
    function dup(t) {
      for (var k = 0; k < out.length; k++) {
        if (out[k].slice(0, 18) === t.slice(0, 18)) return true;
        for (var s2 = 0; s2 + 16 <= t.length; s2 += 8) {
          if (out[k].indexOf(t.slice(s2, s2 + 16)) >= 0) return true;
        }
      }
      return false;
    }
    for (var i = 0; i < items.length && out.length < need; i++) {
      var paras = (items[i] && items[i].paras) || [];
      for (var j = 0; j < paras.length && out.length < need; j++) {
        var ss = splitSent(paras[j]);
        for (var x = 0; x < ss.length && out.length < need; x++) {
          if (dup(ss[x])) continue;
          out.push(ss[x]);
        }
      }
    }
    return out;
  }

  window.PLUS = {
    TOPICS: TOPICS,
    today: function (ctx, o) { return uniq(todayCats(ctx, o)); },
    sign: function (ctx, sid) { return uniq(signCats(ctx, sid)); },
    chart: function (ctx) { return uniq(chartCats(ctx)); },
    full: function (ctx) { return uniq(fullCats(ctx)); },
    tarotOne: function (c, rev, topic) { return uniq(tarotCats(c, rev, 1, topic)); },
    tarotThree: function (cards, revs, combo, topic) { return uniq(tarotThreeCats(cards, revs, combo, topic)); },
    html: html,
    preview: preview
  };
}());
