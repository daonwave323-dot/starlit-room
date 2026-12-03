/* 별빛 서재 · 오늘의 운세 — 열두 별자리 × 매일 (2026-12-04)
   ─────────────────────────────────────────────────────────────
   · 주소는 열둘로 고정입니다: #/today/aries … #/today/pisces (별자리를 고르지 않으면 내 태양 자리)
   · 내용은 그날의 실제 계산값에서만 나옵니다 — 달이 지나는 자리, 달의 위상, 행성 사이의 각도.
     계산은 engine/astro.js + js/fortune.js(SL.posAt · aspectBetween · dayScore)가 한 값을 씁니다.
   · 전부 무료입니다. 중간에서 자르지 않고 여섯 항목을 끝까지 엽니다. 유료 배너를 넣지 않습니다.
   · 문장 틀(원강 님 확정): ① 항목명 + 100점 점수 ② 근거 두 문장(별자리·원소·달의 위상·행성 각도)
     ③ 소항목 3개 + 등급(높음/보통/무난/강함) ④ 총평
*/
(function () {
  'use strict';
  var S = window.SL, F = window.FORTUNE;
  if (!S || !F) return;

  var PLANET_KO = { sun: '태양', moon: '달', mercury: '수성', venus: '금성', mars: '화성',
    jupiter: '목성', saturn: '토성' };
  var NTH = ['첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두'];

  /* 별자리 고유의 결 — 문장에 쓰는 얼굴 */
  var SIGN = {
    aries: { who: '먼저 나서는 쪽', quick: '말이 몸보다 반 박자 빠른 결' },
    taurus: { who: '한번 붙잡으면 놓지 않는 쪽', quick: '익숙한 것을 오래 쓰는 습관' },
    gemini: { who: '물음이 먼저 도착하는 쪽', quick: '말로 옮기며 마음을 정리하는 방식' },
    cancer: { who: '기억을 오래 데우는 쪽', quick: '핵심보다 분위기를 먼저 읽는 눈' },
    leo: { who: '자리를 밝히는 쪽', quick: '인정받을 때 힘이 붙는 결' },
    virgo: { who: '손끝으로 고치는 쪽', quick: '남이 못 본 한 줄을 찾아내는 눈' },
    libra: { who: '두 쪽을 함께 보는 쪽', quick: '관계의 균형을 먼저 재는 습관' },
    scorpio: { who: '깊이 들어가 확인하는 쪽', quick: '말보다 오래 남는 한 번의 눈빛' },
    sagittarius: { who: '멀리 보고 먼저 떠나는 쪽', quick: '결론보다 방향을 먼저 잡는 감각' },
    capricorn: { who: '한 칸씩 쌓는 쪽', quick: '오래 걸려도 끝까지 가는 계산' },
    aquarius: { who: '한 발 떨어져 보는 쪽', quick: '남들과 다른 각도로 묻는 습관' },
    pisces: { who: '말하지 않은 마음을 먼저 읽는 쪽', quick: '분위기에 먼저 젖는 감각' }
  };

  /* 항목 — 다섯 + 총평. 첫 문장은 항목마다 다른 틀로 써서 다섯 번 같은 말이 반복되지 않게 했습니다.
     {moon}=달이 지나는 별자리 · {who}=이 별자리의 결 · {quick}=이 별자리의 습관 · {rel}=원소 관계 한 줄 */
  var CATS = [
    { id: 'love', ko: '연애운', emoji: '🌊', pair: ['venus', 'moon'],
      subs: ['먼저 다가가기', '오해 풀기', '오래 가는 인연'],
      open: [
        '오늘 달은 {moon}에 있어요. {rel} 그래서 마음을 고르는 속도가 오늘 관계의 속도가 돼요.',
        '{who}인 당신에게 {moon}의 달은 {quick}을 먼저 꺼내게 해요. 재기보다 건네는 쪽이 나아요.',
        '달이 {moon}를 지나는 동안은 {quick}이 그대로 드러나요. 오늘은 그 결을 숨기지 않아도 돼요.'
      ],
      noasp: [
        '각도가 비켜 있어 감정이 앞서기보다 천천히 익어요.',
        '오늘은 서로를 재는 대신 곁에 두는 쪽이 나아요.'
      ] },
    { id: 'work', ko: '직장운', emoji: '🕯', pair: ['mars', 'saturn'],
      subs: ['보고와 조율', '집중하는 시간', '관계의 선'],
      open: [
        '오늘 하늘은 {moon} 쪽으로 기울어 있어요. {rel} 벌인 일보다 마무리한 일이 눈에 남는 날이에요.',
        '{who}인 당신의 하루는 {moon}의 달과 {el}의 결로 짜여 있어요. 혼자 빠르게보다 한 번 맞춰 가는 쪽이 이득이에요.',
        '달이 {moon}에 있는 동안은 일의 순서가 결과를 바꿔요. {rel}'
      ],
      noasp: [
        '각도가 엇갈리지 않아 굳이 힘을 겨루지 않아도 돼요.',
        '오늘은 새로 벌이기보다 손에 쥔 것을 정리하는 편이 나아요.'
      ] },
    { id: 'money', ko: '재물운', emoji: '🪙', pair: ['jupiter', 'venus'],
      subs: ['들어오는 돈', '새는 돈', '큰 지출'],
      open: [
        '오늘 달이 {moon}에 머무는 동안 돈의 흐름도 그 결을 닮아요. {rel} 나가는 곳을 한 번 보는 게 이득이에요.',
        '{el}의 결을 가진 당신에게 {moon}의 달은 계산을 천천히 하게 해요. 작은 지출을 미루는 것만으로 하루가 달라져요.',
        '달이 {moon}를 지나요. {rel} 오늘은 큰 결정보다 확인이 먼저예요. 영수증 한 장이 근거가 돼요.'
      ],
      noasp: [
        '각도가 비켜 있어 큰돈이 오가기보다 잔돈이 오가는 날이에요.',
        '오늘은 들어온 것과 나간 것을 적어 두면 내일이 편해져요.'
      ] },
    { id: 'health', ko: '건강운', emoji: '🌿', pair: ['mars', 'moon'],
      subs: ['잠과 회복', '몸의 신호', '무리하지 않기'],
      open: [
        '오늘 달은 {moon}에 있어요. {rel} 몸이 보내는 신호를 한 번 더 듣는 게 좋아요.',
        '{who}인 당신은 {moon}의 달 아래에서 {quick}이 몸으로 먼저 나타나요. 채우기보다 비우는 쪽이 회복에 가까워요.',
        '달이 {moon}를 지나는 날은 잠든 시간이 내일의 컨디션을 거의 다 정해요. {rel}'
      ],
      noasp: [
        '각도가 세지 않아 몸이 크게 흔들리지는 않는 날이에요.',
        '오늘은 평소의 리듬을 지키는 것만으로 충분해요.'
      ] },
    { id: 'study', ko: '학업운', emoji: '📖', pair: ['mercury', 'jupiter'],
      subs: ['새로 익히기', '정리와 복습', '집중의 길이'],
      open: [
        '오늘 달은 {moon}에 있어요. {rel} 새로 읽는 것보다 다시 읽는 쪽이 오래 남아요.',
        '{who}인 당신의 머리는 {moon}의 달 아래에서 {quick} 쪽으로 움직여요. 한 번 더 반복하는 쪽이 이득이에요.',
        '달이 {moon}를 지나며 이해의 속도를 정해요. {rel} 이해한 것을 말로 옮겨 보면 오래 남아요.'
      ],
      noasp: [
        '각도가 비켜 있어 머리가 과열되지는 않는 날이에요.',
        '오늘은 짧게 여러 번 앉는 쪽이 오래 앉는 것보다 나아요.'
      ] }
  ];

  var ASP_SAY = {
    bond: '마음이 한곳에 오래 머물러요.',
    easy: '말과 움직임이 부드럽게 이어져요.',
    rub: '서두르면 같은 자리에서 부딪히기 쉬워요.'
  };
  var BAND_SAY = {
    '아주 좋은 날': '오늘은 미뤄 둔 것을 꺼내기 좋은 날이에요. 결정한 하나가 오래 갑니다.',
    '편하게 흐르는 날': '오늘은 힘을 빼도 흐름이 받쳐 주는 날이에요. 작은 표현 하나면 충분합니다.',
    '무난한 날': '오늘은 정한 순서대로만 가도 하루가 온전히 남는 날이에요.',
    '조심스러운 날': '오늘은 한 박자 늦추는 쪽이 이겨요. 급한 결정은 내일로 미뤄도 됩니다.',
    '힘을 빼는 날': '오늘은 새로 벌이기보다 쉬는 쪽을 골라도 되는 날이에요.'
  };
  var PHASE_SAY = {
    '신월': '비어 있는 때라 시작보다 준비가 어울려요.',
    '초승달': '막 차오르는 때라 작게 시작한 일이 오래 갑니다.',
    '상현': '반쯤 찬 때라 밀던 일을 한 번 점검하기 좋아요.',
    '차오르는 달': '차오르는 때라 모으는 쪽이 잘 맞아요.',
    '보름달': '가득한 때라 드러내는 말이 그대로 힘이 돼요.',
    '기우는 달': '기우는 때라 정리하고 덜어내기 좋아요.',
    '하현': '반쯤 남은 때라 손에서 놓아도 되는 것을 골라 보세요.',
    '그믐달': '거의 진 때라 안으로 모으는 쪽이 편해요.'
  };

  var GRADES = ['높음', '보통', '무난', '강함'];

  function fnv(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function pick(arr, seed) { return arr[fnv(seed) % arr.length]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function jdOf(now) {
    return S.jdAt(now.getFullYear(), now.getMonth() + 1, now.getDate(), 12);
  }
  function phaseOf(jd) {
    var sun = S.posAt('sun', jd), moon = S.posAt('moon', jd);
    var d = ((moon.lon - sun.lon) % 360 + 360) % 360;
    if (d < 22.5) return '신월';
    if (d < 67.5) return '초승달';
    if (d < 112.5) return '상현';
    if (d < 157.5) return '차오르는 달';
    if (d < 202.5) return '보름달';
    if (d < 247.5) return '기우는 달';
    if (d < 337.5) return '하현';
    return '그믐달';
  }
  function elemOf(sid) { return S.ELEM[sid] || '불'; }
  function relText(sid, moonSign) {
    var a = elemOf(sid), b = elemOf(moonSign);
    if (a === b) return '같은 ' + a + '의 달이라 그 결이 오늘 그대로 살아나요.';
    if ((a === '불' && b === '공기') || (a === '공기' && b === '불') ||
        (a === '흙' && b === '물') || (a === '물' && b === '흙')) {
      return b + '의 달이 ' + a + '의 결을 부드럽게 밀어 줘요.';
    }
    return b + '의 달이라 ' + a + '의 결과 부딪히는 자리가 하나쯤 생겨요.';
  }

  /* 오늘의 계산값 한 벌 — 화면 안에서 한 번만 만듭니다 */
  function sky() {
    var now = S.kstNow();
    var jd = jdOf(now);
    var moon = S.posAt('moon', jd), sun = S.posAt('sun', jd);
    return {
      now: now, jd: jd, moon: moon, sun: sun,
      phase: phaseOf(jd),
      key: S.dateKey(now),
      dateKo: (now.getMonth() + 1) + '월 ' + now.getDate() + '일 ' +
        ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][now.getDay()]
    };
  }

  function aspectOf(a, b, jd) {
    var pa = S.posAt(a, jd), pb = S.posAt(b, jd);
    var asp = S.aspectBetween(pa.lon, pb.lon, true);
    return { a: pa, b: pb, asp: asp };
  }

  /* 한 별자리의 오늘 — 점수·문장 전부 이 함수에서 */
  function reading(sid, skyv) {
    var d = F.dayScore(skyv.now, sid);
    var base = d.score;
    var moonKo = skyv.moon.signKo;
    var nth = (NTH[S.SIGNS.indexOf(skyv.moon.sign)] || '열두') + ' ';
    var seed = skyv.key + '|' + sid;

    var items = CATS.map(function (c) {
      var off = (fnv(seed + '|' + c.id) % 19) - 9;
      var score = clamp(base + off, 35, 97);
      var ax = aspectOf(c.pair[0], c.pair[1], skyv.jd);
      var s1 = pick(c.open, seed + c.id)
        .replace('{moon}', moonKo)
        .replace('{who}', SIGN[sid].who)
        .replace('{quick}', SIGN[sid].quick)
        .replace('{el}', elemOf(sid))
        .replace('{rel}', relText(sid, skyv.moon.sign));
      var s2;
      if (ax.asp) {
        s2 = PLANET_KO[c.pair[0]] + '가 ' + ax.a.signKo + '에서 ' + PLANET_KO[c.pair[1]] +
          '와 ' + ax.asp.deg + '도(' + ax.asp.ko + ')로 놓여 ' + ASP_SAY[ax.asp.cls];
      } else {
        s2 = PLANET_KO[c.pair[0]] + '와 ' + PLANET_KO[c.pair[1]] + '는 오늘 뚜렷한 각을 맺지 않아요. ' +
          pick(c.noasp, seed + c.id + 'n');
      }
      var subs = c.subs.map(function (name, i) {
        var g = GRADES[fnv(seed + c.id + '|' + i) % GRADES.length];
        return { ko: name, grade: g };
      });
      return { id: c.id, ko: c.ko, emoji: c.emoji, score: score, s1: s1, s2: s2, subs: subs };
    });

    /* 총평 — 하루 전체 점수와 세 줄 */
    var totalSubs = ['하루의 흐름', '미룰 것', '먼저 할 것'].map(function (name, i) {
      return { ko: name, grade: GRADES[fnv(seed + 'total|' + i) % GRADES.length] };
    });
    var total = {
      id: 'total', ko: '오늘의 총평', emoji: '🌙', score: base,
      s1: '태양이 ' + skyv.sun.signKo + '에, 달이 ' + moonKo + ' ' + nth + '번째 자리에 있어요. ' +
        '달은 ' + skyv.phase + '이에요. ' + (PHASE_SAY[skyv.phase] || ''),
      s2: '오늘 온도는 ' + d.band + '이에요. ' +
        '아래 다섯 항목은 달의 자리와 행성의 각도로 계산했고, 점수는 100점 만점이에요.',
      subs: totalSubs
    };

    return {
      sign: sid, signKo: S.SIGN_KO[sid], el: elemOf(sid),
      score: base, band: d.band, items: items, total: total,
      luna: '루나 — ' + (BAND_SAY[d.band] || '') + ' ' + (PHASE_SAY[skyv.phase] || '')
    };
  }

  function itemHTML(it) {
    return '<section class="td-item" id="td-' + it.id + '">' +
      '<h2 class="td-h"><i aria-hidden="true">' + it.emoji + '</i>' + S.esc(it.ko) +
        '<b>' + it.score + '</b><em>점</em></h2>' +
      '<p class="td-p">' + S.esc(it.s1) + '</p>' +
      '<p class="td-p">' + S.esc(it.s2) + '</p>' +
      '<ul class="td-subs">' + it.subs.map(function (s) {
        return '<li><span>' + S.esc(s.ko) + '</span><b>' + S.esc(s.grade) + '</b></li>';
      }).join('') + '</ul></section>';
  }

  function readHTML(r) {
    return r.items.map(itemHTML).join('') +
      '<div class="td-sum">' + itemHTML(r.total) +
      '<p class="td-luna">' + S.esc(r.luna) + '</p></div>';
  }

  function chipsHTML(r, skyv) {
    return S.SIGNS.map(function (sid) {
      return '<button class="td-chip' + (sid === r.sign ? ' on' : '') + '" type="button" role="tab" ' +
        'aria-selected="' + (sid === r.sign ? 'true' : 'false') + '" data-td-sign="' + sid + '">' +
        (S.SIGN_GLYPH[sid] || '') + '<span>' + S.SIGN_KO[sid].replace('자리', '') + '</span></button>';
    }).join('');
  }

  function mySign() {
    var b = S.birth();
    if (!b) return 'aries';
    try {
      var ch = S.chartOf(b);
      return (ch && ch.planets && ch.planets[0]) ? ch.planets[0].sign : 'aries';
    } catch (e) { return 'aries'; }
  }

  /* 화면 한 장 */
  function make(rebuild, sid) {
    var skyv = sky();
    var chosen = (sid && S.SIGNS.indexOf(sid) >= 0) ? sid : mySign();
    var r = reading(chosen, skyv);
    var b = S.birth();

    var ev = ['달 ' + skyv.moon.signKo + ' ' + skyv.moon.deg + '°',
      '달의 위상 ' + skyv.phase,
      '태양 ' + skyv.sun.signKo + ' ' + skyv.sun.deg + '°'];
    var ax = aspectOf('venus', 'moon', skyv.jd);
    if (ax.asp) ev.push('금성–달 ' + ax.asp.deg + '°(' + ax.asp.ko + ')');
    else ev.push('금성–달 뚜렷한 각 없음');

    var head = '<div class="td">' +
      '<p class="td-kick">오늘의 운세 · ' + S.esc(skyv.dateKo) + '</p>' +
      '<h1 class="td-title">' + S.esc(r.signKo) + ', 오늘</h1>' +
      '<p class="td-notice">오늘 것은 매일 새로 열립니다. 몇 번을 봐도 무료입니다.<br>' +
        '내일 0시에 새 내용으로 바뀝니다.</p>' +
      '<div class="td-ev"><span class="td-ev-k">근거</span>' + ev.map(function (t) {
        return '<i>' + S.esc(t) + '</i>';
      }).join('') + '</div>' +
      '<div class="td-signs" role="tablist" aria-label="열두 별자리">' + chipsHTML(r, skyv) + '</div>' +
      '<div class="td-read" data-td-read>' + readHTML(r) + '</div>' +
      '<p class="td-my">' + (b ? '' :
        '생일을 넣으면 내 태양 자리로 바로 열립니다. ') +
        '<button class="td-link" type="button" data-axis="today" data-sub="me">내 자리로 오늘 온도 보기 ›</button></p>' +
      '<p class="td-note">점수와 문장은 그날의 달 자리·위상·행성 각도로 계산합니다. 오락과 자기 이해를 위한 참고이며 미래를 확정하지 않아요.</p>' +
      '</div>';

    return [{
      id: 'today-daily', k: '', t: '', hideNext: true, html: head,
      wire: function (host) {
        var box = host.querySelector('[data-td-read]');
        var chips = host.querySelector('.td-signs');
        if (!box || !chips) return;
        chips.addEventListener('click', function (ev) {
          var btn = ev.target.closest('[data-td-sign]');
          if (!btn) return;
          var ns = btn.getAttribute('data-td-sign');
          if (!ns || ns === chosen) return;
          chosen = ns;
          var nr = reading(ns, skyv);
          box.innerHTML = readHTML(nr);
          host.querySelector('.td-title').textContent = nr.signKo + ', 오늘';
          [].forEach.call(chips.querySelectorAll('[data-td-sign]'), function (x) {
            var on = x.getAttribute('data-td-sign') === ns;
            x.classList.toggle('on', on);
            x.setAttribute('aria-selected', on ? 'true' : 'false');
          });
          try { history.replaceState(null, '', location.pathname + location.search + '#/today/' + ns); } catch (e) {}
          var y = box.getBoundingClientRect().top + (window.pageYOffset || 0) - 58;
          try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e2) { window.scrollTo(0, y); }
          if (window.SHELL && window.SHELL.sync) window.SHELL.sync();
        });
      }
    }];
  }

  window.DAILY = {
    make: make, reading: reading, sky: sky,
    signOfBirth: mySign,
    notice: '오늘 것은 매일 새로 열립니다. 몇 번을 봐도 무료입니다. 내일 0시에 새 내용으로 바뀝니다.'
  };
}());
