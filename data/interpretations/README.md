# 해설 조각 (interpretations)

『별빛 서재』(Starlit Room)의 해설 콘텐츠를 한 조각씩 채우는 폴더입니다.
서비스명은 2026-12-02 원강 님이 『별빛 서재 / Starlit Room』으로 확정했고, '타라린' 표기는 쓰지 않습니다. 코드 폴더 경로(`work/tararin/`)는 그대로 두고, 문서·화면 표기만 별빛 서재로 씁니다.

**2026-12-02 확충판.** 원강 님이 "해설이 부실하다. 세 줄로 박혀 있는 이상한 문구를 지우고, 상황에 맞게 설명·해설을 늘려 놓으라"고 지시해, 기존 12조각(태양×별자리)에서 **132조각(행성 10 + 상승궁 × 별자리 12) + 하우스 12 + 각도 5종 · 행성쌍 45줄**로 늘렸습니다. 모든 문장을 새로 썼습니다.

| 파일 | 무엇 | 분량 |
| --- | --- | --- |
| `planets.json` | 행성 10 + 상승궁 × 별자리 12 = **132조각**. `_parts/`를 합쳐 만든 최종 파일. | 217KB (gzip 50KB) |
| `_parts/planet-<key>.json` | 조각 원본. 행성별로 나눠 씁니다. 여기를 고치고 조립 스크립트를 다시 돌립니다. | 11개 |
| `houses.json` | 하우스 12자리 본문 + 하우스×별자리 temper 12줄 | 18KB |
| `aspects.json` | 각도 5종(합·육분·사분·삼분·대립) 본문 + 행성쌍 45줄의 '만남' 문장 | 14KB |
| `../../js/interp.js` | 위 세 파일을 읽어 화면 조각으로 그리는 로더. 실패하면 기존 `js/planets.js`·`houses.js`·`aspects.js` 문장으로 자동 폴백. | — |
| `../../_dev/build_interpretations.py` | `_parts/` → `planets.json` 조립 + 규칙 검사(문장 수·금지 어미·문형 중복). | — |
| `../../_dev/check_interp.py` | sign.html 3개 · report · summary · wheel을 브라우저로 열어 글자 수·콘솔 오류·가로 스크롤 확인. | — |
| `../../해설-시안-태양12.html` | 옛 검수용 카드 12장(태양만). 확충판은 사이트 화면에서 봅니다. | — |

## 스키마

```json
{
  "sun": {
    "label": "태양", "glyph": "☉", "role": "정체성과 의지의 중심",
    "signs": {
      "aries": {
        "headline": "일단 부딪혀 보고 나서 생각하는 쪽이지.",
        "lead": "네 중심에는 '먼저 시작하는 힘'이 박혀 있어.",
        "why": "태양이 불의 활동 자리인 양자리에 있어서, 결정이 서기 전에 몸이 먼저 나가기 때문이야.",
        "body": "정석 의미 2~4문장 — 이 행성이 무엇이고, 이 별자리의 원소·양태·지배성·계절 위치에서 어떻게 달라지는가.",
        "life": "실생활 2~4문장 — 성격·일·연애·돈 가운데 구체적인 장면.",
        "strong": "좋을 때 1~2문장 — 트라인·육분, 편한 하우스에 놓였을 때.",
        "faint": "흐릴 때 1~2문장 — 사분·대립, 눌린 자리, 역행.",
        "advice": "오늘 해 볼 한 줄.",
        "shadow": "그늘 한 줄(데이터 호환용. 화면 카드에는 쓰지 않음).",
        "keywords": ["불", "활동", "화성"]
      }
    }
  }
}
```

- 바깥 키 = `sun` `moon` `mercury` `venus` `mars` `jupiter` `saturn` `uranus` `neptune` `pluto` `ascendant`.
- `signs` 키 = 별자리 12개 고정: `aries` `taurus` `gemini` `cancer` `leo` `virgo` `libra` `scorpio` `sagittarius` `capricorn` `aquarius` `pisces`.
- `keywords` = 원소 · 양태 · 지배 행성(전통 지배성이 따로 있으면 `명왕성·화성`처럼 병기). 화면에는 칩으로만 보이고 검증에 씁니다.

`houses.json`

```json
{ "houses": [ { "n": "1", "ko": "자기·첫인상", "sub": "…", "headline": "…", "lead": "…",
  "body": "…", "life": "…", "strong": "…", "faint": "…", "advice": "…", "keywords": ["자기","몸","시작"] } ],
  "signTemper": [ { "sign": "aries", "text": "…" } ] }
```

`aspects.json`

```json
{ "aspects": { "conjunction": { "ko": "합", "deg": 0, "headline": "…", "lead": "…", "body": "…",
  "life": "…", "strong": "…", "faint": "…", "advice": "…" } },
  "pairs": { "sun|moon": "두 힘이 만나면 …" } }
```

- `pairs` 키는 `sun moon mercury venus mars jupiter saturn uranus neptune pluto` 순서로 두 행성을 `|`로 이어 씁니다. 45쌍 전부 있습니다.

## 해석 규칙 (2026-12-02 원강 님 확정)

1. **정석대로.** 행성의 의미 + 별자리의 원소·양태·지배성·계절 위치에서 문장을 만듭니다. 근거 없는 감상, 띠별 운세식 문장, "당신은 ~한 사람입니다" 식 단정 나열 금지.
2. **말투만 마녀 반말.** 살갑고 살짝 새침한 반말("…거야", "…해 보자"). 무례하거나 훈계하는 반말 금지. 실무 문구(결제·약관·개인정보)는 이 폴더 범위가 아닙니다.
3. **한 조각에 6~10문장 이상, 네 층으로 나눠 씁니다** — ① 정석 의미(`body`) ② 실생활 장면(`life`) ③ 좋을 때 / 흐릴 때(`strong`·`faint`) ④ 오늘 한 줄(`advice`).
4. **문형을 돌립니다.** 조각마다 도입을 바꿉니다("…자리에 오면", "문을 열고 들어설 때", "처음 만난 사람이 너를 …로 기억해" 등). `build_interpretations.py`가 body 도입부 중복을 잡습니다.
5. 미래 예측·시기·수익·건강 단정 없음. 오늘 해 볼 행동 한 줄로 닫습니다.
6. **문장은 전부 새로 씁니다.** astro.com·astro-seek·카페·블로그 등 다른 곳의 해설을 베끼거나 살짝 바꿔 쓰지 않습니다. 개념과 규칙만 참조합니다.
7. 용어집(`glossary.html`, `static/타라린-점성술-용어집.pdf`)의 정의와 모순되지 않게 씁니다. 오브는 `aspects.json`이 아니라 `data/aspects/aspects.json`·화면 계산(태양·달 8°/행성 6°)을 따릅니다.

## 화면 연결

- `js/interp.js` — 세 JSON을 한 번만 받아 `window.TRINTERP`로 노출. `planet(key, sign)` · `house(n)` · `aspect(key)` · `pair(a,b)` · `planetHTML` · `houseHTML` · `aspectHTML`.
- `sign.html` — `#sunInterp`가 태양×별자리 조각을 그림(`js/sun-interp.js`). 위의 '세 줄'(요약·이유·오늘 할 일)은 같은 조각의 `lead`·`why`·`advice`로 채웁니다(`js/sign.js`).
- `summary.html` / `report.html` — '세 줄'은 태양 조각의 `lead`·`advice`, 상승궁 문단은 상승궁 조각의 `lead`·`why`(`js/main.js`).
- `wheel.html` / `report.html` — 행성·하우스·각도를 누르면 `js/wheel.js`가 조각을 그림. 행성에는 그 행성이 놓인 하우스의 `lead`를 덧붙입니다.
- 데이터를 못 읽으면 기존 `js/planets.js`·`js/houses.js`·`js/aspects.js`의 짧은 문장으로 폴백합니다(빈자리 방지).

## 이번에 지운 것 (부실했던 자리)

- `sign.html` '세 줄'의 **요약**: `tag + '입니다.'` 조각 문구("먼저 나서는 쪽입니다.") → 조각의 `lead` 문장으로 교체.
- '세 줄'의 **이유**: 첫 항목 1번 문장(`blocks[0].s[1]`, "그래서 처음 보는 사람에게는…")을 그대로 재사용 → `why`(그 자리의 정석 근거)로 교체.
- `summary.html`·`report.html` '세 줄'의 `sun.tag` 조각 → `lead`로 교체.
- 태양 카드의 **그늘 한 줄**(`shadow`)은 화면에서 빼고 `faint`(흐릴 때)로 흡수. 데이터에는 호환용으로 남김.
- `js/planets.js`의 행성×별자리 3문장(모두 "…합니다. 그래서 …합니다. 오늘은 …하세요." 고정 문형), `js/houses.js` 하우스 본문 4~5문장 템플릿, `js/aspects.js` 각도 relation/action 2줄 — 화면에서 새 조각으로 대체(옛 파일은 폴백용으로 유지).

## 남은 갭

| 묶음 | 조각 수 | 상태 |
| --- | --- | --- |
| 태양·달·수성·금성·화성·목성·토성·천왕성·해왕성·명왕성·상승궁 × 별자리 12 | 132 | **완료** |
| 하우스 12 | 12 | **완료** |
| 각도 5종 + 행성쌍 45 | 5 + 45 | **완료** |
| 행성 × 하우스 (10 × 12) | 120 | 대기 — 지금은 행성 조각 + 하우스 `lead` 한 줄로 조립 |
| 달의 노드 남/북 × 별자리 | 24 | 대기 — `js/aspects.js`의 짧은 문장 그대로 |
| 연애 해설(금성·화성·7하우스) · 유명인 별자리 · 궁합(시너스트리) | 12 · 12 · 규칙 조합 | 대기 — 각자 다른 파일(`js/love.js`, `js/bysign.js`, `data/synastry/`) |
| 12하우스 × 별자리(144) | 144 | 하우스 `signTemper` 12줄로 대신함 |

- 행성×하우스 120을 채우면 "이 행성이 이 집에 있으면"까지 조각으로 읽게 됩니다. 지금은 행성×별자리 조각 뒤에 하우스 요약 한 줄이 붙는 구조입니다.
- 성격·일·연애·돈을 층마다 다 채우려면 행성 조각을 항목별로 더 쪼개는 2차 확장이 필요합니다(현재는 조각마다 대표 장면 1~2개).

## 검증

```bash
cd work/tararin
python3 _dev/build_interpretations.py        # 조립 + 문장 수·금지 어미·문형 중복 검사 (오류 0이어야 함)
python3 _dev/check_interp.py                 # 브라우저: sign 3개·report·summary·wheel, 콘솔 오류 0·가로 스크롤 없음
```

- 조립 검사 항목: 12별자리 순서, 필드 누락, 금지 어미(`습니다`·`입니다`·`하세요`·`당신`), 조각당 문장 8개 이상, keywords 3개, body 도입부 중복.
- 브라우저 검사 항목: `#sunInterp` 문단 7개·두 칸 상자 2개, report 행성/하우스/각도 해설 500자 이상, summary 세 줄·상승궁 문단, 1280px 가로 스크롤 없음.
