/* 별빛서재 · 오늘의 카드 — 뭉치 → 부채 펼침 → 한 장 고르기 → 뒤집기 → 풀이
   펼침·고르기 값은 머니팔자 '오늘의 신점' 실측값 그대로입니다. */
(function () {
  'use strict';
  var CARDS = window.TAROT78 || [];
  var TR = window.TR;
  if (!CARDS.length || !TR) return;

  var KEY = { daily: 'tararin.daily', three: 'tararin.spread3' };
  var today = TR.todayKey();
  var birth = TR.read(TR.KEY.birth, null);
  var POS = ['지나온 것', '지금 자리', '앞으로'];

  var $ = function (id) { return document.getElementById(id); };
  var stage = $('tpStage'), deck = $('tpDeck'), fan = $('tpFan'),
      slots = $('tpSlots'), hint = $('tpHint'), guide = $('tpGuide'),
      reading = $('reading'), host = $('readingHost');

  var MODE = window.__TAROT_MODE || ((location.hash === '#three') ? 'three' : 'daily');
  var picks = [];
  var phase = 'deck';
  var picked = null;

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function cardById(id) { for (var i = 0; i < CARDS.length; i++) if (CARDS[i].id === id) return CARDS[i]; return CARDS[0]; }
  var guest = birth ? (birth.y + '-' + birth.m + '-' + birth.d) : 'guest';

  /* 오늘의 카드 — 날짜와 생년월일로 한 장. 같은 날 다시 와도 같은 카드 */
  function drawDaily() {
    return CARDS[hash(today + '|' + guest) % CARDS.length];
  }
  function drawThree(n) {
    var out = [], used = {}, k = 0;
    while (out.length < n && k < 500) {
      var c = CARDS[hash(today + '#3#' + guest + '#' + k) % CARDS.length];
      if (!used[c.id]) { used[c.id] = 1; out.push(c); }
      k++;
    }
    return out;
  }

  function frontHTML(c) {
    if (c.art) return '<img src="' + c.art + '" alt="' + c.ko + '">';
    return '<span class="ph"><i>' + (c.num || '') + '</i><b>' + c.ko + '</b><s>✦</s></span>';
  }
  function frameHTML(c) {
    return '<div class="tpk-frame">' +
      (c.art ? '<img src="' + c.art + '" alt="' + c.ko + '">' : '<span class="ph"><i>' + (c.num || '') + '</i><b>' + c.ko + '</b></span>') +
      '</div>';
  }

  /* ── 탭 ─────────────────────────────────────────────── */
  var tabs = [].slice.call(document.querySelectorAll('.tpk-tab'));
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      var m = b.getAttribute('data-spread');
      if (m === MODE) return;
      MODE = m;
      var h1 = document.querySelector('.tpk-h1');
      if (h1) h1.textContent = (m === 'three' ? '세 장 뽑기' : '오늘의 카드');
      var eb = document.querySelector('.tpk-copy .eyebrow');
      if (eb) eb.textContent = (m === 'three' ? '타로 · 세 장' : '타로 · 하루 한 장');
      tabs.forEach(function (x) {
        var on = x === b;
        x.classList.toggle('on', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      reset();
    });
  });

  function setHint(html) { hint.innerHTML = html; }

  /* ── 무대 초기화 ────────────────────────────────────── */
  function syncTabs() {
    tabs.forEach(function (x) {
      var on = x.getAttribute('data-spread') === MODE;
      x.classList.toggle('on', on);
      x.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var h1 = document.querySelector('.tpk-h1');
    if (h1) h1.textContent = (MODE === 'three' ? '세 장 뽑기' : '오늘의 카드');
    var eb = document.querySelector('.tpk-copy .eyebrow');
    if (eb) eb.textContent = (MODE === 'three' ? '타로 · 세 장' : '타로 · 하루 한 장');
  }

  function reset() {
    phase = 'deck'; picks = []; picked = null;
    fan.hidden = true; fan.innerHTML = '';
    deck.hidden = false;
    guide.hidden = false;
    var p = document.querySelector('.tpk-picked');
    if (p) p.remove();
    slots.hidden = true; slots.innerHTML = '';
    reading.hidden = true;
    if (MODE === 'daily') {
      setHint('<b>카드 뭉치</b>를 누르면 루나가 부채로 펼칩니다.');
      deck.setAttribute('aria-label', '카드 뭉치 — 눌러서 부채로 펼치기');
    } else {
      setHint('세 장을 차례로 고릅니다. <b>지난 · 지금 · 앞으로</b> — 지금은 첫 장 차례입니다.');
      deck.setAttribute('aria-label', '카드 뭉치 — 눌러서 부채로 펼치기');
    }
  }

  /* ── 부채 펼치기 ─────────────────────────────────────
     n=7 · step = max(26, min(46, (W-78)/(n-1)))
     t = i-(n-1)/2 → x = t·step, rot = t·6.2°, y = |t|^1.55·3.6px  */
  function openFan() {
    if (phase !== 'deck') return;
    phase = 'fan';
    fan.innerHTML = '';
    fan.hidden = false;
    deck.hidden = true;
    guide.hidden = true;
    setHint(MODE === 'three'
      ? (picks.length ? '다음 장 — <b>' + POS[picks.length] + '</b>' : '세 번 고릅니다 — <b>첫 장</b>부터')
      : '마음에 드는 <b>한 장</b>을 누르세요.');

    var n = 7;
    var w = fan.clientWidth || 330;
    var step = Math.max(26, Math.min(46, (w - 78) / (n - 1)));
    for (var i = 0; i < n; i++) {
      (function (i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'tpk-fan-card';
        b.setAttribute('aria-label', (i + 1) + '번째 카드 — 이 카드로 뽑기');
        b.innerHTML = '<span class="fc fc-back"><img src="assets/img/tarot_back.jpg" alt=""></span>' +
                      '<span class="fc fc-front"><span class="ph"><i>✦</i></span></span>';
        var t = i - (n - 1) / 2;
        var x = Math.round(t * step);
        var rot = +(t * 6.2).toFixed(2);
        var y = +(Math.pow(Math.abs(t), 1.55) * 3.6).toFixed(1);
        b.style.setProperty('--fx', x + 'px');
        b.style.setProperty('--fy', y + 'px');
        b.style.setProperty('--fr', rot + 'deg');
        b.style.transform = 'translate(0px,0px) rotate(0deg)';
        fan.appendChild(b);
        /* 부채 등장 — 카드마다 24 + i·55ms 시차 */
        setTimeout(function () {
          b.classList.add('is-in');
          b.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + rot + 'deg)';
        }, 24 + i * 55);
        /* 손을 대면 그 카드만 12px 떠오릅니다 */
        var hot = function () { b.classList.add('is-hot'); };
        var cool = function () { b.classList.remove('is-hot'); };
        b.addEventListener('pointerenter', hot);
        b.addEventListener('pointerleave', cool);
        b.addEventListener('focus', hot);
        b.addEventListener('blur', cool);
        b.addEventListener('touchstart', function () { hot(); setTimeout(cool, 320); }, { passive: true });
        b.addEventListener('click', function () { choose(b); });
      })(i);
    }
  }

  /* ── 한 장 고르기 → 앞으로 나와 뒤집힘 ─────────────── */
  function choose(btn) {
    if (phase !== 'fan') return;
    phase = 'flip';

    var card = MODE === 'three' ? drawThree(3)[picks.length] : drawDaily();
    if (!card) card = drawDaily();

    var front = btn.querySelector('.fc-front');
    front.innerHTML = card.art
      ? '<img src="' + card.art + '" alt="' + card.ko + '">'
      : '<span class="ph"><i>' + (card.num || '') + '</i><b>' + card.ko + '</b><s>✦</s></span>';

    [].forEach.call(fan.querySelectorAll('.tpk-fan-card'), function (b) {
      if (b !== btn) {
        b.classList.add('is-out');
        b.style.transform = b.style.transform + ' scale(.92)';
      }
    });
    btn.classList.remove('is-hot');
    btn.classList.add('is-chosen');
    btn.style.pointerEvents = 'none';
    btn.style.transition = 'transform .62s cubic-bezier(.2,.8,.22,1), opacity .34s ease';
    btn.style.transform = 'translate(0px,-34px) rotate(0deg) scale(1.42) rotateY(180deg)';

    setTimeout(function () {
      if (MODE === 'daily') {
        picked = card;
        showPicked(card, '오늘의 카드');
        finishDaily(card);
      } else {
        picks.push(card);
        showSlot(picks.length - 1, card);
        setTimeout(function () {
          if (picks.length >= 3) {
            showPicked(card, POS[2]);
            finishThree(picks.slice());
          } else {
            phase = 'deck';
            fan.hidden = true; fan.innerHTML = '';
            deck.hidden = false;
            setHint('한 장 더 — <b>' + POS[picks.length] + '</b>');
            setTimeout(openFan, 120);
          }
        }, 620);
      }
    }, 760);
  }

  /* 무대 가운데에 고른 카드를 세워 둡니다 */
  function showPicked(card, note) {
    var old = document.querySelector('.tpk-picked');
    if (old) old.remove();
    var d = document.createElement('div');
    d.className = 'tpk-picked';
    d.innerHTML = '<p class="tpk-picked-note">' + (note || '') + '</p>' + frameHTML(card);
    stage.appendChild(d);
    requestAnimationFrame(function () { d.classList.add('is-on'); });
    fan.hidden = true;
    deck.hidden = true;
    setHint('');
  }

  function showSlot(i, card) {
    slots.hidden = false;
    if (!slots.children.length) {
      slots.innerHTML = POS.map(function (p, k) {
        return '<figure class="tpk-slot"><figcaption>' + p + '</figcaption>' +
          '<div class="tpk-frame is-empty" data-slot="' + k + '">—</div></figure>';
      }).join('');
    }
    var f = slots.querySelector('[data-slot="' + i + '"]');
    if (f) {
      f.classList.remove('is-empty');
      f.innerHTML = card.art ? '<img src="' + card.art + '" alt="' + card.ko + '">'
        : '<span class="ph"><i>' + (card.num || '') + '</i><b>' + card.ko + '</b></span>';
    }
  }

  function scrollToReading() {
    reading.hidden = false;
    setTimeout(function () {
      reading.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 220);
  }

  function saveOpened(title, href) {
    TR.pushOpened({ type: 'tarot', title: title, sub: today, href: href, at: Date.now() });
  }

  /* ── 오늘의 카드 풀이 ───────────────────────────────── */
  function finishDaily(card) {
    var signTail = birth ? (function () {
      var s = TR.signById(TR.sunFromDate(birth.m, birth.d).id);
      return ' ' + s.ko + '인 당신에게는 오늘 ' + s.todo;
    })() : '';
    var one = card.kw ? card.kw + '. ' : '';
    host.innerHTML =
      '<div class="read-hero">' +
        '<figure class="read-fig">' + frontHTML(card) + '</figure>' +
        '<p class="read-k">오늘의 카드 · 정방향</p>' +
        '<h2 class="read-t">' + card.ko + '</h2>' +
        '<p class="read-oneline">' + one + card.line + '.</p>' +
        '<p class="read-intro">' + card.daily[0] + '</p>' +
      '</div>' +
      '<section class="read-sec"><h3>이 카드가 말하는 것</h3><p>' + card.daily[1] + '</p></section>' +
      '<section class="read-sec"><h3>오늘 하루에 어떻게 걸리나</h3><p>' + card.daily[2] + signTail + '</p></section>' +
      '<section class="read-sec"><h3>오늘 해볼 한 가지</h3><p>' + card.line + ' — 오늘 한 번만 해 보세요.</p></section>' +
      '<div class="read-next">' +
        '<p class="rn-free">여기까지 무료</p>' +
        '<p class="rn-t">내 차트 전체 해설 9,900원</p>' +
        '<p class="rn-d">행성 10 · 하우스 12 · 각도와 노드까지, PDF 18쪽.</p>' +
        '<a class="btn wide" href="chart-paid.html">해설 전체 보기 →</a>' +
      '</div>' +
      '<p class="read-alt">같은 오늘을 점성술로도 보시겠어요? <a href="chart.html">내 별자리 차트 보기</a></p>';
    TR.write(KEY.daily, { date: today, id: card.id, at: Date.now() });
    saveOpened('오늘의 카드 · ' + card.ko, 'tarot.html');
    scrollToReading();
  }

  /* ── 세 장 풀이 ─────────────────────────────────────── */
  function finishThree(cards) {
    var rows = cards.map(function (c, i) {
      return '<div class="readcard"><div class="thumb"><div class="mini">' + frontHTML(c) + '</div></div>' +
        '<div class="tx"><div class="hd"><b>' + c.ko + '</b><span class="pos">' + POS[i] + '</span></div>' +
        '<p>' + c.daily.join(' ') + '</p></div></div>';
    }).join('');
    var mid = cards[1];
    var flow = '지나온 자리의 ' + cards[0].ko + '(' + cards[0].kw + ')에서 지금 자리의 ' + mid.ko + '(' + mid.kw +
      ')로, 다시 앞의 ' + cards[2].ko + '(' + cards[2].kw + ')로 이어집니다.';
    host.innerHTML =
      '<div class="read-hero">' +
        '<p class="read-k">세 장 · 지난 · 지금 · 앞으로</p>' +
        '<h2 class="read-t">' + cards[0].ko + ' · ' + mid.ko + ' · ' + cards[2].ko + '</h2>' +
        '<p class="read-oneline">' + flow + '</p>' +
        '<p class="read-intro">지금 자리의 카드가 오늘 실제로 손댈 곳을 가리키고, 앞의 카드는 그 손댐이 어디로 가는지를 봅니다.</p>' +
      '</div>' + rows +
      '<div class="read-next">' +
        '<p class="rn-free">여기까지 무료</p>' +
        '<p class="rn-t">내 차트 전체 해설 9,900원</p>' +
        '<p class="rn-d">세 장이 가리킨 오늘을 내 하늘 차트로 한 번 더 확인해 보세요.</p>' +
        '<a class="btn wide" href="chart-paid.html">해설 전체 보기 →</a>' +
      '</div>' +
      '<p class="read-alt">같은 오늘을 점성술로도 보시겠어요? <a href="chart.html">내 별자리 차트 보기</a></p>';
    TR.write(KEY.three, { date: today, ids: cards.map(function (c) { return c.id; }), at: Date.now() });
    var draws = TR.read(TR.KEY.draws, []);
    draws.unshift({ cards: cards.map(function (c) { return c.ko; }), label: today + ' · 3장', at: Date.now() });
    TR.write(TR.KEY.draws, draws.slice(0, 10));
    saveOpened('세 장 · ' + cards.map(function (c) { return c.ko; }).join(' · '), 'tarot-three.html');
    scrollToReading();
  }

  /* ── 처음 화면 ────────────────────────────────────────── */
  deck.addEventListener('click', openFan);
  deck.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openFan(); }
  });

  syncTabs();

  (function restore() {
    if (MODE === 'three') return;
    var saved = TR.read(KEY.daily, null);
    if (saved && saved.date === today) {
      var c = cardById(saved.id);
      showPicked(c, '오늘의 카드');
      finishDaily(c);
      return;
    }
    var s3 = TR.read(KEY.three, null);
    if (s3 && s3.date === today && s3.ids) {
      // 오늘 세 장을 이미 뽑았다면 기록만 남기고 다시 뽑게 둡니다
    }
  })();
})();
