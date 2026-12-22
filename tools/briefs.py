"""Shorter-outline table for the Free writing section: 

    python3 tools/briefs.py path/to/lapwing-base.json data/lw.json data/briefs.json

{text: [strokes in the longest outline, "OUTLINE", "OUTLINE", ...]}; a trailing "!" marks an outline the book teaches."""
import json,re,sys
from collections import defaultdict
base,lw=(json.load(open(p)) for p in sys.argv[1:3]);out=sys.argv[3]
book=defaultdict(set)
for c in lw:
    if c['n']==18: continue
    for s in c['subs']:
        for g in s['w']:
            for t in g.split(' '):
                w,_,o=t.partition('\t');book[w.replace('\xa0',' ').lower()].add(o)
OK=re.compile(r"^[A-Za-z][A-Za-z'-]*( [A-Za-z'-]+)*$")
rev=defaultdict(list)
for o,w in base.items():
    if OK.match(w) and '#' not in o: rev[w].append(o)
FIRST={'a':'AEO','e':'AEUO','i':'EUA','o':'OAU','u':'UAEO','b':'P','c':'KS','d':'T','f':'T','g':'TS','h':'H','j':'S','k':'KT','l':'H','m':'P','n':'T','p':'P','q':'K','r':'R','s':'S','t':'T','v':'S','w':'WR','x':'K','y':'K','z':'S'}
n=lambda o:o.count('/')+1
def fits(o,w): return o.lstrip('-*')[:1] in FIRST.get(w[0].lower(),'') and not o.startswith('-')
def rank(o,w): return (n(o),o not in book[w.lower()],not fits(o,w),len(o.replace('/','').replace('-','')))
D={}
for w,os in rev.items():
    words=len(w.split(' '))
    lo=min(map(n,os));hi=max(map(n,os))
    if words==1 and lo==hi: continue
    if words>1 and lo>=words and lo==hi: continue
    # one-stroke outlines that match neither the book nor the first sound are mostly misstrokes; keep them only if nothing else is as short
    c=sorted((o for o in os if n(o)<max(hi,words)),key=lambda o:rank(o,w))
    good=[o for o in c if o in book[w.lower()] or fits(o,w)] or c
    keep=[o for o in good if n(o)==n(good[0])][:2]
    if not keep: continue
    D[w]=[max(hi,words)]+[o+('!' if o in book[w.lower()] else '') for o in keep]
json.dump(D,open(out,'w'),ensure_ascii=False,separators=(',',':'))
print(len(D),'entries')
