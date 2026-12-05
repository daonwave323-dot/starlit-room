/* 별빛 서재 — '루나의 수정구' 갈래·답 (2026-12-05)
   답은 서버·API 없이 출생차트 계산값(행성 자리·하우스·달 위상·오늘 점수)으로만 만듭니다.
   같은 갈래라도 사람·날짜·상대 별자리가 다르면 문장이 달라집니다. */
(function () {
  var EL = ['불', '물', '공기', '흙'];
  var ELS = EL;
  /* 별자리 순서 → 원소 (양·사자·사수 = 불 …) */
  var SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo',
    'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];

  /* 주제별 성향 — 그 주제를 맡은 행성이 어느 원소에 있느냐로 갈립니다 */
  var TRAIT = {
    love: {
      불: '좋아하면 먼저 달려가는 쪽입니다. 다만 속도가 상대를 앞지르면 그 열기가 부담이 됩니다.',
      물: '상대의 기분을 먼저 읽습니다. 그런데 읽은 것을 확인하지 않아 혼자 결론을 내리기 쉬워요.',
      공기: '대화로 가까워지는 사람입니다. 말이 잘 통하는데 정작 마음은 늦게 꺼내요.',
      흙: '한번 정하면 오래 갑니다. 대신 시작이 느려, 기회를 흘려보내는 쪽이 문제입니다.'
    },
    work: {
      불: '밀어붙여 성과를 내는 자리에 강합니다. 다만 사람을 태우면서 가는 걸 스스로 알아야 해요.',
      물: '분위기를 읽어 판을 짜는 쪽입니다. 감정 소모가 성과를 갉아먹는 걸 조심하세요.',
      공기: '정보와 사람을 잇는 자리에 맞습니다. 결정을 미루는 습관만 고치면 빠릅니다.',
      흙: '꾸준함으로 이기는 자리입니다. 다만 바뀌는 판에 늦게 올라타는 게 약점이에요.'
    },
    money: {
      불: '크게 걸고 크게 잃는 쪽이라 한도가 먼저입니다. 금액 기준을 정해 두면 강해집니다.',
      물: '돈을 감정으로 씁니다. 기분이 상한 날의 지출을 막는 것만으로 결과가 달라져요.',
      공기: '구조와 정보로 접근합니다. 다만 판단이 많아 실행이 늦습니다.',
      흙: '모으는 힘이 좋습니다. 굴리는 자리에서 지나치게 보수적인 게 유일한 약점이에요.'
    },
    life: {
      불: '몸이 먼저 움직입니다. 쉬는 걸 죄처럼 여기는 습관이 오래 갈 힘을 깎아요.',
      물: '컨디션이 기분을 따라갑니다. 잠과 물, 이 두 가지만 지켜도 하루가 달라져요.',
      공기: '머리가 먼저 지칩니다. 몸을 쓰는 시간을 일정에 박아 두는 게 답입니다.',
      흙: '루틴이 곧 힘입니다. 다만 루틴이 깨지면 하루를 통째로 버리는 게 약점이에요.'
    }
  };

  /* 달이 어느 원소를 지나는가 — 오늘의 공기 */
  var MOON = {
    불: '오늘은 밀고 나가는 쪽으로 하루가 열립니다. 결정을 오늘 안에 끝내는 게 좋아요.',
    물: '오늘은 감정이 먼저 움직입니다. 판단은 하루 묵혔다가 보세요.',
    공기: '오늘은 말과 정보가 잘 통합니다. 물어보고 확인하기에 좋은 날이에요.',
    흙: '오늘은 손에 잡히는 것만 하세요. 정리하고 다지는 쪽이 남습니다.'
  };

  var T = [
    /* ── 연애 · 관계 (상대 정보를 받는 갈래) ── */
    { id: 'love', ko: '연애 온도', q: '너와 나, 지금 몇 도일까', on: 1, need: 'other', pt: 'venus', hs: [5, 7], fam: 'love',
      g: '먼저 마음을 꺼내는 쪽이 오늘의 온도를 올립니다. 재는 대신 말해 보세요.',
      m: '온도는 오르내려도 방향은 살아 있습니다. 오늘은 확인 대신 기다려 보세요.',
      l: '오늘은 온도를 재지 마세요. 두 사람이 웃은 날이 더 오래 남습니다.' },
    { id: 'crush', ko: '썸 궁합', q: '썸에서 연애로 넘어갈까', on: 1, need: 'other', pt: 'venus', hs: [5, 7], fam: 'love',
      g: '한 걸음 보태면 넘어갈 자리입니다. 가벼운 약속 하나를 먼저 잡으세요.',
      m: '상대는 아직 재고 있습니다. 오늘은 한 번 더 먼저 다가가는 쪽이 유리해요.',
      l: '오늘은 밀지 마세요. 밀면 오히려 물러섭니다.' },
    { id: 'mind', ko: '속마음', q: '그 사람, 나를 어떻게 볼까', on: 1, need: 'other', pt: 'moon', hs: [7, 3], fam: 'love',
      g: '생각보다 다정하게 보고 있습니다. 다만 표현이 늦을 뿐이에요.',
      m: '호의와 부담이 반쯤 섞여 있습니다. 부담을 덜어 주면 호의가 커져요.',
      l: '그 사람 안에 지금 다른 일이 가득합니다. 나중에 다시 물어도 늦지 않아요.' },
    { id: 'reunion', ko: '재회', q: '끝난 인연, 다시 이어질까', on: 0, need: 'other', pt: 'moon', hs: [8, 12], fam: 'love',
      g: '먼저 연락할 명분이 하나쯤 생깁니다. 가벼운 말로 여세요.',
      m: '마음은 남아 있지만 타이밍이 아닙니다. 오늘은 그리움만 정리하세요.',
      l: '끝난 자리에 다시 앉지 마세요. 오늘은 앞을 보는 날입니다.' },
    { id: 'one-sided', ko: '짝사랑', q: '이 마음, 계속 가도 될까', on: 0, need: 'other', pt: 'venus', hs: [5, 12], fam: 'love',
      g: '오늘 당신의 마음은 잘 전해집니다. 한 번쯤 표현해도 좋아요.',
      m: '혼자 키우는 마음이 커지고 있습니다. 조금 덜어 두는 편이 낫습니다.',
      l: '같은 마음이라도 이 시기에는 씨앗이 아닙니다. 오늘은 고백하지 마세요.' },
    { id: 'after', ko: '후폭풍', q: '그 사람, 내 빈자리 느낄까', on: 0, need: 'other', pt: 'moon', hs: [8, 7], fam: 'love',
      g: '곧 느낍니다. 말이 아니라 사라진 자리로 먼저 알게 됩니다.',
      m: '아직은 아닙니다. 조급하게 확인하면 그 자리가 메워집니다.',
      l: '느끼게 하려는 마음이 나를 더 지치게 합니다. 오늘은 내 자리를 채우세요.' },
    { id: 'social', ko: '사회생활', q: '사람들 사이에서 어떻게 보일까', on: 0, pt: 'sun', hs: [11, 1], fam: 'life',
      g: '오늘 당신의 말은 사람들 사이에 잘 남습니다. 한 마디를 아껴 쓰세요.',
      m: '무난하게 지나갑니다. 나서지 않는 쪽이 오히려 좋게 보입니다.',
      l: '말이 조금씩 어긋나는 날입니다. 설명 대신 미소로 넘기세요.' },
    { id: 'date', ko: '데이트 코스', q: '오늘 어디로 갈까', on: 0, pt: 'venus', hs: [5, 4], fam: 'love',
      g: '멀리보다 가까운 곳이 좋습니다. 걷는 자리가 대화를 만들어 줍니다.',
      m: '익숙한 곳이 낫습니다. 새로 찾으려다 지치는 날이에요.',
      l: '약속을 새로 잡기보다 오늘은 각자의 저녁을 권합니다.' },

    /* ── 일 · 돈 ── */
    { id: 'work', ko: '이직', q: '버틸까, 떠날까', on: 1, pt: 'saturn', hs: [10, 6], fam: 'work',
      g: '지금 움직이면 받아 주는 자리가 있습니다. 서두르지 말고 조건을 보세요.',
      m: '떠나기엔 이릅니다. 버티는 대신 준비를 쌓아 두세요.',
      l: '마음이 먼저 나가 있습니다. 오늘 결정은 접고 내일 다시 보세요.' },
    { id: 'side', ko: '부업', q: '제2의 월급, 시작해도 될까', on: 1, pt: 'mercury', hs: [6, 3], fam: 'work',
      g: '작게 시작하기에 좋습니다. 첫 벌이보다 첫 손님을 남기세요.',
      m: '준비는 되었는데 시간이 없습니다. 하나만 골라 시작하세요.',
      l: '지금은 본업을 지키는 게 남는 장사입니다.' },
    { id: 'money', ko: '재테크', q: '지금 손대도 될까', on: 1, pt: 'jupiter', hs: [2, 8], fam: 'money',
      g: '분할로 조금씩 들어가기 좋은 날입니다. 한 번에 걸지 마세요.',
      m: '관망이 낫습니다. 오늘 들어간 돈은 오래 묶일 수 있어요.',
      l: '손대지 마세요. 오늘 낸 판단은 감정이 절반입니다.' },
    { id: 'biz', ko: '사업 운세', q: '이 판, 벌여도 될까', on: 0, pt: 'mars', hs: [10, 2], fam: 'work',
      g: '이야기를 꺼내기에 좋은 날입니다. 첫 반응이 방향을 알려 줍니다.',
      m: '준비가 반, 사람이 반입니다. 버는 것보다 같이 갈 사람을 보세요.',
      l: '오늘은 판을 키우지 마세요. 계산이 식은 뒤에 다시 보세요.' },
    { id: 'career', ko: '커리어', q: '지금 방향이 맞을까', on: 0, pt: 'sun', hs: [10, 9], fam: 'work',
      g: '맞습니다. 다만 이름표를 바꿀 때입니다. 하던 일을 다르게 불러 보세요.',
      m: '방향은 맞는데 속도가 어긋납니다. 서두르면 오해를 삽니다.',
      l: '지금은 방향을 바꾸는 때가 아닙니다. 버티면 자리가 열립니다.' },
    { id: 'exam', ko: '시험', q: '이번 시험, 될까', on: 0, pt: 'mercury', hs: [3, 9], fam: 'work',
      g: '됩니다. 마지막 확인을 두 번 하세요. 그 두 번이 점수를 바꿉니다.',
      m: '노력만큼 나옵니다. 새것을 펴지 말고 아는 것을 다시 보세요.',
      l: '컨디션이 점수를 깎는 날입니다. 오늘은 일찍 눕는 게 공부입니다.' },

    /* ── 생활 ── */
    { id: 'body', ko: '운동', q: '몸을 움직여도 될까', on: 0, pt: 'mars', hs: [6, 1], fam: 'life',
      g: '움직이면 기운이 확실히 돕니다. 무게보다 자세에 쓰세요.',
      m: '가볍게만 하세요. 무리하면 내일 하루를 잃습니다.',
      l: '오늘은 쉬는 쪽이 운동입니다. 잠을 먼저 채우세요.' },
    { id: 'pet', ko: '반려동물', q: '지금 들여도 될까', on: 0, pt: 'moon', hs: [6, 4], fam: 'life',
      g: '인연이 잘 붙는 시기입니다. 다만 마지막까지 책임을 생각하세요.',
      m: '마음은 앞섰는데 시간이 모자랍니다. 산책 시간부터 세어 보세요.',
      l: '지금은 아닙니다. 돌볼 여유가 생긴 뒤에 다시 물으세요.' },
    { id: 'move', ko: '이민·이사', q: '떠나도 될까', on: 0, pt: 'moon', hs: [4, 9], fam: 'life',
      g: '떠날 수 있는 날입니다. 다만 돌아올 문을 닫지는 마세요.',
      m: '준비가 덜 되었습니다. 서류와 돈을 먼저 맞춰 두세요.',
      l: '지금 떠나면 도망이 됩니다. 마음이 정리된 뒤에 움직이세요.' },
    { id: 'style', ko: '스타일링', q: '오늘 뭘 입을까', on: 0, pt: 'venus', hs: [1, 2], fam: 'life',
      g: '밝은 색이 오늘의 기운을 이끕니다. 하나만 튀게 하세요.',
      m: '익숙한 옷이 낫습니다. 새것은 다음 기회에.',
      l: '오늘은 편한 옷이 정답입니다. 눈보다 몸이 먼저예요.' }
  ];
  var BY = {};
  T.forEach(function (t) { BY[t.id] = t; });

  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function elOf(sig) { var i = SIGNS.indexOf(sig); return i < 0 ? '공기' : EL[i % 4]; }
  function band3(v) { return v >= 80 ? 'g' : v >= 68 ? 'm' : 'l'; }
  function pos(p) { return p ? (p.signKo + (p.deg != null ? ' ' + p.deg + '°' : '') + (p.house ? ' · ' + p.house + '하우스' : '')) : ''; }

  /* 상대 별자리와의 관계 */
  function partnerClause(si, pi, pKo) {
    if (si == null || pi == null || !pKo) return '';
    var d = ((pi - si) % 12 + 12) % 12;
    if (d === 0) return '상대도 ' + pKo + '라, 두 사람의 망설임이 같은 자리에서 겹칩니다.';
    if (d % 4 === 0) return pKo + '인 상대와는 삼분각으로 결이 잘 맞습니다. 한쪽이 걸으면 다른 쪽이 따라옵니다.';
    if (d === 6) return pKo + '인 상대는 정반대 자리라 서로의 빈 곳을 채웁니다. 다만 말이 엇갈리기 쉬워요.';
    if (d % 3 === 0) return pKo + '인 상대와는 사분각이라 부딪힙니다. 그런데 부딪힌 자리에 진심이 남아요.';
    return pKo + '인 상대와는 아직 서로를 재는 중입니다. 오늘은 더 두고 보세요.';
  }


  /* ── 축 늘리기 (2026-12-05) — 같은 갈래라도 사람·날마다 문장이 갈라지도록 ── */
  /* 달 위상: 삭·상현·보름·하현 4국면 */
  var PHASE = {
    '삭': '달이 아직 비어 있는 시기입니다. 오늘은 시작보다 정리를 택하세요.',
    '상현': '달이 차오르는 중입니다. 미뤄 둔 일을 하나 꺼내기 좋은 때예요.',
    '보름': '달이 가득 찬 날입니다. 감정도 같이 커지니 말은 반만 하세요.',
    '하현': '달이 기우는 시기입니다. 붙잡기보다 놓아 주는 쪽이 남습니다.'
  };
  /* 요일 — 그날의 결 */
  var WEEK = [
    '일요일이라 마음이 느슨합니다. 결정은 월요일로 미뤄도 됩니다.',
    '월요일, 판이 새로 열립니다. 오늘 잡은 순서가 한 주를 정합니다.',
    '화요일은 밀어붙이기 좋은 날입니다. 한 가지는 끝까지 가 보세요.',
    '수요일, 중간에서 흔들리는 날입니다. 확인 한 번이 사고를 막습니다.',
    '목요일은 넓히기 좋은 날입니다. 사람에게 먼저 말을 거세요.',
    '금요일이라 마음이 앞섭니다. 약속은 가볍게, 마무리는 단단히.',
    '토요일은 내 편인 날입니다. 남보다 나에게 시간을 쓰세요.'
  ];
  /* 하우스 한 줄 — 어느 자리가 문제인지 */
  var HOUSE = {
    1: '1하우스, 내가 보이는 자리입니다. 태도 하나로 오늘이 달라집니다.',
    2: '2하우스, 내 것과 값의 자리입니다. 돈보다 기준을 먼저 세우세요.',
    3: '3하우스, 말과 가까운 사람의 자리입니다. 짧은 연락 하나가 열쇠예요.',
    4: '4하우스, 집과 뿌리의 자리입니다. 돌아갈 곳을 먼저 살피세요.',
    5: '5하우스, 즐김과 마음의 자리입니다. 잘 보이려는 마음을 내려놓으세요.',
    6: '6하우스, 매일의 자리입니다. 습관 하나만 바꾸면 나머지가 따라옵니다.',
    7: '7하우스, 둘의 자리입니다. 상대의 속도에 반 발만 맞춰 보세요.',
    8: '8하우스, 깊은 자리입니다. 감춘 것을 꺼내면 오히려 가벼워집니다.',
    9: '9하우스, 멀리 보는 자리입니다. 큰 그림에서 답을 찾으세요.',
    10: '10하우스, 이름이 서는 자리입니다. 남이 보는 자리일수록 담백하게.',
    11: '11하우스, 무리의 자리입니다. 혼자보다 여럿일 때 길이 열립니다.',
    12: '12하우스, 쉼의 자리입니다. 숨는 게 답인 날도 있습니다.'
  };
  /* 상대 원소 — 두 사람 사이의 결 */
  var PEER = {
    불: '불의 상대라 열기는 빠른데 오래 타지 않습니다. 불씨를 아껴 두세요.',
    물: '물의 상대라 마음이 깊습니다. 대신 말하지 않으면 그대로 흘러갑니다.',
    공기: '공기의 상대라 대화가 잘 통합니다. 말이 앞서면 마음이 비어 보여요.',
    흙: '흙의 상대라 느리지만 단단합니다. 재촉하면 굳어 버립니다.'
  };
  function phaseOf(dateStr) {
    var d = new Date(dateStr + 'T12:00:00');
    if (isNaN(d)) return '';
    var syn = 29.530588853;
    var ref = Date.UTC(2000, 0, 6, 18, 14) / 86400000;
    var age = (((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12) / 86400000 - ref) % syn) + syn) % syn;
    if (age < 1.8) return '삭';
    if (age < 13.0) return '상현';
    if (age < 16.6) return '보름';
    return '하현';
  }


  /* 원소 강약 한 줄 (2026-12-05) */
  var STRONG = {
    불: '밀어붙이는 힘이 좋아 시작이 빠릅니다.',
    물: '느끼는 힘이 좋아 사람의 마음을 먼저 읽습니다.',
    공기: '잇는 힘이 좋아 말과 정보가 잘 돌아갑니다.',
    흙: '쌓는 힘이 좋아 오래 가는 것을 만듭니다.'
  };
  var WEAK = {
    불: '불이 적어 결정을 오래 미루는 편입니다.',
    물: '물이 적어 감정을 잘 못 읽는 날이 있습니다.',
    공기: '공기가 적어 설명보다 결론으로 먼저 달려갑니다.',
    흙: '흙이 적어 벌여 놓고 마무리를 놓치기 쉽습니다.'
  };


  /* ── 타로 한 장 (2026-12-05) — 날짜·생일·갈래로 같은 날 같은 사람은 같은 장 ── */
  function tarotPick(seed) {
    var deck = window.TAROT78;
    if (!deck || !deck.length) return null;
    var c = deck[hash(seed) % deck.length];
    if (!c) return null;
    var rev = (hash(seed + '|rev') % 3) === 0;
    return { c: c, rev: rev };
  }

  window.ORB_TOPICS = T;
  window.ORB_ANSWER = function (id, d, F, p) {
    var t = BY[id];
    if (!t || !d) return null;
    var k = band3(d.score);
    var salt = hash(d.date + '|' + id + '|' + ((F && F.sun) || '') + '|' + ((p && p.signKo) || '')) % 3;
    var tail = salt === 2 ? t[k === 'g' ? 'm' : 'g'] : t[k];

    /* 근거 칩 — 실제 계산값만 */
    var ev = [];
    var key = (F && F.planets && F.planets[t.pt]) || null;
    if (key) ev.push(key.signKo + (key.house ? ' ' + key.house + 'H' : ''));
    (t.hs || []).forEach(function (n) {
      var h = F && F.houses && F.houses[n - 1];
      if (h && h.signKo) ev.push(n + 'H ' + h.signKo);
    });
    if (F && F.moon) ev.push('오늘 달 ' + F.moon);
    if (ph) ev.push('달 ' + ph);
    if (p && p.signKo) ev.push('상대 ' + p.signKo);

    var pieces = [];
    var ph = phaseOf(d.date);
    var wd = new Date(d.date + 'T12:00:00').getDay();
    if (key) {
      var e = elOf(key.sign);
      var tr = (TRAIT[t.fam] || {})[e] || '';
      pieces.push('당신의 ' + (F.ko[t.pt] || '') + '은 ' + pos(key) + '에 있습니다. ' + tr);
    }
    if (F && F.moon) pieces.push(MOON[elOf(F.moonSign)] || '');
    if (ph && PHASE[ph]) pieces.push(PHASE[ph]);
    var pc = (t.need === 'other' && p) ? partnerClause(F && F.sunIdx, p.idx, p.signKo) : '';
    if (pc) pieces.push(pc);
    if (t.need === 'other' && p && p.idx != null) {
      var pe = PEER[EL[((p.idx % 4) + 4) % 4]];
      if (pe) pieces.push(pe);
    }
    var hPick = (t.hs || [])[salt % Math.max(1, (t.hs || []).length)];
    if (hPick && HOUSE[hPick]) pieces.push(HOUSE[hPick]);
    if (WEEK[wd]) pieces.push(WEEK[wd]);
    pieces.push(tail);
    if (t.need === 'other' && !p) pieces.push('상대 생일을 넣으면 두 사람 별자리로 한 겹 더 좁혀 드립니다.');

    /* ── 층 나누기 (2026-12-05) — 팝업은 한 줄, 전문은 층으로 쌓입니다 ── */
    var sec = [];
    if (key) {
      sec.push({ k: '내 자리', v: '당신의 ' + (F.ko[t.pt] || '주제 행성') + '은 ' + pos(key) + '에 있습니다. ' +
        ((TRAIT[t.fam] || {})[elOf(key.sign)] || '') });
    }
    /* 원소 균형 — 태양·달·상승궁 2점, 나머지 행성 1점 (js/elements.js 와 같은 셈) */
    var buy = null;
    try {
      if (window.ELEMENTS && window.ELEMENTS.tally && window.S && S.birth) buy = window.ELEMENTS.tally(S.birth());
    } catch (e) { buy = null; }
    if (buy && buy.strongest && buy.weakest) {
      sec.push({ k: '원소의 결', v: '가장 많이 쓰는 결은 ' + buy.strongest + ' ' + buy.pct[ELS.indexOf(buy.strongest)] +
        '%, 가장 적은 결은 ' + buy.weakest + ' ' + buy.pct[ELS.indexOf(buy.weakest)] + '%입니다. ' +
        (STRONG[buy.strongest] || '') + ' ' + (WEAK[buy.weakest] || '') });
    }
    if (F && F.moon) sec.push({ k: '오늘의 하늘', v: (MOON[elOf(F.moonSign)] || '') + ' ' + (PHASE[ph] || '') });
    if (t.need === 'other' && p) {
      var pv = (partnerClause(F && F.sunIdx, p.idx, p.signKo) + ' ' +
        (p.idx != null ? (PEER[EL[((p.idx % 4) + 4) % 4]] || '') : '')).trim();
      if (pv) sec.push({ k: '두 사람', v: pv });
    } else if (t.need === 'other') {
      sec.push({ k: '두 사람', v: '상대 생일을 넣으면 두 사람 별자리로 한 겹 더 좁혀 드립니다.' });
    }
    if (hPick && HOUSE[hPick]) sec.push({ k: '오늘 볼 자리', v: HOUSE[hPick] });
    if (WEEK[wd]) sec.push({ k: '하루의 결', v: WEEK[wd] });
    sec.push({ k: '루나의 한마디', v: tail });

    /* 타로 한 장 — 층의 맨 끝, 답을 한 번 더 눌러 주는 자리 */
    var tp = tarotPick(d.date + '|' + id + '|' + ((F && F.sun) || '') + '|' + ((p && p.signKo) || ''));
    var tarot = null;
    if (tp) {
      var txt = (tp.c.daily && tp.c.daily.length ? tp.c.daily[tp.c.daily.length - 1] : '') || tp.c.kw || '';
      tarot = { ko: tp.c.ko, kw: tp.c.kw || '', rev: tp.rev, art: tp.c.art || '', line: txt };
      sec.push({ k: '타로 한 장 · ' + tp.c.ko + (tp.rev ? ' (역)' : ''), v: (tp.c.kw ? tp.c.kw + ' — ' : '') + txt });
      ev.push('타로 ' + tp.c.ko);
    }

    var long = pieces.filter(Boolean).join(' ');
    return {
      t: t.q,
      s: tail,
      sec: sec,
      tarot: tarot,
      a: long,
      ev: ev.slice(0, 4),
      basis: '플라시두스 하우스 · VSOP87D 행성 위치 · 오늘 ' + d.score + '° ' + d.band +
        (ph ? ' · 달 ' + ph : '')
    };
  };
}());
