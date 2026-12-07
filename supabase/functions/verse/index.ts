/* =========================================================
   별빛서재 · 시인의 방 — AI 시 생성 엣지펑션 (2026-12-08)
   ─────────────────────────────────────────────────────────────
   손님이 'AI에게 새로 짓게 하기'를 누르면 브라우저가 이 함수를 부릅니다.
   제미나이 키는 여기(환경변수 GEMINI_API_KEY)에만 있고, 브라우저로 나가지 않습니다.

   불르는 법
     POST /functions/v1/verse
     { "mode": "dream" | "heart", "name": "", "dream": "", "heart": "", "keys": "" }
     { "mode": "tarot3", "cards": [{ko, emblem, element, lines[4]} x 3], "question": "" }
   돌려주는 것
     200 { ok:true, source:"ai", poem:{title, lines:[...]}, today, prompt, ms, regen }
     200 { ok:true, source:"ai", mode:"tarot3", lines:[4], prompt, ms, regen }
     200 { ok:false, code:"no_input" | "bad_output" | "quota" | "upstream" | "config", message }
     405 잘못된 메서드 · 413 너무 긴 입력 · 400 잘못된 본문

   키를 넣는 곳 (배포 전 한 번)
     supabase secrets set GEMINI_API_KEY=...
   모델은 GEMINI_MODEL 로 바꿀 수 있습니다. 기본 gemini-3.5-flash-lite (무료 등급 하루 500건).
   ========================================================= */

import {
  buildPrompt,
  buildRepairPrompt,
  parsePoem,
  parseVerse4,
  toResult,
  toVerseResult,
  validatePoem,
  PROMPT_VERSION,
  type Mode,
  type PoetInput,
  type TarotCard,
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
const MAX_BODY = 4 * 1024;

const LIMIT = { name: 20, dream: 600, heart: 200, keys: 120, question: 160 };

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

/* tarot3 — 카드 세 장만 받습니다. 긴 글은 자르고, 모자라면 부르는 쪽에서 no_input 으로 답합니다. */
function pickCards(body: Record<string, unknown>): TarotCard[] {
  const raw = Array.isArray(body.cards) ? body.cards : [];
  return raw.slice(0, 3).map((item) => {
    const c = (item || {}) as Record<string, unknown>;
    return {
      ko: String(c.ko || "").trim().slice(0, 20),
      emblem: String(c.emblem || "").trim().slice(0, 20),
      element: String(c.element || "").trim().slice(0, 4),
      lines: (Array.isArray(c.lines) ? c.lines : [])
        .slice(0, 4)
        .map((l) => String(l || "").trim().slice(0, 80)),
    };
  });
}

async function askGemini(prompt: string, key: string): Promise<{ text: string; status: number; detail?: string }> {
  const model = env("GEMINI_MODEL") || DEFAULT_MODEL;
  const url = `${API}/${model}:generateContent?key=${encodeURIComponent(key)}`;
  const body = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 1.05,
      topP: 0.95,
      maxOutputTokens: 1200,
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

async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json({ ok: false, code: "method", message: "POST 만 받는다." }, 405, req);

  const key = env("GEMINI_API_KEY");
  if (!key) return json({ ok: false, code: "config", message: "서버에 시인의 키가 없다." }, 500, req);

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ ok: false, code: "too_long", message: "적은 글이 너무 길다." }, 413, req);

  let body: Record<string, unknown> = {};
  try { body = JSON.parse(raw || "{}"); } catch {
    return json({ ok: false, code: "bad_body", message: "본문을 읽지 못했다." }, 400, req);
  }

  const tarot = body.mode === "tarot3";
  const mode: Mode = tarot ? "tarot3" : body.mode === "dream" ? "dream" : "heart";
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
    ? validatePoem(p, input, { minLines: 4, maxLines: 4, needTitle: false, needToday: false, line3Distinct: true })
    : validatePoem(p, input);

  const started = Date.now();
  const first = await askGemini(buildPrompt(mode, input), key);

  if (first.status === 429) {
    return json({
      ok: false, code: "quota",
      message: "오늘 바드가 지을 수 있는 시가 다 떨어졌다. 내일 다시 오너라.",
      prompt: PROMPT_VERSION,
    }, 200, req);
  }
  if (first.status !== 200) {
    return json({
      ok: false, code: "upstream",
      message: "바드가 지금 목이 쉬었다. 잠시 뒤 다시 불러라.",
      detail: first.detail,
    }, 200, req);
  }

  let poem = parse(first.text);
  let violations = check(poem);
  /* 첫 번째가 왜 다시 짓게 했는지 — tarot3 계측용으로만 돌려줍니다 */
  const firstViolations = violations;
  const hardCount = (list: { level?: string }[]) => list.filter((v) => v.level !== "soft").length;
  let regen = false;

  if (hardCount(violations)) {
    /* 한 번만 다시 짓는다 — 어긴 규칙을 붙여서 */
    regen = true;
    const repairPrompt = buildPrompt(mode, input) + "\n\n" + buildRepairPrompt(violations, mode);
    const second = await askGemini(repairPrompt, key);
    if (second.status === 429) {
      return json({ ok: false, code: "quota", message: "오늘 바드가 지을 수 있는 시가 다 떨어졌다. 내일 다시 오너라.", prompt: PROMPT_VERSION }, 200, req);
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

/* Deno(엣지펑션)에서는 바로 서고, node 로컬 검증에서는 부르는 쪽이 handle 을 씁니다. */
const g = globalThis as unknown as { Deno?: { serve?: (h: (r: Request) => Promise<Response>) => unknown } };
if (g.Deno?.serve) g.Deno.serve(handle);

export { handle };
