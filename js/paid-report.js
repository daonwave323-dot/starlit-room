/* =========================================================
   별빛서재 · 유료 해설 (결제 뒤에만)
   - 결제 플래그(localStorage 'tararin.paid')가 있을 때만 이 파일이 불립니다.
   - 문장은 저장소의 해설 데이터(data/interpretations/*.json)에서만 가져옵니다.
     새 문장을 쓰지 않습니다.
   - 결제 전에는 이 파일도, 해설 JSON도 불러오지 않습니다.
   ========================================================= */
(function () {
  'use strict';

  var body = document.getElementById('paidBody');
  if (!body) return;

  var paid = false;
  try { paid = localStorage.getItem('tararin.paid') === '1'; } catch (e) { paid = false; }
  if (!paid) return;

  body.hidden = false;
  document.body.classList.add('is-paid');

  var product = 'p9900';
  try { product = localStorage.getItem('tararin.paidProduct') || 'p9900'; } catch (e) {}
  if (product === 'full') product = 'p9900';
  if (product === 'text') product = 'p9900';
  body.setAttribute('data-product', product);

  var CH = window.TRCHART ? window.TRCHART.get() : null;
  if (!CH) return;

  var T = window.TARARIN || { signs: [] };
  function signById(id) { for (var i = 0; i < T.signs.length; i++) if (T.signs[i].id === id) return T.signs[i]; return null; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  var SIGN_ORDER = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
  function signAt(lon) {
    lon = ((lon % 360) + 360) % 360;
    return SIGN_ORDER[Math.floor(lon / 30)];
  }

  var sub = document.getElementById('paidSub');
  if (sub) {
    sub.textContent = (CH.stamp || '') + ' — 이 차트의 값으로 쓴 해설입니다. 계산 근거는 대문의 값 안내에 적어 두었습니다.';
  }

  /* 한눈에 — 세 줄 */
  var sum = document.getElementById('prSummary');
  var sun = CH.positions && signById(CH.positions[0].sign);
  var moon = CH.positions && signById(CH.positions[1].sign);
  var asc = (CH.angles && CH.angles.asc) ? signById(CH.angles.asc.sign) : null;
  if (sum && sun && moon) {
    var head = document.querySelector('.paid-head');
    if (head && !head.querySelector('.paid-art')) {
      var im = document.createElement('img');
      im.className = 'paid-art'; im.alt = '구슬을 보고 놀란 루나';
      im.src = 'assets/img/poses/surprise.jpg';
      head.appendChild(im);
    }
    sum.innerHTML =
      '<div class="layers" style="margin-top:0">' +
      '<div class="layer"><div class="n">一</div><div class="c"><b>타고난 결</b><p>' + esc(sun.sunOne) + '</p></div></div>' +
      '<div class="layer"><div class="n">二</div><div class="c"><b>감정의 결</b><p>' + esc(moon.moonOne || (moon.ko + '의 달입니다.')) + '</p></div></div>' +
      '<div class="layer"><div class="n">三</div><div class="c"><b>오늘 할 일</b><p>' + esc(sun.todo) + (asc ? ' 처음 만나는 인상은 ' + esc(asc.ko) + '입니다.' : '') + '</p></div></div>' +
      '</div>';
  }

  function piece(title, html) {
    return '<div class="rpiece"><h4>' + title + '</h4>' + html + '</div>';
  }

  function draw(data) {
    var IP = window.TRINTERP;

    /* 행성 열 개 */
    var planets = document.getElementById('prPlanets');
    if (planets && IP && data) {
      var out = [];
      CH.positions.forEach(function (p) {
        var pieceData = IP.planet(p.key, p.sign);
        if (!pieceData) return;
        var head = '<span class="rg">' + esc(p.ko + ' · ' + p.text) + (p.house ? ' · ' + p.house + '하우스' : '') + (p.retrograde ? ' · 역행' : '') + '</span>';
        out.push(piece(head, IP.planetHTML(pieceData)));
      });
      planets.innerHTML = out.join('');
    }

    /* 하우스 열두 개 */
    var houses = document.getElementById('prHouses');
    if (houses && IP && data && CH.houses && CH.timeKnown) {
      var hout = [];
      CH.houses.forEach(function (h, i) {
        var hp = IP.house(i + 1);
        if (!hp) return;
        hout.push(piece(esc(h.n + '하우스 · ' + h.signKo + ' · ' + h.text), IP.houseHTML(hp, IP.temper(h.sign), h.signKo)));
      });
      houses.innerHTML = hout.join('');
    } else if (houses) {
      houses.innerHTML = '<p class="marginnote">출생 시각이 없어 하우스는 열지 않았습니다. 시각을 넣으면 열두 칸이 열립니다.</p>';
    }

    /* 각도 */
    var aspects = document.getElementById('prAspects');
    if (aspects && IP && data) {
      var aout = [];
      (CH.aspects || []).forEach(function (a) {
        var ap = IP.aspect(a.key);
        if (!ap) return;
        var pair = IP.pair(a.a.key, a.b.key);
        aout.push(piece(esc(a.a.ko + ' · ' + a.b.ko + ' · ' + ap.ko + ' ' + ap.deg + '° · 오브 ' + a.orb + '°'), IP.aspectHTML(ap, pair)));
      });
      aspects.innerHTML = aout.length ? aout.join('') : '<p class="marginnote">허용 오브 안에 들어오는 각도가 없습니다.</p>';
    }

    /* 노드 */
    var nodes = document.getElementById('prNodes');
    if (nodes && window.ASPECTS) {
      var nb = window.ASPECTS.nodes || {};
      var nodeLon = (CH.node && CH.node.lon) || 0;
      var north = signAt(nodeLon), south = signAt(nodeLon + 180);
      var sN = signById(north), sS = signById(south);
      nodes.innerHTML =
        piece('북쪽 노드 · ' + esc(sN ? sN.ko : north), '<p>' + esc((nb.north || {})[north] || '') + '</p>') +
        piece('남쪽 노드 · ' + esc(sS ? sS.ko : south), '<p>' + esc((nb.south || {})[south] || '') + '</p>');
    }

    /* 상품마다 열리는 범위가 다릅니다 — 2,900은 항목별, 9,900은 전체+PDF, 29,900은 심화 */
    if (product === 'p2900') {
      ['prHouses', 'prAspects'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el && el.parentNode) el.parentNode.style.display = 'none';
      });
    }
    var prPrint = document.getElementById('prPrint');
    if (prPrint) {
      if (product === 'p9900' || product === 'p29900') {
        prPrint.addEventListener('click', function () { window.print(); });
      } else {
        prPrint.style.display = 'none';
      }
    }
  }

  /* 해설 JSON은 결제 뒤에만 부릅니다. */
  function boot() {
    if (window.TRINTERP) {
      window.TRINTERP.ready().then(function (data) {
        if (!data) return;
        draw(data);
      });
      return;
    }
    var s = document.createElement('script');
    s.src = 'js/interp.js';
    s.onload = boot;
    document.body.appendChild(s);
  }
  boot();
}());
