# old-style — 타로 카드 톤 옛 판화 그림 (2026-12-01)

『별빛 서재』의 그림을 타로 카드(`work/starlit-room/tarot/tarot_major_17_star.png`)와 같은
옛 판화 톤으로 다시 그린 결과물입니다. 기준 팔레트는 `work/starlit-room/package/인계-패키지-20261201/02-제작-규격.md` 4장(딥그린·크림·금)을 따릅니다.

## 별자리 12궁 (512×512 JPG)

| 파일 | 쓰는 곳 |
|---|---|
| `zodiac_01_aries.jpg` … `zodiac_12_pisces.jpg` | 대문 `#signs` 12칸, 별자리 상세 머리, `js/data.js`의 `icon` |

- 크림 종이 바탕 · 금선 이중 테두리 · 아래 월계관 · 작은 별과 초승달 · 먹빛 세필 해칭. 글자 없음.
- 01 양자리를 기준 원본으로 두고 나머지 11개를 `images --edit`로 이어 그려 테두리·종이·선 굵기를 통일했습니다.
- 1254×1254 원본은 `_dev/art-src/zodiac_XX.png`에 있습니다(웹에는 512 JPG만 둡니다).

## 행성 상징 10종 (256×256 PNG·투명)

`planet_01_sun.png` · `02_moon` · `03_mercury` · `04_venus` · `05_mars` · `06_jupiter` · `07_saturn` · `08_uranus` · `09_neptune` · `10_pluto`

- 종이를 알파로 지워 목록·범례 위에 바로 얹을 수 있게 했습니다. 26px에서도 형태가 남습니다.
- 쓰는 곳: `wheel.html` 원판 아래 `.planetkey`(행성 상징 띠).
- 원본: `_dev/art-src/planet_XX.png`, 태양은 `_test-sun.png`.

## 장식 3종

| 파일 | 크기 | 쓰는 곳 |
|---|---|---|
| `deco-divider.png` | 912×95 (투명) | 대문 값 섹션 위 구분선 (`.rule-art`) |
| `deco-emblem.jpg` | 512×512 | 대표 상품 카드 머리 문장 (`.card-emblem`) |
| `deco-moonphases.png` | 1000×122 (투명) | 대문 커버 아래 달의 위상 띠 (`.moonstrip`) |

## 차트 원판 (판화)

- 원본 시안: `chart-wheel-02-light.png`(크림 바탕, 기본) · `chart-wheel-01.png`(진한 판). **손대지 않고 보관합니다.**
- 웹이 쓰는 것은 원본에서 뽑은 두 장입니다.
  - `chart-wheel-0N-frame.webp` — 장식 틀. 원판 자리는 종이색으로 메워 둠
  - `chart-wheel-0N-disc.webp` — 12궁 원반. 좌우 반전(12궁이 반시계 방향이 되게) + 원형 알파
- 원판은 상승궁이 9시에 오도록 돌려 얹고, 그 위에 하우스 커스프·행성·각도선을 같은 각도식으로 그립니다 (`js/wheel.js` `buildWheel`).
- 판을 바꾸려면 `js/wheel.js`의 **`var PLATE_KEY = '02';` 한 줄만** `'01'`로 고치면 됩니다.
- 정렬 확인: `wheel.html?grid=1` — 12궁 경계선(빨강)과 판화의 칸 경계가 겹치는지 볼 수 있습니다.
- 만든 방법: `_dev/prep_plates.py` (반전·분리·측정), 측정값은 `_dev/measure/plate-measure.json`.

## 하늘 띠 (교체)

`static/img/sky-band-1600x500.png` — 옛 천문도 판화 톤으로 다시 그려 교체했습니다.
원본은 `static/img/_backup/sky-band-1600x500-orig.png`에 있습니다.

## 그림 생성 프롬프트

- 별자리: `_dev/gen_zodiac.sh` (01 양자리 메달리온을 `--edit` 참조로 11개 이어 그리기)
- 행성: `_dev/gen_planets.sh` (태양을 기준으로 이어 그리기)
- 납품판 가공(512·투명·크롭): `_dev/finish_art.py`
