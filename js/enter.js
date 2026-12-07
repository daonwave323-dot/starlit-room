/* =========================================================
   별빛 서재 · 네 방 입장 화면 — 한 벌의 틀 (라이브, 2026-12-06)
   값은 js/rooms.js 한 곳. 이 파일은 화면(CSS·구조·상태)만 맡습니다.

   주소: #/room/dream · #/room/astro · #/room/tarot · #/room/alchemy
     ① 방 그림이 화면 전체를 덮고(위 64~70%)
     ② 위 왼쪽 '밖으로 나가기' · 오른쪽 방 이름
     ③ 방 소개 한 줄 · 대사창(이름표 + 첫 인사) · 금색 '시작하기'
     ④ 시작하기 → 대사창이 접히고 방마다 다른 입력 패널
     ⑤ 제출 → 라이브의 실제 풀이로 이동
        시인의 방 → js/poet.js (꿈 한 줄·마음 한 줄을 그대로 넘김)
        점성술 → #/chart        (생년월일·시간·도시를 저장하고 차트로)
        타로  → #/tarot        (질문을 넘겨 카드 뽑기로)
        연금술 → #/elements    (생년월일·시간을 저장하고 원소 진단으로)

   그라데이션·글로우·그림자 없음. 움직임을 줄인 기기에서는 전환·타이핑 생략.
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;

  var ROOM_IDS = ['dream', 'astro', 'tarot', 'alchemy'];
  var timers = [];
  var moTimer = null;

  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers.length = 0; }
  function reduce() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  /* 방 id → 라이브 입력 재료의 주제 id (타로 6주제 → 라이브 8주제) */
  var TOPIC_MAP = ['love', 'work', 'money', 'self', 'relation', 'decision'];

  function cities() {
    var a = (window.Astro && window.Astro.CITIES) || [];
    var b = (S && S.CITIES) || [];
    var out = [], seen = {};
    a.concat(b).forEach(function (c) {
      if (!c || !c.ko || seen[c.ko]) return;
      seen[c.ko] = 1; out.push(c);
    });
    return out;
  }
  function cityOf(text) {
    var t = String(text || '').trim();
    var all = cities();
    for (var i = 0; i < all.length; i++) if (all[i].ko === t || all[i].key === t) return all[i];
    if (S) {
      var c = S.CITIES[0];
      for (var j = 0; j < S.CITIES.length; j++) if (S.CITIES[j].ko === t) c = S.CITIES[j];
      return c;
    }
    return null;
  }

  function mount(id) {
    id = ROOM_IDS.indexOf(id) >= 0 ? id : 'dream';
    var R = (window.STARLIT_ROOMS || {})[id];
    if (!R) return;
    if (window.STARLIT_FLOW && window.STARLIT_FLOW.reset) window.STARLIT_FLOW.reset();
    clearTimers();
    if (window.STARLIT_MAP) {
      if (window.STARLIT_MAP.closeRoom) window.STARLIT_MAP.closeRoom();
      if (window.STARLIT_MAP.closeShelf) window.STARLIT_MAP.closeShelf();
    }
    document.body.classList.add('st-room');
    var main = document.getElementById('main');
    var top = document.getElementById('top');
    if (top) top.innerHTML = '';
    var bar = document.getElementById('bar');
    if (bar) { bar.hidden = true; bar.innerHTML = ''; }

    main.innerHTML =
      '<main class="stage" id="stStage">' +
        '<div class="bg"><img id="stRoomImg" src="' + R.img + '" alt="" decoding="async"></div>' +
        '<div class="top">' +
          '<button class="out" id="stOut" type="button" aria-label="밖으로 나가기 — 마을로 돌아갑니다">' +
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7"' +
            ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M6.5 20V9L12 5l5.5 4v11"/><path d="M10 20v-5.4h4V20"/><path d="M3.6 20h16.8"/></svg>' +
            '<span>밖으로 나가기</span></button>' +
          '<p class="rname" id="stRoomName"></p>' +
        '</div>' +
        '<p class="intro"><span class="in"><em id="stIntroFree"></em> · <span id="stIntroRest"></span></span></p>' +
        '<div class="dock">' +
          '<div class="info" id="stInfo" aria-label="방 소개"><div class="body">' +
            '<h2 id="stInfoHead"></h2>' +
            '<div class="face3" id="stFace3" aria-label="표정 세 가지"></div>' +
            '<dl id="stInfoRows"></dl>' +
            '<p class="gex" id="stInfoFoot"></p></div></div>' +
          '<div class="dialog panel" id="stDialog">' +
            '<div class="dhead">' +
              '<span class="who">' +
                '<img class="face" id="stFace" src="" alt="" decoding="async" aria-hidden="true">' +
                '<span class="name" id="stNameTag"></span>' +
              '</span>' +
              '<button class="tw" id="stTw" type="button" aria-expanded="true" aria-controls="stDbody" aria-label="대사 접기">' +
                '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"' +
                ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg>' +
              '</button>' +
            '</div>' +
            '<div class="dbody" id="stDbody">' +
              '<p class="sr-only" id="stGreetSr"></p>' +
              '<div class="say" id="stSay" aria-hidden="true"></div>' +
              '<button class="start" id="stStart" type="button"></button>' +
            '</div>' +
          '</div>' +
          '<form class="ipanel panel" id="stIpanel" hidden novalidate>' +
            '<p class="itab" id="stItab"></p>' +
            '<div class="fields" id="stFields"></div>' +
            '<button class="start" id="stCta" type="submit"></button>' +
            '<p class="iresult" id="stIresult" aria-live="polite"></p>' +
          '</form>' +
          '<button class="more" id="stMore" type="button" aria-expanded="false" aria-controls="stInfo">' +
            '<span id="stMoreLabel"></span><span class="ar" aria-hidden="true">↓</span></button>' +
        '</div>' +
        '<div id="stVeil" aria-hidden="true"></div>' +
      '</main>';

    var $ = function (s) { return main.querySelector(s); };
    var stage = $('#stStage'), veil = $('#stVeil');
    var say = $('#stSay'), dialog = $('#stDialog'), tw = $('#stTw'), dbody = $('#stDbody');
    var start = $('#stStart'), ipanel = $('#stIpanel'), fields = $('#stFields'), result = $('#stIresult');
    var info = $('#stInfo'), more = $('#stMore');
    var isReduce = reduce();

    /* ── 값 채우기 (rooms.js) ─────────────────────────────── */
    /* 방 그림을 처음부터 조금 올려 탁자 위 도구(수정구·카드)가 대사창에 가리지 않게 */
    if (R.shift) {
      stage.style.setProperty('--sy', '-' + Math.round(R.shift * 0.55) + '%');
      stage.classList.add('shift');
    }
    document.title = R.docTitle;
    $('#stRoomImg').alt = R.alt;
    $('#stRoomName').textContent = R.name;
    $('#stIntroFree').textContent = R.introFree;
    $('#stIntroRest').textContent = R.introRest;
    $('#stNameTag').textContent = R.nameTag;
    /* 표정 — 맞이/듣기/놀람. 얼굴은 방 그림에서 잘라낸 같은 얼굴입니다(다시 그리지 않음). */
    var faceEl = $('#stFace');
    var FACE = R.face || {};
    function mood(m) {
      if (!faceEl) return;
      var src = FACE[m] || FACE.meet;
      if (src && faceEl.getAttribute('src') !== src) faceEl.setAttribute('src', src);
      stage.setAttribute('data-mood', m);
    }
    mood('meet');
    $('#stItab').textContent = R.input.tab;
    $('#stCta').textContent = R.input.cta;
    start.textContent = R.startLabel;
    $('#stMoreLabel').textContent = R.name + ' 알아보기';
    $('#stInfoHead').textContent = R.infoHead;
    $('#stInfoRows').innerHTML = R.infoRows.map(function (r) {
      return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
    }).join('');
    $('#stInfoFoot').textContent = R.infoFoot;
    /* 표정 세 가지 — 방 안에서 언제 어떤 얼굴이 되는지 한눈에 */
    var f3 = $('#stFace3');
    if (f3) {
      var MOODKO = [['meet', '맞이'], ['listen', '듣기'], ['surprise', '놀람']];
      f3.innerHTML = MOODKO.map(function (m) {
        var src = FACE[m[0]] || FACE.meet || '';
        return '<figure><img src="' + src + '" alt="' + m[1] + ' 표정"><figcaption>' + m[1] + '</figcaption></figure>';
      }).join('');
    }
    $('#stGreetSr').textContent = R.greeting.join(' ');
    result.textContent = R.result;
    say.innerHTML = R.greeting.map(function (t) {
      return '<p class="ln" data-text="' + S.esc(t) + '"></p>';
    }).join('');
    var lines = [].slice.call(say.querySelectorAll('.ln'));

    function fillAll() { lines.forEach(function (p) { p.textContent = p.getAttribute('data-text'); }); }
    function typeLines() {
      var li = 0, ci = 0;
      (function step() {
        var p = lines[li];
        if (!p) return;
        var t = p.getAttribute('data-text');
        ci++;
        p.textContent = t.slice(0, ci);
        if (ci < t.length) { later(step, 24); return; }
        li++; ci = 0;
        if (li < lines.length) later(step, 240);
      }());
    }
    function skipTyping() { clearTimers(); fillAll(); }
    say.addEventListener('click', skipTyping);

    /* ── 입장 전환 — 0.26초 어둠, 0.42초 밝음 ────────────── */
    if (isReduce) {
      fillAll(); stage.classList.add('in');
    } else {
      later(function () {
        veil.style.transition = 'opacity 420ms linear';
        veil.style.opacity = '0';
        stage.classList.add('in');
        later(typeLines, 320);
      }, 260);
    }

    /* ── 시작하기 → 대사창 접힘 + 입력 패널 ─────────────── */
    function setOpen(open) {
      dbody.hidden = !open;
      dialog.classList.toggle('collapsed', !open);
      tw.setAttribute('aria-expanded', open ? 'true' : 'false');
      tw.setAttribute('aria-label', open ? '대사 접기' : '대사 펼치기');
    }
    tw.addEventListener('click', function () {
      setOpen(dbody.hidden);
      if (!dbody.hidden) mood('meet');
    });
    start.addEventListener('click', function () {
      skipTyping();
      setOpen(false);
      ipanel.hidden = false;
      mood('listen');
      if (R.shift) {
        stage.style.setProperty('--sy', '-' + R.shift + '%');
        stage.classList.add('shift');
      }
      var first = fields.querySelector('textarea, input[type="text"], input[type="date"]');
      if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
    });

    /* ── 입력 재료 ───────────────────────────────────────── */
    var IN = R.input;
    function hours() {
      var o = '<option value="">모름</option>';
      for (var h = 0; h < 24; h++) o += '<option value="' + h + '">' + h + '시</option>';
      return o;
    }
    function field(f) {
      return '<div class="fld"><label for="' + f.id + '">' + f.label + '</label>' + f.el + '</div>';
    }
    function renderFields() {
      var h = '';
      if (IN.kind === 'text') {
        h = '<div class="fld"><label class="sr-only" for="stMain">' + IN.tab + '</label>' +
          '<textarea id="stMain" rows="3" placeholder="' + S.esc(IN.placeholder) + '"></textarea></div>';
      } else if (IN.kind === 'poet') {
        /* 시인의 방 — 첫 화면에서 두 갈래를 고릅니다(2026-12-07). 엔진은 하나, 결과만 갈립니다. */
        h = '<div class="steps" aria-hidden="true">' +
            '<span><i>1</i>이야기 적기</span><b>›</b><span><i>2</i>장면과 시</span><b>›</b><span><i>3</i>오늘 할 일</span>' +
          '</div>' +
          '<div class="modes" role="radiogroup" aria-label="' + S.esc(IN.tab) + '">' +
          (IN.modes || []).map(function (m, i) {
            return '<button class="mode' + (i === 0 ? ' on' : '') + '" type="button" role="radio"' +
              ' aria-checked="' + (i === 0 ? 'true' : 'false') + '" data-mode="' + m.id + '">' +
              '<b>' + S.esc(m.ko) + '</b><span>' + S.esc(m.desc) + '</span></button>';
          }).join('') + '</div>';
      } else if (IN.kind === 'birth') {
        if (IN.nameField) {
          h += field({ id: 'stName', label: '이름 (선택)',
            el: '<input id="stName" type="text" placeholder="이름 또는 별명" autocomplete="off">' });
        }
        h += '<div class="frow">' +
          field({ id: 'stBirth', label: '생년월일 (양력)',
            el: '<input id="stBirth" type="date" min="1900-01-01" max="2026-12-31">' }) +
          field({ id: 'stTime', label: '태어난 시간', el: '<select id="stTime">' + hours() + '</select>' }) +
          '</div>';
        if (IN.cityField) {
          var dl = '<datalist id="stCities">' + cities().map(function (c) {
            return '<option value="' + S.esc(c.ko) + '"></option>';
          }).join('') + '</datalist>';
          h += field({ id: 'stCity', label: '태어난 도시',
            el: '<input id="stCity" type="text" list="stCities" placeholder="예: 서울" autocomplete="off">' + dl });
        }
      } else if (IN.kind === 'tarot') {
        h += '<div class="frow">' +
          field({ id: 'stBirth', label: '생년월일 (선택)',
            el: '<input id="stBirth" type="date" min="1900-01-01" max="2026-12-31">' }) +
          field({ id: 'stTopic', label: '주제', el: '<select id="stTopic">' +
            IN.topics.map(function (t, i) { return '<option value="' + i + '">' + t.ko + '</option>'; }).join('') +
            '</select>' }) +
          '</div>';
        h += field({ id: 'stQ', label: '질문', el: '<select id="stQ"></select>' });
        h += field({ id: 'stArea', label: IN.areaLabel,
          el: '<textarea id="stArea" rows="2" placeholder="' + S.esc(IN.areaPh) + '"></textarea>' });
      }
      fields.innerHTML = h;
      if (IN.kind === 'poet') {
        [].forEach.call(fields.querySelectorAll('[data-mode]'), function (b) {
          b.addEventListener('click', function () {
            [].forEach.call(fields.querySelectorAll('[data-mode]'), function (x) {
              var on = x === b;
              x.classList.toggle('on', on);
              x.setAttribute('aria-checked', on ? 'true' : 'false');
            });
          });
        });
      }
      if (IN.kind === 'tarot') {
        var topic = $('#stTopic'), q = $('#stQ');
        function fillQ() {
          q.innerHTML = IN.topics[+topic.value].qs.map(function (s) {
            return '<option>' + S.esc(s) + '</option>';
          }).join('');
        }
        topic.addEventListener('change', fillQ);
        fillQ();
      }
      /* 이미 저장된 생년월일이 있으면 미리 채워 둡니다(같은 기기) */
      try {
        var b = S && S.birth ? S.birth() : null;
        if (b && b.y && $('#stBirth')) {
          $('#stBirth').value = b.y + '-' + (b.m < 10 ? '0' : '') + b.m + '-' + (b.d < 10 ? '0' : '') + b.d;
          if ($('#stTime')) $('#stTime').value = (b.unknown || b.h === null || b.h === undefined) ? '' : String(b.h);
          if ($('#stCity') && b.city) $('#stCity').value = b.city;
        }
      } catch (e) {}
    }
    renderFields();
    /* 입력칸 아래 주인의 안내 한 마디 — 값은 rooms.js 의 input.guide (2026-12-06) */
    var cta = $('#stCta');
    if (IN.guide && cta && cta.parentNode) {
      var ih = document.createElement('p');
      ih.className = 'ihint';
      ih.textContent = IN.guide;
      cta.parentNode.insertBefore(ih, cta);
    }

    function firstEmpty() {
      if (IN.kind === 'text') {
        var a = $('#stMain');
        return a && !a.value.trim() ? a : null;
      }
      if (IN.kind === 'birth') {
        var b = $('#stBirth');
        if (b && !b.value) return b;
        var c = $('#stCity');
        if (c && !c.value.trim()) return c;
      }
      return null;
    }

    /* ── 제출 → 라이브의 실제 풀이로 ─────────────────────── */
    function saveBirth(nameField) {
      var v = $('#stBirth') ? $('#stBirth').value : '';
      if (!v) return null;
      var p = v.split('-');
      var t = $('#stTime') ? $('#stTime').value : '';
      var unknown = t === '';
      var city = $('#stCity') ? cityOf($('#stCity').value) : cityOf('서울');
      if (!city) city = { key: 'seoul', ko: '서울', lat: 37.5665, lon: 126.978, zone: 'Asia/Seoul' };
      var b = {
        name: nameField && $('#stName') ? ($('#stName').value || '').trim() : '',
        y: +p[0], m: +p[1], d: +p[2],
        calendar: 'solar', leap: false,
        unknown: unknown,
        h: unknown ? null : +t,
        mi: unknown ? null : 0,
        cityKey: city.key || city.ko, city: city.ko, lat: city.lat, lon: city.lon,
        gender: ''
      };
      if (S && S.saveBirth) S.saveBirth(b);
      return b;
    }

    ipanel.addEventListener('submit', function (e) {
      e.preventDefault();
      var miss = firstEmpty();
      if (miss) {
        result.textContent = IN.guide;
        miss.focus();
        miss.scrollIntoView({ block: 'nearest' });
        return;
      }
      if (!window.STARLIT_FLOW) { result.textContent = R.result; return; }
      /* 주인이 한 번 놀란 표정과 한 마디 — 그다음 풀이 화면으로 */
      result.textContent = R.react || R.result;
      mood('surprise');

      /* 제출하면 주인이 한 번 놀란 표정을 짓고, 그다음 풀이 화면으로 넘어갑니다. */
      var go = function (fn) { later(fn, isReduce ? 0 : 480); };
      if (IN.kind === 'text') {
        var txt = $('#stMain').value.trim();
        go(function () {
          window.DREAM.pending = txt;
          window.STARLIT_FLOW.openAxis('dream');
        });
        return;
      }
      if (IN.kind === 'poet') {
        var on = fields.querySelector('[data-mode].on');
        var mv = on ? on.getAttribute('data-mode') : 'dream';
        go(function () {
          if (window.POET) { window.POET.state.mode = mv; window.POET.state.result = null; }
          window.STARLIT_FLOW.openAxis('dream', mv);
        });
        return;
      }
      if (IN.kind === 'birth') {
        saveBirth(IN.nameField);
        go(function () { window.STARLIT_FLOW.openAxis(id === 'alchemy' ? 'elements' : 'chart'); });
        return;
      }
      if (IN.kind === 'tarot') {
        if ($('#stBirth').value) saveBirth(false);
        var direct = $('#stArea').value.trim();
        var q = direct || ($('#stQ') ? $('#stQ').value : '');
        go(function () {
          window.STARLIT_FLOW.openTarot({ question: q, topic: TOPIC_MAP[+$('#stTopic').value] || 'love' });
        });
        return;
      }
    });

    /* ── 방 알아보기 ─────────────────────────────────────── */
    more.addEventListener('click', function () {
      var on = more.getAttribute('aria-expanded') === 'true';
      more.setAttribute('aria-expanded', on ? 'false' : 'true');
      info.classList.toggle('on', !on);
      if (!on) info.scrollTop = 0;
    });

    /* ── 밖으로 나가기 — 어두워진 뒤 마을로 ──────────────── */
    $('#stOut').addEventListener('click', function () {
      clearTimers();
      if (isReduce) { leave(); return; }
      veil.style.transition = 'opacity 260ms linear';
      veil.style.opacity = '1';
      later(leave, 280);
    });
    function leave() {
      document.body.classList.remove('st-room');
      /* 들어온 대문으로 돌아갑니다 — 지도에서 들어왔으면 지도로, 마을에서 들어왔으면 마을로.
         (미리보기: 지도 D안과 마을 노드판을 둘 다 시험하기 위해) */
      var gate = window.__gate === 'map' ? '#/map' : '#/village';
      if (gate === '#/map') document.title = '별빛서재 — 오늘의 운세와 타로';
      if (location.hash !== gate) location.hash = gate;
      else if (gate === '#/map' && window.STARLIT_FLOW) window.STARLIT_FLOW.home();
      else if (window.STARLIT_VILLAGE) window.STARLIT_VILLAGE.mount();
    }
  }

  function unmount() {
    clearTimers();
    document.body.classList.remove('st-room');
    var v = document.getElementById('stVeil');
    if (v) v.style.display = 'none';
  }

  window.STARLIT_ENTER = { mount: mount, unmount: unmount, rooms: ROOM_IDS };
}());
