"""Word list of the overlay (github.com/nilscc/steno), not used by this app: single words with their best outlines, most common word first.

    pip install wordfreq
    python3 tools/words.py path/to/lapwing-base.json data/lw.json words.txt

One line per word: word, tab, up to 3 outlines separated by spaces."""
import json,re,sys
from collections import defaultdict
from wordfreq import zipf_frequency
base,lw=(json.load(open(p)) for p in sys.argv[1:3]);out=sys.argv[3]
book=defaultdict(set)
for c in lw:
    for s in c['subs']:
        for g in s['w']:
            for t in g.split(' '):
                w,_,o=t.partition('\t');book[w.lower()].add(o)
rev=defaultdict(list)
for o,w in base.items():
    if re.fullmatch(r"[A-Za-z][A-Za-z'-]*",w) and not re.search(r'[#\d]',o): rev[w].append(o)
FIRST={'a':'AEO','e':'AEUO','i':'EUA','o':'OAU','u':'UAEO','b':'P','c':'KS','d':'T','f':'T','g':'TS','h':'H','j':'S','k':'KT','l':'H','m':'P','n':'T','p':'P','q':'K','r':'R','s':'S','t':'T','v':'S','w':'WR','x':'K','y':'K','z':'S'}
def rank(o,w):
    fits=o.lstrip('-*')[:1] in FIRST[w[0].lower()] and not o.startswith('-')
    return (o not in book[w.lower()],not fits,o.count('/'),len(o))
words=sorted(rev,key=lambda w:(-zipf_frequency(w,'en'),w))
with open(out,'w') as f:
    for w in words: f.write(w+'\t'+' '.join(sorted(rev[w],key=lambda o:rank(o,w))[:3])+'\n')
print(len(words),'words')
