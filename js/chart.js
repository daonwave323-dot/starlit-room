/* 별빛 서재 · 출생차트 계산 연결
   - _engine/astro.js (VSOP87D + ELP2000/82 + 플라시두스) 를 화면이 쓰는 모양으로 정리합니다.
   - 출생 정보가 있으면 실제 계산, 없으면 예시 차트(T.example). 예시일 때만 '예시 값' 꼬리표를 붙입니다.
   - 브라우저 안에서만 계산합니다. 서버로 보내지 않습니다.
*/
(function () {
  'use strict';
  var TR = window.TR;
  if (!TR) return;

  var SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
  var SIGN_KO = {
    aries: '양자리', taurus: '황소자리', gemini: '쌍둥이자리', cancer: '게자리', leo: '사자자리', virgo: '처녀자리',
    libra: '천칭자리', scorpio: '전갈자리', sagittarius: '사수자리', capricorn: '염소자리', aquarius: '물병자리', pisces: '물고기자리'
  };
  var BASIS = '플라시두스 · 트로피컬 · VSOP87/ELP2000';
  var DEFS = [[0, 'conjunction'], [60, 'sextile'], [90, 'square'], [120, 'trine'], [180, 'opposition']];
  /* _engine/astro.js 의 DEFAULT_ORBS 와 같은 값 — [태양·달, 그 외] */
  var ORB = { conjunction: [8, 6], sextile: [5, 4], square: [6, 5], trine: [7, 6], opposition: [8, 6] };
  var cache = null;

  function signKo(id) {
    var t = (window.TARARIN && window.TARARIN.signs) || [];
    for (var i = 0; i < t.length; i++) if (t[i].id === id) return t[i].ko;
    return SIGN_KO[id] || '';
  }
  function norm(lon) { lon = lon % 360; return lon < 0 ? lon + 360 : lon; }
  function posText(lon) {
    lon = norm(lon);
    var i = Math.floor(lon / 30), d = lon - i * 30;
    var deg = Math.floor(d), min = Math.round((d - deg) * 60);
    if (min === 60) { min = 0; deg += 1; }
    if (deg === 30) { deg = 0; i = (i + 1) % 12; }
    return deg + '°' + TR.pad(min) + "' " + signKo(SIGNS[i]);
  }

  /* ---------- 출생지 ---------- */
  function cities() { return (window.Astro && window.Astro.CITIES) || []; }
  function cityLabel(c) {
    if (!c) return '';
    return c.ko + (c.country && c.country !== '대한민국' ? ' · ' + c.country : '');
  }
  function keyFromKo(ko) {
    if (!ko) return '';
    var list = cities();
    for (var i = 0; i < list.length; i++) if (list[i].ko === ko || list[i].key === ko) return list[i].key;
    if (ko === '해외') return 'seoul';   /* 옛 입력값: '해외 (서울 기준)' */
    return '';
  }
  function cityKo(key) {
    var list = cities();
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i].ko;
    return '';
  }

  /* ---------- 저장된 출생 정보 → 엔진 입력 ---------- */
  function inputOf(b) {
    var inp = { y: +b.y, m: +b.m, d: +b.d };
    if (b.unknown || b.h === null || b.h === undefined || b.h === '') {
      inp.timeKnown = false;
    } else {
      inp.h = +b.h || 0; inp.mi = +b.mi || 0;
    }
    if (b.lat !== null && b.lat !== undefined && b.lon !== null && b.lon !== undefined &&
        isFinite(+b.lat) && isFinite(+b.lon)) {
      inp.lat = +b.lat; inp.lon = +b.lon;
      if (typeof b.zone === 'string' && b.zone) inp.zone = b.zone;
      else if (b.zoneMinutes !== null && b.zoneMinutes !== undefined) inp.zone = { utcOffsetMinutes: +b.zoneMinutes };
    } else {
      var key = b.cityKey || keyFromKo(b.city) || 'seoul';
      inp.city = key;
    }
    return inp;
  }

  /* ---------- 모양 맞추기 ---------- */
  function glyphOf(key, fallback) {
    var list = (window.ASPECTS && window.ASPECTS.planets) || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i].glyph;
    return fallback || '';
  }
  function posObj(p) {
    var lon = norm(p.lon);
    return {
      key: p.key, g: glyphOf(p.key, p.symbol), ko: p.ko,
      sign: p.sign || SIGNS[Math.floor(lon / 30)],
      deg: p.deg !== undefined ? p.deg : Math.floor(lon % 30),
      min: p.min !== undefined ? p.min : Math.round(((lon % 30) - Math.floor(lon % 30)) * 60),
      text: p.text || posText(lon),
      lon: lon,
      house: (p.house === undefined ? null : p.house),
      retrograde: !!p.retrograde,
      dist: p.dist
    };
  }
  function aspectsOf(pos) {
    var out = [];
    for (var i = 0; i < pos.length; i++) {
      for (var j = i + 1; j < pos.length; j++) {
        var d = Math.abs(pos[i].lon - pos[j].lon);
        if (d > 180) d = 360 - d;
        var lum = (pos[i].key === 'sun' || pos[i].key === 'moon' || pos[j].key === 'sun' || pos[j].key === 'moon');
        for (var k = 0; k < DEFS.length; k++) {
          var lim = ORB[DEFS[k][1]][lum ? 0 : 1];
          var diff = Math.abs(d - DEFS[k][0]);
          if (diff <= lim) {
            out.push({ a: pos[i], b: pos[j], key: DEFS[k][1], angle: DEFS[k][0], orb: +diff.toFixed(1), exact: +d.toFixed(1) });
            break;
          }
        }
      }
    }
    return out.sort(function (x, y) { return x.orb - y.orb; });
  }
  function stampOf(b, cityName, unmapped) {
    if (!b) return '';
    var head = b.y + '. ' + TR.pad(b.m) + '. ' + TR.pad(b.d) + '.';
    var time = (b.unknown || b.h === null || b.h === undefined) ? '시각 모름' : TR.pad(b.h) + ':' + TR.pad(b.mi);
    var where = cityName || (b.lat !== null && b.lat !== undefined ? '직접 입력한 좌표' : '');
    return head + ' ' + time + (where ? ' · ' + where : '') + (unmapped ? ' (좌표 미확인 · 서울 기준)' : '');
  }

  /* ---------- 실제 계산 ---------- */
  function computeLive() {
    var b = TR.read(TR.KEY.birth, null);
    if (!b || !b.y || !window.Astro) return null;
    var sig = JSON.stringify(b);
    if (cache && cache.sig === sig) return cache.out;
    var c;
    try { c = window.Astro.computeChart(inputOf(b)); } catch (e) { return null; }
    if (!c || c.ok === false) return null;

    var pos = c.planets.map(posObj);
    var hasTime = c.timeKnown !== false && !!c.angles;
    var noon = hasTime ? false : true;   // 시각 미상 → 엔진이 정오(12:00)로 계산
    var hasGeo = b.lat !== null && b.lat !== undefined && b.lon !== null && b.lon !== undefined;
    var key = hasGeo ? '' : (b.cityKey || keyFromKo(b.city) || '');
    var unmapped = !hasGeo && !key && !!b.city;
    var cityName = b.city === '해외' ? '서울' : b.city;
    var warn = c.warnings || [];
    var warnNote = '';
    if (warn.indexOf('nonexistent_local_time') >= 0) warnNote = ' · 그 시각은 서머타임이 시작돼 없어서 직전 시각으로 계산';
    else if (warn.indexOf('placidus_undefined') >= 0) warnNote = ' · 위도가 극권이라 하우스를 나누지 못함';
    else if (warn.indexOf('pluto_extrapolated') >= 0) warnNote = ' · 명왕성은 지원 범위 밖이라 외삽';
    else if (warn.indexOf('out_of_vsop_range') >= 0) warnNote = ' · 지원 연도 밖이라 행성 정확도가 낮음';
    var out = {
      mode: 'live', live: true, birth: b, timeKnown: hasTime, noon: noon,
      positions: pos,
      angles: c.angles ? {
        asc: posObj(c.angles.asc), mc: posObj(c.angles.mc),
        dsc: posObj(c.angles.dsc), ic: posObj(c.angles.ic),
        ramc: c.angles.ramc
      } : null,
      houses: c.houses ? c.houses.map(function (h) {
        return { n: h.n, cusp: norm(h.cusp), sign: h.sign, signKo: h.signKo || signKo(h.sign), deg: h.deg, min: h.min, text: h.text || posText(h.cusp) };
      }) : null,
      node: c.node ? {
        lon: norm(c.node.lon), sign: c.node.sign, signKo: c.node.signKo || signKo(c.node.sign),
        deg: c.node.deg, min: c.node.min, text: c.node.text || posText(c.node.lon),
        ko: c.node.ko || '달의 노드(트루)',
        house: c.node.house === undefined ? null : c.node.house, retrograde: !!c.node.retrograde
      } : null,
      aspects: aspectsOf(pos),
      basis: BASIS,
      engine: (c.meta && c.meta.engine) || 'tararin-astro',
      warnings: warn,
      stamp: stampOf(b, cityName, unmapped) + ' — 실제 계산' +
        (noon ? ' · 시각을 몰라 정오(12:00) 기준' : '') + warnNote,
      birthInfo: c.birth
    };
    cache = { sig: sig, out: out };
    return out;
  }

  /* ---------- 예시 차트(출생 정보가 없을 때) ---------- */
  function exampleChart() {
    var ex = (window.TARARIN && window.TARARIN.example) || null;
    if (!ex || !ex.planets) return null;
    var pos = ex.planets.map(function (p, i) {
      var lon = norm(SIGNS.indexOf(p.sign) * 30 + p.deg);
      var key = '';
      var list = (window.ASPECTS && window.ASPECTS.planets) || [];
      for (var k = 0; k < list.length; k++) if (list[k].ko === p.ko) key = list[k].key;
      return {
        key: key, g: p.g, ko: p.ko, sign: p.sign, deg: p.deg, min: 0, text: posText(lon),
        lon: lon, house: null, retrograde: false, example: true, i: i
      };
    });
    var ascLon = norm(SIGNS.indexOf(ex.rising.sign) * 30 + ex.rising.deg);
    var asc = posObj({ key: 'asc', ko: '상승궁', symbol: 'ASC', lon: ascLon });
    var mc = posObj({ key: 'mc', ko: '천정(MC)', symbol: 'MC', lon: norm(ascLon + 270) });
    var houses = [];
    for (var h = 0; h < 12; h++) {
      var cusp = norm(ascLon + h * 30);
      houses.push({ n: h + 1, cusp: cusp, sign: SIGNS[Math.floor(cusp / 30)], signKo: signKo(SIGNS[Math.floor(cusp / 30)]), deg: Math.floor(cusp % 30), min: Math.round(((cusp % 30) - Math.floor(cusp % 30)) * 60), text: posText(cusp) });
    }
    var nodeLon = norm(SIGNS.indexOf('scorpio') * 30 + 12);
    return {
      mode: 'example', live: false, birth: null, timeKnown: true,
      positions: pos,
      angles: { asc: asc, mc: mc, dsc: posObj({ key: 'dsc', ko: '하강궁', symbol: 'DSC', lon: norm(ascLon + 180) }), ic: posObj({ key: 'ic', ko: '천저(IC)', symbol: 'IC', lon: norm(ascLon + 90) }) },
      houses: houses,
      node: { lon: nodeLon, sign: 'scorpio', signKo: signKo('scorpio'), deg: 12, min: 0, text: posText(nodeLon), house: null, retrograde: true },
      aspects: aspectsOf(pos),
      basis: BASIS,
      engine: 'example',
      warnings: [],
      stamp: ex.label || '예시 차트',
      birthInfo: null
    };
  }

  function get() {
    var live = computeLive();
    if (live) return live;
    return exampleChart();
  }

  /* ---------- 해설 미리보기 문단 (미리보기 화면의 흐린 글) ---------- */
  function previewParagraph(ch) {
    ch = ch || get();
    if (!ch || !ch.live) return '';
    var sun = ch.positions[0], moon = ch.positions[1];
    var out = [];
    if (ch.timeKnown && ch.houses) {
      var cnt = {}, best = 1, bestN = -1;
      ch.positions.forEach(function (p) { if (p.house) cnt[p.house] = (cnt[p.house] || 0) + 1; });
      for (var n = 1; n <= 12; n++) if ((cnt[n] || 0) > bestN) { bestN = cnt[n] || 0; best = n; }
      var hs = ch.houses[best - 1];
      var names = ch.positions.filter(function (p) { return p.house === best; }).map(function (p) { return p.ko; });
      var hk = (window.HOUSES && window.HOUSES.houses[best - 1]) ? window.HOUSES.houses[best - 1].ko : '';
      if (bestN > 0) {
        out.push('이 차트에서 행성이 가장 많이 모인 곳은 ' + best + '하우스(' + hs.text + ', ' + hk + ')입니다. ' +
          names.join(' · ') + '이 이 자리에 있어, 이 영역이 하루의 순서를 정하는 자리가 됩니다.');
      } else {
        out.push('이 차트에서 가장 눈에 띄는 곳은 ' + best + '하우스(' + hs.text + ')입니다.');
      }
      out.push('겉으로 보이는 인상은 상승궁 ' + ch.angles.asc.text + '이고, 중심(태양)은 ' + sun.text +
        ', 감정(달)은 ' + moon.text + '에 있습니다.');
      out.push('세 자리의 원소가 ' + [signElement(sun.sign), signElement(moon.sign), signElement(ch.angles.asc.sign)].join(' · ') +
        '로 놓여 있어, 같은 상황에서도 반응이 나오는 순서가 다릅니다.');
    } else {
      out.push('출생 시각을 몰라 정오(12:00, 출생지 기준) 차트로 계산했습니다. 상승궁과 하우스는 열지 않았습니다. 중심(태양)은 ' + sun.text +
        ', 감정(달)은 ' + moon.text + '에 있고, 행성 열 개의 자리는 시각 없이도 계산됩니다.');
      out.push('태양과 달의 원소는 ' + signElement(sun.sign) + ' · ' + signElement(moon.sign) +
        '입니다. 달은 하루에 12~15도 움직여 하루 안에 별자리가 바뀔 수 있으니, 태어난 시각을 아시면 그때 다시 계산합니다.');
    }
    return out.join(' ');
  }
  function signElement(id) {
    var t = (window.TARARIN && window.TARARIN.signs) || [];
    for (var i = 0; i < t.length; i++) if (t[i].id === id) return t[i].el;
    return '';
  }

  window.TRCHART = {
    get: get, live: computeLive, example: exampleChart,
    inputOf: inputOf, cities: cities, cityLabel: cityLabel, cityKo: cityKo, keyFromKo: keyFromKo,
    posText: posText, signKo: signKo, aspectsOf: aspectsOf, preview: previewParagraph,
    BASIS: BASIS, SIGN_KO: SIGN_KO
  };
})();
