/* 별빛 서재 · 리포트 인쇄본(양피지·판화 톤) (2026-12-04)
   ─────────────────────────────────────────────────────────────
   화면의 PDF 버튼([data-report-print])을 누르면 이 모듈이 인쇄용 문서를 만들고
   브라우저 인쇄 창을 엽니다. 서버·외부 라이브러리 없이 브라우저 인쇄만 씁니다.
     · A4 세로 · 여백 20mm 안팎 · 2단 조판 없음
     · 표지(인장·이름 크게·생년월일시 작게·발행일) → 원소 구성(흑백) → 장들 → 마지막 장
     · 가격·결제 정보는 넣지 않습니다.
   한글 폰트는 따로 넣지 않습니다 — 브라우저가 쓰는 시스템 명조(없으면 고딕)로 인쇄됩니다.
   (임베딩용 웹폰트를 넣으려면 라이선스 확인이 먼저입니다.)
*/
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  var SITE = (window.SITE && window.SITE.host) || 'daonwave323-dot.github.io/starlit-room';
  var NAME = (window.SITE && window.SITE.name) || '별빛 서재';
  var ROMAN = ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ', 'Ⅻ'];

  function esc(s) { return S.esc(s); }
  function pad(n) { return S.pad(n); }
  function today() {
    var d = new Date();
    return d.getFullYear() + '. ' + pad(d.getMonth() + 1) + '. ' + pad(d.getDate()) + '.';
  }
  function birthLine(b) {
    if (!b) return '';
    var t = b.unknown || b.h === null || b.h === undefined ? '시각 모름' : pad(b.h) + ':' + pad(b.mi || 0);
    return b.y + '. ' + pad(b.m) + '. ' + pad(b.d) + '. ' + t + (b.city ? ' · ' + b.city : '');
  }
  function stripHTML(html) {
    var d = document.createElement('div');
    d.innerHTML = html || '';
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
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

  /* 원소 구성 — 흑백 막대 (화면의 색 막대를 인쇄용 선으로 바꿉니다) */
  function ratioSVG(t) {
    if (!t) return '';
    var ELS = ['불', '물', '공기', '흙'];
    var maxP = Math.max.apply(null, t.pct);
    var w = 150, gap = 14, x0 = 6, y0 = 10, h = 92;
    var bars = ELS.map(function (el, i) {
      var x = x0 + i * (w + gap);
      var bh = Math.max(Math.round(t.pct[i] / maxP * h), 4);
      var weak = el === t.weakest;
      return '<g>' +
        '<rect x="' + x + '" y="' + y0 + '" width="' + w + '" height="' + h + '" fill="none" stroke="#B9A578" stroke-width="0.7"/>' +
        (weak
          ? '<rect x="' + (x + 2) + '" y="' + (y0 + h - bh) + '" width="' + (w - 4) + '" height="' + bh + '" fill="#6B5A32" fill-opacity=".82"/>'
          : '<rect x="' + (x + 2) + '" y="' + (y0 + h - bh) + '" width="' + (w - 4) + '" height="' + bh + '" fill="none" stroke="#3A3428" stroke-width="0.8"/>' +
            '<line x1="' + (x + 10) + '" y1="' + (y0 + 12) + '" x2="' + (x + w - 10) + '" y2="' + (y0 + 12) + '" stroke="#3A3428" stroke-width=".3"/>' +
            '<line x1="' + (x + 16) + '" y1="' + (y0 + 22) + '" x2="' + (x + w - 16) + '" y2="' + (y0 + 22) + '" stroke="#3A3428" stroke-width=".3"/>') +
        '<text x="' + (x + w / 2) + '" y="' + (y0 + h + 16) + '" text-anchor="middle" font-size="11" fill="#1E3A31">' + el + '</text>' +
        '<text x="' + (x + w / 2) + '" y="' + (y0 + h + 30) + '" text-anchor="middle" font-size="10" fill="#4E6E5C">' +
          (Math.round(t.pct[i] * 10) / 10) + '%</text>' +
        '</g>';
    }).join('');
    return '<svg class="rp-chart" viewBox="0 0 672 150" role="img" aria-label="네 원소 비율">' + bars + '</svg>';
  }

  function sealHTML() {
    return '<div class="rp-seal" aria-hidden="true">' +
      '<span class="s1"></span><span class="s2"></span>' +
      '<span class="st">별빛</span><span class="st2">서재</span></div>';
  }

  function alchemyChapter(t, b) {
    if (!window.ELEMENTS || !t) return '';
    var st = window.ELEMENTS.STEPS7 || [];
    var idx = 0;
    var order = { '흙': 0, '물': 1, '공기': 2, '불': 3, '태양': 5, '상승궁': 6 };
    idx = order[t.weakest] !== undefined ? order[t.weakest] : 0;
    var rows = st.map(function (s, i) {
      return '<tr class="' + (i === idx ? 'on' : '') + '"><td class="no">' + ROMAN[i] + '</td>' +
        '<td><b>' + esc(s.ko) + '</b><span class="en">' + esc(s.en) + '</span>' +
        '<span class="mean">' + esc(s.mean) + '</span></td></tr>';
    }).join('');
    return '<section class="rp-ch rp-addon">' +
      '<div class="rp-ch-head"><span class="rp-ch-no">✳</span>' +
      '<div class="rp-ch-t"><h2>연금술 단계 — 지금 머문 자리</h2>' +
      '<p class="rp-ch-sub">원소 구성과 겹쳐 읽는 선택 항목</p></div></div>' +
      '<img class="rp-plate-wide" src="assets/img/witch-alchemist.webp" alt="">' +
      '<p class="rp-p">가장 덜 쓰는 원소는 ' + esc(t.weakest) + ' ' + (Math.round(t.pct[['불', '물', '공기', '흙'].indexOf(t.weakest)] * 10) / 10) +
      '%입니다. 이 자리에서 먼저 손을 뻗는 단계가 아래 ' + ROMAN[idx] + '입니다. 단계는 순서대로 오지 않으며, 사람마다 머무는 자리가 다릅니다.</p>' +
      '<table class="rp-steps">' + rows + '</table>' +
      '<p class="rp-note">연금술의 비유는 진단이나 진료를 대신하지 않습니다. 이름과 뜻은 서양 연금술 문헌의 일곱 단계를 따랐고, 하소(Calcinatio)는 흑화(Nigredo)와 다른 단계로 적습니다.</p>' +
      '</section>';
  }

  function build(report) {
    clear();
    report = report || {};
    var b = (S.birth ? S.birth() : null) || {};
    var t = (window.ELEMENTS && b.y) ? window.ELEMENTS.tally(b) : null;
    var name = (b.name || '').trim();
    var plates = ['assets/img/poses/two-stars.jpg', 'assets/img/poses/card-fan.jpg',
      'assets/img/poses/staff.jpg', 'assets/img/poses/thread.jpg'];

    var chapters = (report.items || []).map(function (it, i) {
      var paras = (it.paras || []).map(function (p) { return '<p class="rp-p">' + esc(p) + '</p>'; }).join('');
      var act = it.action ? '<p class="rp-act">오늘 할 한 가지 — ' + esc(it.action) + '</p>' : '';
      return '<section class="rp-ch">' +
        '<div class="rp-ch-head">' +
          '<span class="rp-ch-no">' + (ROMAN[i] || (i + 1)) + '</span>' +
          '<div class="rp-ch-t"><h2>' + esc(it.title) + '</h2>' +
          '<p class="rp-ch-sub">' + NAME + ' · 종합 리포트</p></div>' +
          '<img class="rp-plate" src="' + plates[i % plates.length] + '" alt="">' +
        '</div>' + paras + act + '</section>';
    }).join('');

    var cross = (report.pages || []).map(function (pg, i) {
      var paras = paragraphsFromHTML(pg.html);
      return '<section class="rp-ch">' +
        '<div class="rp-ch-head">' +
          '<span class="rp-ch-no">' + (ROMAN[(report.items || []).length + i] || '·') + '</span>' +
          '<div class="rp-ch-t"><h2>' + esc(pg.title) + '</h2>' +
          '<p class="rp-ch-sub">겹쳐 읽기</p></div>' +
          '<img class="rp-plate" src="' + plates[(i + 2) % plates.length] + '" alt="">' +
        '</div>' + paras.map(function (p) { return '<p class="rp-p">' + esc(p) + '</p>'; }).join('') +
        '</section>';
    }).join('');

    var addon = report.addon ? alchemyChapter(t, b) : '';

    var root = document.createElement('div');
    root.id = 'rp';
    root.className = 'rp-root';
    root.innerHTML =
      '<div class="rp-frame" aria-hidden="true"><span class="c tl"></span><span class="c tr"></span><span class="c bl"></span><span class="c br"></span></div>' +
      /* 표지 */
      '<section class="rp-page rp-cover">' +
        sealHTML() +
        '<p class="rp-kicker">' + NAME + ' · 종합 리포트</p>' +
        '<h1 class="rp-title">한 권으로</h1>' +
        '<p class="rp-name">' + esc(name || '이름 없는 손님') + '</p>' +
        '<p class="rp-birth">' + esc(birthLine(b)) + '</p>' +
        '<div class="rp-cover-line"></div>' +
        '<p class="rp-issued">' + today() + ' 발행</p>' +
        '<p class="rp-site">' + esc(SITE) + '</p>' +
      '</section>' +
      /* 원소 구성 */
      (t ? '<section class="rp-page rp-fig">' +
        '<div class="rp-fig-head"><span class="rp-kicker">도판 Ⅰ</span>' +
        '<h2>네 원소의 구성</h2></div>' +
        ratioSVG(t) +
        '<p class="rp-p">태양·달·상승궁을 각 2점, 나머지 행성을 1점으로 세었습니다(합계 ' + t.total + '점' +
          (t.ascUsed ? '' : ' · 출생시간을 몰라 상승궁 제외') + '). 가장 많이 쓰는 쪽은 ' + esc(t.strongest) +
          ', 가장 덜 쓰는 쪽은 ' + esc(t.weakest) + '입니다.</p>' +
        '<p class="rp-note">점수와 원소는 사람을 규정하지 않습니다. 지금 무엇을 더 꺼내 쓰는지 보는 참고로만 적습니다.</p>' +
        '</section>' : '') +
      chapters + cross + addon +
      /* 마지막 장 */
      '<section class="rp-page rp-end">' +
        sealHTML() +
        '<p class="rp-end-t">이 리포트는 ' + esc(name || '당신') + ' 님을 위해 ' + today() + ' 에 작성되었습니다.</p>' +
        '<p class="rp-end-p">카드와 원소는 미래를 확정하지 않습니다. 적힌 것은 지금의 재료를 다르게 보는 한 가지 방법이고, 결정은 언제나 당신의 몫입니다.</p>' +
        '<p class="rp-site">' + esc(SITE) + '</p>' +
      '</section>';

    document.body.appendChild(root);
    document.documentElement.classList.add('rp-mode');
    return root;
  }

  function clear() {
    var n = document.getElementById('rp');
    if (n) n.remove();
    document.documentElement.classList.remove('rp-mode');
  }

  function open(report) {
    build(report);
    setTimeout(function () { window.print(); }, 140);
  }

  window.addEventListener('afterprint', clear);
  window.REPORT_PRINT = { build: build, open: open, clear: clear };
}());
