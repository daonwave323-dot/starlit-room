/* 별빛서재 · 출생 정보 공용 모듈 (profile)
   - 사이트 어디서든 같은 출생 정보를 읽고 씁니다. 저장 키와 형식은 2026-12-01 판 그대로입니다.
       tararin.birth    = { y, m, d, h, mi, unknown, at, city, cityKey, lat, lon, zoneMinutes }
       tararin.partners = [ { id, name, ...같은 형식, at } ]
   - 저장은 브라우저(localStorage) 안에서만. 서버로 보내지 않습니다.
   - 이 파일은 화면을 그리지 않고, 폼 한 벌(HTML + 배선)과 읽기/쓰기만 제공합니다.
     (js/main.js 의 출생 정보 화면은 그대로 두고, 새 화면과 '그 자리 입력' 칸이 이 모듈을 씁니다.)
*/
(function () {
  'use strict';

  var KEY_BIRTH = 'tararin.birth';
  var KEY_PARTNERS = 'tararin.partners';
  var MAX_PARTNERS = 12;

  function readRaw(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function writeRaw(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function pad(n) { n = String(n); return n.length < 2 ? '0' + n : n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  /* ---------- 출생지 목록 (계산 엔진) ---------- */
  function cities() { return (window.Astro && window.Astro.CITIES) || []; }
  function findCity(key) {
    var l = cities();
    for (var i = 0; i < l.length; i++) if (l[i].key === key) return l[i];
    return null;
  }
  function cityLabel(c) { return c ? (c.ko + (c.country && c.country !== '대한민국' ? ' · ' + c.country : '')) : ''; }
  function cityKo(key) { var c = findCity(key); return c ? c.ko : ''; }
  function keyFromKo(ko) {
    if (!ko) return '';
    var l = cities();
    for (var i = 0; i < l.length; i++) if (l[i].ko === ko || l[i].key === ko) return l[i].key;
    if (ko === '해외') return 'seoul';
    return '';
  }

  /* ---------- 읽기·쓰기 ---------- */
  function read() {
    var b = readRaw(KEY_BIRTH, null);
    return b && b.y ? b : null;
  }
  function has() { return !!read(); }
  function save(data) {
    if (!data || !data.y) return false;
    data.at = Date.now();
    return writeRaw(KEY_BIRTH, data);
  }
  function clear() { try { localStorage.removeItem(KEY_BIRTH); return true; } catch (e) { return false; } }

  /* 저장된 값 → 계산 엔진 입력 (js/chart.js 의 inputOf 와 같은 규칙) */
  function inputOf(b) {
    if (!b) return null;
    var inp = { y: +b.y, m: +b.m, d: +b.d };
    if (b.unknown || b.h === null || b.h === undefined || b.h === '') {
      inp.timeKnown = false;
    } else {
      inp.h = +b.h || 0; inp.mi = +b.mi || 0;
    }
    if (b.lat !== null && b.lat !== undefined && b.lon !== null && b.lon !== undefined &&
        isFinite(+b.lat) && isFinite(+b.lon)) {
      inp.lat = +b.lat; inp.lon = +b.lon;
      if (typeof b.zone === 'string' && b.zone) inp.zone = b.zone;
      else if (b.zoneMinutes !== null && b.zoneMinutes !== undefined) inp.zone = { utcOffsetMinutes: +b.zoneMinutes };
    } else {
      inp.city = b.cityKey || keyFromKo(b.city) || 'seoul';
    }
    return inp;
  }

  function timeText(b) {
    if (!b) return '';
    return (b.unknown || b.h === null || b.h === undefined) ? '시각 모름' : pad(b.h) + ':' + pad(b.mi);
  }
  function whereText(b) {
    if (!b) return '';
    if (b.city) return b.city;
    if (b.lat !== null && b.lat !== undefined) return '직접 입력한 좌표';
    return cityKo(b.cityKey) || '';
  }
  function stamp(b) {
    if (!b) return '';
    return b.y + '. ' + pad(b.m) + '. ' + pad(b.d) + '. ' + timeText(b) + (whereText(b) ? ' · ' + whereText(b) : '');
  }
  function shortName(b) {
    if (!b) return '';
    return b.y + '. ' + pad(b.m) + '. ' + pad(b.d);
  }

  /* ---------- 상대방 출생 정보 (궁합) ---------- */
  function partners() {
    var l = readRaw(KEY_PARTNERS, []);
    return Array.isArray(l) ? l : [];
  }
  function savePartner(p) {
    if (!p || !p.y) return null;
    var l = partners();
    var rec = {};
    ['name', 'y', 'm', 'd', 'h', 'mi', 'unknown', 'city', 'cityKey', 'lat', 'lon', 'zoneMinutes'].forEach(function (k) { if (p[k] !== undefined) rec[k] = p[k]; });
    rec.at = Date.now();
    /* 같은 이름 + 같은 생년월일이면 덮어씁니다 */
    var idx = -1;
    for (var i = 0; i < l.length; i++) {
      if ((l[i].name || '') === (rec.name || '') && +l[i].y === +rec.y && +l[i].m === +rec.m && +l[i].d === +rec.d) { idx = i; break; }
    }
    if (idx >= 0) { rec.id = l[idx].id || ('p' + rec.at); l[idx] = rec; }
    else { rec.id = 'p' + rec.at; l.unshift(rec); }
    l = l.slice(0, MAX_PARTNERS);
    writeRaw(KEY_PARTNERS, l);
    return rec;
  }
  function deletePartner(id) {
    var l = partners().filter(function (p) { return p.id !== id; });
    writeRaw(KEY_PARTNERS, l);
    return l;
  }

  /* ---------- 입력 폼 ---------- */
  /* opts: { pfx, showName, years:[from,to], submitText, hint, compact } */
  function formHTML(opts) {
    opts = opts || {};
    var p = opts.pfx || 'pf';
    var years = opts.years || [1900, 2020];
    var sel = 'min-height:48px;border:1px solid var(--gold);background:var(--cream);color:var(--deep);padding:0 8px;font-family:inherit;font-size:14px';
    var h = '';
    h += '<div class="pform" data-pform="' + p + '">';
    if (opts.showName) {
      h += '<div class="formstep"><div class="fhead"><span class="fnum">1</span><span class="fttl">이름이나 부르는 말 <span>선택</span></span></div>' +
        '<input type="text" data-f="name" maxlength="20" autocomplete="off" placeholder="예: 지민, 오빠" aria-label="상대 이름" style="width:100%;min-height:48px;border:1px solid var(--gold);background:var(--cream);color:var(--deep);padding:0 10px;font-family:inherit;font-size:14px">' +
        '</div>';
    }
    h += '<div class="formstep"><div class="fhead"><span class="fnum">' + (opts.showName ? '2' : '1') + '</span><span class="fttl">태어난 날 <span>연 · 월 · 일</span></span></div>' +
      '<div style="display:flex;gap:6px">' +
      '<select data-f="y" aria-label="태어난 해" style="flex:1.2;' + sel + '"></select>' +
      '<select data-f="m" aria-label="태어난 달" style="flex:1;' + sel + '"></select>' +
      '<select data-f="d" aria-label="태어난 날" style="flex:1;' + sel + '"></select>' +
      '</div></div>';

    h += '<div class="formstep"><div class="fhead"><span class="fnum">' + (opts.showName ? '3' : '2') + '</span><span class="fttl">태어난 시각 <span>모르면 건너뛰세요</span></span></div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
      '<select data-f="h" aria-label="태어난 시" style="flex:1;min-width:92px;' + sel + '"></select>' +
      '<select data-f="mi" aria-label="태어난 분" style="flex:1;min-width:92px;' + sel + '"></select>' +
      '<label class="agree" style="flex:1;min-width:112px;align-items:center;margin:0;border:1px solid var(--silver);padding:0 8px;background:var(--cream);min-height:48px">' +
      '<input type="checkbox" data-f="unknown"><span style="font-size:12px">시각 모름</span></label>' +
      '</div></div>';

    h += '<div class="formstep"><div class="fhead"><span class="fnum">' + (opts.showName ? '4' : '3') + '</span><span class="fttl">태어난 곳 <span>가까운 도시로 고르세요</span></span></div>' +
      '<select data-f="city" aria-label="출생지" style="width:100%;' + sel + '"></select>' +
      '<div data-f="manual" style="display:none;margin-top:10px;padding:10px;border:1px solid var(--silver);background:var(--cream)">' +
      '<p style="font-size:11.5px;line-height:1.7;color:var(--silver2);margin-bottom:8px">목록에 없는 곳이면 위도·경도와 그때의 표준시각(UTC 오프셋)을 직접 넣어 주세요. 위도는 북쪽이 +, 경도는 동쪽이 +입니다.</p>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
      '<label style="flex:1;min-width:120px;font-size:11px;color:var(--silver2)">위도<input type="number" data-f="lat" step="0.0001" min="-89.9" max="89.9" inputmode="decimal" placeholder="37.5665" style="display:block;width:100%;min-height:44px;border:1px solid var(--gold);background:#FFFDF6;color:var(--deep);padding:0 8px;font-family:inherit;font-size:14px;margin-top:4px"></label>' +
      '<label style="flex:1;min-width:120px;font-size:11px;color:var(--silver2)">경도<input type="number" data-f="lon" step="0.0001" min="-180" max="180" inputmode="decimal" placeholder="126.978" style="display:block;width:100%;min-height:44px;border:1px solid var(--gold);background:#FFFDF6;color:var(--deep);padding:0 8px;font-family:inherit;font-size:14px;margin-top:4px"></label>' +
      '</div>' +
      '<label style="display:block;margin-top:8px;font-size:11px;color:var(--silver2)">출생 당시 표준시각<select data-f="utc" style="display:block;width:100%;min-height:44px;border:1px solid var(--gold);background:#FFFDF6;color:var(--deep);padding:0 8px;font-family:inherit;font-size:14px;margin-top:4px"></select></label>' +
      '</div></div>';

    h += '<p data-f="err" style="display:none;color:var(--lock);font-size:12px;margin-top:10px"></p>';
    if (opts.hint) h += '<p class="marginnote" style="margin-top:10px">' + opts.hint + '</p>';
    h += '<button class="btn wide" type="button" data-f="submit" style="margin-top:12px;min-height:50px;font-size:13.5px">' + esc(opts.submitText || '이 정보로 계산하기') + '</button>';
    h += '</div>';
    return h;
  }

  /* 폼 배선: options { onReady(ctrl), onSubmit(data, ctrl), defaultData } */
  function wire(root, opts) {
    opts = opts || {};
    var pfx = root.getAttribute('data-pform') || 'pf';
    var q = function (f) { return root.querySelector('[data-f="' + f + '"]'); };
    var el = {
      name: q('name'), y: q('y'), m: q('m'), d: q('d'), h: q('h'), mi: q('mi'),
      unknown: q('unknown'), city: q('city'), manual: q('manual'), lat: q('lat'), lon: q('lon'),
      utc: q('utc'), err: q('err'), submit: q('submit')
    };
    var years = opts.years || [1900, 2020];
    var i, html = '';
    for (i = years[1]; i >= years[0]; i--) html += '<option value="' + i + '">' + i + '년</option>';
    el.y.innerHTML = html; html = '';
    for (i = 1; i <= 12; i++) html += '<option value="' + i + '">' + i + '월</option>';
    el.m.innerHTML = html; html = '';
    for (i = 1; i <= 31; i++) html += '<option value="' + i + '">' + i + '일</option>';
    el.d.innerHTML = html; html = '';
    for (i = 0; i <= 23; i++) html += '<option value="' + i + '">' + pad(i) + '시</option>';
    el.h.innerHTML = html; html = '';
    for (i = 0; i <= 55; i += 5) html += '<option value="' + i + '">' + pad(i) + '분</option>';
    el.mi.innerHTML = html; html = '';

    var list = cities();
    if (list.length) {
      el.city.innerHTML = list.map(function (c) { return '<option value="' + c.key + '">' + cityLabel(c) + '</option>'; }).join('') +
        '<option value="__manual">직접 입력 (위도 · 경도 · 시간대)</option>';
    } else {
      el.city.innerHTML = '<option value="seoul">서울</option><option value="busan">부산</option><option value="incheon">인천</option>' +
        '<option value="daegu">대구</option><option value="daejeon">대전</option><option value="gwangju">광주</option>' +
        '<option value="jeju">제주</option><option value="paju">파주</option><option value="__manual">직접 입력 (위도 · 경도 · 시간대)</option>';
    }
    var offs = '';
    for (var k = -12; k <= 14; k++) {
      for (var half = 0; half < 2; half++) {
        if (k === 14 && half) continue;
        var mins = k * 60 + half * 30;
        var lab = 'UTC' + (mins < 0 ? '−' : '+') + pad(Math.floor(Math.abs(mins) / 60)) + ':' + pad(Math.abs(mins) % 60);
        offs += '<option value="' + mins + '"' + (mins === 540 ? ' selected' : '') + '>' + lab + '</option>';
      }
    }
    el.utc.innerHTML = offs;

    function syncManual() {
      var on = el.city.value === '__manual';
      el.manual.style.display = on ? 'block' : 'none';
      el.lat.disabled = !on; el.lon.disabled = !on; el.utc.disabled = !on;
    }
    el.city.addEventListener('change', syncManual);
    el.unknown.addEventListener('change', function () { el.h.disabled = el.mi.disabled = el.unknown.checked; });

    function set(b) {
      if (!b) return;
      el.y.value = b.y; el.m.value = b.m; el.d.value = b.d;
      el.h.value = (b.h === undefined || b.h === null) ? 0 : b.h;
      el.mi.value = (b.mi === undefined || b.mi === null) ? 0 : b.mi;
      if (el.name) el.name.value = b.name || '';
      var hasGeo = b.lat !== null && b.lat !== undefined && b.lon !== null && b.lon !== undefined;
      if (hasGeo) {
        el.city.value = '__manual';
        el.lat.value = b.lat; el.lon.value = b.lon;
        if (b.zoneMinutes !== null && b.zoneMinutes !== undefined) el.utc.value = String(b.zoneMinutes);
      } else {
        var ck = b.cityKey || keyFromKo(b.city);
        if (ck && el.city.querySelector('option[value="' + ck + '"]')) el.city.value = ck;
        else el.city.value = 'seoul';
      }
      el.unknown.checked = !!b.unknown;
      el.h.disabled = el.mi.disabled = !!b.unknown;
      syncManual();
    }
    function err(msg) {
      if (!msg) { el.err.style.display = 'none'; return; }
      el.err.textContent = msg; el.err.style.display = 'block';
    }
    function get() {
      var yy = +el.y.value, mm = +el.m.value, dd = +el.d.value;
      var dim = new Date(yy, mm, 0).getDate();
      if (!yy || dd > dim) return { ok: false, error: '그 달에는 ' + dim + '일까지만 있습니다. 날짜를 다시 확인해 주세요.' };
      var data = { y: yy, m: mm, d: dd, h: +el.h.value, mi: +el.mi.value, unknown: el.unknown.checked, at: Date.now() };
      if (el.name) data.name = el.name.value.trim().slice(0, 20);
      if (el.city.value === '__manual') {
        var la = parseFloat(el.lat.value), lo = parseFloat(el.lon.value);
        if (!isFinite(la) || !isFinite(lo) || la < -89.9 || la > 89.9 || lo < -180 || lo > 180) {
          return { ok: false, error: '직접 입력을 고르셨습니다. 위도는 −89.9~89.9, 경도는 −180~180 사이 숫자로 넣어 주세요. (예: 위도 37.5665 · 경도 126.978)' };
        }
        var off = +el.utc.value;
        data.lat = +la.toFixed(4); data.lon = +lo.toFixed(4); data.zoneMinutes = off; data.cityKey = '';
        data.city = '직접 입력 · UTC' + (off < 0 ? '−' : '+') + pad(Math.floor(Math.abs(off) / 60)) + ':' + pad(Math.abs(off) % 60);
      } else {
        var ck = el.city.value, cobj = findCity(ck);
        data.cityKey = ck;
        data.city = cobj ? cobj.ko : (el.city.options[el.city.selectedIndex] ? el.city.options[el.city.selectedIndex].text : ck);
        data.lat = null; data.lon = null; data.zoneMinutes = null;
      }
      return { ok: true, data: data };
    }

    function submit() {
      var r = get();
      if (!r.ok) { err(r.error); return; }
      err('');
      if (opts.onSubmit) opts.onSubmit(r.data, ctrl);
    }
    el.submit.addEventListener('click', submit);
    root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); submit(); } });

    var ctrl = { root: root, set: set, get: get, err: err, el: el, pfx: pfx, submit: submit };
    if (opts.defaultData) set(opts.defaultData);
    else { set({ y: 1995, m: 11, d: 1, h: 2, mi: 45, unknown: false, cityKey: 'seoul', city: '서울', lat: null, lon: null, zoneMinutes: null }); }
    syncManual();
    if (opts.onReady) opts.onReady(ctrl);
    return ctrl;
  }

  /* ---------- 그 자리에서 입력받는 칸 (출생 정보 없이 콘텐츠로 들어왔을 때) ---------- */
  function gate() {
    if (!document.body.hasAttribute('data-need-birth')) return;
    if (has()) return;
    var host = document.querySelector('.sheet-in') || document.querySelector('main') || document.body;
    var first = host.querySelector('.sec');
    var wrap = document.createElement('section');
    wrap.className = 'sec pgate';
    wrap.id = 'trpGate';
    wrap.innerHTML =
      '<div class="bandline"><span class="lab">먼저</span><span class="ln"></span><span class="hint">출생 정보 한 번만</span></div>' +
      '<h2>이 화면은 출생 정보가 있어야 계산됩니다</h2>' +
      '<p class="sub">여기서 넣으시면 보시던 이 화면으로 그대로 돌아옵니다. 입력한 값은 이 브라우저에만 저장되고 서버로 보내지 않습니다.</p>' +
      formHTML({ pfx: 'gate', submitText: '저장하고 이 화면 보기', hint: '출생 시각을 모르시면 <b>시각 모름</b>을 눌러 주세요. 그날 정오(12:00, 출생지 기준) 자리로 계산하고 상승궁·하우스는 열지 않습니다.' });
    if (first) host.insertBefore(wrap, first); else host.appendChild(wrap);
    var ctrl = wire(wrap, {
      onSubmit: function (data) {
        save(data);
        if (!has()) { ctrl.err('브라우저 저장소에 쓰지 못했습니다. 시크릿 창이면 일반 창에서 다시 시도해 주세요.'); return; }
        wrap.innerHTML = '<div class="note-box" style="border-color:var(--accent);background:#F1F4EC"><b>저장했습니다.</b> 보시던 화면을 이 출생 정보로 다시 계산합니다.</div>';
        setTimeout(function () { location.replace(location.pathname + location.search + location.hash); }, 700);
      }
    });
    try { wrap.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  /* ---------- 읽기 전용 띠 (같은 출생 정보를 쓰는 화면 위에) ---------- */
  function strip() {
    if (!document.body.hasAttribute('data-birth-strip')) return;
    /* 같은 화면에서 입력 칸을 띄우는 경우에는 띠를 겹쳐 두지 않습니다 */
    if (document.body.hasAttribute('data-need-birth') && !has()) return;
    var b = read();
    var host = document.querySelector('.sheet-in') || document.querySelector('main');
    if (!host) return;
    var el = document.createElement('div');
    el.className = 'birthstrip';
    if (b) {
      el.innerHTML = '<span class="k">내 출생 정보</span><span class="v">' + esc(stamp(b)) +
        (b.unknown ? ' <span class="mini">시각 모름</span>' : '') + '</span>' +
        '<a href="chart.html#birth">고치기</a><a href="synastry.html">궁합 보기</a>';
    } else {
      el.innerHTML = '<span class="k">내 출생 정보</span><span class="v">아직 없습니다 — 이 화면은 예시 값으로 보입니다.</span>' +
        '<a href="chart.html#birth">넣기</a>';
    }
    var first = host.querySelector('.sec');
    if (first) host.insertBefore(el, first); else host.appendChild(el);
  }

  /* 공용 띠·상대 목록의 스타일 (이 파일 하나로 어느 화면에서든 같은 모양이 되게) */
  function injectCSS() {
    if (document.getElementById('trpStyle')) return;
    var st = document.createElement('style');
    st.id = 'trpStyle';
    st.textContent = '.birthstrip{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;border-bottom:1px solid #C9B78A;background:#F8F1DE;padding:8px 18px;font-size:10.5px;line-height:1.6;color:#4E6E5C;max-width:1000px;margin:0 auto}' +
      '.birthstrip .k{font-size:9px;letter-spacing:0.14em;color:#8C6B22;border:1px solid #C9B78A;padding:1px 5px;background:#FBF3DC}' +
      '.birthstrip .v{color:#1E3A31}.birthstrip .mini{font-size:9px;color:#8C9A93}' +
      '.birthstrip a{font-size:10.5px;color:#2F5445;text-decoration:underline;text-underline-offset:2px;margin-left:2px}' +
      '.librow button.go{border:none;background:none;font-family:inherit;font-size:11px;color:#8C6B22;padding:6px 4px;cursor:pointer;min-height:36px}';
    document.head.appendChild(st);
  }

  /* 보관함 — 저장된 상대를 보여 주고 지울 수 있게 (main.js 를 건드리지 않고 덧붙입니다) */
  function partnersPanel() {
    var lib = document.getElementById('libBody');
    if (!lib) return;
    var l = partners();
    if (!l.length) return;
    var sec = document.createElement('div');
    sec.className = 'libsec';
    sec.innerHTML = '<div class="bandline"><span class="lab">궁합</span><span class="ln"></span><span class="hint">저장된 상대</span></div>' +
      l.map(function (p) {
        return '<div class="librow"><div class="ic">♡</div><div class="tx"><b>' + esc(p.name || '이름 없음') + '</b>' +
          '<span>' + esc(stamp(p)) + ' · 이 브라우저에만 저장됨</span></div>' +
          '<button class="go" type="button" data-pid="' + esc(p.id) + '">지우기</button></div>';
      }).join('') +
      '<p class="sub" style="margin:8px 0 0">궁합에서 넣은 상대의 생년월일입니다. 지우면 이 브라우저에서만 사라집니다.</p>';
    var last = lib.querySelectorAll('.libsec');
    if (last.length) lib.insertBefore(sec, last[last.length - 1]); else lib.appendChild(sec);
    [].forEach.call(sec.querySelectorAll('button[data-pid]'), function (btn) {
      btn.addEventListener('click', function () {
        if (!confirm('이 상대의 정보를 이 브라우저에서 지울까요?')) return;
        deletePartner(btn.getAttribute('data-pid'));
        sec.remove();
      });
    });
  }

  /* 보관함의 '모두 지우기'가 상대 정보까지 지우도록 (같은 버튼을 새로 묶습니다) */
  function wipeHook() {
    var wipe = document.getElementById('wipe');
    if (!wipe) return;
    var clone = wipe.cloneNode(true);
    wipe.parentNode.replaceChild(clone, wipe);
    clone.addEventListener('click', function () {
      if (!confirm('이 브라우저에 저장된 생년월일과 기록(궁합에 넣은 상대 정보 포함)을 모두 지울까요? 되돌릴 수 없습니다.')) return;
      [KEY_BIRTH, KEY_PARTNERS, 'tararin.opened', 'tararin.draws', 'tararin.tour', 'tararin.spread3', 'tararin.spread10', 'tararin.daily', 'tararin.free3'].forEach(function (k) {
        try { localStorage.removeItem(k); } catch (e) {}
      });
      location.reload();
    });
  }

  function boot() {
    try { injectCSS(); gate(); strip(); partnersPanel(); wipeHook(); } catch (e) { /* 화면을 막지 않습니다 */ }
  }

  window.TRP = {
    version: '2026-12-02',
    KEY: KEY_BIRTH, PARTNERS: KEY_PARTNERS,
    read: read, has: has, save: save, clear: clear,
    inputOf: inputOf, stamp: stamp, shortName: shortName, timeText: timeText, whereText: whereText,
    cities: cities, findCity: findCity, cityLabel: cityLabel, cityKo: cityKo, keyFromKo: keyFromKo,
    partners: partners, savePartner: savePartner, deletePartner: deletePartner,
    formHTML: formHTML, wire: wire, gate: gate, strip: strip,
    pad: pad, esc: esc
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
