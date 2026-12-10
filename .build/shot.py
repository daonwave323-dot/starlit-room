import sys, asyncio
from playwright.sync_api import sync_playwright
BASE='file:///workspace/work/starlit-live/index.html'
def main():
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--allow-file-access-from-files'])
        pg=b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True)
        errs=[]
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR '+str(e)))
        pg.goto(BASE+'#/verse?card=major_XVI'); pg.wait_for_timeout(1500)
        print('title', pg.title())
        print('has ts', pg.eval_on_selector_all('.ts', 'els=>els.length'))
        pg.screenshot(path='shots/after-tarot-verse-390-top.png')
        pg.evaluate("window.scrollTo(0, 560)"); pg.wait_for_timeout(300);
        pg.screenshot(path='shots/after-tarot-verse-390-read.png')
        pg.evaluate("window.scrollTo(0, 1200)"); pg.wait_for_timeout(300);
        pg.screenshot(path='shots/after-tarot-verse-390-chat.png')
        pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(300);
        pg.screenshot(path='shots/after-tarot-verse-390-bottom.png')
        print('errors', errs[:5])
        b.close()
main()
