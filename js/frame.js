/* 별빛 서재 · 화면 짜임새 공통 틀 (2026-12-04)
   ─────────────────────────────────────────────────────────────
   모든 화면에 같은 네 가지를 붙입니다. 새 화면은 만들지 않습니다.

   ① 근거 요약 줄   FRAME.bar(ctx, extra)  — 계산된 값만 한 줄로. 없는 값은 만들지 않습니다.
   ② 위계           본문 렌더러가 첫 문단을 요약(p lead), 나머지를 해석으로, 마지막에 행동 한 가지로 그립니다.
   ③ 문장-근거 표시  FRAME.tags(item, ctx)  — 그 항목이 실제로 쓴 계산값을 작은 태그로.
   ④ 계산 기준      FRAME.basis(ctx)        — 하단에 작게, 사실만.

   스타일은 이 파일이 <style> 한 장을 넣습니다(app.css를 건드리지 않습니다).
   값은 전부 이미 계산된 것에서만 읽고, 없으면 그 줄을 빼거나 '아직 열리지 않음'으로 적습니다.
*/
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  var CIRCLED = null;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ── 계산값 꺼내기 ───────────────────────────────────────── */
  function planets(ch) {
    var o = {};
    ((ch && ch.planets) || []).forEach(function (p) { o[p.key] = p; });
    return o;
  }
  function deg(p) { return p && p.deg != null ? p.deg + '°' : ''; }
  function pos(p) { return p ? p.signKo + (p.deg != null ? ' ' + p.deg + '°' : '') : ''; }
  function ascOf(ch) {
    return (ch && ch.timeKnown && ch.angles && ch.angles.asc) ? ch.angles.asc : null;
  }

  /* 원소 비율 — elements.js가 계산한 값을 그대로 읽습니다. 없으면 넣지 않습니다. */
  function elemLine() {
    try {
      if (!window.ELEMENTS || !window.ELEMENTS.tally) return '';
      var b = S.birth && S.birth();
      if (!b) return '';
      var t = window.ELEMENTS.tally(b);
      if (!t || !t.pct) return '';
      var max = 0, min = 0;
      for (var i = 1; i < t.pct.length; i++) {
        if (t.pct[i] > t.pct[max]) max = i;
        if (t.pct[i] < t.pct[min]) min = i;
      }
      var els = ['불', '물', '공기', '흙'];
      return '원소 ' + els[max] + ' ' + fmtPct(t.pct[max]) + '% · ' + els[min] + ' ' + fmtPct(t.pct[min]) + '%';
    } catch (e) { return ''; }
  }
  function fmtPct(v) { var n = Math.round(v * 10) / 10; return (n % 1 === 0) ? String(n) : n.toFixed(1); }

  /* ── ① 근거 요약 줄 ─────────────────────────────────────── */
  function bar(ctx, extra) {
    var ch = ctx && ctx.chart;
    var P = planets(ch), items = [];
    if (P.sun) items.push('태양 ' + pos(P.sun));
    if (P.moon) items.push('달 ' + pos(P.moon));
    var asc = ascOf(ch);
    if (asc) items.push('상승 ' + pos(asc));
    var el = elemLine();
    if (el) items.push(el);
    if (extra && extra.length) items = items.concat(extra);
    if (!items.length) {
      items.push('생일 미입력 — 오늘의 하늘로만 읽었어요');
    }
    var chips = items.map(function (t) {
      return '<span class="fr-ev-i">' + S.esc(t) + '</span>';
    }).join('<i class="fr-ev-d">·</i>');
    return '<div class="fr-ev" role="note" aria-label="이 화면의 근거">' +
      '<span class="fr-ev-k">근거</span>' + chips + '</div>';
  }

  /* ── ③ 문단·항목의 근거 태그 ─────────────────────────────
     항목 문장이 실제로 언급한 계산값만 골라 붙입니다. 없으면 붙이지 않습니다. */
  var NAME2KEY = { '태양': 'sun', '달': 'moon', '수성': 'mercury', '금성': 'venus', '화성': 'mars',
    '목성': 'jupiter', '토성': 'saturn', '천왕성': 'uranus', '해왕성': 'neptune', '명왕성': 'pluto' };
  function tags(item, ctx) {
    var ch = ctx && ctx.chart;
    if (!ch || !item) return '';
    var P = planets(ch);
    var text = (item.paras || []).join(' ') + ' ' + (item.title || '');
    /* '시각을 넣으면 태양과 행성으로 읽었다' 같은 안내문은 근거가 아니므로 뺍니다. */
    text = text.replace(/태양과 행성으로[^.]*\./g, '');
    var out = [];
    Object.keys(NAME2KEY).forEach(function (ko) {
      /* 그 행성을 실제로 논한 문장만 — '달은', '금성·' 처럼 주어로 세운 경우 */
      var re = new RegExp(ko + '\\s*(은|는|이|가|·|,)');
      if (!re.test(text)) return;
      var p = P[NAME2KEY[ko]];
      if (!p) return;
      var t = ko + ' ' + pos(p);
      if (out.indexOf(t) < 0) out.push(t);
    });
    if (text.indexOf('상승궁') >= 0) {
      var asc = ascOf(ch);
      if (asc) out.push('상승 ' + pos(asc));
    }
    /* 하우스 — '열째 하우스' 처럼 적힌 자리만, 값이 있을 때 */
    var HN = { '첫째': 1, '둘째': 2, '셋째': 3, '넷째': 4, '다섯째': 5, '여섯째': 6,
      '일곱째': 7, '여덟째': 8, '아홉째': 9, '열째': 10, '열한째': 11, '열두째': 12 };
    Object.keys(HN).forEach(function (ko) {
      if (text.indexOf(ko + ' 하우스') < 0) return;
      var h = (ch.houses || [])[HN[ko] - 1];
      if (h && h.signKo) out.push(HN[ko] + 'H ' + h.signKo);
    });
    /* 원소를 직접 말한 항목 */
    if (/불|물|공기|흙/.test(text) && /원소|비율|%/.test(text)) {
      var e = elemLine();
      if (e) out.push(e);
    }
    if (!out.length) return '';
    return '<div class="fr-tag">' + out.slice(0, 4).map(function (t) {
      return '<span>' + S.esc(t) + '</span>';
    }).join('') + '</div>';
  }

  /* ── ④ 계산 기준 ────────────────────────────────────────── */
  function basis(ctx) {
    var b = (ctx && ctx.birth) || (S.birth && S.birth()) || null;
    var line1 = '행성 VSOP87D(Bretagnon & Francou 1988) · 달 ELP-2000/82 · 하우스 플라시두스 · 시간대 IANA tzdata';
    var line2 = b
      ? ('출생 ' + b.y + '.' + pad2(b.m) + '.' + pad2(b.d) + (b.unknown || b.h == null ? ' · 시각 미입력(정오 12:00 기준, 상승궁 제외)' : ' · ' + pad2(b.h) + ':' + pad2(b.mi == null ? 0 : b.mi)) + ' · ' + (b.city || '서울'))
      : '생일 미입력 · 저장하지 않아요';
    return '<div class="fr-basis">' +
      '<b>계산 기준</b> <span>' + S.esc(line1) + '</span>' +
      '<span class="fr-basis-2">' + S.esc(line2) + '</span>' +
      '<span class="fr-basis-2">해석은 오락과 자기 이해를 위한 참고이며, 계산값이 바뀌면 문장도 함께 바뀌어요.</span>' +
      '</div>';
  }

  /* ── 화면별 한 줄 요약 (제목 아래 두 줄) ─────────────────── */
  function summary(ctx, fallback) {
    var ch = ctx && ctx.chart;
    var P = planets(ch);
    if (P.sun && P.moon) {
      var asc = ascOf(ch);
      return '태양 ' + P.sun.signKo + ' · 달 ' + P.moon.signKo + (asc ? ' · 상승 ' + asc.signKo : '') +
        ' — 이 세 자리를 겹쳐 읽었어요.';
    }
    return fallback || '';
  }

  /* ── 스타일 ──────────────────────────────────────────────── */
  function style() {
    if (document.getElementById('fr-style')) return;
    var css = [
      '.fr-ev{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:14px 0 0;padding:9px 11px;',
      'border:1px solid var(--line,rgba(201,183,138,.3));border-radius:10px;background:var(--panel-2,#24453A);font-size:12px;line-height:1.5;color:#FBF3DC}',
      '.fr-ev-k{font-weight:700;color:#D9C79E;letter-spacing:.02em;margin-right:2px}',
      '.fr-ev-i{white-space:nowrap}',
      '.fr-ev-d{color:rgba(251,243,220,.6);font-style:normal}',
      '.fr-tag{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 2px}',
      '.fr-tag span{font-size:11px;letter-spacing:.01em;color:#C2D1C7;background:#24453A;',
      'border:1px solid rgba(201,183,138,.3);border-radius:999px;padding:2px 7px;white-space:nowrap}',
      '.fr-basis{margin:26px 0 8px;padding-top:12px;border-top:1px dashed var(--line,rgba(201,183,138,.3));',
      'font-size:11px;line-height:1.65;color:rgba(251,243,220,.6);display:block}',
      '.fr-basis b{color:#C2D1C7;margin-right:4px}',
      '.fr-basis-2{display:block}',
      '.fr-sum{margin:6px 0 0;font-size:13px;line-height:1.6;color:#C2D1C7}',
      '.p.lead{font-weight:600;color:#FBF3DC}',
      '@media (max-width:430px){.fr-ev{font-size:11.5px;padding:8px 9px}.fr-tag span{font-size:10.5px}}'
    ].join('');
    var st = document.createElement('style');
    st.id = 'fr-style';
    st.textContent = css;
    document.head.appendChild(st);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', style);
  else style();

  /* 화면마다 catHTML이 참조할 현재 문맥 — pageStep이 넣습니다. */
  var CUR = null;
  function setCtx(ctx) { CUR = ctx || null; }
  function curCtx() { return CUR; }

  window.FRAME = {
    bar: bar, tags: tags, basis: basis, summary: summary,
    setCtx: setCtx, ctx: curCtx,
    pos: pos, plan: planets, asc: ascOf, elem: elemLine
  };
}());
