from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as a:
 b=a.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 p=b.new_context().new_page();p.set_default_timeout(1600);p.on('pageerror',lambda e: print(e,e.stack[:200]));u=Path('public/index.html').absolute().as_uri();p.goto(u)
 w=p.locator('#paper .cm-content')
 w.click();p.keyboard.insert_text('از قضا آن روز باد نمی‌آمد.')
 def btn(s):p.locator('[title="'+s+'"]').first.click()
 p.keyboard.press('End')
 for c in ' هوا روشن بود.':p.keyboard.insert_text(c)
 btn('گذشتهٔ قطعه');print('changes',p.locator('.revision').count());p.keyboard.press('Escape')
 btn('ایده‌ها');p.fill('#quick','اولین بند');btn('ثبت سریع');p.locator('article').click();assert p.input_value('#l0')=='اولین بند'
 btn('مرور ایده‌ها');btn('کارتی');btn('جعبه‌ابزار');p.locator('summary').click();print('roles',p.locator('.add').count())
 btn('دست‌نوشته');w.press('Control+z');print(w.inner_text())
 btn('جست‌وجو در درفت');print(p.inner_text('.cm-search'))
