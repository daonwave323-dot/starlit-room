/* 별빛 서재 · 주소 한 곳 (2026-12-04)
   ─────────────────────────────────────────────────────────────
   사이트 주소를 쓰는 곳은 전부 이 파일 하나를 봅니다.
   지금 정본은 GitHub Pages 주소입니다(도메인은 나중에 살 때 이 한 줄만 바꾸면 됩니다).
   바꿀 때는 아래 url·host·short 세 값만 고치고, tools/build-seo.py 를 한 번 돌리면
   canonical · og:url · og:image · sitemap.xml · robots.txt · 공유 안내 페이지가 함께 맞춰집니다.
*/
window.SITE = {
  name: '별빛 서재',
  url: 'https://daonwave323-dot.github.io/starlit-room/',   /* 끝에 / 를 붙입니다 */
  host: 'daonwave323-dot.github.io/starlit-room',            /* 카드에 한 줄로 찍히는 주소 */
  short: '별빛 서재 · STARLIT ROOM'
};
