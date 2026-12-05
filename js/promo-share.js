/* 달빛 서재 · 공유 카드 (2026-12-04)
   ─────────────────────────────────────────────────────────────
   결과 화면과 보관함의 '공유'에서 열립니다.
     · 카드 세 규격 — 정사각 1080×1080(인스타 피드) · 세로 1080×1350(4:5) · 가로 1200×675(X 미리보기)
     · 휴대폰 공유시트(navigator.share + 파일)로 인스타그램·스레드·X·카톡·문자로 넘깁니다.
       미지원(데스크톱·구형)이면 카드 PNG 저장 · 문구 복사 · 링크 복사로 대신합니다.
     · X는 intent 링크(키·앱 등록 불필요)로 새 창을 엽니다.
     · 카드에는 생년월일시·금액·결제 정보를 넣지 않습니다. 사이트 이름·주소와 무료 진단 안내만.
   SNS SDK·계정 연동·자동 게시는 하지 않습니다.
*/
(function () {
  'use strict';

  var SITE_NAME = (window.SITE && window.SITE.name) || '달빛 서재';
  var SITE_LINE = (window.SITE && window.SITE.host) || 'daonwave323-dot.github.io/starlit-room';
  var BASE = (window.SITE && window.SITE.url) || 'https://daonwave323-dot.github.io/starlit-room/';
  var FREE_LINE = '생년월일시만 넣으면 무료로 원소 균형을 봅니다';
  var SERIF = '"Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR","Batang",serif';
  var SANS = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif';

  var FMTS = {
    square: { w: 1080, h: 1080, ko: '정사각 1:1 · 인스타 피드' },
    tall: { w: 1080, h: 1350, ko: '세로 4:5 · 인스타·스레드' },
    wide: { w: 1200, h: 675, ko: '가로 16:9 · X' }
  };

  var modal = null;
  var state = { data: null, fmt: 'square', canvas: null, blobs: {}, imgs: {} };

  /* ---------- 그리기 도구 ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function wrap(ctx, text, x, y, maxW, lh, maxLines) {
    var out = [], line = '';
    String(text || '').split(/\s+/).forEach(function (word) {
      var t = line ? line + ' ' + word : word;
      if (ctx.measureText(t).width <= maxW) { line = t; return; }
      if (line) out.push(line);
      var rest = word;
      while (ctx.measureText(rest).width > maxW && rest.length > 1) {
        var k = rest.length;
        while (k > 1 && ctx.measureText(rest.slice(0, k)).width > maxW) k--;
        out.push(rest.slice(0, k)); rest = rest.slice(k);
      }
      line = rest;
    });
    if (line) out.push(line);
    var lines = out.slice(0, maxLines || 3);
    lines.forEach(function (t, i) { ctx.fillText(t, x, y + i * lh); });
    return y + (lines.length - 1) * lh;
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + '. ' + ('0' + (d.getMonth() + 1)).slice(-2) + '. ' + ('0' + d.getDate()).slice(-2) + '.';
  }
  function loadImg(src) {
    return new Promise(function (res) {
      if (!src) return res(null);
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { res(null); };
      im.src = src;
    });
  }
  function fmtPct(v) {
    var n = Math.round(v * 10) / 10;
    return (n % 1 === 0) ? String(n) : n.toFixed(1);
  }
  function glyph(ctx, el, cx, cy, size, color) {
    ctx.save();
    ctx.strokeStyle = color || '#2A2723';
    ctx.lineWidth = Math.max(size * 0.05, 1.2);
    ctx.lineJoin = 'round';
    var s = size / 24;
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(s, s);
    ctx.beginPath();
    if (el === '물' || el === '흙') { ctx.moveTo(12, 21); ctx.lineTo(3, 5); ctx.lineTo(21, 5); }
    else { ctx.moveTo(12, 3); ctx.lineTo(21, 19); ctx.lineTo(3, 19); }
    ctx.closePath(); ctx.stroke();
    if (el === '물') {
      ctx.beginPath(); ctx.moveTo(7, 12); ctx.quadraticCurveTo(9.5, 10.4, 12, 12);
      ctx.quadraticCurveTo(14.5, 13.6, 17, 12); ctx.stroke();
    } else if (el === '공기' || el === '흙') {
      ctx.beginPath(); ctx.moveTo(5.5, 11); ctx.lineTo(18.5, 11); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(12, 8.5); ctx.lineTo(12, 14); ctx.stroke();
    }
    ctx.restore();
  }
  function drawPhoto(ctx, img, x, y, w, h, r) {
    if (!img) {
      ctx.fillStyle = '#EFE4C8'; roundRect(ctx, x, y, w, h, r); ctx.fill();
      return;
    }
    ctx.save();
    roundRect(ctx, x, y, w, h, r); ctx.clip();
    ctx.fillStyle = '#EFE4C8'; ctx.fillRect(x, y, w, h);
    var sc = Math.max(w / img.width, h / img.height);
    var dw = img.width * sc, dh = img.height * sc;
    /* 위쪽 12%를 기준으로 잘라 얼굴과 손의 플라스크가 남게 합니다. */
    var dx = x + (w - dw) / 2;
    var dy = y - (dh - h) * 0.15;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
    ctx.strokeStyle = 'rgba(201,183,138,.95)'; ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, r); ctx.stroke();
  }
  function frame(ctx, W, H) {
    ctx.fillStyle = '#FBF3DC'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#C9B78A'; ctx.lineWidth = 3;
    roundRect(ctx, 16, 16, W - 32, H - 32, 24); ctx.stroke();
  }
  function head(ctx, W, x, y, dark) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E3A31'; ctx.font = '700 34px ' + SERIF;
    ctx.fillText(SITE_NAME, x, y);
    ctx.fillStyle = '#8C6B22'; ctx.font = '700 14px ' + SANS;
    ctx.fillText('STARLIT  ROOM', x, y + 26);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8C9A93'; ctx.font = '400 18px ' + SANS;
    ctx.fillText(today(), W - x, y);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(201,183,138,.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y + 46); ctx.lineTo(W - x, y + 46); ctx.stroke();
  }
  function footLines(ctx, W, H, x) {
    ctx.strokeStyle = 'rgba(201,183,138,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, H - 96); ctx.lineTo(W - x, H - 96); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2F5445'; ctx.font = '700 21px ' + SANS;
    ctx.fillText(SITE_NAME + ' · ' + SITE_LINE, x, H - 60);
    ctx.fillStyle = '#8C6B22'; ctx.font = '600 19px ' + SANS;
    ctx.fillText(FREE_LINE, x, H - 32);
  }
  function bars(ctx, o, x, y, w, h, opt) {
    opt = opt || {};
    var ratios = o.ratios || [];
    var gap = opt.gap || 26;
    var bw = (w - gap * 3) / 4;
    var maxP = Math.max.apply(null, ratios.map(function (r) { return r.pct; }));
    ratios.forEach(function (r, i) {
      var bx = x + i * (bw + gap);
      var weak = r.ko === (o.weak || {}).ko;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1E3A31'; ctx.font = '700 ' + (opt.num || 30) + 'px ' + SERIF;
      ctx.fillText(fmtPct(r.pct) + '%', bx + bw / 2, y - 14);
      ctx.strokeStyle = '#E2D3AE'; ctx.lineWidth = 2;
      roundRect(ctx, bx, y, bw, h, 8); ctx.stroke();
      var fh = Math.max(Math.round((r.pct / maxP) * (h - 6)), 10);
      ctx.fillStyle = weak ? '#B08A3E' : '#4E6E5C';
      roundRect(ctx, bx + 3, y + h - 3 - fh, bw - 6, fh, 5); ctx.fill();
      if (opt.glyph !== false) {
        glyph(ctx, r.ko, bx + bw / 2, y + h + 34, opt.glyphSize || 28, weak ? '#8C6B22' : '#2A2723');
        ctx.fillStyle = weak ? '#8C6B22' : '#1E3A31'; ctx.font = '700 22px ' + SERIF;
        ctx.fillText(r.ko, bx + bw / 2, y + h + 84);
      }
    });
    ctx.textAlign = 'left';
  }

  /* ---------- 카드 세 규격 ---------- */
  function drawSquare(o) {
    var W = 1080, H = 1080, c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    frame(ctx, W, H);
    head(ctx, W, 64, 92);
    drawPhoto(ctx, state.imgs.art, 64, 168, W - 128, 340, 16);
    ctx.fillStyle = '#8C6B22'; ctx.font = '700 17px ' + SANS;
    ctx.fillText(o.kind || '', 64, 552);
    ctx.fillStyle = '#1E3A31'; ctx.font = '700 40px ' + SERIF;
    ctx.fillText(o.title || '나의 네 원소', 64, 596);
    if (o.sub) {
      ctx.fillStyle = '#4E6E5C'; ctx.font = '400 19px ' + SANS;
      wrap(ctx, o.sub, 64, 628, W - 128, 26, 1);
    }
    if ((o.ratios || []).length === 4) {
      bars(ctx, o, 64, 700, W - 128, 120, { num: 28, glyphSize: 26 });
      if (o.weak && o.weak.line) {
        ctx.fillStyle = '#333B32'; ctx.font = '400 19px ' + SANS;
        wrap(ctx, o.weak.line, 64, 952, W - 128, 26, 1);
      }
    } else if (o.line) {
      ctx.fillStyle = '#1E3A31'; ctx.font = '700 26px ' + SERIF;
      wrap(ctx, o.line, 64, 700, W - 128, 38, 3);
    }
    footLines(ctx, W, H, 64);
    return c;
  }

  function drawTall(o) {
    var W = 1080, H = 1350, c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    frame(ctx, W, H);
    head(ctx, W, 64, 96);
    drawPhoto(ctx, state.imgs.art, 64, 176, W - 128, 420, 18);
    ctx.fillStyle = '#8C6B22'; ctx.font = '700 18px ' + SANS;
    ctx.fillText(o.kind || '', 64, 646);
    ctx.fillStyle = '#1E3A31'; ctx.font = '700 44px ' + SERIF;
    ctx.fillText(o.title || '나의 네 원소', 64, 694);
    if (o.sub) {
      ctx.fillStyle = '#4E6E5C'; ctx.font = '400 21px ' + SANS;
      wrap(ctx, o.sub, 64, 728, W - 128, 29, 1);
    }
    if ((o.ratios || []).length === 4) {
      bars(ctx, o, 64, 826, W - 128, 148, { num: 32, glyphSize: 30 });
      if (o.weak && o.weak.line) {
        ctx.fillStyle = '#1E3A31'; ctx.font = '700 25px ' + SERIF;
        ctx.fillText('가장 덜 쓰는 원소 — ' + o.weak.ko + ' ' + fmtPct(o.weak.pct) + '%', 64, 1108);
        ctx.fillStyle = '#333B32'; ctx.font = '400 21px ' + SANS;
        wrap(ctx, o.weak.line, 64, 1140, W - 128, 29, 1);
      }
    } else if (o.line) {
      ctx.fillStyle = '#1E3A31'; ctx.font = '700 28px ' + SERIF;
      wrap(ctx, o.line, 64, 880, W - 128, 42, 4);
    }
    footLines(ctx, W, H, 64);
    return c;
  }

  function drawWide(o) {
    var W = 1200, H = 675, c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    frame(ctx, W, H);
    head(ctx, W, 52, 82);
    drawPhoto(ctx, state.imgs.art, 52, 148, 386, 420, 16);
    var x = 474, rw = W - 52 - x;
    ctx.fillStyle = '#8C6B22'; ctx.font = '700 16px ' + SANS;
    ctx.fillText(o.kind || '', x, 190);
    ctx.fillStyle = '#1E3A31'; ctx.font = '700 38px ' + SERIF;
    wrap(ctx, o.title || '나의 네 원소', x, 232, rw, 44, 1);
    if (o.sub) {
      ctx.fillStyle = '#4E6E5C'; ctx.font = '400 19px ' + SANS;
      wrap(ctx, o.sub, x, 268, rw, 26, 1);
    }
    if ((o.ratios || []).length === 4) {
      var rows = o.ratios, ry = 318, rh = 54, nameW = 66, pctW = 84;
      var maxP = Math.max.apply(null, rows.map(function (r) { return r.pct; }));
      rows.forEach(function (r) {
        var weak = r.ko === (o.weak || {}).ko;
        ctx.textAlign = 'left';
        ctx.fillStyle = weak ? '#8C6B22' : '#1E3A31'; ctx.font = '700 21px ' + SERIF;
        ctx.fillText(r.ko, x, ry + 28);
        var tx = x + nameW, tw = rw - nameW - pctW;
        ctx.fillStyle = '#F2E7CB';
        roundRect(ctx, tx, ry + 8, tw, 22, 6); ctx.fill();
        ctx.fillStyle = weak ? '#B08A3E' : '#4E6E5C';
        roundRect(ctx, tx, ry + 8, Math.max(tw * (r.pct / maxP), 12), 22, 6); ctx.fill();
        ctx.textAlign = 'right';
        ctx.fillStyle = '#2F5445'; ctx.font = '700 19px ' + SANS;
        ctx.fillText(fmtPct(r.pct) + '%', x + rw, ry + 28);
        ry += rh;
      });
      ctx.textAlign = 'left';
    } else if (o.line) {
      ctx.fillStyle = '#1E3A31'; ctx.font = '700 23px ' + SERIF;
      wrap(ctx, o.line, x, 350, rw, 34, 3);
    }
    ctx.strokeStyle = 'rgba(201,183,138,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(52, H - 66); ctx.lineTo(W - 52, H - 66); ctx.stroke();
    ctx.fillStyle = '#2F5445'; ctx.font = '700 18px ' + SANS;
    ctx.fillText(SITE_NAME + ' · ' + SITE_LINE, 52, H - 38);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8C6B22'; ctx.font = '600 17px ' + SANS;
    ctx.fillText(FREE_LINE, W - 52, H - 38);
    ctx.textAlign = 'left';
    return c;
  }

  function drawCard(o, fmt) {
    if (fmt === 'wide') return drawWide(o);
    if (fmt === 'tall') return drawTall(o);
    return drawSquare(o);
  }

  /* ---------- 문구 ---------- */
  function siteWords(o) {
    var w = o.weak || {};
    if (w.ko && typeof w.pct === 'number') {
      return { weak: w.ko + ' ' + fmtPct(w.pct) + '%', strong: o.strongKo ? o.strongKo + ' ' + fmtPct(o.strongPct) + '%' : null, has: true };
    }
    return { has: false };
  }
  function captionShort(o) {
    var w = siteWords(o);
    var head = '불·물·공기·흙으로 나눈 제 재료는 ' + (w.has ? ('가장 얇은 쪽이 ' + w.weak + '이었습니다.') : (o.line || '')) +
      ' 얇은 쪽을 오늘 하나만 꺼내 쓰려고요.';
    return head + '\n' + FREE_LINE + '\n' + BASE;
  }
  function captionInsta(o) {
    var w = siteWords(o);
    var lines = [];
    lines.push('제 차트를 네 원소로 나눠 봤습니다.');
    if (w.has) lines.push('가장 얇은 쪽은 ' + w.weak + ', 가장 두꺼운 쪽은 ' + (w.strong || '다른 원소') + '이었어요.');
    lines.push('얇다고 모자란 게 아니라, 지금 덜 꺼내 쓰고 있다는 뜻이라고 하더라고요.');
    lines.push('오늘은 그 재료 하나만 작게 꺼내 보는 중입니다.');
    lines.push(FREE_LINE + ' — ' + SITE_LINE);
    lines.push('#달빛 서재 #원소균형 #점성술 #타로 #자기이해');
    return lines.join('\n');
  }
  function captionX(o) {
    var w = siteWords(o);
    var t = '불·물·공기·흙으로 나눠 보니 ' +
      (w.has ? ('가장 얇은 쪽은 ' + w.weak + ', 두꺼운 쪽은 ' + (w.strong || '다른 원소') + '.') : (o.line || '제 재료를 다시 봤습니다.')) +
      ' 얇은 쪽을 하나만 꺼내 쓰는 중입니다. #달빛 서재 #원소균형';
    return t;
  }

  /* ---------- 시트 ---------- */
  function build() {
    if (modal) return modal;
    var d = document.createElement('div');
    d.className = 'ps';
    d.innerHTML =
      '<div class="ps-bg" data-ps-close></div>' +
      '<div class="ps-sheet" role="dialog" aria-modal="true" aria-labelledby="psTitle">' +
        '<div class="ps-hd"><div><p class="k">공유 카드</p><h2 id="psTitle">이미지와 문구로 남기기</h2></div>' +
          '<button class="ps-x" type="button" data-ps-close aria-label="닫기">×</button></div>' +
        '<div class="ps-body">' +
          '<div class="ps-prev" id="psPrev"></div>' +
          '<div class="ps-fmts" role="tablist" aria-label="카드 규격">' +
            '<button type="button" class="on" data-fmt="square">정사각 1:1</button>' +
            '<button type="button" data-fmt="tall">세로 4:5</button>' +
            '<button type="button" data-fmt="wide">가로 16:9 · X</button>' +
          '</div>' +
          '<div class="ps-acts">' +
            '<button class="ps-b main" type="button" data-ps-share hidden>공유하기</button>' +
            '<button class="ps-b" type="button" data-ps-save>카드 이미지 저장</button>' +
            '<button class="ps-b" type="button" data-ps-x>X에 올리기</button>' +
          '</div>' +
          '<p class="ps-msg" id="psMsg" role="status"></p>' +
          '<p class="ps-k">붙여넣을 링크</p>' +
          '<input class="ps-link" id="psLink" readonly aria-label="공유 링크">' +
          '<div class="ps-acts2">' +
            '<button class="ps-b" type="button" data-cap="short">짧은 문구 복사</button>' +
            '<button class="ps-b" type="button" data-cap="insta">인스타 문구 복사</button>' +
            '<button class="ps-b" type="button" data-cap="x">X 문구 복사</button>' +
            '<button class="ps-b" type="button" data-ps-copy>링크 복사</button>' +
          '</div>' +
          '<div class="ps-kakao">' +
            '<button type="button" disabled aria-disabled="true">카카오톡으로 보내기</button>' +
            '<span>카카오 공유는 키 등록 후 사용할 수 있습니다. 지금은 위 링크와 문구를 복사해 붙여넣어 주세요.</span>' +
          '</div>' +
          '<p class="ps-note">카드에는 생년월일·출생시간과 금액이 들어가지 않습니다. 저장한 이미지는 갤러리에서 골라 올리시면 됩니다. 자동 게시는 하지 않습니다.</p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(d);
    modal = d;

    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-ps-close]')) { close(); return; }
      var fb = e.target.closest('[data-fmt]');
      if (fb) { setFmt(fb.getAttribute('data-fmt')); return; }
      if (e.target.closest('[data-ps-save]')) { save(); return; }
      if (e.target.closest('[data-ps-copy]')) { copyText(state.link, '링크를 복사했습니다.'); return; }
      if (e.target.closest('[data-ps-share]')) { nativeShare(); return; }
      if (e.target.closest('[data-ps-x]')) { toX(); return; }
      var cp = e.target.closest('[data-cap]');
      if (cp) {
        var k = cp.getAttribute('data-cap');
        var txt = k === 'insta' ? captionInsta(state.data) : k === 'x' ? captionX(state.data) : captionShort(state.data);
        copyText(txt, '문구를 복사했습니다 — 붙여넣어 주세요.');
        return;
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && modal.classList.contains('on')) close();
    });
    return d;
  }

  function msg(t) { var m = modal.querySelector('#psMsg'); if (m) m.textContent = t || ''; }

  function setFmt(f) {
    if (!FMTS[f]) return;
    state.fmt = f;
    [].forEach.call(modal.querySelectorAll('[data-fmt]'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-fmt') === f);
    });
    render();
  }

  function render() {
    var o = state.data || {};
    var jobs = [];
    if (o.art && !state.imgs.art) jobs.push(loadImg(o.art).then(function (im) { state.imgs.art = im; }));
    Promise.all(jobs).then(function () {
      var c = drawCard(o, state.fmt);
      state.canvas = c;
      c.className = 'ps-canvas' + ' f-' + state.fmt;
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', (o.kind || '') + ' ' + (o.title || '') + ' 공유 카드 미리보기');
      var host = modal.querySelector('#psPrev');
      host.innerHTML = '';
      host.appendChild(c);
      /* 공유시트는 클릭 순간 바로 불려야 해서(PNG 변환 지연) 미리 blob을 만들어 둡니다. */
      c.toBlob(function (b) { state.blobs[state.fmt] = b; }, 'image/png');
    });
  }

  function nameOf() {
    var o = state.data || {};
    var t = (o.fileTag || o.kind || 'card').replace(/[\\/:*?"<>|\s]+/g, '-');
    return SITE_NAME + '-' + t + '-' + state.fmt + '-' + new Date().toISOString().slice(0, 10) + '.png';
  }
  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
  }
  function save() {
    var blob = state.blobs[state.fmt] || null;
    if (!blob) {
      if (!state.canvas) return;
      state.canvas.toBlob(function (b) { if (b) { download(b, nameOf()); msg('PNG로 저장했습니다 — 갤러리에서 골라 올려 주세요.'); } });
      return;
    }
    download(blob, nameOf());
    msg('PNG로 저장했습니다 — 갤러리에서 골라 올려 주세요.');
  }

  function doShare(blob) {
    var f = null;
    try { f = new File([blob], nameOf(), { type: 'image/png' }); } catch (e) { f = null; }
    var text = captionShort(state.data);
    if (!f || !navigator.share) { save(); msg('이 브라우저는 이미지 공유를 지원하지 않아 PNG로 저장했습니다. 앱에서 골라 올려 주세요.'); return; }
    if (navigator.canShare && !navigator.canShare({ files: [f] })) {
      save();
      msg('이 브라우저는 이미지 공유를 지원하지 않아 PNG로 저장했습니다. 앱에서 골라 올려 주세요.');
      return;
    }
    navigator.share({ files: [f], title: SITE_NAME, text: text }).catch(function (err) {
      if (err && err.name === 'AbortError') return;
      save();
      msg('공유 창을 열지 못해 PNG로 저장했습니다. 저장한 이미지를 앱에서 골라 올려 주세요.');
    });
  }
  function nativeShare() {
    /* blob이 아직 없으면(첫 렌더 직후) 만들어서 바로 넘깁니다. */
    var blob = state.blobs[state.fmt];
    if (blob) { doShare(blob); return; }
    if (!state.canvas) { save(); return; }
    msg('카드를 만드는 중입니다…');
    state.canvas.toBlob(function (b) {
      if (!b) { save(); return; }
      state.blobs[state.fmt] = b;
      doShare(b);
    }, 'image/png');
  }
  function toX() {
    var t = captionX(state.data);
    var url = 'https://x.com/intent/tweet?text=' + encodeURIComponent(t) + '&url=' + encodeURIComponent(state.link);
    var w = window.open(url, '_blank');
    try { if (w) w.opener = null; } catch (err) {}
    if (!w) copyText(t, '팝업이 막혔습니다 — 문구를 복사했으니 브라우저에서 직접 붙여넣어 주세요.');
    else msg('X 창을 열었습니다 — 카드 이미지는 \'카드 이미지 저장\'으로 받아 첨부해 주세요.');
  }
  function copyText(t, okMsg) {
    function done() { msg(okMsg); }
    function fallback() {
      var a = document.createElement('textarea');
      a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select();
      try { document.execCommand('copy'); done(); }
      catch (e) { msg('복사가 막혔습니다 — 길게 눌러 직접 복사해 주세요.'); }
      a.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(done, fallback);
    } else fallback();
  }
  function close() {
    if (!modal) return;
    modal.classList.remove('on');
    document.body.classList.remove('lock');
  }
  function open(o) {
    build();
    state.data = o || {};
    state.link = o.link || BASE;
    state.imgs = {};
    state.blobs = {};
    state.fmt = 'square';
    [].forEach.call(modal.querySelectorAll('[data-fmt]'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-fmt') === 'square');
    });
    modal.querySelector('#psLink').value = state.link;
    var sh = modal.querySelector('[data-ps-share]');
    if (sh) sh.hidden = !(navigator.share && typeof File !== 'undefined');
    msg('');
    modal.classList.add('on');
    document.body.classList.add('lock');
    render();
    setTimeout(function () { var x = modal.querySelector('.ps-x'); if (x) x.focus(); }, 60);
  }

  window.PROMO = {
    open: open,
    card: drawCard,                 /* 검증용 — 콘솔에서 카드만 그려 볼 때 */
    captionX: captionX,
    link: function (hash) { return BASE + (hash || ''); },
    fmts: FMTS, SITE_LINE: SITE_LINE, FREE_LINE: FREE_LINE
  };
}());
