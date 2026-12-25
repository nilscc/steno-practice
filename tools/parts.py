"""What unfinished outlines write, so that the drills can follow typed text stroke by stroke without the Uni connected.

    python3 tools/parts.py path/to/lapwing-base.json data/parts.txt

Holds every single stroke of the dictionary and every longer entry that takes part in writing the beginning of another outline.
A stroke that is not in here has no entry and comes out as the stroke itself. One line per entry: outline, tab, translation."""
import json,sys
base=json.load(open(sys.argv[1]))
used={o for o in base if '/' not in o}
for o in base:
    s=o.split('/')
    for n in range(2,len(s)):
        i=0
        while i<n:
            j=next((j for j in range(n,i,-1) if '/'.join(s[i:j]) in base),i+1)
            if j-i>1: used.add('/'.join(s[i:j]))
            i=j
with open(sys.argv[2],'w') as f:
    for o in sorted(used):
        if '\n' not in base[o] and '\t' not in base[o]: f.write(o+'\t'+base[o]+'\n')
print(len(used),'entries')
