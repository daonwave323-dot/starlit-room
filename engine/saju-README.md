# 사주 만세력 계산 엔진 — 붙이는 방법

『달빛 서재』 사주 상품용 계산 엔진입니다. **새 파일만 추가했고 기존 화면 코드(index.html · css · js/*.js)는 건드리지 않았습니다.**
연결은 아래 세 줄을 넣는 것으로 끝납니다.

```html
<script src="engine/astro.js"></script>
<script src="engine/saju-data/lunar-table.js"></script>
<script src="engine/saju.js"></script>
```

```js
const r = SaJu.compute({ y: 1990, m: 5, d: 15, h: 10, mi: 30, gender: 'male', lat: 37.5665, lon: 126.978 });
// r.ok === true → r.summary.text = '경오년 신사월 경진일 신사시', r.ilgan.id = 'gyeong'
```

사주 원고(`work/달빛 서재-콘텐츠/saju.json`)와의 연결은 `r.forContent` 를 그대로 쓰면 됩니다.
`ilgan[].id`(gap·eul·byeong…), `elements[].id`(mok·hwa·to·geum·su) 가 원고 키와 같습니다.

---

## 1. 파일

| 파일 | 역할 |
|---|---|
| `engine/saju.js` | 계산 엔진 본체 (추가) |
| `engine/saju-data/lunar-table.js` | KASI 공개 음양력 표, 음력 1899~2050 (추가) |
| `engine/saju-test.js` | 검증 스크립트 (추가, `node engine/saju-test.js`) |
| `engine/astro.js` | 기존 서양 점성술 엔진을 **읽기만** 해서 재사용 (태양 황경·율리우스일·시간대 표) |

`engine/saju.js` 는 `astro.js` 의 `apparentGeo('sun', jd)`, `julianDay`, `jdToDate`, `zoneOffsetMinutes`, `localToUTC` 만 가져다 씁니다. astro.js 는 한 줄도 고치지 않았습니다.

## 2. 계산하는 것

| 항목 | 방법 | 근거 표시 |
|---|---|---|
| 음력 ↔ 양력 | KASI 공표 대조표를 표로 내장. 규칙으로 다시 계산하지 않음 | `meta.lunarSource` |
| 24절기 시각 | 태양 겉보기 황경(astro.js VSOP87D)이 목표 황경이 되는 UT 시각을 이분법으로 탐색 | `solarTerms(y)` · `pillars.*.evidence` |
| 년주 | **입춘** 시각 기준 | `pillars.year.evidence` |
| 월주 | **節(입춘·경칩·청명·입하·망종·소서·입추·백로·한로·입동·대설·소한)** 기준 + 오호둔 | `pillars.month.evidence` |
| 일주 | 율리우스일 + 49 → 60갑자 (1900-01-01 = 갑술일 앵커) | `pillars.day.evidence` |
| 시주 | 진태양시(경도 1°=4분, 선택적으로 균시차) → 시지, 오서둔으로 시천간 | `time` · `pillars.hour.evidence` |
| 일간 | 일주 천간 10종 | `ilgan` |
| 오행 분포 | 8글자 단순 개수 + 지장간 가중(정기 0.6·그 밖 0.2) | `elements` |
| 십신 | 네 기둥 천간 + 지지 정기, 일간 기준 | `tenGods` |
| 대운 | 양남음녀 순행·음남양녀 역행, 3일=1년 | `daewoon` |
| 세운·월운 | 입춘 기준 사주년 + 12절기 달 | `sewoon` · `wolwoon` |

## 3. 입력

```js
SaJu.compute({
  calendar: 'solar',   // 'solar'(기본) | 'lunar'
  y: 1990, m: 5, d: 15,
  leap: false,         // 음력 윤달일 때만 true
  h: 10, mi: 30, s: 0, // 출생 시각(그 지역 표준시). 문자열도 됨
  timeKnown: true,     // false 면 시주를 비우고 세 기둥만
  gender: 'male',      // 'male' | 'female' | 'unknown'  ← 대운에 필요
  lat: 37.5665, lon: 126.978,   // 출생지 위경도(동경 +)
  zone: 'Asia/Seoul',  // 또는 {utcOffsetMinutes:540} 또는 540
  trueSolar: 'longitude', // 'longitude'(기본) | 'longitude+equation'(균시차 포함) | 'none'
  ziHour: 'jo',        // 'jo' 조자시(기본, 23시부터 다음 날) | 'ya' 야자시
  dayBoundary: 'standard', // 'standard'(기본, 시계 날짜로 일주) | 'trueSolar'
  daewoonCount: 8,     // 대운 개수(기본 8)
  now: '2026-12-02'    // 세운·월운 기준일(기본 오늘)
});
```

기본값은 **한국 만세력 관행**에 맞췄습니다.
· 시주는 진태양시, 일주는 시계 날짜(단 23시대는 조자시 규칙)
· 년·월 경계는 절입 시각과의 **실제 시각** 비교라 경도 보정으로 달라지지 않습니다(보정은 시각 이름표만 바꿈).

## 4. 출력 (화면이 쓰는 순서)

```js
{
  ok: true, version: '1.0.0',
  birth: { solar:{y,m,d,h,mi,s}, lunar:{y,m,d,leap,text,daysInMonth}, offsetMinutes },
  time:  { standard, offsetMinutes, longitudeCorrectionMinutes, equationOfTimeMinutes,
           totalCorrectionMinutes, trueSolar, trueSolarDate, applied, note },
  pillars: {
    year:  { ganzi:'경오', hanja:'庚午', index, stem:{i,ko,hanja,element,id,koFull},
             branch:{i,ko,hanja,element,animal}, hidden:['병','기'], evidence, term },
    month: { … }, day: { … }, hour: { … } | null
  },
  summary: { text:'경오년 신사월 경진일 신사시', pillars:'경오 신사 경진 신사',
             year, month, day, hour, ilgan:'경금', daewoon:'임오 · 계미 · 갑신 · 을유', sajuYear:1990 },
  ilgan: { index, id:'gyeong', ko:'경금', hanja:'庚', element:'금', elementId:'geum', yinYang:'양' },
  elements: { count:{목:0,화:3,토:1,금:4,수:0}, weighted:{…}, list:[{ko,id,count,weighted}],
              many:['금'], few:['목','수'], missing:['목','수'], chars:8, note },
  tenGods: { per:{ year:{stem:'비견',branch:'정인'}, … }, count:{비견:1,…}, note },
  daewoon: { direction:'순행', directionBasis:'양년(경오) 남자 → 순행',
             startAge:{years:7,months:3,days:17,exactYears:7.3}, startDate:'1997-08-31', baseTerm,
             ageType:'만 나이(소수). ageFromKorean 은 세는나이.',
             list:[{ n:1, ganzi:'임오', hanja, index, ageFrom:7.3, ageTo:17.3, ageFromKorean:8,
                     from:'1997-08-14', to:'2007-08-13', fromYear, toYear, stem:'임수', branch:'오' }, …8개] },
  sewoon: { year:2026, ganzi:'병오', hanja, index, stem:'병화', branch:'오', tenGodStem, tenGodBranch, note },
  wolwoon: [ { month:1, branch:'인', ganzi:'경인', term:'입춘', from:'2026-02-04', to:'2026-03-04' }, …12개 ],
  terms: { ipchun:{name, jdUT, text}, monthTerm:{…}, nextTerm:{…} },
  forContent: { ilganId:'gyeong', elementCounts:{mok,hwa,to,geum,su}, manyElements:[…], fewElements:[…], note },
  warnings: [],  // 'time_unknown' | 'no_coordinates' | 'near_term_boundary' | 'gender_required_for_daewoon' …
  meta: { engine, lunarSource, solarTermMethod, dayPillarRule, range }
}
```

실패할 때는 **값을 만들지 않고** 이유만 돌려줍니다.

```js
{ ok:false, error:'out_of_range', message:'지원 범위 밖입니다. 양력 1900-01-01 ~ 2050-12-31 만 계산합니다.' }
```

`error` 값: `out_of_range` · `invalid_date` · `invalid_time` · `lunar_table_missing` · `solar_term_failure` · `missing_dependency`

## 5. 지원 범위

| 구분 | 범위 |
|---|---|
| 양력 | 1900-01-01 ~ 2050-12-31 |
| 음력 | 1899-01-01 ~ 2050-11-18 (그 뒤는 양력 2050-12-31 이전이라 실제 입력되지 않음) |
| 절기 | 범위 안 아무 해나 계산 (VSOP87D 는 1800~2200 권장) |
| 음양력 표 | KASI 공표값. 표에 없는 날짜는 오류로 돌려줌 |

## 6. 검증 결과 (`node engine/saju-test.js`)

2026-12-02 실행 — **총 643건, 통과 643, 실패 0.**

| 검사 | 건수 | 결과 |
|---|---|---|
| [1] 음양력 변환 (KASI 대조표, 음→양·양→음·달 길이) | 53건 × 3 = 159 | 전부 통과 |
| [2] 일진 60갑자 (KASI 공표 일진 30건 + 1900-01-01 앵커) | 31 | 전부 통과 |
| [3] 24절기 시각 (KASI 달력자료 2021~2028) | 192 | 전부 통과, **최대 차이 57초** |
| [4] 사주 네 기둥 (공개 만세력 대조) | 10 | 전부 통과 |
| [5] 경계·오류 처리 | 10 | 전부 통과 |
| [6] 절입 경계에서 월주·년주 전환 (10개 해 × 24절기) | 240 | 전부 통과 |
| [7] 전 기간 음↔양 왕복 (1900-01-31~2050-12-31) | 55,122일 | 실패 0 |

사주 네 기둥 대조표 (참조: 시크릿사주 만세력 https://secretsaju.com/manseryeok, 2026-12-02 화면값):

| 출생(양력) | 성별 | 참조 사이트 | 우리 엔진 | 일치 |
|---|---|---|---|---|
| 1990-05-15 10:30 | 남 | 경오 신사 경진 신사 | 경오 신사 경진 신사 | ○ |
| 1985-03-10 00:30 | 여 | 을축 기묘 무신 임자 | 을축 기묘 무신 임자 | ○ |
| 2000-01-01 12:30 | 남 | 기묘 병자 무오 무오 | 기묘 병자 무오 무오 | ○ |
| 1955-08-15 23:40 | 여 | 을미 갑신 무신 계해 | 을미 갑신 무신 계해 | ○ |
| 2024-02-04 12:40 | 여 | 계묘 을축 무술 무오 | 계묘 을축 무술 무오 | ○ |

추가로, 음양력 표 전체(55,122일)를 독립 구현(korean-lunar-calendar, KARI 자료 기반)과 대조해 불일치 0건이었습니다(표를 만들 때 1회, 테스트는 자체 왕복).

## 7. 남은 한계 (미검증·알아 둘 것)

1. **절기 시각 정밀도 ±1분** — KASI 공표값과 최대 57초 차이. 절입 3분 안에 태어난 사람은 `warnings` 에 `near_term_boundary` 가 붙습니다(만세력마다 결과가 갈리는 구간). 화면에서 이 경고를 보여 주세요.
2. **1948~1960년대 서머타임·표준시 변경** — `zone:'Asia/Seoul'` 이면 astro.js 의 tz 표(1908~1911 UTC+8:30, 1954~1961 UTC+8:30, 1948~1960·1987~1988 서머타임)를 적용합니다. 1955년 사례로 공개 만세력과 일치를 확인했지만, 이 기간 전체를 공개 만세력과 1:1로 대조하지는 못했습니다(미검증).
3. **조자시/야자시 기본값** — 기본은 `'jo'`(조자시). 시크릿사주 등은 야자시 기준이라 **23시대 출생에서 일주가 하루 달라질 수 있습니다.** 화면에서 옵션으로 노출하거나, 서비스 기준을 하나 정해 고정하세요.
4. **일주 경계** — 기본은 시계 날짜(`dayBoundary:'standard'`). 진태양시 자정으로 넘기는 기준을 쓰려면 `'trueSolar'` 로 바꾸세요.
5. **균시차** — 기본은 경도 보정만. `trueSolar:'longitude+equation'` 이면 Meeus 근사식(±30초)으로 더합니다.
6. **오행 가중치·십신 지지** — 오행 가중은 관행 근사(정기 0.6·그 밖 0.2)이고, 지지 십신은 정기만 봅니다. 유파에 따라 달라질 수 있는 부분이라 `note` 로 명시해 두었습니다.
7. **대운 시작 나이** — 3일=1년 환산(만 나이 소수)입니다. 세는나이는 `ageFromKorean` 에 있습니다.
8. **시각 미상** — 시주를 비우고(`pillars.hour = null`) 세 기둥만 계산합니다. 이때 대운은 정오 기준 절기 거리로 계산되므로 `warnings` 에 `time_unknown` 이 붙습니다.
9. **음력 표 범위** — 1899~2050. 2050년 음력 12월 이후는 표에 없어 계산되지 않습니다.
10. **GPL 코드 미사용** — 스텔라리움 등 GPL 구현은 값 대조 참고만 했고 코드를 복사하지 않았습니다. 절기·황경 계산은 기존 우리 astro.js 를 그대로 씁니다.

## 8. 이 엔진을 쓰는 화면 흐름(참고)

```
입력(생년월일·시각·성별·출생지) → SaJu.compute(...)
  → r.summary.text 로 무료 요약 한 줄
  → r.ilgan / r.forContent 로 saju.json 의 일간·오행 문단 조립
  → 잠금 뒤 r.pillars.*.evidence, r.tenGods, r.daewoon.list 로 심화
  → r.warnings 에 'near_term_boundary' 가 있으면 "절입 경계라 유파에 따라 다를 수 있어요" 안내
```
