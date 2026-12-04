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
slides = r("slides.html").replace("{{COVERLOGO}}", cover).replace("{{BODY}}", r("body.svg"))
out = r("template.html").replace("{{SLIDES}}", slides).replace("{{SCRIPT}}", "const PANC_OUT=" + json.dumps(P["OUT"]) + ", PANC_DUO=" + json.dumps(P["DUO"]) + ";" + chr(10) + r("script.js"))
open(os.path.join(root, "index.html"), "w", encoding="utf8").write(out)
# two screens, each playing half the deck (both open on the cover)
for n, seq in ((1, list(range(0, 13))), (2, [0] + list(range(13, 25)))):
    page = out.replace("const PANC_OUT=", f"window.SLIDE_SEQ={seq};" + chr(10) + "const PANC_OUT=", 1)
    open(os.path.join(root, f"screen-{n}.html"), "w", encoding="utf8").write(page)
    print(f"screen-{n}.html", seq)
print("index.html", len(out))

# credits page for the real photos
C = json.load(open(os.path.join(here, "credits.json"), encoding="utf8"))
used = ["abdomen", "arm", "pinch", "back", "lipo", "pens", "needles", "pen", "sharps", "cgm", "pump", "edema", "acan", "dates", "ulcer", "charcot"]
rows = "".join(f'<li><a href="{C[k]["page"]}">{C[k]["title"]}</a><span>{C[k]["author"]} · ' + (f'<a href="{C[k]["licurl"]}">{C[k]["licence"]}</a>' if C[k]["licurl"] else C[k]["licence"]) + '</span></li>' for k in used)
open(os.path.join(root, "credits.html"), "w", encoding="utf8").write(f'''<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مصادر الصور الحقيقية · سكّرنا وعي</title>
<style>body{{margin:0;background:#070A26;color:#F4F7FF;font:18px/1.8 "Thmanyah Sans",Tahoma,sans-serif}}main{{max-width:860px;margin:auto;padding:48px 24px}}a{{color:#8FCBFF}}li{{margin-bottom:14px;direction:ltr;text-align:left}}ul{{list-style:none;padding:0}}span{{display:block;color:#C9D0EE;font-size:16px}}</style>
<main><h1>مصادر الصور الحقيقية</h1><p>كل الصور من ويكيميديا كومنز. قصّينا بعضها وصغّرنا حجمها، والصور المعدّلة ذات رخصة CC BY-SA تبقى بنفس الرخصة. ظل الجسم في شريحة أماكن الحقن مرسوم من حدود صورة Insulin Injection Sites (Posterior).</p><ul>{rows}</ul></main></html>''')
