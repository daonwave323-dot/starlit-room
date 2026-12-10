from playwright.sync_api import sync_playwright
BASE='file:///workspace/work/starlit-live/index.html'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True)
    errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    # 타로의 방 흐름: 주제 → 시작 → 카드 한 장
    pg.goto(BASE+'#/tarot'); pg.wait_for_timeout(1200)
    pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(300)
    pg.screenshot(path='shots/flow-deck-390.png')
    # 첫 카드 클릭
    pg.click('.tp-slot'); pg.wait_for_timeout(1400)
    pg.evaluate("document.querySelector('.tp-out').scrollIntoView({block:'start'})"); pg.wait_for_timeout(400)
    pg.screenshot(path='shots/flow-result-390-top.png')
    # 시트로 스크롤
    pg.evaluate("document.querySelector('.ts').scrollIntoView({block:'start'})"); pg.wait_for_timeout(300)
    pg.screenshot(path='shots/flow-result-390-sheet.png')
    # 대화 시험 — 서버 주소를 없는 곳으로 두어 실패 대체 문구 확인
    pg.evaluate("window.POET_AI_URL='https://example.invalid/verse'")
    pg.fill('[data-ts-in]','오늘 회사를 그만둘까')
    pg.click('[data-ts-send]'); pg.wait_for_timeout(2500)
    pg.evaluate("document.querySelector('[data-ts-chat]').scrollIntoView({block:'start'})"); pg.wait_for_timeout(300)
    pg.screenshot(path='shots/flow-chat-fallback-390.png')
    print('bubbles', pg.eval_on_selector_all('.ts-m','e=>e.length'))
    print('has fallback', pg.eval_on_selector_all('.ts-fb','e=>e.length'))
    print('msg', pg.eval_on_selector('[data-ts-msg]','e=>e.textContent'))
    print('errors', errs[:4])
    b.close()
