/* 별빛 서재 · 연애운 · 직장운 · 재물운 · 주역 (2026-12-04)
   모두 계산으로 만듭니다 — 행성 자리와 이번 달 이동, 팔괘 조합.
   본문 순서는 포스텔러를 따릅니다: 총운 → 주제별(3) → 월별 흐름 → 주의할 점 → 개운법 → 총평.
   앞부분 장치(한 줄 후킹 · 이런 분께 · 이 안에서 보는 것)는 헬로우봇식, 말투는 루나 1인칭 존댓말. */
(function () {
  'use strict';
  var S = window.SL;
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];
  var TRIGRAM = {
    '111': { ko: '건', nat: '하늘', line: '강하게 밀고 나가는 자리' },
    '110': { ko: '태', nat: '못', line: '기뻐하고 나누는 자리' },
    '101': { ko: '리', nat: '불', line: '밝히고 드러내는 자리' },
    '100': { ko: '진', nat: '우레', line: '먼저 움직이는 자리' },
    '011': { ko: '손', nat: '바람', line: '스며들어 흔드는 자리' },
    '010': { ko: '감', nat: '물', line: '깊이 흐르며 견디는 자리' },
    '001': { ko: '간', nat: '산', line: '멈추고 지키는 자리' },
    '000': { ko: '곤', nat: '땅', line: '받아들이고 기르는 자리' }
  };
  var PURE = { '111111': '건(乾)', '000000': '곤(坤)', '101101': '리(離)', '010010': '감(坎)',
    '100100': '진(震)', '011011': '손(巽)', '001001': '간(艮)', '110110': '태(兌)' };

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function psign(key, sign) {
    var M = window.PLANET_SIGN || {};
    return (M[key] && M[key][sign]) || ['', '', ''];
  }
  function house(n) {
    var H = (window.HOUSES && window.HOUSES.houses) || [];
    return H[n - 1] || null;
  }
  /* 하우스 문장 — 이 사람의 차트에서 그 하우스가 놓인 별자리로 씁니다.
     출생 시각이 없으면 하우스가 열리지 않으므로, 문장 중간을 잘라 붙이지 않고
     지금 무엇으로 읽었는지 밝힙니다. */
  function houseText(n, ch) {
    var h = house(n);
    var ORD = { 1: '첫째', 2: '둘째', 3: '셋째', 4: '넷째', 5: '다섯째', 6: '여섯째',
      7: '일곱째', 8: '여덟째', 9: '아홉째', 10: '열째', 11: '열한째', 12: '열두째' };
    var name = (ORD[n] || n + '번째') + ' 하우스' + (h ? '(' + h.ko + ')' : '');
    var c = (ch && ch.houses && ch.houses[n - 1]) || null;
    if (!c) return name + '는 출생 시각을 넣어야 열려요. 지금은 태양과 행성으로 읽은 만큼만 적었어요.';
    var sg = S.signOf(c.sign);
    return name + '는 지금 ' + c.signKo + '에 있어요. 그 자리가 \'' +
      ((sg && sg.tag) || '그 별자리의 결') + '\'으로 기울어요.';
  }
  function houseName(n) { var h = house(n); return h ? h.ko : n + '하우스'; }
  function planetKo(k) {
    var list = window.PLANET_META || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === k) return list[i].ko;
    return k;
  }

  /* ---------- 연애운 · 직장운 · 재물운 ---------- */
  var AREAS = {
    romance: {
      ko: '연애운', points: ['venus', 'mars', 'moon'], houses: [5, 7], transit: 'venus',
      freeTitle: '끌리는 방식',
      hook: '좋아하는 마음이 늦게 오는 게 아니에요. 전하는 순서가 달라서 생기는 일이에요.',
      checks: ['좋아하는 마음이 생겨도 먼저 말하지 못해 시간을 보낸 적이 있다면',
        '상대의 기분을 살피느라 내 마음을 뒤로 미루는 편이라면',
        '시작하는 순간보다 오래 가는 쪽이 더 궁금한 사람이라면'],
      inside: ['총운 — 연애의 결', '끌리는 방식과 첫인상', '마음이 열리는 조건', '오래 가는 관계의 결',
        '앞으로 열두 달', '주의할 점과 개운법'],
      actions: ['좋아하는 것을 한 번 구체적으로 말해 보세요.', '연락을 미루지 말고 오늘 한 번 먼저 보내 보세요.', '상대의 속도를 한 번 물어보세요.'],
      final: [
        '연애에서 자주 어긋나는 것은 마음의 크기가 아니라 확인의 방식이에요. 확인을 기다리는 대신 한 번 물어보고, 물어본 답을 그대로 믿어 보세요.',
        '관계는 맞히는 것보다 확인하는 것에 가까워요. 이번 달에는 확인하는 문장을 하나 늘려 보세요. 그 한 문장이 오해를 줄이고, 오해가 줄면 마음이 편해져요.'
      ],
      secs: [
        { t: '총운 — 연애의 결', ps: [
          '마음은 이미 있는데 전달이 늦는 자리가 있어요. 그래서 상대는 확신이 없다고 느끼고, 당신은 왜 모르냐고 답답해하죠. ' +
          '금성은 {s1}, 화성은 {s2}, 달은 {s3}에 있어요 — 세 자리가 각자 다른 속도로 움직이면 좋아하는 마음과 표현하는 방식 사이에 시차가 생겨요.',
          '이 시차는 마음이 작아서 생기는 게 아니에요. 상대는 "좋아하는 것 같은데 확신이 없다"고 느끼고, 당신은 "이만큼 보여 줬는데 왜 모르나" 싶어 해요. 둘 다 틀리지 않았는데 결과만 어긋나는 자리죠.',
          '이번 풀이는 세 행성과 다섯·일곱 하우스, 앞으로 열두 달의 흐름을 겹쳐 읽었어요. 오늘 밤에 결론을 낼 필요는 없어요. 어디서 어긋나는지만 알아 두면, 다음에 같은 자리에서 덜 다쳐요.'
        ] },
        { t: '끌리는 방식과 첫인상', ps: [
          '끌림은 취향에서 시작하지만, 관계는 첫인상에서 방향이 정해져요. 당신은 처음 만나는 자리에서 설명을 많이 하는 쪽이 아니라, 상대가 어떤 사람인지 먼저 읽는 쪽에 가까워요. 그 시간이 짧으면 성급해 보이고, 길면 관심이 없다고 읽혀요.',
          '{h1}',
          '그래서 첫 만남에서는 마음을 감추는 대신, 궁금한 것을 하나만 물어보세요. 질문 하나가 침묵 세 번보다 오래 남아요.'
        ] },
        { t: '마음이 열리는 조건', ps: [
          '마음이 열리는 조건은 대개 취향이 아니라 안전함이에요. 상대를 웃게 만드는 것보다, 긴장을 풀게 하는 쪽이 오래 남죠.',
          '당신은 상대가 자기 이야기를 편하게 꺼낼 수 있는 자리를 만들어 줄 때 가장 매력적으로 보여요. {p2c}',
          '반대로 상대를 시험하는 질문, 답을 정해 두고 확인하는 질문은 이 자리에서 가장 빨리 마음을 닫게 해요. 오늘은 확인하고 싶은 것이 있어도 한 번만 물어보고, 답이 늦으면 기다려 주세요.'
        ] },
        { t: '오래 가는 관계의 결', ps: [
          '오래 가는 관계에서 당신이 조심할 것은 포기가 아니라 참는 방식이에요. 서운한 것을 말하지 않고 넘기면, 그 감정이 쌓여 어느 날 설명 없이 멀어지게 돼요. 상대는 그 이유를 끝까지 모를 수 있어요.',
          '{h2}',
          '그래서 이 관계에서 쓸 문장은 "괜찮아"가 아니라 "이건 조금 서운했어"예요. 길게 설명하지 않아도, 사실만 말하면 관계가 훨씬 오래 가요.'
        ] },
        { t: '주의할 점', ps: [
          '이 자리에서 가장 조심할 것은 기다림이에요. 상대의 속도를 기다리는 것과, 결정을 미루는 것은 달라요.',
          '미루는 동안 마음은 계속 커지는데, 상대는 아직 시작도 하지 않았을 수 있어요. 두 번째는 추측이에요. 연락이 늦으면 이유를 상상하게 되는데, 상상한 이유는 대개 사실이 아니고, 그 상상이 말투로 새어 나가요.',
          '그래서 이번 달에는 "왜 늦었어" 대신 "요즘 바빠?"를 써 보세요. 같은 궁금증인데 상대가 방어하지 않아요.'
        ] },
        { t: '반복되는 장면 — 이 사람이 늘 서는 자리', ps: [
          '관계에서 늘 같은 자리에 서는 순간이 있어요. 상대의 기분을 먼저 읽고, 내 마음은 그 뒤에 두는 자리예요.',
          '그래서 시작은 조용하고, 끝은 갑작스러워요. 갑작스러운 끝은 대개 오래 참은 결과예요. 참는 동안 상대는 아무 문제가 없다고 느끼고, 어느 날 갑자기 통보를 받죠. 상대 입장에서는 이해할 수 없는 결말이에요.',
          '이 장면을 바꾸는 방법은 하나예요. 참는 대신 그 자리에서 한 문장을 꺼내는 것. 오늘 그 한 문장을 연습해 두면, 다음에는 같은 결말로 가지 않아요.'
        ] },
        { t: '개운법 — 오늘 할 세 가지', ps: [
          '개운법은 특별한 것을 더하는 게 아니라, 이미 가진 것을 한 번 쓰는 일이에요.',
          '이 주제에서 보는 세 자리는 금성·화성·달이고, 지금 가장 흔들리는 자리는 금성이에요. {p1c}',
          '세 번째는 내 쪽에서 하나를 정하는 일이에요. 상대가 정해 주기를 기다리는 대신, 이번 주에 같이 하고 싶은 것을 하나 골라 말해 보세요. 구체적인 제안 하나가 마음 확인 열 번보다 분명해요.',
          '오늘은 작은 것 하나만 해 보세요. 하나면 충분해요.'
        ] },
        { t: '총평', ps: [
          '당신의 연애는 속도가 아니라 온도로 기억되는 쪽이에요. 빨리 시작한 관계보다, 오래 따뜻했던 관계가 남아요.',
          '그래서 이번 달의 목표는 마음을 얻는 것이 아니라, 마음을 설명하는 연습이에요. 한 문장으로 설명한 마음은 상대가 오래 들고 가요.',
          '오늘 결정하지 않아도 괜찮아요. 다만 마음이 어디로 가는지는 알아 두세요. 그걸 아는 사람이 관계에서 덜 흔들려요.',
          '이 차트는 상대를 고르는 눈이 아니라, 내가 어떤 사람 앞에서 편해지는지를 보여 줘요. 그 편안함이 오래 가는 관계의 기준이에요.'
        ] }
      ]
    },

    work: {
      ko: '직장운', points: ['sun', 'saturn', 'mars'], houses: [6, 10], transit: 'mars',
      freeTitle: '일하는 자리',
      hook: '일이 안 풀리는 게 아니에요. 힘을 쓰는 자리와 힘이 붙는 자리가 달라서 생기는 일이에요.',
      checks: ['맡은 일은 끝내는데 왜 자꾸 지치는지 모르겠다면',
        '일한 만큼 알아봐 주지 않는다고 느낀 적이 있다면',
        '이직과 잔류 사이에서 같은 자리를 몇 달째 맴돌고 있다면'],
      inside: ['총운 — 일의 결', '일하는 자리', '강점이 나오는 순간', '지치는 지점',
        '앞으로 열두 달', '주의할 점과 개운법'],
      actions: ['오늘 끝낼 일 하나를 정해 그것만 끝내세요.', '미뤄 둔 답장 하나를 지금 보내세요.', '내 몫의 끝을 한 번 말해 두세요.'],
      final: [
        '일에서 오래 가는 사람은 재능이 아니라 회복 속도로 갈려요. 이번 달에는 지친 뒤에 어떻게 돌아오는지를 먼저 보세요.',
        '잘 쉬는 사람이 오래 일해요. 퇴근 뒤에 일 생각을 끄는 시간을 하루 삼십 분만 정해 두세요. 그 삼십 분이 다음 날의 집중을 만들어요.',
        '그리고 이번 주에 한 번, 내가 하는 일을 남에게 설명해 보세요. 설명이 막히는 자리가 곧 아직 정리하지 못한 자리예요.'
      ],
      secs: [
        { t: '총운 — 일의 결', ps: [
          '일이 안 풀리는 게 아니라, 힘을 쓰는 자리와 힘이 붙는 자리가 달라서 생기는 일이에요. ' +
          '태양은 {s1}, 토성은 {s2}, 화성은 {s3}에 있어요 — 이 셋이 같은 방향을 보면 오래 가는 사람이 되고, 방향이 다르면 열심히 하는데 성과가 흩어져요.',
          '특히 태양과 토성이 다른 속도를 내면, "해야 하는 일"과 "하고 싶은 일"이 계속 어긋나요. 그 어긋남이 게으름처럼 보이지만, 사실은 기준이 두 개인 상태예요.',
          '이번 풀이는 세 행성과 여섯·열 하우스, 앞으로 열두 달의 흐름을 함께 읽었어요. 오늘 회사를 옮길지 정하는 자리가 아니라, 어디서 힘이 새는지 보는 자리예요.'
        ] },
        { t: '일하는 자리', ps: [
          '{h1}',
          '당신은 지시를 받으면 그 안에서 조건을 먼저 확인하는 편이에요. 그래서 정확하지만, 시작이 반 박자 늦어 보일 때가 있어요. ' +
          '이 반 박자를 없애려 애쓰기보다, 확인한 조건을 한 줄로 적어 공유하면 그 시간이 그대로 신뢰가 돼요.',
          '오늘은 맡은 일의 "끝"을 한 문장으로 적어 보세요. 끝이 정해지면 중간의 흔들림이 줄어들어요.'
        ] },
        { t: '강점이 나오는 순간', ps: [
          '강점은 조용할 때보다 급할 때 드러나요. 화성이 {s3}에 있어, 일이 몰릴 때 판단이 오히려 빨라지는 자리예요.',
          '평소에는 조용하다가 마감이 가까워지면 힘이 나는 유형이에요. {p1c} {p3c}',
          '다만 이 힘은 짧게 쓰면 강점이고, 길게 쓰면 소모예요. 마감이 끝난 뒤 하루는 비워 두세요. 그 하루가 다음 강점을 만들어요.'
        ] },
        { t: '지치는 지점', ps: [
          '{h2}',
          '당신이 지치는 이유는 일이 많아서가 아니라, 끝이 보이지 않는 일을 오래 붙들고 있어서예요. ' +
          '토성은 느리게 쌓는 자리라, 성과가 눈에 보이기까지 시간이 걸려요. 그 시간을 견디지 못하면 중간에 방향을 바꾸고, 바꾼 만큼 다시 시작해야 하죠.',
          '그래서 이번 주에는 큰 목표 대신 "이번 주에 끝나는 것" 하나를 정해 보세요. 끝난 것이 하나 있으면 다음 주의 무게가 달라져요.'
        ] },
        { t: '주의할 점', ps: [
          '가장 조심할 것은 설명 없이 혼자 떠안는 습관이에요. 할 수 있어서 맡는 쪽인데, 그게 반복되면 주변은 당신이 원래 한다고 생각해요.',
          '두 번째는 비교예요. 옆자리의 속도가 빨라 보여도, 그 사람의 자리와 당신의 자리는 달라요. 같은 일을 해도 쌓이는 방식이 달라요.',
          '이번 달에는 "제가 할게요" 대신 "이건 제가 하고, 저건 같이 봐 주세요"로 말해 보세요. 한 문장이 다음 분기의 무게를 바꿔요.'
        ] },
        { t: '반복되는 장면 — 이 사람이 늘 맡는 자리', ps: [
          '조직에서 늘 같은 자리가 먼저 와요. 설명이 필요한 일, 정리해야 하는 일, 아무도 하려 하지 않는 일이에요.',
          '할 수 있어서 오는 자리예요. 문제는 그 자리가 한 번 오면 계속 온다는 점이에요. 능력이 인정받은 게 아니라 습관으로 굳으면, 그다음에는 감사도 없이 당연한 일이 돼요.',
          '이 장면을 바꾸려면 처음 맡을 때 한 번 물어보세요. "이건 제 몫인가요, 이번만인가요." 한 문장으로 경계가 생기고, 그 경계가 다음 분기의 무게를 바꿔요.'
        ] },
        { t: '개운법 — 오늘 할 세 가지', ps: [
          '개운법은 일을 더 잘하는 법이 아니라, 힘을 아끼는 법이에요. 이 자리에서 힘이 새는 곳은 몸과 자리 정리예요.',
          '{p2c}',
          '두 번째는 책상 위를 한 칸 비우는 일이에요. 눈에 들어오는 미완성의 수를 줄이면, 머릿속에서 도는 일의 수도 줄어들어요.',
          '세 번째는 퇴근 전에 내일 할 일을 세 개만 적는 것이에요. 세 개를 넘기면 그중 하나는 대개 미뤄지고, 미뤄진 하나가 다음 날의 무게가 돼요.'
        ] },
        { t: '총평', ps: [
          '당신의 일은 재능보다 지속으로 만들어지는 쪽이에요. 빠르게 빛나는 사람보다, 오래 신뢰를 쌓는 사람에 가까워요.',
          '그래서 이번 달의 목표는 더 많이 하는 것이 아니라, 끝을 정하는 것이에요. 끝이 정해진 일은 지치지 않아요.',
          '지금 자리가 답답해도, 그 자리에서 만든 습관은 다음 자리로 그대로 따라가요. 오늘 하나만 제대로 끝내 보세요.',
          '이 자리의 사람은 인정보다 신뢰를 오래 가요. 인정은 한 번 오고 마르지만, 신뢰는 쌓이면 다음 자리까지 따라가요.'
        ] }
      ]
    },

    money: {
      ko: '재물운', points: ['venus', 'jupiter', 'saturn'], houses: [2, 8], transit: 'jupiter',
      freeTitle: '들어오고 나가는 자리',
      hook: '돈이 새는 곳은 큰 지출이 아니라, 세지 않고 넘긴 작은 결제들이에요.',
      checks: ['결제 알림을 확인하기 싫어서 미뤄 둔 적이 있다면',
        '이번 달에 예상보다 많이 나간 곳이 한 군데 있다면',
        '버는 것보다 지키는 쪽이 더 급한 사람이라면'],
      inside: ['총운 — 돈의 결', '들어오는 자리', '나가는 자리', '지키는 습관',
        '앞으로 열두 달', '주의할 점과 개운법'],
      actions: ['이번 달 나간 돈을 한 번 세어 보세요.', '새로 시작할 것보다 하던 것 하나를 마무리하세요.', '큰 지출은 하루 묵혔다가 결정하세요.'],
      final: [
        '돈을 세는 일은 겁이 나서가 아니라, 정확해지기 위해 하는 것이에요. 이번 달에는 숫자를 정확히 아는 것만으로도 절반은 해결돼요.',
        '지출을 줄이는 것보다 새는 곳을 아는 게 먼저예요. 새는 곳을 알면 굳이 아끼지 않아도 남는 달이 와요.',
        '이번 달에는 큰 결정을 하나만 남기고 나머지는 다음 달로 넘기세요. 결정이 적은 달이 통장이 편한 달이에요.',
        '그리고 돈 이야기를 한 사람에게 꺼내 보세요. 혼자 아는 숫자는 늘 크게 느껴지고, 말로 꺼내면 실제 크기로 줄어들어요.'
      ],
      secs: [
        { t: '총운 — 돈의 결', ps: [
          '돈은 버는 힘보다 남기는 힘에서 성격이 드러나요. 벌 때보다 쓸 때 그 사람의 순서가 보이죠.',
          '금성은 {s1}, 목성은 {s2}, 토성은 {s3}에 있어요 — 이 셋의 속도가 다르면, 벌어도 남지 않고 남겨도 늘지 않는 상태가 오래가요.',
          '특히 목성과 토성이 서로 다른 방향을 보면 "지금 써야 하나, 참아야 하나"에서 매번 시간을 써요. 그 망설임 자체가 피로가 되고, 피로할 때 결정한 지출이 오래 후회로 남아요.',
          '이번 풀이는 세 행성과 둘·여덟 하우스, 앞으로 열두 달의 흐름을 겹쳐 읽었어요. 돈을 어떻게 굴리라고 말하는 자리가 아니라, 새는 곳과 남는 곳을 구분하는 자리예요.'
        ] },
        { t: '들어오는 자리', ps: [
          '{h1}',
          '돈이 들어오는 방식은 한 가지로 정해져 있지 않아요. 당신은 한 곳에서 크게 받는 쪽보다, 여러 곳에서 조금씩 들어오는 구조에 더 잘 맞아요. 그 구조는 관리가 필요하지만, 한 곳이 멈춰도 흔들리지 않아요.',
          '이번 달에는 들어오는 곳을 세어 보세요. 세어 본 사람만 어디를 늘리고 어디를 접을지 정할 수 있어요.'
        ] },
        { t: '나가는 자리', ps: [
          '{h2}',
          '새는 돈은 대개 기분과 함께 나가요. 기분이 좋을 때도, 나쁠 때도 결제가 늘어요. 금성이 {s1}에 있어, 마음이 움직이는 순간 지출이 따라 움직이는 자리예요.',
          '{p1c}',
          '오늘은 결제 전에 한 번만 물어보세요. "이걸 사면 이번 주가 편해지나, 아니면 잠깐 기분이 좋아지나." 답이 뒤쪽이면 하루만 두고 보세요.'
        ] },
        { t: '지키는 습관', ps: [
          '남기는 힘은 토성이 만들어요. 크게 아끼는 것보다 작게 반복하는 쪽이 오래 가요.',
          '한 달에 한 번 큰 결정을 잘하는 것보다, 매주 한 번 작은 지출을 확인하는 편이 남는 돈이 많아요. 고정 지출과 변동 지출을 나눠 적어 보면, 어디서 마음이 흔들리는지 보여요.',
          '이번 주에는 반복 결제 목록을 한 번 열어 보세요. 안 쓰는 구독 하나를 정리하는 것만으로도 다음 달이 달라져요.'
        ] },
        { t: '주의할 점', ps: [
          '가장 조심할 것은 남에게 쓰는 돈을 아끼지 않는 습관이에요. 관계를 위해 쓰는 돈은 값이 아니라 마음이지만, 그 마음이 매달 반복되면 부담이 돼요.',
          '두 번째는 정보를 많이 본 뒤의 결정이에요. 비교를 오래 하다 보면 결국 더 비싼 쪽을 고르게 되는 일이 많아요. 기준을 먼저 정하고 보세요.',
          '이번 달에는 큰 지출을 하루 묵혔다가 결정하세요. 하루 뒤에도 필요하면 그때 사도 늦지 않아요.'
        ] },
        { t: '반복되는 장면 — 이 사람이 늘 쓰는 자리', ps: [
          '돈을 쓸 때 늘 같은 순서를 밟는 자리가 있어요. 먼저 필요를 느끼고, 다음에 정보를 찾고, 마지막에 비교를 오래 해요.',
          '문제는 비교가 길어질수록 더 비싼 쪽으로 기우는 점이에요. 그래서 지출의 대부분은 충동이 아니라 결론이에요. 오래 고민한 끝에 고른 것이라 후회도 오래가죠.',
          '이 장면을 바꾸려면 비교 전에 기준을 먼저 적으세요. "이 가격을 넘으면 사지 않는다" 같은 한 줄이 있으면, 정보를 더 봐도 결론이 흔들리지 않아요.'
        ] },
        { t: '개운법 — 오늘 할 세 가지', ps: [
          '개운법은 돈을 아끼는 기술이 아니라, 돈을 보는 순서를 정하는 일이에요. 순서가 정해지면 금액은 따라와요.',
          '{p3c}',
          '두 번째는 통장과 지갑의 상태를 눈으로 확인하는 일이에요. 확인하지 않은 돈은 마음속에서 더 커져요.',
          '세 번째는 오늘 쓴 돈을 한 줄로 적는 것이에요. 금액이 아니라 이유를 적어 보세요. 이유가 반복되면 그게 당신의 새는 곳이에요.'
        ] },
        { t: '총평', ps: [
          '당신의 재물운은 크게 벌어 크게 잃는 쪽이 아니라, 조금씩 남겨 오래 가는 쪽이에요.',
          '그래서 이번 달의 목표는 수입을 늘리는 것이 아니라, 새는 곳을 아는 것이에요. 새는 곳을 아는 사람은 갑자기 돈이 들어와도 흔들리지 않아요.',
          '오늘 한 번 세어 보세요. 세는 것만으로도 다음 달의 숫자가 달라져요.',
          '이 자리의 사람은 돈이 없을 때보다 있을 때 판단이 흐려져요. 여유가 생기면 기준이 느슨해지는 자리라, 들어온 달에 오히려 한 번 더 세어 보세요.'
        ] }
      ]
    }
  };

  function monthLine(area, natalLon, natalKey) {
    var now = S.kstNow();
    var jd = S.jdAt(now.getFullYear(), now.getMonth() + 1, 15, 12);
    var tp = S.posAt(area.transit, jd);
    var a = S.aspectBetween(tp.lon, natalLon, true);
    var line = a
      ? '이번 달 ' + planetKo(area.transit) + '는 ' + tp.signKo + '를 지나며 내 ' + planetKo(natalKey) + '과 ' + a.ko +
        '(' + a.orb.toFixed(1) + '도)으로 놓여요. ' + (a.cls === 'rub' ? '속도를 늦추고 순서를 보게 하는 달이에요.' : '힘을 보태는 달이에요.')
      : '이번 달 ' + planetKo(area.transit) + '는 ' + tp.signKo + '에 있어요. 내 ' + planetKo(natalKey) + '과는 큰 각을 만들지 않아, 흐름이 한쪽으로 쏠리지 않아요.';
    return { text: line, signKo: tp.signKo, aspect: a };
  }

  /* {s1}·{p1c} 같은 자리를 실제 계산값으로 바꿉니다 */
  function fill(str, map) {
    return String(str).replace(/\{(\w+)\}/g, function (m, k) { return (map[k] == null ? m : map[k]); });
  }

  function buildFortune(areaKey) {
    return function (ctx) {
      var ch = ctx.chart;
      var A = AREAS[areaKey];
      if (!ch) return { free: '<div class="card"><p class="p">차트를 계산하지 못했어요. 생년월일을 한 번 확인해 주세요.</p></div>', full: '' };
      var pts = {};
      (ch.planets || []).forEach(function (p) { pts[p.key] = p; });

      var p1 = pts[A.points[0]], p2 = pts[A.points[1]], p3 = pts[A.points[2]];
      if (!p1 || !p2 || !p3) return { free: '<div class="card"><p class="p">행성 자리를 계산하지 못했어요. 생년월일을 다시 확인해 주세요.</p></div>', full: '' };
      var t1 = psign(A.points[0], p1.sign), t2 = psign(A.points[1], p2.sign), t3 = psign(A.points[2], p3.sign);
      var H1 = houseText(A.houses[0], ch), H2 = houseText(A.houses[1], ch);
      var map = {
        s1: p1.signKo, s2: p2.signKo, s3: p3.signKo,
        p1a: t1[0] || '', p1b: t1[1] || '', p1c: t1[2] || '',
        p2a: t2[0] || '', p2b: t2[1] || '', p2c: t2[2] || '',
        p3a: t3[0] || '', p3b: t3[1] || '', p3c: t3[2] || '',
        h1: H1, h2: H2
      };

      /* 무료 — 지금 읽히는 세 줄 (계산값 그대로) */
      var lines = A.points.map(function (k) {
        var p = pts[k], tx = psign(k, p.sign);
        return '<p class="p"><b style="font-family:var(--serif);color:var(--deep)">' + planetKo(k) + ' · ' + p.signKo + '</b> — ' +
          S.esc(tx[0]) + ' ' + S.esc(tx[1]) + '</p>';
      }).join('');
      var free = '<div class="card"><p class="small" style="color:var(--gold-d);font-weight:700">' + A.freeTitle + '</p>' + lines + '</div>' +
        '<div class="oneline"><p class="k">이번 달</p><p class="t">' + S.esc(monthLine(A, p1.lon, A.points[0]).text) + '</p></div>';

      /* 유료 — 포스텔러 순서. 첫 문단은 요약(lead), 그 아래는 해석. 항목마다 근거 태그. */
      function parasOf(sec) {
        return sec.ps.map(function (p) { return p === '{ACT}' ? '' : fill(p, map); }).filter(Boolean);
      }
      function secHTML(sec, inner) {
        var ps = parasOf(sec);
        var tag = (window.FRAME && ps.length) ? window.FRAME.tags({ title: sec.t, paras: ps }, window.FRAME.ctx()) : '';
        return '<section class="plus-sec"><h2>' + S.esc(sec.t) + '</h2>' + tag + inner + '</section>';
      }
      var head = A.secs.slice(0, 4).map(function (sec) {
        return secHTML(sec, parasOf(sec).map(function (x, i) {
          return '<p class="p' + (i === 0 ? ' lead' : '') + '">' + S.esc(x) + '</p>';
        }).join(''));
      }).join('');

      /* 근거 — 이 풀이에 쓴 자리 (계산값 그대로) */
      function cite(p) { return p.signKo + ' ' + p.deg + '°' + (p.house ? ' · ' + p.house + '하우스' : ''); }
      var h1 = window.HOUSES && window.HOUSES.houses ? window.HOUSES.houses[A.houses[0] - 1] : null;
      var h2 = window.HOUSES && window.HOUSES.houses ? window.HOUSES.houses[A.houses[1] - 1] : null;
      var ev = '';
      var tr = monthLine(A, p1.lon, A.points[0]);
      ev += '<div class="row"><span class="g">' + planetKo(A.points[0]) + '</span><span class="nm">' + cite(p1) + '</span><span class="tx">' + A.ko + '에서 먼저 보는 자리</span></div>';
      ev += '<div class="row"><span class="g">' + planetKo(A.points[1]) + '</span><span class="nm">' + cite(p2) + '</span><span class="tx">밀고 나가는 방식</span></div>';
      ev += '<div class="row"><span class="g">' + planetKo(A.points[2]) + '</span><span class="nm">' + cite(p3) + '</span><span class="tx">오래 머무는 마음</span></div>';
      var cH1 = (ch.houses && ch.houses[A.houses[0] - 1]) || null;
      var cH2 = (ch.houses && ch.houses[A.houses[1] - 1]) || null;
      ev += '<div class="row"><span class="g">' + A.houses[0] + 'H</span><span class="nm">' + (cH1 ? cH1.signKo : '시각 미입력') + '</span><span class="tx">' + houseName(A.houses[0]) + '의 자리</span></div>';
      ev += '<div class="row"><span class="g">' + A.houses[1] + 'H</span><span class="nm">' + (cH2 ? cH2.signKo : '시각 미입력') + '</span><span class="tx">' + houseName(A.houses[1]) + '의 자리</span></div>';
      ev += '<div class="row"><span class="g">이번 달</span><span class="nm">' + tr.signKo + '</span><span class="tx">' + planetKo(A.transit) + '의 이동</span></div>';
      var basis = '<section class="plus-sec"><h2>근거 — 이 풀이에 쓴 자리</h2>' +
        '<p class="small">아래 값은 출생 정보로 계산한 실제 자리예요. 읽는 법은 행성 이름 · 별자리 · 도수 · 하우스 순서예요.</p>' +
        '<div class="rows">' + ev + '</div>' +
        '<p class="p">이 자리들이 서로 어떻게 놓였는지가 위의 해석을 만들었어요. 도수가 달라지면 결도 달라지니, 생년월일이 바뀌면 이 표도 함께 바뀌어요.</p></section>';

      /* 월별 흐름 — 매달 15일 낮 12시 해의 자리로 계산 */
      var rows = '', easy = [], hard = [];
      var now = S.kstNow();
      for (var i = 0; i < 12; i++) {
        var d = new Date(now.getFullYear(), now.getMonth() + i, 15, 12);
        var jd = S.jdAt(d.getFullYear(), d.getMonth() + 1, 15, 12);
        var sp = S.posAt('sun', jd);
        var a = S.aspectBetween(sp.lon, p1.lon, true);
        var line = a ? (a.cls === 'rub' ? '속도를 맞출 일이 생겨요.' : '편하게 흐르는 달이에요.') : '큰 각이 없는 달이에요.';
        if (a && a.cls === 'rub') hard.push((d.getMonth() + 1) + '월');
        else if (a) easy.push((d.getMonth() + 1) + '월');
        rows += '<div class="row"><span class="g">' + (d.getMonth() + 1) + '월</span><span class="nm">' + sp.signKo + '</span>' +
          '<span class="tx">' + (a ? planetKo(A.points[0]) + '과 ' + a.ko + ' ' + a.orb.toFixed(0) + '° — ' : '') + line + '</span></div>';
      }
      var sum = (easy.length ? '편한 달은 ' + easy.join(' · ') + '이에요. ' : '') + (hard.length ? '속도를 맞출 달은 ' + hard.join(' · ') + '이에요.' : '');
      var month = '<section class="plus-sec"><h2>앞으로 열두 달</h2>' +
        '<p class="small">매달 15일 낮 12시, 해의 자리로 계산했어요.</p><div class="rows">' + rows + '</div>' +
        (sum ? '<p class="p" style="margin-top:10px">' + S.esc(sum) + '</p>' : '') +
        '<p class="p">이 흐름은 좋고 나쁨이 아니라, 밀 때와 멈출 때를 나눈 거예요. ' +
        (hard.length ? hard.slice(0, 2).join(' · ') + '에는 새로 벌이기보다 하던 것을 정리하는 쪽이 나아요.' : '올해는 큰 충돌 없이 흘러가니, 정한 속도를 지키는 편이 나아요.') + '</p></section>';

      var closing = A.final ? '<section class="plus-sec"><h2>한 줄 정리</h2>' +
        A.final.map(function (x) { return '<p class="p">' + S.esc(x) + '</p>'; }).join('') + '</section>' : '';

      var tail = A.secs.slice(4).map(function (sec) {
        var k = 0;
        var inner = sec.ps.map(function (p) {
          if (p === '{ACT}') {
            return A.actions.map(function (t, i) {
              return '<div class="row"><span class="g">' + (i + 1) + '</span><span class="tx">' + S.esc(t) + '</span></div>';
            }).join('');
          }
          var x = fill(p, map);
          if (!x) return '';
          k++;
          return '<p class="p' + (k === 1 ? ' lead' : '') + '">' + S.esc(x) + '</p>';
        }).join('');
        return secHTML(sec, inner);
      }).join('');

      return {
        free: free,
        checks: A.checks,
        inside: A.inside,
        hook: A.hook,
        blur: '두 사람 사이의 자리를 하나씩 풀어, 무엇이 겹쳤고 그래서 어떻게 되는지 문단으로 적었어요.',
        full: head + basis + month + tail + closing +
          '<div class="btn ghost" data-print style="margin-top:14px">PDF로 저장 (인쇄)</div>',
        mount: function (root) {
          var pr = root.querySelector('[data-print]');
          if (pr) pr.addEventListener('click', function () { window.print(); });
        }
      };
    };
  }

  /* ---------- 주역 : 여섯 효 ---------- */
  function buildIching(ctx) {
    var now = S.kstNow();
    var seed = S.dateKey(now);
    var g = ctx.birth ? (ctx.birth.y + '-' + ctx.birth.m + '-' + ctx.birth.d) : 'guest';
    var lines = [];
    for (var i = 0; i < 6; i++) {
      var v = 6 + (hash(seed + '|' + g + '|' + i) % 4);   /* 6 · 7 · 8 · 9 */
      lines.push(v);
    }
    var bits = lines.map(function (v) { return v === 7 || v === 9 ? '1' : '0'; });
    var lower = TRIGRAM[bits.slice(0, 3).join('')] || TRIGRAM['111'];
    var upper = TRIGRAM[bits.slice(3, 6).join('')] || TRIGRAM['111'];
    var pure = PURE[bits.join('')];
    var moving = lines.map(function (v, i) { return (v === 6 || v === 9) ? i + 1 : 0; }).filter(Boolean);

    var bars = lines.slice().reverse().map(function (v) {
      var yang = (v === 7 || v === 9);
      return '<div style="display:flex;gap:6px;justify-content:center;margin:3px 0">' +
        (yang ? '<i style="display:block;width:120px;height:9px;background:var(--deep)"></i>'
              : '<i style="display:block;width:56px;height:9px;background:var(--deep)"></i><i style="display:block;width:56px;height:9px;background:var(--deep)"></i>') +
        '</div>';
    }).join('');

    var p1 = '오늘 세운 괘는 아래 ' + lower.ko + '(' + lower.nat + ') · 위 ' + upper.ko + '(' + upper.nat + ')예요.' +
      (pure ? ' 여덟 괘 가운데 ' + pure + '예요.' : '') +
      ' 아래는 ' + lower.line + ', 위는 ' + upper.line + '예요.';
    var p2 = '아래가 ' + lower.nat + '의 성질을 띠고 위가 ' + upper.nat + '의 성질을 띠니, 오늘의 일은 ' + lower.line + '는 쪽에서 시작해 ' +
      upper.line + '는 쪽으로 흘러갑니다.';
    var p3 = moving.length
      ? '움직이는 효가 ' + moving.join(' · ') + '번째에 있어요. 그 자리에서 결정이 한 번 바뀌어요.'
      : '움직이는 효가 없어요. 오늘은 세운 그대로 두는 편이 나아요.';

    var eff = ['아래에서 첫 자리 — 시작을 서두르지 마세요.', '둘째 자리 — 가까운 사람의 말을 먼저 들어 보세요.',
      '셋째 자리 — 멈출 때를 정해 두세요.', '넷째 자리 — 밖으로 나가는 말을 한 번 줄이세요.',
      '다섯째 자리 — 중심을 잡고 한 가지만 고르세요.', '맨 위 자리 — 끝을 맺고 다음을 보세요.'];

    return {
      free: '<div class="card" style="text-align:center"><p class="small" style="color:var(--gold-d);font-weight:700">' +
        (pure || lower.ko + ' · ' + upper.ko) + '</p>' + bars +
        '<p class="small" style="margin-top:6px">아래 ' + lower.ko + ' · 위 ' + upper.ko + ' · ' + S.dateKey(now) + '</p></div>' +
        '<div class="card"><p class="p">' + S.esc(p1) + '</p><p class="p">' + S.esc(p2) + '</p><p class="p">' + S.esc(p3) + '</p></div>',
      blur: '여섯 효를 하나씩 놓고, 오늘 어느 자리에서 결정이 바뀌는지와 그 자리에서 할 말을 적었어요.',
      full: '<section><h2>여섯 효</h2><p class="small">아래에서부터 첫 효예요.</p><div class="rows">' +
        eff.map(function (t, i) {
          return '<div class="row"><span class="g">' + (i + 1) + '</span><span class="nm">' + (lines[i] === 7 ? '양' : lines[i] === 8 ? '음' : lines[i] === 9 ? '양 · 움직임' : '음 · 움직임') + '</span>' +
            '<span class="tx">' + S.esc(t) + '</span></div>';
        }).join('') + '</div></section>' +
        '<section style="margin-top:18px"><h2>오늘의 한 가지</h2><p class="p">' + S.esc(eff[(moving[0] || 3) - 1]) + '</p></section>'
    };
  }

  /* ---------- 자미두수 (원고 준비 중) ---------- */
  function buildZiwei(ctx) {
    return {
      free: '<div class="card"><p class="p">자미두수 명반은 원고를 준비하고 있어요. 열두 궁에 별을 놓는 표와 해설 문장이 갖춰지면 이 자리에서 열려요.</p>' +
        '<p class="small" style="margin-top:8px">열두 궁 · 주성과 보성 · 대한(大限) 흐름으로 읽는 명반이에요. 지금은 값과 결제 없이 안내만 둡니다.</p></div>',
      full: ''
    };
  }

  window.CONTENT = window.CONTENT || {};
  window.CONTENT.romance = buildFortune('romance');
  window.CONTENT.work = buildFortune('work');
  window.CONTENT.money = buildFortune('money');
  window.CONTENT.ziwei = buildZiwei;
  window.CONTENT.iching = buildIching;
}());
