from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as a:
 b=a.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 p=b.new_context().new_page();p.set_default_timeout(1600);p.on('pageerror',lambda e: print(e,e.stack[:200]));u=Path('public/index.html').absolute().as_uri();p.goto(u)
 w=p.locator('#paper .cm-content')
 w.click();p.keyboard.insert_text('از قضا آن روز باد نمی‌آمد.')
 def btn(s):p.locator('[title="'+s+'"]').first.click()
 w.press('Control+Home')
 btn('جعبه‌ابزار')
 def template(n):p.locator('aside button[title^="'+n+' ·"]').click()
 def out():return p.input_value('#out')
 assert p.locator('aside button.item').count()==19
 template('A2')
 p.locator('#slots select').nth(1).select_option(label='۵')
 assert '۵ نمونه' in out()
 template('A3')
 assert 'باد نمی' not in out() and 'وعدهٔ فکری' in out() and not p.locator('#slots textarea').count()
 template('R01')
 assert 'باد نمی' in out()
 p.select_option('#readMode',label='تا مکان‌نما')
 assert 'باد نمی' not in out()
 template('M01')
 assert 'شاهد تصمیم' in out()
 print('prompts ok')
