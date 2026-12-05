/* 별빛 서재 · 세 장 조합 해설 엔진 (2026-12-03)
   카드 쌍 6천 가지를 미리 적지 않고, 뽑힌 세 장의 성질을 계산해 문장을 만듭니다.
   규칙: 같은 수트 반복 · 대아르카나 비율 · 원소 조합 · 숫자의 합(1~22) ·
         정·역 비율 · 코트 카드 유무 · 같은 숫자 반복 · 세 수트가 다를 때.
   결과: { lead, para, advice, sentences, facts } — 문단은 3~5문장. */
(function (root) {
  'use strict';

  var SUIT = {
    wands: { ko: '완드', element: '불', domain: '의욕과 일' },
    cups: { ko: '컵', element: '물', domain: '감정과 관계' },
    swords: { ko: '소드', element: '공기', domain: '생각과 말' },
    pentacles: { ko: '펜타클', element: '흙', domain: '생활과 돈' }
  };
  var ELEM_ORDER = ['불', '물', '공기', '흙'];
  var ELEM_TRAIT = {
    '불': '하고 싶은 마음과 추진력',
    '물': '마음의 결',
    '공기': '생각과 말',
    '흙': '생활과 몸의 감각'
  };
  var RANK_MEAN = {
    '1': '시작', '2': '균형과 선택', '3': '첫 결과', '4': '멈춤과 안정', '5': '부딪힘과 변화',
    '6': '회복과 나눔', '7': '견디며 점검하기', '8': '속도와 집중', '9': '마무리 직전',
    '10': '끝과 다음', 'p': '새 소식', 'n': '움직임', 'q': '돌봄', 'k': '책임'
  };
  /* 원소 두 개의 관계 — 열쇠는 ELEM_ORDER 순서로 정렬해 만듭니다. */
  var ELEM_PAIR = {
    '불|물': ['불과 물이 한자리에 있어, 나아가려는 마음과 눌러앉으려는 마음이 같이 있습니다.',
      '물과 불이 부딪히는 자리라, 하고 싶은 마음과 지키고 싶은 마음이 동시에 올라옵니다.'],
    '불|공기': ['불과 공기는 서로를 키우는 짝이라, 생각한 것이 행동으로 잘 옮겨갑니다.',
      '공기와 불이 만나, 머리에 있던 것이 몸으로 내려오기 좋은 자리입니다.'],
    '불|흙': ['불과 흙은 서로 다른 결이라, 의욕이 생활의 리듬을 만나면 속도가 조금 늦춰집니다.'],
    '물|공기': ['공기와 물은 생각과 감정이 서로를 흐리기 쉬운 짝이라, 확인하는 말이 도움이 됩니다.'],
    '물|흙': ['물과 흙은 서로를 기르는 짝이라, 마음과 생활이 함께 자랍니다.',
      '흙과 물이 만나, 감정이 생활 안에서 단단해집니다.'],
    '공기|흙': ['공기와 흙이 어긋나 있어, 생각의 속도와 현실의 속도가 다릅니다.',
      '흙과 공기가 서로 다른 결이라, 머리로는 알지만 몸이 늦게 따라오는 자리입니다.']
  };

  function arr(x) { return [].concat(x || []).filter(Boolean); }
  function koOf(c) { return (c && c.ko) || '카드'; }

  /* ---------- 한국어 조사 ---------- */
  var DIGIT_JONG = { '0': true, '1': true, '3': true, '6': true, '7': true, '8': true };
  var DIGIT_READ = { '0': '영', '1': '일', '2': '이', '3': '삼', '4': '사', '5': '오', '6': '육', '7': '칠', '8': '팔', '9': '구' };
  function lastJong(word) {
    var s = String(word).replace(/[」』\)\]\}"'”’\s]+$/, '');
    if (!s) return false;
    var ch = s.charAt(s.length - 1);
    if (ch >= '0' && ch <= '9') return !!DIGIT_JONG[ch];
    var code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return (code - 0xAC00) % 28 !== 0;
    return false; // 영문·기호로 끝나면 받침 없음으로 봅니다.
  }
  function josa(word, kind) {
    var jong = lastJong(word);
    if (kind === '이/가') return word + (jong ? '이' : '가');
    if (kind === '은/는') return word + (jong ? '은' : '는');
    if (kind === '을/를') return word + (jong ? '을' : '를');
    if (kind === '과/와') return word + (jong ? '과' : '와');
    if (kind === '으로/로') return word + (jong ? '으로' : '로');
    if (kind === '에') return word + '에';
    return word;
  }
  function elementOf(c) {
    if (c.arcana === 'minor' && SUIT[c.suit]) return SUIT[c.suit].element;
    if (ELEM_ORDER.indexOf(c.element) >= 0) return c.element;
    return c.suit && SUIT[c.suit] ? SUIT[c.suit].element : '';
  }
  function isCourt(c) { return c.arcana === 'minor' && ['p', 'n', 'q', 'k'].indexOf(String(c.rank)) >= 0; }
  function numOf(c) { return typeof c.num === 'number' ? c.num : 0; }

  function seedOf(cards) {
    var h = 2166136261;
    cards.forEach(function (c) {
      var s = String(c && c.id || '');
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    });
    return Math.abs(h) || 1;
  }
  function picker(seed) {
    var x = seed || 1;
    return function (n) { x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff; return x % n; };
  }
  function pick(list, rnd) { return list[rnd(list.length) % list.length]; }

  function analyze(cards, revs) {
    var suitCount = {}, elemCount = {}, rankCount = {}, majors = 0, courts = 0, revCount = 0, sum = 0;
    cards.forEach(function (c, i) {
      if (c.arcana === 'major') majors++;
      if (c.arcana === 'minor' && c.suit) suitCount[c.suit] = (suitCount[c.suit] || 0) + 1;
      if (isCourt(c)) courts++;
      var e = elementOf(c);
      if (e) elemCount[e] = (elemCount[e] || 0) + 1;
      var r = c.arcana === 'minor' ? String(c.rank) : '';
      if (r) rankCount[r] = (rankCount[r] || 0) + 1;
      sum += numOf(c);
      if (revs[i]) revCount++;
    });
    var reduced = sum;
    while (reduced > 22) {
      reduced = String(reduced).split('').reduce(function (a, d) { return a + Number(d); }, 0);
    }
    return {
      cards: cards, revFlags: revs.map(function (x) { return !!x; }), revCount: revCount,
      suitCount: suitCount, elemCount: elemCount, rankCount: rankCount,
      majors: majors, minors: cards.length - majors, courts: courts, sum: sum, reduced: reduced,
      elements: Object.keys(elemCount)
    };
  }

  function majorByNum(n, deck) {
    var list = deck || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].arcana === 'major' && list[i].num === n) return list[i];
    }
    return null;
  }

  function ruleSentences(A, rnd, deck) {
    var out = [];
    var suits = Object.keys(A.suitCount);

    /* 1. 수트 — 같은 무늬가 겹치면 그 영역이 주제 */
    if (suits.length === 1 && A.minors === A.cards.length) {
      var s = SUIT[suits[0]];
      out.push({ key: 'suit', head: true, text: pick([
        josa(s.ko, '이/가') + ' 세 장 모두 나왔습니다. 오늘의 이야기는 ' + s.domain + ' 한 곳으로 모입니다.',
        s.ko + ' 세 장이 나란히 서서, 시선이 ' + s.domain + ' 쪽으로만 향해 있습니다.'
      ], rnd) });
    } else if (suits.length === 2) {
      var two = suits.filter(function (k) { return A.suitCount[k] >= 2; })[0];
      if (two) {
        var other = suits.filter(function (k) { return k !== two; })[0];
        out.push({ key: 'suit', head: true, text: pick([
          josa(SUIT[two].ko, '이/가') + ' 두 장이라 중심은 ' + SUIT[two].domain + '입니다. ' + josa(SUIT[other].ko, '은/는') + ' 그 옆에서 다른 결을 보탭니다.',
          SUIT[two].ko + ' 두 장이 무게를 잡고, ' + josa(SUIT[other].ko, '이/가') + ' 방향을 살짝 틀어 줍니다.'
        ], rnd) });
      }
    } else if (suits.length === 3) {
      var d = suits.map(function (k) { return SUIT[k].domain; });
      out.push({ key: 'suit', head: true, text: pick([
        '세 수트가 하나씩 나와, ' + d.slice(0, -1).join('·') + '·' + josa(d[d.length - 1], '이/가') + ' 각자 다른 말을 합니다.',
        '무늬가 셋으로 갈려, ' + d.join('·') + ' 사이에서 우선순위를 정해야 하는 자리입니다.'
      ], rnd) });
    }

    /* 2. 대아르카나 비율 */
    var MAJ = {
      '3': ['세 장이 모두 대아르카나입니다. 지금은 내가 정하는 것보다 큰 흐름이 먼저 움직이는 시기입니다.',
        '큰 별만 세 장이라, 이번 일은 한 사람의 선택보다 흐름 자체가 이끄는 쪽에 가깝습니다.'],
      '2': ['대아르카나가 두 장이라, 이미 굴러가기 시작한 일이 있습니다. 내 몫은 그 흐름에 올라타는 것입니다.',
        '큰 별이 두 장이니, 손에 쥔 것보다 이미 정해진 방향이 먼저 움직이고 있습니다.'],
      '1': ['대아르카나 한 장이 중심을 잡고, 나머지 두 장이 오늘의 생활을 구체적으로 그려 줍니다.',
        '큰 별 한 장이 뼈대를 세우고, 두 장의 마이너가 살을 붙입니다.'],
      '0': ['세 장이 모두 마이너입니다. 답은 거창한 곳이 아니라 오늘의 작은 선택 안에 있습니다.',
        '큰 별 없이 마이너만 나와, 지금은 일상의 손끝에서 답을 찾는 자리입니다.']
    };
    out.push({ key: 'major', head: true, text: pick(MAJ[String(A.majors)], rnd) });

    /* 3. 원소 — 같은 원소가 겹칠 때, 그리고 두 원소가 만날 때 */
    var eSame = ELEM_ORDER.filter(function (e) { return A.elemCount[e] >= 2; })[0];
    if (eSame) {
      out.push({ key: 'elemSame', text: pick([
        eSame + ' 기운이 두 번 겹쳐, ' + ELEM_TRAIT[eSame] + '이 이번 흐름의 바탕입니다.',
        eSame + '이 두 장을 채워, ' + ELEM_TRAIT[eSame] + ' 쪽으로 마음이 쏠려 있습니다.'
      ], rnd) });
    }
    if (A.elements.length === 2) {
      var pairKey = ELEM_ORDER.filter(function (e) { return A.elements.indexOf(e) >= 0; }).join('|');
      if (ELEM_PAIR[pairKey]) out.push({ key: 'elemPair', text: pick(ELEM_PAIR[pairKey], rnd) });
    } else if (A.elements.length === 3) {
      out.push({ key: 'elemThree', text: '원소가 ' + josa(A.elements.join('·'), '으로/로') + ' 갈려, 마음과 몸과 생각이 각자 다른 방향을 보고 있습니다. 하나를 고르면 나머지가 따라옵니다.' });
    }

    /* 4. 숫자의 합 → 그 번호의 대아르카나 상징 */
    var m = majorByNum(A.reduced, deck);
    if (m) {
      var majorName = '「' + m.ko + '」';
      out.push({ key: 'number', text: pick([
        A.sum === A.reduced
          ? '세 장의 숫자를 더하면 ' + A.sum + ', 그 자리의 카드는 ' + majorName + ' — ' + (m.kw || '') + '입니다.'
          : '세 장의 숫자를 더하면 ' + A.sum + ', 다시 줄이면 ' + A.reduced + '입니다. 그 자리의 카드는 ' + majorName + ' — ' + (m.kw || '') + '입니다.',
        '숫자를 모으면 ' + A.reduced + '번 자리, ' + josa(majorName, '으로/로') + ' 돌아옵니다. ' + (m.kw || '') + ' 쪽으로 마음이 기울어 있습니다.'
      ], rnd) });
    }

    /* 5. 정·역 비율 */
    if (A.revCount === 3) {
      out.push({ key: 'rev', text: '세 장이 모두 뒤집혀 있습니다. 지금은 밖으로 밀기보다 안쪽에서 정리하는 시간입니다.' });
    } else if (A.revCount === 2) {
      out.push({ key: 'rev', text: '두 장이 뒤집혀 있어, 아직 말하지 못한 마음이 흐름의 절반을 차지합니다.' });
    } else if (A.revCount === 1) {
      out.push({ key: 'rev', text: A.revFlags[1]
        ? '가운데 카드가 뒤집혀 있습니다. 지금 자리에서는 한 걸음 물러나 보는 것이 좋습니다.'
        : '한 장만 뒤집혀 있어, 그 자리에서만 속도를 늦추면 나머지는 잘 갑니다.' });
    } else {
      out.push({ key: 'rev', text: '세 장이 모두 앞을 향해 나왔습니다. 오늘은 미루지 말고 움직여도 좋은 흐름입니다.' });
    }

    /* 6. 코트 카드 — 사람의 자리 */
    if (A.courts > 0) {
      out.push({ key: 'court', text: A.courts === 1
        ? '코트 카드가 한 장 있어, 이 일에는 한 사람의 역할이 중요합니다. 누가 그 자리에 있는지 살펴보세요.'
        : '코트 카드가 ' + A.courts + '장이라, 이번 흐름은 사람 사이에서 갈립니다. 누구와 함께하는지가 답을 바꿉니다.' });
    } else if (A.majors < A.cards.length) {
      out.push({ key: 'court', text: '코트 카드가 없어, 이번 흐름의 중심은 사람이 아니라 일 자체입니다.' });
    }

    /* 7. 같은 숫자 반복 — 마이너의 숫자끼리, 또는 메이저의 번호끼리 */
    var rank2 = Object.keys(A.rankCount).filter(function (r) { return A.rankCount[r] >= 2; })[0];
    if (rank2) {
      var rm = RANK_MEAN[rank2] || '';
      if (rm) out.push({ key: 'rank2', text: '같은 숫자 ' + rank2 + '이 두 번 나와, ' + rm + '이라는 결이 이번 주제를 두 번 두드립니다.' });
    } else {
      var majNums = {};
      A.cards.forEach(function (c) { if (c.arcana === 'major') majNums[c.num] = (majNums[c.num] || 0) + 1; });
      var dup = Object.keys(majNums).filter(function (n) { return majNums[n] >= 2; })[0];
      if (dup !== undefined) out.push({ key: 'rank2', text: '같은 번호 ' + dup + '이 두 장에 겹쳐, 그 숫자의 결이 이번 흐름을 두 번 부릅니다.' });
    }

    return out;
  }

  function adviceFor(A, rnd) {
    var e = ELEM_ORDER.slice().sort(function (a, b) {
      return (A.elemCount[b] || 0) - (A.elemCount[a] || 0);
    })[0];
    var ADV = {
      '불': ['오늘은 한 가지에만 불을 붙여 보세요. 작게 지핀 불이 오래갑니다.',
        '하고 싶은 쪽을 하나 골라 5분만 시작해 보세요. 나머지는 그 뒤에 따라옵니다.'],
      '물': ['오늘은 마음을 먼저 확인해 보세요. 답은 그다음에 따라옵니다.',
        '느낀 것을 한 줄 적어 두세요. 그 한 줄이 오늘의 방향을 정해 줍니다.'],
      '공기': ['오늘은 한 문장으로 정리해 보세요. 말이 분명해지면 선택도 가벼워집니다.',
        '생각을 글로 꺼내 두세요. 머릿속에 둘 때보다 훨씬 다루기 쉬워집니다.'],
      '흙': ['오늘은 손에 잡히는 하나를 끝내 보세요. 그 하나가 하루를 지탱합니다.',
        '몸을 먼저 움직여 보세요. 한 끼, 한 번의 산책이 판단을 맑게 합니다.']
    };
    if (A.revCount >= 2) return pick(['오늘은 결정을 미뤄도 괜찮습니다. 대신 마음에 남은 것을 한 줄 적어 두세요.',
      '서두르지 마세요. 뒤집힌 카드는 멈추라는 뜻보다, 안을 먼저 보라는 뜻에 가깝습니다.'], rnd);
    if (A.majors === A.cards.length) return pick(['내 뜻대로 되지 않는 부분을 인정하고, 맞는 방향으로 몸을 맡겨 보세요.',
      '오늘은 밀기보다 흐름을 읽는 쪽이 이깁니다. 한 발만 옮겨 보세요.'], rnd);
    if (A.courts >= 2) return pick(['오늘은 혼자 정하지 말고 한 사람에게 먼저 물어보세요. 그 한 마디가 방향을 바꿉니다.',
      '곁의 사람에게 마음을 열어 보세요. 이번 카드는 사람 사이에서 답을 찾으라고 말합니다.'], rnd);
    if (ADV[e] && A.elemCount[e]) return pick(ADV[e], rnd);
    return pick(['오늘은 세 장이 가리킨 한 곳만 기억하세요. 나머지는 내일 이어서 읽으면 됩니다.'], rnd);
  }

  function flowLine(A, rnd) {
    var pos = ['지나온 자리', '지금 자리', '앞으로의 자리'];
    var name = A.cards.map(function (c, i) {
      return koOf(c) + (A.revFlags[i] ? ' 역방향' : '');
    });
    var t = [pos[0] + '의 ' + name[0], pos[1] + '의 ' + name[1], pos[2] + '의 ' + name[2]];
    return pick([
      t[0] + '에서 ' + josa(t[1], '으로/로') + ', 다시 ' + josa(t[2], '으로/로') + ' 이어집니다.',
      t[0] + '의 결이 ' + josa(t[1], '에') + ' 닿아 있고, 그 끝에 ' + josa(t[2], '이/가') + ' 서 있습니다.'
    ], rnd);
  }

  /* ---------- 공개 API ---------- */
  function read(cards, revs, deck) {
    cards = arr(cards).slice(0, 3);
    var rv = [].concat(revs || []).slice(0, cards.length);   /* false도 자리를 지켜야 합니다 */
    while (rv.length < cards.length) rv.push(false);
    revs = rv;
    var A = analyze(cards, revs);
    var rnd = picker(seedOf(cards));
    var rules = ruleSentences(A, rnd, deck || (root && root.TAROT78) || []);

    var head = rules.filter(function (r) { return r.head; });
    var rest = rules.filter(function (r) { return !r.head; });
    for (var i = rest.length - 1; i > 0; i--) {
      var j = rnd(i + 1);
      var tmp = rest[i]; rest[i] = rest[j]; rest[j] = tmp;
    }
    var chosen = head.concat(rest.slice(0, 2));
    var lines = [flowLine(A, rnd)].concat(chosen.map(function (r) { return r.text; }));

    var uniq = [];
    lines.forEach(function (t) { if (t && uniq.indexOf(t) < 0) uniq.push(t); });
    if (uniq.length > 5) uniq = uniq.slice(0, 5);
    while (uniq.length < 3) {
      uniq.push('세 장을 겹쳐 읽으면, 지금 붙잡을 것과 놓아도 되는 것이 조금 더 또렷해집니다.');
    }

    return {
      lead: uniq[0],
      para: uniq.slice(1).join(' '),
      sentences: uniq,
      advice: adviceFor(A, rnd),
      facts: {
        suits: A.suitCount, majors: A.majors, elements: A.elemCount,
        revs: A.revCount, courts: A.courts, sum: A.sum, reduced: A.reduced
      }
    };
  }

  root.TarotCombo = { read: read, analyze: analyze };
})(typeof window !== 'undefined' ? window : globalThis);
