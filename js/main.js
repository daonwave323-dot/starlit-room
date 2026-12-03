/* 별빛서재 · 공통 스크립트
   - 저장은 localStorage만. 서버 전송 없음.
*/
(function () {
  'use strict';
  var T = window.TARARIN || {};
  var KEY = { birth: 'tararin.birth', opened: 'tararin.opened', draws: 'tararin.draws', tour: 'tararin.tour' };

  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function pad(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function todayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function glyph(ch) { return String(ch || '').replace(/[\uFE0F]/g, '') + '\uFE0E'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  function signById(id) { for (var i = 0; i < T.signs.length; i++) if (T.signs[i].id === id) return T.signs[i]; return T.signs[0]; }
  function signIndex(id) { for (var i = 0; i < T.signs.length; i++) if (T.signs[i].id === id) return i; return 0; }

  /* 날짜 → 태양 별자리 (경계 근처는 표시)
     START의 시작일은 js/data.js의 별자리 기간과 같습니다.
     달력 순서(CYCLE)로 훑어, 마지막으로 지난 시작일의 별자리를 씁니다.
     (12월 22일 이후가 사수자리로 새지 않도록, 그리고 1월 초가 염소자리로 남도록) */
  var START = { aquarius: [1, 20], pisces: [2, 19], aries: [3, 21], taurus: [4, 20], gemini: [5, 21], cancer: [6, 22], leo: [7, 23], virgo: [8, 23], libra: [9, 23], scorpio: [10, 23], sagittarius: [11, 23], capricorn: [12, 22] };
  var CYCLE = ['aquarius', 'pisces', 'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn'];
  var ORDER = ['capricorn', 'aquarius', 'pisces', 'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius'];
  function sunIndexAt(m, d) {
    var id = 'capricorn';
    for (var i = 0; i < CYCLE.length; i++) {
      var st = START[CYCLE[i]];
      if (m > st[0] || (m === st[0] && d >= st[1])) id = CYCLE[i];
    }
    return ORDER.indexOf(id);
  }
  function shiftDate(m, d, delta) {
    var t = new Date(2000, m - 1, d);  /* 2000년은 윤년이라 2월 29일도 하루씩 옮겨 볼 수 있습니다 */
    t.setDate(t.getDate() + delta);
    return { m: t.getMonth() + 1, d: t.getDate() };
  }
  function sunFromDate(m, d) {
    var idx = sunIndexAt(m, d);
    var p = shiftDate(m, d, -1), n = shiftDate(m, d, 1);
    var cusp = sunIndexAt(p.m, p.d) !== idx || sunIndexAt(n.m, n.d) !== idx;
    return { id: ORDER[idx], cusp: cusp };
  }

  function pushOpened(o) {
    var l = read(KEY.opened, []); l.unshift(o); write(KEY.opened, l.slice(0, 24));
  }
  function liveBirth() {
    var b = read(KEY.birth, null);
    if (!b) return null;
    var sun = sunFromDate(b.m, b.d);
    return { birth: b, sunId: sun.id, cusp: sun.cusp };
  }

  /* 어느 별자리를 보여 줄지 정합니다 — 주소의 id → 저장된 생년월일 → 없음 */
  function resolveSign(paramId) {
    if (paramId && START[paramId]) return { id: paramId, from: 'param' };
    var live = liveBirth();
    if (live) return { id: live.sunId, from: 'birth', live: live };
    return { id: '', from: '' };
  }

  /* ---------- 대문: 별자리 12칸 ---------- */
  function initSignGrid() {
    var grid = document.getElementById('signs-grid');
    if (!grid) return;
    var preview = document.getElementById('sign-preview');
    var cur = new URLSearchParams(location.search).get('sign') || '';
    var pick = new URLSearchParams(location.search).get('pick') || '';
    var live = liveBirth();
    var head = '';
    if (live) {
      var bs = signById(live.sunId), bb = live.birth;
      head = '<div class="note-box" style="margin-bottom:12px"><b>입력하신 ' + bb.y + '. ' + pad(bb.m) + '. ' + pad(bb.d) + '. 로 보면 태양은 ' + bs.ko + '예요.</b> ' +
        bs.tag + '입니다. <a href="sign.html">' + bs.ko + ' 해설 열기</a> · <a href="chart.html">생년월일 고치기</a></div>';
    } else if (pick === 'sign') {
      head = '<div class="note-box" style="margin-bottom:12px">아직 생년월일이 없어서, 어느 별자리의 해설을 볼지 먼저 골라 주셔야 해요. <a href="chart.html">생년월일을 넣으시면</a> 그 날짜의 별자리로 바로 열립니다.</div>';
    }
    if (head) grid.insertAdjacentHTML('beforebegin', head);

    grid.innerHTML = T.signs.map(function (s) {
      var disc = s.icon
        ? '<span class="disc"><img src="' + s.icon + '" alt="' + s.ko + ' 표식"></span>'
        : '<span class="disc blank"><span class="gl" aria-hidden="true">' + glyph(s.glyph) + '</span></span>';
      return '<a class="sign-chip" href="sign.html?id=' + s.id + '" data-id="' + s.id + '">' + disc +
        '<span class="nm">' + s.ko + '</span><span class="rg">' + s.range + '</span></a>';
    }).join('');

    function previewSign(id) {
      var s = signById(id);
      if (!preview) return;
      preview.innerHTML =
        '<div class="signpanel">' +
        '<div class="sp-head">' + (s.icon ? '<span class="disc"><img src="' + s.icon + '" alt=""></span>' : '<span class="disc blank"><span class="gl">' + s.glyph + '</span></span>') +
        '<div><h3>' + s.ko + '</h3><div class="meta">' + s.range + '<i>·</i>' + s.el + '<i>·</i>' + s.ruler + '</div></div>' +
        '<div class="sp-tag">' + s.tag + '</div></div>' +
        '<div class="blk"><div class="kh">성격 ①</div><p>' + s.blocks[0].s.join(' ') + '</p></div>' +
        '<div class="sp-foot"><a class="btn" href="sign.html?id=' + s.id + '">' + s.ko + ' 전체 보기</a>' +
        '<a class="btn ghost" href="stars.html?sign=' + s.id + '">같은 별자리 유명인</a></div></div>';
      preview.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    /* 칸은 각각 sign.html?id=… 링크입니다. 누르면 그 별자의 해설 화면으로 바로 갑니다.
       (예전에는 여기서 preventDefault로 미리보기만 띄워, 눌러도 넘어가지 않는 것처럼 보였습니다.)
       미리보기는 아래 '오늘의 별자리 뽑기'에서 그대로 씁니다. */

    var draw = document.getElementById('drawSign');
    if (draw) draw.addEventListener('click', function () {
      var i = Math.floor(Math.random() * T.signs.length);
      var s = T.signs[i];
      [].forEach.call(grid.querySelectorAll('.sign-chip'), function (b) { b.classList.toggle('on', b.getAttribute('data-id') === s.id); });
      previewSign(s.id);
    });
  }

  /* ---------- 대문: 오늘의 하늘 미리보기 ---------- */
  function initSkyPreview() {
    var host = document.getElementById('skyPreview');
    if (!host || !T.sky) return;
    host.innerHTML = T.sky.items.map(function (it) {
      return '<div class="mrow"><div class="d">' + it.when + '<br><span style="font-size:9.5px;color:var(--silver2)">' + it.time + '</span></div>' +
        '<div class="e"><b>' + it.title + '</b><span>' + it.body.split('. ').slice(0, 2).join('. ') + '.</span></div><span class="free">무료</span></div>';
    }).join('');
  }

  /* ---------- 02 출생 정보 ---------- */
  function initBirthForm() {
    var form = document.getElementById('birthForm');
    if (!form) return;
    /* 입력이 끝나면 결과 화면으로 넘깁니다 (2026-12-03 화면 분리).
       ?next=today 이면 오늘의 별자리, 아니면 차트 원판. */
    var nextParam = new URLSearchParams(location.search).get('next') || '';
    var targetPage = nextParam === 'today' ? 'today.html' : 'chart-view.html';
    if (nextParam === 'today') {
      var e1 = document.getElementById('chartEyebrow'), h1 = document.getElementById('chartH1'),
          ld = document.getElementById('chartLead'), bt = document.getElementById('birthSubmit');
      if (e1) e1.textContent = '오늘의 별자리 · 1단계';
      if (h1) h1.innerHTML = '태어난 날과 <em>자리</em>를<br>적으면 오늘의 별자리가 열립니다';
      if (ld) ld.textContent = '오늘의 별자리는 태어난 날의 태양 자리로 봅니다. 날짜만 있어도 열리지만, 시각과 출생지를 넣으시면 달과 상승궁까지 함께 읽습니다.';
      if (bt) bt.textContent = '오늘의 별자리 보기 →';
    }
    var y = form.querySelector('[name=y]'), m = form.querySelector('[name=m]'), d = form.querySelector('[name=d]');
    var h = form.querySelector('[name=h]'), mi = form.querySelector('[name=mi]');
    var unknown = form.querySelector('[name=unknown]'), city = form.querySelector('[name=city]');
    var err = document.getElementById('birthErr');
    var html = '', i;
    for (i = 1930; i <= 2016; i++) html += '<option value="' + i + '">' + i + '년</option>';
    y.innerHTML = html; html = '';
    for (i = 1; i <= 12; i++) html += '<option value="' + i + '">' + i + '월</option>';
    m.innerHTML = html; html = '';
    for (i = 1; i <= 31; i++) html += '<option value="' + i + '">' + i + '일</option>';
    d.innerHTML = html; html = '';
    for (i = 0; i <= 23; i++) html += '<option value="' + i + '">' + pad(i) + '시</option>';
    h.innerHTML = html; html = '';
    for (i = 0; i <= 55; i += 5) html += '<option value="' + i + '">' + pad(i) + '분</option>';
    mi.innerHTML = html;

    /* 출생지 — 계산 엔진의 도시 목록(55곳). 없으면 한국 주요 도시만 */
    var CH = window.TRCHART;
    var manual = document.getElementById('manualGeo');
    var latI = form.querySelector('[name=lat]'), lonI = form.querySelector('[name=lon]'), utcS = form.querySelector('[name=utc]');
    var cityList = (CH && CH.cities()) || [];
    if (cityList.length) {
      city.innerHTML = cityList.map(function (c) {
        return '<option value="' + c.key + '">' + CH.cityLabel(c) + '</option>';
      }).join('') + '<option value="__manual">직접 입력 (위도 · 경도 · 시간대)</option>';
    } else {
      city.innerHTML = '<option value="seoul">서울</option><option value="busan">부산</option><option value="incheon">인천</option>' +
        '<option value="daegu">대구</option><option value="daejeon">대전</option><option value="gwangju">광주</option>' +
        '<option value="jeju">제주</option><option value="paju">파주</option><option value="__manual">직접 입력 (위도 · 경도 · 시간대)</option>';
    }
    if (utcS) {
      var offs = '';
      for (var k = -12; k <= 14; k++) {
        for (var half = 0; half < 2; half++) {
          if (k === 14 && half) continue;
          var mins = k * 60 + half * 30;
          var lab = 'UTC' + (mins < 0 ? '−' : '+') + pad(Math.floor(Math.abs(mins) / 60)) + ':' + pad(Math.abs(mins) % 60);
          offs += '<option value="' + mins + '"' + (mins === 540 ? ' selected' : '') + '>' + lab + '</option>';
        }
      }
      utcS.innerHTML = offs;
    }
    function syncManual() {
      var on = city.value === '__manual';
      if (manual) manual.style.display = on ? 'block' : 'none';
      if (latI) latI.disabled = !on;
      if (lonI) lonI.disabled = !on;
      if (utcS) utcS.disabled = !on;
    }
    city.addEventListener('change', syncManual);

    var saved = read(KEY.birth, null);
    if (saved) {
      y.value = saved.y; m.value = saved.m; d.value = saved.d; h.value = saved.h; mi.value = saved.mi;
      var hasGeo = saved.lat !== null && saved.lat !== undefined && saved.lon !== null && saved.lon !== undefined;
      if (hasGeo) {
        city.value = '__manual';
        latI.value = saved.lat; lonI.value = saved.lon;
        if (saved.zoneMinutes !== null && saved.zoneMinutes !== undefined && utcS) utcS.value = String(saved.zoneMinutes);
      } else {
        var savedKey = saved.cityKey || (CH ? CH.keyFromKo(saved.city) : '');
        if (savedKey && city.querySelector('option[value="' + savedKey + '"]')) city.value = savedKey;
        else city.value = 'seoul';
      }
      if (saved.unknown) { unknown.checked = true; h.disabled = mi.disabled = true; }
    } else { y.value = '1995'; m.value = '11'; d.value = '1'; h.value = '2'; mi.value = '45'; }
    syncManual();

    unknown.addEventListener('change', function () { h.disabled = mi.disabled = unknown.checked; });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var yy = +y.value, mm = +m.value, dd = +d.value;
      var dim = new Date(yy, mm, 0).getDate();
      if (dd > dim) { err.textContent = '그 달에는 ' + dim + '일까지만 있습니다. 날짜를 다시 확인해 주세요.'; err.style.display = 'block'; return; }
      var data = { y: yy, m: mm, d: dd, h: +h.value, mi: +mi.value, unknown: unknown.checked, at: Date.now() };
      if (city.value === '__manual') {
        var la = parseFloat(latI.value), lo = parseFloat(lonI.value);
        if (!isFinite(la) || !isFinite(lo) || la < -89.9 || la > 89.9 || lo < -180 || lo > 180) {
          err.textContent = '직접 입력을 고르셨습니다. 위도는 −89.9~89.9, 경도는 −180~180 사이 숫자로 넣어 주세요. (예: 위도 37.5665 · 경도 126.978)';
          err.style.display = 'block'; return;
        }
        var off = utcS ? +utcS.value : 540;
        data.lat = +la.toFixed(4); data.lon = +lo.toFixed(4); data.zoneMinutes = off; data.cityKey = '';
        data.city = '직접 입력 · UTC' + (off < 0 ? '−' : '+') + pad(Math.floor(Math.abs(off) / 60)) + ':' + pad(Math.abs(off) % 60);
      } else {
        var ck = city.value, cobj = null;
        for (var ci = 0; ci < cityList.length; ci++) if (cityList[ci].key === ck) cobj = cityList[ci];
        data.cityKey = ck;
        data.city = cobj ? cobj.ko : (city.options[city.selectedIndex] ? city.options[city.selectedIndex].text : ck);
        data.lat = null; data.lon = null; data.zoneMinutes = null;
      }
      err.style.display = 'none';
      write(KEY.birth, data);
      pushOpened({ type: 'birth', title: yy + '. ' + pad(mm) + '. ' + pad(dd) + ' 출생 정보', sub: (data.unknown ? '시각 모름' : pad(data.h) + ':' + pad(data.mi)) + ' · ' + data.city, href: targetPage, at: Date.now() });
      location.href = targetPage;
    });

    /* 저장된 값은 칸에 채워 두고, 결과는 다음 화면에서 보여 줍니다 */
    var sb = document.getElementById('savedBirth');
    if (sb && saved) {
      sb.innerHTML = '<div class="note-box" style="font-size:11.5px">저장된 값 — <b>' + saved.y + '. ' + pad(saved.m) + '. ' + pad(saved.d) + '.' +
        (saved.unknown ? ' 시각 모름' : ' ' + pad(saved.h) + ':' + pad(saved.mi)) + ' · ' + saved.city + '</b><br>위 칸에 그대로 채워 두었습니다. 고치고 아래 버튼을 누르면 그 값으로 계산합니다.</div>';
    }
  }

  /* ---------- 02 출생 정보: 제출 직후 확인 블록 ---------- */
  function rangeKo(range) {
    var m = String(range || '').match(/(\d{1,2})\.\s*(\d{1,2})\s*[–\-~]\s*(\d{1,2})\.\s*(\d{1,2})/);
    if (!m) return '';
    return (+m[1]) + '월 ' + (+m[2]) + '일부터 ' + (+m[3]) + '월 ' + (+m[4]) + '일까지';
  }
  function cuspSentence(id, m, d) {
    var p = shiftDate(m, d, -1), n = shiftDate(m, d, 1);
    var pid = ORDER[sunIndexAt(p.m, p.d)], nid = ORDER[sunIndexAt(n.m, n.d)];
    var other = pid !== id ? pid : nid;
    if (!other || other === id) return '';
    var mine = signById(id), oth = signById(other);
    var when = pid !== id
      ? m + '월 ' + d + '일은 ' + oth.ko + '에서 ' + mine.ko + '로 넘어가는 날'
      : m + '월 ' + d + '일은 ' + mine.ko + '의 마지막 날이고, 다음 날에 ' + oth.ko + '로 넘어가는 날';
    return when + '이에요. 해가 넘어가는 날이라 하루 차이로 달라질 수 있어요. 태어난 해와 시각에 따라 ' + oth.ko + '로 볼 수도 있습니다.';
  }
  function renderBirthResult(birth, scroll) {
    var host = document.getElementById('birthResult');
    if (!host || !birth) return;
    /* 방금 저장한 출생 정보로 실제 계산 (없으면 날짜로 별자리만) */
    var CH = (window.TRCHART && window.TRCHART.live) ? window.TRCHART.live() : null;
    var sunPos = CH ? CH.positions[0] : null, moonPos = CH ? CH.positions[1] : null;
    var asc = (CH && CH.angles) ? CH.angles.asc : null;
    var dateSun = sunFromDate(birth.m, birth.d);
    var sunId = sunPos ? sunPos.sign : dateSun.id;
    var s = signById(sunId);
    var rk = rangeKo(s.range);
    var basis = sunPos
      ? '해가 ' + sunPos.text + '에 있습니다. 출생지 ' + birth.city + ' 기준으로 계산했습니다.'
      : s.ko + (rk ? '는 ' + rk + '예요. 이 날짜가 그 안에 들어가서 ' : '의 기간 안에 드는 날짜라 ') + s.ko + '로 계산했어요.';
    var posLine = sunPos
      ? '<p style="font-size:11.5px;line-height:1.8;margin-top:6px">태양 <b>' + sunPos.text + '</b> · 달 <b>' + moonPos.text + '</b>' +
        (asc ? ' · 상승궁 <b>' + asc.text + '</b>' : ' · 상승궁 <b>보지 않음</b>') +
        (birth.unknown ? '' : (CH && CH.angles.mc ? ' · MC <b>' + CH.angles.mc.text + '</b>' : '')) + '</p>'
      : '';
    /* 태양이 별자리 경계에 바짝 붙었을 때 — 계산값으로 정확히 판정합니다 */
    var edgeWarn = '';
    if (sunPos) {
      var edgeDeg = sunPos.lon % 30;
      if (edgeDeg < 0.5) edgeWarn = '<div class="warn"><b>경계일입니다</b> — 태양이 ' + sunPos.text + '로 막 들어섰습니다. 입력하신 날짜·시각 그대로의 계산이며, 날짜가 하루만 달라도 이웃 별자리가 됩니다.</div>';
      else if (edgeDeg > 29.5) edgeWarn = '<div class="warn"><b>경계일입니다</b> — 태양이 ' + sunPos.text + '로 넘어가기 직전입니다. 입력하신 날짜·시각 그대로의 계산이며, 날짜가 하루만 달라도 이웃 별자리가 됩니다.</div>';
    }

    host.innerHTML =
      '<div class="signpanel" id="birthConfirm" style="margin-top:16px">' +
      '<div class="sp-head">' +
      (s.icon ? '<span class="disc"><img src="' + s.icon + '" alt="' + s.ko + ' 표식"></span>'
        : '<span class="disc blank"><span class="gl" aria-hidden="true">' + glyph(s.glyph) + '</span></span>') +
      '<div><h3>태어나신 날로 보면 ' + s.ko + '입니다</h3>' +
      '<div class="meta">' + s.range + '<i>·</i>' + s.el + '<i>·</i>지배 행성 ' + s.ruler + '</div></div>' +
      '<div class="sp-tag">' + s.tag + '</div>' +
      '</div>' +
      '<div class="blk" style="margin-top:12px"><div class="kh">계산 근거</div>' +
      '<p>생년월일 ' + birth.y + '. ' + pad(birth.m) + '. ' + pad(birth.d) + '. — ' + basis + '</p>' + posLine +
      (sunPos ? '<p style="font-size:10.5px;color:var(--silver2);margin-top:6px">' + CH.basis + ' — 이 브라우저 안에서 계산했습니다.</p>' : '') + '</div>' +
      ((edgeWarn) ? edgeWarn : ((!sunPos && dateSun.cusp) ? '<div class="warn"><b>경계일입니다</b> — ' + cuspSentence(dateSun.id, birth.m, birth.d) + '</div>' : '')) +
      (birth.unknown ? '<p class="marginnote">태어난 시각을 모른다고 하셔서 <b>상승궁과 하우스는 열지 않았어요.</b> 태양·달·행성은 그날 정오(12:00, 출생지 기준) 자리로 계산합니다. 달은 하루에 12~15도 움직여 하루 안에 별자리가 바뀔 수 있고, 시각을 넣으시면 상승궁과 하우스까지 열립니다.</p>' : '') +
      '<div style="margin-top:16px"><a class="btn wide" href="sign.html" style="min-height:54px;font-size:14px">내 별자리 읽기</a></div>' +
      '<p class="altlink">차트 원판부터 보고 싶으시면 <a href="chart-view.html">차트 원판 보기</a></p>' +
      '<p style="font-size:10.5px;line-height:1.7;color:var(--silver2);margin-top:9px">날짜나 시각을 바꾸신 뒤에는 위의 「내 별자리 확인하기」를 다시 눌러 주세요.</p>' +
      '</div>';

    if (scroll) {
      host.scrollIntoView({ behavior: 'smooth', block: 'center' });
      /* 지금 하는 일 줄도 확인 단계로 바꿉니다 */
      var ns = document.getElementById('nowStep'), nx = document.getElementById('nextStep');
      if (ns) ns.textContent = s.ko + ' 확인';
      if (nx) nx.innerHTML = '· 다음 <a href="sign.html">내 별자리 읽기</a>';
    }
  }

  /* ---------- 04 요약 3줄 (summary.html / report.html) ---------- */
  function initSummary() {
    var host = document.getElementById('summaryHost');
    if (!host) return;
    var CH = window.TRCHART ? window.TRCHART.get() : null;
    var live = !!(CH && CH.live);
    var birth = live ? CH.birth : null;
    var exSunId = (T.example && T.example.sun && T.example.sun.sign) || T.signs[0].id;
    var sunPos = CH ? CH.positions[0] : null;
    var moonPos = CH ? CH.positions[1] : null;
    var ascPos = (CH && CH.angles) ? CH.angles.asc : null;
    var sun = signById(sunPos ? sunPos.sign : exSunId);
    var moon = signById(moonPos ? moonPos.sign : T.example.moon.sign);
    var ris = signById(ascPos ? ascPos.sign : T.example.rising.sign);
    var noTime = live && !CH.timeKnown;
    var exTag = '<span style="font-size:9px;color:#8C9A93">예시</span>';

    var el = [sun.el, moon.el].concat(noTime ? [] : [ris.el]);
    var cnt = {}; el.forEach(function (e) { cnt[e] = (cnt[e] || 0) + 1; });
    var missing = ['불', '흙', '공기', '물'].filter(function (e) { return !cnt[e]; });
    var twice = ['불', '흙', '공기', '물'].filter(function (e) { return cnt[e] > 1; });
    var duo = noTime ? '두 자리' : '세 자리';
    var line2 = (noTime && el[0] === el[1])
      ? '태양과 달이 모두 ' + el[0] + '입니다. 같은 원소가 두 번 겹쳐 강점이 선명한 대신 한쪽으로 쏠리기 쉬워, 반대 원소를 곁에 두는 편이 좋습니다.'
      : missing.length === 1
        ? duo + '를 원소로 나누면 ' + el.join(' · ') + '이고 ' + missing[0] + '이 하나 비어 있습니다. 그 자리가 필요한 순간에는 평소 쓰지 않던 방식이 답이 됩니다.'
        : (twice.length
          ? duo + '를 원소로 나누면 ' + el.join(' · ') + '으로 ' + twice[0] + '이 겹칩니다. 강점이 선명한 대신 한쪽으로 쏠리기 쉬워, 반대 원소를 곁에 두는 편이 좋습니다.'
          : duo + '를 원소로 나누면 ' + el.join(' · ') + '으로 고르게 퍼져 있습니다. 치우침은 적지만 결정할 때 힘이 분산되기 쉬워, 순서를 정해 두는 편이 좋습니다.');

    var stamp = birth
      ? birth.y + '. ' + pad(birth.m) + '. ' + pad(birth.d) + (noTime ? ' · 시각 모름' : ' ' + pad(birth.h) + ':' + pad(birth.mi)) + ' · ' + birth.city
      : (T.example.label || '예시 차트');
    var posLine = CH
      ? '태양 <b>' + sunPos.text + '</b> · 달 <b>' + moonPos.text + '</b> · 상승궁 <b>' + (noTime ? '보지 않음' : ascPos.text) + '</b>'
      : '';
    var note = live
      ? (noTime
        ? '태어난 시각을 몰라 상승궁·하우스는 열지 않았습니다. 행성과 달은 그날 정오(12:00, 출생지 기준) 자리입니다.'
        : '출생 정보로 계산한 실제 값입니다. ' + CH.basis + '.')
      : '아직 출생 정보가 없어 예시 차트로 보여 드립니다.';

    host.innerHTML =
      '<div class="chips">' +
      '<span class="chip">태양 <b>' + sun.ko + '</b>' + (live ? '' : exTag) + '</span>' +
      '<span class="chip">달 <b>' + moon.ko + '</b>' + (live ? '' : exTag) + '</span>' +
      '<span class="chip">상승궁 <b>' + (noTime ? '보지 않음' : ris.ko) + '</b>' +
      (noTime ? '<span style="font-size:9px;color:#8C9A93">시각 모름</span>' : (live ? '' : exTag)) + '</span>' +
      '</div>' +
      '<p style="font-size:10.5px;color:var(--silver2);margin:8px 0 4px">' + stamp + ' — ' + note + '</p>' +
      (posLine ? '<p style="font-size:10.5px;color:var(--silver2);margin:0 0 12px">' + posLine + '</p>' : '<div style="height:8px"></div>') +
      '<div class="layers" style="margin-top:0">' +
      '<div class="layer"><div class="n">一</div><div class="c"><b>요약</b><p id="sumLead">' + sun.sunOne + ' 달은 ' + moon.ko + ', 상승궁은 ' + (noTime ? '시각이 없어 비워 두었습니다.' : ris.ko + '입니다.') + '</p></div></div>' +
      '<div class="layer"><div class="n">二</div><div class="c"><b>이유</b><p id="sumWhy">' + line2 + '</p></div></div>' +
      '<div class="layer"><div class="n">三</div><div class="c"><b>오늘 할 일</b><p id="sumToday">' + sun.todo + '</p></div></div>' +
      '</div>' +
      (live ? '<div class="prose" style="margin-top:16px"><p>' + sun.blocks[0].s.join(' ') + '</p><p>' + moon.moonOne + '</p>' +
        (noTime ? '' : '<p id="risLine">' + ris.risOne + '</p>') + '</div>'
        : '<div class="marginnote">아직 출생 정보가 없어 예시로 보여 드립니다. <a href="chart.html">내 출생 정보를 넣으면</a> 태양 자리부터 바뀝니다.</div>');

    /* 해설 데이터가 오면 세 줄과 상승궁 문단을 그 차트의 문장으로 바꿉니다. */
    if (live && window.TRINTERP) {
      window.TRINTERP.ready().then(function (data) {
        if (!data) return;
        var sunPiece = data.planets && data.planets.sun && data.planets.sun.signs[sun.id];
        var setText = function (id, txt) {
          var el = document.getElementById(id);
          if (el && txt) el.textContent = txt;
        };
        if (sunPiece) {
          setText('sumLead', sunPiece.lead + ' 달은 ' + moon.ko + (noTime ? '. 상승궁은 시각이 없어 비워 두었어.' : ', 상승궁은 ' + ris.ko + '야.'));
          setText('sumToday', sunPiece.advice);
        }
        if (!noTime) {
          var risPiece = data.planets && data.planets.ascendant && data.planets.ascendant.signs[ris.id];
          if (risPiece) setText('risLine', risPiece.lead + ' ' + risPiece.why);
        }
      });
    }

    /* 미리보기 화면의 흐린 글 — 실제 차트에서는 그 차트의 값으로 바꿉니다 */
    if (live) {
      var veil = document.getElementById('veilText');
      if (veil) veil.textContent = window.TRCHART.preview(CH);
    }
  }

  /* ---------- 05 해설과 값 ---------- */
  function initUnlock() {
    var btns = [].slice.call(document.querySelectorAll('#payBtn, #payBtn2900'));
    if (!btns.length) return;
    var checks = [].slice.call(document.querySelectorAll('.agree input[required]'));
    var panel = document.getElementById('soonPanel');
    function sync() {
      var ok = checks.every(function (c) { return c.checked; });
      btns.forEach(function (b) { b.disabled = !ok; b.style.opacity = ok ? '1' : '.45'; });
    }
    checks.forEach(function (c) { c.addEventListener('change', sync); });
    sync();
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.disabled) return;
        if (panel) { panel.classList.add('on'); panel.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      });
    });
  }

  /* ---------- 09 보관함 ---------- */
  function initLibrary() {
    var host = document.getElementById('libBody');
    if (!host) return;
    var birth = read(KEY.birth, null);
    var opened = read(KEY.opened, []);
    var draws = read(KEY.draws, []);
    var html = '';

    html += '<div class="libsec"><div class="bandline"><span class="lab">내 출생 정보</span><span class="ln"></span></div>';
    if (birth) {
      html += '<div class="librow"><div class="ic">☉</div><div class="tx"><b>' + birth.y + '. ' + pad(birth.m) + '. ' + pad(birth.d) +
        (birth.unknown ? ' · 시각 모름' : ' ' + pad(birth.h) + ':' + pad(birth.mi)) + '</b><span>' + birth.city + ' · 이 브라우저에만 저장됨</span></div>' +
        '<a class="go" href="chart.html">수정</a></div>';
    } else {
      html += '<div class="empty">아직 저장된 출생 정보가 없습니다.<br><a href="chart.html">출생 정보를 넣으면</a> 이 브라우저에만 저장됩니다.</div>';
    }
    html += '</div>';

    html += '<div class="libsec"><div class="bandline"><span class="lab">최근에 연 것</span><span class="ln"></span></div>';
    if (opened.length) {
      var seen = {};
      html += opened.filter(function (o) { var k = o.type + '|' + o.title; if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 8).map(function (o) {
        var mark = o.type === 'tarot' ? '✷' : o.type === 'birth' ? '☉' : o.type === 'seal' ? '◎' : '☾';
        return '<a class="librow" href="' + o.href + '"><div class="ic">' + mark + '</div><div class="tx"><b>' + esc(o.title) + '</b><span>' + esc(o.sub) + '</span></div><span class="go">›</span></a>';
      }).join('');
    } else {
      html += '<div class="empty">아직 연 기록이 없습니다. 별자리를 보거나 카드를 뽑으면 여기에 쌓입니다.</div>';
    }
    html += '</div>';

    html += '<div class="libsec"><div class="bandline"><span class="lab">뽑은 카드</span><span class="ln"></span></div>';
    if (draws.length) {
      html += draws.slice(0, 6).map(function (d) {
        return '<div class="librow"><div class="ic">✷</div><div class="tx"><b>' + esc(d.cards.join(' · ')) + '</b><span>' + d.label + '</span></div></div>';
      }).join('');
    } else {
      html += '<div class="empty">아직 뽑은 카드가 없습니다. <a href="tarot.html">카드를 뽑아 보세요.</a></div>';
    }
    html += '</div>';

    html += '<div class="libsec"><div class="privacy"><div class="ic"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.2" y="7" width="9.6" height="6.6" fill="none" stroke="#4E6E5C" stroke-width="1.4"/><path d="M5.6 7V5.3a2.4 2.4 0 0 1 4.8 0V7" fill="none" stroke="#4E6E5C" stroke-width="1.4"/></svg></div>' +
      '<div class="tx"><b>저장된 것은 이 브라우저 안에만 있습니다</b><span>생년월일·출생지·뽑은 카드는 서버로 보내지 않고 이 기기의 브라우저 저장소에만 둡니다.</span></div></div>' +
      '<button class="btn ghost wide" id="wipe" style="margin-top:10px">저장된 정보 모두 지우기</button></div>';
    host.innerHTML = html;

    var wipe = document.getElementById('wipe');
    if (wipe) wipe.addEventListener('click', function () {
      if (!confirm('이 브라우저에 저장된 생년월일과 기록을 모두 지울까요? 되돌릴 수 없습니다.')) return;
      ['tararin.birth', 'tararin.opened', 'tararin.draws', 'tararin.tour', 'tararin.spread3', 'tararin.spread10', 'tararin.daily'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
      location.reload();
    });
  }

  /* ---------- 공통: 계산 근거 표 ---------- */
  function fillBasis() {
    var CH = window.TRCHART ? window.TRCHART.get() : null;
    var live = !!(CH && CH.live);
    var rows = [];
    if (CH) {
      CH.positions.forEach(function (p) {
        rows.push('<tr><td>' + p.g + ' ' + p.ko + (p.retrograde ? ' ℞' : '') + '</td><td>' + p.text + '</td><td class="num">' + p.lon.toFixed(1) + '°</td></tr>');
      });
      if (CH.node) rows.push('<tr><td>☊ ' + (CH.node.ko || '달의 노드(트루)') + '</td><td>' + CH.node.text + '</td><td class="num">' + CH.node.lon.toFixed(1) + '°</td></tr>');
      if (CH.angles) {
        rows.push('<tr><td>ASC 상승궁</td><td>' + CH.angles.asc.text + '</td><td class="num">' + CH.angles.asc.lon.toFixed(1) + '°</td></tr>');
        rows.push('<tr><td>MC 천정</td><td>' + CH.angles.mc.text + '</td><td class="num">' + CH.angles.mc.lon.toFixed(1) + '°</td></tr>');
      }
      if (CH.houses) {
        CH.houses.forEach(function (h) {
          rows.push('<tr><td>' + h.n + '하우스</td><td>' + h.text + '</td><td class="num">' + h.cusp.toFixed(1) + '°</td></tr>');
        });
      }
    }
    [].forEach.call(document.querySelectorAll('#basisRows'), function (tb) { tb.innerHTML = rows.join(''); });
    [].forEach.call(document.querySelectorAll('#basisFlag'), function (f) {
      f.textContent = live ? '실제 계산' : '예시 값';
      f.style.color = live ? '#2F5445' : '';
      f.style.borderColor = live ? '#4E6E5C' : '';
    });
    [].forEach.call(document.querySelectorAll('#basisNote'), function (n) {
      n.innerHTML = live
        ? '출생 정보로 계산한 값입니다. 아래 표의 수치가 이 화면의 모든 문장에 쓰였습니다. 기준은 <b>' + CH.basis + '</b>입니다.'
        : '아직 출생 정보가 없어 예시 차트로 보여 드립니다. <a href="chart.html">생년월일을 넣으시면</a> 이 표가 실제 계산값으로 바뀝니다.';
    });
  }

  /* ---------- 지금 하는 일 · 다음 한 가지 ---------- */
  function initNowLine() {
    var b = document.body;
    var now = b.getAttribute('data-step');
    if (!now) return;
    var next = b.getAttribute('data-next') || '';
    var href = b.getAttribute('data-next-href') || '';
    var nav = document.querySelector('.nav') || document.querySelector('.top');
    if (!nav) return;
    var el = document.createElement('div');
    el.className = 'nowline';
    el.innerHTML = '<div class="wrap"><span class="k">지금</span><span class="now" id="nowStep">' + esc(now) + '</span>' +
      (next ? '<span class="nx" id="nextStep">· 다음 ' + (href ? '<a href="' + esc(href) + '">' + esc(next) + '</a>' : '<b>' + esc(next) + '</b>') + '</span>' : '<span class="nx" id="nextStep"></span>') +
      '</div>';
    nav.parentNode.insertBefore(el, nav.nextSibling);
  }

  /* 헤더 뒤로 — 한 단계짜리 화면은 이력으로, 단계가 있는 화면(타로 등)은
     그 화면이 window.__trStageBack 으로 먼저 처리합니다. */
  function initBack() {
    var b = document.querySelector('.top .back');
    if (!b) return;
    b.addEventListener('click', function () {
      if (typeof window.__trStageBack === 'function' && window.__trStageBack()) return;
      if (history.length > 1) history.back();
      else location.href = 'index.html';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initBack();
    initNowLine();
    initSignGrid(); initSkyPreview(); initBirthForm(); initSummary(); initUnlock(); initLibrary(); fillBasis();
  });

  /* 다른 스크립트에서 TARARIN.liveBirth()로도 쓸 수 있게 같은 함수를 올려 둡니다 */
  T.liveBirth = liveBirth; T.sunFromDate = sunFromDate; T.resolveSign = resolveSign;

  window.TR = {
    read: read, write: write, pad: pad, todayKey: todayKey, esc: esc, glyph: glyph,
    signById: signById, signIndex: signIndex, liveBirth: liveBirth, sunFromDate: sunFromDate,
    resolveSign: resolveSign, pushOpened: pushOpened, KEY: KEY
  };
})();
