/* =========================================================
   별빛 서재 · 오라클 한 장 / 세 장 (라이브, 2026-12-06)
   주인은 루나(점성술의 방). 말투는 존댓말.
   어법은 노스트라다무스식 4행시 — 1·2행 압축, 2행 끝 콜론,
   3·4행 결과·경고, 신탁 종결어미, 시간 유예.
   카드 그림·뒷면은 static/oracle/ 그대로. 가격·결제·기록 저장은 붙이지 않았습니다.
   무료 경계: 1·2행까지 무료, 3·4행과 이어 읽기는 유료 —
   결제 전에는 유료 본문을 화면(DOM)에 싣지 않고 경계만 표시합니다.
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;

  function esc(s) { return S ? S.esc(String(s == null ? '' : s)) : String(s == null ? '' : s); }
  function art(n) { return 'static/oracle/cards/' + (n < 10 ? '0' + n : n) + '.webp'; }
  function back() { return 'static/oracle/back.webp'; }
  function deck() { return window.ORACLE_DECK || []; }
  function card(n) {
    var d = deck();
    for (var i = 0; i < d.length; i++) if (d[i].n === n) return d[i];
    return d[0] || { n: n, name: '', fam: '', famKo: '', scene: '', text: '', one: '' };
  }

  var TOPICS = [
    { ko: '연애·관계', q: '지금 이 사람과 계속 가도 될까요?' },
    { ko: '일', q: '이 일을 계속 붙들고 있어야 할까요?' },
    { ko: '돈', q: '지금 큰 지출을 해도 될까요?' },
    { ko: '사람·가족', q: '그 사람과의 거리를 어디에 두면 좋을까요?' },
    { ko: '갈림길', q: '지금 움직여도 될까요, 조금 더 기다려야 할까요?' }
  ];

  /* ── 한 장 — 등불(23) ─────────────────────────────────── */
  var ONE = {
    n: 23,
    lines: [
      '어두운 돌계단 위, 손에 든 등불 하나',
      '끝을 비추지 않고 다음 한 칸만 밝히니:',
      '한 칸씩 오르는 자, 문 앞에 이르리라',
      '서성이는 자에게는 계단이 길어지리라'
    ],
    read: [
      '등불은 끝까지 비추지 않습니다. 다음 한 칸만 비춥니다.',
      '지금 필요한 것은 전체 계획이 아니라 다음 한 걸음입니다. 오늘은 미뤄 둔 일 하나만 정해 보십시오.',
      '서성이는 동안에도 계단은 남아 있지만, 빛이 닿는 곳은 줄어듭니다.'
    ]
  };

  /* ── 세 장 — 반달(12) · 등불(23) · 문틈(25) ───────────── */
  var THREE = {
    cards: [12, 23, 25],
    seats: ['상황', '조언', '결과'],
    lines: [
      '반쯤 가린 달, 두 탑 사이 길 위에 서고',
      '손에 든 등불은 다음 한 칸만 밝히니:',
      '문틈의 빛, 재 위의 어둠을 밀어내리라',
      '밀지 않는 자에게 그 빛은 오래 머물지 아니하리라'
    ],
    seatLines: [
      ['상황', '반달', '전부가 아니라 반만 비추고, 나머지는 걸어서 알게 하십니다.'],
      ['조언', '등불', '끝을 보지 말고 다음 한 칸만 정하십시오.'],
      ['결과', '문틈', '미는 쪽으로 열립니다. 미루면 그 빛은 오래 머물지 않습니다.']
    ],
    read: [
      '세 장은 서로 어긋나지 않습니다. 반달이 감춘 몫을 등불이 한 칸씩 밝히고, 그 끝의 문틈이 빛을 내보냅니다.',
      '조언이 상황과 반대되지 않으니, 이 망설임은 방향의 문제가 아니라 순서의 문제입니다.',
      '오늘은 전체를 정하지 마시고, 미뤄 둔 연락 하나나 밀어야 할 일 하나만 골라 보십시오. 문은 밀어야 열리고, 빛은 그 전에 이미 틈으로 새고 있습니다.'
    ]
  };

  var mode = 'three';
  var topic = 4;
  var dealing = false;  /* 다시 펼치기 — 잠깐 뒷면을 보였다가 같은 세 장을 다시 펼칩니다 */

  function head(main) {
    main.innerHTML = '<div class="st-scr"><div class="op-page o3" id="o3page"></div></div>';
    return main.querySelector('#o3page');
  }

  function poemBlock(lines, label) {
    /* 네 줄은 가로 구분선 없이 한 덩어리로 — 무료 경계는 2행 끝의 작은 표로만 답니다.
       3·4행은 유료라 결제 전에는 싣지 않습니다. */
    return '<div class="o3-poem">' +
      '<p class="o3-poem-k">' + esc(label) + '</p>' +
      '<p>' + esc(lines[0]) + '</p>' +
      '<p>' + esc(lines[1]) + '<span class="free-tag">여기까지 무료</span></p>' +
      '<p class="free-note">1·2행까지 무료 · 3·4행과 풀이는 유료</p>' +
      '</div>';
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
        '<p class="o3-seat">' + esc(THREE.seats[i]) + '</p>' + face +
        '</div>';
    }).join('') + '</div>';
  }

  function render() {
    var box = document.getElementById('o3page');
    if (!box) return;

    var chips = TOPICS.map(function (t, i) {
      return '<button class="o3-chip" type="button" data-o3-topic="' + i + '" aria-pressed="' + (i === topic) + '">' + esc(t.ko) + '</button>';
    }).join('');

    var body = '';
    if (dealing) {
      body = '<div class="o3-spread">' + (mode === 'one' ? [0] : [0, 1, 2]).map(function (i) {
        return '<div class="o3-slot">' +
          '<p class="o3-seat">' + (mode === 'one' ? '한 장' : esc(THREE.seats[i])) + '</p>' +
          '<div class="o3-card back"><img src="' + back() + '" alt="오라클 카드 뒷면"></div>' +
          '<p class="o3-cname"><i>펼치는 중</i></p></div>';
      }).join('') + '</div>';
    } else if (mode === 'one') {
      var c = card(ONE.n);
      body =
        '<div class="o3-spread" style="grid-template-columns:1fr">' +
          '<div class="o3-slot">' +
            '<p class="o3-seat">한 장</p>' +
            '<div class="o3-card" style="max-width:210px;margin:0 auto"><img src="' + art(ONE.n) + '" alt="' + esc(c.name) + ' 카드"></div>' +
            '<p class="o3-cname">' + esc(c.name) + '<i>' + esc(c.fam) + ' · ' + esc(c.famKo) + '</i></p>' +
          '</div>' +
        '</div>' +
        '<p class="o3-note">' + esc(c.scene) + '</p>' +
        poemBlock(ONE.lines, '신탁시 · 네 행') +
        '<div class="o3-read">' +
          '<p class="o3-read-k"><img src="assets/img/faces/portrait-luna.jpg" alt="">루나의 쉬운 풀이</p>' +
          ONE.read.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') +
          '<div class="free-line" role="note"><span>여기까지 무료</span><b>한 가지 처방은 유료</b></div>' +
        '</div>';
    } else {
      body =
        spreadHTML(THREE.cards) +
        poemBlock(THREE.lines, '세 장을 한 편으로 · 신탁시 네 행') +
        '<div class="o3-seats">' + THREE.seatLines.map(function (r) {
          return '<div class="o3-seatrow"><b>' + esc(r[0]) + '</b><div><i>' + esc(r[1]) + '</i>' + esc(r[2]) + '</div></div>';
        }).join('') + '</div>' +
        '<div class="o3-read">' +
          '<p class="o3-read-k"><img src="assets/img/faces/portrait-luna.jpg" alt="">루나가 세 장을 이어 읽으면</p>' +
          THREE.read.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') +
          '<div class="free-line" role="note"><span>여기까지 무료</span><b>이어 읽기 풀이는 유료</b></div>' +
        '</div>';
    }

    box.innerHTML =
      '<p class="o3-k">ORACLE · 55</p>' +
      '<h1 class="o3-t">한 장이 <em>한 마디</em>, 세 장이 <em>한 편</em></h1>' +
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
    try { history.replaceState(null, '', location.pathname + location.search + '#/oracle3'); } catch (e) {}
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
        /* 예시 카드·시는 고정입니다. 뒷면을 잠깐 보였다가 같은 세 장을 다시 펼칩니다. */
        dealing = true;
        render();
        try { document.querySelector('.o3-spread').scrollIntoView({ block: 'center' }); } catch (err) {}
        setTimeout(function () { dealing = false; render(); }, 620);
      }
    });
    window.scrollTo(0, 0);
    if (window.SHELL) window.SHELL.sync();
  }

  window.STARLIT_ORACLE3 = { mount: mount };
}());
