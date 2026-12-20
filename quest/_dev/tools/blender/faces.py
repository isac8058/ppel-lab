"""Bake the Canvas drawing with the local Playwright Chromium."""
import os, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
os.environ['TEMP']=os.environ['TMP']=str(root/'.work')
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    url=browser.new_page().evaluate(Path(__file__).with_suffix('.js').read_text(encoding='utf8'))
    browser.close()
assert url.startswith('data:image/webp')
data=base64.b64decode(url.split(',')[1])
assert len(data)<=256000
(root/'assets/art/faces.webp').write_bytes(data)
print(len(data))
