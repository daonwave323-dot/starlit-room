# 시인의 방 · AI 시 생성 서버 (엣지펑션 `verse`)

손님이 시인의 방에서 **'AI에게 새로 짓게 하기'** 를 누를 때만 불리는 서버입니다.
정해진 시(저장된 조각 조립)는 그대로 두고, 한 편을 더 지어 줍니다.

- 모델: `gemini-3.5-flash-lite` (무료 등급, 2026-12-08 무아 님 확정 — "일단 라이트로 가도 될 것 같은데")
- 키: **여기에만** 있습니다. 브라우저(`js/poet-ai.js`)는 함수 주소만 알고 키는 모릅니다.
- 결과: 무료로 전편 공개. 시에는 아직 풀이가 없고, 풀이·장면은 정해진 시에 붙어 있습니다.

```
supabase/functions/verse/
  index.ts    함수 본체 — CORS · 입력 검사 · 제미나이 호출 · 금지 어미 검사 후 1회 재생성
  prompt.ts   지침 정본 (프롬프트·파싱·검사) — 화면과 서버가 같은 규칙을 봅니다
  README.md   이 문서
```

## 0. 모드 (2026-12-08)

| mode | 무엇을 쓰나 | 누가 | 화면 |
|---|---|---|---|
| `dream` · `heart` | 시 12~15행 + 제목 + 오늘 할 일 | 바드(해라체) | 시인의 방 — '새로 짓게 하기' 버튼 |
| `tarot3` | 세 장 조합 4행시 | 미라(해라체) | 타로 세 장 |
| `tarot` | 한 장/세 장 **신탁시 4행 + 짧은 해설** | 미라(시는 신탁 어법, 해설은 해라체) | 타로 한 장·세 장의 **유료 본문** |
| `astro` | 출생 차트로 지은 **신탁시 4행 + 짧은 해설** | 루나(해설은 존댓말) | 내 차트의 **유료 본문** |
| `oracle` | 한 장/세 장 **신탁시 4행 + 짧은 해설** | 루나(해설은 존댓말) | 오라클 한 장(#/oracle)의 결제 뒤 |
| `poet-comment` | 이미 지은 시의 해설 네 칸 | 바드 | 시인의 방 해설 |

**시가 상품입니다.** 카드·괘·별자리는 브라우저의 규칙 코드가 먼저 정하고,
서버는 그 결과로 사행시(신탁시)를 짓습니다. 해설은 시를 풀어 주는 짧은 문장입니다.
뽑기·차트 계산·가격 잠금은 서버가 하지 않습니다.

- 모델: `3.5-flash-lite` (무료 등급, 2026-12-08 무아 님 확정 — "일단 라이트로 가도 될 것 같은데")
- 키: **여기에만** 있습니다. 브라우저(`js/poet-ai.js` · `js/ai-reading.js`)는 함수 주소만 알고 키는 모릅니다.
- 신탁시 모드의 응답은 `{ ok, form:"verse", mode, lines:[4], read, cache:false, prompt, ms, regen }` 입니다.
- 같은 카드·같은 차트는 손님 기기(localStorage)에 저장해 두고 다시 부르지 않습니다.
- 실패·한도 초과면 화면의 기존 문장(규칙 신탁시·풀이)이 그대로 남습니다.

## 1. 준비 (한 번)

```bash
# supabase CLI 설치 (이미 있으면 건너뜀)
npm i -g supabase          # 또는 brew install supabase/tap/supabase

cd /workspace/work/sr2     # 저장소 사본 (daonwave323-dot/starlit-room)

supabase login             # 브라우저로 한 번 로그인
supabase projects list     # 프로젝트가 없으면 새로 만든다 (무료 플랜)
supabase link --project-ref <프로젝트-ref>
```

> 아직 이 저장소에는 Supabase 프로젝트가 연결되어 있지 않습니다
> (`js/login.js` 에 `supabase.auth` 참조만 주석으로 있습니다).
> 프로젝트를 새로 만들면 `js/poet-ai.js` 의 ENDPOINT 한 줄을 그 주소로 바꿉니다.

## 2. 키 넣기 (키는 화면·저장소에 절대 넣지 않습니다)

```bash
supabase secrets set GEMINI_API_KEY="$(grep GEMINI_API_KEY /workspace/secrets/gemini.env | cut -d= -f2-)"
supabase secrets list      # GEMINI_API_KEY 가 보이는지 확인 (값은 가려집니다)
```

모델을 바꾸고 싶으면 같은 방식으로 `GEMINI_MODEL` 을 넣습니다(기본값 `gemini-3.5-flash-lite`).

## 3. 배포

```bash
supabase functions deploy verse --no-verify-jwt
```

`--no-verify-jwt` 가 꼭 필요합니다 — 사이트는 정적 페이지라 손님이 로그인하지 않고,
기본값(로그인 토큰 요구)으로 올리면 브라우저 호출이 401로 막힙니다.
주소는 `https://<프로젝트-ref>.supabase.co/functions/v1/verse` 입니다.

## 4. 사이트에 주소 넣기

`js/poet-ai.js` 첫머리의 한 줄만 바꿉니다.

```js
var ENDPOINT = 'https://<project-ref>.supabase.co/functions/v1/verse';
```

그리고 `index.html` 의 `css/poet-ai.css` · `js/poet-ai.js` 의 `?v=` 값을 올립니다(캐시 갱신).

## 5. 배포 확인 (실제로 시가 나오는지)

```bash
curl -s -X POST "https://<프로젝트-ref>.supabase.co/functions/v1/verse" \
  -H 'content-type: application/json' \
  -d '{"mode":"heart","name":"","heart":"가게를 옮길지 아직 못 정했다","keys":"문, 신발, 비"}'
```

`{"ok":true,"source":"ai","poem":{"title":"...","lines":["..."]},"today":"...","ms":...}` 이 나오면 성공입니다.
`{"ok":false,"code":"config"}` 이면 시크릿이 없고, `code:"quota"` 면 그날 무료 한도를 다 쓴 것입니다.

브라우저 확인: `https://daonwave323-dot.github.io/starlit-room/#/dream/heart`
→ 마음 한 줄 적고 '바드에게 들려주기' → 결과 아래 **'AI에게 새로 짓게 하기'**.

## 6. 로컬에서 먼저 검증하기 (배포 없이)

Deno 가 없어도 됩니다. node 26 이 타입을 그대로 실행합니다.

```bash
cd /workspace/work/sr2
export PATH=/workspace/toolchain/node-v26.13.1-linux-x64/bin:$PATH
export GEMINI_API_KEY="$(grep GEMINI_API_KEY /workspace/secrets/gemini.env | cut -d= -f2-)"

# (1) 함수 로직만 — 제미나이를 실제로 부릅니다
node --experimental-strip-types _dev/verse-local/sample.ts

# (2) 화면까지 — 정적 서버 + 함수 서버 + 헤드리스 크로미움
python3 _dev/verse-local/check.py
```

`check.py` 는 390px·1440px 화면, 꿈으로 짓기, 실패(서버 없음), 하루 한도 초과를 한 번에 찍고
스크린샷·시 전문을 `/workspace/work/verse-ai/shots/` · `run-*.log` 에 남깁니다.
_( `_dev/` 는 `.gitignore` 대상이라 저장소에는 올라가지 않습니다. 검증 도구는 작업 공간에만 둡니다. )_

## 7. 비용·한도

| 항목 | 값 |
|---|---|
| 모델 | `gemini-3.5-flash-lite` |
| 무료 등급 | 하루 500건 (무아 님 확정. 초과하면 함수가 `code:"quota"` 로 답하고 화면은 '오늘 바드가 지을 수 있는 시가 다 떨어졌어요'를 띄웁니다) |
| 한 번 누를 때 | 보통 1건, 금지 어미가 걸리면 2건 |
| 하루 손님 | 약 400편 (재생성 포함) |
| 유료로 넘어갈 때 | 같은 모델 유료 등급은 건당 몇 원 수준 — 붙이기 전에 무아 님 결정 |

## 8. 지켜야 할 선
- **키는 절대 `js/`·`index.html`·저장소에 넣지 않습니다.** 넣었는지 확인:
  ```bash
  grep -rn "AIza" --include=*.js --include=*.html --include=*.ts . | grep -v node_modules
  ```
  아무것도 안 나와야 합니다. `.gitignore` 에 `.env` 계열을 막아 두었습니다.
- 손님이 적은 글은 **버튼을 누를 때만** 구글로 갑니다. 화면에도 그렇게 적어 두었습니다
  ("누르면 적은 글과 지은 시가 바드의 서버(구글 제미나이)로 오간다").
- 신탁시 모드(`tarot` · `astro` · `oracle`)는 **유료 본문 안에서만** 만들어집니다. 결제 전 HTML/DOM에는 자리표시조차 없고,
  잠금 목차에 '미라의 신탁시 한 편' 같은 한 줄로만 예고합니다. 차트는 계산이 끝난 별자리·각도만 보내고
  생년월일·출생시간은 보내지 않습니다.
- 함수는 입력 길이를 자릅니다(이름 20 · 꿈 600 · 마음 200 · 사물 120자, 본문 4KB).
- 지침(`prompt.ts`)을 고치면 `PROMPT_VERSION` 도 함께 올립니다 — 응답에 찍혀 어느 지침으로 지었는지 남습니다.
- 사이트 주소가 늘면(예: `thestarlitroom.com`) `index.ts` 의 `ORIGINS` 에 그 주소를 더해야 브라우저 호출이 통과합니다.

## 9. 출시 전에 정할 것

- **하루 한도**: 지금은 제미나이 무료 등급(500건/일)에만 기대고 있습니다. 로그인이 없는 공개 함수라
  한 사람이 몰아 부르면 그날 한도가 먼저 닳습니다. 손님 기기(`localStorage`)나 IP 기준으로 하루 몇 편까지만
  허용하는 표(`verse_calls` 같은 테이블)를 둘지 무아 님이 정해야 합니다.
- **무료 경계**: 화면(`js/poet-ai.js`)은 AI 시를 앞 세 행까지만 보이고 나머지는 잠급니다(2026-12-11).
  정해진 시의 풀이는 첫 두 문장(정확히 두 줄)까지 무료이고, 남은 문장은 결제 뒤에만 DOM에 들어갑니다.
  AI 해설(`poet-comment`)은 결제 뒤에만 부르므로 무료 손님에게는 네트워크로도 나가지 않습니다.
- **지침 말투**: 2026-12-11 정본 5장(바드 = 느린 해요체)으로 바뀌었습니다. 검사기도 해요체를 요구합니다
  (`POLITE_END`, `validatePoem` 의 `wantPolite`). 미라 네 행은 `wantPolite: false` 로 반말을 그대로 씁니다.
- **풀이**: AI 시에는 아직 뜻풀이가 없습니다(정해진 시에만 있음). 한 번 호출에 시+풀이를 같이 받으면
  지침이 길어져 라이트가 흔들립니다 — 붙일지 판단 필요.
