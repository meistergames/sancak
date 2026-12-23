# Fetih filmi: bot oyunu oynatılır, sonuç ekranından film açılır
import asyncio, os, sys
from playwright.async_api import async_playwright
D = sys.argv[1] if len(sys.argv) > 1 else "/tmp"; ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
        pg = await b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + ROOT + '/web/index.html'); await pg.wait_for_timeout(500)
        r = await pg.evaluate('''()=>{__sancak.startGame(0,2,'kirmizi'); const G=__sancak.B().G, R=rng(9);
          let g=0; while(!G.over&&G.turn<70&&g++<3000){const it=aiTurn(G,G.cur,R); while(!it.next().done){} endTurn(G); G.log.length=0;}
          const kb=JSON.stringify(G.hist).length; __sancak.finish(true,false); return [G.turn,G.hist.d.length,kb]}''')
        print('tur, kare, kayıt boyu', r)
        await pg.wait_for_timeout(500); await pg.screenshot(path=D + '/F0-result.png')
        while await pg.locator('#rvOk').count(): await pg.click('#rvOk'); await pg.wait_for_timeout(200)
        await pg.click('#rFilm'); await pg.wait_for_timeout(300); await pg.screenshot(path=D + '/F1.png')
        await pg.wait_for_timeout(6500); await pg.screenshot(path=D + '/F2.png')
        await pg.wait_for_timeout(8500); await pg.screenshot(path=D + '/F3.png')
        ok = await pg.evaluate('()=>{const G=__sancak.B().G; return document.querySelector("#fT").textContent===G.turn+". tur" && G.hist.now.every((f,i)=>f===(G.cells[i].t?G.cells[i].f:-2))}')
        assert ok; await pg.click('#fX'); assert await pg.locator('#rMenu').is_visible()
        print('HATALAR', errs); assert not errs
        await b.close()
asyncio.run(main())
