/* 별빛 서재 · 샘플 리포트 — sample.html
   - 9,900원 상품과 같은 구성을, 실제 있지 않은 인물의 출생 정보로 계산해 한 장에 담습니다.
   - 값은 engine/astro.js 로 이 브라우저에서 계산합니다. 결과 문장을 붙여 넣지 않았습니다.
       요약·태양·달·상승궁·행성 10 → data/interpretations/planets.json (js/interp.js)
       하우스 12                → data/interpretations/houses.json
       각도 5종 · 두 행성 문장    → data/interpretations/aspects.json
       노드 두 방향              → js/aspects.js 의 nodes 문장
   - 분량(글자 수·문장 수·읽는 시간)은 그려진 본문을 세어서 표시합니다.
   - 브라우저 안에서만 계산합니다. 서버로 보내지 않습니다.
*/
(function () {
  'use strict';

  /* 실제 있지 않은 인물 — 가상의 출생 정보 */
  var SAMPLE = { y: 1990, m: 7, d: 4, h: 9, mi: 30, city: 'busan', where: '부산' };
  var LABEL = '1990. 07. 04. 09:30 · 부산';
  var READ_PER_MIN = 500;   /* 한국어 조용히 읽기 기준 분당 500자 */

  function esc(s) {
    if (window.TR && window.TR.esc) return window.TR.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  function pad(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function $(id) { return document.getElementById(id); }

  /* ---------- 차트 ---------- */
  function compute() {
    if (!window.Astro) return null;
    var c = null;
    try {
      c = window.Astro.computeChart({ y: SAMPLE.y, m: SAMPLE.m, d: SAMPLE.d, h: SAMPLE.h, mi: SAMPLE.mi, city: SAMPLE.city });
    } catch (e) { return null; }
    return (c && c.ok) ? c : null;
  }

  function signKoOf(id) {
    var t = (window.TARARIN && window.TARARIN.signs) || [];
    for (var i = 0; i < t.length; i++) if (t[i].id === id) return t[i].ko;
    var S = (window.Astro && window.Astro.SIGNS) || [];
    for (var k = 0; k < S.length; k++) if (S[k].key === id) return S[k].ko;
    return '';
  }
  function elementOf(id) {
    var t = (window.TARARIN && window.TARARIN.signs) || [];
    for (var i = 0; i < t.length; i++) if (t[i].id === id) return t[i].el;
    var S = (window.Astro && window.Astro.SIGNS) || [];
    for (var k = 0; k < S.length; k++) if (S[k].key === id) return S[k].element;
    return '';
  }

  /* ---------- 그리기 ---------- */
  function render() {
    var host = $('srSummary');
    if (!host) return;
    var c = compute();
    if (!c) {
      host.innerHTML = '<div class="note-box">샘플 리포트를 계산하지 못했습니다. 화면을 새로 고쳐 주세요.</div>';
      return;
    }
    var pos = c.planets;
    var sun = pos[0], moon = pos[1], asc = c.angles && c.angles.asc;
    var found = (window.TRTRANSIT && window.TRTRANSIT.aspectsOf) ? window.TRTRANSIT.aspectsOf(pos) : [];

    /* 원판 */
    var wheel = $('srWheel');
    if (wheel) {
      wheel.innerHTML = (window.TRTRANSIT && window.TRTRANSIT.build)
        ? window.TRTRANSIT.build(c, found)
        : '';
    }

    /* 값 표 */
    var basis = $('srValues');
    if (basis) {
      var rows = pos.map(function (p) {
        var g = window.TR && window.TR.glyph ? window.TR.glyph(p.symbol) : p.symbol;
        return '<tr><th scope="row"><span class="tr-g">' + g + '</span>' + esc(p.ko) + (p.retrograde ? ' <span class="tr-r">℞</span>' : '') + '</th>' +
          '<td>' + esc(p.text) + '</td><td class="tr-num">' + (p.house ? p.house + 'H' : '—') + '</td></tr>';
      }).join('');
      basis.innerHTML = '<table class="tr-tbl"><caption>계산한 값 — ' + esc(LABEL) + '</caption>' +
        '<thead><tr><th>천체</th><th>자리</th><th>하우스</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<p class="tr-basis" style="margin-top:8px">상승궁 ' + esc(asc.text) + ' · 천정 ' + esc(c.angles.mc.text) +
        ' · 플라시두스 · 황도 트로피컬 · VSOP87D / ELP-2000/82 · 노드 트루</p>';
    }

    /* 해설 데이터가 오면 문장으로 채웁니다 */
    function draw(data) {
      var P = function (key, sign, body) {
        var b = data && data.planets && data.planets[key];
        return (b && b.signs && b.signs[sign]) || null;
      };
      var roleOf = function (key) {
        var b = data && data.planets && data.planets[key];
        return (b && b.role) || '';
      };

      /* 1) 요약 세 줄 */
      var sum = $('srSummary');
      if (sum) {
        var sunP = P('sun', sun.sign), risP = P('ascendant', asc.sign);
        var el = [elementOf(sun.sign), elementOf(moon.sign), elementOf(asc.sign)];
        var cnt = {}, twice = [], missing = ['불', '흙', '공기', '물'].filter(function (e) {
          el.forEach(function (x) { if (x === e) cnt[e] = (cnt[e] || 0) + 1; });
          return !cnt[e];
        });
        ['불', '흙', '공기', '물'].forEach(function (e) {
          var n = el.filter(function (x) { return x === e; }).length;
          if (n > 1) twice.push(e);
        });
        var reason = missing.length === 1
          ? '세 자리를 원소로 나누면 ' + el.join(' · ') + '이고 ' + missing[0] + '이 하나 비어 있습니다. 그 자리가 필요한 순간에는 평소 쓰지 않던 방식이 답이 됩니다.'
          : (twice.length
            ? '세 자리를 원소로 나누면 ' + el.join(' · ') + '으로 ' + twice[0] + '이 겹칩니다. 강점이 선명한 대신 한쪽으로 쏠리기 쉬워, 반대 원소를 곁에 두는 편이 좋습니다.'
            : '세 자리를 원소로 나누면 ' + el.join(' · ') + '으로 고르게 퍼져 있습니다. 치우침은 적지만 결정할 때 힘이 분산되기 쉬워, 순서를 정해 두는 편이 좋습니다.');
        sum.innerHTML =
          '<div class="chips"><span class="chip">태양 <b>' + esc(sun.signKo) + '</b></span>' +
          '<span class="chip">달 <b>' + esc(moon.signKo) + '</b></span>' +
          '<span class="chip">상승궁 <b>' + esc(asc.signKo) + '</b></span></div>' +
          '<div class="layers" style="margin-top:14px">' +
          '<div class="layer"><div class="n">一</div><div class="c"><b>요약</b><p>' + esc(sunP ? sunP.lead : '') + '</p></div></div>' +
          '<div class="layer"><div class="n">二</div><div class="c"><b>이유</b><p>' + esc(reason) + '</p></div></div>' +
          '<div class="layer"><div class="n">三</div><div class="c"><b>오늘 할 일</b><p>' + esc(sunP ? sunP.advice : '') + '</p></div></div>' +
          '</div>';
      }

      /* 2) 태양·달·상승궁 */
      var big = $('srBig3');
      if (big) {
        var h = '';
        [[sun, 'sun', '태양'], [moon, 'moon', '달'], [asc, 'ascendant', '상승궁']].forEach(function (t) {
          var p = t[0], key = t[1], name = t[2];
          var pc = P(key, p.sign);
          h += '<article class="sr-card">' +
            '<div class="sr-card-hd"><b>' + esc(name) + '</b><span>' + esc(roleOf(key)) + '</span></div>' +
            '<p class="sr-pos">' + esc(p.text + (p.house ? ' · ' + p.house + '하우스' : '') + (p.retrograde ? ' · 역행' : '')) + '</p>' +
            (pc ? window.TRINTERP.planetHTML(pc, { hideKeywords: true }) : '<p class="sun-bd">해설을 불러오지 못했습니다.</p>') +
            '</article>';
        });
        big.innerHTML = h;
      }

      /* 3) 행성 열 개 */
      var pl = $('srPlanets');
      if (pl) {
        pl.innerHTML = pos.map(function (p) {
          var pc = P(p.key, p.sign);
          var g = window.TR && window.TR.glyph ? window.TR.glyph(p.symbol) : p.symbol;
          var house = (p.house && window.TRINTERP) ? window.TRINTERP.house(p.house) : null;
          return '<article class="sr-card">' +
            '<div class="sr-card-hd"><b><span class="tr-g">' + g + '</span>' + esc(p.ko) + '</b>' +
            '<span>' + esc(p.text + (p.house ? ' · ' + p.house + '하우스' : '') + (p.retrograde ? ' · 역행' : '')) + '</span></div>' +
            (pc ? window.TRINTERP.planetHTML(pc) : '<p class="sun-bd">해설을 불러오지 못했습니다.</p>') +
            (house ? '<p class="marginnote">' + p.house + '하우스(' + esc(house.ko) + ')에 놓여 있어 — ' + esc(house.lead) + '</p>' : '') +
            '</article>';
        }).join('');
      }

      /* 4) 하우스 열두 개 */
      var hs = $('srHouses');
      if (hs && window.TRINTERP) {
        hs.innerHTML = c.houses.map(function (h, i) {
          var piece = window.TRINTERP.house(h.n);
          var temper = window.TRINTERP.temper ? window.TRINTERP.temper(h.sign) : '';
          return '<article class="sr-card">' +
            '<p class="sr-pos">' + h.n + '하우스 커스프 ' + esc(h.text) + '</p>' +
            (piece ? window.TRINTERP.houseHTML(piece, temper, h.signKo)
                   : '<p class="sun-bd">' + esc(h.n + '하우스 커스프 ' + h.text) + '</p>') +
            '</article>';
        }).join('');
      }

      /* 5) 각도 */
      var as = $('srAspects');
      if (as && window.TRINTERP) {
        if (!found.length) {
          as.innerHTML = '<p class="sub">오브 안에 들어오는 주요 각도가 없습니다.</p>';
        } else {
          as.innerHTML = found.map(function (a) {
            var pc = window.TRINTERP.aspect(a.key);
            var pair = window.TRINTERP.pair(a.a.key, a.b.key);
            var title = a.a.ko + ' · ' + a.b.ko + ' · ' + (pc ? metaKo(a.key) : '') + ' 오브 ' + a.orb + '°';
            return '<article class="sr-card">' +
              (pc ? window.TRINTERP.aspectHTML(pc, pair, title)
                  : '<p class="sun-bd">' + esc(title) + '</p>') +
              '</article>';
          }).join('');
        }
      }

      /* 연애·관계 — 태양 자리 기준 (js/love.js) */
      var lv = $('srLove');
      if (lv) {
        var L = (window.LOVE && window.LOVE.bySign) ? window.LOVE.bySign[sun.sign] : null;
        lv.innerHTML = L
          ? '<article class="sr-card"><div class="sr-card-hd"><b>연애와 관계</b><span>태양 ' + esc(sun.signKo) + ' 기준</span></div>' +
            '<p class="sun-bd">' + L.body.map(esc).join(' ') + '</p>' +
            '<p class="marginnote">잘 맞는 상대 — ' + esc(L.good.join(' · ')) + ' / 부딪히는 상대 — ' + esc(L.hard.join(' · ')) + '</p></article>'
          : '<p class="sub">연애 해설을 불러오지 못했습니다.</p>';
      }

      /* 같은 별자리 유명인 10인 — js/celebs.js */
      var ce = $('srCelebs');
      if (ce) {
        var list = (window.CELEBS || []).filter(function (x) { return x.sign === sun.sign; }).slice(0, 10);
        ce.innerHTML = list.length
          ? list.map(function (x) {
              return '<div class="sr-row"><div class="sr-row-hd"><b>' + esc(x.name_ko) + '</b>' +
                '<span>' + esc(String(x.birth).replace(/-/g, '. ')) + (x.field_ko ? ' · ' + esc(x.field_ko) : '') + '</span></div>' +
                '<p>' + esc(x.line) + '</p></div>';
            }).join('')
          : '<p class="sub">유명인 목록을 불러오지 못했습니다.</p>';
      }

      /* 6) 노드 */
      var nd = $('srNodes');
      if (nd && window.ASPECTS) {
        var north = c.node, southLon = (c.node.lon + 180) % 360;
        var sp = window.Astro.position(southLon);
        var N = window.ASPECTS.nodes || {};
        nd.innerHTML =
          '<article class="sr-card"><div class="sr-card-hd"><b>낯선 쪽 · 북쪽 노드</b><span>' + esc(north.text) + '</span></div>' +
          '<p class="sun-bd">' + esc((N.north || {})[north.sign] || '') + '</p></article>' +
          '<article class="sr-card"><div class="sr-card-hd"><b>익숙한 쪽 · 남쪽 노드</b><span>' + esc(sp.text) + '</span></div>' +
          '<p class="sun-bd">' + esc((N.south || {})[sp.sign] || '') + '</p></article>';
      }

      countVolume($('srReport') || host, found.length);
    }

    function metaKo(key) {
      var list = (window.ASPECTS && window.ASPECTS.aspects) || [];
      for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i].ko + ' ' + list[i].deg + '°';
      return '';
    }

    if (window.TRINTERP && window.TRINTERP.ready) {
      window.TRINTERP.ready().then(function (data) { draw(data || null); });
    } else {
      draw(null);
    }
  }

  /* ---------- 분량 세기 ---------- */
  function countVolume(host, aspectCount) {
    var text = (host.innerText || host.textContent || '').replace(/\s+/g, ' ').trim();
    var chars = text.replace(/\s/g, '').length;
    var sents = (text.match(/[.!?](\s|$)/g) || []).length;
    var mins = Math.max(1, Math.round(chars / READ_PER_MIN));
    var box = $('srVolume');
    if (box) {
      box.innerHTML = '<b>이 리포트의 분량</b> — 본문 ' + chars.toLocaleString() + '자 · 문장 ' + sents + '개 · 각도 ' + aspectCount + '개' +
        ' · 읽는 시간 약 ' + mins + '분 (한국어 조용히 읽기 500자/분 기준, 추정)';
    }
    window.SR_VOLUME = { chars: chars, sentences: sents, minutes: mins, aspects: aspectCount };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render);
  else render();

  window.SRSAMPLE = { chart: compute, SAMPLE: SAMPLE, LABEL: LABEL };
})();
