"""Self-contained copies of vertical-1/2/3.html (images, font and scripts inside) for the three screens' flash drives.
usage: py -X utf8 src/vert_offline.py <usbDir>"""
import os, sys, json, re, base64, mimetypes
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
usb = sys.argv[1]
CORNERS = {1: "نفهم السكري", 2: "نكتشفه مبكرًا", 3: "نعيش معه بأمان"}

def uri(p):
    p = p.split("?")[0]; m = {".woff2": "font/woff2", ".webp": "image/webp", ".js": "text/javascript", ".svg": "image/svg+xml", ".mp4": "video/mp4"}.get(os.path.splitext(p)[1]) or mimetypes.guess_type(p)[0]
    return f"data:{m};base64," + base64.b64encode(open(os.path.join(root, p), "rb").read()).decode()

for n in (1, 2, 3):
    h = open(os.path.join(root, f"vertical-{n}.html"), encoding="utf8").read()
    # images whose path is built in script.js
    dyn = "assets/img/real/${d[0]}.webp"
    if dyn in h:
        keys = re.findall(r"\['(\w+)', '[^']*', \[", h[h.index("const REAL ="):h.index("hooks[ix('realSee')]")])
        h = h.replace(dyn, "${RIMG[d[0]]}").replace("const REAL =", "const RIMG = " + json.dumps({k: uri(f"assets/img/real/{k}.webp") for k in keys}) + ";\nconst REAL =", 1)
    cdyn = "assets/img/case-${d.img}.webp"
    if cdyn in h:
        h = h.replace(cdyn, "${CIMG[d.img]}").replace("const CASES =", "const CIMG = " + json.dumps({k: uri(f"assets/img/case-{k}.webp") for k in ("majed", "hind", "reem", "nasser")}) + "; const CASES =", 1)
    h = re.sub(r'<meta property="og:[^>]*>\n?|<meta name="twitter[^>]*>\n?', "", h)
    h = re.sub(r'assets/[\w./-]+\.(?:webp|png|svg|woff2|js|jpg|mp4)', lambda m: uri(m[0]), h)
    h = h.replace('href="credits.html"', 'href="https://a9eelalsubhi.github.io/Sukrna-W3y/credits.html"')
    left = re.findall(r".{50}assets/.{50}", re.sub(r"base64,[A-Za-z0-9+/=]+", "", h))
    assert not left, left[:5]
    d = os.path.join(usb, f"فلاشة {n} - الركن {n} {CORNERS[n]}"); os.makedirs(d, exist_ok=True)
    f = os.path.join(d, f"الركن {n} - {CORNERS[n]}.html")
    open(f, "w", encoding="utf8").write(h); print(f, round(os.path.getsize(f) / 1e6, 1), "MB")
