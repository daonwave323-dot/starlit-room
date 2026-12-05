/* 달빛 서재 · 원고 연결표 (2026-12-02)
   어느 화면이 어느 원고 파일을 읽는지 한 곳에 적어 둡니다.
   원본은 work/달빛 서재-콘텐츠/*.json 이고, 같은 내용을 data/content/ 에 그대로 복사해 두었습니다.
   data/content/real.js 가 그 JSON 을 동기로 실어 window.REAL 로 올리고,
   js/content-real.js 가 아래 표대로 화면에 붙입니다. (fetch 대기 없이 첫 문장이 바로 뜹니다) */
window.CONTENT_MANIFEST = {
  base: 'data/content/',
  loader: 'data/content/real.js',
  files: {
    zodiac: 'daily-zodiac.json',
    branch: 'daily-branch.json',
    bait: 'bait-signs.json',
    tarot: 'tarot-78.json',
    readings: 'readings-daily.json',
    gunghap: 'premium-gunghap.json',
    newyear: 'newyear-2027.json',
    topics: 'topics.json',
    categories: 'categories.json',
    saju: 'saju.json'
  },
  /* 상품 → 원고 → 화면에 쓰는 자리 */
  products: {
    'today-line': { file: 'daily-zodiac.json', uses: '무료 카드(온도 게이지·한 줄) + 띠 한 줄(daily-branch)' },
    today: { file: 'readings-daily.json', uses: '무료 1~2문장 + 잠금 4단(온도 근거·세 박자/이레·주의·질문)' },
    sign: { file: 'bait-signs.json', uses: '무료 카드(키워드·한 줄·강점·잘 맞는/부딪히는 셋)' },
    'tarot-today': { file: 'tarot-78.json', uses: '카드 이름·키워드·정방향 문장' },
    'tarot-three': { file: 'tarot-78.json', uses: '세 장 정방향·연애·직장·초점' },
    love: { file: 'premium-gunghap.json', uses: '6축 채점표·12개월·분기·주의·질문 답변' },
    newyear: { file: 'newyear-2027.json', uses: '별자리·띠 테마 + 12개월·분기·주의·질문' },
    'chart-romance': { file: 'topics.json', uses: '별자리별 연애운' },
    'chart-work': { file: 'topics.json', uses: '별자리별 직장운' },
    'chart-money': { file: 'topics.json', uses: '별자리별 재물운' },
    chart: { file: '(engine/astro.js)', uses: '출생차트 계산 — 사주 원고(saju.json)는 일간(만세력) 엔진이 없어 붙이지 않음' },
    ziwei: { file: '(없음)', uses: '자미두수는 원고 목차만 있어 그대로 준비 중' }
  }
};
