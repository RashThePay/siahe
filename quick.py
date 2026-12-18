from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as a:
 b=a.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 p=b.new_context().new_page();p.set_default_timeout(1600);p.on('pageerror',lambda e: print(e,e.stack[:200]));u=Path('public/index.html').absolute().as_uri();p.goto(u)
 w=p.locator('#paper .cm-content')
 w.click();p.keyboard.insert_text('از قضا آن روز باد نمی‌آمد.')
 def btn(s):p.locator('[title="'+s+'"]').first.click()
 btn('کنار دست')
 p.locator('#scratch .cm-content').click();p.keyboard.insert_text('پارتیتور')
 btn('ایده‌ها');btn('مدخل تازه');p.fill('#l0','ساعت');p.keyboard.press('Enter');p.fill('#l1','میرزا')
 btn('دست‌نوشته');print(w.inner_text())
 q=p.context.new_page();q.goto(u);q.wait_for_selector('#status');print(q.inner_text('#status'));q.close()
 p.reload();w.wait_for();print(w.inner_text());btn('نسخه‌ها');print(p.inner_text('main')[:250])
 p.on('dialog',lambda msg:msg.accept())
 btn('تنظیمات')
 import json
 old={'projects':[{'name':'نمونهٔ قبلی','di':0,'drafts':[{'name':'قدیم','text':'دریا','marks':'مممم','history':[]}],'ideas':[['ساعت','زمان','م','قطعی']]}],'prompts':[{'name':'قالب','text':'متن'}]}
 p.locator('#file').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(old).encode()})
 p.locator('dialog[open] form .primary').click()
 p.wait_for_selector('#paper .cm-content')
 assert 'دریا' in w.inner_text()
 btn('ایده‌ها');p.locator('article').first.click();assert p.input_value('#l0')=='زمان'
 print('migration ok')
