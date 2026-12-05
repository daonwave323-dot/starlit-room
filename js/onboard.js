/* 달빛 서재 · 첫 진입 생년월일 한 번 받기 (2026-12-02)
   - 저장된 값이 없으면 대문 위에 얇은 띠 하나와 '생일 넣기' 버튼만 둡니다. (차단하지 않음)
   - 저장된 값이 있으면 '내 자리 — 양자리 · 토끼띠 · 오늘 69°'와 '생일 바꾸기'만 보여 줍니다.
   - 입력값은 이 브라우저(localStorage)에만 저장합니다. */
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;
  var page = document.body.getAttribute('data-page');
  if (page !== 'home') return;

  var host = document.querySelector('#app');
  if (!host) return;

  function brOf(y) {
    var names = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
    return names[((y - 4) % 12 + 12) % 12] + '띠';
  }
  function summary(b) {
    var ch = S.chartOf(b);
    if (!ch) return '';
    var sun = ch.planets[0];
    return S.SIGN_KO[sun.sign] + ' · ' + brOf(b.y);
  }

  var bar = document.createElement('div');
  bar.className = 'onb';
  host.insertBefore(bar, host.firstChild);

  function paint() {
    var b = S.birth();
    if (b) {
      bar.innerHTML = '<span class="onb-k">내 자리</span><b>' + (S.esc(b.name || '') ? S.esc(b.name) + ' · ' : '') +
        summary(b) + '</b><button type="button" class="onb-b" data-onb-open>생일 바꾸기</button>';
    } else {
      bar.innerHTML = '<span class="onb-t">생년월일을 한 번만 넣으면 모든 카드가 내 자리로 채워집니다.</span>' +
        '<button type="button" class="onb-b" data-onb-open>생일 넣기</button>';
    }
  }
  paint();

  var sheet = null;
  function open() {
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'onb-sheet';
      sheet.innerHTML = '<div class="onb-bg" data-onb-close></div>' +
        '<div class="onb-panel" role="dialog" aria-modal="true" aria-labelledby="onbTitle">' +
          '<div class="onb-hd"><div><p class="k">한 번만</p><h2 id="onbTitle">생년월일 넣기</h2>' +
          '<p class="sub">이 브라우저에만 저장합니다 · 서버로 보내지 않습니다</p></div>' +
          '<button class="onb-x" type="button" data-onb-close aria-label="닫기">×</button></div>' +
          '<div class="onb-body" id="onbBody"></div></div>';
      document.body.appendChild(sheet);
      sheet.addEventListener('click', function (e) { if (e.target.closest('[data-onb-close]')) close(); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && sheet.classList.contains('on')) close();
      });
    }
    var body = sheet.querySelector('#onbBody');
    body.innerHTML = S.birthFormHTML({ value: S.birth() || { city: '서울' }, submit: '저장하고 시작하기' });
    S.wireBirthForm(body, function () {
      close();
      document.dispatchEvent(new CustomEvent('starlit:rerender'));
      paint();
      location.reload();
    });
    sheet.classList.add('on');
    document.body.classList.add('lock');
    sheet.querySelector('#onbBody').scrollTop = 0;
  }
  function close() {
    if (!sheet) return;
    sheet.classList.remove('on');
    document.body.classList.remove('lock');
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-onb-open]')) open();
  });
}());
