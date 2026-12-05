/* 달빛 서재 · 로그인 시트 (2026-12-04)
   결제 직전에 한 번 로그인합니다. 맛보기(무료 2~3줄·오늘의 온도·타로 한 장)는 로그인 없이 그대로 열립니다.
   - PAYWALL_ON = false 이면 로그인도 강제하지 않습니다(지금 상태). 스위치 하나로 함께 켜집니다.
   - 실제 카카오·구글·네이버 로그인은 앱 키와 등록 도메인이 있어야 동작합니다.
     키가 없으므로 지금은 버튼을 '준비됨 · 키 등록 후 사용'으로 두고, 로그인한 것처럼 보이게 하지 않습니다.
   - 붙일 자리는 PROVIDERS[].start() 안입니다(Supabase Auth 기준). 서버가 없으면 인가 코드 교환은 Supabase가 대신합니다.
   - 로그인하면 생년월일을 계정에 묶는 자리를 syncBirth() 에 두었습니다(지금은 주석 처리 — 서버 테이블 필요). */
(function () {
  'use strict';

  var KEY = 'starlit.session';
  var modal = null, after = null;

  function on() { return !!window.PAYWALL_ON; }
  function session() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function save(s) {
    try { if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); } catch (e) {}
  }
  function signedIn() { var s = session(); return !!(s && s.name); }
  /* 2026-12-05 (윤창 님 지시) — 카카오·구글 키가 등록되기 전에는 로그인 단계를 끼우지 않습니다.
     키를 넣고 window.SSO_READY = true 를 켜면 그때부터 결제 앞에 로그인이 붙습니다. */
  function needed() { return on() && window.SSO_READY === true && !signedIn(); }

  var PROVIDERS = [
    { key: 'kakao', ko: '카카오로 시작하기', mark: 'K', color: '#F5E1A4', ink: '#3A2A1E' },
    { key: 'google', ko: '구글로 시작하기', mark: 'G', color: '#F1EDE2', ink: '#2A2723' },
    { key: 'naver', ko: '네이버로 시작하기', mark: 'N', color: '#DDE9D9', ink: '#1E3A31' }
  ];

  /* ── 실제 로그인 자리 ──────────────────────────────────────
     Supabase Auth 기준 예시 (키를 넣으면 이 함수만 살리면 됩니다)
       const { data, error } = await supabase.auth.signInWithOAuth({
         provider: 'kakao',   // 'google' · (네이버는 supabase 커스텀 OAuth)
         options: { redirectTo: location.origin + location.pathname }
       });
     끝나고 돌아오면 supabase.auth.getSession() 으로 사용자 이름을 받아 save({name}) 합니다.
     지금은 키가 없으므로 아무 것도 흉내내지 않고 안내만 합니다. */
  function start(provider) {
    var box = modal && modal.querySelector('[data-msg]');
    if (box) {
      box.textContent = provider.ko.replace('로 시작하기', '') + ' 로그인 키가 아직 등록되지 않았습니다. 키를 넣으면 이 버튼이 바로 동작합니다.';
      box.classList.add('on');
    }
  }

  /* 로그인 후 생년월일을 계정에 묶는 자리 (서버 동기화)
     async function syncBirth(userId) {
       const b = SL.birth(); if (!b) return;
       await supabase.from('profiles').upsert({ id: userId, birth: b });
     } */

  function build() {
    if (modal) return modal;
    var d = document.createElement('div');
    d.className = 'modal login-modal';
    d.innerHTML =
      '<div class="modal-bg" data-close></div>' +
      '<div class="sheet login-sheet" role="dialog" aria-modal="true" aria-labelledby="lgTitle">' +
        '<div class="sheet-hd"><div><p class="k">시작하기</p><h2 id="lgTitle">한 번만 알려 주세요</h2>' +
        '<p class="sub">결제한 풀이를 기기를 바꿔도 다시 열 수 있게 계정에 묶어 둡니다.</p></div>' +
        '<button class="sheet-x" type="button" data-close aria-label="닫기">×</button></div>' +
        '<div class="lg-list">' +
          PROVIDERS.map(function (p) {
            return '<button class="lg-btn" type="button" data-p="' + p.key + '" style="--lgc:' + p.color + ';--lgi:' + p.ink + '">' +
              '<span class="lg-m">' + p.mark + '</span><span class="lg-t">' + p.ko + '</span>' +
              '<span class="lg-s">키 등록 후 사용</span></button>';
          }).join('') +
        '</div>' +
        '<p class="msg" data-msg></p>' +
        '<p class="lg-note">무료로 보는 칸(오늘의 온도 · 이번 주 하늘 · 오늘의 한 장 · 이달의 길일)은 로그인 없이 그대로 열립니다. ' +
          '로그인은 결제할 때만 필요합니다.</p>' +
        '<p class="trial">시험판 · 실제 로그인과 결제는 일어나지 않습니다</p>' +
      '</div>';
    document.body.appendChild(d);
    modal = d;
    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { close(); return; }
      var b = e.target.closest('[data-p]');
      if (b) {
        var p = PROVIDERS.filter(function (x) { return x.key === b.getAttribute('data-p'); })[0];
        if (p) start(p);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('on')) close();
    });
    return d;
  }

  function open(cb) {
    after = cb || null;
    build();
    var msg = modal.querySelector('[data-msg]');
    if (msg) { msg.textContent = ''; msg.classList.remove('on'); }
    modal.classList.add('on');
    document.body.classList.add('lock');
    setTimeout(function () { var x = modal.querySelector('.sheet-x'); if (x) x.focus(); }, 40);
  }
  function close() {
    if (!modal) return;
    modal.classList.remove('on');
    document.body.classList.remove('lock');
  }
  function done(name) {
    save({ name: name || '손님', at: Date.now() });
    close();
    var cb = after; after = null;
    if (cb) cb();
  }

  window.LOGIN = {
    on: on, needed: needed, signedIn: signedIn, open: open, close: close,
    session: session, signOut: function () { save(null); },
    /* 키를 넣은 뒤 실제 로그인 콜백에서 부르면 됩니다 */
    complete: done
  };
}());
