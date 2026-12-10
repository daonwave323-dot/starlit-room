from playwright.sync_api import sync_playwright
import json
BASE='file:///workspace/work/starlit-live/index.html'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True)
    def handle(route):
        body=json.loads(route.request.post_data)
        turns=len([m for m in body['history'] if m['role']=='user'])
        if turns>3:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok':False,'code':'turns'}))
            return
        route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok':True,'form':'chat','reply':'그 짐부터 내려놓아라. 오늘은 한 발만 내디디면 된다.','turns':turns,'free':True,'freeLeft':3-turns}))
    pg.route('https://mock.test/verse', handle)
    pg.goto(BASE+'#/village'); pg.wait_for_timeout(300)
    pg.evaluate("localStorage.setItem('starlit.birth', JSON.stringify({y:1990,m:1,d:1,h:12,mi:0,cityKey:'seoul',unknown:false,gender:'f'}))")
    pg.goto(BASE+'#/verse?card=major_XVI'); pg.wait_for_timeout(1200)
    pg.evaluate("window.POET_AI_URL='https://mock.test/verse'")
    for i in range(4):
        try:
            pg.fill('[data-ts-in]','마디 %d'%(i+1))
            pg.click('[data-ts-send]')
        except Exception as e:
            print('stop at',i, str(e)[:60]); break
        pg.wait_for_timeout(900)
        print(i+1, pg.eval_on_selector('[data-ts-count]','e=>e.textContent'), 'gateHidden', pg.eval_on_selector('[data-ts-gate]','e=>e.hidden'))
    pg.evaluate("document.querySelector('[data-ts-chat]').scrollIntoView({block:'start'})"); pg.wait_for_timeout(300)
    pg.screenshot(path='shots/chat-gate-390.png')
    print('bubbles', pg.eval_on_selector_all('.ts-m','e=>e.length'))
    b.close()
