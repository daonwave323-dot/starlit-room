#!/usr/bin/env python3
"""별빛 서재 · OG 카드(1200×675) 생성기  (2026-12-04)
   X·카카오톡 등에 링크를 붙일 때 뜨는 미리보기 그림을 만듭니다.
   주소는 그림에 넣지 않습니다(주소가 바뀌어도 그림은 그대로 씁니다).
   실행: python3 seo/make-og.py
"""
from PIL import Image, ImageDraw, ImageFont
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WITCH = os.path.join(ROOT, 'assets/img/witch-alchemist.webp')
CARD_FAN = os.path.join(ROOT, 'assets/img/poses/card-fan.jpg')
OUT = os.path.join(ROOT, 'assets/img/og')
F_SERIF = '/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf'
F_SANS = '/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf'

W, H = 1200, 675
CREAM = (243, 234, 216)
INK = (30, 58, 49)
GOLD = (201, 183, 138)
GOLD_D = (140, 107, 34)
SILVER = (140, 154, 147)


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()


def rounded(im, radius):
    mask = Image.new('L', im.size, 0)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], radius=radius, fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def photo(path, w, h):
    im = Image.open(path).convert('RGB')
    sc = max(w / im.width, h / im.height)
    im = im.resize((int(im.width * sc + 0.5), int(im.height * sc + 0.5)), Image.LANCZOS)
    left = (im.width - w) // 2
    top = int((im.height - h) * 0.15)
    im = im.crop((left, top, left + w, top + h))
    return rounded(im, 14)


def draw_text(d, xy, text, f, fill, stroke=1):
    d.text(xy, text, font=f, fill=fill, stroke_width=stroke, stroke_fill=fill)


def card(kind, title, sub, img_path, out_name, kicker='별빛 서재'):
    im = Image.new('RGB', (W, H), CREAM)
    d = ImageDraw.Draw(im)
    # 이중 괘선
    d.rounded_rectangle([14, 14, W - 15, H - 15], radius=18, outline=GOLD, width=2)
    d.rounded_rectangle([24, 24, W - 25, H - 25], radius=14, outline=(222, 205, 165), width=1)

    # 그림 오른쪽
    ph_w, ph_h = 420, 470
    ph = photo(img_path, ph_w, ph_h)
    im.paste(ph, (W - 66 - ph_w, 100), ph)
    d.rounded_rectangle([W - 66 - ph_w, 100, W - 66, 100 + ph_h], radius=14, outline=GOLD, width=2)

    # 왼쪽 글
    x = 70
    draw_text(d, (x, 84), kicker, font(F_SANS, 26), GOLD_D, 0)
    y = 150
    f_title = font(F_SERIF, 62 if len(title) <= 10 else 50)
    d.text((x, y), title, font=f_title, fill=INK, stroke_width=2, stroke_fill=INK)
    y += (86 if len(title) <= 10 else 70)
    # 소제목 — 두 줄까지
    f_sub = font(F_SANS, 27)
    line, lines = '', []
    for word in sub.split():
        t = (line + ' ' + word).strip()
        if d.textlength(t, font=f_sub) <= (W - 66 - ph_w - x - 46):
            line = t
        else:
            lines.append(line); line = word
    if line:
        lines.append(line)
    for i, ln in enumerate(lines[:3]):
        d.text((x, y + i * 40), ln, font=f_sub, fill=(78, 110, 92))

    # 종류 표시 — 소제목 아래 가는 금선과 함께
    ky = y + len(lines[:3]) * 40 + 26
    d.line([(x, ky), (x + 120, ky)], fill=GOLD, width=2)
    d.text((x, ky + 14), kind, font=font(F_SANS, 22), fill=GOLD_D)

    # 아래 한 줄
    d.line([(x, H - 96), (W - 66, H - 96)], fill=GOLD, width=2)
    d.text((x, H - 72), '별빛 서재 · STARLIT ROOM', font=font(F_SANS, 22), fill=(47, 84, 69))

    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, out_name)
    im.save(p, 'PNG', optimize=True)
    print('saved', p, os.path.getsize(p), im.size)


def main():
    card('원소 균형 진단', '나의 네 원소', '불·물·공기·흙으로 나눈 비율과 덜 쓰는 원소 세 줄. 생년월일시만 넣으면 무료로 봅니다.',
         WITCH, 'og-elements.png')
    card('타로', '오늘의 카드', '78장에서 한 장, 또는 세 장. 고른 카드의 해설을 한 페이지에 이어 읽습니다.',
         CARD_FAN, 'og-tarot.png')
    card('종합 리포트', '한 권으로', '오늘·별자리·차트를 겹쳐 읽은 한 권과 PDF 소장본.',
         WITCH, 'og-full.png')
    card('오늘의 운세와 타로', '별빛 서재', '하나를 고르면 그 이야기가 한 페이지에 이어집니다. 무료로 몇 줄 먼저 읽어 보세요.',
         WITCH, 'og-home.png')
    card('별자리 이야기', '열두 별자리', '성격과 관계, 오늘 할 한 가지. 무료로 읽고 오늘의 운세와 궁합으로 이어집니다.',
         os.path.join(ROOT, 'assets/img/wheel-ornate.webp'), 'og-zodiac.png')


if __name__ == '__main__':
    main()
