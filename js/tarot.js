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
  var initial = (location.hash || '#three').replace('#', '');
  if (!panes[initial]) initial = 'three';
  show(initial); TR.write('tararin.lastSpread', initial);

  /* ---------------- 1장 ---------------- */
  (function daily() {
    var btn = document.getElementById('dailyCardBtn'), face = document.getElementById('dailyFace'), hint = document.getElementById('dailyHint');
    if (!btn) return;
    var seed = today + '|' + (birth ? birth.y + birth.m + birth.d : 'guest');
    var idx = hash(seed) % CARDS.length;
    var card = CARDS[idx];
    var saved = TR.read(KEY.daily, null);
    if (saved && saved.date === today) card = cardById(saved.id);

    function reveal() {
      face.src = card.art || 'assets/img/tarot_back.jpg';
      if (!card.art) face.style.display = 'none';
      hint.innerHTML = '';
      var host = document.getElementById('reading');
      host.style.display = 'block';
      var signLine = birth ? (function () {
        var s = TR.signById(TR.sunFromDate(birth.m, birth.d).id);
        return s.ko + '인 당신에게 오늘은 — ' + s.todo;
      })() : '출생 정보를 넣으면 이 별자리에게 오늘 할 일이 한 줄 더 붙습니다.';
      document.getElementById('readingHost').innerHTML =
        '<div class="readcard"><div class="thumb"><div class="mini">' + shortArt(card) + '</div></div>' +
        '<div class="tx"><div class="hd"><b>' + card.ko + '</b><span class="pos free">오늘의 카드</span></div>' +
        '<p>' + card.daily.join(' ') + '</p></div></div>' +
        '<div class="layers" style="margin-top:12px">' +
        '<div class="layer"><div class="n">一</div><div class="c"><b>이 카드가 오늘 가리키는 것</b><p>' + card.daily[0] + '</p></div></div>' +
        '<div class="layer"><div class="n">二</div><div class="c"><b>왜 그런지</b><p>' + card.daily[1] + '</p></div></div>' +
        '<div class="layer"><div class="n">三</div><div class="c"><b>오늘 해 볼 한 가지</b><p>' + card.daily[2] + '</p></div></div></div>' +
        '<div class="marginnote">' + signLine + '</div>' +
        '<div class="marginnote">카드는 날짜와 생년월일로 정해집니다. 그래서 하루 동안은 새로고침해도 같은 카드가 나옵니다. 다시 뽑기는 내일입니다.</div>';
      host.scrollIntoView({ behavior: 'smooth', block: 'start' });
      TR.pushOpened({ type: 'tarot', title: '오늘의 카드 · ' + card.ko, sub: today, href: 'tarot.html#daily', at: Date.now() });
    }

    if (saved && saved.date === today) { reveal(); btn.disabled = true; hint.innerHTML = '오늘의 카드를 이미 열었습니다. <b>내일 다시</b> 뽑을 수 있어요.'; }
    btn.addEventListener('click', function () {
      if (btn.disabled) return;
      btn.disabled = true;
      face.style.transition = 'opacity .25s'; face.style.opacity = '0';
      setTimeout(function () {
        face.style.opacity = '1';
        TR.write(KEY.daily, { date: today, id: card.id, at: Date.now() });
        reveal();
        hint.innerHTML = '내일 다시 뽑을 수 있습니다.';
      }, 260);
    });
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
        '여기는 지나온 자리예요. 이미 지나간 일이 지금도 남아 있다는 뜻이죠.',
        '여기가 지금 서 있는 자리예요. 오늘 실제로 손댈 수 있는 곳입니다.',
        '이 자리는 미래를 정하는 자리가 아니에요. 이대로 가면 이런 결이 된다는 정도로만 봐 주세요.'
      ];
      var used = TR.read(KEY.free3, false);
      var rows = cards.map(function (c, i) {
        var free = (i === 0);
        return '<div class="readcard"><div class="thumb"><div class="mini">' + shortArt(c) + '</div></div>' +
          '<div class="tx"><div class="hd"><b>' + c.ko + '</b><span class="pos">' + pos[i] + '</span>' + (free ? '<span class="pos free">무료</span>' : '') + '</div>' +
          '<p style="font-size:11.5px;color:#4E6E5C;margin-bottom:4px">' + frame[i] + '</p>' +
          '<p class="' + (free ? '' : 'blurtext') + '">' + c.daily.join(' ') + '</p>' +
          (free ? '' : '<div class="lockbadge">두 번째 카드부터는 유료입니다 · 가격 미정</div>') +
          '</div></div>';
      }).join('');
      var mid = cards[1];
      document.getElementById('readingHost').innerHTML =
        '<div class="layers" style="margin-top:0">' +
        '<div class="layer"><div class="n">一</div><div class="c"><b>요약</b><p>' + cards[0].kw.split(' · ')[0] + '에서 출발해 ' + mid.kw.split(' · ')[0] + '을 지나 ' + cards[2].kw.split(' · ')[0] + '로 가는 흐름입니다.</p></div></div>' +
        '<div class="layer"><div class="n">二</div><div class="c"><b>이유</b><p>가운데 카드가 지금 할 일을 가리키고, 양쪽 카드가 그 앞뒤를 받쳐 줍니다.</p></div></div>' +
        '<div class="layer"><div class="n">三</div><div class="c"><b>오늘 할 일</b><p>' + mid.daily[2] + '</p></div></div></div>' + rows +
        '<div class="marginnote">뽑은 세 장은 오늘 안에서 바뀌지 않습니다. 이 브라우저에 저장되고, 다시 뽑기는 내일입니다.</div>';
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

  /* 공유 안내 */
  var save = document.getElementById('saveShare');
  if (save) save.addEventListener('click', function () {
    alert('공유 카드는 이미지로 준비되어 있습니다. 아래 미리보기에서 1080×1080 이미지를 확인하실 수 있어요.');
  });
})();
