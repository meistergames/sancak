# Oynayarak öğren: gösterilen yere dokunarak bütün adımlar bitirilir
import asyncio, os, sys
from playwright.async_api import async_playwright
D = sys.argv[1] if len(sys.argv) > 1 else "/tmp"; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e) + str(e.stack)[:300]))
        await pg.goto('file://' + ROOT + '/web/index.html'); await pg.wait_for_timeout(400)
        await pg.click('#tabbar [data-go="help"]'); await pg.click('#learn'); await pg.wait_for_timeout(1200)
        last, seen = 0, []
        for i in range(90):
            st = await pg.evaluate('()=>{const b=__sancak.B();return [b.tut,b.coach,b.phase,b.G.turn,document.querySelector("#hTip").textContent]}')
            if st[0] != last: last = st[0]; seen.append(st[0]); print(st); await pg.screenshot(path=D + f'/T{st[0]}.png')
            if not st[0]: break
            if await pg.locator('#modal:not([hidden])').count(): await pg.evaluate('()=>{document.querySelector("#modal").hidden=true}')
            if st[2] == 'ai':
                await pg.evaluate('()=>{const b=__sancak.B(); if(!b.skip) document.querySelector("#aiSkip").click()}')
            elif st[0] == 3 and await pg.locator('[data-rec]:not(.off)').count(): await pg.locator('[data-rec]:not(.off)').first.click()
            elif st[0] == 8: await pg.evaluate('()=>document.querySelector("#tipNext").click()')
            elif st[0] == 7: await pg.evaluate('()=>document.querySelector("#hDip").click()')
            elif st[0] == 4 or st[1] < 0 or (st[0] == 6 and i % 3 == 2): await pg.evaluate('()=>__sancak.endPlayerTurn()')
            elif st[0] == 6: await pg.evaluate('()=>{const b=__sancak.B(),G=b.G,t=G.cells[b.coach];const u=G.units.filter(u=>u.f===G.player&&u.mp>0).sort((x,y)=>hd(G.cells[x.c],t)-hd(G.cells[y.c],t))[0];if(!u)return;__sancak.tapCell(u.c);if(b.reach){const r=Object.keys(b.reach).map(Number).filter(c=>c!==u.c&&!unitAt(G,c)).sort((x,y)=>hd(G.cells[x],t)-hd(G.cells[y],t))[0];if(r!==undefined)__sancak.tapCell(r)}}')
            else: await pg.evaluate('()=>__sancak.tapCell(__sancak.B().coach)')
            await pg.wait_for_timeout(500)
        print('adımlar', seen, 'HATALAR', errs); assert not errs and seen[-1] == 0 and seen[0] == 1, seen
        await b.close()
asyncio.run(main())
