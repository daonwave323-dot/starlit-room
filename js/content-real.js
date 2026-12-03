/* 별빛 서재 · 실제 원고 연결 (2026-12-02)
   data/content/real.js 에 실린 원고(JSON)를 화면 조각으로 바꿔 CONTENT 위에 얹습니다.
   - 계산(행성·각도)은 엔진이, 문장은 원고가 맡습니다. 원고가 없으면 원래 문장 그대로.
   - 원고 파일은 읽기 전용입니다. 필드가 안 맞는 자리는 화면에서 흡수했습니다(보고서 참조). */
(function () {
  'use strict';
  var R = window.REAL, C = window.CONTENT, S = window.SL;
  if (!R || !C || !S) return;

  /* ---------- 원고 색인 ---------- */
  var ZOD = {}, BR = {}, BAIT = {}, TAR = {}, TOP = {};
  (R.zodiac.signs || []).forEach(function (s) { ZOD[s.id] = s; });
  (R.branch.branches || []).forEach(function (b) { BR[b.id] = b; });
  (R.bait.signs || []).forEach(function (s) { BAIT[s.id] = s; });
  (R.tarot.cards || []).forEach(function (c) { TAR[c.id] = c; TAR['minor_' + c.id] = c; });
  (R.topics.signs || {}) && Object.keys(R.topics.signs).forEach(function (k) { TOP[k] = R.topics.signs[k]; });

  var PLANET_KO = { sun: '태양', moon: '달', mercury: '수성', venus: '금성', mars: '화성',
    jupiter: '목성', saturn: '토성', uranus: '천왕성', neptune: '해왕성', pluto: '명왕성' };
  var BRANCH_IDS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'rooster', 'dog', 'pig'];
  var ELEM_ORDER = ['불', '흙', '공기', '물'];
  var WD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  function esc(t) { return S.esc(t == null ? '' : String(t)); }
  function p(t) { return '<p class="p">' + esc(t) + '</p>'; }
  function card(html, cls) { return '<div class="' + (cls || 'card') + '">' + html + '</div>'; }
  function sec(title, html, num) {
    return '<section class="real-sec"><h2>' + (num ? '<i>' + num + '</i>' : '') + title + '</h2>' + html + '</section>';
  }
  function rows(list) { return '<div class="rows">' + list.join('') + '</div>'; }
  function row(g, nm, tx) {
    return '<div class="row"><span class="g">' + esc(g) + '</span><span class="nm">' + esc(nm) + '</span>' +
      '<span class="tx">' + esc(tx) + '</span></div>';
  }

  /* ---------- 오늘 날짜 계산 ---------- */
  function nowDay() { var n = S.kstNow(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function doy() { var n = S.kstNow(); return Math.floor((nowDay() - new Date(n.getFullYear(), 0, 1)) / 86400000) + 1; }
  function weekdayKey() { return WD[S.kstNow().getDay()]; }
  var PHASE_KO = { new: '삭', waxing_crescent: '초승달', first_quarter: '상현', waxing_gibbous: '차오르는 달',
    full: '보름', waning_gibbous: '기우는 달', last_quarter: '하현', waning_crescent: '그믐달' };
  function phaseKey() {
    var n = S.kstNow();
    var jd = S.jdAt(n.getFullYear(), n.getMonth() + 1, n.getDate(), 12);
    var a = S.norm(S.posAt('moon', jd).lon - S.posAt('sun', jd).lon);
    return ['new', 'waxing_crescent', 'first_quarter', 'waxing_gibbous',
      'full', 'waning_gibbous', 'last_quarter', 'waning_crescent'][Math.floor(a / 45) % 8];
  }
  function phaseKo() { return PHASE_KO[phaseKey()] || ''; }
  function sunSign(ctx) { return (ctx && ctx.chart && ctx.chart.planets && ctx.chart.planets[0]) ? ctx.chart.planets[0].sign : 'aries'; }
  function branchId(b) { if (!b || !b.y) return null; return BRANCH_IDS[(((+b.y) - 4) % 12 + 12) % 12]; }
  function dateText() {
    var n = S.kstNow();
    return n.getFullYear() + '. ' + S.pad(n.getMonth() + 1) + '. ' + S.pad(n.getDate()) + '. ' + '일월화수목금토'[n.getDay()];
  }

  /* ---------- 온도 게이지 ---------- */
  function bandOf(score, bands) {
    var list = bands || (R.zodiac.visual && R.zodiac.visual.bands) || [];
    for (var i = 0; i < list.length; i++) if (score >= list[i].min) return list[i];
    return list[list.length - 1] || { label: '', line: '' };
  }
  function gauge(score, band, caption) {
    var v = Math.max(0, Math.min(100, score));
    return '<div class="gauge">' +
      '<div class="g-top"><span class="g-k">' + esc(caption || '오늘 온도') + '</span>' +
      '<span class="g-v">' + v + '<i>°</i></span></div>' +
      '<div class="g-bar"><span style="width:' + v + '%"></span></div>' +
      '<div class="g-scale"><span>35</span><span>55</span><span>70</span><span>85</span><span>97</span></div>' +
      '<p class="g-band">' + esc(band ? band.label : '') + '</p></div>';
  }
  function todayScore(signId) {
    var z = ZOD[signId] || ZOD.aries;
    if (!z) return null;
    var v = z.days[(doy() - 1) % 3] || z.days[0];
    var rule = (R.zodiac && R.zodiac.score_rule) || {};
    var moonAdd = (rule.moon_phase_adj && rule.moon_phase_adj[phaseKey()]) || 0;
    var dayAdd = (rule.weekday_adj && rule.weekday_adj[weekdayKey()]) || 0;
    var score = Math.max(35, Math.min(97, v.score + moonAdd + dayAdd));
    return { sign: z, day: v, base: v.score, moonAdd: moonAdd, dayAdd: dayAdd, score: score, band: bandOf(score) };
  }
  function branchToday(id) {
    var b = BR[id];
    if (!b) return null;
    var d = b.days[(doy() - 1) % 2] || b.days[0];
    return { branch: b, day: d };
  }


  /* ---------- 수호 — 오늘의 수호석 · 수호 카드 (부적 자리) ---------- */
  var STONES = {
    aries: ['다이아몬드', '철'], taurus: ['에메랄드', '구리'], gemini: ['진주', '수은'],
    cancer: ['문스톤', '은'], leo: ['페리도트', '금'], virgo: ['사파이어', '수은'],
    libra: ['오팔', '구리'], scorpio: ['토파즈', '철'], sagittarius: ['터키석', '주석'],
    capricorn: ['가넷', '납'], aquarius: ['자수정', '백금'], pisces: ['아쿠아마린', '주석']
  };
  function pickCard(sid) {
    var list = window.TAROT78 || [];
    if (!list.length) return null;
    var key = S.dateKey(nowDay()) + '|' + sid;
    var h = 0;
    for (var i = 0; i < key.length; i++) { h = (h * 31 + key.charCodeAt(i)) >>> 0; }
    return list[h % list.length];
  }
  function guardHTML(ctx) {
    var sid = sunSign(ctx), st = STONES[sid] || STONES.aries;
    var c = pickCard(sid);
    var payload = c ? { type: 'tarot', kind: '오늘의 수호 카드', cards: [{ art: c.art, name: c.ko, pos: '수호' }],
      line: c.kw ? c.kw + '. ' + c.line : c.line, art: null } : null;
    return '<div class="card guard">' +
      '<p class="small" style="color:var(--gold-d);font-weight:700">오늘의 수호</p>' +
      '<div class="guard-row"><span class="guard-ic">◆</span><div><b>' + esc(st[0]) + '</b>' +
      '<span>' + esc((ZOD[sid] || {}).ko || '') + '의 수호석 · 행성 금속 ' + esc(st[1]) + '</span></div></div>' +
      (c ? '<div class="guard-row"><span class="guard-ic card"><img src="' + c.art + '" alt=""></span>' +
        '<div><b>수호 카드 — ' + esc(c.ko) + '</b><span>' + esc(c.kw || '') + '</span></div></div>' +
        '<button class="btn ghost sm" type="button" data-guard-share="' + encodeURIComponent(JSON.stringify(payload)) + '">수호 카드로 저장 · 공유</button>' : '') +
      '</div>';
  }

  /* ---------- 오늘의 한 문장 ---------- */
  function realTodayLine(out, ctx) {
    var sid = sunSign(ctx), sc = todayScore(sid);
    if (!sc) return;
    var br = branchId(ctx && ctx.birth);
    var bt = branchToday(br);
    var label = sc.sign.ko + (bt ? ' · ' + bt.branch.ko : '');
    out.free =
      card(gauge(sc.score, sc.band, '오늘 온도') +
        '<p class="real-line">' + esc(sc.day.line) + '</p>' +
        '<p class="real-meta">' + esc(label) + ' · ' + esc(dateText()) + ' · 달 ' + esc(sc.sign.element) + '</p>') +
      card(p(sc.day.general[0]) +
        '<p class="small" style="margin-top:8px">' + esc(sc.band.line) +
        (ctx && ctx.birth ? '' : ' 생일을 넣으면 내 별자리·띠로 다시 읽습니다.') + '</p>') + guardHTML(ctx);
    out.share = {
      type: 'today', kind: '오늘의 한 문장', line: sc.day.line,
      sub: sc.band.label + ' · ' + sc.score + '°', signLabel: label,
      temp: sc.score, date: dateText(), art: (ctx && ctx.birth && ctx.chart) ? null : 'assets/img/poses/wink.jpg'
    };
  }

  /* ---------- 오늘의 운세 상세 (2,900) ---------- */
  function realToday(out, ctx) {
    var sid = sunSign(ctx), sc = todayScore(sid);
    if (!sc) return;
    var z = sc.sign, el = z.element, day = sc.day;
    var rd = (R.readings.signs || {})[sid] || {};
    var brId = branchId(ctx && ctx.birth), bt = branchToday(brId);

    out.free = card(gauge(sc.score, sc.band, '오늘 온도') +
      '<p class="real-line">' + esc(day.line) + '</p>' +
      '<p class="real-meta">' + esc(z.ko) + (bt ? ' · ' + esc(bt.branch.ko) : '') + ' · ' + esc(dateText()) +
      ' · 달 ' + esc(phaseKo()) + '</p>') +
      card(p(day.general[0]) +
        '<p class="small" style="margin-top:8px">' + esc(rd.action || sc.band.line) + '</p>') + guardHTML(ctx);

    /* 잠금 4단 */
    var d1 = sec('오늘 온도의 구성',
      rows([
        row('변형', '별자리 3일 주기', '기본 ' + sc.base + '점'),
        row('달', phaseKo(), (sc.moonAdd >= 0 ? '+' : '') + sc.moonAdd + '점'),
        row('요일', weekdayKey(), (sc.dayAdd >= 0 ? '+' : '') + sc.dayAdd + '점')
      ]) + '<p class="p" style="margin-top:10px">세 값을 더해 <b>' + sc.score + '°</b>, ' + esc(sc.band.label) + '입니다. ' +
      esc(sc.band.line) + '</p>', '①');

    var hours = ((R.zodiac.hours_by_element || {})[el] || []).map(function (h) {
      return row(h.slot, h.do, h.line + ' (피할 것 — ' + h.avoid + ')');
    });
    var week = ((R.zodiac.week_table || [])).map(function (w) {
      var tone = ((R.readings.weekday_tone || {})[w.key]) || '';
      return row(w.day, w.focus, tone);
    });
    var d2 = sec('하루 세 박자 · 이레 표',
      '<p class="small">' + esc(el) + '의 별에게 오는 세 구간입니다.</p>' + rows(hours) +
      '<p class="small" style="margin-top:14px">이번 주 — 요일마다 할 하나</p>' + rows(week), '②');

    var cautions = ((R.zodiac.cautions || []).slice(0, 3)).map(function (c) {
      return row(c.when, c.what, c.how);
    });
    if (rd.caution && rd.caution[0]) cautions.push(row('오늘', '조심할 한 가지', rd.caution[0]));
    var d3 = sec('주의할 때와 대응법', rows(cautions), '③');

    var qa = (R.zodiac.qa && R.zodiac.qa.by_element && R.zodiac.qa.by_element[el]) || [];
    var qs = (R.zodiac.qa && R.zodiac.qa.questions) || [];
    var d4 = sec('질문 세 개',
      qs.map(function (q, i) {
        return '<div class="qa"><p class="q">' + esc(q) + '</p><p class="a">' + esc(qa[i] || '') + '</p></div>';
      }).join('') +
      (rd.caution && rd.caution[1] ? '<p class="small" style="margin-top:10px">' + esc(rd.caution[1]) + '</p>' : ''), '④');

    out.full = d1 + d2 + d3 + d4;
    out.share = {
      type: 'today', kind: '오늘의 운세', line: day.line,
      sub: sc.band.label + ' · ' + sc.score + '°',
      signLabel: z.ko + (bt ? ' · ' + bt.branch.ko : ''), temp: sc.score, date: dateText(),
      art: null
    };
  }

  /* ---------- 별자리 해설 ---------- */
  function realSign(out, ctx, pick) {
    var mine = (ctx && ctx.chart && ctx.chart.planets) ? ctx.chart.planets[0].sign : null;
    var sid = pick || mine || 'aries';
    var b = BAIT[sid], z = ZOD[sid];
    if (!b) return;
    var chips = S.SIGNS.map(function (id) {
      var x = S.signOf(id);
      return '<button type="button" data-sign="' + id + '" class="signchip' + (id === sid ? ' on' : '') + '">' +
        x.ko.replace('자리', '') + '</button>';
    }).join('');
    var m = (R.bait.match && R.bait.match.by_sign && R.bait.match.by_sign[sid]) || { best: [], hard: [] };
    var rules = (R.bait.match && R.bait.match.rules) || {};
    function cell(x, cls) {
      return '<div class="mcell ' + cls + '"><b>' + esc(x.ko) + '</b><span>' + esc(rules[x.rule] || '') + '</span></div>';
    }
    var table = '<div class="matchtable"><div class="mcol"><p class="mk">잘 맞는 셋</p>' +
      (m.best || []).map(function (x) { return cell(x, 'good'); }).join('') + '</div>' +
      '<div class="mcol"><p class="mk hard">부딪히는 셋</p>' +
      (m.hard || []).map(function (x) { return cell(x, 'hard'); }).join('') + '</div></div>';

    out.free =
      '<div class="signchips">' + chips + '</div>' +
      '<div class="oneline" style="margin-top:12px"><p class="k">' + esc(b.ko || z.ko) + ' · ' + esc(b.dates || '') + '</p>' +
      '<p class="t">' + esc(b.one_line) + '</p>' +
      '<p class="s">' + esc(b.element) + ' · ' + esc(b.keyword) + '</p></div>' +
      card('<div class="kv">' + (b.strengths || []).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' +
        '<p class="p" style="margin-top:10px">' + esc(b.watch) + '</p>') +
      card('<p class="small" style="color:var(--gold-d);font-weight:700">' + esc((R.bait.visual && R.bait.visual.ko) || '잘 맞는 셋 · 부딪히는 셋') + '</p>' + table +
        '<p class="small" style="margin-top:8px">' + esc((R.bait.match && R.bait.match.frame) || '') + '</p>');

    /* 잠금 — 규칙 근거 + 계산된 심화(성격·일·돈·올해 남은 달) */
    var basis = Object.keys(rules).slice(0, 6).map(function (k) { return row('·', k, rules[k]); }).join('');
    var extra = sec('표에 쓰인 규칙의 근거', '<div class="rows">' + basis + '</div>', '①');
    out.full = (extra || '') + (out.full || '');
    out.share = {
      type: 'sign', kind: '별자리', name: b.ko, line: b.one_line, sub: b.keyword + ' · ' + b.element,
      good: (m.best || []).map(function (x) { return x.ko; }), art: null
    };
  }

  /* ---------- 타로 원고 병합 ---------- */
  (window.TAROT78 || []).forEach(function (c) {
    var t = TAR[c.id];
    if (!t) return;
    c.upright = t.upright; c.reversed = t.reversed; c.love = t.love; c.career = t.career; c.focus = t.focus;
    ['concl', 'concl_rev', 'money', 'action', 'caution', 'pos', 'kw', 'en'].forEach(function (k) {
      if (t[k] !== undefined) c[k] = t[k];
    });
    if (t.upright && t.upright.length) c.daily = t.upright;
  });

  /* ---------- 궁합 프리미엄 ---------- */
  var G = R.gunghap || {};
  function ptOf(ch, k) {
    if (!ch || !ch.planets) return null;
    for (var i = 0; i < ch.planets.length; i++) if (ch.planets[i].key === k) return ch.planets[i];
    return null;
  }
  function aspBase(k) { return ((G.radar && G.radar.scoring && G.radar.scoring.aspect_base) || {})[k] || 45; }
  function orbBonus(o) {
    var t = ((G.radar && G.radar.scoring && G.radar.scoring.orb_bonus) || []);
    for (var i = 0; i < t.length; i++) if (o <= t[i].max) return t[i].add;
    return 0;
  }
  function elemBonus(e1, e2) {
    if (e1 === e2) return 6;
    var pair = {};
    pair[[e1, e2].sort().join('')] = 1;
    if ((e1 === '불' && e2 === '공기') || (e1 === '공기' && e2 === '불') ||
      (e1 === '흙' && e2 === '물') || (e1 === '물' && e2 === '흙')) return 4;
    if ((e1 === '불' && e2 === '물') || (e1 === '물' && e2 === '불') ||
      (e1 === '흙' && e2 === '공기') || (e1 === '공기' && e2 === '흙')) return -4;
    return -1;
  }
  function pairScore(cA, cB, kA, kB) {
    var a = ptOf(cA, kA), b = ptOf(cB, kB);
    if (!a || !b) return null;
    var lum = (kA === 'sun' || kA === 'moon' || kB === 'sun' || kB === 'moon');
    var asp = S.aspectBetween(a.lon, b.lon, lum);
    var e1 = S.ELEM[a.sign] || '', e2 = S.ELEM[b.sign] || '';
    var eb = elemBonus(e1, e2);
    var base = asp ? aspBase(asp.key) : 45;
    var ob = asp ? orbBonus(asp.orb) : 0;
    return {
      key: asp ? asp.key : 'none', ko: asp ? asp.ko : '각도 없음', orb: asp ? asp.orb : null,
      a: a, b: b, e1: e1, e2: e2, bonus: eb, score: Math.max(30, Math.min(98, base + ob + eb)),
      basis: (PLANET_KO[kA] || kA) + (asp ? ' ' + asp.ko + ' ' + asp.orb.toFixed(0) + '°' : ' 각도 없음') +
        ' · ' + e1 + '-' + e2 + ' ' + (eb >= 0 ? '+' : '') + eb
    };
  }
  function axisTable(cA, cB) {
    var axes = (G.radar && G.radar.axes) || [];
    return axes.map(function (ax) {
      var ps = (ax.pairs || []).map(function (pr) { return pairScore(cA, cB, pr[0], pr[1]); })
        .filter(Boolean).sort(function (x, y) { return y.score - x.score; });
      var near = ps[0], second = ps[1] || ps[0];
      var score = Math.round((near ? near.score * 0.6 : 45) + (second ? second.score * 0.4 : 45));
      score = Math.max(30, Math.min(98, score));
      return { ax: ax, score: score, near: near, second: second, band: bandOf(score, G.radar && G.radar.bands) };
    });
  }
  function todayAngle(cA, cB) {
    var n = S.kstNow();
    var jd = S.jdAt(n.getFullYear(), n.getMonth() + 1, n.getDate(), 12);
    var moon = S.posAt('moon', jd);
    var best = null;
    [ptOf(cA, 'venus'), ptOf(cB, 'venus')].forEach(function (v) {
      if (!v) return;
      var a = S.aspectBetween(moon.lon, v.lon, false);
      var sc = a ? Math.max(40, Math.min(97, aspBase(a.key) + orbBonus(a.orb))) : 45;
      if (!best || sc > best.score) best = { score: sc, ko: a ? a.ko : '각도 없음', orb: a ? a.orb : null };
    });
    var bands = (G.today && G.today.bands) || {};
    var order = ['high', 'mid', 'low', 'rub'];
    var band = bands.rub;
    for (var i = 0; i < order.length; i++) if (best && best.score >= (bands[order[i]] || {}).min) { band = bands[order[i]]; break; }
    var el = S.ELEM[moon.sign] || '';
    return { score: best ? best.score : 50, band: band || {}, aspect: best, moonEl: el,
      moonLine: ((G.today && G.today.moon_element) || {})[el] || '' };
  }
  function elementQaKey(e1, e2) {
    var qa = G.element_qa || {};
    var tries = [e1 + '-' + e2, e2 + '-' + e1];
    for (var i = 0; i < tries.length; i++) if (qa[tries[i]]) return qa[tries[i]];
    for (var k in qa) { if (k.split('-').indexOf(e1) >= 0 && k.split('-').indexOf(e2) >= 0) return qa[k]; }
    return null;
  }
  function bandKeyOf(label) {
    if (/아주 잘/.test(label)) return '잘 맞음';
    if (/편하게/.test(label)) return '무난';
    if (/맞춰/.test(label)) return '노력 필요';
    return '주의';
  }
  function realLove(out, ctx) {
    var me = ctx.birth, you = S.partner();
    if (!me || !you) return;                     /* 입력 폼 화면은 그대로 둡니다 */
    var cA = ctx.chart, cB = S.chartOf(you);
    if (!cA || !cB) return;
    var axes = axisTable(cA, cB);
    if (!axes.length) return;
    var avg = Math.round(axes.reduce(function (s, x) { return s + x.score; }, 0) / axes.length);
    var totalBand = bandOf(avg, G.radar && G.radar.bands);
    var today = todayAngle(cA, cB);
    var elA = S.ELEM[(ptOf(cA, 'sun') || {}).sign] || '불';
    var elB = S.ELEM[(ptOf(cB, 'sun') || {}).sign] || '공기';
    var nmA = me.name || '나', nmB = you.name || '상대';

    var axisRows = axes.map(function (x) {
      return '<div class="axisrow"><span class="an">' + esc(x.ax.ko) + '</span><span class="ab">' +
        '<i style="width:' + x.score + '%"></i></span><span class="av">' + x.score + '</span></div>';
    }).join('');

    out.free =
      '<div class="card" style="padding:10px 8px 4px">' + S.radarSVG(axes.map(function (x) { return x.score / 100; }), (nmA.slice(0, 1) + nmB.slice(0, 1)), axes.map(function (x) { return x.ax.ko; })) +
      '<p class="small" style="text-align:center;margin-top:2px">두 사람을 겹친 여섯 축 — 원고의 채점표로 계산했습니다</p></div>' +
      card('<p class="small" style="color:var(--gold-d);font-weight:700">' + esc(nmA) + ' ♥ ' + esc(nmB) + '</p>' +
        '<div class="axlist">' + axisRows + '</div>' +
        '<p class="p" style="margin-top:10px"><b>' + esc(totalBand.label) + '</b> — ' + esc(totalBand.line) + '</p>') +
      '<div class="oneline" style="margin-top:12px"><p class="k">오늘 두 사람</p>' +
      '<p class="t">' + esc(today.band.line || '') + '</p>' +
      '<p class="s">' + today.score + '° · ' + esc(today.moonLine) + '</p></div>';

    /* 잠금 4단 */
    var s1 = sec('축별 점수와 근거', axes.map(function (x) {
      return '<div class="axblock"><div class="axh"><b>' + esc(x.ax.ko) + '</b><span>' + x.score + ' · ' + esc(x.band.label) + '</span></div>' +
        '<p class="small">' + esc(x.ax.fn) + '</p>' +
        '<p class="small">근거 — ' + esc(x.near ? x.near.basis : '') + (x.second && x.second !== x.near ? ' / ' + esc(x.second.basis) : '') + '</p>' +
        '<p class="p">' + esc(x.band.line) + ' ' + esc(x.ax.why) + '</p></div>';
    }).join(''), '①');

    var months = (G.months || []).map(function (m) {
      return row(m.label, m.theme, m.temp + ' · 할 일 ' + m.do + ' / 피할 것 ' + m.avoid);
    });
    var qs = ['q1', 'q2', 'q3', 'q4'].map(function (k) {
      var q = (G.quarters || {})[k];
      return q ? '<h3 style="margin-top:14px">' + esc(q.label) + ' · ' + esc(q.title) + '</h3>' +
        (q.body || []).map(p).join('') : '';
    }).join('');
    var s2 = sec('앞으로 열두 달', rows(months) + qs, '②');

    var ck = bandKeyOf(totalBand.label);
    var caut = (((G.cautions || {})[ck]) || []).map(function (c) { return row(c.when, c.what, c.how); });
    var crises = [];
    axes.forEach(function (x) {
      ['square', 'opposition'].forEach(function (k) {
        var line = (((G.conflict_response || {})[x.ax.id]) || {})[k];
        if (line && x.near && x.near.key === k) crises.push(row(x.ax.ko, x.near.ko + ' ' + (x.near.orb ? x.near.orb.toFixed(0) + '°' : ''), line));
      });
    });
    var s3 = sec('주의할 때와 대응법',
      rows(caut) + (crises.length ? '<p class="small" style="margin-top:14px">부딪히는 각도에 대한 대응</p>' + rows(crises) : ''), '③');

    var qa = elementQaKey(elA, elB);
    var s4 = sec('질문 세 개', qa ? qa.map(function (x) {
      return '<div class="qa"><p class="q">' + esc(x.q) + '</p><p class="a">' + esc(x.a) + '</p></div>';
    }).join('') : '<p class="p">이 원소 조합의 답변 자리가 비어 있습니다.</p>', '④');

    /* 총운 — 두 사람의 결 (포스텔러 순서의 첫 자리) */
    var hi = axes.slice().sort(function (a, b) { return b.score - a.score; })[0];
    var lo = axes.slice().sort(function (a, b) { return a.score - b.score; })[0];
    var s0 = sec('총운 — 두 사람의 결',
      '<p class="p">두 사람을 겹쳐 계산한 여섯 축의 평균은 ' + avg + '점이고, ' + esc(totalBand.label) + ' 쪽입니다. ' +
      esc(totalBand.line) + ' 이 숫자는 관계의 성적표가 아니라, 어느 자리에서 힘이 붙고 어느 자리에서 힘이 빠지는지를 보여 주는 눈금이에요.</p>' +
      '<p class="p">가장 힘이 붙는 자리는 ' + esc(hi.ax.ko) + '(' + hi.score + '점, ' + esc(hi.band.label) + ')이고, ' +
      '가장 설명이 필요한 자리는 ' + esc(lo.ax.ko) + '(' + lo.score + '점, ' + esc(lo.band.label) + ')입니다. ' +
      '좋은 자리는 그냥 두어도 굴러가지만, 낮은 자리는 말로 확인하지 않으면 같은 곳에서 계속 부딪힙니다.</p>' +
      '<p class="p">두 사람의 태양 원소는 ' + esc(nmA) + ' 쪽이 ' + elA + ', ' + esc(nmB) + ' 쪽이 ' + elB + '입니다. ' +
      (elA === elB ? '같은 원소라 설명을 덜 해도 통하는 대신, 둘 다 같은 곳에서 막히면 함께 막힙니다.'
                   : '다른 원소라 서로에게 없는 것을 채워 주지만, 같은 말도 다르게 들립니다. 그래서 확인하는 문장이 이 관계에서는 특히 중요합니다.') +
      '</p>' +
      '<p class="p">오늘 두 사람의 온도는 ' + today.score + '도입니다. ' + esc(today.band.line || '') + ' ' +
      '오늘 하루의 숫자로 관계를 판단하지는 마세요. 다만 오늘 말을 꺼낼지 미룰지 정하는 기준으로는 쓸 수 있습니다.</p>', '·');

    var s5 = sec('총평 — 이 관계를 오래 쓰는 법',
      '<p class="p">이 관계의 답은 점수가 아니라 순서에 있습니다. 감정이 올라올 때 사실을 먼저 말하고, 감정은 그다음에 붙이세요. ' +
      '순서가 바뀌면 같은 내용도 싸움이 됩니다.</p>' +
      '<p class="p">' + esc(lo.ax.ko) + ' 자리는 두 사람이 다른 언어를 쓰는 곳입니다. 여기서는 맞히려 하지 말고 물어보세요. ' +
      '물어보는 횟수가 늘어날수록 이 자리의 점수는 올라갑니다. 점수는 운명이 아니라 습관으로 바뀌는 값이에요.</p>' +
      '<p class="p">마지막으로, 이 리포트를 두 사람이 함께 읽어 보세요. 한 사람만 읽으면 해석이 한쪽으로 기웁니다. ' +
      '같이 읽고 "이건 나 같은데" 하는 문장을 하나씩 고르면, 그게 두 사람에게 맞는 풀이입니다.</p>', '·');

    out.full = s0 + s1 + s2 + s3 + s4 + s5;
    out.share = {
      type: 'love', kind: '궁합', names: [nmA, nmB], line: totalBand.label, sub: totalBand.line,
      axes: axes.map(function (x) { return x.score / 100; }), score: avg, art: null
    };
  }

  /* ---------- 연애운 · 직장운 · 재물운 ---------- */
  var TOPICS = { romance: 'love', work: 'work', money: 'money' };
  function realTopic(kind, out, ctx) {
    var t = TOPICS[kind];
    if (!t) return;
    var sid = sunSign(ctx), row = TOP[sid];
    if (!row || !row[t]) return;
    var d = row[t];
    out.free = card('<p class="small" style="color:var(--gold-d);font-weight:700">' + esc(sid ? (ZOD[sid] || {}).ko : '') + ' · ' + esc(kind === 'romance' ? '연애운' : kind === 'work' ? '직장운' : '재물운') + '</p>' +
      '<p class="real-line">' + esc(d.line) + '</p>' + (d.free || []).map(p).join('')) + (out.free || '');
    out.full = (out.full || '') + sec('한 걸음 더', (d.deep || []).map(p).join('') +
      (d.action ? '<p class="p" style="margin-top:10px">오늘 할 한 가지 — ' + esc(d.action) + '</p>' : ''), '');
  }

  /* ---------- 2027 신년운세 ---------- */
  function realNewyear(out, ctx) {
    var sid = sunSign(ctx), z = (R.newyear.signs || []).filter(function (x) { return x.id === sid; })[0];
    if (!z) return;
    var brId = branchId(ctx && ctx.birth);
    var br = (R.newyear.branches || []).filter(function (x) { return x.id === brId; })[0];
    var el = (ZOD[sid] || {}).element || '불';
    var el2027 = '불';                                 /* 2027 정미년 — 화(火) */
    var bonus = (el === el2027) ? 12 : ((el === '공기' || el === '흙') ? 8 : -1);
    var score = Math.max(55, Math.min(92, 70 + bonus));

    out.free = card(gauge(score, bandOf(score, R.newyear.visual && R.newyear.visual.bands), '해 온도') +
      '<p class="real-line">' + esc(z.theme) + '</p>' +
      '<p class="real-meta">' + esc(z.ko) + (br ? ' · ' + esc(br.ko) : '') + ' · 2027</p>') +
      card((z.flow || []).slice(0, 2).map(p).join('') +
        '<p class="small" style="margin-top:8px">' + esc(z.good_month || '') + ' / ' + esc(z.watch_month || '') + '</p>');

    var s1 = sec('해 온도와 근거', rows([
      row('해', '2027 정미년', '화(火)의 해'),
      row('내 별', z.ko + ' · ' + el, bonus > 0 ? '+' + bonus : String(bonus)),
      row('띠', br ? br.ko : '—', br ? br.theme : '생일을 넣으면 함께 읽습니다')
    ]) + '<p class="p" style="margin-top:10px">실제 트랜짓 계산이 아니라 원소 관계로 낸 값입니다. 시기를 단정하지 않습니다.</p>', '①');

    var months = (R.newyear.months || []).map(function (m) {
      return row(m.label, m.theme, m.temp + ' · ' + m.do + ' / 피할 것 ' + m.avoid);
    });
    var s2 = sec('열두 달 흐름', rows(months) + (z.quarters || []).map(p).join(''), '②');

    var caut = (R.newyear.cautions || []).map(function (c) { return row(c.when, c.what, c.how); });
    var s3 = sec('주의할 때와 대응법', rows(caut) + '<p class="small" style="margin-top:10px">' + esc(z.watch_month || '') + '</p>', '③');

    var qa = ((R.newyear.qa && R.newyear.qa.by_element) || {})[el] || [];
    var qs = (R.newyear.qa && R.newyear.qa.questions) || [];
    var s4 = sec('질문 세 개', qs.map(function (q, i) {
      return '<div class="qa"><p class="q">' + esc(q) + '</p><p class="a">' + esc(qa[i] || '') + '</p></div>';
    }).join(''), '④');

    /* 총운 — 두 사람의 결 (포스텔러 순서의 첫 자리) */
    var hi = axes.slice().sort(function (a, b) { return b.score - a.score; })[0];
    var lo = axes.slice().sort(function (a, b) { return a.score - b.score; })[0];
    var s0 = sec('총운 — 두 사람의 결',
      '<p class="p">두 사람을 겹쳐 계산한 여섯 축의 평균은 ' + avg + '점이고, ' + esc(totalBand.label) + ' 쪽입니다. ' +
      esc(totalBand.line) + ' 이 숫자는 관계의 성적표가 아니라, 어느 자리에서 힘이 붙고 어느 자리에서 힘이 빠지는지를 보여 주는 눈금이에요.</p>' +
      '<p class="p">가장 힘이 붙는 자리는 ' + esc(hi.ax.ko) + '(' + hi.score + '점, ' + esc(hi.band.label) + ')이고, ' +
      '가장 설명이 필요한 자리는 ' + esc(lo.ax.ko) + '(' + lo.score + '점, ' + esc(lo.band.label) + ')입니다. ' +
      '좋은 자리는 그냥 두어도 굴러가지만, 낮은 자리는 말로 확인하지 않으면 같은 곳에서 계속 부딪힙니다.</p>' +
      '<p class="p">두 사람의 태양 원소는 ' + esc(nmA) + ' 쪽이 ' + elA + ', ' + esc(nmB) + ' 쪽이 ' + elB + '입니다. ' +
      (elA === elB ? '같은 원소라 설명을 덜 해도 통하는 대신, 둘 다 같은 곳에서 막히면 함께 막힙니다.'
                   : '다른 원소라 서로에게 없는 것을 채워 주지만, 같은 말도 다르게 들립니다. 그래서 확인하는 문장이 이 관계에서는 특히 중요합니다.') +
      '</p>' +
      '<p class="p">오늘 두 사람의 온도는 ' + today.score + '도입니다. ' + esc(today.band.line || '') + ' ' +
      '오늘 하루의 숫자로 관계를 판단하지는 마세요. 다만 오늘 말을 꺼낼지 미룰지 정하는 기준으로는 쓸 수 있습니다.</p>', '·');

    var s5 = sec('총평 — 이 관계를 오래 쓰는 법',
      '<p class="p">이 관계의 답은 점수가 아니라 순서에 있습니다. 감정이 올라올 때 사실을 먼저 말하고, 감정은 그다음에 붙이세요. ' +
      '순서가 바뀌면 같은 내용도 싸움이 됩니다.</p>' +
      '<p class="p">' + esc(lo.ax.ko) + ' 자리는 두 사람이 다른 언어를 쓰는 곳입니다. 여기서는 맞히려 하지 말고 물어보세요. ' +
      '물어보는 횟수가 늘어날수록 이 자리의 점수는 올라갑니다. 점수는 운명이 아니라 습관으로 바뀌는 값이에요.</p>' +
      '<p class="p">마지막으로, 이 리포트를 두 사람이 함께 읽어 보세요. 한 사람만 읽으면 해석이 한쪽으로 기웁니다. ' +
      '같이 읽고 "이건 나 같은데" 하는 문장을 하나씩 고르면, 그게 두 사람에게 맞는 풀이입니다.</p>', '·');

    out.full = s0 + s1 + s2 + s3 + s4 + s5;
  }


  /* ---------- 사주 — 만세력 엔진(engine/saju.js) + saju.json 원고 ---------- */
  var STEM_ELEM = { 목: 'mok', 화: 'hwa', 토: 'to', 금: 'geum', 수: 'su' };
  function sajuOf(ctx) {
    if (!window.SaJu || !window.SaJu.compute || !ctx || !ctx.birth) return null;
    var b = ctx.birth;
    var c = S.cityOf(b.cityKey);
    try {
      var r = window.SaJu.compute({
        calendar: 'solar', y: +b.y, m: +b.m, d: +b.d,
        h: (b.unknown || b.h == null) ? null : +b.h, mi: (b.unknown || b.h == null) ? 0 : (+b.mi || 0),
        timeKnown: !(b.unknown || b.h == null),
        gender: b.gender === 'f' ? 'female' : b.gender === 'm' ? 'male' : 'unknown',
        lat: b.lat != null ? b.lat : c.lat, lon: b.lon != null ? b.lon : c.lon,
        zone: c.zone || 'Asia/Seoul', ziHour: 'jo'
      });
      return r && r.ok ? r : null;
    } catch (e) { return null; }
  }
  function sajuHTML(r, paid) {
    var il = (R.saju && R.saju.ilgan || []).filter(function (x) { return x.id === r.ilgan.id; })[0] || {};
    var el = r.elements;
    var bars = (el.list || []).map(function (x) {
      var w = Math.max(4, Math.round((x.weighted / 8) * 100));
      return '<div class="ohang"><span>' + esc(x.ko) + '</span><i><b style="width:' + w + '%"></b></i>' +
        '<em>' + x.count + '</em></div>';
    }).join('');
    var pillars = ['year', 'month', 'day', 'hour'].map(function (k) {
      var p = r.pillars[k];
      return '<div class="pil"><span>' + ({ year: '년', month: '월', day: '일', hour: '시' }[k]) + '</span>' +
        '<b>' + (p ? esc(p.ganzi) : '—') + '</b></div>';
    }).join('');
    var head = '<div class="sajuhead"><p class="small" style="color:var(--gold-d);font-weight:700">사주 · 만세력</p>' +
      '<div class="pils">' + pillars + '</div>' +
      '<p class="small">' + esc(r.summary.text) + ' · 일간 ' + esc(r.ilgan.ko) + '</p>' +
      ((r.warnings || []).indexOf('near_term_boundary') >= 0 ? '<p class="small" style="color:var(--lock)">절입 경계에 가까워 유파에 따라 다를 수 있어요.</p>' : '') +
      ((r.warnings || []).indexOf('time_unknown') >= 0 ? '<p class="small">태어난 시각을 몰라 세 기둥으로 계산했습니다.</p>' : '') +
      '</div>';
    var free = '<div class="card saju">' + head +
      '<div class="ohangs">' + bars + '</div>' +
      (il.personality ? '<p class="p">' + esc(il.personality[0]) + '</p>' : '') +
      (il.strength ? '<p class="small" style="margin-top:6px">강점 — ' + esc(il.strength) + '</p>' : '') +
      '</div>';
    if (!paid) return free;

    var many = (el.many || []), few = (el.few || []);
    var elems = (R.saju && R.saju.elements) || [];
    function elemText(id, field) {
      var e = elems.filter(function (x) { return x.id === id; })[0];
      return e ? e[field] : '';
    }
    var balance = many.map(function (k) { return elemText(STEM_ELEM[k], 'many'); }).join(' ') +
      ' ' + few.map(function (k) { return elemText(STEM_ELEM[k], 'few'); }).join(' ');
    var dw = (r.daewoon && r.daewoon.list || []).slice(0, 8).map(function (d) {
      return row(d.ganzi, (d.ageFromKorean || d.ageFrom) + '세~', d.fromYear + '–' + d.toYear + ' · ' + d.stem);
    }).join('');
    var paidHTML =
      sec('사주 — 타고난 결', (il.personality || []).map(p).join('') +
        (il.work ? p('일 — ' + il.work) : '') + (il.love ? p('관계 — ' + il.love) : ''), 'ⓢ') +
      sec('오행의 균형', '<div class="ohangs">' + bars + '</div>' + (balance ? p(balance) : '') +
        (il.caution ? '<p class="small" style="margin-top:8px">주의 — ' + esc(il.caution) + '</p>' : '') +
        (il.advice ? '<p class="small">오늘 — ' + esc(il.advice) + '</p>' : ''), 'ⓞ') +
      sec('대운의 흐름', '<p class="small">' + esc((r.daewoon && r.daewoon.directionBasis) || '') + ' · 시작 ' +
        esc((r.daewoon && r.daewoon.startDate) || '') + '</p><div class="rows">' + dw + '</div>', 'ⓓ');
    return paidHTML;
  }

  /* ---------- 원래 화면에 얹기 ---------- */
  function wrap(kind, fn) {
    var orig = C[kind];
    if (!orig) return;
    C[kind] = function (ctx, pick) {
      var out = orig(ctx, pick) || { free: '', full: '' };
      try { fn(out, ctx, pick); } catch (e) { if (window.console && console.warn) console.warn('[real]' + kind, e); }
      return out;
    };
  }
  var origChart = C.chart;
  if (origChart) {
    C.chart = function (ctx, pick) {
      var out = origChart(ctx, pick) || { free: '', full: '' };
      try {
        var r = sajuOf(ctx);
        if (r) {
          out.free = sajuHTML(r, false) + (out.free || '');
          out.full = sajuHTML(r, true) + (out.full || '');
        }
      } catch (e) { if (window.console && console.warn) console.warn('[saju]', e); }
      return out;
    };
  }
  wrap('today-line', realTodayLine);
  wrap('today', realToday);
  wrap('sign', realSign);
  wrap('love', realLove);
  wrap('newyear', realNewyear);
  wrap('romance', function (o, c) { realTopic('romance', o, c); });
  wrap('work', function (o, c) { realTopic('work', o, c); });
  wrap('money', function (o, c) { realTopic('money', o, c); });

  window.REAL_ATTACHED = { zodiac: !!R.zodiac, branch: !!R.branch, bait: !!R.bait, tarot: !!R.tarot,
    readings: !!R.readings, gunghap: !!R.gunghap, newyear: !!R.newyear, topics: !!R.topics };
}());
