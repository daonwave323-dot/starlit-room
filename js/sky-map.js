/* 별 지도 — sky-map.html
   data/sky/zodiac.json(실측 성도)을 읽어 계절 네 줄의 판을 그립니다.
   별 위치·밝기는 J2000.0 적도 좌표를 황도 좌표(λ,β)로 바꾼 값이고(_dev/build_sky.py),
   누르면 sign.html의 태양 해설(#sun)로 갑니다. 해설 데이터는 읽기만 합니다. */
(function () {
  'use strict';
  var host = document.getElementById('skyRows');
  if (!host) return;

  var NS = 'http://www.w3.org/2000/svg';
  var T = window.TARARIN || { signs: [] };
  var DATA = null;
  var lastW = -1;
  var timer = null;

  var NIGHT = '#16241D';
  var GOLD = '#C9B78A';
  var CREAM = '#FBF3DC';
  var MUTE = '#93A79B';

  function elt(name, attrs) {
    var e = document.createElementNS(NS, name);
    if (attrs) for (var k in attrs) if (attrs[k] !== null && attrs[k] !== undefined) e.setAttribute(k, attrs[k]);
    return e;
  }
  function rangeOf(id) {
    for (var i = 0; i < T.signs.length; i++) if (T.signs[i].id === id) return T.signs[i].range || '';
    return '';
  }
  /* 별 반지름(px). 6등급을 0.75px, 1등급을 3.85px로 두고 등급에 따라 선형으로 줄입니다. */
  function radiusPx(mag) {
    var m = Math.max(-1, Math.min(6, mag));
    return 0.75 + 0.62 * (6 - m);
  }
  function opacityOf(mag) { return mag <= 3 ? 1 : (mag <= 4.5 ? 0.9 : 0.78); }

  function buildPlate(row, U, k) {
    var l0 = row.l0, l1 = row.l1, b0 = row.b0, b1 = row.b1;
    var SX = 1000 / (l1 - l0);          /* 1도 = SX 단위 */
    var chartH = (b1 - b0) * SX;
    var capU = 10 * U;                  /* 판 아래 여백(10px) */
    var H = chartH + capU;

    var fig = document.createElement('figure');
    fig.className = 'skyplate';

    var signs = DATA.signs.filter(function (s) { return row.ids.indexOf(s.id) >= 0; });
    signs.sort(function (a, b) { return (a.lmin + a.lmax) - (b.lmin + b.lmax); });

    var cap = document.createElement('figcaption');
    cap.className = 'skyplate-cap';
    cap.innerHTML = '<span class="k">' + row.ko + '</span><b>' +
      signs.map(function (s) { return s.ko; }).join(' · ') + '</b>' +
      '<span class="ln"></span><span class="hint">별 ' +
      signs.reduce(function (n, s) { return n + s.n; }, 0) + '개</span>';
    fig.appendChild(cap);

    var body = document.createElement('div');
    body.className = 'skyplate-body';

    var svg = elt('svg', {
      viewBox: '0 0 1000 ' + H.toFixed(1),
      role: 'group',
      'aria-label': row.ko + ' 하늘 — ' + signs.map(function (s) { return s.ko; }).join(', ')
    });
    svg.style.display = 'block';
    svg.style.width = '100%';
    svg.style.height = 'auto';

    function X(l) { return (l - l0) * SX; }
    function Y(b) { return (b1 - b) * SX; }

    /* 바탕 + 안쪽 금선 */
    svg.appendChild(elt('rect', { x: 0, y: 0, width: 1000, height: H, fill: NIGHT }));
    svg.appendChild(elt('rect', { x: 0.5 * U, y: 0.5 * U, width: 1000 - 1 * U, height: H - 1 * U, class: 'sky-frame', 'stroke-width': Math.max(0.6, 0.8 * U) }));

    /* 자리 구역 경계 — 이웃한 자리 중심의 가운데 */
    var bounds = [];
    for (var i = 0; i < signs.length - 1; i++) {
      bounds.push((((signs[i].lmin + signs[i].lmax) / 2) + ((signs[i + 1].lmin + signs[i + 1].lmax) / 2)) / 2);
    }

    /* 10도 격자 — 옛 성도처럼 눈금만 보이게 아주 흐리게 */
    var grid = elt('g', { 'pointer-events': 'none' });
    for (var gl = Math.ceil(l0 / 10) * 10; gl <= l1; gl += 10) {
      grid.appendChild(elt('line', {
        x1: X(gl), y1: 0, x2: X(gl), y2: chartH, stroke: GOLD,
        'stroke-opacity': (gl % 30 === 0 ? 0.18 : 0.09), 'stroke-width': Math.max(0.5, 0.7 * U)
      }));
    }
    for (var gb = Math.ceil(b0 / 10) * 10; gb <= b1; gb += 10) {
      if (gb === 0) continue;
      grid.appendChild(elt('line', {
        x1: 0, y1: Y(gb), x2: 1000, y2: Y(gb), stroke: GOLD,
        'stroke-opacity': 0.09, 'stroke-width': Math.max(0.5, 0.7 * U)
      }));
      if (gb % 20 === 0) {
        var bl = elt('text', {
          x: 5 * U, y: Y(gb) - 2.5 * U, class: 'sky-edge', 'font-size': (8 * U).toFixed(2),
          'paint-order': 'stroke', stroke: NIGHT, 'stroke-width': (2.4 * U).toFixed(2), 'fill-opacity': 0.8
        });
        bl.textContent = (gb > 0 ? '+' : '') + gb + '°';
        grid.appendChild(bl);
      }
    }
    svg.appendChild(grid);

    /* 30도 눈금 (황도 경계) — 눈금 숫자는 황도 바로 위에 둡니다 */
    var tick = elt('g', {});
    for (var deg = Math.ceil(l0 / 30) * 30; deg <= l1; deg += 30) {
      var tx = X(deg);
      if (tx < 16 * U || tx > 1000 - 16 * U) continue;
      tick.appendChild(elt('line', {
        x1: tx, y1: Y(0) - 3.4 * U, x2: tx, y2: Y(0) + 3.4 * U,
        stroke: GOLD, 'stroke-opacity': 0.5, 'stroke-width': Math.max(0.6, 0.8 * U)
      }));
      var lab = elt('text', {
        x: tx, y: Y(0) - 7.5 * U, 'text-anchor': 'middle', class: 'sky-edge',
        'font-size': (8 * U).toFixed(2), 'paint-order': 'stroke',
        stroke: NIGHT, 'stroke-width': (2.4 * U).toFixed(2)
      });
      lab.textContent = (((deg % 360) + 360) % 360) + '°';
      tick.appendChild(lab);
    }
    svg.appendChild(tick);

    /* 황도 */
    svg.appendChild(elt('line', {
      x1: 0, y1: Y(0), x2: 1000, y2: Y(0), class: 'sky-ecl',
      'stroke-width': Math.max(0.7, 1 * U), 'stroke-dasharray': (5 * U).toFixed(1) + ' ' + (5 * U).toFixed(1)
    }));
    var eclLab = elt('text', {
      x: 7 * U, y: Y(0) + 9 * U, class: 'sky-edge', 'font-size': (8.5 * U).toFixed(2),
      'paint-order': 'stroke', stroke: NIGHT, 'stroke-width': (2.6 * U).toFixed(2)
    });
    eclLab.textContent = '황도';
    svg.appendChild(eclLab);

    /* 구역 경계선 */
    bounds.forEach(function (b) {
      svg.appendChild(elt('line', {
        x1: X(b), y1: 0, x2: X(b), y2: chartH, class: 'sky-sep',
        'stroke-width': Math.max(0.5, 0.8 * U), 'stroke-dasharray': (2 * U).toFixed(1) + ' ' + (4 * U).toFixed(1)
      }));
    });

    /* 별과 도형 */
    var sky = elt('g', { 'pointer-events': 'none' });
    signs.forEach(function (s) {
      s.lines.forEach(function (poly) {
        var d = '';
        poly.forEach(function (p, k) {
          d += (k ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1) + ' ';
        });
        sky.appendChild(elt('path', {
          d: d.trim(), class: 'sky-line', 'stroke-width': Math.max(0.6, 0.85 * k * U)
        }));
      });
    });
    /* 별은 도형보다 위에 */
    var starLayer = elt('g', { 'pointer-events': 'none' });
    signs.forEach(function (s) {
      s.stars.forEach(function (p) {
        starLayer.appendChild(elt('circle', {
          cx: X(p[0]).toFixed(1), cy: Y(p[1]).toFixed(1),
          r: (radiusPx(p[2]) * k * U).toFixed(2), class: 'sky-star',
          'fill-opacity': opacityOf(p[2])
        }));
      });
    });
    svg.appendChild(sky);
    svg.appendChild(starLayer);

    /* 자리마다 누르는 칸 — 별 위에 투명 사각형으로 덮고, 이름은 그 자리 도형 아래에 붙입니다 */
    signs.forEach(function (s, k) {
      var x0 = k === 0 ? 0 : X(bounds[k - 1]);
      var x1 = k === signs.length - 1 ? 1000 : X(bounds[k]);
      var cl = 0;
      for (var q = 0; q < s.stars.length; q++) cl += s.stars[q][0];
      var cx = X(cl / s.stars.length);
      var narrow = (1000 / U) < 520;
      var namePx = narrow ? 10.5 : 13;
      var datePx = narrow ? 8 : 9.5;
      /* 이름이 판 밖으로 나가지 않게 가운데를 당깁니다(글자 폭은 글자수로 어림) */
      var halfW = (namePx * (s.ko.length * 1.02 + 2.6) / 2) * U;
      cx = Math.min(Math.max(cx, halfW + 6 * U), 1000 - halfW - 6 * U);
      var cyName = Math.max(Y(s.bmin - (narrow ? 2.8 : 2.4)), 6 * U);
      if (cyName > chartH - (datePx + 4.5) * U) cyName = chartH - (datePx + 4.5) * U;

      var a = elt('a', { href: 'sign.html?id=' + s.id + '#sun', class: 'sky-cell' });
      var ttl = elt('title', {});
      ttl.textContent = s.ko + ' — 태양 해설로 가기';
      a.appendChild(ttl);
      a.appendChild(elt('rect', { x: x0, y: 0, width: x1 - x0, height: H, class: 'sky-hit' }));
      a.appendChild(elt('rect', { x: x0 + 0.6 * U, y: 1 * U, width: Math.max(0, x1 - x0 - 1.2 * U), height: chartH - 2 * U, class: 'sky-frame-cell', 'stroke-width': Math.max(0.7, 1 * U) }));

      var nm = elt('text', {
        x: cx, y: cyName, 'text-anchor': 'middle', class: 'sky-name',
        'font-size': (namePx * U).toFixed(2), 'paint-order': 'stroke',
        stroke: NIGHT, 'stroke-width': (namePx * 0.3 * U).toFixed(2), 'stroke-linejoin': 'round'
      });
      var gl = elt('tspan', { class: 'gl' });
      gl.textContent = s.glyph + ' ';
      nm.appendChild(gl);
      nm.appendChild(document.createTextNode(s.ko));
      a.appendChild(nm);

      var dt = elt('text', {
        x: cx, y: cyName + (datePx + 2) * U, 'text-anchor': 'middle', class: 'sky-date',
        'font-size': (datePx * U).toFixed(2), 'paint-order': 'stroke',
        stroke: NIGHT, 'stroke-width': (datePx * 0.34 * U).toFixed(2), 'stroke-linejoin': 'round'
      });
      dt.textContent = rangeOf(s.id).replace(/[–—]/g, '–');
      a.appendChild(dt);

      svg.appendChild(a);
    });

    body.appendChild(svg);
    fig.appendChild(body);
    return fig;
  }

  function render() {
    if (!DATA) return;
    var w = host.clientWidth || 360;
    if (Math.abs(w - lastW) < 6) return;
    lastW = w;
    var U = 1000 / w;                 /* 화면 1px = U 단위 (반지름·글자 크기를 px 기준으로 잡기 위해) */
    /* 판이 넓어질수록 별을 조금 크게 — 넓은 화면에서 하늘이 헐거워 보이지 않게 */
    var k = Math.max(0.85, Math.min(2.0, Math.pow(w / 375, 0.45)));
    var frag = document.createDocumentFragment();
    DATA.rows.forEach(function (row) { frag.appendChild(buildPlate(row, U, k)); });
    host.innerHTML = '';
    host.appendChild(frag);
  }

  function fail(msg) {
    host.innerHTML = '<div class="note-box">' + msg +
      ' 잠시 뒤 새로 고치시거나 <a href="#signs">열두 자리 바로 가기</a>에서 해설로 가시면 됩니다.</div>';
  }

  fetch('data/sky/zodiac.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) {
      DATA = data;
      render();
    })
    .catch(function (e) {
      fail('별 지도 자료를 불러오지 못했습니다(' + (e && e.message ? e.message : '알 수 없는 오류') + ').');
    });

  window.addEventListener('resize', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (!DATA) return;
      lastW = -1;
      render();
    }, 220);
  });
})();
