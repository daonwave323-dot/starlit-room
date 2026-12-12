/* =========================================================
   별빛서재 · 시인의 방 — AI 시 생성 엣지펑션 (2026-12-08 · 풀이 모드 확장)
   ─────────────────────────────────────────────────────────────
   손님이 'AI에게 새로 짓게 하기'를 누르면 브라우저가 이 함수를 부릅니다.
   제미나이 키는 여기(환경변수 GEMINI_API_KEY)에만 있고, 브라우저로 나가지 않습니다.

   불르는 법
     POST /functions/v1/verse
     { "mode": "dream" | "heart", "name": "", "dream": "", "heart": "", "keys": "" }
     { "mode": "tarot3", "cards": [{ko, emblem, element, lines[4]} x 3], "question": "" }
     { "mode": "tarot",  "spread": "one" | "three", "cards": [{ko, kw, element, pos, rev, lines[4]}], "question": "" }
     { "mode": "oracle", "spread": "one" | "three", "cards": [{name, fam, famKo, scene}], "question": "" }
     { "mode": "astro",  "chart": {sun, moon, asc, strong, weak, pct[4], planets[], timeKnown}, "question": "", "focus": "" }
     { "mode": "alchemy", "alchemy": {pct[4], strong, weak, total, timeKnown, stage:{ko,en,hanja,plain}}, "question": "" }
     { "mode": "poet-comment", "sub": "dream" | "heart", "dream"|"heart"|"keys"|"name": "", "poem": {"title": "", "lines": [..]} }
   돌려주는 것
     200 { ok:true, source:"ai", poem:{title, lines:[...]}, today, prompt, ms, regen }
     200 { ok:true, source:"ai", mode:"tarot3", lines:[4], prompt, ms, regen }
     200 { ok:true, source:"ai", form:"reading", mode:"tarot|astro|oracle", text, cache:false, prompt, ms, regen }
     200 { ok:true, source:"ai", form:"comment", mode:"poet-comment", comment:{summary, scenes[3], mind, today}, cache:false, prompt, ms, regen }
     200 { ok:false, code:"no_input" | "bad_output" | "quota" | "upstream" | "config", message }
     405 잘못된 메서드 · 413 너무 긴 입력 · 400 잘못된 본문

   지키는 선
     · 뽑기·차트 계산·가격 잠금은 브라우저의 규칙 코드 몫입니다. 이 함수는 문장만 씁니다.
     · 풀이 모드는 이미 놓인 결과(카드·차트)를 재료로 받기만 하고, 새로 뽑거나 계산하지 않습니다.
     · 이 함수는 아무것도 저장하지 않습니다(캐시는 손님 기기 localStorage 몫).

   키를 넣는 곳 (배포 전 한 번)
     supabase secrets set GEMINI_API_KEY=...
   모델은 GEMINI_MODEL 로 바꿀 수 있습니다. 기본 gemini-3.5-flash-lite (무료 등급 하루 500건).
   ========================================================= */

import {
  buildPrompt,
  buildChatPrompt,
  buildRepairPrompt,
  parseChat,
  validateChat,
  toChatResult,
  parseComment,
  parsePoem,
  parseVerseReading,
  parseVerse4,
  toCommentResult,
  toResult,
  toReadingResult,
  toVerseResult,
  validateComment,
  validatePoem,
  validateVerseReading,
  PROMPT_VERSION,
  type ChartFacts,
  type AlchemyFacts,
  type Mode,
  type PoetInput,
  type ReadMode,
  type TarotCard,
  type ChatTurn,
} from "./prompt.ts";

const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const API = "https://generativelanguage.googleapis.com/v1beta/models";
const ORIGINS = [
  "https://daonwave323-dot.github.io",
  "http://localhost:8765",
  "http://127.0.0.1:8765",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
];
/* 시 — 4KB. 풀이(카드 여러 장·행성 열 개) — 6KB. 그 위는 받지 않습니다. */
const MAX_BODY = 4 * 1024;
const MAX_READ_BODY = 6 * 1024;
const MAX_BODY_HARD = 8 * 1024;

const LIMIT = { name: 20, dream: 600, heart: 200, keys: 120, question: 160, focus: 200 };

const READ_MODES: ReadMode[] = ["tarot", "astro", "oracle", "alchemy"];

/* 미라와 한마디 — 무료 세 마디, 삯을 낸 손님은 열두 마디. 서버가 셉니다. */
const CHAT_FREE = 3;
const CHAT_PAID = 12;
const CHAT_MSG_MAX = 120;

/* Deno(배포)와 node(로컬 검증)에서 같이 돌도록 환경변수를 이 한 곳에서만 읽습니다. */
function env(name: string): string {
  const g = globalThis as unknown as {
    Deno?: { env?: { get(k: string): string | undefined } };
    process?: { env?: Record<string, string | undefined> };
  };
  const fromDeno = g.Deno?.env?.get?.(name);
  if (fromDeno) return fromDeno;
  return g.process?.env?.[name] || "";
}

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "";
  const allow = ORIGINS.indexOf(origin) >= 0 ? origin : ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body: unknown, status: number, req: Request): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(req), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function pick(input: Record<string, unknown>, key: keyof typeof LIMIT): string {
  const raw = String((input as Record<string, string>)[key] || "").trim();
  return raw.slice(0, LIMIT[key]);
}

function num(v: unknown): number | undefined {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : undefined;
}

/* poet-comment — 손님이 방금 받은 시(제목·행)를 그대로 받습니다. 20행·120자에서 자릅니다. */
function pickPoem(body: Record<string, unknown>): { title: string; lines: string[] } {
  const raw = (body.poem || {}) as Record<string, unknown>;
  const lines = (Array.isArray(raw.lines) ? raw.lines : [])
    .slice(0, 20)
    .map((l) => String(l || "").trim().slice(0, 120))
    .filter(Boolean);
  return { title: String(raw.title || "").trim().slice(0, 40), lines };
}

/* 카드 — tarot3(표지·시), tarot(한 줄 뜻·자리·방향), oracle(이름·계열·그림)을 함께 받습니다. */
function pickCards(body: Record<string, unknown>): TarotCard[] {
  const raw = Array.isArray(body.cards) ? body.cards : [];
  return raw.slice(0, 3).map((item) => {
    const c = (item || {}) as Record<string, unknown>;
    const card: TarotCard = {
      ko: String(c.ko || "").trim().slice(0, 20),
      emblem: String(c.emblem || "").trim().slice(0, 20),
      element: String(c.element || "").trim().slice(0, 4),
      lines: (Array.isArray(c.lines) ? c.lines : [])
        .slice(0, 4)
        .map((l) => String(l || "").trim().slice(0, 80)),
    };
    if (c.kw !== undefined) card.kw = String(c.kw || "").trim().slice(0, 40);
    if (c.pos !== undefined) card.pos = String(c.pos || "").trim().slice(0, 10);
    if (c.rev !== undefined) card.rev = !!c.rev;
    if (c.name !== undefined) card.name = String(c.name || "").trim().slice(0, 20);
    if (c.fam !== undefined) card.fam = String(c.fam || "").trim().slice(0, 8);
    if (c.famKo !== undefined) card.famKo = String(c.famKo || "").trim().slice(0, 20);
    if (c.scene !== undefined) card.scene = String(c.scene || "").trim().slice(0, 120);
    return card;
  });
}

/* 출생 차트 — 브라우저가 계산해 낸 값만 받습니다(생년월일·출생시간은 받지 않습니다). */
function pickChart(body: Record<string, unknown>): ChartFacts | undefined {
  const c = body.chart;
  if (!c || typeof c !== "object") return undefined;
  const src = c as Record<string, unknown>;
  const fact = (v: unknown) => {
    if (!v || typeof v !== "object") return undefined;
    const f = v as Record<string, unknown>;
    return {
      ko: String(f.ko || "").trim().slice(0, 8),
      sign: String(f.sign || "").trim().slice(0, 16),
      signKo: String(f.signKo || "").trim().slice(0, 12),
      deg: num(f.deg),
      house: Number.isFinite(Number(f.house)) && Number(f.house) > 0 ? Number(f.house) : null,
      retro: !!f.retro,
    };
  };
  const pct = Array.isArray(src.pct) ? src.pct.slice(0, 4).map((n) => num(n) ?? 0) : undefined;
  return {
    sun: fact(src.sun),
    moon: fact(src.moon),
    asc: fact(src.asc) || null,
    strong: String(src.strong || "").trim().slice(0, 4),
    weak: String(src.weak || "").trim().slice(0, 4),
    pct,
    planets: (Array.isArray(src.planets) ? src.planets : []).slice(0, 10).map(fact).filter(Boolean) as ChartFacts["planets"],
    timeKnown: !!src.timeKnown,
  };
}

/* alchemy — 브라우저가 센 사원소 비율과 대작업 단계 (2026-12-13)
   서버는 다시 세지 않습니다. 온 값만 시의 재료로 씁니다. */
function pickAlchemy(body: Record<string, unknown>): AlchemyFacts | undefined {
  const a = body.alchemy;
  if (!a || typeof a !== "object") return undefined;
  const src = a as Record<string, unknown>;
  const pct = Array.isArray(src.pct) ? src.pct.slice(0, 4).map((n) => num(n) ?? 0) : undefined;
  if (!pct || pct.length < 4) return undefined;
  const raw = (src.stage && typeof src.stage === "object") ? src.stage as Record<string, unknown> : {};
  const cl = (v: unknown, n: number) => String(v || "").trim().slice(0, n);
  return {
    pct,
    strong: cl(src.strong, 4),
    weak: cl(src.weak, 4),
    total: Number.isFinite(Number(src.total)) ? Number(src.total) : undefined,
    timeKnown: src.timeKnown === undefined ? undefined : !!src.timeKnown,
    stage: { ko: cl(raw.ko, 12), en: cl(raw.en, 20), hanja: cl(raw.hanja, 8), plain: cl(raw.plain, 160) },
  };
}

async function askGemini(
  prompt: string,
  key: string,
  opts: { maxOutputTokens?: number; temperature?: number } = {},
): Promise<{ text: string; status: number; detail?: string }> {
  const model = env("GEMINI_MODEL") || DEFAULT_MODEL;
  const url = `${API}/${model}:generateContent?key=${encodeURIComponent(key)}`;
  const body = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: opts.temperature ?? 1.05,
      topP: 0.95,
      maxOutputTokens: opts.maxOutputTokens ?? 1200,
      candidateCount: 1,
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" },
    ],
  };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null) as Record<string, unknown> | null;
  if (!res.ok) {
    const err = (data?.error || {}) as { status?: string; message?: string };
    return { text: "", status: res.status, detail: `${err.status || res.status}: ${(err.message || "").slice(0, 200)}` };
  }
  const cand = ((data?.candidates as Array<Record<string, unknown>>) || [])[0] || {};
  const parts = ((cand.content as { parts?: Array<{ text?: string }> })?.parts) || [];
  const text = parts.map((p) => p.text || "").join("").trim();
  const finish = String(cand.finishReason || "");
  if (!text) return { text: "", status: 502, detail: `empty candidate (finishReason=${finish || "none"})` };
  return { text, status: 200 };
}

const hardCount = (list: { level?: string }[]) => list.filter((v) => v.level !== "soft").length;

/* ── 시 생성 (기존 모드 — 동작을 바꾸지 않습니다) ─────────── */
async function handlePoem(mode: Mode, body: Record<string, unknown>, req: Request, key: string): Promise<Response> {
  const tarot = mode === "tarot3";
  const input: PoetInput = {
    name: pick(body, "name"),
    dream: pick(body, "dream"),
    heart: pick(body, "heart"),
    keys: pick(body, "keys"),
  };
  const cards = tarot ? pickCards(body) : undefined;
  if (tarot) {
    input.cards = cards;
    input.question = pick(body, "question");
  }
  const cardsOk = !!cards && cards.length === 3 && cards.every((c) => !!(c.ko && c.emblem));
  if (tarot && !cardsOk) {
    return json({ ok: false, code: "no_input", message: "카드 세 장(이름·표지)이 오지 않았다." }, 200, req);
  }
  const given = mode === "dream" ? input.dream : mode === "heart" ? input.heart : "tarot3";
  if (!given) {
    return json({ ok: false, code: "no_input", message: mode === "dream" ? "꿈 이야기가 비어 있다." : "마음 한 줄이 비어 있다." }, 200, req);
  }

  /* tarot3 는 제목·오늘 할 일 없이 네 행만, 나머지는 12~15행 + 제목 + 오늘 할 일 */
  const parse = tarot ? parseVerse4 : parsePoem;
  const check = (p: ReturnType<typeof parsePoem>) => tarot
    ? validatePoem(p, input, { minLines: 4, maxLines: 4, needTitle: false, needToday: false, line3Distinct: true, wantPolite: false })
    : validatePoem(p, input, { wantPolite: true });

  const started = Date.now();
  const first = await askGemini(buildPrompt(mode, input), key);

  if (first.status === 429) {
    return json({
      ok: false, code: "quota",
      message: "오늘 바드가 지을 수 있는 시가 다 떨어졌어요. 내일 다시 와 주세요.",
      prompt: PROMPT_VERSION,
    }, 200, req);
  }
  if (first.status !== 200) {
    return json({
      ok: false, code: "upstream",
      message: "바드가 지금 목이 쉬었어요. 잠시 뒤 다시 불러 주세요.",
      detail: first.detail,
    }, 200, req);
  }

  let poem = parse(first.text);
  let violations = check(poem);
  /* 첫 번째가 왜 다시 짓게 했는지 — tarot3 계측용으로만 돌려줍니다 */
  const firstViolations = violations;
  let regen = false;

  if (hardCount(violations)) {
    /* 한 번만 다시 짓는다 — 어긴 규칙을 붙여서 */
    regen = true;
    const repairPrompt = buildPrompt(mode, input) + "\n\n" + buildRepairPrompt(violations, mode);
    const second = await askGemini(repairPrompt, key);
    if (second.status === 429) {
      return json({ ok: false, code: "quota", message: "오늘 바드가 지을 수 있는 시가 다 떨어졌어요. 내일 다시 와 주세요.", prompt: PROMPT_VERSION }, 200, req);
    }
    if (second.status === 200) {
      const alt = parse(second.text);
      const altViolations = check(alt);
      /* 두 번째가 덜 어겼으면 두 번째를 쓴다 */
      if (alt && hardCount(altViolations) <= hardCount(violations)) {
        poem = alt; violations = altViolations;
      }
    }
  }

  if (!poem || !poem.lines.length) {
    return json({ ok: false, code: "bad_output", message: "시가 서지 않았다. 적어 둔 글은 그대로 있다." }, 200, req);
  }

  const extra = {
    ms: Date.now() - started,
    regen,
    violations: violations.map((v) => `${v.rule}: ${v.detail}`),
    ...(tarot ? { firstViolations: firstViolations.map((v) => `${v.rule}: ${v.detail}`) } : {}),
  };
  return json(tarot ? toVerseResult(poem, extra) : toResult(poem, mode, extra), 200, req);
}

/* ── 해설 생성 (poet-comment) ────────────────────────────────
   이미 지어 놓은 시(제목·행) 위에 얹는 네 칸만 씁니다. 시를 다시 짓지 않고,
   결제 여부도 여기서 판단하지 않습니다(잠금은 브라우저 몫). */
async function handleComment(body: Record<string, unknown>, req: Request, key: string): Promise<Response> {
  const input: PoetInput = {
    name: pick(body, "name"),
    dream: pick(body, "dream"),
    heart: pick(body, "heart"),
    keys: pick(body, "keys"),
    sub: body.sub === "dream" ? "dream" : "heart",
    poem: pickPoem(body),
  };
  if (!input.poem || input.poem.lines.length < 3) {
    return json({ ok: false, code: "no_input", message: "해설할 시가 오지 않았다." }, 200, req);
  }

  const started = Date.now();
  const first = await askGemini(buildPrompt("poet-comment", input), key, { maxOutputTokens: 1400 });

  if (first.status === 429) {
    return json({
      ok: false, code: "quota",
      message: "오늘 바드가 읽어 줄 수 있는 해설이 다 떨어졌어요. 내일 다시 와 주세요.",
      prompt: PROMPT_VERSION,
    }, 200, req);
  }
  if (first.status !== 200) {
    return json({
      ok: false, code: "upstream",
      message: "바드가 지금 목이 쉬었어요. 잠시 뒤 다시 불러 주세요.",
      detail: first.detail,
    }, 200, req);
  }

  let comment = parseComment(first.text);
  let violations = validateComment(comment, input);
  const firstViolations = violations;
  let regen = false;

  if (hardCount(violations)) {
    /* 한 번만 다시 쓴다 — 어긴 규칙을 붙여서 */
    regen = true;
    const repairPrompt = buildPrompt("poet-comment", input) + "\n\n" + buildRepairPrompt(violations, "poet-comment");
    const second = await askGemini(repairPrompt, key, { maxOutputTokens: 1400 });
    if (second.status === 429) {
      return json({ ok: false, code: "quota", message: "오늘 바드가 읽어 줄 수 있는 해설이 다 떨어졌어요. 내일 다시 와 주세요.", prompt: PROMPT_VERSION }, 200, req);
    }
    if (second.status === 200) {
      const alt = parseComment(second.text);
      const altViolations = validateComment(alt, input);
      if (alt && hardCount(altViolations) <= hardCount(violations)) {
        comment = alt; violations = altViolations;
      }
    }
  }

  if (!comment || !comment.summary || !comment.mind) {
    return json({ ok: false, code: "bad_output", message: "해설이 서지 않았다. 놓인 시는 그대로 있다." }, 200, req);
  }

  return json(toCommentResult(comment, {
    ms: Date.now() - started,
    regen,
    violations: violations.map((v) => `${v.rule}: ${v.detail}`),
    firstViolations: firstViolations.map((v) => `${v.rule}: ${v.detail}`),
  }), 200, req);
}

/* ── 신탁시 생성 (tarot · astro · oracle) ─────────────────────
   이미 놓인 결과(카드·차트) 위에 사행시 한 편과 짧은 해설을 얹습니다.
   뽑기·계산·가격은 여기서 하지 않습니다. */
async function handleReading(mode: ReadMode, body: Record<string, unknown>, req: Request, key: string): Promise<Response> {
  const spread = body.spread === "three" ? "three" : "one";
  const input: PoetInput = {
    name: pick(body, "name"),
    question: pick(body, "question"),
    spread,
  };

  if (mode === "astro") {
    const chart = pickChart(body);
    const ok = !!(chart && chart.sun && chart.sun.signKo && chart.moon && chart.moon.signKo);
    if (!ok) {
      return json({ ok: false, code: "no_input", message: "계산된 차트(태양·달)가 오지 않았다." }, 200, req);
    }
    input.chart = chart;
    input.focus = pick(body, "focus");
  } else if (mode === "alchemy") {
    const alchemy = pickAlchemy(body);
    if (!alchemy) {
      return json({ ok: false, code: "no_input", message: "계산된 사원소와 단계가 오지 않았다." }, 200, req);
    }
    input.alchemy = alchemy;
  } else {
    const cards = pickCards(body);
    const want = spread === "three" ? 3 : 1;
    const ref = mode === "oracle" ? (c: TarotCard) => String(c.name || c.ko || "").trim() : (c: TarotCard) => String(c.ko || "").trim();
    const ok = cards.length === want && cards.every((c) => !!ref(c));
    if (!ok) {
      return json({
        ok: false, code: "no_input",
        message: mode === "oracle" ? `오라클 카드 ${want}장(이름)이 오지 않았다.` : `카드 ${want}장(이름)이 오지 않았다.`,
      }, 200, req);
    }
    input.cards = cards;
  }

  const started = Date.now();
  const opts = { maxOutputTokens: 900, temperature: 0.95 };
  const first = await askGemini(buildPrompt(mode, input), key, opts);

  if (first.status === 429) {
    return json({
      ok: false, code: "quota",
      message: "오늘 풀이를 받을 수 있는 몫이 다 떨어졌어요. 내일 다시 와 주세요.",
      prompt: PROMPT_VERSION,
    }, 200, req);
  }
  if (first.status !== 200) {
    return json({
      ok: false, code: "upstream",
      message: "지금은 풀이가 오지 않는다. 화면의 풀이는 그대로 있다.",
      detail: first.detail,
      prompt: PROMPT_VERSION,
    }, 200, req);
  }

  let verse = parseVerseReading(first.text);
  let violations = validateVerseReading(verse, mode, input);
  const firstViolations = violations;
  let regen = false;

  if (hardCount(violations)) {
    regen = true;
    const repairPrompt = buildPrompt(mode, input) + "\n\n" + buildRepairPrompt(violations, mode);
    const second = await askGemini(repairPrompt, key, opts);
    if (second.status === 429) {
      return json({ ok: false, code: "quota", message: "오늘 풀이를 받을 수 있는 몫이 다 떨어졌어요. 내일 다시 와 주세요.", prompt: PROMPT_VERSION }, 200, req);
    }
    if (second.status === 200) {
      const alt = parseVerseReading(second.text);
      const altViolations = validateVerseReading(alt, mode, input);
      if (alt && hardCount(altViolations) <= hardCount(violations)) {
        verse = alt; violations = altViolations;
      }
    }
  }

  if (!verse || !verse.lines.length || !verse.read) {
    return json({ ok: false, code: "bad_output", message: "시가 서지 않았다. 화면의 시와 풀이는 그대로 있다." }, 200, req);
  }

  return json(toReadingResult(verse, mode, {
    ms: Date.now() - started,
    regen,
    violations: violations.map((v) => `${v.rule}: ${v.detail}`),
    firstViolations: firstViolations.map((v) => `${v.rule}: ${v.detail}`),
  }), 200, req);
}


/* ── 미라와 한마디 (tarot-chat · 2026-12-11) ─────────────────────
   손님이 보낸 대화 전체를 받아, 사용자 마디 수를 서버에서 다시 셉니다.
   화면 코드가 막아도 서버가 한 번 더 자릅니다(무료 3 · 유료 12).
   길이도 여기서 자릅니다 — 한 마디 120자, 답 120~160자, 세 문장. */
function pickHistory(body: Record<string, unknown>): ChatTurn[] {
  const raw = Array.isArray(body.history) ? body.history : [];
  return raw.slice(-40).map((item) => {
    const m = (item || {}) as Record<string, unknown>;
    const role = m.role === "mira" ? "mira" : "user";
    return { role, text: String(m.text || "").trim().slice(0, CHAT_MSG_MAX) } as ChatTurn;
  }).filter((m) => !!m.text);
}

async function handleChat(body: Record<string, unknown>, req: Request, key: string): Promise<Response> {
  const paid = !!body.paid;
  const cap = paid ? CHAT_PAID : CHAT_FREE;
  const all = pickHistory(body);
  /* 마디 수는 보낸 대화 전체에서 셉니다. 프롬프트에는 마지막 열 마디만 넣습니다. */
  const turns = all.filter((m) => m.role === "user").length;
  const history = all.slice(-10);
  if (!turns) return json({ ok: false, code: "no_input", message: "한 줄이 비어 있다." }, 200, req);
  if (turns > cap) {
    return json({
      ok: false, code: "turns",
      message: paid ? "오늘은 여기까지다." : "무료로 받는 말은 세 마디까지다.",
      free: !paid, turns,
    }, 200, req);
  }

  const cards = pickCards(body);
  const card = cards[0];
  if (!card || !card.ko) {
    return json({ ok: false, code: "no_input", message: "놓인 카드가 오지 않았다." }, 200, req);
  }
  const input = {
    cards,
    read: (Array.isArray(body.read) ? body.read : []).slice(0, 3).map((x) => String(x || "").trim().slice(0, 80)),
    question: pick(body, "question"),
    history,
  };

  const started = Date.now();
  const opts = { maxOutputTokens: 260, temperature: 0.95 };
  const first = await askGemini(buildChatPrompt(input), key, opts);

  if (first.status === 429) {
    return json({ ok: false, code: "quota", message: "오늘 미라가 받아 줄 수 있는 말이 다 떨어졌다." }, 200, req);
  }
  if (first.status !== 200) {
    return json({ ok: false, code: "upstream", message: "미라가 지금 말이 없다.", detail: first.detail }, 200, req);
  }

  let reply = parseChat(first.text);
  let violations = validateChat(reply, input);
  let regen = false;

  if (hardCount(violations)) {
    /* 한 번만 다시 쓴다 — 어긴 규칙을 붙여서 */
    regen = true;
    const second = await askGemini(buildChatPrompt(input) + "\n\n" + buildRepairPrompt(violations, "tarot-chat"), key, opts);
    if (second.status === 200) {
      const alt = parseChat(second.text);
      const altV = validateChat(alt, input);
      if(hardCount(altV) <= hardCount(violations)) { reply = alt; violations = altV; }
    }
  }

  /* 두 번째도 걸리면 걸린 문장만 빼고 내보낸다. 남는 게 없으면 화면이 대체 문구를 놓는다. */
  if (hardCount(violations)) {
    const sent = reply.split(/(?<=[.!?。])\s+/).map((x) => x.trim()).filter(Boolean);
    const kept = sent.filter((sn) => sn.replace(/[.!?。]/g, '').trim().length >= 4 && !hardCount(validateChat(sn, input)));
    reply = kept.slice(0, 3).join(" ").trim();
    if (!reply) {
      return json({
        ok: false, code: "bad_output",
        message: "카드가 말을 아낀다. 위의 풀이는 그대로 있다.",
        violations: violations.map((v) => `${v.rule}: ${v.detail}`),
        prompt: PROMPT_VERSION,
      }, 200, req);
    }
  }

  return json(toChatResult(reply, {
    turns, free: !paid, freeLeft: paid ? Math.max(0, CHAT_PAID - turns) : Math.max(0, CHAT_FREE - turns),
    ms: Date.now() - started, regen,
    violations: violations.map((v) => `${v.rule}: ${v.detail}`),
  }), 200, req);
}

async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json({ ok: false, code: "method", message: "POST 만 받는다." }, 405, req);

  const key = env("GEMINI_API_KEY");
  if (!key) return json({ ok: false, code: "config", message: "서버에 시인의 키가 없다." }, 500, req);

  const raw = await req.text();
  if (raw.length > MAX_BODY_HARD) return json({ ok: false, code: "too_long", message: "적은 글이 너무 길다." }, 413, req);

  let body: Record<string, unknown> = {};
  try { body = JSON.parse(raw || "{}"); } catch {
    return json({ ok: false, code: "bad_body", message: "본문을 읽지 못했다." }, 400, req);
  }

  const readMode = READ_MODES.indexOf(body.mode as ReadMode) >= 0 ? body.mode as ReadMode : null;
  /* 해설은 꿈 글과 시 전문을 함께 받으므로 풀이와 같은 6KB를 씁니다. */
  const budget = readMode || body.mode === "poet-comment" ? MAX_READ_BODY : MAX_BODY;
  if (raw.length > budget) return json({ ok: false, code: "too_long", message: "적은 글이 너무 길다." }, 413, req);

  if (body.mode === "tarot-chat") return handleChat(body, req, key);
  if (readMode) return handleReading(readMode, body, req, key);
  if (body.mode === "poet-comment") return handleComment(body, req, key);

  const tarot = body.mode === "tarot3";
  const mode: Mode = tarot ? "tarot3" : body.mode === "dream" ? "dream" : "heart";
  return handlePoem(mode, body, req, key);
}

/* Deno(엣지펑션)에서는 바로 서고, node 로컬 검증에서는 부르는 쪽이 handle 을 씁니다. */
const g = globalThis as unknown as { Deno?: { serve?: (h: (r: Request) => Promise<Response>) => unknown } };
if (g.Deno?.serve) g.Deno.serve(handle);

export { handle };
