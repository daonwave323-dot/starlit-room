/* 별빛서재 · 무료 맛보기 해석 — report.html / unlock.html
   - 유료 해설을 열기 전에, 방문자의 출생 정보로 계산한 문단 몇 줄만 먼저 보여 줍니다.
   - 문장은 저장소의 해설 데이터에서 그대로 가져옵니다.
       태양·달·상승궁 → data/interpretations/planets.json (js/interp.js)
       각도          → js/aspects.js 의 relation 문장
     데이터에 없는 문장을 새로 쓰지 않습니다. 화면에 붙는 계산 값(행성·하우스·각도)은
     engine/astro.js 로 계산한 값 그대로입니다.
   - 출생 정보가 없으면 맛보기 기본값(1990-01-01 12:00 · 서울)으로 계산하고,
     '내 생년월일 넣기' 안내를 함께 붙입니다.
   - 브라우저 안에서만 계산합니다. 서버로 보내지 않습니다.
*/
(function () {
  'use strict';

  /* 맛보기 기본값 — 출생 정보가 없을 때만 씁니다 */
  var DEMO = { y: 1990, m: 1, d: 1, h: 12, mi: 0, city: 'seoul' };
  var DEMO_LABEL = '1990. 01. 01. 12:00 · 서울';

  function esc(s) {
    if (window.TR && window.TR.esc) return window.TR.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }

  /* 첫 문장만 — '다.' '요.' '야.' 뒤에서 끊습니다 */
  function firstSentence(text) {
    var s = String(text || '').trim();
    if (!s) return '';
    var m = s.match(/^[\s\S]*?[.!?](?=\s|$)/);
    return (m ? m[0] : s).trim();
  }

  /* 문단에서 그 별자리 이름이 들어간 첫 문장 — 정의만 하는 도입 문장을 건너뜁니다 */
  function sentenceAbout(text, word) {
    if (!text || !word) return '';
    var parts = String(text).match(/[^.!?]+[.!?]/g) || [];
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].indexOf(word) >= 0) return parts[i].trim();
    }
    return '';
  }

  /* ---------- 차트 얻기: 실제 계산이 먼저, 없으면 맛보기 기본값 ---------- */
  function wrapEngine(c) {
    return {
      live: true,
      timeKnown: c.timeKnown !== false && !!c.angles,
      positions: c.planets,
      angles: c.angles,
      houses: c.houses,
      birth: c.birth
    };
  }

  function chartNow() {
    /* 1) 방문자 출생 정보로 계산 (js/chart.js 는 출생 정보가 있을 때만 값을 냅니다) */
    if (window.TRCHART && window.TRCHART.live) {
      var live = null;
      try { live = window.TRCHART.live(); } catch (e) { live = null; }
      if (live && live.positions && live.positions.length) {
        return { chart: live, live: true, stamp: live.stamp || '' };
      }
    }
    /* 2) 출생 정보가 없으면 맛보기 기본값 */
    if (window.Astro) {
      try {
        var c = window.Astro.computeChart({
          y: DEMO.y, m: DEMO.m, d: DEMO.d, h: DEMO.h, mi: DEMO.mi, city: DEMO.city
        });
        if (c && c.ok) return { chart: wrapEngine(c), live: false, stamp: DEMO_LABEL };
      } catch (e) { /* 아래에서 안내 문구로 넘어갑니다 */ }
    }
    return null;
  }

  function byKey(pos, key) {
    for (var i = 0; i < pos.length; i++) if (pos[i].key === key) return pos[i];
    return null;
  }

  function pieceOf(data, key, signId) {
    var body = data && data.planets && data.planets[key];
    return (body && body.signs && body.signs[signId]) || null;
  }
  function roleOf(data, key) {
    var body = data && data.planets && data.planets[key];
    return (body && body.role) || '';
  }

  /* 해설 데이터를 못 읽었을 때 — 계산 값만으로 만드는 최소 문장 (근거를 문장 안에 남깁니다) */
  function plainLine(label, pos, extra) {
    if (!pos) return '';
    return label + '이 ' + pos.text + (extra ? ', ' + extra : '') + '에 놓여 있어요.';
  }

  function kwLine(piece, posText) {
    var out = [];
    if (piece && piece.keywords && piece.keywords.length) out = piece.keywords.slice(0, 3);
    var h;
    if (!out.length) return '';
    h = '<div class="smp-kw"><span class="lab">근거</span>' +
      out.map(function (k) { return '<span class="chip">' + esc(k) + '</span>'; }).join('') +
      (posText ? '<span class="smp-pos">' + esc(posText) + '</span>' : '') + '</div>';
    return h;
  }

  function article(no, title, role, posText, piece, lines) {
    var h = '<article class="smp-piece">' +
      '<div class="smp-hd"><span class="smp-n">' + no + '</span><b>' + esc(title) + '</b>' +
      (role ? '<span class="smp-role">' + esc(role) + '</span>' : '') + '</div>';
    if (posText) h += '<p class="smp-pos">' + esc(posText) + '</p>';
    if (piece && piece.headline) h += '<p class="sun-hl">' + esc(piece.headline) + '</p>';
    var first = true;
    lines.forEach(function (t) {
      if (!t) return;
      h += '<p class="sun-bd' + (first ? ' ip-lead' : '') + '">' + esc(t) + '</p>';
      first = false;
    });
    h += kwLine(piece, '');
    return h + '</article>';
  }

  /* ---------- 그리기 ---------- */
  function render(host) {
    host = host || document.getElementById('sampleHost');
    if (!host) return;
    var got = chartNow();
    if (!got) {
      host.innerHTML = '<div class="note-box">맛보기 해석을 계산하지 못했습니다. ' +
        '브라우저를 한 번 새로 고치시고, 계속 이러면 <a href="chart.html#birth">출생 정보</a>를 다시 넣어 주세요.</div>';
      return;
    }
    var ch = got.chart, pos = ch.positions || [];
    var sun = byKey(pos, 'sun') || pos[0];
    var moon = byKey(pos, 'moon') || pos[1];
    var asc = ch.angles && ch.angles.asc ? ch.angles.asc : null;
    var hasTime = !!(ch.timeKnown && asc);
    var sunH = sun && sun.house ? sun.house + '하우스' : '';
    var moonH = moon && moon.house ? moon.house + '하우스' : '';
    /* 행성 자리의 별자리 이름 — 본문에서 그 문장을 골라내는 데 씁니다 */
    function signName(pos) {
      if (!pos) return '';
      if (pos.signKo) return pos.signKo;
      var t = String(pos.text || '').split(' ');
      return t.length > 1 ? t[t.length - 1] : '';
    }
    var sunSignKo = signName(sun);

    host.innerHTML =
      '<div class="smp">' +
      '<p class="smp-stamp"><span class="smp-flag">무료</span>' + esc(got.stamp || '') +
      (got.live ? '' : ' <span class="smp-demo">맛보기 기본값</span>') + '</p>' +
      '<div class="smp-body" id="smpBody"></div>' +
      (got.live ? '' :
        '<p class="notesmp">아직 내 생년월일이 없어서 맛보기 기본값으로 계산했어요. ' +
        '<a href="chart.html#birth">내 생년월일 넣기</a> — 넣고 오시면 이 자리가 내 값으로 바뀝니다.</p>') +
      '<p class="smp-edge"><b>여기까지는 무료입니다.</b> 차트 계산과 이 문장들까지가 무료이고, ' +
      '이어지는 행성 10 · 하우스 12 · 각도 · 노드의 전체 해설은 「차트 + PDF 인쇄본」 9,900원 한 편에 들어 있습니다.</p>' +
      '</div>';

    var body = document.getElementById('smpBody');

    /* 1) 데이터가 오면 그 차트의 문장으로 채웁니다 */
    function draw(data) {
      var sunPiece = pieceOf(data, 'sun', sun && sun.sign);
      var moonPiece = pieceOf(data, 'moon', moon && moon.sign);
      var ascPiece = hasTime ? pieceOf(data, 'ascendant', asc.sign) : null;
      var out = '';

      /* 태양 — 3문장 */
      out += article('一', '태양', roleOf(data, 'sun') || '정체성과 의지의 중심',
        (sun ? sun.text : '') + (sunH ? ' · ' + sunH : '') + (sun && sun.retrograde ? ' · 역행' : ''),
        sunPiece,
        sunPiece
          ? [sunPiece.lead, sunPiece.why, sentenceAbout(sunPiece.body, sunSignKo) || '']
          : [plainLine('태양', sun, sunH)]);

      /* 달 — 1문장 */
      out += article('二', '달', roleOf(data, 'moon') || '감정과 반응의 자리',
        (moon ? moon.text : '') + (moonH ? ' · ' + moonH : '') + (moon && moon.retrograde ? ' · 역행' : ''),
        moonPiece,
        moonPiece
          ? [moonPiece.lead]
          : [plainLine('달', moon, moonH)]);

      /* 상승궁 — 1문장 (시각을 모르면 비웠다고 적습니다) */
      if (hasTime) {
        out += article('三', '상승궁', roleOf(data, 'ascendant') || '첫인상의 문',
          asc.text, ascPiece,
          ascPiece ? [ascPiece.lead] : [plainLine('상승궁', asc, '')]);
      } else {
        out += '<article class="smp-piece"><div class="smp-hd"><span class="smp-n">三</span><b>상승궁</b>' +
          '<span class="smp-role">첫인상의 문</span></div>' +
          '<p class="sun-bd">태어난 시각을 몰라 상승궁과 하우스는 비워 두었어요. 태양·달·행성은 그날 정오(12:00, 출생지 기준) 자리로 계산했습니다. ' +
          '<a href="chart.html#birth">태어난 시각을 넣으면</a> 이 자리까지 열립니다.</p></article>';
      }

      /* 각도 — 가장 좁은 것 하나 (2~3개 중 첫 번째) */
      var asp = (window.TRCHART && window.TRCHART.aspectsOf) ? window.TRCHART.aspectsOf(pos) : [];
      if (asp && asp.length && window.ASPECTS) {
        var a = asp[0], meta = null;
        for (var i = 0; i < window.ASPECTS.aspects.length; i++) {
          if (window.ASPECTS.aspects[i].key === a.key) meta = window.ASPECTS.aspects[i];
        }
        if (meta) {
          out += '<article class="smp-piece"><div class="smp-hd"><span class="smp-n">四</span><b>가장 좁은 각도</b>' +
            '<span class="smp-role">' + esc(meta.ko) + ' ' + meta.deg + '° · 오브 ' + a.orb + '°</span></div>' +
            '<p class="smp-pos">' + esc(a.a.ko + ' · ' + a.b.ko) + ' — ' + esc(a.a.text + ' / ' + a.b.text) + '</p>' +
            '<p class="sun-bd ip-lead">' + esc(a.a.ko + '과 ' + a.b.ko + '이 ' + meta.ko + '(' + meta.deg + '°)으로 만납니다. ' + meta.relation) + '</p>' +
            '</article>';
        }
      }

      body.innerHTML = out;
    }

    /* 2) 해설 데이터 로드 — 실패해도 계산 값만으로 그립니다 */
    if (window.TRINTERP && window.TRINTERP.ready) {
      window.TRINTERP.ready().then(function (data) {
        draw(data || null);
      });
    } else {
      draw(null);
    }
  }

  window.TRSAMPLE = { render: render, chart: chartNow, firstSentence: firstSentence };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { render(); });
  } else {
    render();
  }
})();
