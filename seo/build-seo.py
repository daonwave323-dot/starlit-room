#!/usr/bin/env python3
"""별빛 서재 · 검색·공유 메타 생성기 (2026-12-04)
   주소는 js/site-config.js 한 곳에서 읽습니다. 도메인을 사면 그 파일의 url·host만 고치고
   이 스크립트를 한 번 돌리면 canonical · og:url · og:image · sitemap.xml · robots.txt ·
   공유 안내 페이지(s/*.html)가 함께 맞춰집니다.
   dream/ 폴더의 꿈해몽 정적 페이지는 폴더를 훑어 sitemap 에 자동으로 넣습니다
   (페이지 자체의 canonical 은 seo/build-dream-static.py 가 같은 설정으로 다시 씁니다).

   실행: python3 seo/build-seo.py
"""
import os, re, json, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = os.path.join(ROOT, 'js/site-config.js')


def read_cfg():
    s = open(CFG, encoding='utf-8').read()
    def pick(key):
        m = re.search(r"%s:\s*'([^']*)'" % key, s)
        return m.group(1) if m else ''
    url = pick('url')
    if not url.endswith('/'):
        url += '/'
    return {'name': pick('name'), 'url': url, 'host': pick('host'), 'short': pick('short')}


CFG_V = read_cfg()
BASE = CFG_V['url']
NAME = CFG_V['name']

PAGES = [
    {'path': 's/elements.html', 'app': '../#/elements', 'img': 'og-elements.png',
     'title': '원소 균형 진단 — ' + NAME,
     'desc': '불·물·공기·흙으로 나눈 원소 비율과 가장 덜 쓰는 원소 세 줄, 타로 수트 한 장. 생년월일시만 넣으면 무료로 봅니다.',
     'h1': '원소 균형 진단', 'lead': '생년월일시만 넣으면 무료로 봅니다.',
     'ld': {'@context': 'https://schema.org', '@type': 'Service', 'name': '원소 균형 진단',
            'serviceType': '점성술 기반 자기 이해 콘텐츠',
            'description': '출생차트의 행성과 상승궁을 네 원소로 나눠 비율과 덜 쓰는 원소를 읽는 무료 진단.',
            'provider': {'@type': 'Organization', 'name': NAME, 'url': BASE},
            'areaServed': 'KR', 'inLanguage': 'ko-KR'}},
    {'path': 's/tarot.html', 'app': '../#/tarot', 'img': 'og-tarot.png',
     'title': '타로 — ' + NAME,
     'desc': '78장에서 한 장, 또는 세 장. 고른 카드의 해설을 한 페이지에 이어 읽습니다.',
     'h1': '타로 · 오늘의 카드', 'lead': '78장에서 한 장, 또는 세 장.',
     'ld': {'@context': 'https://schema.org', '@type': 'Service', 'name': '타로 리딩',
            'serviceType': '타로 카드 해설 콘텐츠',
            'description': '78장 가운데 한 장 또는 세 장을 골라 해설을 읽는 콘텐츠.',
            'provider': {'@type': 'Organization', 'name': NAME, 'url': BASE},
            'areaServed': 'KR', 'inLanguage': 'ko-KR'}},
    {'path': 's/full.html', 'app': '../#/full', 'img': 'og-full.png',
     'title': '종합 리포트 — ' + NAME,
     'desc': '오늘·별자리·차트를 겹쳐 읽은 한 권과 PDF 소장본. 19,900원.',
     'h1': '종합 리포트', 'lead': '오늘 · 별자리 · 차트를 겹쳐 읽은 한 권과 PDF 소장본 · 19,900원',
     'ld': {'@context': 'https://schema.org', '@type': 'Product', 'name': '종합 리포트',
            'description': '오늘·별자리·차트를 겹쳐 읽은 한 권과 PDF 소장본.',
            'brand': {'@type': 'Organization', 'name': NAME, 'url': BASE},
            'offers': {'@type': 'Offer', 'price': '19900', 'priceCurrency': 'KRW',
                       'availability': 'https://schema.org/InStock'}}},
]

STYLE = """
:root{color-scheme:only light;--ink:#1C2018;--deep:#1E3A31;--mid:#2F5445;--leaf:#4E6E5C;--gold:#C9B78A;--gold-d:#8C6B22;--cream:#FBF3DC;--cream2:#EFE4C8;--page:#F6F7F4}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--page);color:var(--ink);font-family:"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;
  font-size:15px;line-height:1.75;letter-spacing:-.01em;word-break:keep-all;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px}
.wrap{width:100%;max-width:430px;padding:22px 20px 20px;border:1px solid var(--gold);border-radius:18px;background:var(--cream)}
.k{font-size:9px;font-weight:800;letter-spacing:.2em;color:var(--gold-d)}
h1{margin-top:6px;font-family:"Nanum Myeongjo","Batang",serif;font-size:24px;line-height:1.35;color:var(--deep)}
.lead{margin-top:8px;font-size:12.5px;line-height:1.75;color:var(--leaf)}
.img{margin-top:14px;border:1px solid var(--gold);border-radius:12px;overflow:hidden;background:var(--cream2)}
.img img{display:block;width:100%;height:auto}
.btn{display:flex;align-items:center;justify-content:center;min-height:46px;margin-top:15px;border:1px solid var(--deep);
  border-radius:13px;background:var(--deep);color:var(--cream);font-size:13.5px;font-weight:800;text-decoration:none}
.note{margin-top:10px;font-size:10.5px;line-height:1.65;color:#8C9A93}
.note a{color:var(--mid)}
"""


def head_block(p):
    img = BASE + 'assets/img/og/' + p['img']
    url = BASE + p['path']
    return f"""<link rel="canonical" href="{url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{p['title']}">
<meta property="og:description" content="{p['desc']}">
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="675">
<meta property="og:url" content="{url}">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{p['title']}">
<meta name="twitter:description" content="{p['desc']}">
<meta name="twitter:image" content="{img}">
<script type="application/ld+json">{json.dumps(p['ld'], ensure_ascii=False)}</script>"""


def landing(p):
    img = BASE + 'assets/img/og/' + p['img']          # og:image 용(절대)
    rel = '../assets/img/og/' + p['img']               # 페이지 안 그림(상대)
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="only light">
<meta name="theme-color" content="#FBF3DC">
<title>{p['title']}</title>
<meta name="description" content="{p['desc']}">
{head_block(p)}
<style>{STYLE}</style>
</head>
<body>
<main class="wrap">
  <p class="k">별빛 서재 · STARLIT ROOM</p>
  <h1>{p['h1']}</h1>
  <p class="lead">{p['lead']}</p>
  <div class="img"><img src="{rel}" width="1200" height="675" alt="{p['h1']} 미리보기"></div>
  <a class="btn" href="{p['app']}">별빛 서재에서 열기</a>
  <p class="note">잠시 뒤 자동으로 열립니다. 열리지 않으면 위 버튼을 눌러 주세요.<br>
    <a href="../">별빛 서재 처음으로</a></p>
</main>
<script>setTimeout(function () {{ location.replace('{p['app']}'); }}, 1800);</script>
</body>
</html>
"""


HOME_SEO = f"""<link rel="canonical" href="{BASE}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{NAME} — 오늘의 운세와 타로">
<meta property="og:description" content="점성술과 타로. 고른 축의 화면이 한 장씩 넘어갑니다. 앞부분은 무료, 깊은 부분만 결제합니다.">
<meta property="og:image" content="{BASE}assets/img/og/og-home.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="675">
<meta property="og:url" content="{BASE}">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{NAME} — 오늘의 운세와 타로">
<meta name="twitter:description" content="점성술과 타로. 앞부분은 무료, 깊은 부분만 결제합니다.">
<meta name="twitter:image" content="{BASE}assets/img/og/og-home.png">
<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@graph": [
    {"@type": "WebSite", "@id": BASE + "#website", "url": BASE, "name": NAME, "inLanguage": "ko-KR",
     "publisher": {"@id": BASE + "#org"}},
    {"@type": "Organization", "@id": BASE + "#org", "name": NAME, "url": BASE,
     "logo": {"@type": "ImageObject", "url": BASE + "static/luna/avatar-256.png", "width": 256, "height": 256}}
]}, ensure_ascii=False)}</script>"""


def write_index_seo():
    p = os.path.join(ROOT, 'index.html')
    s = open(p, encoding='utf-8').read()
    begin = '<!-- SEO:BEGIN'
    end = '<!-- SEO:END -->'
    if begin not in s or end not in s:
        raise SystemExit('index.html 에 SEO:BEGIN / SEO:END 표시가 없습니다.')
    i = s.index(begin); i = s.index('-->', i) + 3
    j = s.index(end)
    s = s[:i] + '\n' + HOME_SEO + '\n' + s[j:]
    open(p, 'w', encoding='utf-8').write(s)
    print('index.html SEO 블록 갱신')


def build_pages():
    for p in PAGES:
        fp = os.path.join(ROOT, p['path'])
        os.makedirs(os.path.dirname(fp), exist_ok=True)
        open(fp, 'w', encoding='utf-8').write(landing(p))
        print('saved', p['path'])


def sitemap():
    today = datetime.date.today().isoformat()
    urls = [(BASE, '1.0'), (BASE + 's/elements.html', '0.9'), (BASE + 's/tarot.html', '0.9'),
            (BASE + 's/full.html', '0.8'), (BASE + 'terms.html', '0.3')]
    freed = os.path.join(ROOT, 'free')
    if os.path.isdir(freed):
        for f in sorted(os.listdir(freed)):
            if f.endswith('.html'):
                urls.append((BASE + 'free/' + f, '0.5'))
    # 꿈해몽 정적 페이지(seo/build-dream-static.py 가 만든 dream/*.html) — 폴더를 그대로 훑습니다.
    dreamd = os.path.join(ROOT, 'dream')
    if os.path.isdir(dreamd):
        files = sorted(f for f in os.listdir(dreamd) if f.endswith('.html'))
        if 'index.html' in files:
            urls.append((BASE + 'dream/', '0.8'))
            files.remove('index.html')
        for f in files:
            urls.append((BASE + 'dream/' + f, '0.6'))
    rows = []
    for u, pri in urls:
        rows.append(f'  <url>\n    <loc>{u}</loc>\n    <lastmod>{today}</lastmod>\n'
                    f'    <changefreq>weekly</changefreq>\n    <priority>{pri}</priority>\n  </url>')
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join(rows) + '\n</urlset>\n')
    open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write(xml)
    print('sitemap.xml', len(urls), '개 URL')
    robots = ('User-agent: *\nAllow: /\n\nSitemap: ' + BASE + 'sitemap.xml\n')
    open(os.path.join(ROOT, 'robots.txt'), 'w', encoding='utf-8').write(robots)
    print('robots.txt')


STATIC_SEO = {
    'terms.html': ('terms.html', 'og-home.png', '이용 규칙 — ' + NAME),
}


def fix_static_pages():
    """free/*.html · terms.html 의 canonical·og·twitter 를 라이브 주소로 다시 씁니다.
       (2026-12-04 thestarlitroom.com 이 남아 있던 것을 site-config 기준으로 교체)"""
    import glob
    files = sorted(glob.glob(os.path.join(ROOT, 'free/*.html')))
    targets = [(f, 'free/' + os.path.basename(f), 'og-zodiac.png') for f in files]
    terms = os.path.join(ROOT, 'terms.html')
    if os.path.exists(terms):
        targets.append((terms, 'terms.html', 'og-home.png'))
    for fp, rel, ogimg in targets:
        s = open(fp, encoding='utf-8').read()
        s = s.replace('https://thestarlitroom.com/', BASE).replace('http://thestarlitroom.com/', BASE)
        # 기존 og/twitter/canonical 태그 제거
        s = re.sub(r'<meta property="og:(?:image|url|image:width|image:height)"[^>]*>\s*', '', s)
        s = re.sub(r'<meta name="twitter:[^"]*"[^>]*>\s*', '', s)
        s = re.sub(r'<link rel="canonical"[^>]*>\s*', '', s)
        def grab(prop):
            m = re.search(r'<meta property="og:%s" content="([^"]*)"' % prop, s)
            return m.group(1) if m else NAME
        title = grab('title')
        desc = grab('description')
        head = (f'<link rel="canonical" href="{BASE}{rel}">\n'
                f'<meta property="og:url" content="{BASE}{rel}">\n'
                f'<meta property="og:image" content="{BASE}assets/img/og/{ogimg}">\n'
                f'<meta property="og:image:width" content="1200">\n'
                f'<meta property="og:image:height" content="675">\n'
                f'<meta name="twitter:card" content="summary_large_image">\n'
                f'<meta name="twitter:title" content="{title}">\n'
                f'<meta name="twitter:description" content="{desc}">\n'
                f'<meta name="twitter:image" content="{BASE}assets/img/og/{ogimg}">\n')
        s = s.replace('</head>', head + '</head>', 1)
        open(fp, 'w', encoding='utf-8').write(s)
    print('static pages fixed:', len(targets))


if __name__ == '__main__':
    print('base =', BASE)
    build_pages()
    write_index_seo()
    sitemap()
    fix_static_pages()
