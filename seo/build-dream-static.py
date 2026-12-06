#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""별빛 서재 · 꿈해몽 정적 페이지 생성기 (2026-12-04)
   ─────────────────────────────────────────────────────────────
   #/dream 해시 라우트는 크롤러가 개별 소재를 색인하지 못합니다.
   그래서 148개 소재를 /dream/<id>.html 한 장씩, 갈래 7장과 /dream/ 인덱스 1장을
   정적으로 깔아 검색에 걸리게 합니다.

   · 본문 문장은 원고 그대로입니다(요약·재작성 없음). 제목·설명만 SEO용으로 다듬습니다.
   · 주소는 js/site-config.js 한 곳에서 읽습니다(도메인을 사면 그 한 줄만 고치고 다시 돌립니다).
   · 마지막에 seo/build-seo.py 를 불러 sitemap.xml · robots.txt 를 다시 씁니다
     (build-seo.py 는 dream/ 폴더를 훑어 자동으로 넣습니다).

   실행: python3 seo/build-dream-static.py            (페이지 + sitemap)
         python3 seo/build-dream-static.py --no-seo   (페이지만)
   원고: data/dreams.js (없으면 ../starlit-content/dreams-source.json)
"""
import os, re, sys, json, html, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'dream')
CSS_V = '202612041000'
APP = '../#/dream'             # 앱 안 꿈해몽 화면(/dream/ 한 단계 아래이므로 '../')
REL = '../'                     # /dream/ → 사이트 뿌리(한 단계)

OMEN = {'good': ('good', '좋은 흐름'), 'care': ('care', '주의할 흐름')}


# ── 설정 ─────────────────────────────────────────────────────
def read_cfg():
    s = open(os.path.join(ROOT, 'js/site-config.js'), encoding='utf-8').read()
    def pick(k):
        m = re.search(r"%s:\s*'([^']*)'" % k, s)
        return m.group(1) if m else ''
    url = pick('url')
    if not url.endswith('/'):
        url += '/'
    return {'name': pick('name') or '별빛 서재', 'url': url}


CFG = read_cfg()
BASE = CFG['url']
SITE = CFG['name']


# ── 원고 ─────────────────────────────────────────────────────
def load_source():
    js = os.path.join(ROOT, 'data/dreams.js')
    if os.path.exists(js):
        s = open(js, encoding='utf-8').read()
        i = s.index('window.DREAMS = ')
        body = s[i + len('window.DREAMS = '):].rstrip()
        if body.endswith(';'):
            body = body[:-1]
        return json.loads(body)
    alt = os.path.normpath(os.path.join(ROOT, '..', 'starlit-content', 'dreams-source.json'))
    if os.path.exists(alt):
        return json.load(open(alt, encoding='utf-8'))
    raise SystemExit('원고를 찾지 못했습니다: data/dreams.js 또는 work/starlit-content/dreams-source.json')


D = load_source()
CATS = D['categories']
ITEMS = D['items']
BYCAT = {c['id']: [i for i in ITEMS if i['cat'] == c['id']] for c in CATS}
CATNAME = {c['id']: c['name'] for c in CATS}
BYID = {i['id']: i for i in ITEMS}
NOTE = D['meta'].get('note', '꿈은 미래를 확정하지 않습니다.')

if len(ITEMS) != 148:
    print('※ 원고가 %d개입니다 (148개 기준으로 만든 작업).' % len(ITEMS))
for c in CATS:
    if c['id'] in BYID:
        raise SystemExit('갈래 id가 소재 id와 겹칩니다: ' + c['id'])
assert len(BYID) == len(ITEMS), 'id 중복'


# ── 글 도우미 ─────────────────────────────────────────────────
def e(t):
    """본문 텍스트 — & < > 만 막습니다(따옴표는 화면에 그대로)."""
    return html.escape(str(t), quote=False)


def ea(t):
    """속성값 — 따옴표까지 막습니다."""
    return html.escape(str(t), quote=True)


def sentences(t):
    return [s.strip() for s in re.split(r'(?<=[.!?])\s+', str(t).strip()) if s.strip()]


def first_sentence(t, cap=70):
    ss = sentences(t)
    if not ss:
        return ''
    s = ss[0]
    if len(s) <= cap:
        return s
    cut = s[:cap - 1]
    sp = cut.rfind(' ')
    return (cut[:sp] if sp > cap * 0.6 else cut).rstrip(' ,·') + '…'


def desc_of(it):
    """meta description — 원고 첫 장면 인용 1~2문장, 155자 이내."""
    ss = sentences(it['symbol'])
    out = ss[0] if ss else it['title']
    if len(out) < 80 and len(ss) > 1:
        out = out + ' ' + ss[1]
    if len(out) > 155:
        cut = out[:154]
        p = cut.rfind(' ')
        out = (cut[:p] if p > 100 else cut).rstrip(' ,') + '…'
    return out


def page_title(it):
    return '%s 해몽 — 뜻과 오늘의 조언 | %s' % (it['title'], SITE)


def ld_json(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')


def head(title, desc, url, ogimg, ld, extra=''):
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{ea(title)}</title>
<meta name="description" content="{ea(desc)}">
<link rel="canonical" href="{ea(url)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="{ea(SITE)}">
<meta property="og:title" content="{ea(title)}">
<meta property="og:description" content="{ea(desc)}">
<meta property="og:image" content="{ea(BASE + ogimg)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="675">
<meta property="og:url" content="{ea(url)}">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{ea(title)}">
<meta name="twitter:description" content="{ea(desc)}">
<meta name="twitter:image" content="{ea(BASE + ogimg)}">
<script type="application/ld+json">{ld_json(ld)}</script>
<meta name="color-scheme" content="only light">
<meta name="theme-color" content="#FBF3DC">
<link rel="icon" href="{REL}static/luna/icon-64.png">
<link rel="apple-touch-icon" sizes="180x180" href="{REL}static/luna/icon-180.png">
<link rel="stylesheet" href="{REL}css/app.css?v={CSS_V}">
<link rel="stylesheet" href="{REL}css/dream-page.css?v={CSS_V}">{extra}
</head>
<body>
<header class="hd"><div class="hd-in root">
  <a class="hd-brand" href="{REL}">{ea(SITE)}<small>STARLIT ROOM</small></a>
  <div class="tabs"><a class="tab" href="{APP}">꿈 찾기</a></div>
</div></header>
"""


def tail(line):
    """페이지 끝 — 면책 한 줄 + 발밑 링크. line 은 이 페이지가 무엇인지 한 문장."""
    return f"""<p class="dp-note"><b>꿈은 미래를 확정하지 않습니다.</b> 상징과 해석을 소개하는 오락용 콘텐츠이며, 의학적·법적·재무적 조언이 아닙니다. {line}</p>
<footer class="dp-foot">{e(SITE)} · STARLIT ROOM<br>
  <a href="{REL}">대문</a> · <a href="index.html">꿈해몽 {len(ITEMS)}가지</a> · <a href="{REL}terms.html">이용 규칙</a></footer>
</main>
</body>
</html>
"""


def chip(it, cls=''):
    c, label = OMEN[it['omen']]
    return f'<span class="dp-om {c}{(" " + cls) if cls else ""}">{label}</span>'


def cat_chips(cur=None):
    out = []
    for c in CATS:
        on = ' class="on"' if c['id'] == cur else ''
        out.append(f'<a{on} href="{c["id"]}.html">{e(c["name"])}'
                   f'<i class="dp-n">{len(BYCAT[c["id"]])}</i></a>')
    return '<div class="dp-cats">' + ''.join(out) + '</div>'


def app_cta():
    return (f'<a class="btn dp-act" href="{APP}">내 꿈으로 찾기 — 꿈해몽 {len(ITEMS)}가지</a>\n'
            '<p class="dp-under">꿈에 나온 것 하나를 적으면 가까운 셋을 보여 줍니다. '
            '별빛 서재에서 무료로 봅니다.</p>')


# ── 소재 한 장 ────────────────────────────────────────────────
def page_item(it):
    cat = it['cat']
    cname = CATNAME[cat]
    cdesc = next(c['desc'] for c in CATS if c['id'] == cat)
    url = BASE + 'dream/' + it['id'] + '.html'
    sib = [x for x in BYCAT[cat] if x['id'] != it['id']]
    k = it['id']
    same = BYCAT[cat]
    idx = [x['id'] for x in same].index(k)
    same = same[idx + 1:] + same[:idx]
    rel = same[:8]
    ld = {
        '@context': 'https://schema.org', '@type': 'Article',
        'headline': it['title'] + ' 해몽',
        'description': desc_of(it),
        'inLanguage': 'ko-KR',
        'articleSection': '꿈해몽 · ' + cname,
        'keywords': ', '.join(it.get('tags', [])),
        'datePublished': D['meta'].get('date', '2026-12-04'),
        'dateModified': D['meta'].get('date', '2026-12-04'),
        'mainEntityOfPage': {'@type': 'WebPage', '@id': url},
        'isPartOf': {'@type': 'WebSite', 'name': SITE, 'url': BASE},
        'publisher': {'@type': 'Organization', 'name': SITE, 'url': BASE},
        'about': {'@type': 'Thing', 'name': it['name']},
    }
    h = head(page_title(it), desc_of(it), url, 'assets/img/og/og-home.png', ld)
    oc, olabel = OMEN[it['omen']]
    body = f"""<main class="main dp-main">
<nav class="dp-crumb"><a href="{REL}">대문</a><i>·</i><a href="index.html">꿈해몽</a><i>·</i><a href="{cat}.html">{e(cname)}</a></nav>
<div class="dp-hero">
  <p class="eyebrow">꿈해몽 · {e(cname)}</p>
  <h1>{e(it['title'])}</h1>
  <p class="lead">{e(it['name'])} — {e(cname)} 갈래</p>
</div>
<article class="dp-card">
  <div class="dp-blk"><span class="dp-lbl">상징</span><p>{e(it['symbol'])}</p></div>
  <div class="dp-blk"><span class="dp-lbl">길흉</span><p><span class="dp-om {oc}">{olabel}</span>{e(it['omenWhy'])}</p></div>
  <div class="dp-blk"><span class="dp-lbl">오늘의 조언</span><p>{e(it['advice'])}</p></div>
  <div class="dp-tags">{''.join('<span>%s</span>' % e(t) for t in it.get('tags', []))}</div>
</article>
{app_cta()}
<section class="dp-sec">
  <div class="dp-sec-h"><h2>같은 갈래, 다른 소재</h2><a href="{cat}.html">{e(cname)} 전체 →</a></div>
  <div class="dp-list">
{chr(10).join('    <a href="%s.html"><b>%s</b><em>%s · %s</em>%s</a>' % (x['id'], e(x['title']), e(x['name']), e(first_sentence(x['symbol'], 34)), chip(x)) for x in rel)}
  </div>
</section>
<section class="dp-sec">
  <div class="dp-sec-h"><h2>갈래 일곱</h2><span>고르면 그 갈래 전체가 나옵니다</span></div>
  {cat_chips(cat)}
</section>
"""
    return h + body + tail(f"이 글은 『{SITE}』 꿈 소재 {len(ITEMS)}가지 가운데 하나입니다.")


# ── 갈래 한 장 ────────────────────────────────────────────────
def page_cat(c):
    items = BYCAT[c['id']]
    url = BASE + 'dream/' + c['id'] + '.html'
    n = len(items)
    title = '%s 꿈해몽 %d가지 | %s' % (c['name'], n, SITE)
    desc = '%s 갈래 %d가지 — %s. 꿈에 나온 것 하나를 골라 상징과 길흉, 오늘의 조언을 한 장에 읽습니다.' % (
        c['name'], n, c['desc'])
    if len(desc) > 155:
        desc = desc[:154] + '…'
    ld = {
        '@context': 'https://schema.org', '@type': 'CollectionPage',
        'name': '%s 꿈해몽 %d가지' % (c['name'], n),
        'description': desc, 'inLanguage': 'ko-KR',
        'url': url, 'isPartOf': {'@type': 'WebSite', 'name': SITE, 'url': BASE},
        'publisher': {'@type': 'Organization', 'name': SITE, 'url': BASE},
        'mainEntity': {'@type': 'ItemList', 'numberOfItems': n,
                       'itemListElement': [
                           {'@type': 'ListItem', 'position': k + 1, 'name': x['title'],
                            'url': BASE + 'dream/' + x['id'] + '.html'}
                           for k, x in enumerate(items)]},
    }
    h = head(title, desc, url, 'assets/img/og/og-home.png', ld)
    rows = '\n'.join(
        '    <a class="dp-row" href="%s.html"><b>%s</b><span>%s · %s</span>%s</a>'
        % (x['id'], e(x['title']), e(x['name']), e(first_sentence(x['symbol'], 46)), chip(x))
        for x in items)
    body = f"""<main class="main dp-main">
<nav class="dp-crumb"><a href="{REL}">대문</a><i>·</i><a href="index.html">꿈해몽</a><i>·</i>{e(c['name'])}</nav>
<div class="dp-hero">
  <p class="eyebrow">꿈해몽 · 갈래</p>
  <h1>{e(c['name'])} 꿈해몽</h1>
  <p class="lead">{e(c['desc'])}</p>
  <p class="dp-count">{n}가지 · 꿈에 나온 것 하나를 고르세요</p>
</div>
{app_cta()}
<section class="dp-sec">
  <div class="dp-sec-h"><h2>{e(c['name'])} {n}가지</h2><span>이름순</span></div>
  <div class="dp-rows">
{rows}
  </div>
</section>
<section class="dp-sec">
  <div class="dp-sec-h"><h2>다른 갈래</h2><a href="index.html">꿈해몽 {len(ITEMS)}가지 전체 →</a></div>
  {cat_chips(c['id'])}
</section>
"""
    return h + body + tail(f"{c['name']} 갈래 {n}가지 — 꿈 소재 {len(ITEMS)}가지 전체는 꿈해몽에서 갈래별로 봅니다.")


# ── 인덱스 ────────────────────────────────────────────────────
def page_index():
    url = BASE + 'dream/'
    n = len(ITEMS)
    title = '꿈해몽 %d가지 — 상징과 오늘의 조언 | %s' % (n, SITE)
    desc = ('뱀·물·이빨·돈·도둑… 꿈에 나온 것 하나를 고르면 장면의 상징, 길흉, 오늘 할 일 한 가지를 '
            '한 장에 읽습니다. 일곱 갈래 %d가지.' % n)
    ld = {
        '@context': 'https://schema.org', '@type': 'CollectionPage',
        'name': '꿈해몽 %d가지' % n, 'description': desc, 'inLanguage': 'ko-KR',
        'url': url, 'isPartOf': {'@type': 'WebSite', 'name': SITE, 'url': BASE},
        'publisher': {'@type': 'Organization', 'name': SITE, 'url': BASE},
    }
    h = head(title, desc, url, 'assets/img/og/og-home.png', ld)
    groups = []
    for c in CATS:
        items = BYCAT[c['id']]
        rows = '\n'.join(
            '    <a class="dp-row" href="%s.html"><b>%s</b><span>%s</span>%s</a>'
            % (x['id'], e(x['title']), e(first_sentence(x['symbol'], 46)), chip(x))
            for x in items)
        groups.append(f"""<section class="dp-grp">
  <div class="dp-sec-h"><h2>{e(c['name'])}</h2><span>{e(c['desc'])}</span><a href="{c['id']}.html">{len(items)}가지 →</a></div>
  <div class="dp-rows">
{rows}
  </div>
</section>""")
    body = f"""<main class="main dp-main">
<nav class="dp-crumb"><a href="{REL}">대문</a><i>·</i>꿈해몽</nav>
<div class="dp-hero">
  <p class="eyebrow">꿈해몽 · {n}가지</p>
  <h1>꿈해몽 · 꿈 소재 {n}가지</h1>
  <p class="lead">꿈에 나온 것 하나를 고르세요. 장면의 상징과 길흉, 오늘 할 일 한 가지를 한 장에 적어 두었습니다. 일곱 갈래.</p>
  <p class="dp-count">{n}가지 · 갈래 {len(CATS)}개</p>
</div>
{app_cta()}
<section class="dp-sec">
  <div class="dp-sec-h"><h2>갈래</h2><span>고르면 그 갈래 전체가 나옵니다</span></div>
  {cat_chips()}
</section>
{chr(10).join(groups)}
"""
    return h + body + tail(f"일곱 갈래 {len(ITEMS)}가지.")


# ── 쓰기 ─────────────────────────────────────────────────────
def write(name, text):
    p = os.path.join(OUT, name)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(text)
    return p


def main():
    os.makedirs(OUT, exist_ok=True)
    n = 0
    for it in ITEMS:
        write(it['id'] + '.html', page_item(it))
        n += 1
    for c in CATS:
        write(c['id'] + '.html', page_cat(c))
    write('index.html', page_index())
    print('base =', BASE)
    print('소재 %d장 · 갈래 %d장 · 인덱스 1장 → %s' % (n, len(CATS), OUT))
    if '--no-seo' not in sys.argv:
        bs = os.path.join(ROOT, 'seo', 'build-seo.py')
        if os.path.exists(bs):
            subprocess.run([sys.executable, bs], cwd=ROOT, check=True)
    return 0


if __name__ == '__main__':
    sys.exit(main())
