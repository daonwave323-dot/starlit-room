/* =========================================================
   별빛 서재 · 시인의 방 — 바드가 시를 짓는 화면 (2026-12-11 전면 개편)
   ─────────────────────────────────────────────────────────────
   말투 정본: work/guides/별빛서재-문지기-말투-정본-20261211.md 5장(바드).
     느린 해요체 · 운율 · 한 문장 12~35자 · 미사여구와 확신 없음.
     12/08까지 쓰던 해라체 조각과 짧은 결과값은 전부 걷어냈습니다.

   ── 결과지 골격 (네 방 공통) ────────────────────────────
     ① 방 이름 ② 이번 회차 제목 ③ 핵심 한 줄
     ④ 본문 한 덩어리(시 12행 + 풀이 12문장) ⑤ 오늘 해 볼 한 가지
     ⑥ 다음에 볼 것 → 용어 2~3줄 → 출처 한 줄.
   접기·단계 넘김 없이 한 번에 보입니다.

   ── 무료 경계 (2026-12-11 원강 님 지시) ────────────────
     무료는 풀이 본문 정확히 두 문장입니다(문장 단위로 자름, 코드에서 자름).
     시는 시 몫의 경계 그대로 — 제목과 앞 세 행. 그림은 손대지 않습니다.
     유료는 시 12행 + 풀이 12문장 + 오늘 해 볼 한 가지입니다.
     풀이의 남은 문장은 결제 전 DOM에 넣지 않습니다.

   ── 실패 ──────────────────────────────────────────────
     서버(엣지펑션 verse)가 막혀도 이 화면은 비지 않습니다. 정해진 시는
     서버 없이 이 기기에서 조립하고, 꿈에서 사물을 못 건지면 대체 문구를
     세웁니다: "그 꿈은 아직 노래가 안 됐어요."

   ── 엔진 ──────────────────────────────────────────────
     generate(mode, input) 하나. 재료는 data/poet-modes.js 두 벌.
     poem{title, lines[12]} · read[[단락]] · concl · today · object.
   ========================================================= */
(function () {
  'use strict';
  var S = window.SL;
  if (!S) return;

  var DL = window.POET_DREAM || {};
  var HL = window.POET_HEART || {};
  var PRODUCT = 'poet';
  var FREE_POEM = 3;      /* 무료로 보이는 시 행 수 — 시 몫의 경계 그대로 */
  var FREE_READ = 2;      /* 무료로 보이는 풀이 문장 수 — 정확히 두 줄 */

  var MODES = {
    dream: {
      ko: '꿈으로 짓기',
      sub: '간밤의 꿈 → 장면 셋 + 시',
      h1: '간밤의 꿈을 시로 지어요',
      lead: '어젯밤에 본 꿈을 그대로 적어 주세요. 바드가 꿈에서 장면 셋을 골라 시로 옮겨요.'
    },
    heart: {
      ko: '마음으로 짓기',
      sub: '마음에 걸리는 일 → 시 한 편',
      h1: '마음에 걸리는 일을 시로 지어요',
      lead: '요즘 자꾸 생각나는 일 한 줄과 눈에 남은 사물을 적어 주세요. 바드가 그것으로 시를 지어요.'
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

  /* ── 받침 · 조사 ───────────────────────────────────────── */
  function hasJong(w) {
    var t = String(w || '').trim();
    if (!t) return false;
    var c = t.charCodeAt(t.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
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
    return String(tpl || '').replace(/\{([a-z0-9]+)(?:\|([가-힣]{2}))?\}/g, function (m, key, pair) {
      var w = (vars || {})[key] || '';
      if (!w) return '';
      return pair ? josa(w, pair) : w;
    }).replace(/\s{2,}/g, ' ').replace(/^\s+|\s+$/g, '');
  }
  function ready(tpl, vars) {
    if (!tpl) return false;
    var re = /\{([a-z0-9]+)(?:\|[가-힣]{2})?\}/g, m;
    while ((m = re.exec(String(tpl)))) { if (!(vars || {})[m[1]]) return false; }
    return true;
  }
  function readyAll(list, vars) {
    if (!list || !list.length) return false;
    for (var i = 0; i < list.length; i++) if (!ready(list[i], vars)) return false;
    return true;
  }

  /* ── 어미 결 — 이웃한 행이 같은 어미로 끝나지 않게 ──────── */
  var ENDS = [
    [/했어요$/, 'Y1'], [/있어요$/, 'Y2'], [/돼요$/, 'Y3'], [/나요$/, 'Y4'],
    [/어요$/, 'Y5'], [/아요$/, 'Y5'], [/예요$/, 'Y6'], [/네요$/, 'Y7'], [/지요$/, 'Y8'],
    [/려요$/, 'Y9'], [/겨요$/, 'Y9'], [/켜요$/, 'Y9'], [/워요$/, 'Y9'], [/와요$/, 'Y9'],
    [/요$/, 'Y']
  ];
  function endKind(line) {
    var t = String(line || '').trim().replace(/[.!?…"'”’),]+$/, '').trim();
    if (!t) return 'S';
    var parts = t.split(/\s+/), w = parts[parts.length - 1] || '';
    for (var i = 0; i < ENDS.length; i++) if (ENDS[i][0].test(w)) return ENDS[i][1];
    return 'S';
  }
  /* 같은 행을 다시 쓰지 않고, 이웃한 두 행의 끝소리가 겹치지 않게 고릅니다. */
  function choose(list, seed, k, st, used, vars) {
    var all = (list || []).slice();
    var pool = all.filter(function (l) { return l && ready(l, vars) && (!used || !used[l]); });
    if (!pool.length) pool = all.filter(function (l) { return l && ready(l, vars); });
    if (!pool.length) return '';
    var ok = pool.filter(function (l) { return endKind(l) !== st.prev; });
    if (!ok.length) ok = pool.slice();
    var line = pick(ok, seed, k);
    st.prev = endKind(line);
    if (used) used[line] = 1;
    return line;
  }
  function pickReady(list, seed, k, vars) {
    var pool = (list || []).filter(function (l) { return ready(l, vars); });
    return pick(pool.length ? pool : (list || []), seed, k);
  }
  /* 풀이 단락 — 한 단락 안 문장이 모두 채워질 때만 고릅니다 */
  function pickPara(paras, seed, k, vars) {
    var pool = (paras || []).filter(function (v) { return readyAll(v, vars); });
    return pick(pool.length ? pool : (paras || []), seed, k) || [];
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
    '하얀': 1, '검은': 1, '붉은': 1, '푸른': 1, '까만': 1, '누런': 1, '큰': 1, '작은': 1, '많은': 1,
    '적은': 1, '다른': 1, '어린': 1, '늙은': 1, '예쁜': 1, '슬픈': 1, '기쁜': 1, '무서운': 1,
    '이상한': 1, '조용한': 1, '조그만': 1, '헌': 1, '옛': 1, '첫': 1, '무슨': 1, '몇': 1, '온갖': 1,
    '혼자': 1, '서로': 1, '아까': 1, '방금': 1, '이미': 1, '거의': 1, '아마': 1, '꼭': 1, '늘': 1,
    '아무것': 1, '아무것도': 1, '생각': 1, '기분': 1, '진짜로': 1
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
  /* 바드가 다루지 않는 갈래 — 죽음·질병·임신·소송·주식 (정본 5장 금지) */
  var BANNED = /(죽|사망|장례|무덤|유령|임신|출산|낙태|질병|병원|수술|암|소송|고소|재판|감옥|주식|종목|코인|수익률|매수|매도|도박|복권)/;
  var SUF = /(에서는|에게서|한테서|에서|에게|한테|으로|부터|까지|이라고|라고|이라는|라는|보다|처럼|하고|이랑|라도|이란|을|를|이|가|은|는|도|만|에|의|와|과|로|께|랑)$/;
  var VERBTAIL = /(다|요|죠|까|니|면|며|고|서|지|해|돼|봐|줘|와|워|어|아|여|네|래|냐|져|쳐|겨|려|러|키|히|데|한|던|준|난|린|긴)$/;

  function nounsIn(text) {
    var out = [], seen = {};
    String(text || '').split(/[^가-힣]+/).forEach(function (raw) {
      var t = String(raw || '').trim();
      if (t.length < 2) return;
      var w = t.replace(SUF, '');
      if (!w || BANNED.test(w)) return;
      if (STOP[w] || DREAMWORD[w]) return;
      if (w.length < 2) { if (!ONE[w]) return; }
      else if (VERBTAIL.test(w) || (w.length >= 3 && /게$/.test(w))) return;
      if (seen[w]) return;
      seen[w] = 1; out.push(w);
    });
    return out;
  }
  function dreamNouns(text) {
    var out = [], seen = {};
    String(text || '').split(/[^가-힣]+/).forEach(function (raw) {
      var t = String(raw || '').trim();
      if (t.length < 1) return;
      var w = t.length === 1 ? t : t.replace(SUF, '');
      if (!w || w === '꿈' || w === '간밤' || STOP[w] || w.indexOf('아무') === 0 || BANNED.test(w)) return;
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
  var NOFILL = { dead: 1, grave: 1, funeral: 1, ghost: 1, birth: 1, war: 1, accident: 1, prison: 1 };
  function allItems() { return (window.DREAMS && window.DREAMS.items) || []; }
  function normText(s) { return String(s || '').replace(/[^가-힣]/g, ''); }
  var PART = /(에서는|에게서|한테서|에서|에게|한테|으로|부터|까지|이라고|라고|이라는|라는|보다|처럼|하고|이랑|라도|이란|을|를|이|가|은|는|도|만|에|의|와|과|로|께|랑)$/;
  function bare(w) { return String(w || '').replace(PART, ''); }
  function strongHit(it, flat, toks) {
    if (!it || !flat) return false;
    var nm = sceneNoun(it);
    if (!nm) return false;
    if (nm.length >= 2) return flat.indexOf(normText(nm)) >= 0;
    for (var i = 0; i < toks.length; i++) if (bare(toks[i]) === nm) return true;
    return false;
  }
  function takeScenes(dreamText, seed) {
    var out = [], used = {}, flat = normText(dreamText);
    var toks = String(dreamText || '').split(/[^가-힣]+/).filter(function (w) { return w.length > 0; });
    function push(sc) {
      if (!sc || !sc.noun || used[sc.noun] || out.length >= 3) return;
      if (BANNED.test(sc.noun)) return;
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
      push({ name: it.title || it.name, noun: sceneNoun(it), cat: it.cat });
    });
    if (out.length < 3) {
      dreamNouns(dreamText).forEach(function (w) { push({ name: w, noun: w, cat: '' }); });
    }
    if (out.length && out.length < 3) {
      var cat = out[0].cat || (hits[0] && hits[0].item.cat) || '';
      var keys = [out[0].noun].concat(dreamNouns(dreamText));
      var pool = allItems().filter(function (it) { return !NOFILL[it.id] && (!cat || it.cat === cat); });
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
        push({ name: it.title || it.name, noun: sceneNoun(it), cat: it.cat });
      });
    }
    return out;
  }

  /* ── 생성기 (한 함수) ──────────────────────────────────── */
  function generate(mode, input) {
    input = input || {};
    if (window.__POET_FAIL_ONCE) { window.__POET_FAIL_ONCE = false; return { ok: false, code: 'retry' }; }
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

  /* 꿈으로 짓기 — 여는 두 행 → 장면 셋(두 행씩) → 돌아서는 행 →
     후렴 → 손님에게 거는 말 → 후렴. 늘 12행입니다. */
  function genDream(seed, input) {
    var text = String(input.dream || '');
    var scenes = takeScenes(text, seed);
    if (!bannedFree(text)) {
      return { ok: false, code: 'off_topic' };
    }
    if (!scenes.length) {
      return { ok: false, code: 'no_scene' };
    }
    var L = DL;
    var first = scenes[0].noun;
    var vars = { o: first, n: scenes.length >= 3 ? '셋' : (scenes.length === 2 ? '둘' : '하나') };
    var st = { prev: '' }, used = {}, lines = [];

    lines.push(fillLine(choose(L.opens, seed, 1, st, used, vars), vars));
    lines.push(fillLine(choose(L.opens, seed, 2, st, used, vars), vars));
    for (var i = 0; i < 3; i++) {
      var sc = scenes[i % scenes.length];
      var v = { o: sc.noun };
      lines.push(fillLine(choose(L.sceneA, seed, 11 + i * 3, st, used, v), v));
      lines.push(fillLine(choose(L.sceneB, seed, 12 + i * 3, st, used, v), v));
    }
    lines.push(fillLine(choose(L.turns, seed, 31, st, used, vars), vars));
    var refr = fillLine(choose(L.refrains, seed, 32, st, used, vars), vars);
    lines.push(refr);
    var addr = fillLine(choose(L.addr, seed, 33, st, used, vars), vars);
    lines.push(addr);
    lines.push(refr);

    return {
      ok: true, mode: 'dream', keys: [], scenes: scenes, object: first,
      poem: { title: fillLine(pickReady(L.titles, seed, 34, vars), vars), lines: lines.filter(Boolean) },
      read: readParas(L.read, seed, vars),
      concl: fillLine(pickReady(L.concl, seed, 41, vars), vars),
      today: fillLine(pickReady(L.today, seed, 42, vars), vars)
    };
  }

  /* 마음으로 짓기 — 사물 칸의 첫 낱말과 마음 한 줄의 낱말.
     여는 두 행 → 마음의 낱말 행 → 가운데 다섯 행 → 돌아서는 행 →
     후렴 → 손님에게 거는 말 → 후렴. 늘 12행입니다. */
  function genHeart(seed, input) {
    var L = HL;
    var keys = wordList(input.keys).filter(function (w) { return !DREAMWORD[w] && !BANNED.test(w); });
    var words = nounsIn(input.heart);
    var obj = keys.length ? keys[0] : (words[0] || '손');
    var h1 = words[0] || '';
    var vars = { o: obj, h: h1 };
    var st = { prev: '' }, used = {}, lines = [];

    lines.push(fillLine(choose(L.opens, seed, 1, st, used, vars), vars));
    var pairA = h1 ? L.openHeart : L.openNoWord;
    var pairB = h1 ? L.heartLine : L.heartLineNoWord;
    lines.push(fillLine(choose(pairA, seed, 2, st, used, vars), vars));
    lines.push(fillLine(choose(pairB, seed, 3, st, used, vars), vars));
    for (var i = 0; i < 5; i++) lines.push(fillLine(choose(L.mids, seed, 11 + i, st, used, vars), vars));
    lines.push(fillLine(choose(L.turns, seed, 21, st, used, vars), vars));
    var refr = fillLine(choose(h1 ? L.refrains : L.refrainsNoWord, seed, 22, st, used, vars), vars);
    lines.push(refr);
    var addr = fillLine(choose(L.addr, seed, 23, st, used, vars), vars);
    lines.push(addr);
    lines.push(refr);

    return {
      ok: true, mode: 'heart', keys: keys, scenes: [], object: obj, heartWord: h1,
      poem: { title: fillLine(pickReady(L.titles, seed, 34, vars), vars), lines: lines.filter(Boolean) },
      read: readParas(h1 ? L.read : (L.readNoWord || L.read), seed, vars),
      concl: fillLine(pickReady(L.concl, seed, 41, vars), vars),
      today: fillLine(pickReady(L.today, seed, 42, vars), vars)
    };
  }

  /* 풀이 12문장 — 다섯 단락. 첫 단락 두 문장이 무료 두 줄입니다. */
  function readParas(list, seed, vars) {
    var out = [];
    (list || []).forEach(function (paras, i) {
      out.push(pickPara(paras, seed, 51 + i, vars).map(function (s) { return fillLine(s, vars); }));
    });
    return out;
  }
  /* 꿈 글 자체가 다루지 않는 갈래면 시를 짓지 않습니다 */
  function bannedFree(text) { return !BANNED.test(String(text || '')); }
  function readCount(read) {
    var n = 0;
    (read || []).forEach(function (p) { n += (p || []).length; });
    return n;
  }
  function readText(read, max) {
    var left = max == null ? Infinity : max, out = [];
    (read || []).forEach(function (p) {
      if (!p || !p.length || left <= 0) return;
      var take = p.slice(0, left);
      left -= take.length;
      out.push(take.join(' '));
    });
    return out;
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
  /* ── 입력 화면 — 모드마다 칸이 다릅니다 ────────────────── */
  function formHTML() {
    var st = state.input, dream = state.mode === 'dream';
    return '<div class="pt-head">' +
        '<p class="pt-kick">시인의 방 · 바드</p>' +
        '<h1 class="pt-h1" data-pt-h1>' + esc(MODES[state.mode].h1) + '</h1>' +
        '<p class="pt-lead" data-pt-lead>' + esc(MODES[state.mode].lead) + '</p>' +
      '</div>' +
      '<div class="pt-modes" role="group" aria-label="어떤 이야기로 시를 지을까요">' +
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
          '<p class="pt-hint">시 끝에서 바드가 이 이름을 불러요.</p>' +
        '</div>' +
        '<div class="pt-fld" data-pt-dreamrow' + (dream ? '' : ' hidden') + '>' +
          '<label for="ptDream">간밤의 꿈 <i>편하게</i></label>' +
          '<textarea id="ptDream" rows="4" maxlength="400" data-pt-dream ' +
            'placeholder="예: 마당에 물이 차올랐는데 발이 떨어지지 않았어요. 누가 뒤에서 불렀어요.">' + esc(st.dream) + '</textarea>' +
          '<p class="pt-hint">어젯밤에 본 것을 그대로 적어 주세요. 다 적지 않아도 돼요. 꿈에 나온 것 셋을 시로 옮겨요.</p>' +
        '</div>' +
        '<div class="pt-fld" data-pt-heartrow' + (dream ? ' hidden' : '') + '>' +
          '<label for="ptHeart">마음에 걸리는 일 <i>한 줄</i></label>' +
          '<input id="ptHeart" type="text" maxlength="120" autocomplete="off" data-pt-heart ' +
            'placeholder="예: 가게를 옮길지 아직 못 정했어요" value="' + esc(st.heart) + '">' +
          '<p class="pt-hint">요즘 자꾸 생각나는 일 하나면 돼요. 그 안의 낱말 하나를 시가 안아요.</p>' +
        '</div>' +
        '<div class="pt-fld" data-pt-keysrow' + (dream ? ' hidden' : '') + '>' +
          '<label for="ptKeys">기억나는 사물 <i>두세 개</i></label>' +
          '<input id="ptKeys" type="text" maxlength="60" autocomplete="off" data-pt-keys ' +
            'placeholder="예: 문, 신발, 비" value="' + esc(st.keys) + '">' +
          '<p class="pt-hint">눈에 남은 것을 쉼표로 나눠 적어 주세요. 시가 그중 첫 사물을 붙잡아요.</p>' +
        '</div>' +
        '<p class="pt-err" data-pt-err hidden></p>' +
        '<button class="pt-go" type="submit">바드에게 들려주기</button>' +
        '<p class="pt-caution">적은 글은 이 기기에만 남아요.</p>' +
      '</form>' +
      '<div class="pt-wait" data-pt-wait hidden>' +
        '<span class="pt-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '<p>운을 맞추는 중이에요. 잠깐 기다려 주세요.</p>' +
      '</div>' +
      '<div class="pt-fail" data-pt-fail hidden>' +
        '<p class="pt-fail-k">아직 노래가 서지 않았어요.</p>' +
        '<p class="pt-fail-t">적어 둔 글은 그대로 있어요. 한 번 더 불러 볼까요.</p>' +
        '<button class="pt-again" type="button" data-pt-retry>다시 짓기</button>' +
      '</div>' +
      '<div class="pt-out" data-pt-out hidden></div>';
  }

  /* ── 결과지 — 네 방 공통 골격 ───────────────────────────── */
  function poemHTML(poem, show) {
    var n = show == null ? poem.lines.length : show;
    return '<div class="pt-poem">' + poem.lines.slice(0, n).map(function (l) {
      return '<p>' + esc(l) + '</p>';
    }).join('') + '</div>';
  }
  function glossHTML(dream) {
    var rows = dream ? [
      ['후렴', '시 끝에서 같은 줄이 한 번 더 돌아오는 자리예요.'],
      ['장면', '꿈에서 고른 사물 셋이에요. 시에서 한 연이 돼요.'],
      ['풀이', '시를 설명하는 열두 문장이에요. 시와 따로 써요.']
    ] : [
      ['후렴', '시 끝에서 같은 줄이 한 번 더 돌아오는 자리예요.'],
      ['마음의 낱말', '적어 준 한 줄에서 시가 골라 안은 낱말이에요.'],
      ['풀이', '시를 설명하는 열두 문장이에요. 시와 따로 써요.']
    ];
    return '<div class="pt-gloss"><p class="pt-gloss-k">이 화면에 나온 말</p>' +
      rows.map(function (r) {
        return '<p class="pt-gloss-r"><b>' + esc(r[0]) + '</b> ' + esc(r[1]) + '</p>';
      }).join('') + '</div>';
  }
  function cutHTML(r, paid) {
    var p = prod();
    var n = r.poem ? r.poem.lines.length : 0;
    var restPoem = n > FREE_POEM ? n - FREE_POEM : 0;
    var restRead = Math.max(0, readCount(r.read) - FREE_READ);
    var what = (restPoem ? '남은 시 ' + restPoem + '행 · ' : '') +
      (restRead ? '풀이 ' + restRead + '줄 · ' : '') + '오늘 해 볼 한 가지';
    return '<div class="pt-cut" data-pt-lock>' +
      '<p class="pt-cut-k">' + LOCK_SVG + '여기까지가 무료로 보이는 두 줄이에요</p>' +
      '<p class="pt-cut-l">문 안쪽은 손님이 앉아야 열려요. 아래부터는 삯을 받아요.</p>' +
      '<button class="pt-cut-b" type="button" data-buy="' + PRODUCT + '">' +
        '<span class="pt-cut-t"><b>이어서 듣기</b><em>' + esc(what) + '</em></span>' +
        '<span class="pt-cut-w">' + S.won(p.price) + '원</span></button>' +
      '<p class="pt-cut-f">한 번 내면 끝이에요. 달마다 내는 게 아니에요.</p>' +
    '</div>';
  }
  function nextHTML(r, dream) {
    var o = esc(r.object);
    var dict = '<a href="#/dream/dict">꿈 소재 148가지 사전</a>';
    var other = dream
      ? '<a href="#/dream/heart">마음으로 짓기</a>'
      : '<a href="#/dream/dream">꿈으로 짓기</a>';
    return '<p class="pt-next">다음에 볼 것 — ' +
      (dream ? dict + '에서 「' + o + '」 찾아보기 · ' : '') + other + '</p>';
  }

  function resultHTML() {
    var r = state.result;
    if (!r) return '';
    var paid = paidOk();
    var dream = r.mode === 'dream';
    var poem = r.poem;
    var empty = !poem || !poem.lines || !poem.lines.length;
    var kick = '시인의 방 · 바드';
    var h1 = empty ? '그 꿈은 아직 노래가 안 됐어요' : poem.title;
    var stamp = empty ? todayStr()
      : todayStr() + ' · 시 ' + poem.lines.length + '행 · 풀이 ' + readCount(r.read) + '줄';

    var body = '<article class="alc-sheet pt-sheet' + (empty ? ' pt-empty' : '') + '">' +
      '<header class="alc-head">' +
        '<p class="alc-kicker">' + esc(kick) + '</p>' +
        '<h1 class="alc-h1">' + esc(h1) + '</h1>' +
        '<p class="alc-stamp">' + esc(stamp) + '</p>' +
      '</header>';

    if (empty) {
      var off = r && r.offTopic;
      body += '<p class="pt-nosce">' + (off
        ? '그 꿈은 바드가 노래하지 않아요. 죽음과 병, 임신과 소송, 돈 이야기는 다루지 않아요. 다른 꿈으로 들려주세요.'
        : '꿈에 나온 것을 하나만 더 적어 주세요. 시는 사물 하나에서 서요. 바드는 꿈에 있던 것만 노래로 옮겨요.') +
        '</p>' +
        '<p class="pt-src">바드 · 적어 준 글에서 사물을 찾지 못함</p>';
    } else {
      if (r.concl) body += '<p class="pt-concl">' + esc(r.concl) + '</p>';

      /* ④ 본문 ① — 시 */
      var showPoem = paid ? poem.lines.length : Math.min(FREE_POEM, poem.lines.length);
      body += '<section class="alc-block">' +
          '<h2 class="alc-bh">' + (dream ? '간밤의 꿈을 시로 옮기면' : '마음 한 줄을 시로 옮기면') +
            ' <span>시 ' + poem.lines.length + '행' + (paid ? '' : ' 가운데 셋') + '</span></h2>' +
          poemHTML(poem, showPoem) +
          '<p class="pt-src">시 · 바드가 지음 — ' + (dream ? '꿈에서 고른 ' : '적어 준 ') +
            '「' + esc(r.object) + '」 하나로</p>' +
        '</section>';

      /* ④ 본문 ② — 풀이 (무료는 정확히 두 문장) */
      var paras = readText(r.read, paid ? null : FREE_READ);
      if (paras.length) {
        body += '<section class="alc-block">' +
            '<h2 class="alc-bh">' + (dream ? '이 꿈이 남긴 말' : '이 마음이 남긴 말') +
              ' <span>풀이 ' + readCount(r.read) + '줄' + (paid ? '' : ' 가운데 둘') + '</span></h2>' +
            paras.map(function (p) { return '<p class="pt-read">' + esc(p) + '</p>'; }).join('') +
            '<p class="pt-src">풀이 · 바드가 씀 — 계산 없이, 적어 준 글에서 읽음</p>' +
          '</section>';
      }
    }

    /* 무료 — 결제 안내 / 유료 — 오늘 해 볼 한 가지 */
    if (!empty && !paid) body += cutHTML(r, paid);
    if (!empty && paid) {
      if (r.today) body += '<div class="opc pt-today">' +
        '<p class="opc-k">오늘 해 볼 한 가지</p>' +
        '<p class="opc-a">' + esc(r.today) + '</p></div>';
      body += '<p class="pt-done">삯은 받았어요. 이 시는 이제 여기 남아 있어요.</p>';
    }

    /* ⑥ 다음에 볼 것 → 용어 → 출처 */
    if (!empty) body += nextHTML(r, dream) + glossHTML(dream) +
      '<p class="pt-src pt-src-foot">시와 풀이는 바드가 씀 — 장면은 꿈 소재 148가지에서 고름</p>';

    body += '</article>' +
      '<div class="pt-foot">' +
        '<button class="pt-again2" type="button" data-pt-restart>다시 짓기</button>' +
        '<button class="pt-dict" type="button" data-axis="dream" data-sub="dict">꿈 소재 148가지 사전</button>' +
      '</div>';
    return body;
  }

  /* ── 붙이기 ────────────────────────────────────────────── */
  function wire(host) {
    document.title = '시인의 방 — 꿈과 마음으로 짓는 시 | 별빛 서재';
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
    /* 결제가 끝나면 flow 가 이 함수를 부릅니다 — 같은 자리에서 유료 본문으로 */
    var main = document.getElementById('main');
    if (main) main.__opUnlock = function () { if (state.result) paint(); };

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
        showErr('꿈 이야기를 적어 주세요. 한 줄이면 돼요.');
        var d = host.querySelector('[data-pt-dream]'); if (d) d.focus();
        return;
      }
      if (state.mode === 'heart' && !input.heart) {
        showErr('마음에 걸리는 일을 한 줄 적어 주세요.');
        var h = host.querySelector('[data-pt-heart]'); if (h) h.focus();
        return;
      }
      /* 마음 한 줄에서도 사물 칸에서도 낱말을 못 건지면 시가 서지 않습니다 */
      if (state.mode === 'heart' && !String(input.keys || '').trim() && !nounsIn(input.heart).length) {
        showErr('시의 사물이 될 낱말을 찾지 못했어요. 기억나는 사물 칸에 하나만 적어 주세요.');
        var kk = host.querySelector('[data-pt-keys]'); if (kk) kk.focus();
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
        if (!r || !r.ok) {
          /* 사물을 못 건진 꿈은 빈 화면 대신 바드의 대체 문구를 세웁니다 */
          if (r && (r.code === 'no_scene' || r.code === 'off_topic')) {
            state.result = { mode: state.mode, read: [], scenes: [], offTopic: r.code === 'off_topic' };
            paint(); scrollToOut(); return;
          }
          if (fail) fail.hidden = false;
          return;
        }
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
