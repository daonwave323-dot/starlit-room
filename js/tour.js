/* 차트 읽기 일곱 걸음 — 대화체 투어 (wheel.html)
   사람 개입 없음 · 자동 재생 없음 · 사용자 입력에만 반응 */
(function () {
  'use strict';
  var TR = window.TR;
  var root = document.getElementById('tourRoot');
  var startBtn = document.getElementById('tourStart');
  if (!root || !startBtn) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STEPS = [
    { sel: '#wheelSec', title: '태양 — 내 중심',
      say: ['자, 여기 보세요. 이 원판이 당신 하늘을 한 장으로 접은 거예요.', '그중 태양은 내 중심이에요. 무엇을 먼저 챙기는지가 여기 담겨요.', '태양 자리는 날짜만 알면 바로 나옵니다.'],
      q: { ask: '그럼 태양이 말해 주는 건 뭘까요?', opts: ['내 중심', '첫인상', '감정 다루는 방식'], answer: 0, hint: '태양은 사람의 중심, 그러니까 무엇을 먼저 챙기는지를 봐요.' } },
    { sel: '#wheelSec', title: '달 — 감정 다루는 방식',
      say: ['이번엔 달이에요. 달은 감정을 다루는 방식이에요.', '같은 사자자리라도 달이 다르면 반응이 완전히 달라져요.', '그래서 달을 보면 "왜 저 사람은 저럴까"가 조금 풀립니다.'],
      q: { ask: '달이 말해 주는 건 뭘까요?', opts: ['첫인상', '감정 다루는 방식', '내 중심'], answer: 1, hint: '달은 마음이 움직이는 방식을 봐요.' } },
    { sel: '#wheelSec', title: '상승 — 첫인상',
      say: ['상승궁은 첫인상이에요. 말보다 먼저 도착하는 얼굴이죠.', '출생 시간을 모르면 이건 열지 않아요. 대신 태양과 달은 볼 수 있어요.', '모르는 값을 지어내지 않는 게 이 서재의 규칙이에요.'],
      q: { ask: '상승궁을 알려면 무엇이 필요할까요?', opts: ['생년월일', '출생 시간', '모르겠다'], answer: 1, hint: '하루 안에서도 하늘이 돌기 때문에 시각이 필요해요.' } },
    { sel: '#planetsSec', title: '행성 열 개 — 각자의 역할',
      say: ['행성이 열 개예요. 각자 맡은 자리가 달라요.', '수성은 말, 금성은 좋아함, 화성은 부딪히는 방식이에요.', '하나씩 눌러 보면 그 자리에서 읽은 문장이 나옵니다.'],
      q: { ask: '말과 글을 맡은 행성은요?', opts: ['수성', '금성', '화성'], answer: 0, hint: '수성이 말과 글, 금성이 좋아함이에요.' } },
    { sel: '#housesSec', title: '하우스 열두 개 — 사는 영역',
      say: ['하우스는 사는 영역이에요. 1번은 나, 7번은 관계, 10번은 사회적 자리예요.', '같은 행성도 어느 하우스에 있느냐로 이야기가 달라져요.', '그래서 하우스는 출생 시간이 있어야 열립니다.'],
      q: { ask: '관계를 보는 하우스는 몇 번일까요?', opts: ['1번', '7번', '10번'], answer: 1, hint: '1번은 나, 7번은 마주 보는 사람이에요.' } },
    { sel: '#aspectListWrap', title: '각도 — 편한가, 부딪히나',
      say: ['이제 선이에요. 두 행성이 어떤 각도로 만났는지를 봐요.', '삼분과 육분은 편한 사이, 사분과 대립은 부딪히는 사이예요.', '목록에서 하나를 누르면 그 선만 남습니다.'],
      q: { ask: '금성과 토성이 90도로 놓였어요. 어떤 사이 같으세요?', opts: ['편하다', '부딪힌다', '모르겠다'], answer: 1, hint: '90도는 부딪혀 조정이 필요한 각이에요. 취향과 순서가 자꾸 부딪히죠.' } },
    { sel: '#nodeWrap', title: '노드 — 익숙한 쪽과 낯선 쪽',
      say: ['마지막은 노드예요. 익숙한 쪽과 낯선 쪽을 나눠요.', '익숙한 쪽은 편하지만 늘 쓰던 방식이고, 낯선 쪽은 서툰 대신 자라나는 쪽이에요.', '좋고 나쁨이 아니라 방향의 문제예요.'],
      q: { ask: '노드에서 낯선 쪽은 어떤 쪽일까요?', opts: ['늘 쓰던 방식', '서툴지만 자라는 쪽', '모르겠다'], answer: 1, hint: '낯선 쪽은 서툴지만 자라나는 방향이에요.' } }
  ];

  var overlay, card, cur = -1, wrong = false, speechOn = false, voices = [];
  function koVoice() {
    try {
      voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      return voices.filter(function (v) { return /ko/i.test(v.lang); })[0] || null;
    } catch (e) { return null; }
  }
  if (window.speechSynthesis) { koVoice(); window.speechSynthesis.onvoiceschanged = koVoice; }

  function build() {
    overlay = document.createElement('div');
    overlay.id = 'tourOverlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:80;background:transparent';
    card = document.createElement('div');
    card.id = 'tourCard';
    card.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:90;background:var(--cream);border:1px solid var(--mid);padding:14px;max-width:520px;margin:0 auto;box-shadow:0 0 0 1px rgba(30,58,49,.06)';
    document.body.appendChild(overlay);
    document.body.appendChild(card);
    overlay.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); }, true);
    document.body.style.overflow = 'hidden';
  }

  function lit(sel) {
    [].forEach.call(document.querySelectorAll('.tour-lit'), function (e) { e.classList.remove('tour-lit'); e.style.boxShadow = ''; e.style.position = ''; e.style.zIndex = ''; e.style.background = ''; });
    var el = document.querySelector(sel);
    if (!el) return;
    el.classList.add('tour-lit');
    el.style.position = 'relative';
    el.style.zIndex = '85';
    el.style.background = 'var(--cream)';
    el.style.boxShadow = '0 0 0 9999px rgba(28,32,24,.62)';
    try { el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); } catch (e) {}
  }

  function speak(text) {
    if (!speechOn || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; u.rate = 0.98;
      var v = koVoice(); if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function render() {
    var s = STEPS[cur];
    lit(s.sel);
    var canSpeak = !!koVoice();
    card.innerHTML =
      '<div style="display:flex;gap:10px;align-items:flex-start">' +
      '<img src="assets/img/luna_pose_03_explain.jpg" alt="설명하는 루나" style="width:48px;flex:0 0 48px;border:1px solid var(--gold)">' +
      '<div style="flex:1;min-width:0">' +
      '<div style="font-size:9px;letter-spacing:0.14em;color:var(--gold-d);margin-bottom:3px">차트 읽기 일곱 걸음 · ' + (cur + 1) + ' / 7</div>' +
      '<div style="font-family:var(--serif);font-size:14px;color:var(--deep);margin-bottom:6px">' + s.title + '</div>' +
      s.say.map(function (t) { return '<p style="font-size:12.5px;line-height:1.65;color:#232920;margin-bottom:3px">' + t + '</p>'; }).join('') +
      '</div></div>' +
      '<div id="tourQuiz" style="margin-top:10px"></div>' +
      '<div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap">' +
      (canSpeak ? '<button id="tourSpeak" type="button" style="font-size:11px;border:1px solid var(--gold);padding:7px 9px;min-height:36px;color:var(--leaf)">' + (speechOn ? '소리 끄기' : '소리 켜기') + '</button>' : '') +
      '<button id="tourSkip" type="button" style="font-size:11px;border:1px solid var(--silver2);padding:7px 9px;min-height:36px;color:var(--silver2)">건너뛰기</button>' +
      '</div>';
    document.getElementById('tourSkip').addEventListener('click', finish);
    var sp = document.getElementById('tourSpeak');
    if (sp) sp.addEventListener('click', function () { speechOn = !speechOn; render(); if (speechOn) speak(STEPS[cur].say.join(' ')); });
    speak(s.say.join(' '));
    quiz();
  }

  function quiz() {
    var s = STEPS[cur], q = s.q, host = document.getElementById('tourQuiz');
    host.innerHTML =
      '<div style="background:var(--cream2);border:1px solid var(--gold);padding:10px">' +
      '<p style="font-size:12px;color:var(--deep);margin-bottom:8px">' + q.ask + '</p>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
      q.opts.map(function (o, i) { return '<button type="button" data-i="' + i + '" style="flex:1 1 30%;min-height:42px;font-size:11.5px;border:1px solid var(--mid);background:var(--cream);color:var(--deep);padding:8px">' + o + '</button>'; }).join('') +
      '</div><div id="tourFb" style="font-size:11.5px;line-height:1.6;color:var(--leaf);margin-top:7px"></div></div>';
    [].forEach.call(host.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-i');
        var fb = document.getElementById('tourFb');
        if (q.opts[i] === '모르겠다') {
          fb.innerHTML = '괜찮아요. ' + q.hint + ' 다시 볼게요.';
          return;
        }
        if (i === q.answer) {
          fb.innerHTML = '<b style="color:var(--accent)">맞았어요.</b> ' + (cur < STEPS.length - 1 ? '다음으로 갈게요.' : '이제 다 봤어요.');
          setTimeout(next, 620);
        } else {
          fb.innerHTML = '<b style="color:var(--lock)">조금 다르게 볼까요.</b> ' + q.hint;
        }
      });
    });
  }

  function next() { if (cur >= STEPS.length - 1) return finish(); cur++; render(); }
  function finish() {
    [].forEach.call(document.querySelectorAll('.tour-lit'), function (e) { e.classList.remove('tour-lit'); e.style.boxShadow = ''; e.style.position = ''; e.style.zIndex = ''; e.style.background = ''; });
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    card.innerHTML =
      '<div style="display:flex;gap:10px;align-items:flex-start">' +
      '<img src="assets/img/luna_face_05_serious.jpg" alt="루나" style="width:48px;flex:0 0 48px;border:1px solid var(--gold)">' +
      '<div style="flex:1"><div style="font-family:var(--serif);font-size:15px;color:var(--deep);margin-bottom:4px">이제 내 차트를 읽을 수 있습니다</div>' +
      '<p style="font-size:12px;line-height:1.65;color:#232920">일곱 걸음을 다 보셨어요. 원판 위의 선과 점이 이제 글자로 읽히면, 그때부터는 제 설명 없이도 보입니다.</p></div></div>' +
      '<div style="display:flex;gap:6px;margin-top:10px"><button id="tourAgain" type="button" style="flex:1;min-height:42px;border:1px solid var(--mid);font-size:12px;color:var(--mid)">조금 더 볼래요</button>' +
      '<button id="tourDone" type="button" style="flex:1;min-height:42px;border:1px solid var(--mid);background:var(--mid);font-size:12px;color:var(--cream)">닫기</button></div>';
    document.getElementById('tourAgain').addEventListener('click', function () { cur = 0; render(); });
    document.getElementById('tourDone').addEventListener('click', close);
    TR.write(TR.KEY.tour, { done: true, at: Date.now() });
  }
  function close() {
    document.body.style.overflow = '';
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    if (card && card.parentNode) card.parentNode.removeChild(card);
    startBtn.textContent = '다시 보기';
  }

  startBtn.addEventListener('click', function () { build(); cur = 0; render(); });
  var saved = TR.read(TR.KEY.tour, null);
  if (saved && saved.done) startBtn.textContent = '다시 보기';
})();
