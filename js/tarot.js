/* 타로 — 1장 · 3장 · 10장. 뽑은 결과는 하루 동안 고정 */
(function () {
  'use strict';
  var T = window.TARARIN, CARDS = window.TAROT78, TR = window.TR;
  var KEY = { daily: 'tararin.daily', three: 'tararin.spread3', ten: 'tararin.spread10', free3: 'tararin.three.used' };
  var today = TR.todayKey();
  var birth = TR.read(TR.KEY.birth, null);

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }
  function cardById(id) { for (var i = 0; i < CARDS.length; i++) if (CARDS[i].id === id) return CARDS[i]; return CARDS[0]; }
  function shortArt(c) { return c.art ? '<img src="' + c.art + '" alt="' + c.ko + '">' : '<div class="num">' + (c.num || '') + '</div><div class="nm">' + c.ko + '</div>'; }

  /* 탭 */
  var tabs = document.querySelectorAll('#tabs [data-spread]');
  var panes = { daily: document.getElementById('stageDaily'), three: document.getElementById('stageThree'), ten: document.getElementById('stageTen') };
  var label = document.getElementById('tableLabel'), state = document.getElementById('tableState');
  function show(sp) {
    Object.keys(panes).forEach(function (k) { if (panes[k]) panes[k].style.display = k === sp ? 'block' : 'none'; });
    [].forEach.call(tabs, function (b) { b.style.background = (b.getAttribute('data-spread') === sp) ? 'var(--cream)' : 'transparent'; b.style.color = (b.getAttribute('data-spread') === sp) ? 'var(--deep)' : 'var(--cream)'; });
    label.textContent = sp === 'daily' ? 'THE TABLE · 오늘의 카드 1장' : sp === 'three' ? 'THE TABLE · 3장 스프레드' : 'THE TABLE · 켈틱 크로스 10장';
    if (sp === 'daily') state.innerHTML = '오늘 뽑기 <b>' + (TR.read(KEY.daily, null) && TR.read(KEY.daily, null).date === today ? '마침' : '남음') + '</b>';
    if (sp === 'three') state.innerHTML = '오늘 뽑기 <b>' + (TR.read(KEY.three, null) && TR.read(KEY.three, null).date === today ? '마침' : '남음') + '</b>';
    if (sp === 'ten') state.innerHTML = '10장 <b>가격 미정</b>';
  }
  [].forEach.call(tabs, function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-spread')); TR.write('tararin.lastSpread', b.getAttribute('data-spread')); location.hash = b.getAttribute('data-spread'); }); });
  var initial = (location.hash || '#daily').replace('#', '');
  if (!panes[initial]) initial = 'daily';
  show(initial); TR.write('tararin.lastSpread', initial);

  /* ---------------- 1장 · 오늘의 신점 (뭉치 → 부채 → 한 장) ---------------- */
  (function daily() {
    var deck = document.getElementById('sjDeck'), fan = document.getElementById('sjFan'), hint = document.getElementById('dailyHint');
    var picked = document.getElementById('sjPicked'), frame = document.getElementById('sjPickedFrame'), note = document.getElementById('sjPickedNote');
    var art = document.getElementById('sjHeroArt'), guide = document.getElementById('sjGuide');
    if (!deck) return;
    var seed = today + '|' + (birth ? birth.y + birth.m + birth.d : 'guest');
    var idx = hash(seed) % CARDS.length;
    var card = CARDS[idx];
    var saved = TR.read(KEY.daily, null);
    if (saved && saved.date === today) card = cardById(saved.id);

    function heroArt(name) { if (art) art.src = 'assets/img/' + name + '.jpg'; }

    function showPicked() {
      frame.innerHTML = card.art
        ? '<img src="' + card.art + '" alt="' + card.ko + '">'
        : '<div class="ph"><span>' + card.ko + '</span></div>';
      note.textContent = '오늘의 카드';
      picked.hidden = false;
      fan.hidden = true; deck.hidden = true;
      heroArt('luna_sinjeom_explain');
    }

    function reveal(scroll) {
      showPicked();
      hint.innerHTML = '오늘 뽑은 카드는 <b>' + card.ko + '</b>. 자정에 새로 열립니다.';
      if (guide) guide.hidden = true;
      var host = document.getElementById('reading');
      host.style.display = 'block';
      /* 해설은 항목 나열이 아니라 한 흐름의 산문으로 씁니다:
         무엇을 뜻하는 카드인지 → 왜 그렇게 읽히는지 → 오늘 무엇을 해볼 만한지. */
      var signTail = birth ? (function () {
        var s = TR.signById(TR.sunFromDate(birth.m, birth.d).id);
        return ' ' + s.ko + '인 당신에게는 오늘 ' + s.todo;
      })() : '';
      document.getElementById('readingHost').innerHTML =
        '<div class="read-hero">' +
          '<figure class="read-fig">' + (card.art ? '<img src="' + card.art + '" alt="' + card.ko + '">' : '<div class="ph">' + card.ko + '</div>') + '</figure>' +
          '<p class="read-k">오늘의 카드 · 정방향</p>' +
          '<h2 class="read-t">' + card.ko + '</h2>' +
          '<p class="read-intro">오늘의 카드는 ' + card.ko + ', 정방향으로 나왔습니다. ' + card.daily[0] + '</p>' +
        '</div>' +
        '<section class="read-sec"><h3>이 카드가 말하는 것</h3><p>' + card.kw + '. ' + card.daily[1] + '</p></section>' +
        '<section class="read-sec"><h3>오늘 하루에 어떻게 걸리나</h3><p>' + card.daily[2] + signTail + '</p></section>' +
        '<figure class="read-mid"><img src="assets/img/luna_orb_01_peek.jpg" alt="수정구를 들여다보는 루나" loading="lazy"></figure>' +
        '<section class="read-sec"><h3>오늘 해볼 한 가지</h3><p>' + card.line + '</p></section>' +
        '<div class="read-next">' +
          '<p class="rn-free">여기까지 무료입니다.</p>' +
          '<button class="btn ghost" type="button" data-share data-share-kind="오늘의 카드" data-share-file="tarot" data-share-title="' + card.ko + '" data-share-line="' + card.line + '" style="margin-top:10px;min-height:44px">공유 카드 만들기</button>' +
          '<p class="rn-t">해설 전체 9,900원 · PDF 18쪽 포함</p>' +
          '<a class="btn wide" href="chart.html#paid" style="margin-top:10px">해설 전체 보기 →</a>' +
        '</div>';
      if (scroll) host.scrollIntoView({ behavior: 'smooth', block: 'start' });
      TR.pushOpened({ type: 'tarot', title: '오늘의 카드 · ' + card.ko, sub: today, href: 'tarot.html#daily', at: Date.now() });
    }

    /* 카드 뭉치 → 부채로 펼치기 */
    function openFan() {
      if (!fan.hidden) return;
      fan.hidden = false; deck.hidden = true;
      hint.innerHTML = '마음에 드는 <b>한 장</b>을 누르세요.';
      heroArt('luna_sinjeom_hand');
      var n = 7, w = fan.clientWidth || 320;
      var step = Math.max(24, Math.min(44, (w - 76) / (n - 1)));
      for (var i = 0; i < n; i++) (function (i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'sjfan-card';
        b.setAttribute('aria-label', (i + 1) + '번째 카드 — 이 카드로 뽑기');
        b.innerHTML = '<img src="assets/img/tarot_back.jpg" alt="">';
        var t = i - (n - 1) / 2;
        var x = Math.round(t * step), rot = +(t * 6.2).toFixed(2), y = +(Math.pow(Math.abs(t), 1.55) * 3.4).toFixed(1);
        b.style.setProperty('--fx', x + 'px'); b.style.setProperty('--fy', y + 'px'); b.style.setProperty('--fr', rot + 'deg');
        b.style.transform = 'translate(0px,0px) rotate(0deg)';
        fan.appendChild(b);
        setTimeout(function () {
          b.classList.add('is-in');
          b.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + rot + 'deg)';
        }, 30 + i * 55);
        b.addEventListener('pointerenter', function () { b.classList.add('is-hot'); });
        b.addEventListener('pointerleave', function () { b.classList.remove('is-hot'); });
        b.addEventListener('focus', function () { b.classList.add('is-hot'); });
        b.addEventListener('blur', function () { b.classList.remove('is-hot'); });
        b.addEventListener('click', function () { choose(b); });
      })(i);
    }

    function choose(el) {
      if (!fan.hidden) {
        [].forEach.call(fan.querySelectorAll('.sjfan-card'), function (b) {
          if (b !== el) b.classList.add('is-out');
        });
        el.classList.add('is-chosen');
        el.style.transform = 'translate(0px,-26px) rotate(0deg) scale(1.32)';
      }
      setTimeout(function () {
        TR.write(KEY.daily, { date: today, id: card.id, at: Date.now() });
        reveal(true);
      }, 420);
    }

    if (saved && saved.date === today) { reveal(false); }
    else { deck.addEventListener('click', openFan); }

    /* 해설 화면에서 뒤로 = 뽑기 화면으로 (머니팔자식 단계 뒤로) */
    window.__trStageBack = function () {
      if (!fan.hidden) {
        fan.hidden = true; fan.innerHTML = '';
        deck.hidden = false;
        hint.innerHTML = '카드 뭉치를 누르면 부채로 펼쳐집니다.';
        heroArt('luna_sinjeom_fan');
        return true;
      }
      var host = document.getElementById('reading');
      if (!host || host.style.display !== 'block') return false;
      host.style.display = 'none';
      picked.hidden = true;
      fan.hidden = true; fan.innerHTML = '';
      deck.hidden = false;
      if (guide) guide.hidden = false;
      hint.innerHTML = '카드 뭉치를 누르면 부채로 펼쳐집니다.';
      heroArt('luna_sinjeom_fan');
      document.getElementById('table').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    };
  })();

  /* ---------------- 3장 ---------------- */
  (function three() {
    var targets = [].slice.call(document.querySelectorAll('#slots3 .slot'));
    if (!targets.length) return;
    var deck = document.getElementById('deck3');
    var hint = document.getElementById('pickHint');
    var openBtn = document.getElementById('openCards');
    var saved = TR.read(KEY.three, null);
    var picked = [], ready = false, fixed = null;

    deck.innerHTML = CARDS.map(function (c, i) {
      return '<button type="button" data-i="' + i + '" aria-label="카드 ' + (i + 1) + '"><img src="assets/img/tarot_back.jpg" alt=""></button>';
    }).join('');

    function fillFront(slot, c) {
      slot.querySelector('.front').innerHTML = c.art
        ? '<img src="' + c.art + '" alt="' + c.ko + '">'
        : '<div class="ph"><div class="num">' + c.num + '</div><div class="gl">✦</div><div class="nm">' + c.ko + '</div><div class="soon2">그림 준비 중</div></div>';
    }

    function renderReading(cards) {
      var pos = ['지나온 것', '지금 자리', '이대로 가면의 결'];
      var frame = [
        '여기는 지나온 자리입니다. 이미 지나간 일이 지금도 남아 있다는 뜻이지요.',
        '여기가 지금 서 있는 자리입니다. 오늘 실제로 손댈 수 있는 곳입니다.',
        '이 자리는 미래를 정하지 않습니다. 이대로 가면 이런 결이 된다는 정도로 읽습니다.'
      ];
      var rows = cards.map(function (c, i) {
        var free = (i === 0);
        return '<div class="readcard"><div class="thumb"><div class="mini">' + shortArt(c) + '</div></div>' +
          '<div class="tx"><div class="hd"><b>' + c.ko + '</b><span class="pos">' + pos[i] + '</span>' + (free ? '<span class="pos free">무료</span>' : '') + '</div>' +
          '<p class="' + (free ? 'tarot-p' : 'tarot-p blurtext') + '">' + frame[i] + ' ' + c.daily.join(' ') + '</p>' +
          (free ? '' : '<div class="lockbadge">두 번째 카드부터는 유료입니다 · 가격 미정</div>') +
          '</div></div>';
      }).join('');
      var mid = cards[1];
      /* 세 장을 따로 풀지 않고 엮습니다 — (a) 과거→현재 (b) 현재→미래 (c) 계열·원소 흐름 */
      var flow = '지나온 자리의 ' + cards[0].ko + '(' + cards[0].kw + ')에서 지금 자리의 ' + mid.ko + '(' + mid.kw + ')로, 다시 앞의 ' + cards[2].ko + '(' + cards[2].kw + ')로 이어지는 흐름입니다';
      var suitKo = { wands: '완드 · 불', cups: '컵 · 물', swords: '소드 · 공기', pentacles: '펜타클 · 흙' };
      var s0 = cards[0].suit ? suitKo[cards[0].suit] : '메이저 아르카나';
      var s1 = mid.suit ? suitKo[mid.suit] : '메이저 아르카나';
      var s2 = cards[2].suit ? suitKo[cards[2].suit] : '메이저 아르카나';
      var elementLine = (s0 === s1 && s1 === s2)
        ? '세 장 모두 ' + s0 + '라서 같은 힘이 세 번 겹쳤습니다. 같은 물음이 자리만 바꿔 반복되는 구성입니다.'
        : s0 + '에서 ' + s1 + '로, 다시 ' + s2 + '로 계열이 옮겨 갑니다. 힘의 성질이 자리마다 달라지는 구성입니다.';
      var intro = '<div class="prose tarot-prose">' +
        '<p>' + flow + '.</p>' +
        '<p>지금 자리의 카드가 오늘 실제로 손댈 곳을 가리키고, 앞의 카드는 그 손댐이 어디로 가는지를 봅니다. ' + elementLine + '</p>' +
        '</div>';
      document.getElementById('readingHost').innerHTML = intro + rows + oneLineThree(cards);
      document.getElementById('reading').style.display = 'block';
      document.getElementById('reading').scrollIntoView({ behavior: 'smooth', block: 'start' });
      var draws = TR.read(TR.KEY.draws, []);
      draws.unshift({ cards: cards.map(function (c) { return c.ko; }), label: today + ' · 3장', at: Date.now() });
      TR.write(TR.KEY.draws, draws.slice(0, 10));
      TR.pushOpened({ type: 'tarot', title: '3장 · ' + cards.map(function (c) { return c.ko; }).join(' · '), sub: today, href: 'tarot.html#three', at: Date.now() });
      TR.write(KEY.free3, true);
    }

    function lockUI(cards) {
      cards.forEach(function (id, i) { fillFront(targets[i], cardById(id)); });
      targets.forEach(function (t) { t.classList.add('open'); });
      hint.innerHTML = '오늘 뽑은 세 장입니다. <b>내일 다시</b> 뽑을 수 있어요.';
      openBtn.disabled = true;
      document.getElementById('toCards').disabled = true;
      renderReading(cards.map(cardById));
    }

    if (saved && saved.date === today && saved.ids) { lockUI(saved.ids); }

    /* 수정구 */
    var base = document.getElementById('orbBase'), layer = document.getElementById('orbLayer'), ring = document.getElementById('orbRing');
    var pct = document.getElementById('orbPct'), ohint = document.getElementById('orbHint'), target = document.getElementById('orbTarget');
    var toCards = document.getElementById('toCards');
    var prog = 0, rubbing = false, lx = 0, ly = 0, done = false;
    function setProg(v) {
      prog = Math.min(100, Math.max(0, v));
      ring.style.setProperty('--p', prog);
      if (pct) pct.textContent = prog < 100 ? Math.round(prog) + ' / 100' : '수정구가 열렸습니다';
      var step = prog >= 66 ? 2 : prog >= 33 ? 1 : 0;
      var imgs = ['assets/img/luna_orb_02_cut.webp', 'assets/img/luna_orb_05_cut.webp', 'assets/img/luna_orb_03_cut.webp'];
      layer.src = imgs[step];
      layer.classList.toggle('on', prog >= 33);
      base.style.opacity = prog >= 33 ? '0' : '1';
      if (prog >= 100 && !done) {
        done = true;
        ohint.innerHTML = '수정구에 빛이 올라왔어요. <b>카드를 펼쳐 주세요.</b>';
        toCards.disabled = false;
      } else if (!done) {
        ohint.innerHTML = prog < 33 ? '수정구를 <b>문질러</b> 주세요. 손가락으로 원을 그리듯 움직이면 됩니다.' : prog < 66 ? '조금 더 — <b>빛이 올라오고 있어요.</b>' : '거의 다 왔어요. <b>한 번 더.</b>';
      }
    }
    if (target) {
      target.setAttribute('tabindex', '0');
      target.addEventListener('pointerdown', function (e) { rubbing = true; lx = e.clientX; ly = e.clientY; try { target.setPointerCapture(e.pointerId); } catch (x) {} setProg(prog + 4); });
      target.addEventListener('pointermove', function (e) { if (!rubbing || done) return; var d = Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; if (d > 1) setProg(prog + Math.min(6, d / 6)); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { target.addEventListener(ev, function () { rubbing = false; }); });
      target.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setProg(prog + 12); } });
    }
    if (toCards) toCards.addEventListener('click', function () {
      document.getElementById('tableCards').scrollIntoView({ behavior: 'smooth', block: 'center' });
      hint.innerHTML = '카드를 <b>세 장</b> 골라 주세요. 고른 순서대로 지나온 것·지금 자리·이대로 가면의 결에 놓입니다.';
    });

    deck.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || ready || (saved && saved.date === today)) return;
      if (b.classList.contains('taken')) return;
      var i = +b.getAttribute('data-i');
      b.classList.add('taken');
      picked.push(CARDS[i].id);
      fillFront(targets[picked.length - 1], CARDS[i]);
      hint.innerHTML = '고른 카드 <b>' + picked.length + '장</b> / 3장';
      if (picked.length >= 3) {
        ready = true;
        openBtn.disabled = false;
        openBtn.style.opacity = '1';
        hint.innerHTML = '세 장이 놓였어요. <b>카드를 열어</b> 주세요.';
      }
    });

    openBtn.addEventListener('click', function () {
      if (!ready) return;
      openBtn.disabled = true;
      targets.forEach(function (t, i) { setTimeout(function () { t.classList.add('open'); }, 180 * i); });
      setTimeout(function () {
        TR.write(KEY.three, { date: today, ids: picked, at: Date.now() });
        renderReading(picked.map(cardById));
      }, 180 * 3 + 520);
    });
  })();

  /* ---------------- 10장 (켈틱 크로스) ---------------- */
  (function ten() {
    var cross = document.getElementById('cross');
    if (!cross) return;
    var POS = ['현재', '걸리는 것', '뿌리', '지나간 자리', '목표', '다가오는 것', '내가 보는 나', '둘러싼 환경', '바라는 것과 두려운 것', '흐름의 끝'];
    var geom = [
      { l: 27, t: 30, w: 22 }, { l: 27, t: 30, w: 22, rot: 90 }, { l: 27, t: 52, w: 22 },
      { l: 3, t: 30, w: 22 }, { l: 27, t: 8, w: 22 }, { l: 51, t: 30, w: 22 },
      { l: 76, t: 62, w: 20 }, { l: 76, t: 43, w: 20 }, { l: 76, t: 24, w: 20 }, { l: 76, t: 5, w: 20 }
    ];
    var saved = TR.read(KEY.ten, null);
    var paid = false;
    cross.innerHTML = geom.map(function (g, i) {
      return '<button type="button" data-i="' + i + '" aria-label="' + POS[i] + ' 카드" style="position:absolute;left:' + g.l + '%;top:' + g.t + '%;width:' + g.w + '%;aspect-ratio:2/3;padding:0;border:1px solid var(--gold);background:var(--deep);' + (g.rot ? 'transform:rotate(90deg);' : '') + '">' +
        '<img src="assets/img/tarot_back.jpg" alt="" style="width:100%;height:100%;object-fit:cover;opacity:' + (paid ? '1' : '.85') + '">' +
        '<span style="position:absolute;left:0;right:0;bottom:-15px;text-align:center;font-size:8px;color:var(--silver);letter-spacing:0.04em">' + POS[i] + '</span></button>';
    }).join('');

    cross.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var i = +b.getAttribute('data-i');
      var out = document.getElementById('crossNote');
      if (!saved || !saved.ids) {
        out.innerHTML = '<b>' + POS[i] + '</b> — 이 자리는 「켈틱 크로스」 열 장에 들어 있습니다. 가격은 아직 정해지지 않았고, 결제 모듈도 붙기 전입니다.';
        return;
      }
      var c = cardById(saved.ids[i]);
      out.innerHTML = '<b>' + POS[i] + ' · ' + c.ko + '</b><br>' + c.daily.join(' ');
    });
    if (saved && saved.ids) {
      document.getElementById('crossNote').innerHTML = '오늘 뽑은 열 장입니다. 자리를 누르면 그 자리의 해설이 열립니다.';
    }
  })();

  /* 뽑힌 카드 한 줄 — 카드 데이터에서 조립합니다 (고정 문장 아님) */
  function jong(w) {
    var c = String(w).charCodeAt(String(w).length - 1);
    return (c >= 0xAC00 && c <= 0xD7A3) ? (c - 0xAC00) % 28 : -1;
  }
  function copula(ko) {
    return ko + (jong(ko) > 0 ? '이었어요' : '였어요');
  }
  /* 조사 — 카드 이름·키워드 끝소리에 맞춰 이/가, 을/를, 으로/로를 고릅니다 */
  function josa(w, withJong, noJong) { return w + (jong(w) > 0 ? withJong : noJong); }
  function euro(w) { var j = jong(w); return w + (j > 0 && j !== 8 ? '으로' : '로'); }
  function oneLine(card) {
    return '<div class="tarot-line">오늘 뽑힌 카드는 ' + copula(card.ko) + '. ' + card.line + '.</div>';
  }
  function oneLineThree(cards) {
    var mid = cards[1];
    return '<div class="tarot-line">오늘 뽑힌 세 장은 ' + cards[0].ko + ', ' + mid.ko + ', ' + cards[2].ko + '. 가운데 카드는 &lsquo;' + mid.line + '&rsquo;.</div>';
  }

  /* 공유 안내 */
  var save = document.getElementById('saveShare');
  if (save) save.addEventListener('click', function () {
    alert('공유 카드는 1080×1080 이미지로 준비되어 있습니다.');
  });
})();
