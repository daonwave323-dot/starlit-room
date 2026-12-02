/* 하단 챗 — 정해진 질문 8개, 경우마다 답이 갈리는 고정 답변.
   AI 호출·랜덤 없음. 같은 값이면 항상 같은 답. */
(function () {
  'use strict';
  var T = window.TARARIN, TR = window.TR, A = window.ASPECTS;
  if (!T || !TR) return;

  var TOPICS = [
    { id: 'q1', label: '내 태양·달·상승이 뭐예요' },
    { id: 'q2', label: '이 선은 무슨 뜻이에요' },
    { id: 'q3', label: '출생시간을 모르면요' },
    { id: 'q4', label: '각도가 안 좋으면 나쁜가요' },
    { id: 'q7', label: '타로는 어떻게 뽑아요' },
    { id: 'q8', label: '이 결과를 어떻게 쓰면 되나요' }
  ];

  function ctx() {
    var live = TR.liveBirth();
    var b = live ? live.birth : null;
    var CH = (window.TRCHART && live) ? window.TRCHART.get() : null;
    var posSun = (CH && CH.live) ? CH.positions[0] : null;
    var posMoon = (CH && CH.live) ? CH.positions[1] : null;
    var posAsc = (CH && CH.live && CH.angles) ? CH.angles.asc : null;
    return {
      birth: b,
      sun: TR.signById(posSun ? posSun.sign : (live ? live.sunId : T.example.sun.sign)),
      moon: TR.signById(posMoon ? posMoon.sign : T.example.moon.sign),
      ris: TR.signById(posAsc ? posAsc.sign : T.example.rising.sign),
      computed: !!(CH && CH.live),
      aspect: TR.read('tararin.lastAspect', null),
      view: TR.read('tararin.lastView', 'sun'),
      spread: TR.read('tararin.lastSpread', 'three')
    };
  }

  function aspByKey(k) { return A.aspects.filter(function (a) { return a.key === k; })[0] || A.aspects[3]; }
  function aspName(k) { return aspByKey(k).ko; }

  function answer(id, c) {
    if (id === 'q1') {
      if (c.sun) {
        var tail = c.computed ? ' 세 자리 모두 출생 정보로 계산한 값이에요.' : ' 태양은 날짜로 계산했고, 달과 상승은 예시 값이에요.';
        return { text: '지금 넣어 주신 값으로 보면, 태양은 ' + c.sun.ko + '예요. 달은 ' + c.moon.ko + ', 상승궁은 ' + (c.birth.unknown ? '시각이 없어서 열지 않았어요.' : c.ris.ko + '입니다.') + tail,
          follow: [{ label: '출생시간을 모르면요', topic: 'q3' }, { label: '같은 별자리인데 왜 달라요', topic: 'q5' }] };
      }
      return { text: '아직 출생 정보가 없어서 화면 예시로 보여 드리고 있어요. 생년월일을 넣으시면 태양 자리부터 그 날짜로 바뀝니다.',
        follow: [{ label: '출생시간을 모르면요', topic: 'q3' }] };
    }
    if (id === 'q2') {
      if (c.aspect) {
        var a = aspByKey(c.aspect.key);
        return { text: '지금 보시던 건 ' + c.aspect.a + '와 ' + c.aspect.b + '의 ' + a.ko + ' ' + a.deg + '도예요. ' + a.relation + ' ' + a.action,
          follow: [{ label: '각도가 안 좋으면 나쁜가요', topic: 'q4' }, { label: '이 결과를 어떻게 쓰면 되나요', topic: 'q8' }] };
      }
      return { text: '아직 선을 고르지 않으셨어요. 원판에서 선을 누르거나 목록에서 하나 골라 주세요. 예를 들면 삼분은 흐르듯 이어지는 각이에요.',
        follow: [{ label: '각도가 안 좋으면 나쁜가요', topic: 'q4' }] };
    }
    if (id === 'q3') {
      if (c.birth && c.birth.unknown) {
        return { text: '시각을 모르시면 정오 12시(출생지 기준)로 계산하고, 상승궁과 하우스는 열지 않아요. 그 두 개는 시각이 있어야 정해지거든요. 대신 태양과 달, 행성 자리는 볼 수 있습니다.',
          follow: [{ label: '같은 별자리인데 왜 달라요', topic: 'q5' }] };
      }
      if (c.birth) {
        return { text: '시각을 넣으셨으니 상승궁과 하우스까지 열렸어요. 상승궁은 첫인상, 하우스는 사는 영역입니다.',
          follow: [{ label: '내 태양·달·상승이 뭐예요', topic: 'q1' }] };
      }
      return { text: '지금은 생년월일도 아직 없어서 예시로 보고 계세요. 시각을 모르면 상승궁과 하우스만 잠기고, 나머지는 그대로 볼 수 있어요.',
        follow: [{ label: '내 태양·달·상승이 뭐예요', topic: 'q1' }] };
    }
    if (id === 'q4') {
      var key = c.aspect ? c.aspect.key : null;
      if (key === 'square' || key === 'opposition') {
        return { text: '아니에요, 나쁜 게 아니에요. 세게 부딪히는 자리일 뿐이거든요. 부딪히는 자리는 대개 가장 오래 쓰는 근육이 됩니다.',
          follow: [{ label: '그럼 이 각도는 어떻게 쓰나요', topic: 'q8' }, { label: '내 차트에 어떤 각도가 있나요', topic: 'q2' }] };
      }
      if (key) {
        return { text: '이 각도는 편한 쪽이에요. 편한 건 좋지만, 가끔은 그 편함이 게을러 보이기도 해요. 한 번쯤 일부러 불편한 쪽을 골라 보세요.',
          follow: [{ label: '이 선은 무슨 뜻이에요', topic: 'q2' }] };
      }
      return { text: '각도는 좋고 나쁨이 아니라, 편한가 부딪히나의 문제예요. 삼분·육분은 편한 쪽, 사분·대립은 부딪히는 쪽입니다.',
        follow: [{ label: '이 선은 무슨 뜻이에요', topic: 'q2' }] };
    }
    if (id === 'q5') {
      if (c.view === 'moon') {
        return { text: '달이 다르면 감정을 다루는 방식이 달라져요. 같은 사자자리라도 달이 게자리면 오래 품고, 물병자리면 한 걸음 떨어져 봅니다.',
          follow: [{ label: '출생시간을 모르면요', topic: 'q3' }] };
      }
      if (c.view === 'rising') {
        return { text: '상승궁이 다르면 첫인상이 달라져요. 그래서 같은 별자리인데도 처음 만난 사람이 받는 인상이 다릅니다.',
          follow: [{ label: '출생시간을 모르면요', topic: 'q3' }] };
      }
      return { text: '태양이 같아도 달과 상승궁, 행성 열 개가 다 달라요. 그래서 같은 별자리 열 명이 다 다르게 보이는 거예요.',
        follow: [{ label: '내 태양·달·상승이 뭐예요', topic: 'q1' }] };
    }
    if (id === 'q6') {
      if (c.sun) {
        return { text: '같은 별자리 유명인은 세 사람까지 무료로 열려 있어요. ' + c.sun.ko + '로 보시면 그 별자리 세 명이 나옵니다. 사진은 안 쓰고, 공개된 생년월일만 봐요.',
          follow: [{ label: '같은 별자리인데 왜 달라요', topic: 'q5' }] };
      }
      return { text: '먼저 별자리를 골라 주세요. 고르시면 그 별자리 유명인 세 명을 무료로 보여 드려요. 열 명 전체와 비교표는 유료입니다.',
        follow: [{ label: '내 태양·달·상승이 뭐예요', topic: 'q1' }] };
    }
    if (id === 'q7') {
      if (c.spread === 'daily') {
        return { text: '지금은 한 장 모드예요. 날짜와 생년월일로 카드가 정해져서, 하루 동안은 같은 카드가 나옵니다. 다시 뽑기는 내일이에요.',
          follow: [{ label: '이 결과를 어떻게 쓰면 되나요', topic: 'q8' }] };
      }
      if (c.spread === 'ten') {
        return { text: '열 장은 켈틱 크로스예요. 자리가 열 개로 나뉘고, 각 자리를 누르면 그 자리 해설이 열립니다. 지금은 값과 구조만 보여 드리고 있어요.',
          follow: [{ label: '타로는 어떻게 뽑아요', topic: 'q7' }] };
      }
      return { text: '수정구를 문지르면 카드가 펼쳐져요. 세 장을 고르고 열면 지나온 것·지금 자리·이대로 가면의 결로 읽습니다. 뽑은 결과는 그날 안에서 바뀌지 않아요.',
        follow: [{ label: '이 결과를 어떻게 쓰면 되나요', topic: 'q8' }] };
    }
    return { text: '이건 오락이고, 결정은 본인 몫이에요. 저는 하늘을 읽어 드릴 뿐이고, 무엇을 할지는 정해 드리지 않습니다.',
      follow: [{ label: '처음 질문 목록', topic: 'list' }] };
  }

  var BAD = /(주식|종목|매수|매도|수익|투자|코인|비트코인|펀드|배당|시세|차트 분석|건강|병원|수술|진단|약|치료|소송|고소|변호사|법률|재판)/;
  var REFUSE = '저는 투자·건강·법률 판단을 말씀드리지 않습니다. 이 사이트는 오락 목적입니다.';
  var FALLBACK = '지금은 정해진 질문만 답할 수 있어요. 위 버튼에서 골라 주세요.';

  /* ---- UI ---- */
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '루나에게 묻기';
  btn.className = 'luna-ask';
  btn.setAttribute('aria-label', '루나에게 묻기 — 정해진 질문에 답합니다');
  btn.setAttribute('aria-expanded', 'false');
  btn.tabIndex = -1;

  /* 버튼이 글을 덮지 않도록 — 첫 화면에서는 숨기고, 아래로 읽는 동안은
     지나가게 두었다가 위로 되짚거나 문서 끝에 닿았을 때만 보입니다.
     문서 끝에는 버튼 높이만큼 여백을 두어 마지막 줄이 가리지 않게 합니다. */
  var style = document.createElement('style');
  style.textContent =
    '.luna-ask{position:fixed;right:14px;bottom:14px;z-index:70;background:var(--mid);color:var(--cream);border:1px solid var(--mid);padding:11px 14px;font-size:12.5px;min-height:44px;box-shadow:0 1px 0 rgba(0,0,0,.04);opacity:0;pointer-events:none;transform:translateY(10px);transition:opacity .18s ease,transform .18s ease}' +
    '.luna-ask.is-on{opacity:1;pointer-events:auto;transform:none}' +
    '@media (prefers-reduced-motion:reduce){.luna-ask{transition:none}}' +
    'body.luna-ask-pad{padding-bottom:76px}';
  document.head.appendChild(style);
  document.body.classList.add('luna-ask-pad');
  document.body.appendChild(btn);

  var panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;right:0;left:0;bottom:0;z-index:75;background:var(--cream);border-top:1px solid var(--mid);max-height:76vh;display:none;overflow:auto';
  panel.innerHTML =
    '<div style="max-width:760px;margin:0 auto;padding:12px 14px 18px">' +
    '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">' +
    '<img src="static/luna/avatar-128.png" alt="루나" style="width:34px;height:34px;object-fit:cover;border:1px solid var(--gold)">' +
    '<div style="flex:1"><div style="font-family:var(--serif);font-size:14px;color:var(--deep)">루나에게 묻기</div>' +
    '<div style="font-size:10px;color:var(--silver2)">정해진 질문 · 무제한 · 같은 값이면 같은 답</div></div>' +
    '<button id="chatClose" type="button" style="font-size:11px;border:1px solid var(--silver2);padding:6px 9px;min-height:36px;color:var(--silver2)">닫기</button></div>' +
    '<div id="chatLog" style="max-height:34vh;overflow:auto;margin-bottom:8px"></div>' +
    '<div id="chatQs" style="display:flex;flex-wrap:wrap;gap:5px"></div>' +
    '<div style="display:flex;gap:6px;margin-top:8px">' +
    '<input id="chatIn" type="text" placeholder="직접 쓰시려면 (정해진 답만 나옵니다)" style="flex:1;min-height:40px;border:1px solid var(--gold);background:var(--paper,#fff);padding:0 10px;font-family:inherit;font-size:12px">' +
    '<button id="chatSend" type="button" style="min-height:40px;border:1px solid var(--mid);background:var(--mid);color:var(--cream);font-size:12px;padding:0 12px">보내기</button>' +
    '</div></div>';
  document.body.appendChild(panel);

  /* ---- 버튼 보임 상태 ---- */
  var SHOW_AFTER = 120;
  var lastY = window.pageYOffset || window.scrollY || 0;
  var readingDown = true;   /* 처음에는 감춰 둡니다 — 첫 화면·해시로 들어온 자리 모두 */
  function atEnd() {
    var doc = document.documentElement;
    return (window.pageYOffset || 0) + window.innerHeight >= (doc.scrollHeight || 0) - 8;
  }
  function syncBtn() {
    var y = window.pageYOffset || window.scrollY || 0;
    if (y > lastY + 3) readingDown = true;
    else if (y < lastY - 3) readingDown = false;
    lastY = y;
    var on = panel.style.display !== 'block' && y > SHOW_AFTER && (!readingDown || atEnd());
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-hidden', on ? 'false' : 'true');
    btn.tabIndex = on ? 0 : -1;
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; syncBtn(); });
  }, { passive: true });
  window.addEventListener('resize', syncBtn);
  syncBtn();

  var log = panel.querySelector('#chatLog'), qs = panel.querySelector('#chatQs');

  function say(who, text, follow) {
    var bubble = document.createElement('div');
    var mine = who === 'me';
    bubble.style.cssText = 'margin:6px 0;display:flex;justify-content:' + (mine ? 'flex-end' : 'flex-start');
    bubble.innerHTML = '<div style="max-width:86%;background:' + (mine ? 'var(--cream2)' : '#F8F1DE') + ';border:1px solid ' + (mine ? 'var(--gold)' : 'var(--silver)') + ';padding:9px 11px;font-size:12.5px;line-height:1.7;color:#232920">' + text + '</div>';
    log.appendChild(bubble);
    if (follow && follow.length) {
      var f = document.createElement('div');
      f.style.cssText = 'display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 8px';
      follow.forEach(function (x) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = x.label;
        b.style.cssText = 'font-size:11px;border:1px solid var(--mid);color:var(--mid);background:transparent;padding:7px 9px;min-height:38px';
        b.addEventListener('click', function () { ask(x.topic, x.label); });
        f.appendChild(b);
      });
      log.appendChild(f);
    }
    log.scrollTop = log.scrollHeight;
  }

  function topicList() {
    qs.innerHTML = '';
    TOPICS.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = t.label;
      b.style.cssText = 'font-size:11px;border:1px solid var(--gold);background:var(--cream2);color:var(--deep);padding:8px 9px;min-height:40px;text-align:left;flex:1 1 46%';
      b.addEventListener('click', function () { ask(t.id, t.label); });
      qs.appendChild(b);
    });
  }

  function ask(id, label) {
    var c = ctx();
    if (id === 'list') { say('me', '질문 목록'); topicList(); return; }
    say('me', label || (TOPICS.filter(function (t) { return t.id === id; })[0] || {}).label || '');
    var a = answer(id, c);
    setTimeout(function () { say('luna', a.text, a.follow); }, 180);
  }

  btn.addEventListener('click', function () {
    panel.style.display = 'block';
    btn.classList.remove('is-on');
    btn.setAttribute('aria-expanded', 'true');
    if (!log.children.length) {
      say('luna', '어서 오세요. 아래 버튼에서 골라 주세요. 같은 걸 다시 눌러도 같은 답이 나옵니다.', [{ label: '질문 목록', topic: 'list' }]);
    }
    topicList();
  });
  panel.querySelector('#chatClose').addEventListener('click', function () {
    panel.style.display = 'none';
    btn.setAttribute('aria-expanded', 'false');
    syncBtn();
  });

  panel.querySelector('#chatSend').addEventListener('click', function () {
    var inp = panel.querySelector('#chatIn');
    var v = (inp.value || '').trim();
    if (!v) return;
    say('me', TR.esc(v));
    inp.value = '';
    var out = BAD.test(v) ? REFUSE : FALLBACK;
    setTimeout(function () { say('luna', out, [{ label: '질문 목록', topic: 'list' }]); }, 160);
  });
  panel.querySelector('#chatIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); panel.querySelector('#chatSend').click(); } });
})();
