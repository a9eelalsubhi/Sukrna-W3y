import json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
P = json.load(open(os.path.join(here, "logo-parts.json"), encoding="utf8"))
r = lambda n: open(os.path.join(here, n), encoding="utf8").read()
cover = f'''<svg id="coverLogo" viewBox="28 50 520 330" role="img" aria-label="شعار سكّرنا وعي">
<defs><mask id="cvM" maskUnits="userSpaceOnUse" x="-100" y="-100" width="800" height="600"><rect x="-100" y="-100" width="800" height="600" fill="#fff"/>
<g clip-path="url(#cvClip)"><path d="{P["WM"]}" stroke="#000" stroke-width="16" stroke-linejoin="round"/></g><path id="cvDropMask" d="{P["DROP"]}" stroke="#000" stroke-width="0" stroke-linejoin="round"/></mask>
<clipPath id="cvClip" clipPathUnits="userSpaceOnUse"><rect id="cvWipe" x="560" y="0" width="0" height="500"/></clipPath></defs>
<g mask="url(#cvM)"><g transform="{P["PT"]}">
<path id="cvOut" d="{P["OUT"]}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" stroke="#fff" stroke-width="{P["SW"]}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
<path id="cvShine" d="{P["OUT"]}" pathLength="1" stroke-dasharray="0 1" stroke="#FF8FCB" stroke-width="{P["SW"]}" stroke-linecap="round" fill="none" opacity=".9"/>
<path id="cvDuo" d="{P["DUO"]}" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" stroke="#fff" stroke-width="{P["SW"]}" stroke-linecap="round" fill="none"/></g></g>
<g clip-path="url(#cvClip)"><path id="cvWm" d="{P["WM"]}" fill="#fff"/></g>
<circle id="cvRipple" r="20" fill="none" stroke="#FF5DB1" stroke-width="3" opacity="0"/><path id="cvDrop" d="{P["DROP"]}" fill="#CC338B" style="opacity:0"/>
<path id="cvTag" d="{P["TAG"]}" fill="#fff" style="opacity:0"/></svg>'''
slides = r("slides.html").replace("{{COVERLOGO}}", cover).replace("{{MAP}}", r("map.svg")).replace("{{ORG}}", r("organs.svg")).replace("{{EAT}}", r("eat.svg"))
out = r("template.html").replace("{{SLIDES}}", slides).replace("{{SCRIPT}}", "/* deck */" + chr(10) + r("script.js"))
open(os.path.join(root, "index.html"), "w", encoding="utf8").write(out)
# two screens: chapters 1 and 2, then the cover with chapter 3
for n, seq in ((1, list(range(0, 14))), (2, [0] + list(range(14, 26)))):
    page = out.replace("/* deck */", f"window.SLIDE_SEQ={seq};", 1)
    open(os.path.join(root, f"screen-{n}.html"), "w", encoding="utf8").write(page)
    print(f"screen-{n}.html", seq)
print("index.html", len(out))

# credits page for the real photos
C = json.load(open(os.path.join(here, "credits.json"), encoding="utf8"))
used = ["abdomen", "arm", "pinch", "pens", "cgm", "pump", "dates"]
rows = "".join(f'<li><a href="{C[k]["page"]}">{C[k]["title"]}</a><span>{C[k]["author"]} · ' + (f'<a href="{C[k]["licurl"]}">{C[k]["licence"]}</a>' if C[k]["licurl"] else C[k]["licence"]) + '</span></li>' for k in used)
open(os.path.join(root, "credits.html"), "w", encoding="utf8").write(f'''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مصادر الصور الحقيقية · سكّرنا وعي</title>
<style>body{{margin:0;background:#070A26;color:#F4F7FF;font:18px/1.8 "Thmanyah Sans",Tahoma,sans-serif}}main{{max-width:860px;margin:auto;padding:48px 24px}}a{{color:#8FCBFF}}li{{margin-bottom:14px;direction:ltr;text-align:left}}ul{{list-style:none;padding:0}}span{{display:block;color:#C9D0EE;font-size:16px}}</style>
<main><h1>مصادر الصور الحقيقية</h1><p>كل الصور من ويكيميديا كومنز. قصّينا بعضها وصغّرنا حجمها. وتبقى الصور المعدّلة ذات رخصة CC BY-SA بالرخصة نفسها.</p><ul>{rows}</ul></main></html>''')

# light version: same deck, white background (assets/light.css on top of the main styles)
def lighten(page):
    page = page.replace("assets/logos/sukkarna-white.svg", "assets/logos/sukkarna-color.svg").replace("assets/logos/uqu-med-white.png", "assets/logos/uqu-med-color.png")
    page = page.replace('<meta name="theme-color" content="#070A26">', '<meta name="theme-color" content="#FFFFFF">')
    return page.replace("</head>", '<link rel="stylesheet" href="assets/light.css">\n</head>', 1)
for src, dst in (("index.html", "light.html"), ("screen-1.html", "light-screen-1.html"), ("screen-2.html", "light-screen-2.html")):
    open(os.path.join(root, dst), "w", encoding="utf8").write(lighten(open(os.path.join(root, src), encoding="utf8").read()))
    print(dst)

# three vertical screens (1080x1920): stations 1-3, related slides merged into one slide with parts
vslides = slides.replace("</section>\n", "</section>\n", 1) + r("vslides.html")
vbase = r("template.html").replace("{{SLIDES}}", vslides).replace("{{SCRIPT}}", "/* deck */" + chr(10) + r("script.js"))
vbase = vbase.replace('alt="فريق الجراحة"></div>', 'alt="فريق الجراحة"><span class="sep"></span><img class="dh" src="assets/logos/derham-white.png" alt="جمعية درهم وقاية"></div>', 1)
vbase = vbase.replace("</head>", "<style>\n" + r("vertical.css") + "\n</style>\n</head>", 1).replace("<body", '<body class="vert"', 1)
PART_NAMES = {3: "النوع الأول", 4: "النوع الثاني", 5: "سكري الحمل", 6: "المقارنة", 8: "من يفحص؟", 9: "الغرفة", 10: "التراكمي", 11: "اقرأ النتيجة",
              12: "المشروبات", 13: "ما قبل السكري", 14: "الأدوات", 15: "أماكن الحقن", 16: "الهبوط", 17: "الارتفاع", 18: "قريبك", 23: "رمضان والسفر",
              19: "الأوعية", 20: "الجسم", 21: "ما هي؟", 31: "افحص قدمك", 22: "متى الطبيب؟"}
GROUP_TITLES = {0: "البداية", 3: "أنواع السكري", 8: "اكتشف العلامات", 10: "السكر التراكمي", 12: "السكر والوقاية", 14: "أدوات السكري والحقن",
                16: "الهبوط والارتفاع", 18: "حياة يومية آمنة", 19: "أثر السكر في الجسم", 21: "القدم السكرية", 32: "الختام"}
SCREENS = {
    # shortened 17 Dec: dropped slides that repeat another one (6 comparison, 34 who-may-have, 19 vessel, 22 foot risk) and the end-of-corner quizzes (27, 29, 32)
    1: ([26, 33, 1, 2, 3, 7], [[3, 4, 5]]),
    2: ([28, 8, 10, 12, 14], [[8, 9], [10, 11], [12, 13], [14, 15]]),
    3: ([30, 35, 16, 18, 20, 21, 24, 25], [[16, 17], [18, 23], [21, 31]]),
}
for n, (seq, groups) in SCREENS.items():
    cfg = (f"window.VERT=true;window.VMAX=1.7;window.SLIDE_SEQ={seq};window.SLIDE_GROUPS={groups};window.NOBAR=[0,32];"
           f"window.PART_NAMES={json.dumps(PART_NAMES, ensure_ascii=False)};window.GROUP_TITLES={json.dumps(GROUP_TITLES, ensure_ascii=False)};")
    page = vbase.replace("/* deck */", cfg, 1)
    open(os.path.join(root, f"vertical-{n}.html"), "w", encoding="utf8").write(page)
    print(f"vertical-{n}.html", seq)
