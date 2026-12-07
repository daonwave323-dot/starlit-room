/* =========================================================
   별빛 서재 · 시인의 방 — 바드가 시를 짓는 화면 (2026-12-08)
   ─────────────────────────────────────────────────────────────
   방은 하나, 입구는 둘입니다. 2026-12-08 무아 님 지적
   ("둘이 똑같이 나오는 것 같은데") 뒤로 두 입구는 재료부터 다릅니다.
     · 꿈으로 짓기  — 이름(선택) + 간밤의 꿈.
       꿈에서 고른 장면 셋이 시의 재료입니다. 시의 중심 사물은 첫 장면.
     · 마음으로 짓기 — 이름(선택) + 마음에 걸리는 일 + 기억나는 사물.
       시의 사물은 사물 칸의 첫 낱말, 마음 한 줄의 낱말 하나가 앞 두 행에 삽니다.
   엔진은 generate(mode, input) 하나이고, 재료는 data/poet-modes.js 두 벌입니다.

   ── 실제 서비스로 넘어갈 때 ─────────────────────────────
   지금은 data/poet-modes.js 의 조각을 골라 잇습니다(서버 없음, 원가 0).
   제미나이를 붙일 때는 generate() 의 본문만 바꿉니다 —
   window.POET_GEN.generate(mode, input) 의 반환 모양을 그대로 두고
   poem{title, lines[]} · concl · scenes[{name, noun, mean}] · mind[] ·
   lean · object · today 를 채우면 화면은 손대지 않아도 됩니다.
   실패는 { ok:false } 로 돌려주면 화면이 '다시 짓기' 카드를 세웁니다.

   ── 화면 골격 ───────────────────────────────────────────
   결과는 연금술의 방 리포트와 같은 한 벌입니다(css/elements.css 의 alc-*).
     ① 방 주인 이름표 + 제목 → ② 결론 한 줄(큰 글자) → ③ 시의 뼈대 눈금
     → ④ 모드별 섹션(꿈: 장면 셋 / 마음: 마음의 결) → ⑤ 시 → ⑥ 오늘 할 일
     → ⑦ 다시 짓기

   ── 무료 경계 ───────────────────────────────────────────
   결과는 끝까지 계산해 둔 뒤 앞부분만 화면에 싣습니다.
   무료는 제목과 앞 세 행까지. 잠금 뒤 본문은 HTML/DOM에 넣지 않습니다.
   잠금 자리에는 흐린 자리표시(글자가 아닌 막대)와 목차만 둡니다.

   ── 말투 ───────────────────────────────────────────────
   work/starlit-voices/별빛서재-캐릭터-말투-지침서-v1.pdf 바드 항목.
   해라체 · 은유 하나 · 수 없음 · 단정 없음.
   한 편에 '~다' 종결은 하나까지, 이웃한 행의 어미는 겹치지 않게 — choose() 가 지킵니다.
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  var DL = window.POET_DREAM || {};
  var HL = window.POET_HEART || {};
  var PRODUCT = 'poet';
  var MODES = {
    dream: {
      ko: '꿈으로 짓기',
      sub: '간밤의 꿈 → 장면 셋 + 시',
      h1: '간밤의 꿈을 시로 짓는다',
      lead: '어젯밤 꿈을 그대로 적어라. 바드가 꿈에서 장면 셋을 골라 그 꿈으로 시를 짓는다.'
    },
    heart: {
      ko: '마음으로 짓기',
      sub: '마음에 걸리는 일 → 시 한 편',
      h1: '마음에 걸리는 일을 시로 짓는다',
      lead: '요즘 자꾸 생각나는 일 한 줄과 눈에 남은 사물을 적어라. 바드가 그것으로 시를 짓는다.'
    }
  };

  var state = { mode: 'dream', input: { name: '', heart: '', keys: '', dream: '' }, result: null };

  function esc(s) { return S.esc ? S.esc(s) : String(s == null ? '' : s); }
  function prod() {
    var list = (window.CATALOG && window.CATALOG.products) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === PRODUCT) return list[i];
    return { id: PRODUCT, ko: '시 한 편', sub: '바드가 짓는 시', price: 2900 };
  }
  function paidOk() {
    if (!window.PAYWALL_ON) return true;
    return !!(window.PAYWALL && window.PAYWALL.has && window.PAYWALL.has(PRODUCT));
  }

  /* ── 결정적 난수 — 같은 입력이면 같은 시 ───────────────── */
  function hash(s) {
    var h = 2166136261, t = String(s || '');
    for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function pick(arr, seed, k) {
    if (!arr || !arr.length) return '';
    var x = (seed ^ Math.imul(k | 0, 2654435761)) >>> 0;
    return arr[x % arr.length];
  }
  function order(arr, seed) {
    var a = (arr || []).slice(), x = seed || 7;
    for (var i = a.length - 1; i > 0; i--) {
      x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
      var j = x % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ── 받침 · 조사 ───────────────────────────────────────── */
  function hasJong(w) {
    var t = String(w || '').trim();
    if (!t) return false;
    var c = t.charCodeAt(t.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
  function vocative(name) { return hasJong(name) ? '아' : '야'; }
  /* {o|이가} 처럼 적으면 받침을 보고 조사를 붙입니다. */
  function josa(w, pair) {
    var t = String(w || '').trim();
    if (!t) return '';
    var jong = hasJong(t);
    if (pair === '이가') return t + (jong ? '이' : '가');
    if (pair === '은는') return t + (jong ? '은' : '는');
    if (pair === '을를') return t + (jong ? '을' : '를');
    if (pair === '과와') return t + (jong ? '과' : '와');
    return t;
  }
  function fillLine(tpl, vars) {
    return String(tpl || '').replace(/\{(o|h)\|?([가-힣]{2})?\}/g, function (m, key, pair) {
      var w = (vars || {})[key] || '';
      if (!w) return '';
      return pair ? josa(w, pair) : w;
    }).replace(/\s{2,}/g, ' ').replace(/^\s+|\s+$/g, '');
  }
  function ready(tpl, vars) {
    if (!tpl) return false;
    if (/\{o/.test(tpl) && !(vars || {}).o) return false;
    if (/\{h/.test(tpl) && !(vars || {}).h) return false;
    return true;
  }

  /* ── 어미 결 — 이웃한 행이 같은 어미로 끝나지 않게 ──────── */
  var ENDS = [
    [/련다$/, 'L'], [/리라$/, 'M'], [/더라$/, 'T'], [/더군$/, 'T'],
    [/으라$/, 'U'], [/어라$/, 'R'], [/거라$/, 'R'], [/하라$/, 'R'], [/마라$/, 'R'], [/다오$/, 'R'],
    [/구나$/, 'G'], [/느냐$/, 'Q'], [/냐$/, 'Q'], [/까$/, 'K'], [/네$/, 'N'], [/지$/, 'J'],
    [/거든$/, 'E'], [/는데$/, 'H'], [/도록$/, 'H'], [/게$/, 'GE'], [/어$/, 'Y'], [/아$/, 'Y'],
    [/다$/, 'D'], [/라$/, 'RA'], [/니$/, 'NI']
  ];
  function endKind(line) {
    var t = String(line || '').trim().replace(/[.!?…"'"'”’),\]]+$/, '').trim();
    if (!t) return 'S';
    var parts = t.split(/\s+/), w = parts[parts.length - 1] || '';
    for (var i = 0; i < ENDS.length; i++) if (ENDS[i][0].test(w)) return ENDS[i][1];
    return 'S';
  }
  function choose(list, seed, k, st, used, vars) {
    var all = (list || []).slice();
    var pool = all.filter(function (l) { return l && ready(l, vars) && (!used || !used[l]); });
    if (!pool.length) pool = all.filter(function (l) { return l && ready(l, vars); });
    if (!pool.length) return '';
    var ok = pool.filter(function (l) {
      var t = endKind(l);
      return t !== st.prev && !(t === 'D' && st.d > 0);
    });
    if (!ok.length) ok = pool.filter(function (l) { return endKind(l) !== st.prev; });
    if (!ok.length) ok = pool.slice();
    var line = pick(ok, seed, k);
    var t = endKind(line);
    if (used) used[line] = 1;
    st.prev = t;
    if (t === 'D') st.d += 1;
    return line;
  }
  function pickReady(list, seed, k, vars) {
    var pool = (list || []).filter(function (l) { return ready(l, vars); });
    return pick(pool.length ? pool : (list || []), seed, k);
  }

  /* ── 손님이 적은 글에서 낱말 건지기 ────────────────────── */
  function wordList(text) {
    return String(text || '').split(/[,，·\/\n]+/).map(function (w) { return w.trim(); })
      .filter(function (w) { return w.length > 0; });
  }
  var STOP = {
    '아직': 1, '요즘': 1, '자꾸': 1, '너무': 1, '많이': 1, '조금': 1, '그냥': 1, '계속': 1, '다시': 1,
    '먼저': 1, '이제': 1, '벌써': 1, '진짜': 1, '정말': 1, '약간': 1, '혹시': 1, '제일': 1, '가장': 1,
    '매일': 1, '아무': 1, '그것': 1, '이것': 1, '저것': 1, '그거': 1, '이거': 1, '저거': 1, '우리': 1,
    '저는': 1, '나는': 1, '내가': 1, '제가': 1, '그게': 1, '이게': 1, '없이': 1, '같이': 1, '처럼': 1,
    '보다': 1, '하고': 1, '그리고': 1, '그런데': 1, '근데': 1, '어떻게': 1, '언제': 1, '어디': 1,
    '누가': 1, '하는': 1, '있는': 1, '없는': 1, '같은': 1, '라는': 1, '이라는': 1, '이런': 1, '그런': 1,
    '저런': 1, '모른다': 1, '모르겠다': 1, '싶다': 1, '같다': 1, '있다': 1, '없다': 1, '하다': 1,
    '한다': 1, '했다': 1, '된다': 1, '됐다': 1, '이다': 1, '아니다': 1, '때문': 1, '정도': 1,
    /* 형용사 꼴 — 사물로 세우면 시가 이상해집니다 */
    '하얀': 1, '검은': 1, '붉은': 1, '푸른': 1, '까만': 1, '누런': 1, '큰': 1, '작은': 1, '많은': 1,
    '적은': 1, '다른': 1, '어린': 1, '늙은': 1, '예쁜': 1, '슬픈': 1, '기쁜': 1, '무서운': 1,
    '이상한': 1, '조용한': 1, '조그만': 1, '헌': 1, '옛': 1, '첫': 1, '무슨': 1, '몇': 1, '온갖': 1,
    '혼자': 1, '서로': 1, '아까': 1, '방금': 1, '이미': 1, '거의': 1, '아마': 1, '꼭': 1, '늘': 1
  };
  /* 한 글자 사물 — 꿈 글에서 흔히 나오는 것만 받습니다 */
  var ONE = {
    '물': 1, '불': 1, '비': 1, '눈': 1, '발': 1, '손': 1, '집': 1, '돈': 1, '밥': 1, '말': 1, '일': 1,
    '해': 1, '달': 1, '별': 1, '산': 1, '강': 1, '흙': 1, '돌': 1, '개': 1, '닭': 1, '소': 1, '양': 1,
    '뱀': 1, '벌': 1, '귀': 1, '코': 1, '목': 1, '배': 1, '피': 1, '혀': 1, '뼈': 1, '이': 1, '칼': 1,
    '책': 1, '술': 1, '떡': 1, '신': 1, '절': 1, '차': 1, '문': 1, '옷': 1, '길': 1, '방': 1,
    '창': 1, '땅': 1, '꽃': 1, '빛': 1, '잎': 1, '낮': 1, '밤': 1, '새': 1, '컵': 1, '잔': 1,
    '몸': 1, '맘': 1, '속': 1, '힘': 1, '병': 1, '약': 1, '상': 1
  };
  /* 꿈 어휘는 마음 모드에 들이지 않습니다 */
  var DREAMWORD = { '꿈': 1, '간밤': 1, '잠': 1, '꿈속': 1 };
  var SUF = /(에서는|에게서|한테서|에서|에게|한테|으로|부터|까지|이라고|라고|이라는|라는|보다|처럼|하고|이랑|라도|이란|을|를|이|가|은|는|도|만|에|의|와|과|로|께|랑)$/;
  var VERBTAIL = /(다|요|죠|까|니|면|며|고|서|지|해|돼|봐|줘|와|워|어|여|네|래|냐|져|쳐|겨|려|러|키|히|데|한|던|준|난|린|긴)$/;

  function nounsIn(text) {
    var out = [], seen = {};
    String(text || '').split(/[^가-힣]+/).forEach(function (raw) {
      var t = String(raw || '').trim();
      if (t.length < 2) return;
      var w = t.replace(SUF, '');
      if (!w) return;
      if (STOP[w] || DREAMWORD[w]) return;
      if (w.length < 2) { if (!ONE[w]) return; }
      else if (VERBTAIL.test(w) || (w.length >= 3 && /게$/.test(w))) return;
      if (seen[w]) return;
      seen[w] = 1; out.push(w);
    });
    return out;
  }
  /* 꿈 글에서 사물을 못 건졌을 때만 — 마음 모드와 달리 1~2글자도 받습니다 */
  function dreamNouns(text) {
    var out = [], seen = {};
    String(text || '').split(/[^가-힣]+/).forEach(function (raw) {
      var t = String(raw || '').trim();
      if (t.length < 1) return;
      var w = t.length === 1 ? t : t.replace(SUF, '');
      if (!w) return;
      if (STOP[w] || w === '꿈' || w === '간밤') return;
      if (w.length < 2) { if (!ONE[w]) return; }
      else if (VERBTAIL.test(w) || (w.length >= 3 && /게$/.test(w))) return;
      if (seen[w]) return;
      seen[w] = 1; out.push(w);
    });
    return out;
  }

  /* ── 꿈 장면 — 사전 148가지에서 먼저, 모자라면 꿈 글의 낱말로 ── */
  var ACTION = {
    mirror: '거울', marry: '혼례', lost: '길', trip: '무릎', run: '도망', fall: '바닥', door: '문',
    pee: '화장실', hide: '숨', exam: '시험', fight: '주먹', wash: '물', travel: '여행', cry: '눈물',
    laugh: '웃음', move: '집', lose: '주머니', chase: '발소리', search: '손', fly: '하늘', swim: '물'
  };
  function sceneNoun(it) {
    if (!it) return '';
    if (ACTION[it.id]) return ACTION[it.id];
    var t = String(it.name || '').split('·')[0].trim();
    t = t.replace(/\s*꿈$/, '').trim();
    if (!t) t = String(it.title || '').replace(/\s*꿈$/, '').trim();
    return t;
  }
  function firstSentenceMean(sym) {
    var t = String(sym || '').trim();
    if (!t) return '';
    var m = t.match(/^.*?[.!?](?=\s|$)/);
    var s = m ? m[0] : t;
    var cut = s.match(/(?:다면|라면|면),\s*/);
    if (cut) s = s.slice(cut.index + cut[0].length);
    s = s.replace(/이에요\.?$/, '이다.').replace(/예요\.?$/, '이다.').replace(/에요\.?$/, '이다.');
    return s.trim();
  }
  /* 시가 곁들여 고를 때는 방이 다루지 않기로 한 갈래를 빼 둡니다
     (rooms.js '다루지 않음' — 죽음 · 질병 · 임신 · 소송) */
  var NOFILL = { dead: 1, grave: 1, funeral: 1, ghost: 1, birth: 1, war: 1, accident: 1, prison: 1 };
  function allItems() { return (window.DREAMS && window.DREAMS.items) || []; }
  function normText(s) { return String(s || '').replace(/[^가-힣]/g, ''); }
  /* 사전 태그는 넓게 걸립니다('따라왔다'를 '따다'로). 시의 장면은
     꿈 글에 이름이나 두 글자 이상 태그가 실제로 있는 소재만 세웁니다. */
  var PART = /(에서는|에게서|한테서|에서|에게|한테|으로|부터|까지|이라고|라고|이라는|라는|보다|처럼|하고|이랑|라도|이란|을|를|이|가|은|는|도|만|에|의|와|과|로|께|랑)$/;
  function bare(w) { return String(w || '').replace(PART, ''); }
  function strongHit(it, flat, toks) {
    if (!it || !flat) return false;
    var nm = sceneNoun(it);
    if (!nm) return false;
    if (nm.length >= 2) return flat.indexOf(normText(nm)) >= 0;
    /* 한 글자 사물은 낱말에서 조사를 떼어 낸 꼴이 같을 때만 — '비어'를 '비'로 읽지 않게 */
    for (var i = 0; i < toks.length; i++) if (bare(toks[i]) === nm) return true;
    return false;
  }
  function takeScenes(dreamText, seed) {
    var out = [], used = {}, flat = normText(dreamText);
    var toks = String(dreamText || '').split(/[^가-힣]+/).filter(function (w) { return w.length > 0; });
    function push(sc) {
      if (!sc || !sc.noun || used[sc.noun] || out.length >= 3) return;
      /* 이미 선 장면에 들어 있는 낱말이면 따로 세우지 않습니다 — '낯선 사람'과 '사람' */
      for (var i = 0; i < out.length; i++) {
        var a = out[i].noun, b = sc.noun;
        if (a.length >= 2 && b.length >= 2 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0)) return;
      }
      used[sc.noun] = 1; out.push(sc);
    }
    var hits = [];
    try { hits = (window.DREAM && window.DREAM.match) ? window.DREAM.match(dreamText) : []; } catch (e) { hits = []; }
    hits.forEach(function (h) {
      if (!strongHit(h.item, flat, toks)) return;
      var it = h.item;
      push({ name: it.title || it.name, noun: sceneNoun(it), mean: firstSentenceMean(it.symbol),
        kind: 'dict', cat: it.cat, eased: false });
    });
    if (out.length < 3) {
      dreamNouns(dreamText).forEach(function (w) {
        push({ name: w, noun: w, mean: '', kind: 'word', cat: '', eased: false });
      });
    }
    if (out.length && out.length < 3) {
      /* 모자란 장면은 같은 갈래에서 곁들입니다. 꿈 글의 사물과 태그가 닿는 소재를 먼저. */
      var cat = out[0].cat || (hits[0] && hits[0].item.cat) || '';
      var keys = [out[0].noun].concat(dreamNouns(dreamText));
      var pool = allItems().filter(function (it) {
        if (NOFILL[it.id]) return false;
        return !cat || it.cat === cat;
      });
      var ranked = pool.map(function (it) {
        var sc = 0;
        (it.tags || []).forEach(function (t) {
          var tt = normText(t);
          if (!tt) return;
          keys.forEach(function (k) { if (k && tt.indexOf(k) >= 0) sc += 1; });
        });
        return { it: it, sc: sc, r: hash(seed + '|' + it.id) % 1000 };
      });
      ranked.sort(function (a, b) { return (b.sc - a.sc) || (a.r - b.r); });
      ranked.forEach(function (x) {
        var it = x.it;
        if (it.cat !== (cat || it.cat)) return;
        push({ name: it.title || it.name, noun: sceneNoun(it), mean: firstSentenceMean(it.symbol),
          kind: 'dict', cat: it.cat, eased: true });
      });
    }
    return out;
  }

  /* ── 생성기 (한 함수) ────────────────────────────────────
     실제 서비스에서는 이 함수 안에서 제미나이를 부릅니다.
     반환 모양만 지키면 화면은 그대로 씁니다. */
  function generate(mode, input) {
    input = input || {};
    if (window.__POET_FAIL_ONCE) { window.__POET_FAIL_ONCE = false; return { ok: false }; }
    /* 씨앗은 그 모드가 실제로 쓰는 칸만 — 숨은 칸의 글이 시를 흔들지 않게 */
    var seedStr = mode === 'dream'
      ? ['dream', input.name, input.dream].join('|')
      : ['heart', input.name, input.heart, input.keys].join('|');
    var seed = hash(seedStr);
    var res = mode === 'dream' ? genDream(seed, input) : genHeart(seed, input);
    res.seed = seed;
    res.mode = mode;
    res.raw = { dream: String(input.dream || ''), heart: String(input.heart || ''), keys: String(input.keys || '') };
    return res;
  }

  /* 꿈으로 짓기 — 장면 셋이 재료입니다. 여는 두 행 → 장면마다 한 연 →
     돌아서는 행 → 후렴 → 손님에게 거는 말 → 후렴. */
  function genDream(seed, input) {
    var text = String(input.dream || '');
    var name = String(input.name || '').trim();
    var scenes = takeScenes(text, seed);
    var res = { ok: true, mode: 'dream', keys: [], scenes: scenes, object: '', poem: null, mind: [] };
    if (!scenes.length) return res;
    var L = DL;
    var vars = { o: scenes[0].noun, h: '' };
    var st = { prev: '', d: 0 }, used = {}, lines = [];

    lines.push(fillLine(choose(L.opens, seed, 1, st, used, vars), vars));
    lines.push(fillLine(choose(L.opens, seed, 2, st, used, vars), vars));
    for (var i = 0; i < scenes.length; i++) {
      var v = { o: scenes[i].noun, h: '' };
      lines.push(fillLine(choose(L.sceneA, seed, 11 + i * 3, st, used, v), v));
      lines.push(fillLine(choose(L.sceneB, seed, 12 + i * 3, st, used, v), v));
    }
    if (seed % 2 === 0) lines.push(fillLine(choose(L.tail, seed, 30, st, used, vars), vars));
    lines.push(fillLine(choose(L.turns, seed, 31, st, used, vars), vars));
    var refr = fillLine(choose(L.refrains, seed, 32, st, used, vars), vars);
    lines.push(refr);
    var addr = fillLine(choose(L.addr, seed, 33, st, used, vars), vars);
    if (name && addr) addr = name + vocative(name) + ', ' + addr;
    lines.push(addr);
    lines.push(refr);

    res.poem = { title: fillLine(pick(L.titles, seed, 34), vars), lines: lines.filter(Boolean) };
    res.concl = fillLine(pickReady(L.concl, seed, 41, vars), vars);
    res.today = fillLine(pickReady(L.today, seed, 42, vars), vars);
    res.mind = order(L.mind, seed + 5).slice(0, 3);
    res.object = scenes[0].noun;
    return res;
  }

  /* 마음으로 짓기 — 사물 칸의 첫 낱말과 마음 한 줄의 낱말.
     여는 두 행(둘째 행에 마음의 낱말) → 마음의 낱말이 들어간 행 → 가운데 행들
     → 돌아서는 행 → 후렴 → 손님에게 거는 말 → 후렴. */
  function genHeart(seed, input) {
    var L = HL;
    var keys = wordList(input.keys).filter(function (w) { return !DREAMWORD[w]; });
    var words = nounsIn(input.heart);
    var obj = keys.length ? keys[0] : (words[0] || '손');
    var h1 = words[0] || '';
    var st = { prev: '', d: 0 }, used = {}, lines = [];
    var vo = { o: obj }, vh = { h: h1 };

    lines.push(fillLine(choose(L.openObj, seed, 1, st, used, vo), vo));
    /* 마음의 낱말은 앞 두 행 안에 반드시 삽니다 — 낱말을 못 건졌을 때만 다른 행 */
    lines.push(fillLine(choose(h1 ? L.openHeart : L.openNoWord, seed, 2, st, used, vh), vh));
    if (h1) lines.push(fillLine(choose(L.heartLine, seed, 3, st, used, vh), vh));
    for (var i = 0; i < 4; i++) lines.push(fillLine(choose(L.mids, seed, 11 + i, st, used, vo), vo));
    lines.push(fillLine(choose(L.turns, seed, 21, st, used, vo), vo));
    var vref = { o: obj, h: h1 };
    var refr = fillLine(choose(L.refrains, seed, 22, st, used, vref), vref);
    lines.push(refr);
    var addr = fillLine(choose(L.addr, seed, 23, st, used, vref), vref);
    var name = String(input.name || '').trim();
    if (name && addr) addr = name + vocative(name) + ', ' + addr;
    lines.push(addr);
    lines.push(refr);

    return {
      ok: true, mode: 'heart', keys: keys, scenes: [], heartWord: h1,
      object: obj, lean: fillLine(pickReady(L.lean, seed, 51, vref), vref),
      poem: { title: fillLine(pick(L.titles, seed, 34), vo), lines: lines.filter(Boolean) },
      concl: fillLine(pickReady(L.concl, seed, 41, vref), vref),
      today: fillLine(pickReady(L.today, seed, 42, vref), vref)
    };
  }
  window.POET_GEN = { generate: generate, modes: MODES, product: PRODUCT };

  /* ── 화면 ──────────────────────────────────────────────── */
  var LOCK_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">' +
    '<path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<rect x="4.5" y="11" width="15" height="10" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

  function todayStr() {
    var d = (S.kstNow ? S.kstNow() : new Date());
    return d.getFullYear() + '. ' + S.pad(d.getMonth() + 1) + '. ' + S.pad(d.getDate()) + '.';
  }
  function clipped(s, n) {
    var t = String(s || '').trim();
    return t.length > n ? t.slice(0, n) + '…' : t;
  }

  /* ── 입력 화면 — 모드마다 칸이 다릅니다 ────────────────── */
  function formHTML() {
    var st = state.input, dream = state.mode === 'dream';
    return '<div class="pt-head">' +
        '<p class="pt-kick">시인의 방 · 바드</p>' +
        '<h1 class="pt-h1" data-pt-h1>' + esc(MODES[state.mode].h1) + '</h1>' +
        '<p class="pt-lead" data-pt-lead>' + esc(MODES[state.mode].lead) + '</p>' +
      '</div>' +
      '<div class="pt-modes" role="group" aria-label="어떤 이야기로 시를 지을까">' +
        Object.keys(MODES).map(function (id) {
          return '<button class="pt-mode' + (state.mode === id ? ' on' : '') + '" type="button" data-pt-mode="' + id + '"' +
            ' aria-pressed="' + (state.mode === id ? 'true' : 'false') + '">' +
            '<b>' + esc(MODES[id].ko) + '</b><span>' + esc(MODES[id].sub) + '</span></button>';
        }).join('') +
      '</div>' +
      '<form class="pt-form" data-pt-form novalidate>' +
        '<div class="pt-fld">' +
          '<label for="ptName">이름 또는 별칭 <i>선택</i></label>' +
          '<input id="ptName" type="text" maxlength="20" autocomplete="off" data-pt-name ' +
            'placeholder="예: 무아" value="' + esc(st.name) + '">' +
          '<p class="pt-hint">시 끝에서 바드가 이 이름을 부른다.</p>' +
        '</div>' +
        '<div class="pt-fld" data-pt-dreamrow' + (dream ? '' : ' hidden') + '>' +
          '<label for="ptDream">간밤의 꿈 <i>편하게</i></label>' +
          '<textarea id="ptDream" rows="4" maxlength="400" data-pt-dream ' +
            'placeholder="예: 마당에 물이 차올랐는데 발이 떨어지지 않았다. 누가 뒤에서 불렀다.">' + esc(st.dream) + '</textarea>' +
          '<p class="pt-hint">어젯밤에 본 것을 그대로 적어라. 다 적지 않아도 된다. 꿈에 나온 것 셋을 시로 옮긴다.</p>' +
        '</div>' +
        '<div class="pt-fld" data-pt-heartrow' + (dream ? ' hidden' : '') + '>' +
          '<label for="ptHeart">마음에 걸리는 일 <i>한 줄</i></label>' +
          '<input id="ptHeart" type="text" maxlength="120" autocomplete="off" data-pt-heart ' +
            'placeholder="예: 가게를 옮길지 아직 못 정했다" value="' + esc(st.heart) + '">' +
          '<p class="pt-hint">요즘 자꾸 생각나는 일 하나면 된다. 그 안의 낱말 하나를 시가 안는다.</p>' +
        '</div>' +
        '<div class="pt-fld" data-pt-keysrow' + (dream ? ' hidden' : '') + '>' +
          '<label for="ptKeys">기억나는 사물 <i>두세 개</i></label>' +
          '<input id="ptKeys" type="text" maxlength="60" autocomplete="off" data-pt-keys ' +
            'placeholder="예: 문, 신발, 비" value="' + esc(st.keys) + '">' +
          '<p class="pt-hint">눈에 남은 것을 쉼표로 나눠 적어라. 시가 그중 첫 사물을 붙잡는다.</p>' +
        '</div>' +
        '<p class="pt-err" data-pt-err hidden></p>' +
        '<button class="pt-go" type="submit">바드에게 들려주기</button>' +
        '<p class="pt-caution">적은 글은 이 기기에만 남는다.</p>' +
      '</form>' +
      '<div class="pt-wait" data-pt-wait hidden>' +
        '<span class="pt-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<p>운을 맞추는 중이다. 잠깐 기다려라.</p>' +
      '</div>' +
      '<div class="pt-fail" data-pt-fail hidden>' +
        '<p class="pt-fail-k">시가 서지 않았다.</p>' +
        '<p class="pt-fail-t">적어 둔 글은 그대로 있다. 한 번 더 불러 보겠느냐.</p>' +
        '<button class="pt-again" type="button" data-pt-retry>다시 짓기</button>' +
      '</div>' +
      '<div class="pt-out" data-pt-out hidden></div>';
  }

  /* ── 리포트 한 장 (연금술의 방과 같은 골격) ─────────────── */
  function spineHTML(r) {
    var dream = r.mode === 'dream';
    var src = dream ? (clipped(r.raw && r.raw.dream, 14) || '꿈 한 편')
      : ((r.keys && r.keys.length) ? r.keys.slice(0, 3).join(' · ') : '마음 한 줄');
    var cap = dream
      ? '시는 꿈에서 고른 장면을 그대로 옮긴다. 뜻은 붙이지 않고, 끝에서 같은 줄이 한 번 더 돌아온다.'
      : '시는 ' + esc(r.object) + ' 하나를 끝까지 끌고 간다. 마음의 낱말 하나를 안고, 끝에서 같은 줄이 한 번 더 돌아온다.';
    return '<section class="alc-block">' +
      '<h2 class="alc-bh">시의 뼈대 <span>낱말 · 사물 · 후렴</span></h2>' +
      '<ol class="au-gauge pt-spine" aria-label="낱말에서 사물로, 사물에서 후렴으로">' +
        '<li class="au-cell past"><span class="au-dot"></span><b>' + (dream ? '네가 적은 꿈' : '네가 적은 것') + '</b>' +
          '<span class="au-c">' + esc(src) + '</span></li>' +
        '<li class="au-cell on"><span class="au-dot"></span><b>시가 붙잡은 사물</b>' +
          '<span class="au-c">' + esc(r.object) + '</span></li>' +
        '<li class="au-cell"><span class="au-dot"></span><b>후렴</b><span class="au-c">두 번</span></li>' +
      '</ol>' +
      '<p class="alc-cap">' + cap + '</p>' +
    '</section>';
  }
  function poemHTML(poem, show) {
    var n = show == null ? poem.lines.length : show;
    return '<div class="pt-poem">' + poem.lines.slice(0, n).map(function (l) {
      return '<p>' + esc(l) + '</p>';
    }).join('') + '</div>';
  }
  function scenesHTML(scenes, show) {
    return '<ol class="pt-scenes">' + scenes.slice(0, show).map(function (s) {
      return '<li><b>' + esc(s.name) + (s.eased ? '<i class="pt-eased">곁들여 고름</i>' : '') + '</b>' +
        (s.mean ? '<p><em>뜻</em>' + esc(s.mean) + '</p>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  function resultHTML() {
    var r = state.result;
    if (!r) return '';
    var paid = paidOk();
    var dream = r.mode === 'dream';
    var poem = r.poem;
    var scenes = r.scenes || [];
    var empty = dream && !poem;
    var kick = dream ? '시인의 방 · 바드 — 간밤의 꿈' : '시인의 방 · 바드 — 마음 한 줄';
    var h1 = empty ? '꿈에서 사물을 하나 더 찾아라' : (dream ? '네 꿈을 시로 옮겼다' : poem.title);
    var stamp = todayStr() + (poem ? (' · ' + (dream && scenes.length ? '장면 ' + scenes.length + ' · ' : '') +
      '시 ' + poem.lines.length + '행') : '');

    var body = '<article class="alc-sheet pt-sheet' + (empty ? ' pt-empty' : '') + '">' +
      '<header class="alc-head">' +
        '<p class="alc-kicker">' + esc(kick) + '</p>' +
        '<h1 class="alc-h1">' + esc(h1) + '</h1>' +
        '<p class="alc-stamp">' + esc(stamp) + '</p>' +
      '</header>';
    if (r.concl) body += '<p class="pt-concl">' + esc(r.concl) + '</p>';
    if (!empty) body += spineHTML(r);

    if (dream) {
      if (scenes.length) {
        body += '<section class="alc-block">' +
          '<h2 class="alc-bh">꿈에 나온 장면 <span>' + (scenes.length === 1 ? '하나' : scenes.length === 2 ? '둘' : '셋') + '</span></h2>' +
          scenesHTML(scenes, paid ? scenes.length : 1) + '</section>';
      } else {
        body += '<section class="alc-block">' +
          '<h2 class="alc-bh">꿈에 나온 장면</h2>' +
          '<p class="pt-nosce">네가 적은 꿈에서 사물을 하나도 건지지 못했다. 꿈에 나온 것을 하나 더 적어라. ' +
          '시는 사물 하나에서 선다.</p></section>';
      }
    }

    if (poem && paid) {
      if (!dream) {
        body += '<section class="alc-block">' +
          '<h2 class="alc-bh">마음의 결 <span>한 줄</span></h2>' +
          '<p class="pt-lean">' + esc(r.lean) + '</p></section>';
      } else {
        body += '<section class="alc-block">' +
          '<h2 class="alc-bh">지금 마음이 하는 말</h2>' +
          (r.mind || []).map(function (l) { return '<p class="pt-ml">' + esc(l) + '</p>'; }).join('') +
        '</section>';
      }
      body += '<section class="alc-block">' +
          '<h2 class="alc-bh">' + (dream ? '간밤의 꿈을 시로 옮기면' : '마음 한 줄을 시로 옮기면') +
            ' <span>' + poem.lines.length + '행</span></h2>' +
          (dream ? '<p class="pt-ptitle">' + esc(poem.title) + '</p>' : '') + poemHTML(poem) +
        '</section>' +
        '<div class="opc pt-today">' +
          '<p class="opc-k">오늘 할 일</p>' +
          '<p class="opc-a">' + esc(r.today) + '</p></div>' +
        '<p class="pt-done">삯은 받았다. 이 시는 네 것이다.</p>';
    } else if (poem) {
      body += '<section class="alc-block">' +
          '<h2 class="alc-bh">' + (dream ? '간밤의 꿈을 시로 옮기면' : '마음 한 줄을 시로 옮기면') +
            ' <span>' + poem.lines.length + '행 가운데 셋</span></h2>' +
          (dream ? '<p class="pt-ptitle">' + esc(poem.title) + '</p>' : '') + poemHTML(poem, 3) +
        '</section>' + lockHTML(r);
    }
    body += '</article>' +
      '<div class="pt-foot">' +
        '<button class="pt-again2" type="button" data-pt-restart>다시 짓기</button>' +
        '<button class="pt-dict" type="button" data-axis="dream" data-sub="dict">꿈 소재 148가지 사전</button>' +
      '</div>';
    return body;
  }

  function lockHTML(r) {
    var p = prod();
    var n = r.poem ? r.poem.lines.length : 0;
    var rest = n > 3 ? n - 3 : 0;
    var what = r.mode === 'dream'
      ? (r.scenes && r.scenes.length > 1 ? '남은 장면 ' + (r.scenes.length - 1) + ' · ' : '') +
        '마음의 말 · 남은 시 ' + rest + '행 · 오늘 할 일'
      : '마음의 결 · 남은 시 ' + rest + '행 · 오늘 할 일';
    var bars = [92, 68, 86, 54, 90, 72, 44].map(function (w) {
      return '<i style="width:' + w + '%"></i>';
    }).join('');
    return '<div class="pt-lock" data-pt-lock>' +
      '<div class="pt-ghost" aria-hidden="true">' + bars + '</div>' +
      '<p class="pt-lock-k">' + LOCK_SVG + '여기까지가 문 밖에서 보이는 것이다</p>' +
      '<p class="pt-lock-l">문 안쪽은 네가 앉아야 열린다. 아래부터는 삯을 받는다.</p>' +
      '<button class="alc-buy pt-buy" type="button" data-buy="' + PRODUCT + '">' +
        '<span class="alc-buy-tx"><b>끝까지 듣기</b><span>' + esc(what) + '</span></span>' +
        '<em>' + S.won(p.price) + '원</em></button>' +
      '<p class="pt-lock-f">한 번 내면 끝이다. 달마다 내는 게 아니다.</p>' +
    '</div>';
  }

  /* ── 붙이기 ────────────────────────────────────────────── */
  function wire(host) {
    document.title = '시인의 방 — 꿈 해몽과 시 | 별빛 서재';
    var form = host.querySelector('[data-pt-form]');
    var out = host.querySelector('[data-pt-out]');
    var wait = host.querySelector('[data-pt-wait]');
    var fail = host.querySelector('[data-pt-fail]');
    var err = host.querySelector('[data-pt-err]');
    var h1 = host.querySelector('[data-pt-h1]');
    var lead = host.querySelector('[data-pt-lead]');
    var dreamRow = host.querySelector('[data-pt-dreamrow]');
    var heartRow = host.querySelector('[data-pt-heartrow]');
    var keysRow = host.querySelector('[data-pt-keysrow]');

    function readInput() {
      var g = function (sel) { var el = host.querySelector(sel); return el ? el.value.trim() : ''; };
      state.input = {
        name: g('[data-pt-name]'), heart: g('[data-pt-heart]'),
        keys: g('[data-pt-keys]'), dream: g('[data-pt-dream]')
      };
      return state.input;
    }
    function paint() {
      if (!out) return;
      if (!state.result) { out.hidden = true; out.innerHTML = ''; return; }
      out.hidden = false;
      out.innerHTML = resultHTML();
    }
    function showErr(msg) {
      if (!err) return;
      if (!msg) { err.hidden = true; err.textContent = ''; return; }
      err.hidden = false; err.textContent = msg;
    }
    function scrollToOut() {
      var box = host.querySelector('[data-pt-out]');
      if (!box) return;
      var y = box.getBoundingClientRect().top + (window.pageYOffset || 0) - 52;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
    }

    function run() {
      var input = readInput();
      if (state.mode === 'dream' && !input.dream) {
        showErr('꿈 이야기를 적어라. 한 줄이면 된다.');
        var d = host.querySelector('[data-pt-dream]'); if (d) d.focus();
        return;
      }
      if (state.mode === 'heart' && !input.heart) {
        showErr('마음에 걸리는 일을 한 줄 적어라.');
        var h = host.querySelector('[data-pt-heart]'); if (h) h.focus();
        return;
      }
      showErr('');
      state.result = null;
      paint();
      if (fail) fail.hidden = true;
      if (wait) wait.hidden = false;
      var go = function () {
        var r = null;
        try { r = generate(state.mode, input); } catch (e) { r = { ok: false }; }
        if (wait) wait.hidden = true;
        if (!r || !r.ok) { if (fail) fail.hidden = false; return; }
        state.result = r;
        paint();
        scrollToOut();
      };
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(go, reduce ? 0 : 900);
    }

    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); run(); });

    [].forEach.call(host.querySelectorAll('[data-pt-mode]'), function (b) {
      b.addEventListener('click', function () {
        var m = b.getAttribute('data-pt-mode');
        if (m === state.mode) return;
        readInput();
        state.mode = m;
        state.result = null;
        [].forEach.call(host.querySelectorAll('[data-pt-mode]'), function (x) {
          var on = x.getAttribute('data-pt-mode') === m;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (h1) h1.textContent = MODES[m].h1;
        if (lead) lead.textContent = MODES[m].lead;
        /* 칸도 모드에 맞춰 즉시 갈립니다 — 꿈은 꿈 칸만, 마음은 마음·사물 칸만 */
        if (dreamRow) dreamRow.hidden = m !== 'dream';
        if (heartRow) heartRow.hidden = m !== 'heart';
        if (keysRow) keysRow.hidden = m !== 'heart';
        if (fail) fail.hidden = true;
        showErr('');
        paint();
      });
    });

    var retry = host.querySelector('[data-pt-retry]');
    if (retry) retry.addEventListener('click', function () { run(); });

    if (out) out.addEventListener('click', function (e) {
      if (e.target.closest('[data-pt-restart]')) {
        state.result = null;
        paint();
        window.scrollTo(0, 0);
        var h = host.querySelector(state.mode === 'dream' ? '[data-pt-dream]' : '[data-pt-heart]');
        if (h) { try { h.focus({ preventScroll: true }); } catch (e2) { h.focus(); } }
      }
    });

    paint();
  }

  /* ── 축 진입 ───────────────────────────────────────────── */
  function steps(sub) {
    if (sub === 'heart' || sub === 'dream') {
      if (state.mode !== sub) { state.mode = sub; state.result = null; }
    }
    return [{ id: 'poet', k: '', t: '', hideNext: true, html: formHTML(), wire: wire }];
  }

  window.POET = { steps: steps, generate: generate, state: state };
}());
