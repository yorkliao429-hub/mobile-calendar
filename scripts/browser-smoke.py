#!/usr/bin/env python3
"""Optional real Chromium browser smoke test; no npm dependencies required."""
import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parents[1]
URL='https://localhost/'
INLINE=os.environ.get('CALENDAR_TEST_INLINE')=='1'

def load_inline(page, saved=None):
    html=(ROOT/'www/index.html').read_text()
    html=html.replace('<link rel="stylesheet" href="./styles.css">','<style>'+(ROOT/'www/styles.css').read_text()+'</style>')
    store=json.dumps(saved or {},ensure_ascii=False).replace('</','<\\/')
    shim='window.__testStore='+store+';Object.defineProperty(window,"localStorage",{value:{getItem:function(k){return window.__testStore[k]||null;},setItem:function(k,v){window.__testStore[k]=String(v);}}});'
    html=html.replace('<script src="./app.js"></script>','<script>'+shim+'</script><script>'+(ROOT/'www/app.js').read_text()+'</script>')
    page.set_content(html)

ASSETS={'/':('index.html','text/html; charset=utf-8'),'/index.html':('index.html','text/html; charset=utf-8'),'/styles.css':('styles.css','text/css; charset=utf-8'),'/app.js':('app.js','application/javascript; charset=utf-8')}
with sync_playwright() as p:
    kwargs={'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}
    browser=p.chromium.launch(**kwargs)
    for width,height in [(320,568),(360,640),(390,844),(412,915),(480,854),(768,1024),(844,390)]:
        context=browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,offline=True)
        page=context.new_page(); errors=[]; external=[]
        # Serve only the packaged bytes in-memory, emulating Capacitor's asset interception.
        # No HTTP server or actual socket is opened. All other URLs are rejected.
        def serve(route):
            url=route.request.url
            if url.startswith(URL) and url[len(URL)-1:] in ASSETS:
                name,mime=ASSETS[url[len(URL)-1:]]
                route.fulfill(status=200,body=(ROOT/'www'/name).read_bytes(),content_type=mime)
            elif url == URL+'favicon.ico':
                route.fulfill(status=204,body='')
            else:
                external.append(url);route.abort()
        context.route('**/*',serve)
        page.on('pageerror',lambda e: errors.append(str(e)))
        if INLINE: load_inline(page)
        else: page.goto(URL)
        expect(page.locator('#monthTitle')).to_have_text('八月')
        expect(page.locator('.current-month')).to_have_count(31)
        expect(page.locator('.dates button')).to_have_count(42)
        expect(page.locator('.dates button').first).to_have_attribute('data-date','2026-7-26')
        expect(page.locator('.day.is-today')).to_have_count(1)
        expect(page.locator('.is-today .day-number')).to_have_text('30')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Horizontal overflow'
        page.locator('.day.is-today').click()
        expect(page.locator('#dayView')).to_be_visible()
        expect(page.locator('#detailWeekday')).to_have_text('星期日')
        expect(page.locator('#todayTag')).to_be_visible()
        page.locator('#memo').fill('离线备忘测试')
        expect(page.locator('#memoStatus')).to_have_text('已保存在本机')
        page.locator('#nextDay').click();expect(page.locator('#detailNumber')).to_have_text('31日')
        page.locator('#nextDay').click();expect(page.locator('#detailMonth')).to_have_text('九月')
        expect(page.locator('#detailNumber')).to_have_text('1日')
        page.locator('#prevDay').click();expect(page.locator('#detailMonth')).to_have_text('八月')
        page.locator('#prevDay').click();expect(page.locator('#memo')).to_have_value('离线备忘测试')
        page.evaluate('history.back()');expect(page.locator('#monthView')).to_be_visible()
        expect(page.locator('.day.is-today .memo-dot')).to_have_count(1)
        page.locator('#nextMonth').click();expect(page.locator('#monthTitle')).to_have_text('九月')
        page.locator('#prevMonth').click();expect(page.locator('#monthTitle')).to_have_text('八月')
        # Dispatch touch events with actual coordinates to exercise the swipe handler.
        page.locator('#dates').evaluate("""el => {
          const t1=new Touch({identifier:1,target:el,clientX:240,clientY:180});
          const t2=new Touch({identifier:1,target:el,clientX:100,clientY:185});
          el.dispatchEvent(new TouchEvent('touchstart',{touches:[t1],bubbles:true}));
          el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[t2],bubbles:true,cancelable:true}));
        }""")
        expect(page.locator('#monthTitle')).to_have_text('九月')
        for month in ['十月','十一月','十二月','一月','二月']:
            page.locator('#nextMonth').click();expect(page.locator('#monthTitle')).to_have_text(month)
        expect(page.locator('.current-month')).to_have_count(28)
        # February 2028 leap year.
        for _ in range(12): page.locator('#nextMonth').click()
        expect(page.locator('#monthTitle')).to_have_text('二月');expect(page.locator('.current-month')).to_have_count(29)
        page.locator('#todayButton').click();expect(page.locator('#monthTitle')).to_have_text('八月')
        page.locator('.day.is-today').click();expect(page.locator('#memo')).to_have_value('离线备忘测试')
        page.locator('#backButton').click();expect(page.locator('#monthView')).to_be_visible()
        if INLINE:
            saved=page.evaluate('window.__testStore');page.close();page=context.new_page()
            page.on('pageerror',lambda e: errors.append(str(e)))
            load_inline(page,saved)
        else: page.reload()
        expect(page.locator('#monthTitle')).to_have_text('八月')
        page.locator('.day.is-today').click();expect(page.locator('#memo')).to_have_value('离线备忘测试')
        page.locator('#todayButton').click();expect(page.locator('#monthView')).to_be_visible()
        assert not any(str(y) in page.locator('body').inner_text() for y in (2026,2027,2028)), 'Visible year'
        assert not errors, errors
        assert not external, external
        print(f'PASS {width}x{height}: '+('inline assets, simulated storage rehydration' if INLINE else 'intercepted local assets, real localStorage persistence')+', layout, day/month navigation, swipe, leap year, no external requests',flush=True)
        context.close()
    browser.close()
