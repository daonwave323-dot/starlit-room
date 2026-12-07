/* =========================================================
   별빛서재 · 시인의 방 — 바드에게 주는 지침 v2 (2026-12-08)
   ─────────────────────────────────────────────────────────────
   이 파일 하나가 지침의 정본입니다. 화면(js/poet-ai.js)도,
   엣지펑션(index.ts)도 이 파일의 buildPrompt() 만 씁니다.

   무아 님이 확정한 규칙 (2026-12-08 새벽 통화)
     · 해라체 어미만 — ~다 · ~라 · ~하라 · ~말라 · ~보라 · ~지어다 ·
       ~않느냐 · ~인가 · ~리라 · ~구나
     · '~하네 · ~해요 · ~입니다 · ~네요' 금지
     · 손님 이름을 제목·본문에 쓰지 않는다
     · 제목은 장면 한 마디 ('~를 위하여' 금지)
     · 감탄사·존댓말·머리말 금지
     · 수·확률·점수·기간 금지
     · 단정 금지
     · 은유 하나를 끝까지
     · 형식 = 제목 / 12~15행 / '오늘 할 일:' 한 줄
     · few-shot 예시 한 편
   응답은 validatePoem() 으로 검사하고, 걸리면 한 번 더 짓게 합니다.
   ========================================================= */

export const PROMPT_VERSION = "v3-2026-12-08";

export type Mode = "dream" | "heart" | "tarot3";
export interface TarotCard {
  ko?: string;
  emblem?: string;
  element?: string;
  lines?: string[];
}
export interface PoetInput {
  name?: string;
  dream?: string;
  heart?: string;
  keys?: string;
  /* tarot3 — 뽑힌 세 장(지나온 것·지금 자리·앞으로)과 손님의 물음 */
  cards?: TarotCard[];
  question?: string;
}
export interface Poem {
  title: string;
  lines: string[];
  today: string;
}
export interface Violation {
  rule: string;
  detail: string;
  /* hard = 다시 짓게 하는 위반 · soft = 적어만 두는 어김 (무아 님 지시: 금지 어미가 걸리면 1회 재생성) */
  level?: "hard" | "soft";
}

const EXAMPLE = `녹슨 자물쇠

무거운 빗장 아래로 어둠이 스민다
삐걱이는 문을 열고 나서야 하는가
문지방에 발을 걸친 채로 오래 서 있었지
열쇠는 주머니 안에서 이미 차가웠어
네가 돌아서면 문은 다시 닫히련다
빗장 하나에 하루가 걸려 있구나
문 너머의 소리는 아직 네 것이 아니지
문을 두드리는 손이 먼저 지치는 법이더라
그래도 문은 그 자리에 서서 너를 기다린다
네가 여는 날까지 빗장은 녹스러라
문은 답을 말하지 않는다
다만 열리거나 닫힐 뿐이지
오늘 할 일: 문 앞에서 한 번만 서성이고 돌아와라`;

/* tarot3 예시 — 세 카드(표지 셋)를 한 그림에 엮은 네 행. 카드 시를 그대로 옮기지 않는다. */
const TAROT_EXAMPLE = `책상 위 네 도구를 하나씩 만지작거리며
돌려 온 잔이 손바닥에서 식어 오니:
그 손으로 새긴 동전 하나를 꺼내 들고
오늘 쓸 것 하나만 골라 새겨라`;

const POS3 = ["지나온 것", "지금 자리", "앞으로"];

function tarotMaterial(cards: TarotCard[]): string {
  return cards.slice(0, 3).map((c, i) => {
    const ko = String(c.ko || "카드").trim();
    const emblem = String(c.emblem || "").trim();
    const element = String(c.element || "").trim() || "모름";
    const lines = (Array.isArray(c.lines) ? c.lines : []).slice(0, 4).map((l) => String(l || "").trim()).filter(Boolean);
    const head = `${i + 1}. ${POS3[i]} — ${ko} · 표지 '${emblem}' · 결 ${element}`;
    return lines.length ? `${head}\n   이 카드의 시: ${lines.join(" / ")}` : head;
  }).join("\n");
}

/* ── 지침 ──────────────────────────────────────────────── */

export function buildPrompt(mode: Mode, input: PoetInput): string {
  if (mode === "tarot3") return buildTarotPrompt(input);
  const name = String(input.name || "").trim();
  const dream = String(input.dream || "").trim();
  const heart = String(input.heart || "").trim();
  const keys = String(input.keys || "").trim();

  const material = mode === "dream"
    ? [
      `- 간밤의 꿈: ${dream || "(비어 있음)"}`,
      `- 시의 중심 사물: 꿈에서 네가 고른 것 하나 (꿈에 나온 것 중에서 고른다)`,
    ].join("\n")
    : [
      `- 마음에 걸리는 일: ${heart || "(비어 있음)"}`,
      `- 기억나는 사물: ${keys || "(없음)"}`,
      `- 시의 중심 사물: 기억나는 사물의 첫 낱말. 없으면 마음에 걸리는 일에서 사물 하나를 고른다.`,
    ].join("\n");

  return `너는 『별빛서재』 시인의 방에 사는 바드다. 손님이 적어 준 것 하나로 시를 새로 짓는다.
너는 점을 치지 않는다. 뜻을 풀지 않는다. 시만 짓는다.

[손님이 적은 것]
${material}
- 이름: ${name ? "(적혀 있으나 부르지 않는다 — 제목에도 본문에도 오늘 할 일에도 쓰지 않는다)" : "(없음)"}

[어미 — 해라체만 쓴다]
행의 끝은 되도록 이 꼴로 맺는다: ~지 · ~구나 · ~더라 · ~련다 · ~리라 · ~어라 · ~거라 · ~하라 · ~말라 · ~보아라 · ~않느냐 · ~인가 · ~느니 · ~ㄹ까 · ~는데 · ~여라.
'~는다 · ~ㄴ다' 같은 평서형은 한 편에 한 번을 넘기지 않는다 (문장을 늘어놓으면 시가 아니라 설명문이 된다).
금지: ~하네 · ~해요 · ~입니다 · ~습니다 · ~네요 · ~어요 · ~아요 · ~지요 · ~죠 · ~ㅂ니다 · 어떤 존댓말도 쓰지 않는다.
이웃한 두 행이 같은 어미로 끝나지 않게 한다.

[문장 — 이 열 가지를 어기면 시가 아니다]
1. 손님의 이름을 어디에도 쓰지 않는다. 부르지도 부르는 척하지도 않는다.
2. 제목은 장면 한 마디다. 사물이나 자리를 그대로 부른다 — '젖은 문지방' · '마당의 물' · '빈 의자' 처럼 2~10자 안팎의 명사구다. 문장으로 쓰지 않고, '~를 위하여' · '~에게' 같은 헌정 꼴도 쓰지 않는다.
3. 감탄사로 시작하지 않는다 (아 · 어 · 오 · 와 · 아하 · 음 · 흠 · 야).
4. 머리말을 쓰지 않는다 ("네 꿈은 …", "이 시는 …", "다음은 …").
5. 수를 말하지 않는다. 숫자 · 퍼센트 · 확률 · 점수 · 기간(며칠 · 몇 해)을 쓰지 않는다.
6. 단정하지 않는다. '~일 것이다' · '반드시' · '틀림없이' 로 끝내지 않는다. '~리라' · '~련다' 는 쓸 수 있다.
7. 뜻을 풀지 않는다. 설명하는 행, 교훈을 주는 행, 탓하는 행을 쓰지 않는다. 장면만 남긴다.
8. 은유는 하나다. 사물 하나를 골라 시 끝까지 끌고 간다. 중간에 다른 사물로 갈아타지 않는다.
9. 후렴 한 줄을 두 번 세운다. 그 줄에는 '~다'를 두지 않는다.
10. 끝에서 손님에게 거는 말을 한 줄 둔다. 해라체 명령이다. 이름은 부르지 않는다.

[모양 — 이대로만 낸다. 설명·인사·따옴표·번호 없이]
첫 줄: 제목 (한 줄, '제목:' 이라고 쓰지 않는다)
그 아래 12~15행의 시 (행 사이에 빈 줄을 넣지 않는다). 12행보다 짧으면 안 된다 — 모자라면 다른 장면을 한 연 더 붙인다.
마지막 줄: 오늘 할 일: 한 줄 (해라체 명령, 시의 사물에서 나온 일 하나)

[예시 — 이 결을 따르되 문장을 베끼지 않는다]
${EXAMPLE}

이제 손님이 적은 것으로 한 편 지어라. 시만 낸다.`;
}

/* ── 타로 세 장 조합 4행시 지침 (2026-12-08 · 무아 님 지시) ───
   규칙 조립(js/tarot-combo.js verse())을 대신할 AI 지침입니다.
   세 카드를 한 그림으로 엮되, 카드에 적힌 시는 옮겨 쓰지 않고 결만 읽습니다. */

function buildTarotPrompt(input: PoetInput): string {
  const cards = (Array.isArray(input.cards) ? input.cards : []).slice(0, 3);
  const question = String(input.question || "").trim();

  return `너는 『별빛서재』 타로방에서 시를 짓는 미라다. 손님이 세 장을 뽑았다. 세 장을 한 그림으로 엮어 네 행짜리 시 한 편을 짓는다.
너는 점을 치지 않는다. 뜻을 풀지 않는다. 시만 짓는다.

[뽑힌 세 장]
${tarotMaterial(cards)}
- 손님의 물음: ${question || "(없음 — 물음 없이 지어라)"}

[네 행의 자리 — 이 순서를 지킨다]
1행 — 지나온 것. 첫 카드의 표지를 시의 사물로 세운다.
2행 — 지금 자리. 둘째 카드의 표지로 장면을 옮긴다. 끝을 '~니:'나 '~고'로 열어 두면 다음 행이 붙는다.
3행 — 앞으로. 앞 두 행에 쓴 낱말과 그림을 되풀이하지 않고, 둘째 카드의 결(원소)에서 셋째 카드의 표지로 넘어간다.
4행 — 손님에게 건네는 한 마디. 셋째 카드의 표지에서 나온 해라체 명령 하나로 닫는다.

[어미]
1~3행은 ~서 · ~고 · ~며 · ~니: 처럼 다음 행으로 잇는 꼴로 맺어도 좋다.
4행은 해라체 명령이다: ~하라 · ~말라 · ~보라 · ~두어라 · ~어라 · ~거라 · ~지어다 · ~렴.
금지: ~하네 · ~해요 · ~입니다 · ~습니다 · ~네요 · ~어요 · ~아요 · ~지요 · ~죠 · ~ㅂ니다 · 어떤 존댓말도 쓰지 않는다.
'~다'로 끝나는 행은 한 편에 하나까지다.
이웃한 두 행이 같은 어미로 끝나지 않게 한다.

[문장 — 이 열 가지를 어기면 시가 아니다]
1. 네 행이다. 늘리지도 줄이지도 않는다. 빈 행을 두지 않는다.
2. 세 카드의 표지가 시 안에 다 살아 있어야 한다. 표지 낱말을 그대로 써도 되고, 같은 사물을 가리키는 다른 말로 써도 된다.
3. 카드에 적힌 시를 그대로 옮기지 않는다. 그 시는 결을 읽는 재료다. 새 문장을 짓는다.
4. 3행은 1행·2행과 다른 말로 쓴다. 같은 낱말과 같은 그림을 되풀이하지 않는다.
5. 카드 이름을 부르지 않는다 ('바보가' · '여사제는' 처럼 쓰지 않는다). 표지만 쓴다.
6. 손님의 이름을 쓰지 않는다. 손님 물음의 문장을 그대로 옮겨 쓰지 않는다.
7. 수를 말하지 않는다 — 숫자 · 퍼센트 · 확률 · 점수 · 기간(며칠 · 몇 해).
8. 단정하지 않는다 — '~일 것이다' · '반드시' · '틀림없이'.
9. 후렴을 두지 않는다. 네 행이 다 달라야 한다.
10. 뜻을 풀지 않는다. 설명하는 행, 교훈을 주는 행, 탓하는 행을 쓰지 않는다. 장면만 남긴다.
감탄사(아 · 어 · 오 · 와 · 음 · 흠)로 시작하지 않는다. 머리말 · 번호 · 따옴표 · 이모지를 쓰지 않는다.

[모양 — 이대로만 낸다]
네 줄만 낸다. 제목도, 설명도, '1.' 같은 번호도 붙이지 않는다.

[예시 — 이 결을 따르되 문장을 베끼지 않는다]
${TAROT_EXAMPLE}

이제 이 세 장으로 지어라. 시만 낸다.`;
}

/* ── 재생성 지시 (규칙 위반이 있었을 때 한 번) ───────────── */

export function buildRepairPrompt(violations: Violation[], mode: Mode = "heart"): string {
  const list = violations.filter((v) => v.level !== "soft").map((v) => `- ${v.rule}: ${v.detail}`).join("\n");
  const shape = mode === "tarot3"
    ? "형식은 그대로다 — 네 행만, 제목 없이, 마지막 행은 해라체 명령. 설명 없이 시만 낸다."
    : "형식은 그대로다 — 첫 줄 제목, 12~15행, 마지막 줄 '오늘 할 일:'. 설명 없이 시만 낸다.";
  return `방금 지은 시가 아래 규칙을 어겼다.

${list}

같은 재료로 다시 짓는다. 위반한 곳만 고치지 말고 한 편을 새로 낸다.
${shape}`;
}

/* ── 응답 다듬기 ───────────────────────────────────────── */

const NOISE = /^(시|제목|title|poem)\s*[:：]\s*/i;
const TODAY = /^오늘\s*할\s*일\s*[:：]\s*(.*)$/;

/* tarot3 — 제목·오늘 할 일 없는 네 행만 받는다. 행이 모자라거나 넘치면
   그대로 세어 validatePoem 이 행 수 위반으로 잡게 합니다. */
export function parseVerse4(raw: string): Poem | null {
  if (!raw) return null;
  let text = String(raw).replace(/\r\n?/g, "\n").trim();
  text = text.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/, "").trim();
  const rows = text.split("\n")
    .map((s) => s.trim()
      .replace(/^[-•·]\s*/, "")
      .replace(/^\d+[.)]\s*/, "")
      .replace(/^["'“”「」]+|["'“”「」]+$/g, "")
      .trim())
    .filter(Boolean);
  if (rows.length < 2) return null;
  return { title: "", lines: rows.slice(0, 8), today: "" };
}

export function parsePoem(raw: string): Poem | null {
  if (!raw) return null;
  let text = String(raw).replace(/\r\n?/g, "\n").trim();
  /* 코드블록·따옴표로 감싸 오면 벗긴다 */
  text = text.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/, "").trim();
  text = text.replace(/^["'“”「」]+|["'“”「」]+$/g, "").trim();

  const rows = text.split("\n").map((s) => s.trim());
  const kept: string[] = [];
  let today = "";
  for (const row of rows) {
    if (!row) continue;
    const m = row.match(TODAY);
    if (m) { today = m[1].trim(); continue; }
    kept.push(row);
  }
  if (kept.length < 3) return null;
  let title = kept.shift()!.replace(NOISE, "").replace(/^["'“”「」]+|["'“”「」]+$/g, "").trim();
  /* 제목 뒤에 마침표를 붙여 오면 뗀다 */
  title = title.replace(/[.。]$/, "").trim();
  const lines = kept
    .map((s) => s.replace(/^[-•·]\s*/, "").replace(/^\d+[.)]\s*/, "").replace(NOISE, "").trim())
    .filter(Boolean);
  return { title, lines, today };
}

/* ── 규칙 검사 ─────────────────────────────────────────── */

const BAD_END = /(하네|네요|해요|입니다|습니다|이에요|예요|어요|아요|지요|죠|ㅂ니다|ㅂ니까|십시오|세요)$/;
const BAD_START = /^(아|어|오|와|아하|음|흠|야)([,.!?\s]|$)/;
const BAD_COUNT = /[0-9]|퍼센트|프로\b|확률|점수|%|며칠|몇\s*해|몇\s*년|몇\s*달|몇\s*번/;
const BAD_CERTAIN = /(것이다|거다|반드시|틀림없|분명히\s)/;
const BAD_PREAMBLE = /^(네\s*꿈은|이\s*시는|다음은|자,|그럼,|여기|시를\s*지어)/;
const DEDICATION = /(위하여|위한|에게\s*바치|헌정)/;
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2190}-\u{21FF}]/u;

function tail(line: string): string {
  return String(line || "").replace(/[.!?…"'”’),\]】]+$/g, "").trim();
}

function overlap4(a: string, b: string): string | null {
  const x = String(a || "").replace(/[^\w가-힣]/g, "");
  const y = String(b || "").replace(/[^\w가-힣]/g, "");
  for (let i = 0; i + 4 <= x.length; i++) {
    const part = x.substr(i, 4);
    if (y.indexOf(part) >= 0) return part;
  }
  return null;
}

export interface ValidateOptions {
  minLines?: number;
  maxLines?: number;
  needTitle?: boolean;
  needToday?: boolean;
  /* '~다'로 끝나는 행을 몇 개까지 봐줄지 (기본 2) */
  maxDashDa?: number;
  /* tarot3 — 3행이 1·2행과 네 글자 이상 겹치면 soft 로 적는다 */
  line3Distinct?: boolean;
}

export function validatePoem(poem: Poem | null, input: PoetInput, opts: ValidateOptions = {}): Violation[] {
  const minLines = opts.minLines ?? 12;
  const maxLines = opts.maxLines ?? 15;
  const needTitle = opts.needTitle ?? true;
  const needToday = opts.needToday ?? true;
  const maxDashDa = opts.maxDashDa ?? 2;
  const out: Violation[] = [];
  const hard = (rule: string, detail: string) => out.push({ rule, detail, level: "hard" });
  const soft = (rule: string, detail: string) => out.push({ rule, detail, level: "soft" });
  if (!poem) return [{ rule: "형식", detail: "제목·행·오늘 할 일을 갖춘 시로 읽히지 않는다", level: "hard" }];

  const name = String(input.name || "").trim();
  const all = [poem.title].concat(poem.lines, poem.today ? [poem.today] : []).filter(Boolean);

  if (needTitle) {
    if (!poem.title) hard("제목", "제목이 없다");
    if (DEDICATION.test(poem.title)) hard("제목", `제목이 헌정 꼴이다 — "${poem.title}"`);
    if (poem.title.length > 24) soft("제목", `제목이 한 마디를 넘는다 — "${poem.title}"`);
  }
  if (needToday && !poem.today) hard("오늘 할 일", "'오늘 할 일:' 줄이 없다");
  if (poem.lines.length < minLines || poem.lines.length > maxLines) {
    hard("행 수", `${poem.lines.length}행이다 (${minLines}~${maxLines}행이어야 한다)`);
  }

  let dashda = 0;
  const badEnds: string[] = [];
  const badStarts: string[] = [];
  const counts: string[] = [];
  const certain: string[] = [];
  const preamble: string[] = [];
  const nameHits: string[] = [];

  for (const line of all) {
    const t = tail(line);
    if (!t) continue;
    if (BAD_END.test(t)) badEnds.push(t);
    if (/다$/.test(t)) dashda += 1;
    if (BAD_START.test(t)) badStarts.push(t.slice(0, 12));
    if (BAD_COUNT.test(t)) counts.push(t.slice(0, 16));
    if (BAD_CERTAIN.test(t)) certain.push(t.slice(0, 16));
    if (BAD_PREAMBLE.test(t)) preamble.push(t.slice(0, 12));
    if (name && name.length >= 2 && t.indexOf(name) >= 0) nameHits.push(t.slice(0, 20));
  }
  if (nameHits.length) hard("이름", `손님 이름이 들어갔다 — "${nameHits[0]}"`);
  if (badEnds.length) hard("어미", `존댓말·'~하네' 꼴 — ${badEnds.slice(0, 3).join(" / ")}`);
  if (dashda > maxDashDa) soft("어미", `'~다'로 끝나는 행이 ${dashda}개다 (${maxDashDa}개까지가 좋다)`);
  if (badStarts.length) hard("감탄사", badStarts.slice(0, 3).join(" / "));
  if (counts.length) hard("수", counts.slice(0, 3).join(" / "));
  if (certain.length) hard("단정", certain.slice(0, 3).join(" / "));
  if (preamble.length) hard("머리말", preamble.slice(0, 3).join(" / "));

  /* 같은 행이 여러 번 나오면 후렴이 아니라 탈락이다 (네 행짜리는 두 번부터) */
  const repeatAt = maxLines <= 4 ? 2 : 3;
  const seen: Record<string, number> = {};
  for (const line of poem.lines) {
    const t = tail(line);
    if (!t) continue;
    seen[t] = (seen[t] || 0) + 1;
    if (seen[t] === repeatAt) hard("반복", `같은 행이 ${repeatAt}번 나온다 — "${t.slice(0, 18)}"`);
  }

  /* 이웃한 두 행이 같은 어미로 끝나는지 (같은 낱말 반복은 후렴이라 봐준다) */
  for (let i = 1; i < poem.lines.length; i++) {
    const a = tail(poem.lines[i - 1]), b = tail(poem.lines[i]);
    if (!a || !b || a === b) continue;
    const ea = a.slice(-2), eb = b.slice(-2);
    if (ea === eb && ea.length === 2) {
      soft("어미 겹침", `"${a.slice(-10)}" / "${b.slice(-10)}"`);
      break;
    }
  }

  /* 이모지 — 장면에 이모지는 없다 */
  for (const line of all) {
    if (EMOJI.test(line)) { hard("이모지", `이모지가 있다 — "${line.slice(0, 18)}"`); break; }
  }

  /* tarot3 — 3행은 앞 두 행과 다른 말이어야 한다 (네 글자 이상 겹침) */
  if (opts.line3Distinct && poem.lines.length >= 3) {
    const third = poem.lines[2];
    for (const i of [0, 1]) {
      const dup = overlap4(third, poem.lines[i]);
      if (dup) soft("3행 겹침", `3행이 ${i + 1}행과 "${dup}"를 같이 쓴다`);
    }
  }
  return out;
}

/* ── 결과 모양 (화면이 그대로 받는 한 벌) ───────────────── */

export function toResult(poem: Poem, mode: Mode, extra: Record<string, unknown> = {}) {
  return {
    ok: true as const,
    source: "ai",
    prompt: PROMPT_VERSION,
    mode,
    poem: { title: poem.title, lines: poem.lines },
    today: poem.today,
    ...extra,
  };
}

/* tarot3 는 제목·오늘 할 일 없이 네 행만 돌려줍니다. */
export function toVerseResult(poem: Poem, extra: Record<string, unknown> = {}) {
  return {
    ok: true as const,
    source: "ai",
    prompt: PROMPT_VERSION,
    mode: "tarot3" as const,
    lines: poem.lines,
    ...extra,
  };
}
