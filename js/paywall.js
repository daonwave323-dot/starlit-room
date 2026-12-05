/* 별빛서재 · 결제 시트 (2026-12-02)
   한 장으로 끝냅니다 — 상품·금액·결제수단·동의·결제. 다른 링크 없음.
   시험판: 실제 PG 아님. 결제 기록은 이 브라우저에만 ('starlit.orders').
   실제 PG를 붙일 자리는 pay() 안의 TODO 에 적어 두었습니다. */
(function () {
  'use strict';

  var KEY = 'starlit.orders';
  var METHODS = [
    { key: 'kakao', name: '카카오페이', note: '간편결제', ic: 'K' },
    { key: 'naver', name: '네이버페이', note: '간편결제', ic: 'N' },
    { key: 'toss', name: '토스페이', note: '간편결제', ic: 'T' },
    { key: 'card', name: '신용·체크카드', note: '카드', ic: '₩' },
    { key: 'phone', name: '휴대폰 결제', note: '통신사', ic: '☎' }
  ];

  function readOrders() {
    try { var v = localStorage.getItem(KEY); var a = v ? JSON.parse(v) : []; return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function writeOrders(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 40))); return true; } catch (e) { return false; } }
  function has(id) { return readOrders().some(function (o) { return o.product === id && o.status === 'paid'; }); }
  function product(id) {
    var list = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  /* 2026-12-05 (윤창 님 지시) — 수정구 갈래 단품은 아주 첫 결제만 1,900원, 그 뒤로는 2,900원 */
  function firstOrb(id) {
    if (!id || id.indexOf('orb-') !== 0 || id === 'orb-all') return false;
    return !readOrders().some(function (o) { return o.status === 'paid'; });
  }
  function priceOf(id) {
    var p = product(id);
    if (!p) return 0;
    return firstOrb(id) ? 1900 : p.price;
  }
  function won(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function methodName(k) {
    for (var i = 0; i < METHODS.length; i++) if (METHODS[i].key === k) return METHODS[i].name;
    return '카드';
  }

  /* ---------- 잠금 상자 ---------- */
  function openBlock(box) {
    if (!box) return;
    box.classList.add('is-open');
    var full = box.querySelector('.pw-full');
    if (full) full.hidden = false;
  }
  function paint(box) {
    var id = box.getAttribute('data-product');
    var p = product(id);
    if (!p) return;
    var cta = box.querySelector('[data-pw-buy]');
    if (cta) cta.innerHTML = '<b>' + won(p.price) + '원</b>에 열기';
    if (has(id)) openBlock(box);
  }
  function apply(root) {
    [].forEach.call((root || document).querySelectorAll('.pw[data-product]'), paint);
  }

  /* ---------- 시트 ---------- */
  var modal = null, state = { id: null, method: 'kakao' };

  function build() {
    if (modal) return modal;
    var d = document.createElement('div');
    d.className = 'modal';
    d.innerHTML =
      '<div class="modal-bg" data-close></div>' +
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="pwName">' +
        '<section data-pane="form">' +
          '<div class="sheet-hd"><div><p class="k">결제</p><h2 id="pwName"></h2><p class="sub" id="pwSub"></p></div>' +
          '<button class="sheet-x" type="button" data-close aria-label="닫기">×</button></div>' +
          '<div class="money"><b id="pwAmt">0</b><span>원</span><span class="r">1회 결제 · 구독 아님</span></div>' +
          '<p class="pw-coinline" id="pwCoin"></p>' +
          '<button class="pw-upsell" id="pwUpsell" type="button" hidden></button>' +
          '<p class="pay-addon" id="pwAddon" hidden></p>' +
          '<p class="pay-note" id="pwNote" hidden></p>' +
          '<div class="methods" id="pwMethods" role="radiogroup" aria-label="결제수단"></div>' +
          '<label class="agree"><input type="checkbox" id="pwAgree"><span><a href="terms.html" target="_blank" rel="noopener">환불 규정</a>과 주문 내용을 확인했습니다 <b>(필수)</b></span></label>' +
          '<p class="msg" id="pwMsg"></p>' +
          '<button class="btn" id="pwPay" type="button">결제하기</button>' +
          '<p class="trial">시험판 · 실제 결제는 일어나지 않습니다</p>' +
        '</section>' +
        '<section data-pane="doing" hidden><div class="center"><div class="spin"></div>' +
          '<h2>결제를 확인하는 중</h2><p class="sub" id="pwDoing"></p></div></section>' +
        '<section data-pane="done" hidden><div class="center"><div class="check">✓</div>' +
          '<h2>결제가 끝났습니다</h2><p class="sub" id="pwDoneSub"></p></div>' +
          '<div class="done-card" id="pwDoneCard"></div>' +
          '<p style="text-align:center"><span class="saved">보관함에 저장했습니다</span></p>' +
          '<button class="btn" type="button" data-open>결제한 내용 보기</button>' +
          '<p class="trial">이 브라우저에만 저장됩니다</p>' +
        '</section>' +
      '</div>';
    document.body.appendChild(d);
    modal = d;

    d.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { close(); return; }
      if (e.target.closest('[data-open]')) { finish(); }
      if (e.target.closest('#pwUpsell')) { close(); open('orb-all'); return; }
    });
    d.querySelector('#pwMethods').addEventListener('change', function (e) {
      if (e.target.name === 'pwMethod') state.method = e.target.value;
    });
    d.querySelector('#pwAgree').addEventListener('change', function () { d.querySelector('#pwMsg').classList.remove('on'); });
    d.querySelector('#pwPay').addEventListener('click', pay);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('on')) close();
    });
    return d;
  }

  function pane(name) {
    [].forEach.call(modal.querySelectorAll('[data-pane]'), function (s) {
      s.hidden = s.getAttribute('data-pane') !== name;
    });
    modal.querySelector('.sheet').scrollTop = 0;
  }

  function open(id) {
    var p = product(id);
    if (!p) return;
    /* 결제 직전 한 번 로그인 — PAYWALL_ON 일 때만 (js/login.js) */
    if (window.LOGIN && window.LOGIN.needed()) { window.LOGIN.open(function () { open(id); }); return; }
    build();
    state.id = id;
    state.method = 'kakao';
    modal.querySelector('#pwName').textContent = p.ko;
    modal.querySelector('#pwSub').textContent = p.sub;
    /* 선택 추가(인장 · 연금술 단계 해석)가 담겨 있으면 금액에 함께 넣어 보여 줍니다. */
    var addonSum = (window.SEALS ? (window.SEALS.addonFor(id) + window.SEALS.alchemyFor(id)) : 0);
    var base = priceOf(id);
    var total = base + addonSum;
    modal.querySelector('#pwAmt').textContent = won(total);
    modal.querySelector('#pwPay').textContent = window.PAYWALL_READY ? (won(total) + '원 결제하기') : '결제 준비 중';
    var addLine = modal.querySelector('#pwAddon');
    if (addLine) {
      if (addonSum) {
        var parts = [won(base) + '원'];
        if (window.SEALS && window.SEALS.alchemyFor(id)) parts.push('연금술 단계 해석 ' + won(4900) + '원');
        if (window.SEALS && window.SEALS.addonFor(id)) {
          var sealAdd = window.SEALS.addonFor(id);
          var sealNames = window.SEALS.sealLine(id === 'full' ? 'full' : (id === 'chart' ? 'chart' : 'tarot'));
          parts.push('인장 ' + (window.SEALS.addonKind(id) === 'seal-set' ? '3종 세트 ' : '1장 ') + won(sealAdd) + '원' + (sealNames ? ' (' + sealNames + ')' : ''));
        }
        addLine.hidden = false;
        addLine.textContent = parts.join(' + ') + ' = ' + won(total) + '원';
      } else {
        addLine.hidden = true;
        addLine.textContent = '';
      }
    }
    modal.querySelector('#pwMethods').innerHTML = METHODS.map(function (m, i) {
      return '<label class="m"><input type="radio" name="pwMethod" value="' + m.key + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<span class="ic">' + m.ic + '</span><span class="tx">' + m.name + '<i>' + m.note + '</i></span>' +
        '<span class="dot"></span></label>';
    }).join('');
    var note = modal.querySelector('#pwNote');
    if (note) {
      if (id === 'full') { note.hidden = false; note.textContent = '궁합은 포함되지 않습니다. 궁합은 별도 2,900원입니다.'; }
      else { note.hidden = true; note.textContent = ''; }
    }
    var up = modal.querySelector('#pwUpsell');
    if (up) {
      var orbOne = id.indexOf('orb-') === 0 && id !== 'orb-all';
      up.hidden = !orbOne;
      up.textContent = orbOne ? '오늘 갈래 전부 5,900원에 열기' : '';
    }
    modal.querySelector('#pwAgree').checked = false;
    modal.querySelector('#pwMsg').classList.remove('on');
    var coin = modal.querySelector('#pwCoin');
    if (coin) {
      if (window.SHELL && window.SHELL.coinBalance) {
        coin.innerHTML = '<span class="k">가지고 있는 은화</span><b>' + window.SHELL.coinText() + '</b>';
      } else { coin.innerHTML = ''; }
    }
    pane('form');
    modal.classList.add('on');
    document.body.classList.add('lock');
    setTimeout(function () { var x = modal.querySelector('.sheet-x'); if (x) x.focus(); }, 40);
  }

  function close() {
    if (!modal) return;
    modal.classList.remove('on');
    document.body.classList.remove('lock');
  }

  function pay() {
    var p = product(state.id);
    if (!p) return;
    /* 2026-12-05 (윤창 님 지시) — PG 연결 전에는 버튼을 누르면 바로 열립니다.
       약관 체크도 요구하지 않고, 위장 결제 없이 그 자리에서 엽니다. */
    if (window.PAYWALL_READY === false || true) {
      grant(p);
      setTimeout(function () { finish(); }, 350);
      return;
    }
    var agree = modal.querySelector('#pwAgree');
    var msg = modal.querySelector('#pwMsg');
    if (!agree.checked) { msg.textContent = '환불 규정 확인에 체크해야 결제할 수 있습니다.'; msg.classList.add('on'); return; }
    pane('doing');
    modal.querySelector('#pwDoing').textContent = methodName(state.method) + '로 ' + won(priceOf(p.id) + (window.SEALS ? (window.SEALS.addonFor(p.id) + window.SEALS.alchemyFor(p.id)) : 0)) + '원을 확인하고 있습니다.';

    /* ------------------------------------------------------------------
       TODO: PG(포트원 · 토스페이먼츠) 결제 요청 지점
       ① 서버에서 주문번호와 금액을 먼저 만듭니다(금액 위변조 방지).
       ② 브라우저에서 PG SDK 호출 — TossPayments.requestPayment(...) 또는 PortOne.requestPayment(...)
       ③ successUrl 로 돌아오면 서버가 결제조회 API로 금액을 다시 확인한 뒤 아래 grant() 를 부릅니다.
       ④ 서버가 필요한 이유 — 지금 열림 기록은 이 브라우저에만 있어 기기를 바꾸면 사라집니다.
       ------------------------------------------------------------------ */
    setTimeout(function () { grant(p); }, 1100);
  }

  function grant(p) {
    var list = readOrders();
    var addonSeal = window.SEALS ? window.SEALS.addonFor(p.id) : 0;
    var addonAlchemy = window.SEALS ? window.SEALS.alchemyFor(p.id) : 0;
    var st = (window.SEALS && window.SEALS.state) ? window.SEALS.state() : null;
    var pbase = priceOf(p.id);
    var order = {
      id: 'SL' + Date.now().toString(36).toUpperCase(),
      product: p.id, name: p.ko, price: pbase + addonSeal + addonAlchemy, base: pbase,
      method: state.method, methodName: methodName(state.method),
      at: Date.now(), status: 'paid', trial: true
    };
    /* 인장은 결제 뒤에 만들어 보내는 상품입니다 — 고른 값과 입력을 주문에 함께 남겨 둡니다.
       실제 제작·전송(PG 결제 확인 → 파일 생성 → 전달)은 아직 붙이지 않았습니다. */
    if (addonSeal && st) {
      order.addons = {
        seal: { price: addonSeal, name: st.name, intent: st.intent, set: (window.SEALS && window.SEALS.addonKind ? window.SEALS.addonKind(p.id) === 'seal-set' : false) },
        alchemy: addonAlchemy || 0
      };
    } else if (addonAlchemy) {
      order.addons = { alchemy: addonAlchemy };
    }
    list.push(order);
    writeOrders(list);

    modal.querySelector('#pwDoneSub').textContent = p.ko + '을 열었습니다.';
    modal.querySelector('#pwDoneCard').innerHTML =
      '<p><span>상품</span><b>' + p.ko + '</b></p>' +
      '<p><span>금액</span><b>' + won(order.price) + '원</b></p>' +
      '<p><span>결제수단</span><b>' + methodName(state.method) + '</b></p>' +
      '<p><span>주문번호</span><b>' + order.id + '</b></p>';
    pane('done');
    state.order = order;
  }

  function finish() {
    var id = state.id;
    close();
    if (state.order) document.dispatchEvent(new CustomEvent('starlit:unlock', { detail: { product: id, order: state.order } }));
    var box = document.querySelector('.pw[data-product="' + id + '"]');
    if (box) {
      openBlock(box);
      try { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    }
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pw-buy]');
    if (!b) return;
    e.preventDefault();
    var id = b.getAttribute('data-pw-buy');
    if (has(id)) {
      var box = b.closest('.pw');
      if (box) openBlock(box);
      return;
    }
    open(id);
  });

  document.addEventListener('starlit:unlock', function (e) {
    var box = document.querySelector('.pw[data-product="' + e.detail.product + '"]');
    if (box) openBlock(box);
  });

  /* 나중에 그려지는 잠금 상자도 상태를 맞춥니다 */
  if (window.MutationObserver) {
    var t = null;
    new MutationObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () { apply(document); }, 60);
    }).observe(document.body, { childList: true, subtree: true });
  }

  window.PAYWALL = { apply: apply, has: has, open: open, orders: readOrders, won: won, priceOf: priceOf };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { apply(document); });
  else apply(document);
}());
