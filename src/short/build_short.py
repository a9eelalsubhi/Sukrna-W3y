"""Short vertical decks (1080x1920): every slide shows all of its content at once.
usage: py -X utf8 src/short/build_short.py            -> writes short-1.html .. short-3.html in the site root
       py -X utf8 src/short/build_short.py <usbDir>   -> also writes one self-contained HTML per screen (images and font inside)"""
import os, re, sys, base64, mimetypes
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(os.path.dirname(here))
r = lambda n: open(os.path.join(here, n), encoding="utf8").read()
CORNERS = {1: "نفهم السكري", 2: "نكتشفه مبكرًا", 3: "نعيش معه بأمان"}
HD = ('<header class="hd"><img class="brand" src="assets/logos/sukkarna-white.svg" alt="سكّرنا وعي"><div class="lg">'
      '<img src="assets/logos/uqu-med-white.png" alt="كلية الطب بجامعة أم القرى"><i></i><img src="assets/logos/club-white.png" alt="النادي الطلابي الطبي">'
      '<i></i><img src="assets/logos/surgery-white.png" alt="فريق الجراحة"><i></i><img src="assets/logos/derham-white.png" alt="جمعية درهم وقاية"></div></header>')
NAV = ('<div class="nav"><button class="nx" aria-label="التالي"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>'
       '<button class="pv" aria-label="السابق"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button></div>')

def page(n):
    parts = re.split(r"<!--slide: ([^>]*?) -->", r(f"deck{n}.html"))[1:]
    slides = []
    for k in range(0, len(parts), 2):
        title, body = parts[k], parts[k + 1]
        slides.append(f'<section class="slide" data-title="{title}">{HD}<div class="bd">{body}</div>'
                      f'<footer class="ft">{NAV}<div class="where"><span>الركن {n} · {CORNERS[n]}</span><span class="dots"></span></div></footer></section>')
    return f'''<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>سكّرنا وعي · الركن {n}: {CORNERS[n]}</title><meta name="theme-color" content="#070A26">
<style>{r("short.css")}</style></head>
<body><div id="stage">{"".join(slides)}</div>
<script>{r("short.js")}</script></body></html>''', len(slides)

def inline(h):
    def uri(m):
        p = os.path.join(root, m[0]); ext = os.path.splitext(p)[1]
        mt = {".woff2": "font/woff2", ".webp": "image/webp", ".svg": "image/svg+xml"}.get(ext) or mimetypes.guess_type(p)[0]
        return f"data:{mt};base64," + base64.b64encode(open(p, "rb").read()).decode()
    h = re.sub(r"assets/[\w./-]+\.(?:webp|png|svg|woff2|jpg)", uri, h)
    assert "assets/" not in re.sub(r"base64,[A-Za-z0-9+/=]+", "", h)
    return h

usb = sys.argv[1] if len(sys.argv) > 1 else None
for n in (1, 2, 3):
    h, k = page(n)
    open(os.path.join(root, f"short-{n}.html"), "w", encoding="utf8").write(h)
    print(f"short-{n}.html", k, "slides")
    if usb:
        d = os.path.join(usb, f"فلاشة {n} - الركن {n} {CORNERS[n]}"); os.makedirs(d, exist_ok=True)
        f = os.path.join(d, f"الركن {n} - {CORNERS[n]}.html")
        open(f, "w", encoding="utf8").write(inline(h)); print(" ", f, round(os.path.getsize(f) / 1e6, 1), "MB")
