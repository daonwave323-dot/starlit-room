/* 별빛 서재 · 홈 화면에 추가 (2026-12-03)
   - beforeinstallprompt 가 잡히면 그 프롬프트를 그대로 띄웁니다.
   - 그 이벤트가 없는 환경(iOS Safari, 인앱 브라우저, 이미 설치됨)에서는 기기에 맞는 한 줄 안내를 보여 줍니다.
   - 아무 반응 없는 버튼으로 두지 않습니다. */
(function () {
  'use strict';
  var promptEvent = null;
  var btn = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    promptEvent = e;
  });

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
  }
  function ua() { return navigator.userAgent || ''; }
  function guidance() {
    var u = ua();
    if (/iPhone|iPad|iPod/i.test(u)) return 'Safari 아래쪽 공유 버튼(□↑)을 누르고 "홈 화면에 추가"를 고르면 됩니다.';
    if (/Android/i.test(u)) return '브라우저 오른쪽 위 ⋮ 메뉴를 누르고 "홈 화면에 추가"를 고르면 됩니다.';
    if (/Whale/i.test(u)) return '웨일 오른쪽 위 메뉴에서 "바로가기 만들기"를 고르면 됩니다.';
    return '주소창 오른쪽의 설치 아이콘을 누르거나, 브라우저 메뉴에서 "바로가기 만들기"를 고르면 됩니다.';
  }
  function showNote(text) {
    var old = document.getElementById('sl-install-note');
    if (old) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.id = 'sl-install-note';
    d.className = 'sl-install-note';
    d.innerHTML = '<p>' + text + '</p><button type="button" data-install-close>닫기</button>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-install-close]') || e.target === d) d.parentNode && d.parentNode.removeChild(d);
    });
  }
  function tap() {
    if (isStandalone()) { showNote('이미 홈 화면에서 열려 있습니다.'); return; }
    if (promptEvent) {
      var ev = promptEvent;
      promptEvent = null;
      try { ev.prompt(); } catch (e) { showNote(guidance()); }
      return;
    }
    showNote(guidance());
  }
  function bind() {
    [].forEach.call(document.querySelectorAll('[data-install]'), function (b) {
      if (b.__slBound) return;
      b.__slBound = true;
      b.addEventListener('click', tap);
    });
  }
  document.addEventListener('DOMContentLoaded', bind);
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-install]')) { e.preventDefault(); tap(); }
  });
  window.addEventListener('appinstalled', function () {
    var n = document.getElementById('sl-install-note');
    if (n) n.parentNode.removeChild(n);
  });
  bind();
}());
