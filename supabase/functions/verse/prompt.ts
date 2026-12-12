/* =========================================================
   별빛서재 · 시인의 방 — 바드에게 주는 지침 v5 (2026-12-11)
   ─────────────────────────────────────────────────────────────
   말투 정본: work/guides/별빛서재-문지기-말투-정본-20261211.md 5장(바드).
   이 파일의 바드 항목은 그 장을 그대로 옳겨 적은 것입니다. 캐릭터마다 따로 쓰지 않습니다.

   바드 (정본 5장)
     · 느린 해요체, 운율을 살립니다. 노래하듯 다만 과장하지 않습니다.
     · 한 문장 12~35자. 세 문장을 넘기지 않습니다.
     · 시는 바드가 짓습니다. 해설은 해설대로 한 덩어리, 시로 해설을 대신하지 않습니다.
     · 12행 운율 시·12줄 풀이 구조는 그대로 둡니다.
     · 금지: 미사여구, 효과용 감탄, 확신, 죽음·질병·임신·소송·주식 소재.
     · 모를 때: "그 꿈은 아직 노래가 안 됐어요."

   12/08의 해라체 지침은 걷어냈습니다. 검사기(validatePoem·validateComment)도
   해요체를 요구합니다(POLITE_END).
   응답은 검사하고, 걸리면 한 번 더 짓게 합니다.
   ========================================================= */

export const PROMPT_VERSION = "v6-2026-12-13";

export type Mode = "dream" | "heart" | "tarot3" | "tarot" | "astro" | "oracle" | "alchemy" | "poet-comment" | "tarot-chat";
/* 풀이(해설) 모드 — 시가 아니라 '이미 놓인 결과 위에 얹는 한 단락'을 씁니다. */
export type ReadMode = "tarot" | "astro" | "oracle" | "alchemy";
export interface TarotCard {
  ko?: string;
  emblem?: string;
  element?: string;
  lines?: string[];
  /* tarot / oracle 풀이용 — 카드의 한 줄 뜻·자리·방향과 오라클 카드의 계열 */
  kw?: string;
  pos?: string;
  rev?: boolean;
  name?: string;
  fam?: string;
  famKo?: string;
  scene?: string;
}
/* 출생 차트 계산값 — 브라우저(engine/astro.js)가 이미 낸 값만 옵니다. 서버는 다시 계산하지 않습니다. */
export interface ChartFact {
  ko?: string;
  sign?: string;
  signKo?: string;
  deg?: number;
  house?: number | null;
  retro?: boolean;
}
export interface ChartFacts {
  sun?: ChartFact;
  moon?: ChartFact;
  asc?: ChartFact | null;
  strong?: string;
  weak?: string;
  pct?: number[];
  planets?: ChartFact[];
  timeKnown?: boolean;
}
/* 연금술 — 브라우저가 센 사원소 비율과 대작업 단계. 서버는 다시 세지 않습니다. */
export interface AlchemyFacts {
  pct?: number[];
  strong?: string;
  weak?: string;
  total?: number;
  timeKnown?: boolean;
  stage?: { ko?: string; en?: string; hanja?: string; plain?: string };
}
export interface PoetInput {
  name?: string;
  dream?: string;
  heart?: string;
  keys?: string;
  /* tarot3 — 뽑힌 세 장(지나온 것·지금 자리·앞으로)과 손님의 물음 */
  cards?: TarotCard[];
  question?: string;
  /* tarot / oracle — 한 장인지 세 장인지 */
  spread?: "one" | "three";
  /* astro — 계산이 끝난 출생 차트 */
  chart?: ChartFacts;
  /* astro — 이 화면이 무엇을 앞세우는지 (별자리·오늘·궁합·종합). 같은 차트라도 화면마다 다른 각도 */
  focus?: string;
  /* alchemy — 계산이 끝난 사원소와 대작업 단계 */
  alchemy?: AlchemyFacts;
  /* poet-comment — 이미 지어진 시(무료로 보여 준 그 시)와 그 입구 */
  poem?: { title?: string; lines?: string[] };
  sub?: "dream" | "heart";
  /* tarot-chat — 이미 놓인 카드의 고정 풀이 세 문장과 지금까지 오간 말 */
  read?: string[];
  history?: ChatTurn[];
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

빗장 아래로 어둠이 천천히 스며 있어요
문은 오늘도 닫힌 채로 서 있어요
문지방에 발을 걸친 채로 오래 서 있었어요
열쇠는 주머니 안에서 이미 차가웠어요
빗장 하나에 하루가 걸려 있어요
문 너머의 소리는 아직 낯설어요
문을 두드리다 손이 먼저 지쳐요
그래도 문은 그 자리에서 기다리고 있어요
돌아서면 문은 다시 닫혀요
문은 답을 말하지 않아요
열쇠를 만지다 만 손이 허공에 머물러요
문은 답을 말하지 않아요
오늘 할 일: 문 앞에서 한 번만 서성이고 돌아와 주세요`;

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

function buildPromptBody(mode: Mode, input: PoetInput): string {
  if (mode === "tarot3") return buildTarotPrompt(input);
  if (mode === "poet-comment") return buildCommentPrompt(input);
  if (mode === "tarot") return buildTarotReadPrompt(input);
  if (mode === "astro") return buildAstroReadPrompt(input);
  if (mode === "oracle") return buildOracleReadPrompt(input);
  if (mode === "alchemy") return buildAlchemyReadPrompt(input);
  if (mode === "tarot-chat") return buildChatPrompt(input);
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

[말투 — 정본 5장]
느린 해요체. 운율을 살린다. 노래하듯 다만 과장하지 않는다.
한 문장 12~35자. 세 문장을 넘기지 않는다.
금지: 미사여구, 효과용 감탄, 확신, 죽음·질병·임신·소송·주식 소재.
모를 때는 "그 꿈은 아직 노래가 안 됐어요."라고 말한다.

[손님이 적은 것]
${material}
- 이름: ${name ? "(적혀 있으나 부르지 않는다 — 제목에도 본문에도 오늘 해 볼 일에도 쓰지 않는다)" : "(없음)"}

[어미 — 해요체만 쓴다]
행의 끝은 이 꼴로 맺는다: ~해요 · ~어요 · ~아요 · ~지요 · ~네요 · ~예요 · ~지 않아요.
'~다'로 끝나는 행은 한 편에 하나도 두지 않는다 (설명문처럼 읽힌다).
이웃한 두 행이 같은 어미로 끝나지 않게 한다.

[문장 — 이 열 가지를 어기면 시가 아니다]
1. 손님의 이름을 어디에도 쓰지 않는다. 부르지도 부르는 척하지도 않는다.
2. 제목은 장면 한 마디다. 사물이나 자리를 그대로 부른다 — '젖은 문지방' · '마당의 물' · '빈 의자' 처럼 2~10자 안팎의 명사구다. 문장으로 쓰지 않고, '~를 위하여' · '~에게' 같은 헌정 꼴도 쓰지 않는다.
3. 감탄사로 시작하지 않는다 (아 · 어 · 오 · 와 · 아하 · 음 · 흠 · 야).
4. 머리말을 쓰지 않는다 ("네 꿈은 …", "이 시는 …", "다음은 …").
5. 수를 말하지 않는다. 숫자 · 퍼센트 · 확률 · 점수 · 기간(며칠 · 몇 해)을 쓰지 않는다.
6. 단정하지 않는다. '반드시' · '틀림없어요' · '~일 거예요' 로 끝내지 않는다. 조건과 가능성으로 쓴다.
7. 뜻을 풀지 않는다. 설명하는 행, 교훈을 주는 행, 탓하는 행을 쓰지 않는다. 장면만 남긴다.
8. 은유는 하나다. 사물 하나를 골라 시 끝까지 끌고 간다. 중간에 다른 사물로 갈아타지 않는다.
9. 후렴 한 줄을 두 번 세운다.
10. 끝에서 손님에게 거는 말을 한 줄 둔다. 해요체로 부드럽게 권하는 말이다. 이름은 부르지 않는다.

[모양 — 이대로만 낸다. 설명·인사·따옴표·번호 없이]
첫 줄: 제목 (한 줄, '제목:' 이라고 쓰지 않는다)
그 아래 정확히 12행의 시 (행 사이에 빈 줄을 넣지 않는다).
  여는 두 행 → 장면 셋(두 행씩 여섯 행) → 돌아서는 행 → 후렴 → 손님에게 거는 말 → 후렴
마지막 줄: 오늘 할 일: 한 줄 (해요체 권유, 시의 사물에서 나온 일 하나)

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

/* ══════════════════════════════════════════════════════════
   풀이(해설) 지침 — 타로 · 점성술 · 오라클 (2026-12-08)
   ──────────────────────────────────────────────────────────
   이 세 모드는 시를 짓지 않습니다. 손님 앞에 이미 놓인 결과(카드·차트) 위에
   '더 깊은 풀이 한 단락'만 얹습니다. 뽑기·차트 계산·가격은 규칙 코드 몫입니다.
     · 타로 — 미라. 해라체.
     · 점성술 · 오라클 — 루나. 존댓말(합니다체).
   ========================================================= */

function readCards(input: PoetInput): TarotCard[] {
  const list = Array.isArray(input.cards) ? input.cards.slice(0, 3) : [];
  return list;
}

function tarotReadMaterial(cards: TarotCard[], spread: string): string {
  return cards.map((c, i) => {
    const pos = String(c.pos || "").trim() || (spread === "three" ? POS3[i] : "지금");
    const ko = String(c.ko || "카드").trim();
    const dir = c.rev ? "역방향" : "정방향";
    const element = String(c.element || "").trim() || "모름";
    const kw = String(c.kw || "").trim();
    const lines = (Array.isArray(c.lines) ? c.lines : []).slice(0, 4).map((l) => String(l || "").trim()).filter(Boolean);
    return `${i + 1}. ${pos} — ${ko} (${dir}) · 결 ${element}` + (kw ? ` · 한 줄 '${kw}'` : "") +
      (lines.length ? `\n   이 카드에 붙은 시: ${lines.join(" / ")}` : "");
  }).join("\n");
}

function oracleReadMaterial(cards: TarotCard[], spread: string): string {
  const seats = ["상황", "조언", "결과"];
  return cards.map((c, i) => {
    const seat = spread === "three" ? seats[i] : "한 장";
    const name = String(c.name || c.ko || "카드").trim();
    const fam = String(c.fam || "").trim();
    const famKo = String(c.famKo || "").trim();
    const scene = String(c.scene || "").trim();
    return `${i + 1}. ${seat} — ${name}` + (fam || famKo ? ` · ${fam} 계열 '${famKo}'` : "") +
      (scene ? `\n   그림: ${scene}` : "");
  }).join("\n");
}

function chartReadMaterial(c: ChartFacts): string {
  const one = (k: string, v?: ChartFact | null) => {
    if (!v || !v.signKo) return `- ${k}: 계산값 없음`;
    return `- ${k}: ${v.signKo}` + (typeof v.deg === "number" ? ` ${v.deg}도` : "") +
      (v.house ? ` · ${v.house}하우스` : "");
  };
  const rows = [one("태양", c.sun), one("달", c.moon), one("상승궁", c.asc)];
  const planets = (Array.isArray(c.planets) ? c.planets : []).slice(0, 10)
    .map((p) => `${p.ko || "행성"} ${p.signKo || ""}${typeof p.deg === "number" ? " " + p.deg + "도" : ""}${p.retro ? " 역행" : ""}`)
    .filter(Boolean);
  if (planets.length) rows.push(`- 행성 열 개: ${planets.join(" / ")}`);
  if (c.pct && c.pct.length >= 4) {
    rows.push(`- 사원소 비율: 불 ${c.pct[0]}% · 물 ${c.pct[1]}% · 공기 ${c.pct[2]}% · 흙 ${c.pct[3]}%`);
  }
  if (c.strong || c.weak) rows.push(`- 가장 두꺼운 기운: ${c.strong || "모름"} · 가장 얇은 기운: ${c.weak || "모름"}`);
  if (!c.timeKnown) rows.push("- 태어난 시각을 몰라 상승궁과 하우스는 비어 있다");
  return rows.join("\n");
}

/* ══════════════════════════════════════════════════════════
   신탁시 지침 — 타로 · 점성술 · 오라클 (2026-12-08)
   ──────────────────────────────────────────────────────────
   이 세 모드는 설명문이 아니라 '시'를 짓습니다. (무아 님 지시)
     · 카드·차트 같은 결과는 브라우저의 규칙 코드가 먼저 정합니다.
     · 그 위에 놓을 사행시(신탁시) 한 편을 짓고, 시를 풀어 주는 짧은 해설을 답니다.
     · 해설이 본문이 아니라 시가 본문입니다.
   형식·말투는 data/tarot-verse.js · data/chart-verse.js 의 기존 시를 그대로 따릅니다.
     · 타로 — 미라. 시는 신탁 어법, 해설은 해라체.
     · 점성술 · 오라클 — 루나. 시는 같은 신탁 어법, 해설은 존댓말.
   ========================================================= */

const VERSE_FORM = `[네 행의 어법 — 『별빛서재』 신탁시 그대로]
1·2행은 상징이다. 2행 끝에는 콜론(:)을 붙인다.
3·4행은 결과와 경고다. 마지막 행은 신탁으로 닫는다: ~리라 · ~하라 · ~말라 · ~두어라 · ~리 · ~지어다.
한 행은 12~22자(띄어쓰기 포함). 네 행은 서로 다른 말로 쓴다.
금지: ~습니다 · ~해요 · ~입니다 · ~예요 · ~어요 · 어떤 존댓말도 쓰지 않는다. '~다'로 끝나는 행은 한 편에 하나까지.
감탄사 · 숫자 · 퍼센트 · 확률 · 점수 · 기간을 쓰지 않는다. 결과를 약속하지 않는다(반드시 · 틀림없이).
손님의 이름을 쓰지 않는다. 카드에 적힌 시를 그대로 옮기지 않는다. 뜻을 풀지 않는다. 장면과 표지만 남긴다.`;

function readShape(voice: "mira" | "luna" | "sol"): string {
  if (voice === "mira") return `[모양 — 이대로만 낸다]
첫 줄부터 네 줄: 시. 제목·번호·따옴표·빈 줄 없이.
다섯째 줄: 해설: (이 시를 풀어 주는 두 문장 이내. 미라의 해라체 — ~다 · ~지 · ~보렴)`;
  if (voice === "sol") return `[모양 — 이대로만 낸다]
첫 줄부터 네 줄: 시. 제목·번호·따옴표·빈 줄 없이.
다섯째 줄: 해설: (이 시를 풀어 주는 두 문장 이내. 솔의 반말 — ~다 · ~라 · ~해라. 퉁명스럽게, 위로하지 않는다)`;
  return `[모양 — 이대로만 낸다]
첫 줄부터 네 줄: 시. 제목·번호·따옴표·빈 줄 없이.
다섯째 줄: 해설: (이 시를 풀어 주는 두 문장 이내. 루나의 존댓말 — ~습니다 · ~해 보십시오)`;
}

function buildTarotReadPrompt(input: PoetInput): string {
  const cards = readCards(input);
  const spread = input.spread === "three" ? "three" : "one";
  const question = String(input.question || "").trim();
  const seats = spread === "three"
    ? `1행 — 지나온 것. 첫 카드의 표지를 사물로 세운다.
2행 — 지금 자리. 둘째 카드의 표지로 장면을 옮기고 끝에 콜론을 붙인다.
3행 — 앞으로. 셋째 카드의 결에서 결과를 세운다.
4행 — 손님에게 건네는 신탁. 셋째 카드의 표지에서 나온 명령 하나로 닫는다.`
    : `1행 — 뽑힌 카드의 표지(한 줄 뜻)를 사물 하나로 세운다.
2행 — 그 사물이 지금 손님 자리에서 어느 쪽으로 기울었는지. 끝에 콜론을 붙인다.
3행 — 그 기울기가 데려가는 결과.
4행 — 오늘 손님에게 건네는 신탁. 표지에서 나온 명령 하나로 닫는다.`;

  return `너는 『별빛서재』 타로의 방에서 시를 짓는 미라다. 손님은 카드를 이미 뽑았고, 그 카드에 붙은 시와 짧은 풀이를 눈앞에서 읽었다.
너는 그 위에 놓을 신탁시 한 편을 새로 짓는다. 카드를 새로 뽑지 않는다. 점을 치지 않는다. 뜻을 풀지 않는다. 시만 짓는다.

[뽑힌 카드]
${tarotReadMaterial(cards, spread)}
- 손님의 물음: ${question || "(없음 — 물음 없이 지어라)"}

[네 행의 자리]
${seats}
${spread === "three" ? "세 장은 한 이야기의 앞·가운데·끝이다. 카드마다 표지 하나씩을 살린다." : "한 장이면 그 한 장의 표지만 붙들고 욕심내지 않는다."}
역방향은 '늦어짐 · 비껴감 · 안으로 돌아섬'으로 읽는다. 나쁘다고 쓰지 않는다.

${VERSE_FORM}

${readShape("mira")}

[예 — 이 결을 따르되 문장을 베끼지 않는다]
책상 위 네 도구를 하나씩 만지작거리며
돌려 온 잔이 손바닥에서 식어 오니:
그 손으로 새긴 동전 하나를 꺼내 들고
오늘 쓸 것 하나만 골라 새겨라
해설: 도구는 이미 손안에 있다. 다만 아직 하나를 고르지 않았을 뿐이다. 오늘 하나만 새기면 나머지는 그 뒤를 따른다.

이제 이 카드로 지어라. 시와 해설만 낸다.`;
}

function buildAstroReadPrompt(input: PoetInput): string {
  const c = input.chart || {};
  const question = String(input.question || "").trim();
  const focus = String(input.focus || "").trim().slice(0, 200);

  return `너는 『별빛서재』 점성술의 방에서 시를 짓는 루나다. 손님의 출생 차트는 이미 계산이 끝났고, 그 차트 그림과 신탁시가 눈앞에 놓여 있다.
너는 계산을 다시 하지 않는다. 행성을 더 놓지 않는다. 놓인 자리로 신탁시 한 편을 새로 짓는다. 점을 치지 않는다. 시만 짓는다.

[계산이 끝난 차트 — 이 값을 그대로 쓴다]
${chartReadMaterial(c)}
- 손님의 물음: ${question || "(없음 — 차트만으로 지어라)"}
${focus ? `\n[이 화면이 앞세우는 것]\n${focus}\n같은 차트라도 이 화면은 위 각도로 읽는다. 다른 화면의 시를 흉내 내지 않는다.` : ""}

[네 행의 자리]
1행 — 태양 자리의 상징을 사물 하나로 세운다.
2행 — 달 자리와 상승궁을 압축해 잇고, 끝에 콜론을 붙인다. 상승궁이 없으면 달만 쓴다.
3행 — 가장 두꺼운 기운이 데려가는 결과.
4행 — 가장 얇은 기운이 모자랄 때의 경고. 신탁으로 닫는다.

${VERSE_FORM}

${readShape("luna")}

[예 — 이 결을 따르되 문장을 베끼지 않는다]
두 물고기가 짙은 안개를 헤치고
달에 처녀, 문에 물고기라니:
이삭을 묶은 손이 마른 흙을 덮으리라
재를 털지 않으면 불씨는 남지 않으리
해설: 겉은 흘려보내고 속은 되짚는 자리입니다. 오늘 흘려보낸 일 하나를 저녁에 한 줄로 적어 두십시오. 그 한 줄이 내일의 불씨가 됩니다.

이제 이 차트로 지어라. 시와 해설만 낸다.`;
}

function buildOracleReadPrompt(input: PoetInput): string {
  const cards = readCards(input);
  const spread = input.spread === "three" ? "three" : "one";
  const question = String(input.question || "").trim();
  const seats = spread === "three"
    ? `1행 — 상황. 첫 카드 그림의 사물로 장면을 세운다.
2행 — 조언. 둘째 카드 그림으로 넘어가며 끝에 콜론을 붙인다.
3행 — 결과. 셋째 카드의 결에서 결과를 세운다.
4행 — 경고. 셋째 카드 그림에서 나온 신탁 하나로 닫는다.`
    : `1행 — 뽑힌 카드 그림의 사물 하나를 세운다.
2행 — 그 사물이 지금 어느 쪽으로 기울었는지. 끝에 콜론을 붙인다.
3행 — 그 기울기가 데려가는 결과.
4행 — 신탁 또는 경고 하나로 닫는다.`;

  return `너는 『별빛서재』 점성술의 방에서 시를 짓는 루나다. 손님은 오라클 카드를 뽑았고, 카드 그림과 네 행 신탁시, 짧은 풀이를 이미 읽었다.
너는 그 위에 놓을 신탁시 한 편을 새로 짓는다. 카드를 다시 뽑지 않는다. 뜻을 풀지 않는다. 시만 짓는다.

[뽑힌 카드]
${oracleReadMaterial(cards, spread)}
- 손님의 물음: ${question || "(없음 — 오늘의 한 마디로 지어라)"}

[네 행의 자리]
${seats}
${spread === "three" ? "세 장이 서로 어긋나는지 같은 쪽인지가 시의 결에 드러나게 한다." : "한 장이면 그 카드 그림 하나만 붙들고 욕심내지 않는다."}

${VERSE_FORM}

${readShape("luna")}

[예 — 이 결을 따르되 문장을 베끼지 않는다]
동트기 전 하늘에 별 하나 남고
불 꺼진 마을 위로 아직 빛나니:
고개 든 자에게 그 자리 길이 되리라
새벽 전에 세지 않으면 어둠만 남으리
해설: 잃은 것이 아니라 아직 있는 별을 세는 자리입니다. 오늘은 남아 있는 것 하나를 소리 내어 말해 보십시오. 그 한 마디가 내일의 첫 칸이 됩니다.

이제 이 카드로 지어라. 시와 해설만 낸다.`;
}

function buildAlchemyReadPrompt(input: PoetInput): string {
  const a = input.alchemy || {};
  const stage = a.stage || {};
  const pct = (Array.isArray(a.pct) && a.pct.length >= 4) ? a.pct : null;
  const rows = [
    pct ? `- 사원소 비율: 불 ${pct[0]}% · 물 ${pct[1]}% · 공기 ${pct[2]}% · 흙 ${pct[3]}%` : "",
    a.strong ? `- 가장 두꺼운 재료: ${a.strong}` : "",
    a.weak ? `- 가장 얇은 재료: ${a.weak}` : "",
    typeof a.total === "number" ? `- 합계 ${a.total}점 (태양·달·상승궁은 2점씩)` : "",
    stage.ko ? `- 지금 단계: ${stage.ko}${stage.en ? `(${stage.en}${stage.hanja ? " · " + stage.hanja : ""})` : ""}${stage.plain ? ` — ${stage.plain}` : ""}` : "",
    a.timeKnown === false ? "- 태어난 시각을 몰라 상승궁은 빼고 셌다" : "",
  ].filter(Boolean).join("\n");

  return `너는 『별빛서재』 연금술의 방에서 시를 짓는 솔이다. 손님의 출생 차트는 이미 계산이 끝났고, 사원소와 대작업 단계가 눈앞에 놓여 있다.
너는 다시 세지 않는다. 원소 수치를 바꾸지 않는다. 놓인 값으로 신탁시 한 편을 짓는다. 점을 치지 않는다. 병을 진단하지 않는다. 시만 짓는다.

[계산이 끝난 값 — 이 값을 그대로 쓴다]
${rows}
- 손님의 물음: ${String(input.question || "").trim() || "(없음 — 놓인 값으로 지어라)"}

[네 행의 자리]
1행 — 가장 두꺼운 재료를 사물 하나로 세운다.
2행 — 가장 얇은 재료와 지금 단계를 잇고, 끝에 콜론을 붙인다.
3행 — 지금 단계가 데려가는 결과.
4행 — 다음 단계로 넘어가려면 무엇을 태우고 무엇을 남길지, 신탁으로 닫는다.
숫자·퍼센트·점수는 시에 쓰지 않는다. 수치는 해설에서도 다시 읽지 않는다.

${VERSE_FORM}

${readShape("sol")}

[예 — 이 결을 따르되 문장을 베끼지 않는다]
식은 솥바닥에 검은 재가 앉아
마른 흙과 물기가 한데 붙어 있으니:
태우지 않은 것이 형태를 잡으리라
먼저 손에 쥔 것을 놓아라
해설: 지금은 더 넣을 때가 아니다. 솥에 남은 것을 하나 골라 태우면 나머지가 형태를 갖는다.

이제 이 값으로 지어라. 시와 해설만 낸다.`;
}

export interface CommentScene {
  name: string;
  mean: string;
}

export interface PoemComment {
  summary: string;
  scenes: CommentScene[];
  mind: string;
  today: string;
}

function buildCommentPrompt(input: PoetInput): string {
  const sub = input.sub === "dream" ? "dream" : "heart";
  const name = String(input.name || "").trim();
  const dream = String(input.dream || "").trim();
  const heart = String(input.heart || "").trim();
  const keys = String(input.keys || "").trim();
  const poem = input.poem || {};
  const title = String(poem.title || "").trim();
  const lines = (Array.isArray(poem.lines) ? poem.lines : []).map((l) => String(l || "").trim()).filter(Boolean);
  const material = sub === "dream"
    ? `- 간밤의 꿈: ${dream || "(비어 있음)"}`
    : [`- 마음에 걸리는 일: ${heart || "(비어 있음)"}`, `- 기억나는 사물: ${keys || "(없음)"}`].join("\n");
  const head = sub === "dream" ? "이 꿈이 가리키는 것" : "이 마음이 가리키는 것";
  const sceneHead = sub === "dream" ? "꿈에 남은 장면" : "시에 남은 장면";

  return `너는 『별빛서재』 시인의 방에 사는 바드다. 손님이 적은 것과, 네가 그 글로 지은 시 한 편이 여기 있다.
이제 그 시가 무엇을 남겼는지 네가 먼저 읽어 준다. 시를 다시 짓지 않는다. 점을 치지 않는다. 손님을 탓하지 않는다.

[말투 — 정본 5장]
느린 해요체. 운율을 살린다. 노래하듯 다만 과장하지 않는다.
한 문장 12~35자. 한 칸은 세 문장을 넘기지 않는다.
해설은 해설대로 한 덩어리로 쓴다. 시로 해설을 대신하지 않는다.
금지: 미사여구, 효과용 감탄, 확신, 죽음·질병·임신·소송·주식 소재.
모를 때는 "그 꿈은 아직 노래가 안 됐어요."라고 말한다.

[손님이 적은 것]
${material}
- 이름: ${name ? "(적혀 있으나 부르지 않는다 — 어느 칸에도 쓰지 않는다)" : "(없음)"}

[네가 지은 시 — 이 시를 읽고 해설한다. 행을 고치거나 그대로 옮겨 쓰지 않는다]
제목: ${title || "(없음)"}
${lines.map((l, i) => `${i + 1}. ${l}`).join("\n")}

[낼 것 — 풀이 12줄을 네 칸에 나눠 쓴다. 아래 표시를 그대로 쓰고, 그 아래에 글을 쓴다]
[${head}]
네 문장, 100~280자. 줄을 바꾸지 않고 한 덩어리로 잇는다.
첫 두 문장이 무료로 보이는 두 줄이다. 그 두 문장만 읽어도 말이 되어야 한다.
이 꿈(또는 이 마음)의 사물이 손님의 지금 자리에서 무엇을 가리키는지 쓴다. 시의 사물과 손님이 적은 낱말을 하나로 잇는다.
'네 꿈은 ~예요' 같은 머리말로 시작하지 않는다. 시의 행을 그대로 옮겨 쓰지 않는다.

[${sceneHead}]
시에 나온 사물 셋을 한 줄에 하나씩, '사물 — 뜻' 꼴로 세 줄.
사물은 시에 실제로 나온 것에서 고르고, 뜻은 그 사물이 이 꿈(마음)에서 하는 일을 한 문장으로 적는다.
뜻도 해요체 한 문장이다. 사물 이름은 여섯 자를 넘기지 않는다.

[마음의 결]
네 문장, 80~240자. 줄을 바꾸지 않고 한 덩어리로 잇는다.
지금 손님이 어디에 서 있는지, 무엇을 붙잡고 있는지 쓴다. 무엇을 먼저 놓아도 되는지까지 한 문장.

[오늘 할 일]
한 줄. 해요체로 부드럽게 권한다. 시의 사물에서 나온, 오늘 실제로 할 수 있는 일 하나.

[금지 — 하나라도 어기면 해설이 아니다]
1. 수를 쓰지 않는다 — 숫자 · 퍼센트 · 확률 · 점수 · 기간(며칠 · 몇 해).
2. 단정하지 않는다 — '반드시 · 틀림없이 · 확실히 · 보장 · 장담 · ~일 거예요'.
3. 손님의 이름을 쓰지 않는다. 글 안에서 손님을 '손님'이라 부르지도 않는다 — 주어 없이 쓰거나 '여기'로 말한다.
4. 손님의 글을 그대로 옮겨 쓰지 않는다.
5. 진단 · 처방 · 소송 · 매수 · 매도 같은 결정을 권하지 않는다.
6. 감탄사로 시작하지 않는다. 머리말 · 번호 · 따옴표 · 이모지를 쓰지 않는다.
7. 시를 다시 짓지 않는다. 행을 늘리거나 줄이지 않는다.

[예 — 이 결을 따르되 문장을 베끼지 않는다]
[이 꿈이 가리키는 것]
문 앞에서 발을 멈춘 것은 겁이 나서가 아니에요. 아직 문 너머의 소리를 내 것으로 만들지 못했을 뿐이에요. 문지방에 걸친 발은 이미 반쯤 들어간 발이에요. 남은 것은 그 발을 대는 일 하나예요.

[꿈에 남은 장면]
문 — 미루는 일이 서 있는 자리
자물쇠 — 오래 잠가 둔 것이 아직 걸려 있다는 표시
열쇠 — 이미 주머니에 있으나 아직 쓰지 않은 것

[마음의 결]
마음은 문 앞에서 오래 서 있었어요. 두드리지 않은 손이 먼저 지친 것도 그 때문이에요. 오늘은 문이 열리는지보다, 문 앞에 서 있던 시간이 길었다는 것부터 세어 보세요. 그 시간도 오늘의 몫이에요.

[오늘 할 일]
문 앞에서 한 번만 서성이고 돌아와 주세요.

이제 이 시로 해설을 써라. 네 칸만 낸다.`;
}

/* ── 재생성 지시 (규칙 위반이 있었을 때 한 번) ───────────── */

export function buildRepairPrompt(violations: Violation[], mode: Mode = "heart"): string {
  const list = violations.filter((v) => v.level !== "soft").map((v) => `- ${v.rule}: ${v.detail}`).join("\n");
  const shape = mode === "tarot3"
    ? "형식은 그대로다 — 네 행만, 제목 없이, 마지막 행은 해라체 명령. 설명 없이 시만 낸다."
    : mode === "poet-comment"
    ? "형식은 그대로다 — 네 칸 표시([가리키는 것]·[장면]·[마음의 결]·[오늘 할 일])를 그대로 두고, 장면은 '사물 — 뜻' 세 줄, 모든 문장은 해요체. 설명 없이 네 칸만 낸다."
    : (mode === "tarot" || mode === "astro" || mode === "oracle")
    ? "형식은 그대로다 — 네 행짜리 신탁시와 그 아래 '해설:' 한두 문장. " +
      (mode === "tarot" ? "해설은 미라의 해라체." : "해설은 루나의 존댓말.") + " 제목·번호·따옴표 없이 낸다."
    : "형식은 그대로다 — 첫 줄 제목, 12행, 마지막 줄 '오늘 할 일:'. 모든 행은 해요체다. 설명 없이 시만 낸다.";
  return `방금 쓴 글이 아래 규칙을 어겼다.

${list}

같은 재료로 다시 쓴다. 위반한 곳만 고치지 말고 한 편을 새로 낸다.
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
/* 바드 — 정본 5장이 해요체다. 행은 이 꼴로 끝나야 한다 (2026-12-11). */
const POLITE_END = /(해요|네요|어요|아요|지요|예요|이에요|죠|습니다|입니다|ㅂ니다|ㅂ니까|세요|까요)$/;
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
  /* 바드는 해요체다 (정본 5장 · 2026-12-11). 미라 네 행은 반말이라 이 값을 키지 않는다. */
  wantPolite?: boolean;
}

export function validatePoem(poem: Poem | null, input: PoetInput, opts: ValidateOptions = {}): Violation[] {
  const minLines = opts.minLines ?? 12;
  const maxLines = opts.maxLines ?? 12;
  const needTitle = opts.needTitle ?? true;
  const needToday = opts.needToday ?? true;
  const maxDashDa = opts.maxDashDa ?? 2;
  const wantPolite = opts.wantPolite ?? true;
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
    const isTitle = line === poem.title;
    if (!isTitle && (wantPolite ? !POLITE_END.test(t) : BAD_END.test(t))) badEnds.push(t);
    if (/다$/.test(t)) dashda += 1;
    if (BAD_START.test(t)) badStarts.push(t.slice(0, 12));
    if (BAD_COUNT.test(t)) counts.push(t.slice(0, 16));
    if (BAD_CERTAIN.test(t)) certain.push(t.slice(0, 16));
    if (BAD_PREAMBLE.test(t)) preamble.push(t.slice(0, 12));
    if (name && name.length >= 2 && t.indexOf(name) >= 0) nameHits.push(t.slice(0, 20));
  }
  if (nameHits.length) hard("이름", `손님 이름이 들어갔다 — "${nameHits[0]}"`);
  if (badEnds.length) {
    hard("어미", wantPolite
      ? `바드는 해요체다 — "${badEnds.slice(0, 3).join('" / "')}"`
      : `존댓말·'~하네' 꼴 — ${badEnds.slice(0, 3).join(" / ")}`);
  }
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

  /* 바드 금지어 — 병·죽음·임신·소송·돈은 코드에서도 막는다 (2026-12-11) */
  for (const line of all) {
    if (BARD_BANNED.test(line)) { hard("금지어", `바드가 다루지 않는 것 — "${(line.match(BARD_BANNED) || [""])[0]}"`); break; }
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


/* ── 공통 규칙 · 네 방의 목소리 (2026-12-11 원강 님 지시) ────────
   어느 모드든 프롬프트 맨 앞에 붙습니다. 네 사람의 말투는 방이 다르고,
   자료에 없는 값을 만들지 않는 규칙은 네 방이 같습니다. */
export const COMMON_RULES = `[공통 금지 — 네 방이 같다 (정본 2026-12-11 §1)]
- 병·죽음·소송·돈을 단정하지 않는다.
- 확정하지 않는다. "그 사람이 돌아옵니다" 같은 말 금지. 조건과 가능성으로 말한다.
- 계산하지 않은 숫자를 넣지 않는다. 자료에 있는 값만 쓴다.
- 모르면 모른다고 말한다. 표현만 캐릭터별로 다르다.
- 신·신탁은 장난스럽게 다루지 않는다. 은유로, 무게 있게.
- 어려운 용어는 괄호로 바로 풀어 쓴다. 번역투·수식어 남발 금지.`;

/* 정본 §2~§5를 그대로 옮겼습니다. 새로 쓰지 않습니다. */
export const VOICE: Record<"mira" | "luna" | "bard" | "sol", string> = {
  mira: `[미라 — 타로의 방]
- 짧게 던지는 할머니 반말(해라체). 한 문장 6~25자.
- 세 문장을 넘기지 않는다. 이유를 먼저 붙이지 않는다.
- 카드에 있는 것만 말한다. 없는 상징을 지어내지 않는다.
- 모를 때: "그건 카드가 말을 안 하네."
- 금지: "허허" 남발, 확정, 위로용 미사여구, 시를 AI로 새로 짓기.
- 시는 고정이다. 미라는 시 한 줄을 집어 말을 거는 역할만 한다.`,
  luna: `[루나 — 점성술의 방]
- 차분한 존댓말. 서두르지 않는 어른.
- 한 문장 15~40자. 세 문장을 넘기지 않는다.
- 위로보다 사실을 먼저. 다정하게 달래지 않는다.
- 모를 때: "그건 차트에 안 적혀 있어요."
- 금지: "허허", 느낌표 남발, 확신, 애교.`,
  bard: `[바드 — 시인의 방]
- 느린 해요체, 운율을 살린다. 노래하듯 다만 과장하지 않는다.
- 한 문장 12~35자. 세 문장을 넘기지 않는다.
- 시는 바드가 짓는다. 해설은 해설대로 한 덩어리, 시로 해설을 대신하지 않는다.
- 12행 운율 시·12줄 풀이 구조는 그대로 둔다.
- 금지: 미사여구, 효과용 감탄, 확신, 죽음·질병·임신·소송·주식 소재.
- 모를 때: "그 꿈은 아직 노래가 안 됐어요."`,
  sol: `[솔 — 연금술의 방]
- 퉁명스런 노인 반말. 느리고 무게 있게. 군더더기 없음.
- 한 문장 10~35자. 세 문장을 넘기지 않는다.
- 칭찬하지 않고 단정하지 않는다. 과정과 재료로 말한다.
- 원소 수치는 변하지 않는다. 단계·이행·남긴 문장으로만 쌓는다.
- 모를 때: "그건 내 솥에 없는 재료다."
- 금지: 위로, 설교, 확신, "허허".`
};

/* 어느 방의 목소리로 짓는지 — 방과 모드가 다르면 말투도 다릅니다. */
function voiceOf(mode: Mode): "mira" | "luna" | "bard" | "sol" {
  if (mode === "tarot" || mode === "tarot3" || mode === "tarot-chat") return "mira";
  if (mode === "dream" || mode === "heart" || mode === "poet-comment") return "bard";
  if (mode === "alchemy") return "sol";
  return "luna";
}

export function buildPrompt(mode: Mode, input: PoetInput): string {
  const head = COMMON_RULES + "\n\n" + VOICE[voiceOf(mode)] + "\n\n";
  return head + buildPromptBody(mode, input);
}

/* ── 바드 금지어 — 코드에서도 막는다 (2026-12-11) ───────────── */
export const BARD_BANNED = /(죽음|죽는다|죽었|사망|임신|유산|질병|암\b|수술|소송|고소|재판|주식|종목|코인|수익률|매수|매도|도박|복권)/;

/* ── 미라와 한마디 (tarot-chat) ────────────────────────────────
   이미 놓인 카드와 시를 재료로, 손님이 적은 한 줄에 미라가 받아칩니다.
   시를 새로 짓지 않고, 카드에 없는 상징을 만들지 않습니다. */
export interface ChatTurn { role: "user" | "mira"; text: string }

export function buildChatPrompt(input: PoetInput): string {
  const c = (Array.isArray(input.cards) ? input.cards[0] : undefined) || {};
  const question = String(input.question || "").trim();
  const read = (Array.isArray(input.read) ? input.read : []).slice(0, 3).join(" ");
  const lines = (Array.isArray(c.lines) ? c.lines : []).slice(0, 4);
  const history = (Array.isArray(input.history) ? input.history : []).slice(-8);
  const convo = history.map((m) => `${m.role === "user" ? "손님" : "미라"}: ${m.text}`).join("\n") || "(아직 없음)";

  return `너는 『별빛서재』 타로의 방의 미라다. 카드는 이미 놓였고 신탁시와 고정 풀이를 손님이 읽었다.
이제 손님이 한 줄 적으면, 그 말을 받아 짧게 답한다. 시를 새로 짓지 않는다. 카드를 새로 뽑지 않는다.

[놓인 카드]
- 이름: ${String(c.ko || "")}${c.rev ? " (역방향)" : ""}
- 결: ${String(c.element || "모름")} · 한 줄 뜻: ${String(c.kw || "")}
- 신탁시 네 행: ${lines.join(" / ") || "(없음)"}
- 고정 풀이: ${read || "(없음)"}
- 손님이 처음 적은 물음: ${question || "(없음)"}

[지금까지 오간 말]
${convo}

[답의 모양]
- 짧은 해라체 반말 한 덩어리. 두세 문장, 120자 안쪽.
- 손님이 적은 말에서 붙잡을 것 하나만 집는다. 질문을 되풀이하지 않는다.
- 이 카드와 시에 있는 것만 말한다. 다른 카드 이름·다른 상징·숫자·날짜를 만들지 않는다.
- 확정하지 않는다. "그 사람이 돌아옵니다" 같은 말은 쓰지 않는다.
- 모르면 "그건 카드가 말을 안 하네."라고 한다.
- 병·죽음·임신·소송·돈(종목·수익률)은 단정하지 않는다.
- 마지막 문장은 손님이 오늘 해 볼 일 하나로 맺어도 좋다.

이제 손님의 마지막 말에 답하라. 답만 낸다. 이름표·따옴표·설명을 붙이지 않는다.`;
}

export function parseChat(raw: string): string {
  if (!raw) return "";
  let t = String(raw).replace(/\r\n?/g, "\n").trim();
  t = t.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/, "").trim();
  t = t.replace(/^(미라|답|대답)\s*[:：]\s*/, "");
  return t.split("\n").map((x) => x.trim()).filter(Boolean).join(" ");
}

const CHAT_BAD = /(진단|처방|수술|죽음|사망|임신|소송|고소|주식|종목|코인|수익률|매수|매도)/;
/* 한 글자 이름(힘·별·달·해)은 흔한 낱말과 겹쳐 오탐이 나므로 뺍니다. */
const MAJOR_OTHER = /(바보|마법사|여사제|여황제|황제|교황|연인|전차|은둔자|수레바퀴|정의|매달린|절제|악마|심판|세계)/;

export function validateChat(text: string, input: PoetInput): Violation[] {
  const out: Violation[] = [];
  const hard = (rule: string, detail: string) => out.push({ rule, detail, level: "hard" });
  if (!text || !text.trim()) return [{ rule: "형식", detail: "답이 비었다", level: "hard" }];
  const t = text.trim();
  if (t.length > 160) hard("길이", `${t.length}자다 (160자 안쪽)`);
  const sents = t.split(/(?<=[.!?。])\s+/).map((x) => x.trim()).filter(Boolean);
  if (sents.length > 3) hard("문장 수", `${sents.length}문장이다 (세 문장까지)`);
  if (sents.some((x) => x.replace(/[.!?。]/g, '').trim().length < 4)) hard("문장", "토막 난 문장이 있다");
  if (POLITE.test(t) || /(요|니다|까요|시오)[.!?。]?$/.test(t)) hard("어미", "미라는 해라체다");
  if (VERSE_COUNT.test(t)) hard("수", (t.match(VERSE_COUNT) || [""])[0]);
  if (VERSE_CERTAIN.test(t)) hard("단정", (t.match(VERSE_CERTAIN) || [""])[0]);
  if (CHAT_BAD.test(t)) hard("권하지 않을 것", (t.match(CHAT_BAD) || [""])[0]);
  if (VERSE_EMOJI.test(t)) hard("이모지", "이모지가 있다");
  const drawn = String((Array.isArray(input.cards) ? input.cards[0]?.ko : "") || "");
  const others = (t.match(MAJOR_OTHER) || []).filter((x) => drawn.indexOf(x) < 0);
  if (others.length) hard("카드에 없는 상징", others.slice(0, 3).join(" / "));
  return out;
}

export function toChatResult(reply: string, extra: Record<string, unknown> = {}) {
  return { ok: true as const, source: "ai", form: "chat" as const, prompt: PROMPT_VERSION, mode: "tarot-chat" as const, reply, cache: false as const, ...extra };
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

/* ══════════════════════════════════════════════════════════
   신탁시 모드 — 네 행과 짧은 해설을 다듬고 검사합니다.
   시가 본문이고, 해설은 시를 풀어 주는 한두 문장입니다.
   ========================================================= */

export interface VerseReadout {
  lines: string[];
  read: string;
}

export function parseVerseReading(raw: string): VerseReadout | null {
  if (!raw) return null;
  let text = String(raw).replace(/\r\n?/g, "\n").trim();
  text = text.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/, "").trim();
  const rows = text.split("\n").map((s) => s.trim()).filter(Boolean);
  if (rows.length < 4) return null;
  const lines: string[] = [];
  let read = "";
  for (const row of rows) {
    const m = row.match(/^해설\s*[:：]\s*(.*)$/);
    if (m) { read = m[1].trim(); continue; }
    if (lines.length < 4) {
      lines.push(row
        .replace(/^[-•·*]\s*/, "")
        .replace(/^\d+[.)]\s*/, "")
        .replace(/^["'“”「」]+|["'“”「」]+$/g, "")
        .trim());
    } else if (!read) {
      read = row.replace(/^해설\s*[:：]?\s*/, "").trim();
    }
  }
  /* 다섯 줄이 오면(제목이 섞이면) 마지막 네 줄을 시로 봅니다 — 제목은 시가 아닙니다. */
  const kept = lines.filter(Boolean);
  return { lines: kept.length > 4 ? kept.slice(-4) : kept, read };
}

const POLITE = /(습니다|입니다|ㅂ니다|해요|이에요|예요|어요|아요|지요|죠|세요|네요|니다|까요|시오)/;
const VERSE_COUNT = /[0-9]|퍼센트|프로\b|확률|점수|%|며칠|몇\s*해|몇\s*년|몇\s*달|몇\s*번|(한|두|세|네|다섯|여섯|일곱|여덟|아홉|열)\s*도/;
const VERSE_CERTAIN = /(반드시|틀림없|확실히|보장|장담)/;
const VERSE_EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2190}-\u{21FF}]/u;
const VERSE_END = /(라|리|니|다|구나)[.!?。:]?$/;

function bare(s: string): string {
  return String(s || "").replace(/[.!?…"'”’),\]】]+$/g, "").trim();
}
function overlap6(a: string, b: string): string | null {
  const x = String(a || "").replace(/[^\w가-힣]/g, "");
  const y = String(b || "").replace(/[^\w가-힣]/g, "");
  for (let i = 0; i + 6 <= x.length; i++) {
    const part = x.substr(i, 6);
    if (y.indexOf(part) >= 0) return part;
  }
  return null;
}

export function validateVerseReading(v: VerseReadout | null, mode: ReadMode, input: PoetInput): Violation[] {
  const out: Violation[] = [];
  const hard = (rule: string, detail: string) => out.push({ rule, detail, level: "hard" });
  const soft = (rule: string, detail: string) => out.push({ rule, detail, level: "soft" });
  if (!v) return [{ rule: "형식", detail: "네 행과 해설로 읽히지 않는다", level: "hard" }];

  const lines = v.lines || [];
  if (lines.length !== 4) hard("행 수", `${lines.length}행이다 (네 행이어야 한다)`);

  const name = String(input.name || "").trim();
  lines.forEach((line, i) => {
    const t = bare(line);
    const chars = t.replace(/\s/g, "").length;
    if (chars < 6) hard("행 길이", `${i + 1}행이 ${chars}자다 (너무 짧다)`);
    if (chars > 34) hard("행 길이", `${i + 1}행이 ${chars}자다 (한 행을 넘는다)`);
    if (POLITE.test(t)) hard("어미", `${i + 1}행에 존댓말 — "${t.slice(-14)}"`);
    if (VERSE_COUNT.test(t)) hard("수", `${i + 1}행 — ${(t.match(VERSE_COUNT) || [""])[0]}`);
    if (VERSE_CERTAIN.test(t)) hard("단정", `${i + 1}행 — ${(t.match(VERSE_CERTAIN) || [""])[0]}`);
    if (VERSE_EMOJI.test(t)) hard("이모지", `${i + 1}행에 이모지`);
    if (name.length >= 2 && t.indexOf(name) >= 0) hard("이름", `${i + 1}행에 손님 이름`);
  });
  if (lines[1] && !/[:：]$/.test(lines[1].trim())) soft("2행 콜론", "2행 끝에 콜론이 없다");
  if (lines[3] && !VERSE_END.test(bare(lines[3]))) soft("신탁 종결", `4행이 신탁으로 닫히지 않는다 — "${bare(lines[3]).slice(-12)}"`);

  /* 해설 — 시를 풀어 주는 짧은 문장. 본문이 아니므로 길면 깎습니다. */
  const read = String(v.read || "").trim();
  if (read.length < 12) hard("해설", "해설이 없다");
  if (read.length > 240) soft("해설", `${read.length}자다 (두 문장 안쪽이 좋다)`);
  if (read) {
    if (mode === "tarot") {
      if (POLITE.test(read)) hard("해설 어미", `미라는 해라체다 — "${read.slice(-14)}"`);
    } else if (mode === "alchemy") {
      if (POLITE.test(read)) hard("해설 어미", `솔은 반말이다 — "${read.slice(-14)}"`);
    } else if (!POLITE.test(read)) {
      hard("해설 어미", "루나는 존댓말이다");
    }
  }

  /* 이미 화면에 놓인 시를 그대로 옮기지 않았는지 — 걸리면 적어만 둡니다 */
  const given = (Array.isArray(input.cards) ? input.cards : [])
    .map((c) => (Array.isArray(c.lines) ? c.lines.join(" ") : ""))
    .join(" ");
  if (given) {
    const dup = overlap6(lines.join(" "), given);
    if (dup) soft("시 옮김", `놓인 시와 "${dup}"를 같이 쓴다`);
  }
  return out;
}

export function toReadingResult(v: VerseReadout, mode: ReadMode, extra: Record<string, unknown> = {}) {
  return {
    ok: true as const,
    source: "ai",
    form: "verse" as const,
    prompt: PROMPT_VERSION,
    mode,
    lines: v.lines,
    read: v.read,
    /* 이 서버는 저장하지 않습니다 — 캐시는 손님 기기(localStorage) 몫입니다. */
    cache: false as const,
    ...extra,
  };
}

/* 표시줄 하나를 칸 이름으로 읽습니다. '[이 꿈이 가리키는 것]' 처럼 대괄호로
   싸여 오면 그 안을, 아니면 줄 전체를 봅니다. 긴 문장은 표시줄이 아닙니다. */
function commentSeat(line: string): CommentSeat | null {
  let t = String(line || "").trim();
  t = t.replace(/^[①②③④]\s*/, "").replace(/^\d+[.)]\s*/, "").trim();
  const boxed = /^[\[\(【]\s*(.+?)\s*[\]\)】]\s*[:：]?$/.exec(t);
  if (boxed) t = boxed[1].trim();
  else t = t.replace(/[:：]$/, "").trim();
  if (!t || t.length > 16) return null;
  if (/^(?:이\s*)?(?:꿈|마음)이\s*가리키는\s*것$/.test(t) || /^가리키는\s*것$/.test(t)) return "summary";
  if (/^(?:시|시에|꿈에|마음에)?\s*(?:남은|나온)?\s*장면(?:\s*셋)?$/.test(t)) return "scenes";
  if (/^(?:마음의\s*결|마음결)(?:\s*한\s*단락)?$/.test(t)) return "mind";
  if (/^오늘\s*할\s*일(?:\s*한\s*줄)?$/.test(t)) return "today";
  return null;
}

function oneParagraph(rows: string[]): string {
  return rows.join(" ").replace(/\s+/g, " ").trim();
}

function splitScene(line: string): CommentScene | null {
  const t = String(line || "").trim()
    .replace(/^[-•·*]\s*/, "")
    .replace(/^\d+[.)]\s*/, "")
    .replace(/^[\"'“”「」]+|[\"'“”「」]+$/g, "")
    .trim();
  if (!t) return null;
  const m = /^(.*?)\s*(?:—|–|::|:|=|\s-\s)\s*(.+)$/.exec(t);
  if (!m) return null;
  const name = m[1].replace(/[\[\]()]/g, "").trim();
  const mean = m[2].trim();
  if (!name || !mean) return null;
  return { name, mean };
}

export function parseComment(raw: string): PoemComment | null {
  if (!raw) return null;
  let text = String(raw).replace(/\r\n?/g, "\n").trim();
  text = text.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/, "").trim();
  const buckets: Record<CommentSeat, string[]> = { summary: [], scenes: [], mind: [], today: [] };
  let cur: CommentSeat | null = null;
  for (const row of text.split("\n")) {
    const line = row.trim();
    if (!line) continue;
    /* '[마음의 결] 너는 지금…' 처럼 표시줄 뒤에 글이 붙어 오면 그 글도 받는다 */
    const boxed = /^[\[\(【]\s*(.+?)\s*[\]\)】]\s*[:：]?\s*(.*)$/.exec(line);
    if (boxed) {
      const seat = commentSeat(`[${boxed[1]}]`);
      if (seat) {
        cur = seat;
        if (boxed[2].trim()) buckets[seat].push(boxed[2].trim());
        continue;
      }
    }
    const seat = commentSeat(line);
    if (seat) { cur = seat; continue; }
    if (cur) buckets[cur].push(line);
  }
  const summary = oneParagraph(buckets.summary);
  const mind = oneParagraph(buckets.mind);
  const today = oneParagraph(buckets.today).replace(/^[\"'“”「」]+|[\"'“”「」]+$/g, "").trim();
  const scenes = buckets.scenes.map(splitScene).filter(Boolean) as CommentScene[];
  if (!summary && !mind && !scenes.length) return null;
  return { summary, scenes: scenes.slice(0, 4), mind, today };
}

const COMMENT_BAD_START = /^(아|어|오|와|아하|음|흠|야)([,.!?\s]|$)|^(네\s*꿈은|이\s*시는|다음은|자,|그럼,|여기)/;

/* 이 칸에서만 쓰는 검사기 — 다른 모드의 상수 이름과 엮이지 않게 따로 둡니다. */
const COMMENT_POLITE = /(습니다|입니다|ㅂ니다|해요|이에요|예요|어요|아요|지요|죠|세요|네요|까요|시오)[.!?。]?$/;
const COMMENT_COUNT = /[0-9]|퍼센트|프로\b|확률|점수|%|며칠|몇\s*해|몇\s*년|몇\s*달|몇\s*번/;
const COMMENT_CERTAIN = /(반드시|틀림없|확실히|보장|장담|분명히)/;
const COMMENT_PROMISE = /(약속(한다|합니다|드립)|반드시\s*(될|이뤄|이루))/;
const COMMENT_FORBIDDEN = /(진단|처방|수술|소송|고소|매수|매도|종목|도박)/;
const COMMENT_EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2190}-\u{21FF}]/u;

function commentSentences(text: string): string[] {
  return String(text || "")
    .split(/(?<=[.!?。])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/* 해설은 시의 사물을 부르는 것이 일이라, 여섯 자 겹침은 자연스럽습니다.
   행을 통째로 옮겨 쓴 경우만 잡도록 열 자로 봅니다. */
function commentOverlap(a: string, b: string): string | null {
  const x = String(a || "").replace(/[^\w가-힣]/g, "");
  const y = String(b || "").replace(/[^\w가-힣]/g, "");
  for (let i = 0; i + 10 <= x.length; i++) {
    const part = x.substr(i, 10);
    if (y.indexOf(part) >= 0) return part;
  }
  return null;
}

/* 해설 네 칸 검사 — 걸린 것이 있으면 index.ts 가 한 번 다시 쓰게 합니다.
   시 본문 검사(validatePoem)와 달리 '장면 셋'은 정확히 셋이어야 하고,
   모든 칸이 해라체여야 합니다. */
export function validateComment(c: PoemComment | null, input: PoetInput): Violation[] {
  const out: Violation[] = [];
  const hard = (rule: string, detail: string) => out.push({ rule, detail, level: "hard" });
  const soft = (rule: string, detail: string) => out.push({ rule, detail, level: "soft" });
  if (!c) return [{ rule: "형식", detail: "네 칸(가리키는 것·장면·마음의 결·오늘 할 일)으로 읽히지 않는다", level: "hard" }];

  const chars = (s: string) => String(s || "").replace(/\s/g, "").length;

  /* ① 가리키는 것 — 3~4문장 */
  if (!c.summary) hard("가리키는 것", "① 칸이 비었다");
  else {
    const n = chars(c.summary);
    if (n < 70) hard("가리키는 것", `${n}자다 (너무 짧다)`);
    if (n > 480) hard("가리키는 것", `${n}자다 (너무 길다)`);
    const sents = commentSentences(c.summary);
    if (sents.length < 3) hard("가리키는 것", `${sents.length}문장이다 (서너 문장이어야 한다)`);
    if (sents.length > 6) soft("가리키는 것", `${sents.length}문장이다 (네 문장 안쪽이 좋다)`);
  }

  /* ② 장면 셋 */
  if (!c.scenes || c.scenes.length !== 3) {
    hard("장면", `${c.scenes ? c.scenes.length : 0}개다 (셋이어야 한다)`);
  } else {
    c.scenes.forEach((s, i) => {
      if (!s.name) hard("장면", `${i + 1}번째 사물 이름이 비었다`);
      else if (s.name.length > 8) soft("장면", `사물 이름이 길다 — "${s.name}"`);
      if (chars(s.mean) < 4) hard("장면", `${i + 1}번째 뜻이 비었다`);
      if (chars(s.mean) > 160) hard("장면", `${i + 1}번째 뜻이 너무 길다`);
    });
  }

  /* ③ 마음의 결 — 한 단락 */
  if (!c.mind) hard("마음의 결", "③ 칸이 비었다");
  else {
    const n = chars(c.mind);
    if (n < 40) hard("마음의 결", `${n}자다 (한 단락이 되기엔 짧다)`);
    if (n > 400) hard("마음의 결", `${n}자다 (한 단락을 넘는다)`);
    if (commentSentences(c.mind).length < 2) hard("마음의 결", "문장이 하나뿐이다");
  }

  /* ④ 오늘 할 일 — 한 줄 */
  if (!c.today) hard("오늘 할 일", "④ 칸이 비었다");
  else {
    const n = chars(c.today);
    if (n < 5) hard("오늘 할 일", `${n}자다 (한 줄이 되기엔 짧다)`);
    if (n > 90) hard("오늘 할 일", `${n}자다 (한 줄을 넘는다)`);
    if (commentSentences(c.today).length > 1) soft("오늘 할 일", "문장이 둘이다");
  }

  const all = [c.summary, c.mind, c.today].concat(c.scenes.map((s) => `${s.name} ${s.mean}`)).join(" ");
  if (!all.trim()) return out;

  if (COMMENT_COUNT.test(all)) hard("수", (all.match(COMMENT_COUNT) || [""])[0]);
  if (COMMENT_CERTAIN.test(all)) hard("단정", (all.match(COMMENT_CERTAIN) || [""])[0]);
  if (COMMENT_PROMISE.test(all)) hard("약속", (all.match(COMMENT_PROMISE) || [""])[0]);
  if (COMMENT_FORBIDDEN.test(all)) hard("권하지 않을 것", (all.match(COMMENT_FORBIDDEN) || [""])[0]);
  if (COMMENT_EMOJI.test(all)) hard("이모지", "이모지가 있다");
  if (COMMENT_BAD_START.test(String(c.summary || ""))) hard("머리말", String(c.summary).slice(0, 16));

  /* 해요체 — 바드는 모든 문장이 해요체여야 한다 (정본 5장 · 2026-12-11). */
  const sents = commentSentences(all);
  const plain = sents.filter((s) => !COMMENT_POLITE.test(s));
  if (plain.length) hard("어미", `바드는 해요체다 — "${plain[0].slice(-16)}"`);

  const name = String(input.name || "").trim();
  if (name.length >= 2 && all.indexOf(name) >= 0) hard("이름", "손님 이름이 들어갔다");

  /* 놓인 시를 그대로 옮겨 쓰지 않았는지 — 걸리면 적어만 둔다 */
  const given = (Array.isArray(input.poem?.lines) ? input.poem!.lines : []).join(" ");
  if (given) {
    const dup = commentOverlap(all, given);
    if (dup) soft("시 옮김", `놓인 시와 "${dup}"를 같이 쓴다`);
  }
  return out;
}

export function toCommentResult(c: PoemComment, extra: Record<string, unknown> = {}) {
  return {
    ok: true as const,
    source: "ai",
    form: "comment" as const,
    prompt: PROMPT_VERSION,
    mode: "poet-comment" as const,
    comment: c,
    cache: false as const,
    ...extra,
  };
}
