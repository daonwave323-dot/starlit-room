/* 별빛 서재 · 리포트 인쇄본 (2026-12-04 개정판)
   ─────────────────────────────────────────────────────────────
   화면의 PDF 버튼([data-report-print])을 누르면 이 모듈이
     ① 서체를 미리 받아 두고(유료 화면이 열릴 때)
     ② 인쇄 전용 책을 조판하고
     ③ 서체가 준비된 뒤에 브라우저 인쇄 창을 엽니다.
   서버·외부 라이브러리 없이 브라우저 인쇄만 씁니다.

   지면 규칙(모든 쪽 동일)
   · 한 쪽 = A4 세로, 본문 폭 174mm, 아래에 각주 띠 + 쪽번호
   · 위계 4단계: 장 제목(14pt) · 소제목(9.4pt) · 본문(10.2pt) · 캡션·각주(7.2~8pt)
   · 근거 ①~⑥: 출생차트 계산값. 각 쪽 아래 각주에 늘 같은 번호로 적습니다.
   · 색: 양피지·먹·금·세이지·물빛·불빛 여섯 색만. 흑백 인쇄에서도 명도·선으로 읽힘.

   페이지: 표지 → 목차 → 도판Ⅰ(원소·세 자리) → 12장 → 겹쳐 읽기 → 마지막 장(판권)
   가격·결제 정보는 넣지 않습니다. 인쇄본 서체는 OFL(assets/fonts/OFL.txt).
   판 v2.0 · 2026-12-04
*/
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  var SITE = (window.SITE && window.SITE.host) || 'daonwave323-dot.github.io/starlit-room';
  var NAME = (window.SITE && window.SITE.name) || '별빛 서재';
  var FONT_URL = 'assets/fonts/NotoSerifKR-subset.woff2';
  var FONT_FAMILY = 'Starlit Serif';
  var ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ', 'Ⅻ'];
  var ELEM_COLOR = { '불': '#B0552F', '물': '#7E9DB2', '공기': '#BECBD0', '흙': '#47593E' };
  var ELS = ['불', '물', '공기', '흙'];
  var EDITION = 'v2.0';

  function esc(s) { return S.esc(s); }
  function pad(n) { return S.pad(n); }
  function nowLabels() {
    var d = new Date();
    return {
      ko: d.getFullYear() + '. ' + pad(d.getMonth() + 1) + '. ' + pad(d.getDate()) + '.',
      short: d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate())
    };
  }
  function birthLine(b) {
    if (!b) return '';
    var t = b.unknown || b.h === null || b.h === undefined ? '시각 모름' : pad(b.h) + ':' + pad(b.mi || 0);
    return b.y + '. ' + pad(b.m) + '. ' + pad(b.d) + '. ' + t + (b.city ? ' · ' + b.city : '');
  }
  function paragraphsFromHTML(html) {
    var d = document.createElement('div');
    d.innerHTML = html || '';
    var out = [];
    [].forEach.call(d.querySelectorAll('p.p'), function (n) {
      var t = (n.textContent || '').trim();
      if (t) out.push(t);
    });
    if (!out.length) {
      var t = (d.textContent || '').replace(/\s+/g, ' ').trim();
      if (t) out.push(t);
    }
    return out;
  }

  /* =========================================================
     한글 어미 옮기기 — '…입니다 / …합니다' → '…예요 / …해요'
     ========================================================= */
  var JONG_B = 17, JONG_S = 19, JONG_D = 7, JONG_H = 27, JONG_L = 8;
  var CHO_IEUNG = 11, CHO_HIEUH = 18;

  function syl(ch) {
    var c = ch.charCodeAt(0) - 0xAC00;
    if (c < 0 || c > 11171) return null;
    return { cho: Math.floor(c / 588), jung: Math.floor((c % 588) / 28), jong: c % 28 };
  }
  function make(cho, jung, jong) { return String.fromCharCode(0xAC00 + cho * 588 + jung * 28 + (jong || 0)); }

  function contract(j, v) {
    if (j === 8 && v === 0) return 9;
    if (j === 13 && v === 4) return 14;
    if (j === 20 && v === 4) return 6;
    if (j === 0 && v === 0) return 0;
    if (j === 4 && v === 4) return 4;
    if (j === 6 && v === 4) return 6;
    if (j === 18 && v === 4) return 4;
    if (j === 1 && v === 4) return 1;
    if (j === 5 && v === 4) return 5;
    if (j === 11 && v === 4) return 11;
    if (j === 16 && v === 4) return 16;
    return -1;
  }

  function addAeo(stem) {
    if (!stem) return null;
    var last = syl(stem[stem.length - 1]);
    if (!last) return null;
    if (last.jong === JONG_B) {
      var base = stem.slice(0, -1) + make(last.cho, last.jung, 0);
      return base + (last.jung === 0 || last.jung === 8 ? '와요' : '워요');
    }
    if (last.jong === JONG_S && /[낫붓잇젓긋]$/.test(stem)) return stem.slice(0, -1) + '아요';
    if (last.jong === JONG_D && /[듣싣붇긷]$/.test(stem)) {
      return stem.slice(0, -1) + make(last.cho, last.jung, JONG_L) + '어요';
    }
    if (last.jong === JONG_H && /[렇랗]$/.test(stem)) {
      return stem.slice(0, -1) + make(last.cho, 1, 0) + '요';
    }
    var useA = (last.jung === 0 || last.jung === 2 || last.jung === 8);
    var v = useA ? 0 : 4;
    if (last.jong === 0) {
      if (last.cho === CHO_HIEUH && last.jung === 0) return stem.slice(0, -1) + '해요';
      /* 되다 → 돼요 */
      if (last.cho === 3 && last.jung === 11) return stem.slice(0, -1) + '돼요';
      var m = contract(last.jung, v);
      if (m >= 0) return stem.slice(0, -1) + make(last.cho, m, 0) + '요';
      return stem + make(CHO_IEUNG, v, 0) + '요';
    }
    return stem + make(CHO_IEUNG, v, 0) + '요';
  }

  function fromBase(base) {
    if (!base) return null;
    /* 만들다 → 만들어요 (…듭니다) */
    if (/드$/.test(base) && base.length >= 1) return base.slice(0, -1) + '들어요';
    if (/르$/.test(base) && base.length > 1) {
      var prev = syl(base[base.length - 2]);
      if (prev && prev.jong === 0) {
        var head = base.slice(0, -2) + make(prev.cho, prev.jung, JONG_L);
        return head + (prev.jung === 0 || prev.jung === 8 ? '라요' : '러요');
      }
    }
    if (/리$/.test(base) && base.length > 1) return base.slice(0, -1) + '려요';
    if (/이$/.test(base) && base.length > 1) return base.slice(0, -1) + '여요';
    return addAeo(base);
  }

  function soften(s) {
    var m = s.match(/^(.*?)니다([.!?]?)$/);
    if (!m) return null;
    var body = m[1], tail = m[2] || '';
    if (/습$/.test(body)) {
      var out = addAeo(body.slice(0, -1));
      return out ? out + tail : null;
    }
    if (/합$/.test(body)) return body.slice(0, -1) + '해요' + tail;
    if (/입$/.test(body)) {
      var noun = body.slice(0, -1);
      var last = noun ? syl(noun[noun.length - 1]) : null;
      if (!last) return null;
      if (/것$/.test(noun)) return noun.slice(0, -1) + '거예요' + tail;
      if (/아니$/.test(noun)) return noun + '에요' + tail;
      return noun + (last.jong !== 0 ? '이에요' : '예요') + tail;
    }
    if (/닙$/.test(body) && /아닙$/.test(body)) return body.replace(/닙$/, '니에요') + tail;
    var lastCh = body[body.length - 1];
    if (lastCh) {
      var sy = syl(lastCh);
      if (sy && sy.jong === JONG_B) {
        var conv = fromBase(body.slice(0, -1) + make(sy.cho, sy.jung, 0));
        return conv ? conv + tail : null;
      }
    }
    return null;
  }

  var FIXES = [
    [/그램자/g, '그림자'],
    [/번숭/g, '벌이'],
    [/오래된 시계이 잘 맞습니다/g, '오래된 시계가 잘 맞습니다'],
    [/한 번도 않았던 자리이 편해요/g, '한 번도 가 보지 않은 자리가 편해요'],
    [/자리이 편해요/g, '자리에 편해요'],
    [/당신 님/g, '당신'],
    [/이 차트는 — · — · —에 놓여 있습니다/g, '이 차트는 출생 시각을 넣지 않아 하우스 자리를 열지 않았어요'],
    [/— · — · —/g, '비워 둔 자리'],
    [/계산 전/g, '시각을 몰라 비워 둔 자리'],
    /* 사이트 본문의 해요체 변환에서 남은 조각 — 인쇄본에서 바로잡습니다 */
    [/있서요/g, '있어요'], [/없서요/g, '없어요'], [/않서요/g, '않아요'],
    [/맞서요/g, '맞아요'], [/좋서요/g, '좋아요'], [/같서요/g, '같아요'],
    [/많서요/g, '많아요'], [/싶서요/g, '싶어요'], [/되요/g, '돼요'],
    [/([가-힣])하요/g, '$1해요'],
    [/여요/g, '여요']
  ];
  /* '…날여요' → '…날이에요', '…색여요' → '…색이에요' — 받침 여부로 가릅니다 */
  function fixYeoyo(s) {
    return s.replace(/([가-힣])여요/g, function (m, ch) {
      var sy = syl(ch);
      if (!sy) return m;
      return sy.jong === 0 ? ch + '예요' : ch + '이에요';
    });
  }

  function toVoice(text) {
    var s = String(text || '');
    FIXES.forEach(function (f) { s = s.replace(f[0], f[1]); });
    s = fixYeoyo(s);
    s = s.replace(/이 차트의 사람은/g, '당신은').replace(/이 차트의 사람이/g, '당신이')
         .replace(/이 별의 사람은/g, '당신은').replace(/이 별의 사람이/g, '당신이')
         .replace(/이 차트의 사람/g, '당신');
    return s.split(/(?<=[.!?])\s+/).map(function (p) {
      return soften(p) || p;
    }).join(' ');
  }

  /* =========================================================
     차트 값
     ========================================================= */
  function chartCtx() {
    var b = S.birth();
    if (!b) return null;
    var ch = null;
    try { ch = S.chartOf(b); } catch (e) { ch = null; }
    var pl = (ch && ch.planets) || [];
    var byKey = {};
    pl.forEach(function (p) { if (p && p.key) byKey[p.key] = p; });
    var asc = (ch && ch.angles && ch.timeKnown && ch.angles.asc) ? ch.angles.asc : null;
    var t = null;
    try { t = (window.ELEMENTS && b.y) ? window.ELEMENTS.tally(b) : null; } catch (e) { t = null; }
    return {
      b: b, ch: ch, sun: pl[0] || null, moon: pl[1] || null, asc: asc, by: byKey, t: t,
      timeKnown: !!(ch && ch.timeKnown), name: (b.name || '').trim()
    };
  }
  function at(p) { return p ? ((p.signKo || '') + (p.deg === 0 || p.deg ? ' ' + p.deg + '°' : '')) : ''; }
  function elPct(C, el) {
    if (!C.t || !C.t.pct) return null;
    var i = ELS.indexOf(el);
    return i < 0 ? null : Math.round(C.t.pct[i] * 10) / 10;
  }
  function transit(key) {
    try {
      var n = new Date();
      return S.posAt(key, S.jdAt(n.getFullYear(), n.getMonth() + 1, n.getDate()));
    } catch (e) { return null; }
  }
  function nextDays(C) {
    try {
      if (!window.FORTUNE || !C.sun) return null;
      return window.FORTUNE.nextDays(10, C.sun.sign) || null;
    } catch (e) { return null; }
  }
  function house(C, n) {
    if (!C || !C.timeKnown || !C.ch || !C.ch.houses) return null;
    return C.ch.houses[n - 1] || null;
  }

  /* 근거 ①~⑥ — 각 쪽 각주에 늘 같은 번호로 */
  function refRows(C) {
    if (!C) return [];
    var rows = [
      { n: '①', t: '태양', v: at(C.sun) || '—' },
      { n: '②', t: '달', v: at(C.moon) || '—' },
      { n: '③', t: '상승궁', v: C.asc ? at(C.asc) : '출생 시각 미입력' },
      { n: '④', t: '원소', v: C.t ? (C.t.strongest + ' ' + elPct(C, C.t.strongest) + '% · ' + C.t.weakest + ' ' + elPct(C, C.t.weakest) + '%') : '—' },
      { n: '⑤', t: '화성·토성', v: (C.by.mars || C.by.saturn) ? (at(C.by.mars) + ' · ' + at(C.by.saturn)) : '—' },
      { n: '⑥', t: '금성', v: C.by.venus ? at(C.by.venus) : '—' }
    ];
    return rows;
  }
  function refLine(C) {
    var rows = refRows(C);
    if (!rows.length) return '';
    return '<p class="rp-foot-ref">' + rows.map(function (r) {
      return '<span class="n">' + r.n + '</span>' + r.t + ' ' + esc(r.v);
    }).join('<span class="sep"> · </span>') + '</p>';
  }

  /* =========================================================
     장 도입 — 말 거는 문장 (첫 1~2문장은 한 박자 두고, 그다음 답)
     ========================================================= */
  function c1(C) {
    var who = C.name ? C.name + ' 님' : '지금의 나';
    var s = '재미있는 건, 사람마다 이 세 자리가 서로 다른 얼굴을 한다는 거예요. ';
    s += who + ' 차트에서는 태양이 ' + at(C.sun) + '①, 달이 ' + at(C.moon) + '②에 있어요. ';
    s += '태양은 밖으로 드러나는 방식, 달은 속에서 먼저 반응하는 방식이에요. ';
    s += C.asc ? '상승궁은 태어난 시각 동쪽 하늘에 있던 자리로, 처음 만나는 사람이 먼저 보는 얼굴이고 ' + at(C.asc) + '③로 열려 있어요. '
      : '상승궁은 태어난 시각 동쪽 하늘에 있던 자리인데, 시각을 넣지 않아 지금은 비워 두었어요. ';
    s += '세 자리가 다르면 설명이 필요한 사람이 되고, 같으면 설명 없이도 통하는 사람이 돼요. 어느 쪽이든 고칠 일은 아니고, 미리 알아 두면 편해지는 쪽이에요.';
    return s;
  }
  function c2(C) {
    var v = C.by.venus;
    var s = '마음은 늦게 오는 게 아니라, 전하는 순서가 달라서 생기는 일이에요. ';
    s += (v ? '이 차트의 금성은 ' + at(v) + '⑥에 있어요. ' : '') +
      '금성은 좋아하는 마음을 어떤 방식으로 보여 주는지, 달은 마음이 다쳤을 때 어디로 물러나는지를 봐요. ';
    s += '이 둘이 다르면 상대는 두 사람을 따로 느껴요. 오늘은 그중 하나만 골라 설명해 보세요. 둘 다 설명하려 하면 말이 길어져요.';
    return s;
  }
  function c3(C) {
    var h2 = house(C, 2);
    var s = '돈은 크게 버는 힘보다 새는 자리에서 갈리는 경우가 많아요. ';
    s += '둘째 하우스는 하늘을 열두 칸으로 나눈 자리 가운데, 내가 버는 방식과 쓰는 방식을 맡은 칸이에요. ';
    s += h2 ? '이 차트의 둘째 하우스는 ' + (h2.signKo || '') + '에 있어요. ' : '출생 시각을 넣지 않아 둘째 하우스는 비워 두었어요. ';
    s += '그래서 금액보다 먼저 볼 것은 새는 자리예요. 크게 나간 돈보다, 기분이 흔들린 날의 작은 결제가 더 오래 남거든요.';
    return s;
  }
  function c4(C) {
    var ma = C.by.mars, sa = C.by.saturn;
    var s = '"시작은 빠른데 마무리가 늦다"는 말, 한 번쯤 들었을 거예요. ';
    s += '일하는 방식은 화성과 토성이 같이 봐요. 화성은 밀고 나가는 힘, 토성은 버티는 힘이에요. ';
    if (ma) s += '이 차트의 화성은 ' + at(ma) + '⑤, ';
    if (sa) s += '토성은 ' + at(sa) + '⑤에 있어요. ';
    s += '두 힘의 속도가 다르면 그런 말을 듣게 돼요. 그래서 시작하는 시간과 마무리하는 시간을 따로 두는 쪽이 이 차트에는 잘 맞아요.';
    return s;
  }
  function c5(C) {
    var v = C.by.venus, mo = C.moon;
    var s = '가까운 사람에게 설명을 아끼는 쪽, 많지 않아요. ';
    s += (v ? '이 차트는 금성이 ' + at(v) + '⑥, ' : '이 차트는 ') + (mo ? '달이 ' + at(mo) + '②에 있어요. ' : '');
    s += '설명하지 않아도 알 거라고 생각하기 때문인데, 오래된 관계일수록 설명이 더 필요해요. ';
    s += '오래되었다는 건 많이 안다는 뜻이 아니라, 많이 틀릴 수 있다는 뜻이기도 하니까요.';
    return s;
  }
  function c6(C) {
    var weak = C.t ? C.t.weakest : '';
    var s = '지칠 때 오는 순서는 사람마다 비슷해요. ';
    s += weak ? '이 차트에서 가장 적게 잡힌 원소는 ' + weak + ' ' + elPct(C, weak) + '%④예요. ' : '';
    s += '그 자리가 비어 있다고 모자란 사람이 아니라, 그 자리에서는 한 사람의 도움이 더 빨리 통하는 사람이에요. ';
    s += '말수가 먼저 줄고, 약속이 하루씩 밀리고, 마지막엔 별일 아닌 일에 목소리가 올라가요. 그 순서가 보이면 아직 돌아올 자리가 있다는 뜻이에요.';
    return s;
  }
  function c7(C) {
    var days = nextDays(C);
    var s = '날짜를 옮기는 것만으로 절반의 힘으로 끝나는 일이 있어요. ';
    if (days && days.length) {
      var best = days.slice().sort(function (a, b) { return b.score - a.score; })[0];
      s += '앞으로 열흘 가운데 힘이 가장 붙는 날은 ' + (+best.date.slice(5, 7)) + '월 ' + (+best.date.slice(8)) + '일이에요. ';
    }
    s += '오늘·이번 주·이번 달은 결이 달라서 따로 적었어요. 바쁜 날에 결정을 몰아넣으면 같은 일을 두 번 생각하게 되니까, 급한 결정은 힘이 붙는 날로 미뤄 두세요.';
    return s;
  }
  function c8(C) {
    var weak = C.t ? C.t.weakest : '';
    var s = '개운법은 특별한 의식이 아니라 순서예요. ';
    s += weak ? '이 차트는 ' + weak + ' 쪽이 얇아서, 그 자리를 대신할 작은 습관 하나가 크게 작용해요. ' : '';
    s += '아침에 할 일을 셋만 적고, 그중 하나를 오전에 끝내 보세요. 셋을 넘기면 하나는 대개 미뤄지고, 미뤄진 하나가 하루의 끝을 무겁게 만들어요.';
    return s;
  }
  function c9(C) {
    var s = '행운은 큰일이 아니라 손에 닿는 작은 것에서 와요. ';
    if (C.t) s += '이 차트에서 가장 많이 쓰는 쪽은 ' + C.t.strongest + ' ' + elPct(C, C.t.strongest) + '%④예요. ';
    s += '그 결에 맞는 색과 물건을 하나 골라 두면, 하루의 기준이 하나 생기는 셈이에요. 오늘은 그 하나만 챙겨 보세요.';
    return s;
  }
  function c10(C) {
    var ju = transit('jupiter'), sa = transit('saturn');
    var s = '몸과 시간은 따로 움직이지 않아요. ';
    if (C.moon) s += '달이 ' + at(C.moon) + '②에 있어서, 잠이 부족한 날은 판단이 먼저 흐려지고 그다음에 말투가 거칠어져요. ';
    if (ju) s += '지금 목성은 ' + (ju.signKo || '') + ' ' + ju.deg + '°를 지나고 있어요. 늘어나는 자리예요. ';
    if (sa) s += '토성은 ' + (sa.signKo || '') + ' ' + sa.deg + '°에서 줄이는 쪽을 맡고 있고요. ';
    s += '그래서 올해는 크게 벌이기보다, 잠자는 시간을 조금 앞당기는 쪽이 다음 달을 가볍게 만들어요.';
    return s;
  }
  function c11(C) {
    var s = '마지막은 결론이 아니라 다음 한 걸음이에요. ';
    if (C.t) s += '이 차트의 강점은 ' + C.t.strongest + '④에서 나오고, 막히는 자리는 ' + C.t.weakest + '④에서 나와요. ';
    s += '일에서는 80퍼센트쯤 온 일 하나를 끝내고, 돈에서는 안 쓰는 결제 하나를 정리하고, 사람에게는 먼저 연락할 한 사람을 정해 보세요. 셋 다 하지 않아도 돼요. 하나만 해도 이번 달은 지금과 달라져요.';
    return s;
  }
  function c12(C) {
    var nm = C.name ? C.name + ' 님' : '당신';
    var s = '여기까지 읽었다면, 이미 자기 자리를 들여다보고 있는 쪽이에요. ';
    s += '별은 자리를 정해 주지 않아요. 빛나는 방향만 알려 줘요. ';
    s += '이 리포트는 ' + nm + '을 정해 주지 않아요. 어디서 힘이 나고 어디서 새는지를 적어 두었을 뿐이고, 걷는 것은 언제나 ' + nm + ' 몫이에요.';
    return s;
  }
  var INTRO = { c1: c1, c2: c2, c3: c3, c4: c4, c5: c5, c6: c6, c7: c7, c8: c8, c9: c9, c10: c10, c11: c11, c12: c12 };

  /* =========================================================
     장 묶음 — 사이트의 30개 항목을 12장으로
     ========================================================= */
  var BOOK = [
    { key: 'c1', title: '세 축 — 태양 · 달 · 상승', ids: ['total', 'c0'], art: 'assets/img/luna-cut/two-stars.webp', refs: '①②③④' },
    { key: 'c2', title: '애정 — 마음을 보여 주는 방식', ids: ['love'], art: 'assets/img/luna-cut/thread.webp', refs: '②⑥' },
    { key: 'c3', title: '돈 — 새는 곳을 아는 법', ids: ['money'], art: 'assets/img/luna-cut/pouch.webp', refs: '④' },
    { key: 'c4', title: '일 — 쓰는 힘과 서는 자리', ids: ['work', 'c4'], art: 'assets/img/luna-cut/staff.webp', refs: '⑤' },
    { key: 'c5', title: '관계 — 사람과의 거리', ids: ['relation', 'c3', 'c19'], art: 'assets/img/luna-cut/card-fan.webp', refs: '②⑥' },
    { key: 'c6', title: '주의 — 무너지는 순서', ids: ['care', 'c5', 'c15'], art: 'assets/img/luna-cut/serious.webp', refs: '④' },
    { key: 'c7', title: '오늘 · 이번 주 · 이번 달', ids: ['week', 'c2', 'c8'], art: 'assets/img/luna-cut/table.webp', refs: '①②' },
    { key: 'c8', title: '개운법 — 매일 같은 순서', ids: ['action', 'c6'], art: 'assets/img/luna-cut/quill.webp', refs: '④' },
    { key: 'c9', title: '행운 3종', ids: ['luck'], art: 'assets/img/luna-cut/lantern.webp', refs: '④' },
    { key: 'c10', title: '몸과 리듬 · 올해의 문', ids: ['c13', 'c1', 'c9'], art: 'assets/img/luna-cut/mirror.webp', refs: '②' },
    { key: 'c11', title: '다음 한 걸음 — 석 달 계획', ids: ['c12', 'c14', 'c17', 'c11'], art: 'assets/img/luna-cut/skymap.webp', refs: '④' },
    { key: 'c12', title: '마지막 말 — 그리고 남기는 법', ids: ['voice', 'c18', 'c10', 'c16'], art: 'assets/img/luna-cut/explain.webp', refs: '—' }
  ];

  /* =========================================================
     조각
     ========================================================= */
  function sealHTML(small) {
    return '<div class="rp-seal' + (small ? ' sm' : '') + '" aria-hidden="true">' +
      '<span class="s1"></span><span class="s2"></span>' +
      '<span class="st">별빛</span><span class="st2">서재</span></div>';
  }

  function ratioHTML(t) {
    if (!t) return '';
    var maxP = Math.max.apply(null, t.pct);
    var axis = '<div class="rp-axis" aria-hidden="true">' +
      '<span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div>';
    var cols = ELS.map(function (el, i) {
      var h = Math.max(Math.round(t.pct[i] / maxP * 100), 4);
      var weak = el === t.weakest;
      return '<div class="rp-bar el-' + i + (weak ? ' weak' : '') + '">' +
        '<span class="pct">' + (Math.round(t.pct[i] * 10) / 10) + '<i>%</i></span>' +
        '<span class="track"><span class="grid g75"></span><span class="grid g50"></span><span class="grid g25"></span>' +
        '<span class="fill" style="height:' + h + '%;background:' + ELEM_COLOR[el] + '"></span></span>' +
        '<span class="name">' + el + '</span>' +
        '</div>';
    }).join('');
    return '<div class="rp-figure">' + axis + '<div class="rp-bars">' + cols + '</div></div>' +
      '<p class="rp-cap">도판 Ⅰ-1 · 네 원소의 비율(단위 %) — 태양·달·상승궁은 각 2점, 나머지 행성은 각 1점으로 세었습니다(합계 ' + t.total + '점' +
      (t.ascUsed ? '' : ' · 출생 시각을 넣지 않아 상승궁 제외') + ').</p>';
  }

  function seatsHTML(C) {
    if (!C) return '';
    var rows = [
      { k: '태양', n: '①', v: C.sun, d: '밖으로 드러나는 방식' },
      { k: '달', n: '②', v: C.moon, d: '속에서 먼저 반응하는 방식' },
      { k: '상승궁', n: '③', v: C.asc, d: '처음 만날 때 보이는 얼굴' }
    ];
    var body = rows.map(function (r) {
      var val = r.v ? at(r.v) : (r.k === '상승궁' ? '출생 시각 미입력' : '—');
      return '<tr><th><span class="n">' + r.n + '</span>' + r.k + '</th><td class="v">' + esc(val) + '</td><td class="d">' + esc(r.d) + '</td></tr>';
    }).join('');
    return '<table class="rp-seats"><caption>도판 Ⅰ-2 · 세 자리</caption><tbody>' + body + '</tbody></table>';
  }

  function alchemyAtoms(t, C) {
    if (!window.ELEMENTS || !t) return [];
    var st = window.ELEMENTS.STEPS7 || [];
    var order = { '흙': 0, '물': 1, '공기': 2, '불': 3 };
    var idx = order[t.weakest] !== undefined ? order[t.weakest] : 0;
    var rows = st.map(function (s, i) {
      return '<tr class="' + (i === idx ? 'on' : '') + '"><td class="no">' + ROMAN[i] + '</td>' +
        '<td><b>' + esc(s.ko) + '</b><span class="en">' + esc(s.en) + '</span>' +
        '<span class="mean">' + esc(s.mean) + '</span></td></tr>';
    }).join('');
    var wi = ELS.indexOf(t.weakest);
    return [
      { html: '<div class="rp-ch-head" data-ch="alchemy"><span class="rp-ch-no">✳</span>' +
        '<div class="rp-ch-t"><h2>연금술 단계 — 지금 머문 자리</h2>' +
        '<p class="rp-ch-sub">' + NAME + ' · 선택 항목</p></div></div>' },
      { html: '<p class="rp-ev">근거 ④</p>' },
      { html: '<p class="rp-voice">한 장 더 붙여 볼게요. 연금술의 일곱 단계는 납을 금으로 바꾸는 이야기가 아니라, ' +
        '무언가가 다른 것으로 바뀌는 과정을 적어 둔 기록이에요. 사람에게도 재료가 있고, 그 재료는 한 번에 바뀌지 않아요. ' +
        '이 차트에서 가장 덜 꺼내 쓰는 재료는 ' + esc(t.weakest) + ' ' + (Math.round(t.pct[wi] * 10) / 10) + '%④이고, ' +
        '바뀌는 과정에서는 그 자리가 먼저 손을 뻗는 경우가 많아요.</p>' },
      { html: '<img class="rp-plate-wide" src="assets/img/witch-alchemist.webp" alt="연금술 작업대 판화">' },
      { html: '<table class="rp-steps">' + rows + '</table>' },
      { html: '<p class="rp-note">단계는 순서대로 오지 않으며, 사람마다 머무는 자리가 다릅니다. 연금술의 비유는 진단이나 진료를 대신하지 않습니다. ' +
        '이름과 뜻은 서양 연금술 문헌의 일곱 단계를 따랐고, 하소(Calcinatio)는 흑화(Nigredo)와 다른 단계로 적습니다.</p>' }
    ];
  }

  /* =========================================================
     조판 — 한 쪽씩 채우고, 넘치면 새 쪽으로
     ========================================================= */
  var PAGE_W = 174, PAGE_H = 259;   /* mm */
  var FOOT_H = 15;                  /* 각주 띠 + 쪽번호 */
  var TOP_PAD = 0;

  function mmToPx(mm) { return mm * 96 / 25.4; }

  function measureHost() {
    var host = document.getElementById('rp-measure');
    if (host) return host;
    host = document.createElement('div');
    host.id = 'rp-measure';
    host.className = 'rp-measure';
    document.body.appendChild(host);
    return host;
  }
  function resetMeasure(host) {
    host.innerHTML = '<div class="rp-page rp-mpage"><div class="rp-body"></div><div class="rp-foot"></div></div>';
    return host.firstElementChild;
  }

  /* atoms: [{html, head, keep}] → pages: [{atoms:[html], chapter:key}] */
  function paginate(blocks) {
    var host = measureHost();
    var page = resetMeasure(host);
    var body = page.querySelector('.rp-body');
    var limit = mmToPx(PAGE_H - FOOT_H);
    var pages = [], cur = { atoms: [], chapter: null };
    var curChapter = null;
    var runningFor = '';

    function flush(cont) {
      pages.push(cur);
      cur = { atoms: [], chapter: curChapter };
      page = resetMeasure(host);
      body = page.querySelector('.rp-body');
      if (cont && runningFor) {
        var rh = '<p class="rp-running">' + runningFor + ' <span>이어서</span></p>';
        var node = document.createElement('div');
        node.className = 'rp-atom';
        node.innerHTML = rh;
        body.appendChild(node);
        cur.atoms.push(rh);
      }
    }
    function room() {
      return body.getBoundingClientRect().height <= limit;
    }
    function push(html) {
      var probe = document.createElement('div');
      probe.className = 'rp-atom';
      probe.innerHTML = html;
      body.appendChild(probe);
      if (!room()) {
        body.removeChild(probe);
        /* 장 머리로 시작하는 덩이라면 '이어서' 표시를 달지 않습니다 */
        flush(!/data-ch=/.test(html));
        var again = document.createElement('div');
        again.className = 'rp-atom';
        again.innerHTML = html;
        body.appendChild(again);
      }
      cur.atoms.push(html);
    }

    blocks.forEach(function (blk) {
      if (blk.newPage && cur.atoms.length) flush(false);
      if (blk.chapter) {
        if (blk.forceBreak && cur.atoms.length) flush(false);
        curChapter = blk.chapter;
        cur.chapter = blk.chapter;
      }
      if (blk.contHead) runningFor = esc(blk.contHead);
      (blk.atoms || (blk.html ? [{ html: blk.html }] : [])).forEach(function (a) {
        if (a.newPage && cur.atoms.length) flush(false);
        push(a.html);
      });
    });
    if (cur.atoms.length) pages.push(cur);

    /* 넘친 쪽은 마지막 덩이리를 다음 쪽으로 넘겨 높이를 맞춥니다 */
    function verify(list) {
      var h = measureHost();
      for (var i = 0; i < list.length; i++) {
        var page2 = resetMeasure(h);
        var b2 = page2.querySelector('.rp-body');
        var atoms = list[i].atoms.slice();
        while (atoms.length > 1) {
          b2.innerHTML = atoms.join('');
          if (b2.getBoundingClientRect().height <= limit) break;
          var moved = atoms.pop();
          if (!list[i + 1]) list[i + 1] = { atoms: [], chapter: list[i].chapter };
          list[i + 1].atoms.unshift(moved);
        }
        list[i].atoms = atoms;
      }
      return list.filter(function (p) { return p.atoms.length; });
    }
    pages = verify(pages);

    /* 소제목·장 머리가 쪽 끝에 홀로 남으면 다음 쪽으로 넘깁니다 */
    for (var i = 0; i < pages.length - 1; i++) {
      var last = pages[i].atoms[pages[i].atoms.length - 1] || '';
      if (/class="rp-sub"|class="rp-ch-head"|class="rp-ev"/.test(last)) {
        pages[i + 1].atoms.unshift(pages[i].atoms.pop());
        if (!pages[i].atoms.length) { pages.splice(i, 1); i--; }
      }
    }
    return verify(pages);
  }

  function pageHTML(pg, C, idx) {
    var foot = '<div class="rp-foot">' + refLine(C) + '<span class="rp-pno">' + idx + '</span></div>';
    return '<section class="rp-page rp-sheet-page"><div class="rp-body">' + pg.atoms.join('') + '</div>' + foot + '</section>';
  }

  function tocHTML(entries) {
    var rows = entries.map(function (e) {
      return '<li><span class="no">' + e.no + '</span><span class="ti">' + esc(e.title) + '</span>' +
        '<span class="dots" aria-hidden="true"></span><span class="pg">' + e.page + '</span></li>';
    }).join('');
    return '<section class="rp-page rp-toc">' +
      '<div class="rp-toc-head"><span class="rp-kicker">MOKCHA</span><h2>목차</h2>' +
      '<p class="rp-toc-sub">' + NAME + ' · 종합 리포트 — 열두 장</p></div>' +
      '<ol class="rp-toc-list">' + rows + '</ol>' +
      '<div class="rp-toc-note"><p>각 장은 같은 순서로 놓였습니다 — <b>장 제목 → 이 장에서 쓰는 출생차트 값 → 말 거는 도입 → 소제목별 해설 → 오늘 할 한 가지</b>.</p>' +
      '<p>본문의 ①~⑥ 표시는 이 리포트가 쓴 출생차트 계산값입니다. 뜻은 모든 쪽 아래 각주에 같은 번호로 적어 두었습니다.</p></div>' +
      '</section>';
  }

  function colophonHTML() {
    var L = nowLabels();
    return '<div class="rp-colophon">' +
      '<p class="h">판권</p>' +
      '<p><b>계산 기준</b> 행성 위치는 VSOP87D 축약(Bretagnon &amp; Francou 1988), 달은 ELP-2000/82 축약(Meeus 47장)으로 계산했습니다. ' +
      '하우스는 플라시더스(Placidus) 방식이고, 출생지는 입력한 도시의 위·경도와 시간대(Asia/Seoul, 1912~1954년은 법령 기준 UTC+9 보정)를 씁니다.</p>' +
      '<p><b>해석 기준</b> 본문의 해석은 출생차트 값과 사이트의 해설 규칙에 따른 참고이며, 진단·투자·법률 조언이 아닙니다. 결정은 읽는 분의 몫입니다.</p>' +
      '<p><b>발행</b> ' + NAME + ' · ' + SITE + ' · 판 ' + EDITION + ' · ' + L.ko + ' 발행</p>' +
      '</div>';
  }

  /* =========================================================
     문서 만들기
     ========================================================= */
  function coverHTML(v, b, name) {
    var L = nowLabels();
    return '<section class="rp-page rp-cover ' + v + '">' +
      '<div class="rp-sheet" aria-hidden="true"></div>' +
      '<div class="rp-cover-rule" aria-hidden="true"></div>' +
      '<p class="rp-wordmark">별빛 서재<small>STARLIT ROOM</small></p>' +
      '<div class="rp-titlebox"><h1 class="rp-title">한 권으로</h1><p class="rp-subt">종합 리포트</p></div>' +
      '<figure class="rp-cover-art"><img src="assets/img/witch-alchemist.webp" alt="마녀 연금술사의 작업대">' +
      '<figcaption>연금술의 재료와 과정 · 컬러 도판</figcaption></figure>' +
      '<div class="rp-recv"><p class="k">이 리포트를 받는 사람</p>' +
      '<p class="rp-name">' + esc(name || '이름 없는 손님') + '</p>' +
      '<p class="rp-birth">' + esc(birthLine(b)) + '</p></div>' +
      '<div class="rp-ribbon" aria-hidden="true"></div>' +
      '<div class="rp-wax" aria-hidden="true"><span class="ring"></span><span class="mark">✦</span></div>' +
      '<p class="rp-issued">' + L.ko + ' 발행 · 판 ' + EDITION + '</p>' +
      '<p class="rp-site">' + esc(SITE) + '</p>' +
      '</section>';
  }

  function build(report, opts) {
    clear();
    report = report || {};
    opts = opts || {};
    var coverV = (opts.cover === 2 || opts.cover === '2') ? 'v2' : 'v1';
    var b = (S.birth ? S.birth() : null) || {};
    var t = null;
    try { t = (window.ELEMENTS && b.y) ? window.ELEMENTS.tally(b) : null; } catch (e) { t = null; }
    var C = chartCtx();
    var name = (b.name || '').trim();
    var byId = {};
    (report.items || []).forEach(function (it) { byId[String(it.id || '')] = it; });

    /* --- 장 블록 만들기 --- */
    var blocks = [];
    var tocEntries = [];

    /* 도판 Ⅰ — 원소 */
    blocks.push({ newPage: true, chapter: 'fig', atoms: [
      { html: '<div class="rp-ch-head"><span class="rp-ch-no">Ⅰ</span>' +
        '<div class="rp-ch-t"><h2>네 원소의 구성 — 이 차트의 재료</h2>' +
        '<p class="rp-ch-sub">' + NAME + ' · 도판</p></div><p class="rp-ev">근거 ④</p></div>' },
      { html: ratioHTML(t) },
      { html: (C ? '<p class="rp-voice">색이 진한 쪽이 지금 많이 꺼내 쓰는 재료예요. ' +
        (t ? '이 차트는 ' + t.strongest + '이 ' + elPct(C, t.strongest) + '%④로 가장 두껍고, ' + t.weakest + '이 ' + elPct(C, t.weakest) + '%④로 가장 얇아요. ' : '') +
        '얇은 쪽이 모자란 사람이라는 뜻은 아니고, 그 자리에서는 다른 사람의 도움이 더 빨리 통한다는 뜻이에요.</p>' : '') },
      { html: seatsHTML(C) },
      { html: '<p class="rp-note">점수와 원소는 사람을 규정하지 않습니다. 지금 무엇을 더 꺼내쓰는지 보는 참고로만 적습니다. 상승궁은 출생 시각을 넣어야 열리며, 시각이 없으면 태양·달과 행성만으로 읽습니다.</p>' },
      { html: '<div class="rp-howto"><p class="h">이 리포트를 읽는 법</p>' +
        '<p><b>①</b> 장 첫머리의 <b>근거</b> 줄이 그 장에서 쓴 출생차트 값입니다. 본문의 ①~⑥ 표시는 쪽 아래 각주와 같은 번호예요.</p>' +
        '<p><b>②</b> 숫자는 판단의 근거일 뿐 결론이 아닙니다. 장마다 <b>오늘 할 한 가지</b>를 하나씩만 두었습니다.</p>' +
        '<p><b>③</b> 처음부터 읽지 않아도 됩니다. 목차에서 마음이 가는 장부터 펼치세요. 쪽 번호는 오른쪽 아래에 있습니다.</p></div>' }
    ] });

    var chapterNo = 0;
    var seenSent = {};
    function noteSentences(text) {
      String(text || '').split(/(?<=[.!?])\s+/).forEach(function (s) {
        var k = s.replace(/[\s\u200b]/g, '');
        if (k) seenSent[k] = 1;
      });
    }
    function freshSentences(paras) {
      /* 이미 책에 나온 문장은 다시 넣지 않습니다(같은 권고가 여러 장에 흩어지던 것) */
      var keep = [];
      paras.forEach(function (p) {
        var txt = String(p || '').trim();
        if (!txt) return;
        var sents = txt.split(/(?<=[.!?])\s+/).map(function (s) { return s.replace(/[\s\u200b]/g, ''); }).filter(Boolean);
        var novel = sents.filter(function (s) { return !seenSent[s]; });
        if (!sents.length) return;
        if (novel.length / sents.length < 0.5) return;   /* 절반 이상이 중복이면 빼기 */
        sents.forEach(function (s) { seenSent[s] = 1; });
        keep.push(txt);
      });
      return keep;
    }

    function tooSimilar(a, b) {
      var A = String(a || '').replace(/[\s·—\-]/g, ''), B = String(b || '').replace(/[\s·—\-]/g, '');
      if (!A.length || !B.length) return false;
      var hit = 0;
      for (var i = 0; i < A.length; i++) if (B.indexOf(A.charAt(i)) >= 0) hit += 1;
      return hit / A.length >= 0.75;
    }

    BOOK.forEach(function (ch, ci) {
      var introText = (INTRO[ch.key] && C) ? INTRO[ch.key](C) : '';
      if (introText) noteSentences(introText);   /* 도입과 겹치는 본문은 빼기 위해 먼저 적어 둡니다 */
      var parts = [];
      var acted = false;
      ch.ids.forEach(function (id) {
        var it = byId[id];
        if (!it || !it.paras || !it.paras.length) return;
        var paras = freshSentences(it.paras);
        if (!paras.length && !it.action) return;
        if (ch.ids.length > 1 && it.title && !tooSimilar(it.title, ch.title)) parts.push({ html: '<h3 class="rp-sub">' + esc(it.title) + '</h3>', keep: true });
        paras.forEach(function (p) {
          parts.push({ html: '<p class="rp-p">' + esc(toVoice(p)) + '</p>' });
        });
        /* 장마다 '오늘 할 한 가지'는 하나로 */
        if (it.action && !acted) {
          acted = true;
          parts.push({ html: '<p class="rp-act"><span class="k">오늘 할 한 가지</span>' + esc(toVoice(it.action)) + '</p>' });
        }
      });
      if (!parts.length) return;
      chapterNo += 1;
      var no = ROMAN[ci] || String(ci + 1);
      var evText = ch.refs && ch.refs !== '—' ? '근거 ' + ch.refs + (C && !C.timeKnown && /③/.test(ch.refs) ? ' · 상승궁은 출생 시각을 넣으면 열립니다' : '') : '';
      var head = '<div class="rp-ch-head" data-ch="' + ch.key + '"><span class="rp-ch-no">' + no + '</span>' +
        '<div class="rp-ch-t"><h2>' + esc(ch.title) + '</h2>' +
        '<p class="rp-ch-sub">' + NAME + ' · ' + chapterNo + '장</p></div>' +
        (ch.art ? '<img class="rp-plate" src="' + ch.art + '" alt="">' : '') + '</div>' +
        (evText ? '<p class="rp-ev">' + evText + '</p>' : '');
      var intro = introText ? '<p class="rp-voice">' + esc(introText) + '</p>' : '';
      var atoms = [{ html: head + intro }].concat(parts);
      blocks.push({ chapter: ch.key, chapterNo: chapterNo, tocTitle: ch.title, atoms: atoms, contHead: no + ' · ' + ch.title });
      tocEntries.push({ no: no, title: ch.title, key: ch.key });
    });

    /* 겹쳐 읽기 */
    var crossPages = (report.pages || []).filter(function (pg) { return !/PDF/.test(pg.title || ''); });
    if (crossPages.length) {
      var catoms = [];
      crossPages.forEach(function (pg) {
        catoms.push({ html: '<h3 class="rp-sub">' + esc(pg.title) + '</h3>', keep: true });
        paragraphsFromHTML(pg.html).forEach(function (p) {
          catoms.push({ html: '<p class="rp-p">' + esc(toVoice(p)) + '</p>' });
        });
      });
      blocks.push({
        chapter: 'cross',
        atoms: [{ html: '<div class="rp-ch-head" data-ch="cross"><span class="rp-ch-no">✧</span>' +
          '<div class="rp-ch-t"><h2>겹쳐 읽기 — 태양과 달 사이</h2>' +
          '<p class="rp-ch-sub">' + NAME + ' · 세 자리 교차</p></div><p class="rp-ev">근거 ①②③</p></div>', keep: true }].concat(catoms),
        contHead: '✧ · 겹쳐 읽기'
      });
      tocEntries.push({ no: '✧', title: '겹쳐 읽기 — 태양과 달 사이', key: 'cross' });
    }

    /* 연금술(선택) */
    if (report.addon) {
      blocks.push({ chapter: 'alchemy', atoms: alchemyAtoms(t, C), contHead: '✳ · 연금술 단계' });
      tocEntries.push({ no: '✳', title: '연금술 단계 — 지금 머문 자리', key: 'alchemy' });
    }

    /* --- 조판: 16쪽에 맞게 활자 크기를 몇 단계 안에서 맞춥니다 --- */
    var steps = [
      { fs: '10.4pt', lh: 1.80 },
      { fs: '10.2pt', lh: 1.76 },
      { fs: '10pt', lh: 1.72 },
      { fs: '9.8pt', lh: 1.68 },
      { fs: '9.6pt', lh: 1.64 },
      { fs: '9.4pt', lh: 1.60 }
    ];
    var target = 13;              /* 본문 13쪽 + 표지·목차·마지막장 = 16쪽 */
    var pages = null, chosen = steps[1];
    for (var si = 1; si < steps.length; si++) {
      var st = steps[si];
      document.documentElement.style.setProperty('--rp-fs', st.fs);
      document.documentElement.style.setProperty('--rp-lh', String(st.lh));
      pages = paginate(blocks);
      chosen = st;
      if (pages.length <= target) break;
    }
    /* 짧으면 여유 있는 단계까지 되돌려 채웁니다 */
    for (var sj = steps.indexOf(chosen) - 1; sj >= 0; sj--) {
      var st2 = steps[sj];
      document.documentElement.style.setProperty('--rp-fs', st2.fs);
      document.documentElement.style.setProperty('--rp-lh', String(st2.lh));
      var tryPages = paginate(blocks);
      if (tryPages.length <= target) { pages = tryPages; chosen = st2; } else break;
    }
    document.documentElement.style.setProperty('--rp-fs', chosen.fs);
    document.documentElement.style.setProperty('--rp-lh', String(chosen.lh));

    /* 이어지는 쪽 표시는 각주 띠에만 (본문 높이를 건드리지 않게) */

    /* 쪽 번호: 표지 1 · 목차 2 · 본문 3부터 */
    var startNo = 3;
    pages.forEach(function (pg, i) { pg.pageNo = startNo + i; });

    /* 목차 쪽 번호 — 장 머리(data-ch)가 처음 나온 쪽 */
    var firstPageOf = {};
    pages.forEach(function (pg) {
      pg.atoms.forEach(function (a) {
        var m = /data-ch="([^"]+)"/.exec(a);
        if (m && firstPageOf[m[1]] === undefined) firstPageOf[m[1]] = pg.pageNo;
      });
    });
    tocEntries.forEach(function (e) { e.page = firstPageOf[e.key] || '—'; });

    var body = pages.map(function (pg, i) { return pageHTML(pg, C, pg.pageNo); }).join('');

    /* 마지막 장 + 판권 */
    var L = nowLabels();
    var endPage = '<section class="rp-page rp-end">' +
      sealHTML(true) +
      '<p class="rp-end-t">' + esc(name ? '이 리포트는 ' + name + ' 님을 위해 작성되었습니다.' : '이 리포트는 작성되었습니다.') + '</p>' +
      '<p class="rp-end-p">카드와 원소는 미래를 확정하지 않습니다. 적힌 것은 지금의 재료를 다르게 보는 한 가지 방법이고, 결정은 언제나 당신의 몫입니다.</p>' +
      '<p class="rp-sign">— 별빛 서재, 루나</p>' +
      colophonHTML() +
      '<div class="rp-foot"><p class="rp-foot-ref"><span class="n">※</span>' + esc(SITE) + ' · ' + NAME + '</p><span class="rp-pno">' + (startNo + pages.length) + '</span></div>' +
      '</section>';

    var root = document.createElement('div');
    root.id = 'rp';
    root.className = 'rp-root';
    root.innerHTML =
      '<div class="rp-frame" aria-hidden="true"><span class="c tl"></span><span class="c tr"></span><span class="c bl"></span><span class="c br"></span></div>' +
      coverHTML(coverV, b, name) +
      tocHTML(tocEntries) +
      body + endPage;

    var host = document.getElementById('rp-measure');
    if (host) host.remove();
    document.body.appendChild(root);
    document.documentElement.classList.add('rp-mode');
    window.__RP_INFO = { pages: pages.length + 3, chapters: chapterNo, toc: tocEntries, fill: pages.map(function (p) { return p.atoms.length; }) };
    return root;
  }

  function clear() {
    var n = document.getElementById('rp');
    if (n) n.remove();
    var m = document.getElementById('rp-measure');
    if (m) m.remove();
    document.documentElement.classList.remove('rp-mode');
  }

  /* =========================================================
     서체 미리 받기
     ========================================================= */
  var fontState = { started: false, promise: null, ok: false, ms: 0 };

  function preloadFont() {
    if (fontState.started) return fontState.promise;
    fontState.started = true;
    var t0 = (window.performance && performance.now) ? performance.now() : 0;
    var abs = new URL(FONT_URL, document.baseURI).href;
    fontState.promise = new Promise(function (resolve) {
      if (!window.FontFace || !document.fonts) { resolve(false); return; }
      var face;
      try { face = new FontFace(FONT_FAMILY, 'url("' + abs + '") format("woff2")'); }
      catch (e) { resolve(false); return; }
      face.load().then(function (f) {
        try { document.fonts.add(f); } catch (e) {}
        fontState.ok = true;
        fontState.ms = (window.performance && performance.now) ? Math.round(performance.now() - t0) : 0;
        resolve(true);
      }).catch(function () {
        if (document.fonts && document.fonts.load) {
          document.fonts.load('10pt "' + FONT_FAMILY + '"').then(function () {
            fontState.ms = (window.performance && performance.now) ? Math.round(performance.now() - t0) : 0;
            resolve(true);
          }).catch(function () { resolve(false); });
        } else resolve(false);
      });
    });
    return fontState.promise;
  }

  function fontsReady() {
    var waits = [];
    if (document.fonts && document.fonts.load) {
      try { waits.push(document.fonts.load('10.2pt "' + FONT_FAMILY + '"')); } catch (e) {}
    }
    if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    if (!waits.length) return Promise.resolve();
    var timeout = new Promise(function (r) { setTimeout(r, 6000); });
    return Promise.race([Promise.all(waits), timeout]);
  }

  /* 도판이 다 받아지기 전에 인쇄 창을 열면 그림이 빈 채로 찍힙니다.
     #rp 안의 <img>가 모두 로드(또는 실패)할 때까지 기다립니다. */
  function platesReady() {
    var root = document.getElementById('rp') || document;
    var imgs = [].slice.call(root.querySelectorAll('img'));
    if (!imgs.length) return Promise.resolve();
    var all = imgs.map(function (im) {
      if (im.complete && im.naturalWidth) return Promise.resolve();
      return new Promise(function (res) {
        var done = false;
        function fin() { if (!done) { done = true; res(); } }
        im.addEventListener('load', fin);
        im.addEventListener('error', fin);
        setTimeout(fin, 4000);
      });
    });
    var timeout = new Promise(function (r) { setTimeout(r, 5000); });
    return Promise.race([Promise.all(all), timeout]);
  }

  /* =========================================================
     누르는 즉시 표시
     ========================================================= */
  var ui = { btn: null, label: '', busy: false };

  function injectUI() {
    if (document.getElementById('rp-ui-style')) return;
    var st = document.createElement('style');
    st.id = 'rp-ui-style';
    st.textContent =
      '.rp-hint{margin:8px 2px 0;font-size:11.5px;line-height:1.65;color:#8A7748;' +
      'display:flex;align-items:flex-start;gap:6px;flex-wrap:nowrap;letter-spacing:.01em}' +
      '.rp-hint>span:last-child{flex:1 1 auto;min-width:0}' +
      '.rp-hint.quiet{color:#8A7748}.rp-hint.busy{color:#5A6B4F}.rp-hint.retry{color:#7E2B27}' +
      '.btn.is-busy{opacity:.9}' +
      '.rp-spin{width:11px;height:11px;border:1.6px solid currentColor;border-right-color:transparent;' +
      'border-radius:50%;display:inline-block;flex:0 0 auto;animation:rpSpin .8s linear infinite}' +
      '@keyframes rpSpin{to{transform:rotate(360deg)}}' +
      '.rp-again{appearance:none;background:none;border:0;padding:0;font:inherit;color:#7E2B27;' +
      'text-decoration:underline;text-underline-offset:2px;cursor:pointer}' +
      '@media (prefers-reduced-motion: reduce){.rp-spin{animation-duration:2s}}';
    document.head.appendChild(st);
  }

  function reportButtons() {
    return [].slice.call(document.querySelectorAll('[data-report-print]')).filter(function (b) {
      return b.getClientRects().length;
    });
  }
  function pickButton() {
    return reportButtons()[0] || document.querySelector('[data-report-print]');
  }
  function ensureHint(btn) {
    if (!btn || !btn.parentNode) return null;
    var old = btn.parentNode.querySelector('[data-rp-hint]');
    if (old) return old;
    var p = document.createElement('p');
    p.className = 'rp-hint';
    p.setAttribute('data-rp-hint', '');
    btn.parentNode.insertBefore(p, btn.nextSibling);
    return p;
  }
  function setHint(html, kind) {
    var h = ensureHint(ui.btn);
    if (!h) return;
    h.className = 'rp-hint' + (kind ? ' ' + kind : '');
    h.innerHTML = html;
  }
  function idleHint() {
    var mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    setHint('<span>인쇄 화면에서 ' + (mobile ? '‘PDF로 저장’을 고르세요.' : '프린터 대신 ‘PDF로 저장’을 고르면 파일로 남습니다.') + '</span>', 'quiet');
  }
  function busyOn() {
    var btn = ui.btn || pickButton();
    if (!btn) return;
    if (!ui.busy) { ui.btn = btn; ui.label = btn.innerHTML; }
    ui.busy = true;
    btn.disabled = true;
    btn.classList.add('is-busy');
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = '<span class="rp-spin" aria-hidden="true"></span>PDF를 준비하고 있어요';
    setHint('<span class="rp-spin" aria-hidden="true"></span><span>서체를 확인하고 한 장씩 넘기는 중이에요 · 1~2초 걸립니다</span>', 'busy');
  }
  function busyOff() {
    var btn = ui.btn;
    ui.busy = false;
    if (btn) {
      btn.disabled = false;
      btn.classList.remove('is-busy');
      btn.removeAttribute('aria-busy');
      if (ui.label) btn.innerHTML = ui.label;
      idleHint();
    }
  }
  function showRetry(msg) {
    busyOff();
    setHint('<span>' + (msg ? esc(msg) + ' ' : '') + '<button type="button" class="rp-again" data-rp-again>여기를 눌러 다시 시도하세요</button></span>', 'retry');
  }

  var printing = false;
  function printNow(report) {
    printing = true;
    var t0 = (window.performance && performance.now) ? performance.now() : 0;
    var done = false;
    function finish() {
      if (done) return;
      done = true;
      printing = false;
      window.removeEventListener('afterprint', finish);
      clear();
      busyOff();
    }
    window.addEventListener('afterprint', finish);
    try { build(report); } catch (e) {
      printing = false;
      window.removeEventListener('afterprint', finish);
      if (window.console) console.warn('[report-print] build', e);
      showRetry('인쇄본을 만들지 못했어요.');
      return;
    }
    fontsReady().then(platesReady).then(function () {
      var dt = (window.performance && performance.now) ? Math.round(performance.now() - t0) : 0;
      window.__RP_LAST = { buildAndFonts: dt, at: Date.now() };
      requestAnimationFrame(function () {
        try { window.print(); } catch (e) { finish(); showRetry('인쇄 창을 열지 못했어요.'); return; }
        setTimeout(function () { if (!done) showRetry('인쇄 창이 열리지 않았다면'); }, 1600);
      });
    });
  }

  function open(report) {
    if (printing) return;
    injectUI();
    ui.btn = pickButton();
    busyOn();
    var wait = (fontState.ok ? Promise.resolve(true) : preloadFont());
    var timeout = new Promise(function (r) { setTimeout(function () { r(false); }, 6000); });
    Promise.race([wait, timeout]).then(function () { printNow(report); });
  }

  window.addEventListener('afterprint', clear);

  function watchPaidButton() {
    injectUI();
    var attach = function (btn) {
      if (!btn || btn.__rpWired) return;
      btn.__rpWired = true;
      idleHint();
      preloadFont();      /* 유료 화면에 버튼이 생길 때만 서체를 미리 받습니다 */
    };
    [].slice.call(document.querySelectorAll('[data-report-print]')).forEach(attach);
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (!n || n.nodeType !== 1) continue;
          if (n.matches && n.matches('[data-report-print]')) attach(n);
          if (n.querySelector) {
            var inner = n.querySelectorAll('[data-report-print]');
            if (inner && inner.length) [].forEach.call(inner, attach);
          }
        }
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  document.addEventListener('click', function (e) {
    var again = e.target.closest && e.target.closest('[data-rp-again]');
    if (!again) return;
    e.preventDefault();
    e.stopPropagation();
    setHint('<span class="rp-spin" aria-hidden="true"></span><span>다시 준비하고 있어요</span>', 'busy');
    setTimeout(function () { open(window.__SL_REPORT || null); }, 30);
  }, true);

  window.REPORT_PRINT = {
    build: build, open: open, clear: clear, preload: preloadFont,
    _voice: toVoice, _intro: function (key, C) { return INTRO[key] ? INTRO[key](C || chartCtx()) : ''; },
    _ctx: chartCtx,
    _ui: { busyOn: busyOn, busyOff: busyOff, showRetry: showRetry, idleHint: idleHint, pick: pickButton },
    check: function () {
      var root = document.getElementById('rp');
      if (!root) return [];
      var limit = mmToPx(PAGE_H - FOOT_H);
      var had = root.classList.contains('rp-check');
      root.classList.add('rp-check');
      var out = [];
      [].forEach.call(root.querySelectorAll('.rp-sheet-page'), function (p, i) {
        var b = p.querySelector('.rp-body');
        var r = b.getBoundingClientRect();
        out.push({ page: i + 3, height: Math.round(r.height), limit: Math.round(limit), over: r.height > limit });
      });
      if (!had) root.classList.remove('rp-check');
      return out;
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchPaidButton);
  else watchPaidButton();
}());
