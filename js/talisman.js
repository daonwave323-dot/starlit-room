/* 행성 인장 — talisman.html */
(function () {
  'use strict';
  var T = window.TARARIN;
  var live = window.TR.liveBirth();
  var sun = T.signs[window.TR.signIndex(live ? live.sunId : T.example.sun.sign)];
  var moon = T.signs[window.TR.signIndex(T.example.moon.sign)];
  var ris = T.signs[window.TR.signIndex(T.example.rising.sign)];
  var deg = { sun: T.example.sun.deg, moon: T.example.moon.deg, rising: T.example.rising.deg };

  document.getElementById('sealChips').innerHTML =
    '<span class="chip">태양 <b>' + sun.ko + (live ? ' (입력한 날짜)' : ' (예시)') + '</b></span>' +
    '<span class="chip">달 <b>' + moon.ko + '</b><span style="font-size:9px;color:#8C9A93">예시</span></span>' +
    '<span class="chip">상승궁 <b>' + (live && live.birth.unknown ? '보지 않음' : ris.ko) + '</b><span style="font-size:9px;color:#8C9A93">' + (live && live.birth.unknown ? '시각 모름' : '예시') + '</span></span>';

  var svg = document.getElementById('sealSvg');
  var made = false;

  function pos(r, lonDeg) {
    var a = Math.PI * (180 + lonDeg) / 180;
    return [100 + r * Math.cos(a), 100 - r * Math.sin(a)];
  }
  function lonOf(sign, d) { return window.TR.signIndex(sign.id) * 30 + d; }

  function draw() {
    var L1 = lonOf(sun, deg.sun), L2 = lonOf(moon, deg.moon), L3 = lonOf(ris, deg.rising);
    var p1 = pos(58, L1), p2 = pos(58, L2), p3 = pos(58, L3);
    var s = [];
    s.push('<circle cx="100" cy="100" r="92" fill="#FBF3DC" stroke="#C9B78A" stroke-width="1"/>');
    s.push('<circle cx="100" cy="100" r="80" fill="none" stroke="#C9B78A" stroke-width="0.7"/>');
    for (var i = 0; i < 12; i++) {
      var a1 = pos(80, i * 30), a2 = pos(92, i * 30);
      s.push('<line x1="' + a1[0].toFixed(1) + '" y1="' + a1[1].toFixed(1) + '" x2="' + a2[0].toFixed(1) + '" y2="' + a2[1].toFixed(1) + '" stroke="#C9B78A" stroke-width="0.6"/>');
    }
    s.push('<path d="M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + ' L' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1) +
      ' L' + p3[0].toFixed(1) + ' ' + p3[1].toFixed(1) + ' Z" fill="none" stroke="#8C6B22" stroke-width="1.1"/>');
    s.push('<circle cx="100" cy="100" r="26" fill="none" stroke="#C9B78A" stroke-width="0.8"/>');
    [[p1, sun], [p2, moon], [p3, ris]].forEach(function (pair) {
      var p = pair[0], sg = pair[1];
      s.push('<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="9" fill="#FBF3DC" stroke="#C9B78A" stroke-width="0.8"/>');
      s.push('<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 3.6).toFixed(1) + '" text-anchor="middle" font-size="10" fill="#1E3A31" font-family="serif">' + window.TR.glyph(sg.glyph) + '</text>');
    });
    s.push('<text x="100" y="97" text-anchor="middle" font-size="7" letter-spacing="1.6" fill="#8C6B22">STARLIT ROOM</text>');
    s.push('<text x="100" y="110" text-anchor="middle" font-size="8" fill="#1E3A31" font-family="serif">' + sun.ko.replace('자리', '') + '·' + moon.ko.replace('자리', '') + '·' + ris.ko.replace('자리', '') + '</text>');
    svg.innerHTML = s.join('');
  }

  document.getElementById('sealGen').addEventListener('click', function () {
    draw(); made = true;
    document.getElementById('sealSave').disabled = false;
    document.getElementById('sealDesc').textContent = '세 자리를 원 위의 점으로 두고 이었습니다. 같은 조합이면 같은 인장이 나옵니다.';
    var lay = document.getElementById('sealLayers');
    lay.style.display = 'block';
    document.getElementById('sealL1').textContent = sun.ko + '의 중심, ' + moon.ko + '의 감정, ' + ris.ko + '의 첫인상이 한 도형 안에 모였습니다.';
    document.getElementById('sealL2').textContent = '세 점이 서로 다른 원소에 있어 선이 바깥으로 열립니다. 그래서 이 인장은 안으로 감기는 쪽보다 밖으로 뻗는 쪽으로 읽힙니다.';
    document.getElementById('sealL3').textContent = '인장을 화면에 띄워 두고, 오늘 결정할 일 하나만 옆에 적어 보세요.';
    window.TR.pushOpened({ type: 'seal', title: '내 인장 · ' + sun.ko + '·' + moon.ko + '·' + ris.ko, sub: '무료 미리보기', href: 'talisman.html', at: Date.now() });
  });

  document.getElementById('sealSave').addEventListener('click', function () {
    if (!made) return;
    var data = new XMLSerializer().serializeToString(svg);
    var img = new Image();
    var blob = new Blob([data], { type: 'image/svg+xml;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    img.onload = function () {
      var c = document.createElement('canvas');
      c.width = 1000; c.height = 1000;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#FBF3DC'; ctx.fillRect(0, 0, 1000, 1000);
      ctx.drawImage(img, 0, 0, 1000, 1000);
      var a = document.createElement('a');
      a.download = 'tararin-seal-' + sun.id + '-' + moon.id + '-' + ris.id + '.png';
      a.href = c.toDataURL('image/png');
      a.click();
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
})();
