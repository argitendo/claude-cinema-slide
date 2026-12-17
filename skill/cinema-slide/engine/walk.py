import sys, os, asyncio
from playwright.async_api import async_playwright
# usage: python3 engine/walk.py shots/x 4 "1:0/3" "2:2/4"
# each item scene:rights/wait -> jump to scene, press Right N times, wait seconds, screenshot
async def main():
    pre=sys.argv[1]; speed=sys.argv[2]; plan=sys.argv[3:]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'), args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        logs=[]
        pg.on('console', lambda m: logs.append(m.type+': '+m.text[:600]) if m.type in ('error','warning') and 'GL Driver' not in m.text and 'deprecated' not in m.text else None)
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: '+str(e)))
        await pg.goto('file://'+os.path.abspath('dist/index.html')+'?speed='+speed)
        await pg.wait_for_timeout(1200)
        await pg.mouse.click(640,360); await pg.wait_for_timeout(2500)
        for item in plan:
            sc,rest=item.split(':'); presses,wait=rest.split('/')
            await pg.keyboard.press(sc); await pg.wait_for_timeout(2500)
            for i in range(int(presses)):
                await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(300)
            await pg.wait_for_timeout(int(float(wait)*1000))
            await pg.screenshot(path=f'{pre}_{item.replace(":","-").replace("/","_")}.png')
        for l in logs[:20]: print(l)
        await b.close()
asyncio.run(main())
