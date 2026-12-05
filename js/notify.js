/* 달빛 서재 · 오늘의 한 줄 + 알림 (2026-12-02)
   정적 페이지라 앱이 꺼져 있을 때 밀어 주는 푸시는 없습니다.
   대신 ① 브라우저 알림 권한을 받아, 이 화면을 열었을 때 그날 첫 방문이면 알림을 띄웁니다.
        ② 권한이 없으면 대문 맨 위 '오늘의 운세' 카드로 다시 오게 합니다. */
(function () {
  'use strict';
  var KEY = 'starlit.alert';      /* { on:true, last:'2026-12-02' } */
  var W = ['일', '월', '화', '수', '목', '금', '토'];

  function read() { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function today() {
    var n = new Date(Date.now() + (new Date().getTimezoneOffset() + 540) * 60000);
    return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
  }

  /* 오늘 한 줄 — 달 자리와 위상 (data/daily-lines.js 가 있으면 그 문장으로) */
  function line() {
    if (!window.Astro) return '';
    var n = new Date(Date.now() + (new Date().getTimezoneOffset() + 540) * 60000);
    var off = -new Date().getTimezoneOffset();
    var jd = window.Astro.julianDay(n.getFullYear(), n.getMonth() + 1, n.getDate(), 12, 0, 0) - (off / 60) / 24;
    var g = window.Astro.apparentGeo('moon', jd);
    var p = window.Astro.position(g.lon);
    var D = window.LUNA_DAILY && window.LUNA_DAILY.moon && window.LUNA_DAILY.moon[p.sign];
    return D ? '오늘 달은 ' + p.signKo + ' ' + Math.round(p.deg) + '도. ' + D.end : '오늘 달은 ' + p.signKo + ' 자리에 있습니다.';
  }

  function supported() { return typeof window.Notification !== 'undefined'; }
  function ask(cb) {
    if (!supported()) { if (cb) cb(false); return; }
    Notification.requestPermission().then(function (r) {
      var on = r === 'granted';
      var s = read(); s.on = on; write(s);
      if (cb) cb(on);
      if (on) fire();
    }).catch(function () { if (cb) cb(false); });
  }
  function fire(force) {
    var s = read();
    if (!supported() || Notification.permission !== 'granted' || !s.on) return false;
    if (!force && s.last === today()) return false;
    try {
      new Notification('달빛 서재 · 오늘의 운세', { body: line(), icon: 'static/luna/avatar-128.png', tag: 'starlit-daily' });
      s.last = today(); write(s);
      return true;
    } catch (e) { return false; }
  }
  function on() { return supported() && Notification.permission === 'granted' && read().on; }

  window.NOTIFY = { supported: supported, ask: ask, fire: fire, on: on, line: line, today: today };
}());
