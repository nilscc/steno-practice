"""What unfinished outlines write, so that the drills can follow typed text stroke by stroke without the Uni connected.

    python3 tools/parts.py path/to/lapwing-base.json data/lw.json data/briefs.json data/words.txt data/parts.txt

Holds every entry that takes part in writing the beginning of an outline the app can show and is not in words.txt already. A stroke that is in
neither file on its own has no entry in the dictionary and comes out as the stroke itself. One line per entry: outline, tab, translation."""
import json,re,sys
base,lw,briefs=(json.load(open(p)) for p in sys.argv[1:4]);words,out=sys.argv[4:6]
outs={t.partition('\t')[2] for c in lw for s in c['subs'] for g in s['w'] for t in g.split(' ')}
outs|={o.rstrip('!') for v in briefs.values() for o in v[1:]}
outs|={o for l in open(words) for o in l.rstrip('\n').partition('\t')[2].split(' ')}
known={o for l in open(words) for o in l.rstrip('\n').partition('\t')[2].split(' ')}
used={o for o in base if '/' not in o} # all single strokes, for outlines that were saved by hand
for o in outs:
    s=o.split('/')
    for n in range(2,len(s)):
        i=0
        while i<n:
            j=next((j for j in range(n,i,-1) if '/'.join(s[i:j]) in base),i+1)
            if j-i>1: used.add('/'.join(s[i:j]))
            i=j
with open(out,'w') as f:
    for o in sorted(used-known):
        if '\n' not in base[o] and '\t' not in base[o]: f.write(o+'\t'+base[o]+'\n')
print(len(outs),'outlines,',len(used-known),'entries')
