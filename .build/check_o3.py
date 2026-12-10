from playwright.sync_api import sync_playwright
BASE='file:///workspace/work/starlit-live/index.html'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--allow-file-access-from-files'])
    pg=b.new_page(viewport={'width':390,'height':844})
    pg.goto(BASE+'#/oracle3?three='); pg.wait_for_timeout(1200)
    print(pg.eval_on_selector('.o3-read','e=>e.innerText'))
    print('---')
    print(pg.evaluate("document.querySelector('.o3-read-p').textContent"))
    b.close()
