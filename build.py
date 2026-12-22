#!/usr/bin/env python3
"""Put the page and its data into one self-contained file: python3 build.py [output, default dist/index.html]"""
import pathlib, sys
root = pathlib.Path(__file__).resolve().parent
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else root / "dist" / "index.html"
read = lambda p: (root / p).read_text(encoding="utf-8")
html = read("src/app.html").replace("__BRIEFS__", read("data/briefs.json")).replace("__DATA__", '{"lw":' + read("data/lw.json") + "}")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding="utf-8")
print(out, len(html) // 1024, "KB")
