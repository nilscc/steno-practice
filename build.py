#!/usr/bin/env python3
"""Build the app.

    python3 build.py             dist/ for hosting: installable, works offline, reloads itself after a deployment
    python3 build.py FILE.html   one self-contained file without those parts
"""
import hashlib, json, pathlib, shutil, sys
root = pathlib.Path(__file__).resolve().parent
read = lambda p: (root / p).read_text(encoding="utf-8")
html = read("src/app.html").replace("__BRIEFS__", read("data/briefs.json")).replace("__DATA__", '{"lw":' + read("data/lw.json") + "}")
if len(sys.argv) > 1:
    out = pathlib.Path(sys.argv[1])
    html = html.replace("<!--PWA-->\n", "").replace("__VERSION__", "")
else:
    out = root / "dist" / "index.html"
    out.parent.mkdir(exist_ok=True)
    pwa = sorted((root / "src/pwa").iterdir())
    version = hashlib.sha256(html.encode() + b"".join(p.read_bytes() for p in pwa)).hexdigest()[:12]
    html = html.replace("<!--PWA-->", '<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="icon-192.png">\n'
                        '<link rel="apple-touch-icon" href="icon-192.png">\n<meta name="theme-color" content="#18181c">').replace("__VERSION__", version)
    for p in pwa:
        shutil.copy(p, out.parent)
    (out.parent / "version.json").write_text(json.dumps({"version": version}))
out.write_text(html, encoding="utf-8")
print(out, len(html) // 1024, "KB")
