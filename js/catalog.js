/* 별빛서재 · 상품 한 곳 (2026-12-07 · 가격 세 단 확정판)
   값은 세 단입니다 — 2,900(단독 전부) · 9,900(타고난 성향 심화) · 29,900(종합 리포트).
   방마다 단독 상품은 모두 2,900원입니다. 다른 상품에 옵션으로 붙을 때도 2,900원을 더합니다.
   2,900원 아래 단가와 그 사이 값(예전 단가들)은 쓰지 않습니다(2026-12-07 무아 님 확정 — "기본 다 2,900원으로").
   타로는 한 장도 세 장도 2,900원입니다.
   궁합은 단품 2,900으로 따로 팝니다 — 종합 리포트에 묶지 않습니다.
   종합 리포트(29,900)는 궁합을 뺀 나머지를 교차한 풀이 + PDF 소장본입니다.
   값은 이 파일에서만 고칩니다. */
window.CATALOG = {
  categories: [
    { id: 'today', ko: '루나의 수정구', sub: '고민을 고르고 수정구를 문질러 보세요', art: 'assets/img/poses/lantern.jpg', tone: 'warm' },
    { id: 'tarot', ko: '타로', sub: '78장에서 한 장 또는 세 장', art: 'assets/img/poses/mira-cards.jpg', tone: 'deep' },
    { id: 'sign', ko: '별자리', sub: '12별자리 해설과 올해', art: 'assets/img/poses/skymap.jpg', tone: 'night' },
    { id: 'saju', ko: '내 차트', sub: '사주와 출생차트', art: 'assets/img/poses/staff.jpg', tone: 'warm' },
    { id: 'love', ko: '궁합', sub: '두 사람의 별을 겹쳐', art: 'assets/img/poses/thread.jpg', tone: 'rose' },
    { id: 'all', ko: '종합 리포트', sub: '교차 풀이와 PDF 소장본', art: 'assets/img/poses/two-stars.jpg', tone: 'gold' }
  ],

  products: [
    /* 2,900 — 단독 기본 풀이 */
    { id: 'today', cat: 'today', ko: '오늘의 운세', sub: '오늘 온도와 한 줄, 하루 세 박자와 이번 주',
      price: 2900, art: 'assets/img/poses/lantern.jpg', needs: 'birth', kind: 'today' },
    { id: 'sign', cat: 'sign', ko: '내 별자리', sub: '성격·관계·일·돈, 그리고 올해 남은 달',
      price: 2900, art: 'assets/img/poses/skymap.jpg', needs: 'birth', kind: 'sign' },
    { id: 'chart', cat: 'saju', ko: '내 차트', sub: '사주 네 기둥 · 출생차트 · 오행 · 대운',
      price: 2900, art: 'assets/img/poses/staff.jpg', needs: 'birth', kind: 'chart' },   /* 인장은 2,900 상품에 붙이지 않습니다(2026-12-06 원강 님 지시 — 9,900·29,900 끝에만) */
    { id: 'love', cat: 'love', ko: '궁합', sub: '두 사람의 여섯 축과 열두 달',
      price: 2900, art: 'assets/img/poses/thread.jpg', needs: 'love', kind: 'love' },
    { id: 'celebs', cat: 'sign', ko: '유명인 차트', sub: '같은 별자리 120명의 태양·달·오행',
      price: 2900, art: 'assets/img/poses/two-stars.jpg', needs: 'none', kind: 'celebs' },

    /* 타로 — 한 장도 세 장도 2,900 (2026-12-07 무아 님 확정). 인장은 9,900·29,900 상품에만. */
    { id: 'tarot-one', cat: 'tarot', ko: '한 장 타로', sub: '한 장으로 오늘을 읽기',
      price: 2900, art: 'assets/img/poses/deck-raise.jpg', needs: 'birth', kind: 'tarot-one' },
    { id: 'tarot-three', cat: 'tarot', ko: '세 장 타로', sub: '지나온 것 · 지금 자리 · 앞으로',
      price: 2900, art: 'assets/img/poses/mira-cards.jpg', needs: 'birth', kind: 'tarot-three' },

    /* 시인의 방 — 바드가 짓는 시 한 편 2,900 (2026-12-07) */
    { id: 'poet', cat: 'all', ko: '시 한 편', sub: '바드가 꿈과 마음으로 짓는 시',
      price: 2900, art: 'static/rooms/dream.jpg', needs: 'none', kind: 'poet' },

    /* 2,900 — 항목별 잠금 (2026-12-03) */
    { id: 'calendar', cat: 'today', ko: '날짜별 상세', sub: '이번 달 날짜를 눌러 보는 상세 풀이',
      price: 2900, art: 'assets/img/poses/lantern.jpg', needs: 'birth', kind: 'calendar' },

    /* 오라클 한 장 — 2,900 (2026-12-07) · 세 장 — 2,900 (2026-12-13) */
    { id: 'oracle-one', cat: 'saju', ko: '오라클 한 장', sub: '55장 가운데 한 장이 건네는 한 마디',
      price: 2900, art: 'assets/img/poses/skymap.jpg', needs: 'none', kind: 'oracle' },
    { id: 'oracle-three', cat: 'saju', ko: '오라클 세 장', sub: '상황·조언·결과 세 장이 잇는 한 편',
      price: 2900, art: 'assets/img/poses/skymap.jpg', needs: 'none', kind: 'oracle3' },

    /* 연금술 — 단독 풀이 2,900 (2026-12-07) · 원소 궁합 해설 2,900 (2026-12-04) */
    { id: 'alchemy', cat: 'all', ko: '연금술 단독 풀이', sub: '프리마 마테리아 · 삼원질 · 덕목 · 단계 · 조작법',
      price: 2900, art: 'static/rooms/alchemy.jpg', needs: 'birth', kind: 'alchemy' },
    { id: 'elements-love', cat: 'all', ko: '원소 궁합 해설', sub: '두 사람의 원소 비율과 관계 해설',
      price: 2900, art: 'assets/img/poses/two-stars.jpg', needs: 'birth', kind: 'elements-love' },

    /* 9,900 — 타고난 성향 심화 */
    { id: 'chart-deep', cat: 'saju', ko: '타고난 성향 심화', sub: '재능·적성과 과하게 쓸 때의 약점',
      price: 9900, art: 'assets/img/poses/staff.jpg', needs: 'birth', kind: 'chart', addons: ['seal'] },

    /* 29,900 — 교차 풀이 + PDF 소장본 (궁합은 넣지 않습니다) */
    { id: 'full', cat: 'all', ko: '종합 리포트', sub: '오늘 · 별자리 · 차트를 겹쳐 읽은 한 권 + PDF',
      price: 29900, art: 'assets/img/poses/two-stars.jpg', needs: 'birth', kind: 'full', later: true,
      addons: ['seal'] },

    /* 내 차트 끝에서 이어 보는 주제 — 각각 단품 2,900 */
    { id: 'chart-romance', cat: 'saju', ko: '연애운', sub: '끌리는 방식과 열두 달',
      price: 2900, art: 'assets/img/poses/mirror.jpg', needs: 'birth', kind: 'romance', topic: true },
    { id: 'chart-work', cat: 'saju', ko: '직장운', sub: '일의 자리와 열두 달',
      price: 2900, art: 'assets/img/poses/quill.jpg', needs: 'birth', kind: 'work', topic: true },
    { id: 'chart-money', cat: 'saju', ko: '재물운', sub: '들어오고 나가는 자리와 열두 달',
      price: 2900, art: 'assets/img/poses/pouch.jpg', needs: 'birth', kind: 'money', topic: true }
  ]
};
