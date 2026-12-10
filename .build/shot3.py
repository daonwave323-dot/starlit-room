from playwright.sync_api import sync_playwright
BASE='file:///workspace/work/starlit-live/index.html'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True)
    errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(BASE+'#/village'); pg.wait_for_timeout(500)
    pg.evaluate("localStorage.setItem('starlit.birth', JSON.stringify({y:1990,m:1,d:1,h:12,mi:0,cityKey:'seoul',unknown:false,gender:'f'}))")
    pg.goto(BASE+'#/tarot'); pg.wait_for_timeout(1200)
    pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(400)
    pg.screenshot(path='shots/flow-deck-390.png')
    pg.click('.tp-slot'); pg.wait_for_timeout(1600)
    pg.evaluate("document.querySelector('.ts').scrollIntoView({block:'start'})"); pg.wait_for_timeout(400)
    pg.screenshot(path='shots/flow-result-390-sheet.png')
    pg.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    pg.wait_for_timeout(300)
    pg.screenshot(path='shots/flow-chat-390.png')
    # 대화 실패 대체 문구
    pg.evaluate("window.POET_AI_URL='https://example.invalid/verse'")
    pg.fill('[data-ts-in]','오늘 회사를 그만둘까')
    pg.click('[data-ts-send]'); pg.wait_for_timeout(3000)
    pg.evaluate("document.querySelector('[data-ts-chat]').scrollIntoView({block:'start'})"); pg.wait_for_timeout(300)
    pg.screenshot(path='shots/flow-chat-fallback-390.png')
    print('msgs', pg.eval_on_selector_all('.ts-m','e=>e.length'), 'fb', pg.eval_on_selector_all('.ts-fb','e=>e.length'))
    print('note', pg.eval_on_selector('[data-ts-msg]','e=>e.textContent'))
    print('errors', [e for e in errs if 'favicon' not in e][:4])
    b.close()
