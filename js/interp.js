/* 별빛서재 · 해설 데이터 로더 (data/interpretations/*.json)
   - 행성 10 + 상승궁 × 별자리 132조각, 하우스 12, 각도 5종 + 행성쌍 45줄을 읽습니다.
   - 화면마다 fetch를 반복하지 않도록 한 번만 받아 두고, 실패하면 조용히 넘깁니다.
     (실패한 화면은 기존 data/planets.js·houses.js·aspects.js 문장으로 그대로 보입니다.) */
(function () {
  'use strict';
  var BASE = 'data/interpretations/';
  var cache = {};
  var loaded = null;

  function load(name) {
    if (!cache[name]) {
      cache[name] = fetch(BASE + name + '.json', { cache: 'no-cache' })
        .then(function (r) {
          if (!r.ok) throw new Error(name + ' HTTP ' + r.status);
          return r.json();
        });
    }
    return cache[name];
  }

  var ready = Promise.all([load('planets'), load('houses'), load('aspects')])
    .then(function (res) {
      loaded = { planets: res[0], houses: res[1], aspects: res[2] };
      return loaded;
    })
    .catch(function (e) {
      if (window.console && console.info) console.info('[해설] 데이터를 읽지 못했습니다.', e);
      return null;
    });

  function esc(s) {
    if (window.TR && window.TR.esc) return window.TR.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function get() { return loaded; }

  function planetPiece(key, signId) {
    var d = loaded && loaded.planets;
    var body = d && d[key];
    return (body && body.signs && body.signs[signId]) || null;
  }

  function housePiece(n) {
    var d = loaded && loaded.houses;
    if (!d || !d.houses) return null;
    for (var i = 0; i < d.houses.length; i++) if (String(d.houses[i].n) === String(n)) return d.houses[i];
    return null;
  }

  function houseTemper(signId) {
    var d = loaded && loaded.houses;
    var list = (d && d.signTemper) || [];
    for (var i = 0; i < list.length; i++) if (list[i].sign === signId) return list[i].text;
    return '';
  }

  function aspectPiece(key) {
    var d = loaded && loaded.aspects;
    return (d && d.aspects && d.aspects[key]) || null;
  }

  function pairLine(keyA, keyB) {
    var d = loaded && loaded.aspects;
    var pairs = (d && d.pairs) || {};
    var order = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
    if (order.indexOf(keyA) < 0 || order.indexOf(keyB) < 0) return '';
    var a = order.indexOf(keyA) < order.indexOf(keyB) ? keyA : keyB;
    var b = a === keyA ? keyB : keyA;
    return pairs[a + '|' + b] || '';
  }

  function paras() {
    var out = '';
    for (var i = 0; i < arguments.length; i++) {
      if (arguments[i]) out += '<p class="sun-bd">' + esc(arguments[i]) + '</p>';
    }
    return out;
  }

  /* 좋을 때 / 흐릴 때 두 칸 */
  function balance(piece) {
    if (!piece || (!piece.strong && !piece.faint)) return '';
    var h = '<div class="iptwo">';
    if (piece.strong) h += '<div class="bx"><span class="lab">좋을 때</span><p>' + esc(piece.strong) + '</p></div>';
    if (piece.faint) h += '<div class="bx alt"><span class="lab">흐릴 때</span><p>' + esc(piece.faint) + '</p></div>';
    return h + '</div>';
  }

  function advice(piece, label) {
    if (!piece || !piece.advice) return '';
    return '<p class="sun-sh"><b>' + esc(label || '오늘') + '</b> ' + esc(piece.advice) + '</p>';
  }

  function keywords(piece) {
    if (!piece || !piece.keywords || !piece.keywords.length) return '';
    return '<div class="sun-kw"><span class="lab">해석 근거</span>' +
      piece.keywords.map(function (k) { return '<span class="chip">' + esc(k) + '</span>'; }).join('') +
      '</div>';
  }

  /* 행성(또는 상승궁) × 별자리 한 조각 */
  function planetHTML(piece, opts) {
    if (!piece) return '';
    opts = opts || {};
    var h = '<div class="sunpiece">';
    if (opts.hideHeadline !== true && piece.headline) h += '<p class="sun-hl">' + esc(piece.headline) + '</p>';
    if (piece.lead) h += '<p class="sun-bd ip-lead">' + esc(piece.lead) + '</p>';
    h += paras(piece.body, piece.life);
    h += balance(piece);
    h += advice(piece, '오늘은');
    if (opts.hideKeywords !== true) h += keywords(piece);
    return h + '</div>';
  }

  /* 하우스 한 자리 */
  function houseHTML(piece, temper, signKo) {
    if (!piece) return '';
    var h = '<div class="sunpiece">' +
      '<p class="sun-hl">' + esc(piece.n + '하우스 · ' + piece.ko) + '</p>' +
      '<p class="sun-bd ip-lead">' + esc(piece.lead) + '</p>' +
      paras(piece.body, piece.life) +
      balance(piece) +
      advice(piece, '오늘은');
    if (temper) {
      var josaI = '가';
      if (signKo) {
        var cc = signKo.charCodeAt(signKo.length - 1);
        if (cc >= 0xAC00 && cc <= 0xD7A3 && ((cc - 0xAC00) % 28)) josaI = '이';
      }
      h += '<p class="marginnote">' + (signKo ? esc(signKo + josaI + ' ') : '') + '이 자리에 와서 — ' + esc(temper) + '</p>';
    }
    return h + '</div>';
  }

  /* 각도 한 종류 + 두 행성의 만남 */
  function aspectHTML(piece, pair, title) {
    if (!piece) return '';
    var h = '<div class="sunpiece">';
    if (title) h += '<p class="sun-hl">' + esc(title) + '</p>';
    if (piece.lead) h += '<p class="sun-bd ip-lead">' + esc(piece.lead) + '</p>';
    if (pair) h += '<p class="sun-bd">' + esc(pair) + '</p>';
    h += paras(piece.body, piece.life);
    h += balance(piece);
    h += advice(piece, '오늘은');
    return h + '</div>';
  }

  window.TRINTERP = {
    ready: function () { return ready; },
    get: get,
    planet: planetPiece,
    house: housePiece,
    temper: houseTemper,
    aspect: aspectPiece,
    pair: pairLine,
    planetHTML: planetHTML,
    houseHTML: houseHTML,
    aspectHTML: aspectHTML,
    esc: esc
  };
})();
