from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as a:
 b=a.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 p=b.new_context().new_page();p.set_default_timeout(1600);p.on('pageerror',lambda e: print(e,e.stack[:200]));u=Path('public/index.html').absolute().as_uri();p.goto(u)
 w=p.locator('#paper .cm-content')
 w.click();p.keyboard.insert_text('از قضا آن روز باد نمی‌آمد.')
 def btn(s):p.locator('[title="'+s+'"]').first.click()
 p.keyboard.press('Control+a');p.keyboard.insert_text('هوا روشن بود.')
 btn('گذشتهٔ قطعه')
 print(p.locator('#edits').inner_text()[:100])
 btn('بازیابی همین قطعه')
 assert 'باد' in w.inner_text()
 p.keyboard.press('Control+z')
 assert 'روشن' in w.inner_text()
 btn('نسخه‌ها');btn('حذفیات این درفت')
 assert 'باد' in p.inner_text('#deleted')
 print('OK')
