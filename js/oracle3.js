/* =========================================================
   별빛 서재 · 오라클 한 장 / 세 장 (2026-12-08 판)
   주인은 루나(점성술의 방). 말투는 존댓말 — 『캐릭터 말투 지침서 v1』의 루나.
   어법은 노스트라다무스식 4행시 — 1·2행은 상징, 2행 끝 콜론,
   3·4행은 결과·경고, 신탁 종결어미, 시간 유예.

   두 모드는 시를 나눠 쓰지 않습니다(2026-12-08 무아 님 지시).
     · 한 장  = 그 카드의 verse.lines 4행 + verse.read(루나의 풀이)
     · 세 장  = 상황·조언·결과 세 카드의 세 장 전용 조각(three.sit/adv/res/wr)을
                합쳐 새로 조립한 4행 — 한 장 시의 문장을 가져다 쓰지 않습니다.
   카드 그림·뒷면은 static/oracle/ 그대로. 가격·결제·기록 저장은 붙이지 않았습니다.
   시와 풀이는 전부 무료로 열어 둡니다(12-08 통화 "시랑 풀이까지 다 무료").
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;
  var FREE_ALL = false;  /* 2026-12-11 — 무료는 풀이 두 문장까지. 유료면 전부. */

  function esc(s) { return S ? S.esc(String(s == null ? '' : s)) : String(s == null ? '' : s); }
  function art(n) { return 'static/oracle/cards/' + (n < 10 ? '0' + n : n) + '.webp'; }
  function back() { return 'static/oracle/back.webp'; }
  function deck() { return window.ORACLE_DECK || []; }
  function card(n) {
    var d = deck();
    for (var i = 0; i < d.length; i++) if (d[i].n === n) return d[i];
    return d[0] || null;
  }
  function pick(exclude) {
    var d = deck().filter(function (c) { return exclude.indexOf(c.n) < 0; });
    return d[Math.floor(Math.random() * d.length)];
  }
  function josa(w, a, b) {
    var t = String(w || '');
    if (!t) return t;
    var c = t.charCodeAt(t.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return t + b;
    return t + ((c - 0xAC00) % 28 ? a : b);
  }

  var TOPICS = [
    { ko: '연애·관계', q: '지금 이 사람과 계속 가도 될까요?' },
    { ko: '일', q: '이 일을 계속 붙들고 있어야 할까요?' },
    { ko: '돈', q: '지금 큰 지출을 해도 될까요?' },
    { ko: '사람·가족', q: '그 사람과의 거리를 어디에 두면 좋을까요?' },
    { ko: '갈림길', q: '지금 움직여도 될까요, 조금 더 기다려야 할까요?' }
  ];

  var mode = 'three';
  var topic = 4;
  var dealing = false;
  var oneId = null;
  var threeIds = null;

  /* 처음 열 때 — 무작위로 한 벌씩 잡아 둡니다 */
  function drawOne() { oneId = pick([]).n; }
  function drawThree() {
    var a = pick([]), b = pick([a.n]), c = pick([a.n, b.n]);
    threeIds = [a.n, b.n, c.n];
  }

  /* ── 세 장 조립 — 세 카드가 만났을 때만 나오는 4행 ──────────
     1행 상황 = 첫 카드의 three.sit
     2행 조언 = 둘째 카드의 three.adv (끝에 콜론)
     3~4행   = 셋째 카드의 three.res / three.wr                */
  function composeThree(c1, c2, c3) {
    return [c1.three.sit, c2.three.adv, c3.three.res, c3.three.wr];
  }

  /* 세력 방향 — 조언이 상황과 반대인지 보는 데만 씁니다 */
  function sign(c) {
    if (!c) return 0;
    if (c.fam === '빛' || c.fam === '길') return 1;
    if (c.fam === '그림자') return -1;
    return 0;
  }

  function chainRead(c1, c2, c3) {
    var p = [];
    p.push(josa(c1.name, '은', '는') + ' ‘' + c1.famKo + '’의 자리에서 시작합니다. 그 위에 ' +
      josa(c2.name, '이', '가') + ' 조언으로 놓였고, 끝에는 ' + josa(c3.name, '이', '가') +
      ' 기다리고 있어요. 세 장은 서로 다른 말을 하는 것이 아니라, 한 이야기의 앞과 가운데와 끝을 나눠 들고 있습니다.');
    var s1 = sign(c1), s2 = sign(c2);
    if (s1 && s2 && s1 !== s2) {
      p.push('조언이 상황과 반대쪽을 가리킵니다. 이럴 때의 망설임은 겁이 아니라, 몸이 먼저 알아챈 신호로 읽으시면 됩니다. 오늘은 결정을 미루시고, 무엇이 걸리는지 한 줄만 적어 두세요. 적어 두면 그 한 줄이 다음에 어느 쪽으로 설지 알려 줍니다.');
    } else {
      p.push('조언이 상황과 같은 쪽을 가리킵니다. 그러면 지금의 망설임은 방향의 문제가 아니라 순서의 문제예요. 오늘은 전체를 정하지 마시고, 미뤄 둔 연락 하나나 밀어야 할 일 하나만 골라 보세요. 문은 미는 쪽으로 열립니다.');
    }
    return p;
  }

  function head(main) {
    main.innerHTML = '<div class="st-scr"><div class="op-page o3" id="o3page"></div></div>';
    return main.querySelector('#o3page');
  }

  function poemBlock(lines, label) {
    /* 네 줄은 가로 구분선 없이 한 덩어리로 읽히게. 행 사이에 아무 표도 넣지 않습니다. */
    var rows = lines.map(function (ln) { return '<p>' + esc(ln) + '</p>'; }).join('');
    return '<div class="o3-poem">' +
      '<p class="o3-poem-k">' + esc(label) + '</p>' +
      rows +
      (FREE_ALL ? '' : '<p class="free-note">시 네 행은 무료 · 풀이는 두 문장까지</p>') +
      '</div>';
  }

  /* 무료는 두 문장까지 — 문장 중간에서 자르지 않습니다 (2026-12-11). */
  function cut2(t) {
    var s = String(t || '').replace(/\s+/g, ' ').trim();
    var p = s.match(/[^.!?]+[.!?]/g) || (s ? [s] : []);
    return p.slice(0, 2).join(' ').trim();
  }

  function spreadHTML(ids) {
    return '<div class="o3-spread">' + ids.map(function (n, i) {
      var c = card(n);
      var face = dealing
        ? '<div class="o3-card back"><img src="' + back() + '" alt="오라클 카드 뒷면"></div>' +
          '<p class="o3-cname"><i>' + (dealing ? '펼치는 중' : '') + '</i></p>'
        : '<div class="o3-card"><img src="' + art(n) + '" alt="' + esc(c.name) + ' 카드"></div>' +
          '<p class="o3-cname">' + esc(c.name) + '<i>' + esc(c.fam) + ' · ' + esc(c.famKo) + '</i></p>';
      return '<div class="o3-slot">' +
        '<p class="o3-seat">' + esc(['상황', '조언', '결과'][i]) + '</p>' + face +
        '</div>';
    }).join('') + '</div>';
  }

  function render() {
    var box = document.getElementById('o3page');
    if (!box) return;

    var chips = TOPICS.map(function (t, i) {
      return '<button class="o3-chip" type="button" data-o3-topic="' + i + '" aria-pressed="' + (i === topic) + '">' + esc(t.ko) + '</button>';
    }).join('');

    var title = mode === 'one' ? '오늘의 한 장 · 루나의 신탁시' : '세 장이 이어지는 신탁시';
    var body = '';

    if (dealing) {
      body = '<div class="o3-spread">' + (mode === 'one' ? [0] : [0, 1, 2]).map(function (i) {
        return '<div class="o3-slot">' +
          '<p class="o3-seat">' + (mode === 'one' ? '한 장' : esc(['상황', '조언', '결과'][i])) + '</p>' +
          '<div class="o3-card back"><img src="' + back() + '" alt="오라클 카드 뒷면"></div>' +
          '<p class="o3-cname"><i>펼치는 중</i></p></div>';
      }).join('') + '</div>';
    } else if (mode === 'one') {
      var c = card(oneId);
      if (!c) { box.innerHTML = '<p class="o3-note">카드가 아직 실리지 않았습니다.</p>'; return; }
      body =
        '<div class="o3-spread" style="grid-template-columns:1fr">' +
          '<div class="o3-slot">' +
            '<p class="o3-seat">한 장</p>' +
            '<div class="o3-card" style="max-width:210px;margin:0 auto"><img src="' + art(c.n) + '" alt="' + esc(c.name) + ' 카드"></div>' +
            '<p class="o3-cname">' + esc(c.name) + '<i>' + esc(c.fam) + ' · ' + esc(c.famKo) + '</i></p>' +
          '</div>' +
        '</div>' +
        '<p class="o3-note">' + esc(c.scene) + '</p>' +
        poemBlock(c.verse.lines, '신탁시 · 네 행') +
        '<div class="o3-read">' +
          '<p class="o3-read-k"><img src="assets/img/faces/portrait-luna.jpg" alt="">루나의 풀이</p>' +
          '<p class="o3-read-p">' + esc((FREE_ALL ? c.verse.read.join(' ') : cut2(c.verse.read.join(' ')))) + '</p>' +
          '<p class="o3-src">오라클 55장 고정 문구 · 루나 · 고정 해설</p>' +
          (FREE_ALL ? '' : '<div class="o3-cut" role="note"><span>여기까지가 두 문장입니다. 남은 풀이는 유료입니다.</span></div>') +
        '</div>';
    } else {
      var a = card(threeIds[0]), b = card(threeIds[1]), cc = card(threeIds[2]);
      if (!a || !b || !cc) { box.innerHTML = '<p class="o3-note">카드가 아직 실리지 않았습니다.</p>'; return; }
      var lines = composeThree(a, b, cc);
      body =
        spreadHTML(threeIds) +
        poemBlock(lines, '세 장을 한 편으로 · 신탁시 네 행') +
        '<div class="o3-seats">' + [[ '상황', a ], [ '조언', b ], [ '결과', cc ]].map(function (r) {
          return '<div class="o3-seatrow"><b>' + esc(r[0]) + '</b><div><i>' + esc(r[1].name) + '</i>' + esc(r[1].verse.seat) + '</div></div>';
        }).join('') + '</div>' +
        '<div class="o3-read">' +
          '<p class="o3-read-k"><img src="assets/img/faces/portrait-luna.jpg" alt="">루나가 세 장을 이어 읽으면</p>' +
          '<p class="o3-read-p">' + esc((FREE_ALL ? chainRead(a, b, cc).join(' ') : cut2(chainRead(a, b, cc).join(' '))) ) + '</p>' +
          '<p class="o3-src">오라클 55장 고정 문구 · 루나 · 고정 해설</p>' +
          (FREE_ALL ? '' : '<div class="o3-cut" role="note"><span>여기까지가 두 문장입니다. 이어 읽기의 처방은 유료입니다.</span></div>') +
        '</div>';
    }

    box.innerHTML =
      '<p class="o3-k">ORACLE · 55</p>' +
      '<h1 class="o3-t">' + esc(title) + '</h1>' +
      '<p class="o3-lead">오라클은 앞일을 정하지 않습니다. 지금 어느 쪽으로 볼지, 무엇을 두고 무엇을 놓을지 — 그 방향만 건넵니다.</p>' +
      '<div class="o3-who"><img src="assets/img/faces/portrait-luna.jpg" alt="">' +
        '<div><b>루나 · 점성술의 방</b><span>수정구를 두 손으로 감싸고 앉은 점성술사. 오라클 55장도 이 방 몫입니다.</span></div></div>' +
      '<div class="o3-modes" role="group" aria-label="뽑기 방식">' +
        '<button class="o3-mode" type="button" data-o3-mode="one" aria-pressed="' + (mode === 'one') + '">한 장</button>' +
        '<button class="o3-mode" type="button" data-o3-mode="three" aria-pressed="' + (mode === 'three') + '">세 장 · 상황·조언·결과</button>' +
      '</div>' +
      '<div class="o3-q"><p>' + esc(TOPICS[topic].q) + '</p><small>질문은 고르지 않아도 됩니다 — 오늘의 한 마디로 읽어도 좋습니다.</small>' +
        '<div class="o3-chips">' + chips + '</div></div>' +
      body +
      '<button class="o3-btn" type="button" data-o3-again>' + (mode === 'one' ? '한 장 다시 펼치기' : '세 장 다시 펼치기') + '</button>' +
      '<button class="o3-btn sub" type="button" data-o3-back>서재로 돌아가기</button>' +
      '<p class="o3-note">카드 그림과 뒷면은 오라클 55장 것을 그대로 씁니다. 가격·결제·기록 저장은 아직 붙이지 않았습니다.</p>';
  }

  /* 주소로 카드를 고정할 수 있게 — 검수용(#/oracle3?one=12, #/oracle3?three=12,23,25) */
  function fromHash(raw) {
    var h = raw || location.hash || '';
    var m1 = h.match(/one=(\d+)/);
    var m3 = h.match(/three=([\d,]+)/);
    if (m1 && card(+m1[1])) { mode = 'one'; oneId = +m1[1]; }
    if (m3) {
      var ids = m3[1].split(',').map(Number).filter(function (n) { return !!card(n); });
      if (ids.length === 3) { mode = 'three'; threeIds = ids; }
    }
  }

  function mount() {
    document.body.classList.remove('st-room');
    if (window.STARLIT_FLOW && window.STARLIT_FLOW.reset) window.STARLIT_FLOW.reset();
    if (window.STARLIT_ENTER) window.STARLIT_ENTER.unmount();
    if (window.STARLIT_VILLAGE) window.STARLIT_VILLAGE.unmount();
    var top = document.getElementById('top');
    var main = document.getElementById('main');
    var bar = document.getElementById('bar');
    if (bar) { bar.hidden = true; bar.innerHTML = ''; }
    if (top) {
      top.innerHTML = '<div class="st-top-in">' +
        '<button class="st-back" type="button" data-o3-back aria-label="뒤로">←</button>' +
        '<span class="st-name">오라클 · 한 장과 세 장</span><span class="st-cnt"></span>' +
        (window.SHELL ? window.SHELL.menuBtn() : '') + '</div>';
    }
    var bootHash = location.hash;   /* replaceState 로 주소를 다듬기 전에 읽어 둡니다 */
    try { history.replaceState(null, '', location.pathname + location.search + '#/oracle3'); } catch (e) {}
    drawOne();
    drawThree();
    fromHash(bootHash);
    head(main);
    render();
    document.title = '별빛 서재 · 오라클 한 장과 세 장';

    main.addEventListener('click', function (e) {
      var m = e.target.closest('[data-o3-mode]');
      if (m) { mode = m.getAttribute('data-o3-mode'); render(); return; }
      var t = e.target.closest('[data-o3-topic]');
      if (t) { topic = +t.getAttribute('data-o3-topic'); render(); return; }
      if (e.target.closest('[data-o3-back]')) { location.hash = '#/village'; return; }
      if (e.target.closest('[data-o3-again]')) {
        dealing = true;
        render();
        try { document.querySelector('.o3-spread').scrollIntoView({ block: 'center' }); } catch (err) {}
        setTimeout(function () {
          dealing = false;
          if (mode === 'one') drawOne(); else drawThree();
          render();
        }, 620);
      }
    });
    window.scrollTo(0, 0);
    if (window.SHELL) window.SHELL.sync();
  }

  window.STARLIT_ORACLE3 = {
    mount: mount,
    /* 검수용 — 카드를 지정해 한 장/세 장을 그립니다 */
    showOne: function (n) { mode = 'one'; oneId = n; render(); },
    showThree: function (ids) { mode = 'three'; threeIds = ids; render(); },
    compose: function (ids) { var a = card(ids[0]), b = card(ids[1]), c = card(ids[2]); return composeThree(a, b, c); },
    getMode: function () { return mode; }
  };
}());
