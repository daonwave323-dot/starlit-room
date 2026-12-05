/* 별빛 서재 · 시험 열람 모드 + 전체 보기 팝업 (2026-12-02)
   시험판 전용 파일입니다. 라이브에 올릴 때는 이 파일과 css/trial.css 를 빼거나
   아래 BUILD_DEFAULT 를 false 로 바꾸면 시험 문구·열람이 전부 사라집니다.
   - 켜는 길 ① ?unlock=1 (주소) ② 머리글의 작은 '시험' 스위치
   - 기본값: 시험판이라 켜 둡니다. ?unlock=0 이나 스위치로 끄면 기존 잠금 그대로. */
(function () {
  'use strict';
  var BUILD_DEFAULT = false;                /* 시험판 기본은 꺼짐. ?unlock=1 로 켭니다 */
  var KEY = 'starlit.trial';

  function param() {
    try { return new URLSearchParams(location.search).get('unlock'); } catch (e) { return null; }
  }
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }

  var on;
  (function init() {
    var q = param();
    if (q === '1') { on = true; save(true); return; }
    if (q === '0') { on = false; save(false); return; }
    var s = stored();
    on = (s === '1') ? true : (s === '0') ? false : BUILD_DEFAULT;
  }());

  function product(id) {
    var list = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function won(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ---------- 머리글 스위치 ---------- */
  function host() {
    return document.querySelector('.tm-slot') || document.querySelector('.tabs') || document.querySelector('.hd-in');
  }
  function paintSwitch() {
    var b = document.querySelector('.tm-sw');
    if (!b) return;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.title = on ? '시험 열람 모드 켜짐 — 눌러서 끄기' : '시험 열람 모드 꺼짐 — 눌러서 켜기';
    b.innerHTML = '<i></i>시험';
  }
  function mountSwitch() {
    if (document.querySelector('.tm-sw')) { paintSwitch(); return; }
    var h = host();
    if (!h) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tm-sw';
    b.addEventListener('click', function () {
      on = !on; save(on); paintSwitch();
      if (document.body.getAttribute('data-page') === 'detail') document.dispatchEvent(new CustomEvent('starlit:rerender'));
    });
    h.appendChild(b);
    paintSwitch();
  }

  /* ---------- 전체 보기 팝업 ---------- */
  var modal = null, opener = null;

  function build() {
    if (modal) return modal;
    var d = document.createElement('div');
    d.className = 'tm';
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML =
      '<div class="tm-bg" data-tm-close></div>' +
      '<div class="tm-sheet" role="dialog" aria-modal="true" aria-labelledby="tmName">' +
        '<div class="tm-hd">' +
          '<div class="tm-thumb"><img alt="" id="tmArt"></div>' +
          '<div class="tm-hx"><p class="k">유료 본문 · 시험 열람</p><h2 id="tmName"></h2><p class="sub" id="tmSub"></p></div>' +
          '<button class="tm-x" type="button" data-tm-close aria-label="닫기">×</button>' +
        '</div>' +
        '<div class="tm-body" id="tmBody"></div>' +
        '<div class="tm-foot">' +
          '<p class="tm-line">시험 모드 · 실제 결제 아님</p>' +
          '<div class="tm-buyrow"><span class="tm-price" id="tmPrice"></span>' +
          '<button class="tm-buy" type="button" id="tmBuy">결제하기</button></div>' +
          '<p class="tm-msg" id="tmMsg"></p>' +
        '</div>' +
      '</div>';
    document.body.appendChild(d);
    modal = d;

    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-tm-close]')) close();
    });
    d.querySelector('#tmBuy').addEventListener('click', function () {
      var m = d.querySelector('#tmMsg');
      m.textContent = '시험 모드입니다 — 실제 결제는 진행되지 않습니다. 내용은 위에서 끝까지 볼 수 있습니다.';
      m.classList.add('on');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal && modal.classList.contains('on')) close();
    });
    return d;
  }

  function open(id) {
    var p = product(id);
    if (!p) return;
    build();
    var box = document.querySelector('.pw[data-product="' + id + '"]');
    var full = box ? box.querySelector('.pw-full') : null;
    var html = full ? full.innerHTML : '';
    modal.querySelector('#tmName').textContent = p.ko;
    modal.querySelector('#tmSub').textContent = p.sub || '';
    modal.querySelector('#tmPrice').textContent = p.price ? won(p.price) + '원 · 1회 결제' : '무료';
    modal.querySelector('#tmBody').innerHTML = html || '<p class="p">이 상품의 본문이 아직 비어 있습니다.</p>';
    var art = modal.querySelector('#tmArt');
    if (p.art) { art.src = p.art; art.parentNode.style.display = ''; }
    else art.parentNode.style.display = 'none';
    var msg = modal.querySelector('#tmMsg'); msg.textContent = ''; msg.classList.remove('on');
    opener = document.activeElement;
    modal.classList.add('on');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lock');
    modal.querySelector('#tmBody').scrollTop = 0;
    setTimeout(function () { var x = modal.querySelector('.tm-x'); if (x) x.focus(); }, 40);
  }

  function close() {
    if (!modal) return;
    modal.classList.remove('on');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lock');
    if (opener && opener.focus) { try { opener.focus(); } catch (e) {} }
    opener = null;
  }

  /* 잠금 자리(전체 보기 카드)는 어디를 눌러도 열립니다 */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-trial-open]');
    if (!t) return;
    e.preventDefault();
    open(t.getAttribute('data-trial-open'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target.closest && e.target.closest('[data-trial-open]');
    if (!t) return;
    e.preventDefault();
    open(t.getAttribute('data-trial-open'));
  });

  window.TRIAL = {
    on: function () { return on; },
    set: function (v) { on = !!v; save(on); paintSwitch(); },
    open: open
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountSwitch);
  else mountSwitch();
}());
