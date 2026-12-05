/* 별빛 서재 · 공유 카드 (2026-12-02)
   SNS에 계속 올릴 수 있는 카드 한 벌을 캔버스로 그립니다.
   - 규격 셋: 피드 4:5(1080×1350) · 스토리 9:16(1080×1920) · 정사각 1:1(1080×1080)
   - 종류 넷: 오늘의 운세 · 궁합 · 별자리 · 타로 (data.type 으로 자동)
   - 루나 그림 넣기/빼기 두 가지
   - 저장(PNG) · Web Share(모바일에서 인스타·스레드·X 앱 목록) · 문구 복사 · 앱으로 넘기기 링크
   자동 게시는 하지 않습니다(플랫폼 API 토큰이 필요한 일이라 정적 사이트에서는 불가). */
(function () {
  'use strict';
  var FMTS = {
    feed: { w: 1080, h: 1350, ko: '피드 4:5', tag: 'insta' },
    story: { w: 1080, h: 1920, ko: '스토리 9:16', tag: 'story' },
    square: { w: 1080, h: 1080, ko: '정사각 1:1', tag: 'square' },
    /* 가로는 출생차트 카드에서만 씁니다(원판이 옆으로 놓이는 자리). */
    wide: { w: 1200, h: 675, ko: '가로 16:9', tag: 'wide', only: 'chart' }
  };
  /* 사이트 주소는 js/site-config.js 한 곳에서만 읽습니다(2026-12-04). */
  var SITE = (window.SITE && window.SITE.host) || 'daonwave323-dot.github.io/starlit-room';
  var SERIF = '"Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR","Batang",serif';
  var SANS = '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif';
  var AX = ['중심', '감정', '사고', '관계', '추진', '성장'];

  /* ---------- 작은 도구 ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function linesOf(ctx, text, maxW) {
    var out = [], line = '';
    String(text || '').split(/\s+/).forEach(function (word) {
      var t = line ? line + ' ' + word : word;
      if (ctx.measureText(t).width <= maxW) { line = t; return; }
      if (line) out.push(line);
      line = '';
      var rest = word;
      while (ctx.measureText(rest).width > maxW && rest.length > 1) {
        var k = rest.length;
        while (k > 1 && ctx.measureText(rest.slice(0, k)).width > maxW) k--;
        out.push(rest.slice(0, k)); rest = rest.slice(k);
      }
      line = rest;
    });
    if (line) out.push(line);
    return out;
  }
  function wrap(ctx, text, x, y, maxW, lh, maxLines) {
    var lines = linesOf(ctx, text, maxW).slice(0, maxLines || 4);
    lines.forEach(function (t, i) { ctx.fillText(t, x, y + i * lh); });
    return y + (lines.length - 1) * lh;
  }
  function todayText() {
    var d = new Date();
    return d.getFullYear() + '. ' + ('0' + (d.getMonth() + 1)).slice(-2) + '. ' + ('0' + d.getDate()).slice(-2) + '. ' +
      '일월화수목금토'[d.getDay()];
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

  /* ---------- 배경 ---------- */
  function bg(ctx, W, H) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#FDF8E9'); g.addColorStop(.55, '#FAF1DB'); g.addColorStop(1, '#F5E8CC');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* 옅은 별 점 — 매번 같은 자리(난수 없이) */
    ctx.fillStyle = 'rgba(140,107,34,.16)';
    for (var i = 0; i < 26; i++) {
      var x = ((i * 337) % (W - 160)) + 80, y = ((i * 613) % (H - 200)) + 100;
      var r = (i % 3 === 0) ? 2.6 : 1.6;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(201,183,138,.95)'; ctx.lineWidth = 4;
    roundRect(ctx, 30, 30, W - 60, H - 60, 40); ctx.stroke();
  }

  function header(ctx, W, data) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E3A31'; ctx.font = '700 40px ' + SERIF;
    ctx.fillText('별빛 서재', 84, 128);
    ctx.fillStyle = '#8C6B22'; ctx.font = '600 22px ' + SANS;
    ctx.fillText((data.kind || '오늘의 카드'), 84, 168);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8C9A93'; ctx.font = '400 24px ' + SANS;
    ctx.fillText(data.date || todayText(), W - 84, 128);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(201,183,138,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(84, 206); ctx.lineTo(W - 84, 206); ctx.stroke();
  }

  function footer(ctx, W, H, noSite) {
    ctx.strokeStyle = 'rgba(201,183,138,.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(84, H - 176); ctx.lineTo(W - 84, H - 176); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2F5445'; ctx.font = '700 26px ' + SANS;
    ctx.fillText('별빛 서재' + (noSite ? '' : ' · ' + SITE), 84, H - 118);
    ctx.fillStyle = '#8C9A93'; ctx.font = '400 21px ' + SANS;
    ctx.fillText('참고용입니다 · 결정은 언제나 당신의 몫', 84, H - 78);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8C6B22'; ctx.font = '600 21px ' + SANS;
    ctx.fillText('매일 새 카드', W - 84, H - 78);
    ctx.textAlign = 'left';
  }

  function luna(ctx, img, x, y, w, h) {
    if (!img) return;
    ctx.save();
    roundRect(ctx, x, y, w, h, 26);
    ctx.clip();
    ctx.fillStyle = '#FBF4DE'; ctx.fillRect(x, y, w, h);
    var s = Math.max(w / img.width, h / img.height);
    var iw = img.width * s, ih = img.height * s;
    ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    ctx.restore();
    ctx.strokeStyle = 'rgba(201,183,138,.95)'; ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 26); ctx.stroke();
  }

  function gauge(ctx, x, y, w, score, band) {
    var h = 14;
    ctx.fillStyle = '#EDE1C2'; roundRect(ctx, x, y, w, h, 99); ctx.fill();
    var p = Math.max(0, Math.min(100, score));
    var g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#D9C893'); g.addColorStop(.55, '#8C9A5E'); g.addColorStop(1, '#2F5445');
    ctx.fillStyle = g; roundRect(ctx, x, y, Math.max(20, w * p / 100), h, 99); ctx.fill();
    ctx.fillStyle = '#1E3A31'; ctx.font = '700 26px ' + SANS;
    ctx.fillText(String(score) + '°', x, y - 14);
    ctx.textAlign = 'right'; ctx.fillStyle = '#8C6B22'; ctx.font = '600 24px ' + SANS;
    ctx.fillText(band || '오늘 온도', x + w, y - 14); ctx.textAlign = 'left';
  }

  function radar(ctx, cx, cy, R, values) {
    var n = values.length;
    function pt(i, v) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      return [cx + Math.cos(a) * R * v, cy + Math.sin(a) * R * v];
    }
    ctx.strokeStyle = 'rgba(201,183,138,.95)'; ctx.lineWidth = 2;
    [1, .66, .33].forEach(function (k) {
      ctx.beginPath();
      for (var i = 0; i < n; i++) {
        var p = pt(i, k);
        if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
      }
      ctx.closePath(); ctx.stroke();
    });
    for (var i = 0; i < n; i++) {
      var e = pt(i, 1);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(e[0], e[1]);
      ctx.strokeStyle = 'rgba(239,228,200,1)'; ctx.stroke();
    }
    ctx.beginPath();
    values.forEach(function (v, i) {
      var p = pt(i, Math.max(0.12, Math.min(1, v)));
      if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
    });
    ctx.closePath();
    ctx.fillStyle = 'rgba(110,140,94,.22)'; ctx.fill();
    ctx.strokeStyle = '#2F5445'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#1E3A31'; ctx.font = '500 24px ' + SANS; ctx.textAlign = 'center';
    for (var j = 0; j < n; j++) {
      var p2 = pt(j, 1.24);
      ctx.fillText(['애정', '대화', '감정', '추진', '생활', '성장'][j] || '', p2[0], p2[1] + 8);
    }
    ctx.textAlign = 'left';
  }

  /* ---------- 출생차트 카드 (2026-12-05) ----------
     카드의 주인공은 출생차트 원판 하나입니다. 화면의 원판(js/core.js wheelSVG)과 같은 자리에
     같은 방식으로 12궁 띠와 행성 열 개를 canvas에 다시 그립니다.
     아래에 태양·달·상승궁 세 줄 — 무료로 공개한 별자리 이름과 성격 한 줄만 적습니다.
     생년월일시·이름·금액, 그리고 결제로 연 본편 문장은 카드에 넣지 않습니다. */
  var INK = '#2A2723', GOLD_C = '#B08A3E', GOLDD_C = '#8C6B22', LEAF_C = '#3E5A4C', DIM_C = '#9C8B62';

  function symbolFont(px) {
    return px + 'px "Noto Sans Symbols 2","Segoe UI Symbol","Apple Symbols","DejaVu Sans",' + SERIF;
  }

  function wheelCanvas(ctx, cx, cy, R, ch) {
    var SL = window.SL || {};
    var SIGNS = SL.SIGNS || [];
    var SG = SL.SIGN_GLYPH || {}, SK = SL.SIGN_KO || {}, PG = SL.PGLYPH || {};
    var asc = (ch && ch.asc && typeof ch.asc.lon === 'number') ? ch.asc.lon : 0;
    function ang(lon) { return (180 - (lon - asc)) * Math.PI / 180; }
    function pt(lon, r) { return [cx + r * Math.cos(ang(lon)), cy - r * Math.sin(ang(lon))]; }
    function ringLine(r, w) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = GOLD_C; ctx.lineWidth = w; ctx.stroke();
    }
    function txt(str, p, px, color, align) {
      ctx.font = symbolFont(px);
      ctx.fillStyle = color;
      ctx.textAlign = align || 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(str, p[0], p[1]);
      ctx.textBaseline = 'alphabetic';
    }
    var R1 = R, R2 = R * 0.983, RZ = R * 0.94, RZin = R * 0.74, RHin = R * 0.62, RC = R * 0.307;

    /* 종이 — 옅은 사선 해칭 */
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R1, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFCF3'; ctx.fill();
    ctx.clip();
    ctx.strokeStyle = 'rgba(42,39,35,.05)';
    ctx.lineWidth = Math.max(1, R * 0.008);
    for (var gx = -R1 * 2; gx < R1 * 2; gx += R * 0.032) {
      ctx.beginPath(); ctx.moveTo(cx + gx, cy - R1); ctx.lineTo(cx + gx + R1 * 2, cy + R1); ctx.stroke();
    }
    ctx.restore();

    /* 1도 눈금 */
    for (var d = 0; d < 360; d++) {
      var isT = d % 30 === 0, isF = d % 5 === 0;
      var len = isT ? R * 0.053 : (isF ? R * 0.024 : R * 0.012);
      var a1 = pt(d, R2), a2 = pt(d, R2 - len);
      ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]);
      ctx.strokeStyle = GOLD_C;
      ctx.globalAlpha = isF ? .95 : .6;
      ctx.lineWidth = Math.max(.8, R * (isT ? .0058 : isF ? .0036 : .0022));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ringLine(R1, Math.max(1.6, R * 0.009));
    ringLine(R2, Math.max(1, R * 0.005));
    ringLine(RZ, Math.max(1, R * 0.006));
    ringLine(RZin, Math.max(1, R * 0.006));
    ringLine(RHin, Math.max(1, R * 0.006));
    ringLine(RC, Math.max(1, R * 0.006));
    ringLine(RZ - R * 0.011, Math.max(.6, R * 0.0028));
    ringLine(RZin - R * 0.011, Math.max(.6, R * 0.0028));

    /* 12궁 — 띠 안은 기호, 안쪽 고리에 이름 */
    for (var i = 0; i < 12; i++) {
      var b0 = i * 30;
      var q1 = pt(b0, RZ), q2 = pt(b0, RZin);
      ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]);
      ctx.strokeStyle = GOLD_C; ctx.lineWidth = Math.max(1, R * 0.004); ctx.stroke();
      txt(SG[SIGNS[i]] || '', pt(b0 + 15, R * 0.895), R * 0.075, GOLDD_C);
      txt((SK[SIGNS[i]] || '').replace('자리', ''), pt(b0 + 15, R * 0.772), Math.max(R * 0.048, 11), GOLDD_C);
    }

    /* 하우스 — 1·4·7·10 굵게 */
    (ch && ch.houses || []).forEach(function (h) {
      var major = (h.n === 1 || h.n === 4 || h.n === 7 || h.n === 10);
      var p1 = pt(h.cusp, RZin), p2 = pt(h.cusp, major ? RC : RHin);
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
      ctx.strokeStyle = major ? LEAF_C : GOLD_C;
      ctx.lineWidth = Math.max(.9, R * (major ? .0038 : .0017));
      ctx.stroke();
      var t = pt(h.cusp + (major ? 7 : 15), R * 0.68);
      if (major) txt((h.deg != null ? h.deg : Math.round(((h.cusp % 30) + 30) % 30)) + '\u00B0', t, R * 0.062, LEAF_C, 'center');
      else txt(String(h.n), t, R * 0.058, DIM_C);
    });

    /* 행성 열 개 — 겹치면 안쪽 고리로, 도수·역행 표기 */
    var list = (ch && ch.planets || []).slice().sort(function (a, b) { return a.lon - b.lon; });
    var used = [];
    list.forEach(function (p) {
      function taken(rad) {
        return used.some(function (u) {
          var dd = Math.abs(((u.lon - p.lon) % 360 + 540) % 360 - 180);
          return u.rad === rad && dd < 11;
        });
      }
      var rad = taken(R * 0.56) ? (taken(R * 0.44) ? R * 0.56 : R * 0.44) : R * 0.56;
      var lon = p.lon;
      if (rad === R * 0.56 && taken(R * 0.56)) lon = p.lon + 7;
      used.push({ lon: lon, rad: rad });
      var q = pt(lon, rad);
      var dq = pt(lon, rad === R * 0.56 ? R * 0.465 : R * 0.373);
      ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(dq[0], dq[1]);
      ctx.strokeStyle = LEAF_C; ctx.lineWidth = Math.max(.7, R * 0.0028); ctx.stroke();
      ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(1.6, R * 0.006), 0, Math.PI * 2);
      ctx.fillStyle = LEAF_C; ctx.fill();
      txt(PG[p.key] || '\u00B7', q, R * 0.082, INK);
      txt(p.deg + '\u00B0' + (p.retro ? '\u211E' : ''), dq, R * 0.054, LEAF_C);
    });

    /* 중심 — 태양·달·상승 한 줄씩(화면 원판과 같은 자리). 작은 카드에서는 생략 */
    if (R >= 250) {
      var pl = (ch && ch.planets) || [];
      var sunP = pl[0], moonP = pl[1];
      var lines = [];
      if (sunP) lines.push('\u2609 ' + (sunP.signKo || '').replace('자리', '') + ' ' + sunP.deg + '\u00B0');
      if (moonP) lines.push('\u263D ' + (moonP.signKo || '').replace('자리', '') + ' ' + moonP.deg + '\u00B0');
      lines.push(ch && ch.asc ? 'ASC ' + (ch.asc.signKo || '').replace('자리', '') + ' ' + ch.asc.deg + '\u00B0' : 'ASC \u2014');
      lines.forEach(function (t, i) {
        txt(t, [cx, cy + (i - 1) * R * 0.082], R * 0.046, GOLDD_C);
      });
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(2.6, R * 0.014), 0, Math.PI * 2);
      ctx.fillStyle = GOLD_C; ctx.fill();
    }
    ctx.textAlign = 'left';
  }

  /* 태양·달·상승궁 세 줄 — 아래를 기준으로 쌓아 올려 겹침을 막습니다 */
  function axisRows(ctx, x, bottomY, maxW, rows, kS, tS, spread, topY) {
    var gap = Math.round(tS * 0.75);
    var lead = Math.round(tS * 1.35);
    var step = Math.round(tS * 1.32);
    var between = Math.round(tS * (spread ? 0.9 : 0.45)) + (spread || 0);
    var items = rows.map(function (r) {
      var label = r.k + '  ' + r.sign;
      ctx.font = '700 ' + kS + 'px ' + SERIF;
      var lw = ctx.measureText(label).width;
      ctx.font = '400 ' + tS + 'px ' + SANS;
      var avail = maxW - lw - gap;
      var lines = avail > tS * 6 ? linesOf(ctx, r.t, avail) : null;
      if (!lines || lines.length > 2) {
        return { label: label, lw: lw, own: true, lines: linesOf(ctx, r.t, maxW).slice(0, 2) };
      }
      return { label: label, lw: lw, own: false, lines: lines };
    });
    var total = 0;
    items.forEach(function (it, i) {
      total += lead + (it.lines.length - 1) * step;
      if (i < items.length - 1) total += between;
    });
    var y = (topY ? topY + Math.round(tS * 0.92) : bottomY - total + Math.round(tS * 0.92));
    items.forEach(function (it) {
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.font = '700 ' + kS + 'px ' + SERIF; ctx.fillStyle = GOLDD_C;
      ctx.fillText(it.label, x, y);
      ctx.font = '400 ' + tS + 'px ' + SANS; ctx.fillStyle = '#333B32';
      if (it.own) {
        it.lines.forEach(function (t, j) { ctx.fillText(t, x, y + lead * (j + 1) - Math.round(tS * 0.18)); });
      } else {
        var sx = x + it.lw + gap;
        it.lines.forEach(function (t, j) { ctx.fillText(t, sx, y + j * step); });
      }
      y += lead + (it.lines.length - 1) * step + between;
    });
    return bottomY - total;
  }

  function lunaBadge(ctx, img, cx, cy, r) {
    if (!img) return;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#FBF4DE'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    var s = Math.max((r * 2) / img.width, (r * 2) / img.height);
    ctx.drawImage(img, cx - img.width * s / 2, cy - img.height * s / 2, img.width * s, img.height * s);
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(201,183,138,.95)'; ctx.lineWidth = Math.max(2, r * 0.045); ctx.stroke();
  }

  function headCompact(ctx, W, x, y, data) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E3A31'; ctx.font = '700 38px ' + SERIF;
    ctx.fillText('별빛 서재', x, y);
    ctx.fillStyle = '#8C6B22'; ctx.font = '600 18px ' + SANS;
    ctx.fillText((data && data.kind) || '출생차트', x, y + 30);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8C9A93'; ctx.font = '400 20px ' + SANS;
    ctx.fillText((data && data.date) || todayText(), W - x, y);
    ctx.textAlign = 'left';
    ctx.strokeStyle = 'rgba(201,183,138,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y + 50); ctx.lineTo(W - x, y + 50); ctx.stroke();
  }

  function chartFoot(ctx, W, H, x) {
    ctx.strokeStyle = 'rgba(201,183,138,.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, H - 84); ctx.lineTo(W - x, H - 84); ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#2F5445'; ctx.font = '700 24px ' + SANS;
    ctx.fillText('별빛 서재' + (SITE ? ' · ' + SITE : ''), x, H - 46);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8C9A93'; ctx.font = '400 18px ' + SANS;
    ctx.fillText('참고용입니다 · 결정은 언제나 당신의 몫', W - x, H - 46);
    ctx.textAlign = 'left';
  }

  function drawChartCard(data, fmtKey, withLuna, imgs) {
    var f = FMTS[fmtKey] || FMTS.feed;
    var W = f.w, H = f.h;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    bg(ctx, W, H);
    var ch = data.chart || {};
    var rows = data.lines || [];
    var lunaImg = withLuna ? (imgs && imgs.__luna) : null;

    if (fmtKey === 'wide') {
      headCompact(ctx, W, 52, 74, data);
      wheelCanvas(ctx, 322, 372, 226, ch);
      var x = 610, rw = W - 52 - x;
      ctx.textAlign = 'left';
      ctx.fillStyle = GOLDD_C; ctx.font = '700 16px ' + SANS;
      ctx.fillText(data.kind || '출생차트', x, 196);
      ctx.fillStyle = '#1E3A31'; ctx.font = '700 38px ' + SERIF;
      ctx.fillText(data.title || '내 출생차트', x, 240);
      ctx.strokeStyle = 'rgba(201,183,138,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, 292); ctx.lineTo(x + rw - 40, 292); ctx.stroke();
      axisRows(ctx, x, 566, rw, rows, 19, 21, 18, 344);
      lunaBadge(ctx, lunaImg, W - 52 - 46, 208, 46);
      ctx.strokeStyle = 'rgba(201,183,138,.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(52, H - 66); ctx.lineTo(W - 52, H - 66); ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = '#2F5445'; ctx.font = '700 18px ' + SANS;
      ctx.fillText('별빛 서재' + (SITE ? ' · ' + SITE : ''), 52, H - 38);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#8C6B22'; ctx.font = '600 17px ' + SANS;
      ctx.fillText('참고용입니다 · 결정은 언제나 당신의 몫', W - 52, H - 38);
      ctx.textAlign = 'left';
      return c;
    }

    var L = {
      square: { headY: 86, Rmax: 318, rowsBottom: 958, kS: 21, tS: 23, spread: 0, lr: 68 },
      feed: { headY: 88, Rmax: 412, rowsBottom: 1230, kS: 24, tS: 26, spread: 6, lr: 76 },
      story: { headY: 88, Rmax: 452, rowsBottom: 1592, kS: 34, tS: 36, spread: 28, lr: 84,
        note: '12\uAD81 \uB458\uB808\uC5D0 \uD589\uC131 \uC5F4 \uAC1C \u2014 \uBB34\uB8CC\uB85C \uBCF8 \uB0B4 \uCD9C\uC0DD\uCC28\uD2B8', noteY: 1674 }
    }[fmtKey] || null;
    if (!L) L = { headY: 86, Rmax: 318, rowsBottom: 958, kS: 21, tS: 23, spread: 0, lr: 68 };

    headCompact(ctx, W, 84, L.headY, data);
    /* 세 줄을 먼저 놓아 높이를 재고, 그 위 남은 자리에 원판을 앉힙니다 — 글이 길어져도 겹치지 않게. */
    var maxW = W - 168 - (lunaImg ? L.lr * 2 + 28 : 0);
    var rowsTop = axisRows(ctx, 84, L.rowsBottom, maxW, rows, L.kS, L.tS, L.spread);
    var top = L.headY + 50 + 16;
    var avail = Math.max(300, rowsTop - 20 - top);
    var R = Math.max(150, Math.min(L.Rmax, avail / 2));
    wheelCanvas(ctx, 540, top + avail / 2, R, ch);
    if (L.note) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8C9A93'; ctx.font = '400 23px ' + SANS;
      ctx.fillText(L.note, 84, L.noteY);
    }
    lunaBadge(ctx, lunaImg, W - 84 - L.lr, L.rowsBottom - L.lr * 0.92, L.lr);
    chartFoot(ctx, W, H, 84);
    return c;
  }

  /* ---------- 카드 한 장 ---------- */
  function drawCard(data, fmtKey, withLuna, imgs) {
    if (data && data.type === 'chart') return drawChartCard(data, fmtKey, withLuna, imgs);
    var f = FMTS[fmtKey] || FMTS.feed;
    var W = f.w, H = f.h, big = fmtKey === 'story';
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    bg(ctx, W, H);
    header(ctx, W, data);

    var lw = withLuna ? (big ? 360 : fmtKey === 'square' ? 250 : 300) : 0;
    var lh = withLuna ? Math.round(lw * 1.42) : 0;
    var lx = W - 84 - lw;
    var ly = H - 220 - lh;
    var maxW = W - 168 - (withLuna ? lw + 40 : 0);

    /* 제목 */
    var y = 292;
    ctx.fillStyle = '#1E3A31'; ctx.textAlign = 'left';
    var tSize = big ? 78 : (fmtKey === 'square' ? 60 : 68);
    ctx.font = '700 ' + tSize + 'px ' + SERIF;
    var title = data.title || data.signLabel || (data.names ? data.names.join(' ♥ ') : '') || data.name || '';
    y = wrap(ctx, title, 84, y, maxW, tSize * 1.18, 2);

    /* 종류별 몸통 */
    var lineSize = big ? 50 : (fmtKey === 'square' ? 38 : 44);
    ctx.font = '700 ' + lineSize + 'px ' + SERIF;
    ctx.fillStyle = '#232920';
    var bodyTop = Math.max(y + 60, fmtKey === 'square' ? 430 : 470);

    if (data.type === 'tarot' && (data.cards || []).length) {
      var cards = data.cards.slice(0, 3);
      var cw = big ? 220 : (fmtKey === 'square' ? 168 : 190);
      var chh = Math.round(cw * 1.5), gap = 26;
      var total = cards.length * cw + (cards.length - 1) * gap;
      var sx = 84 + (maxW - total) / 2;
      cards.forEach(function (cd, i) {
        var x = sx + i * (cw + gap);
        var im = imgs[cd.art];
        ctx.save(); roundRect(ctx, x, bodyTop, cw, chh, 14); ctx.clip();
        ctx.fillStyle = '#F7EED6'; ctx.fillRect(x, bodyTop, cw, chh);
        if (im) {
          var s = Math.max(cw / im.width, chh / im.height);
          ctx.drawImage(im, x + (cw - im.width * s) / 2, bodyTop + (chh - im.height * s) / 2, im.width * s, im.height * s);
        }
        ctx.restore();
        ctx.strokeStyle = '#C9B78A'; ctx.lineWidth = 3; roundRect(ctx, x, bodyTop, cw, chh, 14); ctx.stroke();
        if (!im) {
          ctx.fillStyle = '#8C6B22'; ctx.font = '700 21px ' + SERIF; ctx.textAlign = 'center';
          var nm = cd.name || '';
          ctx.fillText(nm, x + cw / 2, bodyTop + chh / 2);
          ctx.textAlign = 'left';
        }
        ctx.fillStyle = '#8C6B22'; ctx.font = '600 22px ' + SANS; ctx.textAlign = 'center';
        ctx.fillText(cd.pos || '', x + cw / 2, bodyTop - 14);
        ctx.fillStyle = '#1E3A31'; ctx.font = '700 24px ' + SERIF;
        ctx.fillText(cd.name || '', x + cw / 2, bodyTop + chh + 36);
        ctx.textAlign = 'left';
      });
      ctx.font = '700 ' + lineSize + 'px ' + SERIF; ctx.fillStyle = '#232920';
      wrap(ctx, data.line || '', 84, bodyTop + chh + 118, W - 168, lineSize * 1.5, 3);
    } else if (data.type === 'love' && data.axes) {
      var rr = big ? 250 : (fmtKey === 'square' ? 170 : 205);
      radar(ctx, 84 + rr + 20, bodyTop + rr + 10, rr, data.axes);
      ctx.font = '700 ' + (big ? 80 : 66) + 'px ' + SERIF; ctx.fillStyle = '#1E3A31';
      ctx.fillText((data.score || '') + '°', 84 + rr * 2 + 80, bodyTop + 120);
      ctx.font = '600 28px ' + SANS; ctx.fillStyle = '#8C6B22';
      ctx.fillText('두 사람의 온도', 84 + rr * 2 + 80, bodyTop + 164);
      ctx.font = '700 ' + lineSize + 'px ' + SERIF; ctx.fillStyle = '#232920';
      wrap(ctx, data.line || '', 84, bodyTop + rr * 2 + 120, W - 168, lineSize * 1.6, 2);
    } else if (data.type === 'sign') {
      ctx.font = '700 ' + lineSize + 'px ' + SERIF; ctx.fillStyle = '#232920';
      var ly2 = wrap(ctx, data.line || '', 84, bodyTop + 40, maxW, lineSize * 1.55, 3);
      if (data.good && data.good.length) {
        ctx.fillStyle = '#8C6B22'; ctx.font = '700 24px ' + SANS;
        ctx.fillText('잘 맞는 별자리', 84, ly2 + 90);
        var cx0 = 84;
        data.good.slice(0, 3).forEach(function (g) {
          ctx.font = '700 26px ' + SANS;
          var w = ctx.measureText(g).width + 40;
          ctx.fillStyle = '#F3E6C4'; roundRect(ctx, cx0, ly2 + 112, w, 56, 99); ctx.fill();
          ctx.strokeStyle = '#D9C893'; ctx.lineWidth = 2; roundRect(ctx, cx0, ly2 + 112, w, 56, 99); ctx.stroke();
          ctx.fillStyle = '#2F5445'; ctx.fillText(g, cx0 + 20, ly2 + 150);
          cx0 += w + 14;
        });
      }
    } else {
      /* 오늘 · 기본 */
      if (typeof data.temp === 'number') {
        gauge(ctx, 84, bodyTop + 20, maxW, data.temp, data.band);
        ctx.font = '700 ' + lineSize + 'px ' + SERIF; ctx.fillStyle = '#232920';
        wrap(ctx, data.line || '', 84, bodyTop + 128, maxW, lineSize * 1.55, 3);
      } else {
        ctx.font = '700 ' + lineSize + 'px ' + SERIF; ctx.fillStyle = '#232920';
        wrap(ctx, data.line || '', 84, bodyTop, maxW, lineSize * 1.55, 4);
      }
      if (data.sub) {
        ctx.fillStyle = '#8C6B22'; ctx.font = '600 26px ' + SANS;
        ctx.fillText(data.sub, 84, bodyTop + (data.temp != null ? 128 : 0) + lineSize * 1.55 * 3.3);
      }
    }

    /* 루나 */
    if (withLuna && imgs.__luna) luna(ctx, imgs.__luna, lx, ly, lw, lh);
    footer(ctx, W, H, data && data.noSite);
    return c;
  }

  /* ---------- 문구 ---------- */
  function hashtags(data) {
    var base = ['#별빛 서재', '#루나의서재'];
    if (data.type === 'chart') return base.concat(['#출생차트', '#점성술', '#별자리']).slice(0, 5);
    if (data.type === 'love') return base.concat(['#궁합', '#우리사이', '#별자리궁합']).slice(0, 5);
    if (data.type === 'sign') return base.concat(['#별자리', '#오늘의운세', '#성격']).slice(0, 5);
    if (data.type === 'tarot') return base.concat(['#타로', '#오늘의카드', '#카드리딩']).slice(0, 5);
    return base.concat(['#오늘의운세', '#별자리', '#운세']).slice(0, 5);
  }
  function caption(data) {
    var head, lines = [];
    if (data.type === 'today') {
      head = '오늘의 ' + (data.signLabel || '하늘') + ' ' + (data.temp != null ? data.temp + '°' : '');
      lines.push(head + (data.sub ? ' — ' + data.sub : ''));
      lines.push('"' + (data.line || '') + '"');
      lines.push('내 별자리로 오늘을 읽었어요.' + (data.noSite ? '' : ' ' + SITE));
    } else if (data.type === 'love') {
      lines.push((data.names || []).join(' ♥ ') + ' — ' + (data.score || '') + '°');
      lines.push(data.line || '');
      lines.push('두 사람의 여섯 축을 겹쳐 봤어요.' + (data.noSite ? '' : ' ' + SITE));
    } else if (data.type === 'chart') {
      var rows = data.lines || [];
      lines.push(rows.map(function (r) { return r.k + ' ' + r.sign; }).join(' · '));
      rows.forEach(function (r) { lines.push(r.k + ' — ' + r.t); });
      lines.push('내 출생차트를 그려 봤어요.' + (data.noSite ? '' : ' ' + SITE));
    } else if (data.type === 'sign') {
      lines.push((data.name || '') + ' — ' + (data.sub || ''));
      lines.push(data.line || '');
      if (data.good && data.good.length) lines.push('잘 맞는 별자리: ' + data.good.slice(0, 3).join(' · '));
      if (!data.noSite) lines.push(SITE);
    } else if (data.type === 'tarot') {
      lines.push((data.cards || []).map(function (c) { return c.name + '(' + c.pos + ')'; }).join(' · '));
      lines.push(data.line || '');
      lines.push('오늘의 카드를 뽑았어요.' + (data.noSite ? '' : ' ' + SITE));
    } else {
      lines.push(data.line || '');
      lines.push((data.sub || '') + (data.noSite ? '' : ' ' + SITE));
    }
    var txt = lines.filter(Boolean).join('\n') + '\n' + hashtags(data).join(' ');
    if (txt.length > 300) txt = txt.slice(0, 296).trim() + ' …';
    return txt;
  }

  /* ---------- 시트 ---------- */
  var modal = null, state = { data: null, fmt: 'feed', luna: true, canvas: null };

  function sheets() { return modal; }

  function build() {
    if (modal) return modal;
    var d = document.createElement('div');
    d.className = 'sh';
    d.innerHTML =
      '<div class="sh-bg" data-sh-close></div>' +
      '<div class="sh-sheet" role="dialog" aria-modal="true" aria-labelledby="shTitle">' +
        '<div class="sh-hd"><div><p class="k">공유 카드</p><h2 id="shTitle">이미지로 만들기</h2></div>' +
          '<button class="sh-x" type="button" data-sh-close aria-label="닫기">×</button></div>' +
        '<div class="sh-body">' +
          '<div class="sh-prev" id="shPrev"></div>' +
          '<div class="sh-fmts" role="tablist">' +
            '<button type="button" class="on" data-fmt="feed">피드 4:5</button>' +
            '<button type="button" data-fmt="story">스토리 9:16</button>' +
            '<button type="button" data-fmt="square">정사각 1:1</button>' +
            '<button type="button" data-fmt="wide" hidden>가로 16:9</button>' +
          '</div>' +
          '<label class="sh-luna"><input type="checkbox" id="shLuna" checked><span>루나 그림 넣기</span></label>' +
          '<div class="sh-capwrap"><p class="sh-k">바로 쓸 문구</p><textarea id="shCap" readonly rows="5"></textarea></div>' +
          '<div class="sh-acts">' +
            '<button type="button" class="sh-b" data-sh-save>이미지 저장</button>' +
            '<button type="button" class="sh-b main" data-sh-share>공유하기</button>' +
            '<button type="button" class="sh-b" data-sh-copy>문구 복사</button>' +
            '<button type="button" class="sh-b" data-sh-all>세 규격 모두 저장</button>' +
          '</div>' +
          '<div class="sh-apps"><p class="sh-k">앱으로 넘기기</p>' +
            '<div class="sh-approw">' +
              '<a class="sh-app" data-app="threads" target="_blank" rel="noopener">스레드</a>' +
              '<a class="sh-app" data-app="x" target="_blank" rel="noopener">X</a>' +
              '<a class="sh-app" data-app="insta" target="_blank" rel="noopener">인스타그램</a>' +
            '</div>' +
            '<p class="sh-note">앱에서는 문구를 붙여 넣고 이미지를 골라 마지막 게시 버튼만 누르면 됩니다. 자동 게시는 지원하지 않습니다.</p>' +
          '</div>' +
          '<p class="sh-note" id="shMsg"></p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(d);
    modal = d;

    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-sh-close]')) { close(); return; }
      var fb = e.target.closest('[data-fmt]');
      if (fb) {
        state.fmt = fb.getAttribute('data-fmt');
        [].forEach.call(d.querySelectorAll('[data-fmt]'), function (b) { b.classList.toggle('on', b === fb); });
        render(); return;
      }
      if (e.target.closest('[data-sh-save]')) { saveOne(); return; }
      if (e.target.closest('[data-sh-share]')) { share(); return; }
      if (e.target.closest('[data-sh-copy]')) { copy(); return; }
      if (e.target.closest('[data-sh-all]')) { saveAll(); return; }
    });
    d.querySelector('#shLuna').addEventListener('change', function (e) {
      state.luna = e.target.checked; render();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && modal.classList.contains('on')) close();
    });
    return d;
  }

  function msg(t) { var m = modal.querySelector('#shMsg'); if (m) m.textContent = t || ''; }

  function setApps() {
    var cap = caption(state.data);
    var enc = encodeURIComponent(cap);
    modal.querySelector('[data-app="threads"]').href = 'https://www.threads.net/intent/post?text=' + enc;
    modal.querySelector('[data-app="x"]').href = 'https://x.com/intent/post?text=' + enc;
    modal.querySelector('[data-app="insta"]').href = 'https://www.instagram.com/';
  }

  function render() {
    if (!modal || !state.data) return;
    var data = state.data;
    var need = {};
    if (data.type === 'tarot') (data.cards || []).forEach(function (c) { if (c.art) need[c.art] = 1; });
    if (state.luna && data.art) need[data.art] = 1;
    var jobs = Object.keys(need).map(function (src) { return loadImg(src).then(function (im) { need[src] = im; }); });
    Promise.all(jobs).then(function () {
      need.__luna = state.luna ? (need[data.art] || null) : null;
      var c = drawCard(data, state.fmt, state.luna && !!need[data.art], need);
      state.canvas = c;
      var host = modal.querySelector('#shPrev');
      host.innerHTML = '';
      c.className = 'sh-canvas';
      host.appendChild(c);
    });
  }

  function blobOf(c) {
    return new Promise(function (res) { c.toBlob(function (b) { res(b); }, 'image/png'); });
  }
  function nameOf(fmt) {
    var d = state.data || {};
    var tag = d.type || 'card';
    return '별빛 서재-' + tag + '-' + fmt + '-' + new Date().toISOString().slice(0, 10) + '.png';
  }
  function dl(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2500);
  }
  function saveOne() {
    if (!state.canvas) return;
    blobOf(state.canvas).then(function (b) { if (b) { dl(b, nameOf(state.fmt)); msg('PNG로 저장했습니다 — 갤러리에서 골라 올려 주세요.'); } });
  }
  function saveAll() {
    var fmts = Object.keys(FMTS).filter(function (k) { return !FMTS[k].only || FMTS[k].only === state.data.type; });
    var data = state.data;
    loadAll(data).then(function (imgs) {
      fmts.forEach(function (k) {
        var c = drawCard(data, k, state.luna && !!imgs.__luna, imgs);
        blobOf(c).then(function (b) { if (b) dl(b, nameOf(k)); });
      });
      msg('세 규격(피드·스토리·정사각)을 저장했습니다.');
    });
  }
  function loadAll(data) {
    var need = {};
    if (data.type === 'tarot') (data.cards || []).forEach(function (c) { if (c.art) need[c.art] = 1; });
    if (state.luna && data.art) need[data.art] = 1;
    return Promise.all(Object.keys(need).map(function (src) {
      return loadImg(src).then(function (im) { need[src] = im; });
    })).then(function () {
      need.__luna = state.luna ? (need[data.art] || null) : null;
      return need;
    });
  }
  function share() {
    if (!state.canvas) return;
    blobOf(state.canvas).then(function (blob) {
      var f = null;
      try { f = new File([blob], nameOf(state.fmt), { type: 'image/png' }); } catch (e) { f = null; }
      if (f && navigator.canShare && navigator.canShare({ files: [f] }) && navigator.share) {
        navigator.share({ files: [f], title: '별빛 서재', text: caption(state.data) }).catch(function () {
          dl(blob, nameOf(state.fmt)); msg('공유 창이 닫혀 이미지로 저장했습니다.');
        });
      } else {
        dl(blob, nameOf(state.fmt));
        msg('이 브라우저는 이미지 공유를 지원하지 않아 PNG로 저장했습니다. 앱에서 골라 올려 주세요.');
      }
    });
  }
  function copy() {
    var t = caption(state.data);
    function fallback() {
      var a = document.createElement('textarea');
      a.value = t; a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select();
      try { document.execCommand('copy'); msg('문구를 복사했습니다.'); } catch (e) { msg('복사가 막혔습니다 — 문구를 길게 눌러 복사해 주세요.'); }
      a.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { msg('문구를 복사했습니다.'); }, fallback);
    } else fallback();
  }

  function open(data) {
    if (!data) return;
    build();
    state.data = data;
    state.luna = true;
    state.fmt = 'feed';
    modal.querySelector('#shLuna').checked = true;
    var wb = modal.querySelector('[data-fmt="wide"]');
    if (wb) wb.hidden = data.type !== 'chart';
    [].forEach.call(modal.querySelectorAll('[data-fmt]'), function (b) { b.classList.toggle('on', b.getAttribute('data-fmt') === 'feed'); });
    modal.querySelector('#shCap').value = caption(data);
    setApps();
    render();
    msg('');
    modal.classList.add('on');
    document.body.classList.add('lock');
  }
  function close() {
    if (!modal) return;
    modal.classList.remove('on');
    document.body.classList.remove('lock');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-guard-share]');
    if (!b) return;
    try { open(JSON.parse(decodeURIComponent(b.getAttribute('data-guard-share')))); } catch (err) {}
  });

  window.SHARE = { open: open, make: drawCard, caption: caption, fmts: FMTS };
}());
