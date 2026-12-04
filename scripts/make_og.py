#!/usr/bin/env python3
"""Render the 1200x630 Open Graph image and the favicons."""
import os
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")
os.makedirs(ASSETS, exist_ok=True)

HTML = """<!doctype html>
<html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#163f45;font-family:'Noto Sans','DejaVu Sans',sans-serif;color:#fff;overflow:hidden;position:relative}
.grid{position:absolute;inset:0;background-image:linear-gradient(#ffffff08 1px,transparent 1px),linear-gradient(90deg,#ffffff08 1px,transparent 1px);background-size:60px 60px}
.glow{position:absolute;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle,#35a98155,transparent 70%);top:-160px;right:-100px}
.wrap{position:relative;padding:64px 72px;height:100%;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:16px}
.mark{width:56px;height:56px;border-radius:16px;background:#bce9db;color:#163f45;display:grid;place-items:center;font-size:40px;font-weight:800;transform:rotate(-8deg)}
.brand b{font-size:30px;letter-spacing:-.5px;display:block}
.brand small{font-size:11px;letter-spacing:4px;color:#bce9db;font-weight:700}
h1{font-size:66px;line-height:1.08;letter-spacing:-2.5px;margin:64px 0 18px;max-width:760px}
h1 span{color:#bce9db}
p.sub{font-size:24px;color:#cfe3dc;max-width:620px;line-height:1.5}
.tiles{display:flex;gap:12px;margin-top:38px}
.tile{width:76px;height:76px;border-radius:14px;display:grid;place-items:center;font-size:38px;font-weight:800;font-family:'DejaVu Sans Mono',monospace;background:#ffffff14;border:2px solid #ffffff22}
.tile.g{background:#35a981;border-color:#35a981}
.tile.a{background:#e8ad4d;border-color:#e8ad4d}
.tile.s{background:#75838b;border-color:#75838b}
.footer{position:absolute;left:72px;right:72px;bottom:52px;display:flex;justify-content:space-between;align-items:center;color:#9fc3ba;font-size:19px}
.footer b{color:#bce9db}
</style></head><body>
<div class="grid"></div><div class="glow"></div>
<div class="wrap">
  <div class="brand"><div class="mark">=</div><div><b>MathVoro</b><small>DAILY MATH PUZZLE</small></div></div>
  <h1>Six tries.<br>One hidden <span>equation.</span></h1>
  <p class="sub">A new math puzzle every day. Read the colors, think it through, crack the code.</p>
  <div class="tiles"><div class="tile g">9</div><div class="tile a">+</div><div class="tile g">8</div><div class="tile s">=</div><div class="tile g">17</div></div>
</div>
<div class="footer"><span><b>Free</b> · New puzzle every day</span><span>10 languages · Phone &amp; desktop</span></div>
</body></html>"""

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox", "--disable-dev-shm-usage"])
    page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
    page.set_content(HTML, wait_until="load")
    page.wait_for_timeout(500)
    page.screenshot(path=os.path.join(ASSETS, "og-mathvoro.png"), clip={"x": 0, "y": 0, "width": 1200, "height": 630})
    browser.close()

# favicon SVG
svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#163f45"/><text x="32" y="45" font-family="DejaVu Sans, Arial, sans-serif" font-size="40" font-weight="700" fill="#bce9db" text-anchor="middle">=</text></svg>"""
open(os.path.join(ROOT, "favicon.svg"), "w", encoding="utf-8").write(svg)

# PNG favicon 192
img = Image.new("RGBA", (192, 192), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([0, 0, 192, 192], radius=44, fill=(22, 63, 69, 255))
d.text((96, 96), "=", fill=(188, 233, 219, 255), anchor="mm", font_size=120)
img.save(os.path.join(ASSETS, "favicon-192.png"))
print("assets written")
