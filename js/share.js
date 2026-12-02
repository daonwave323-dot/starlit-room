/* =========================================================
   별빛서재 · 공유 카드 (2026-12-02)
   결과 화면에서 1080×1350 PNG를 캔버스로 그려 미리보기 → 저장/공유.
   - 유료 해설 본문은 넣지 않습니다. 넘겨받은 짧은 문구만.
   - 모바일이 Web Share를 지원하면 공유를 먼저, 아니면 내려받기.
   - 외부 라이브러리 없음. 이미지는 저장소 파일만.
   ========================================================= */
(function () {
  'use strict';

  var W = 1080, H = 1350;
  var modal = null, blobUrl = null, fileName = 'starlit-room.png';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayKo() {
    var d = new Date();
    return d.getFullYear() + '. ' + pad2(d.getMonth() + 1) + '. ' + pad2(d.getDate());
  }

  function wrapText(ctx, text, x, y, maxW, lh, maxLines) {
    var words = String(text || '').split(/\s+/);
    var line = '', lines = [];
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = t;
    }
    if (line) lines.push(line);
    if (maxLines && lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      lines[maxLines - 1] = lines[maxLines - 1].replace(/.$/, '…');
    }
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    return lines.length;
  }

  function draw(opts) {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');

    ctx.fillStyle = '#FBF3DC';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#C9B78A';
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, W - 80, H - 80);

    ctx.fillStyle = '#8C6B22';
    ctx.font = '600 30px "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('별빛서재  ·  STARLIT ROOM', 84, 120);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#8C9A93';
    ctx.font = '400 26px "Apple SD Gothic Neo", sans-serif';
    ctx.fillText(todayKo(), W - 84, 120);
    ctx.textAlign = 'left';

    function finish() {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1E3A31';
      ctx.font = '700 62px "Nanum Myeongjo", "Noto Serif KR", serif';
      var lines = wrapText(ctx, opts.title || '', W / 2, 930, W - 200, 80, 2);

      ctx.fillStyle = '#2F5445';
      ctx.font = '400 34px "Nanum Myeongjo", "Noto Serif KR", serif';
      wrapText(ctx, opts.line || '', W / 2, 930 + lines * 80 + 18, W - 220, 54, 4);

      ctx.fillStyle = '#8C6B22';
      ctx.font = '600 26px "Apple SD Gothic Neo", sans-serif';
      ctx.fillText(opts.kind || '오늘의 카드', W / 2, 1250);

      cv.toBlob(function (blob) {
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        blobUrl = URL.createObjectURL(blob);
        fileName = 'byeolbit-' + (opts.file || 'card') + '-' + todayKo().replace(/[.\s]/g, '') + '.png';
        show(blob);
      }, 'image/png');
    }

    var img = new Image();
    img.onload = function () {
      var maxW = 560, maxH = 640;
      var r = Math.min(maxW / img.width, maxH / img.height);
      var w = img.width * r, h = img.height * r;
      ctx.drawImage(img, (W - w) / 2, 170, w, h);
      finish();
    };
    img.onerror = finish;
    img.src = 'assets/img/luna-crystal-ball.jpg';
  }

  function show(blob) {
    close();
    modal = document.createElement('div');
    modal.className = 'sharemodal';
    modal.innerHTML =
      '<div class="sm-bg" data-sm-close></div>' +
      '<div class="sm-in" role="dialog" aria-modal="true" aria-label="공유 카드 미리보기">' +
        '<button class="sm-x" type="button" aria-label="닫기" data-sm-close>×</button>' +
        '<p class="sm-k">공유 카드</p>' +
        '<img class="sm-img" alt="공유 카드 미리보기" src="' + blobUrl + '">' +
        '<div class="sm-acts">' +
          '<button class="btn" type="button" id="smSave">이미지로 저장</button>' +
          '<button class="btn ghost" type="button" id="smShare">공유하기</button>' +
        '</div>' +
        '<p class="sm-fine">1080×1350 PNG · 저장한 이미지는 자유롭게 보내셔도 됩니다.</p>' +
      '</div>';
    document.body.appendChild(modal);
    document.body.classList.add('sm-lock');

    function save() {
      var a = document.createElement('a');
      a.href = blobUrl; a.download = fileName;
      document.body.appendChild(a); a.click(); a.remove();
    }
    function share() {
      var file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: '별빛서재', text: '오늘의 별자리 · 별빛서재' }).catch(function () {});
      } else save();
    }
    modal.querySelector('#smSave').addEventListener('click', save);
    modal.querySelector('#smShare').addEventListener('click', share);
    [].forEach.call(modal.querySelectorAll('[data-sm-close]'), function (el) {
      el.addEventListener('click', close);
    });
    document.addEventListener('keydown', escClose);
  }

  function escClose(e) { if (e.key === 'Escape') close(); }

  function close() {
    if (!modal) return;
    modal.remove();
    modal = null;
    document.body.classList.remove('sm-lock');
    document.removeEventListener('keydown', escClose);
  }

  /* 결과 화면의 [data-share] 버튼이 부르는 자리 */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-share]');
    if (!b) return;
    e.preventDefault();
    draw({
      title: b.getAttribute('data-share-title') || '오늘의 별자리',
      line: b.getAttribute('data-share-line') || '',
      kind: b.getAttribute('data-share-kind') || '오늘의 카드',
      file: b.getAttribute('data-share-file') || 'card'
    });
  });

  window.LUNA_SHARE = { open: draw };
}());
