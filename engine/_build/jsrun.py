"""astro.js 를 헤드리스 크롬(file://)에서 실행해 JS 값을 그대로 받아오는 검증 도구.

사용:  python3 jsrun.py '<JS 식>'        (Astro 전역이 이미 로드된 상태)
       python3 jsrun.py -f script.js
"""
import asyncio, pathlib, sys, json
from playwright.async_api import async_playwright

CHROME = "/workspace/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
LIB = "/workspace/.local/browserlibs/usr/lib/x86_64-linux-gnu:/workspace/.local/browserlibs/lib/x86_64-linux-gnu"
ENGINE = pathlib.Path(__file__).resolve().parent.parent / "astro.js"


async def main(code):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"],
                                    env={"LD_LIBRARY_PATH": LIB, "PATH": "/usr/bin:/bin"})
        pg = await b.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("about:blank")
        await pg.add_script_tag(path=str(ENGINE))
        try:
            out = await pg.evaluate("() => { " + code + " }")
        finally:
            if errs:
                print("PAGEERROR", errs, file=sys.stderr)
        print(json.dumps(out, ensure_ascii=False, indent=1))
        await b.close()

if __name__ == "__main__":
    arg = sys.argv[1]
    if arg == "-f":
        code = pathlib.Path(sys.argv[2]).read_text()
    else:
        code = arg
    asyncio.run(main(code))
