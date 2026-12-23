#!/usr/bin/env python3
"""Build the app.

    python3 build.py             dist/ for hosting: installable, works offline, reloads itself after a deployment
    python3 build.py FILE.html   one self-contained file without those parts
"""
import hashlib, json, pathlib, shutil, sys
root = pathlib.Path(__file__).resolve().parent
read = lambda p: (root / p).read_text(encoding="utf-8")
html = read("src/app.html").replace("__TOUCH_HTML__", read("src/touch.html")).replace("__TOUCH_JS__", read("src/touch.js"))
html = html.replace("__TOUCH_DATA__", read("data/touch.json")).replace("__BRIEFS__", read("data/briefs.json")).replace("__WORDS__", read("data/words.txt")).replace("__PARTS__", read("data/parts.txt").rstrip("\n")).replace("__FOLLOW_JS__", read("src/follow.js")).replace("__SUGGEST_JS__", read("src/suggest.js")).replace("__DATA__", '{"lw":' + read("data/lw.json") + "}")
# The page may hold a GitHub token, so it can only talk to itself, GitHub and the local helper
CSP = ('<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\' \'unsafe-inline\'; style-src \'unsafe-inline\' https://fonts.googleapis.com; '
       'font-src https://fonts.gstatic.com; img-src \'self\' data:; manifest-src \'self\'; worker-src \'self\'; base-uri \'none\'; form-action \'none\'; '
       'connect-src \'self\' https://api.github.com ws://localhost:8321">')
if len(sys.argv) > 1:
    out = pathlib.Path(sys.argv[1])
    html = html.replace("<!--PWA-->\n", "").replace("__VERSION__", "")
else:
    out = root / "dist" / "index.html"
    out.parent.mkdir(exist_ok=True)
    pwa = sorted((root / "src/pwa").iterdir())
    version = hashlib.sha256(html.encode() + b"".join(p.read_bytes() for p in pwa)).hexdigest()[:12]
    html = html.replace("<!--PWA-->", '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n'
                        '<link rel="apple-touch-icon" href="icon-192.png">\n<meta name="theme-color" content="#18181c">\n' + CSP).replace("__VERSION__", version)
    for p in pwa:
        shutil.copy(p, out.parent)
    (out.parent / "version.json").write_text(json.dumps({"version": version}))
out.write_text(html, encoding="utf-8")
print(out, len(html) // 1024, "KB")
