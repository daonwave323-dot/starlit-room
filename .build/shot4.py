from playwright.sync_api import sync_playwright
BASE='file:///workspace/work/starlit-live/index.html'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True)
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(BASE+'#/village'); pg.wait_for_timeout(400)
    pg.evaluate("localStorage.setItem('starlit.birth', JSON.stringify({y:1990,m:1,d:1,h:12,mi:0,cityKey:'seoul',unknown:false,gender:'f'}))")
    # 타로 세 장
    pg.goto(BASE+'#/tarot'); pg.wait_for_timeout(1000)
    pg.click('[data-tp-mode="three"]'); pg.wait_for_timeout(600)
    for i in range(3):
        pg.click('.tp-slot:not([disabled])'); pg.wait_for_timeout(700)
    pg.wait_for_timeout(900)
    pg.evaluate("document.querySelector('.ts').scrollIntoView({block:'start'})"); pg.wait_for_timeout(400)
    pg.screenshot(path='shots/flow-three-390.png')
    # 오라클 3장 검수 주소
    pg.goto(BASE+'#/oracle3?three='); pg.wait_for_timeout(1500)
    pg.screenshot(path='shots/oracle3-390.png', full_page=True)
    # 오라클 3장 한 장
    pg.goto(BASE+'#/oracle3?one='); pg.wait_for_timeout(1200)
    pg.screenshot(path='shots/oracle3-one-390.png', full_page=True)
    print('errors', errs[:4])
    b.close()
