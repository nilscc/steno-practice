"""Write data/touch.json, the words of the touch drills: single strokes from chapters 5-12, grouped by vowel chord, left-hand chord and right-hand chord.

    python3 tools/touch.py path/to/lapwing-for-beginners path/to/lapwing-base.json data/lw.json data/touch.json
"""
import json,re,sys,collections
BOOK,DICT,DRILLS,OUT=sys.argv[1:5]
d=json.load(open(DRILLS))
# chord: (label, example, chapter)
VT={'A':('short a','cat, bag',5),'O':('short o','hot (spelled o)',5),'E':('short e','bet',5),'U':('short u','cut',5),'EU':('short i','sit',5),
 'AEU':('long a','pay, pair',7),'AOE':('long e','see',8),'AOEU':('long i','ice, tire',8),'OE':('long o','tote',7),'AOU':('long u, ew','cube, glue',7),
 'AO':('oo spelling','wood, tool',8),'AU':('aw, other short o','law, bought',8),'OU':('ow','cow, our',7),'OEU':('oy','toy, soil',7),'AE':('AEU or AOE when taken','stare, steal',8)}
LT={'S':('s','sat',5),'T':('t','ten',5),'K':('k, c','king, car',5),'P':('p','pat',5),'W':('w','win',5),'H':('h','hot',5),'R':('r','red',5),
 'ST':('st','stop',5),'SK':('sc, sk','scar',5),'SP':('sp','spot',5),'SH':('sh','shop',5),'TH':('th','thug',5),'TR':('tr','trap',5),'KH':('ch','chug',5),
 'KR':('cr','crop',5),'PR':('pr','prat',5),'TK':('d','dab',5),'PW':('b','bot',5),'HR':('l','let',5),
 'TP':('f','fad',6),'KW':('q','quit',6),'PH':('m','mod',6),'TKPW':('g','get',6),'TPH':('n','not',6),'KWH':('y','yet',6),'STKPW':('z','zit',6),'SR':('v','vat',6),'SKWR':('j','job',6),
 'WR':('wr','write',12),'WH':('wh','when',12)}
RT={'F':('f, v','puff, cave',5),'R':('r','car',5),'P':('p','hip',5),'B':('b','lob',5),'L':('l','fall',5),'G':('g','sag',5),'T':('t','pit',5),'S':('s','pass',5),'D':('d','tad',5),'Z':('z','jazz',5),
 'PL':('m','calm',9),'BG':('k','back',9),'*PL':('mp','bump',9),'*T':('th','path',9),'*LG':('lk','calc',9),
 'PB':('n','lawn',10),'PBLG':('j, dge','grudge',10),'LG':('lch, lj','belch, bulge',10),'FRB':('rv','swerve',10),'*FRB':('rf','turf',10),
 'PBG':('ng','sing',10),'*PBG':('nk','plank',10),'FP':('ch','couch',10),'RB':('sh','trash',10),'FRPB':('rch, nch','larch, punch',10),
 'GS':('shun','ocean',11),'BGS':('x, kshun','axe',11),'*BGS':('kshun when taken','faction',11),'PLT':('ment','moment',11),'LT':('let','scarlet',11),
 'BL':('bl','global',11),'BLT':('bility','stability',11),'RBS':('shus','cautious',11),'RBL':('shal','social',11),'FT':('st (F as s)','trust',12),'GT':('xt','text',12)}
XL={'PBL':'nbl','FBLT':'sibility','RPLT':'rment','FPL':'sm (F as s)','FBG':'sk (F as s)'}
SP={'T':'th','PL':'mp','LG':'l[kc]','FRB':'rf','PBG':'nk','BGS':'ct'}
def starpart(w,r): return r in SP and re.search(SP[r],w) is not None
V=collections.defaultdict(list);L=collections.defaultdict(list);R=collections.defaultdict(list);CH={}
seen={'V':set(),'L':set(),'R':set()}
for c in d:
  if c['n']>12: continue
  for s in c['subs']:
    for t in s['w']:
      if ' ' in t or '\u00a0' in t: continue
      w,st=t.split('\t')
      if '/' in st or not w.isalpha() or not w.islower(): continue
      m=re.match(r'^([STKPWHR]*)([AO]*)(\*?)([EU]*)-?([FRPBLGTSDZ]*)$',st)
      if not m: continue
      l,a,star,e,r=m.groups();v=a+e
      if not v: continue
      def add(b,G,k):
        if w in seen[b] or len(G[k])>=60: return
        seen[b].add(w);G[k].append([w,st]);CH.setdefault((b,k),c['n'])
      if l or r: add('V',V,v)
      if l and not star: add('L',L,l)
      if r and (not star or starpart(w,r)): add('R',R,star+r)
VOW='AOEU';LEFT='STKPWHR';RIGHT='*FRPBLGTSDZ'
def spell(b,ws):
  c=collections.Counter()
  for w,_ in ws:
    if b=='L': c[re.match(r'^[^aeiou]*',w).group(0)]+=1
    else: c[re.search(r'[^aeiouy]*$',re.sub(r'e$','',w)).group(0)]+=1
  return c.most_common(1)[0][0] if c else ''
def bank(b,G,T):
  out=[]
  for k in sorted(set(G)|set(T)):
    ws=G.get(k,[])
    if k not in T and len(ws)<3: continue
    lab,ex,ch=T.get(k,(XL.get(k) if b=='R' and k in XL else spell(b,ws),ws[0][0] if ws else '',CH.get((b,k),12)))
    out.append({'c':k,'s':lab,'e':ex,'ch':ch,'t':int(k in T),'w':ws})
  out.sort(key=lambda g:(g['ch'],-g['t'],-len(g['w'])))
  return out
data={'V':bank('V',V,VT),'L':bank('L',L,LT),'R':bank('R',R,RT)}
# Conflicts: when a word uses a secondary chord (AE, AO, AU, KR, or the asterisk) because the natural stroke is taken
base=json.load(open(DICT))
def mk(l,v,star,r):
  a=''.join(c for c in v if c in 'AO');e=''.join(c for c in v if c in 'EU')
  return l+a+star+e+r
TW={'AE':[('AEU','aeu'),('AOE','aoe'),('E','short'),('A','short')],'AO':[('OE','oa'),('AOU','oa')],'AU':[('O','au')]}
CF={}
for b in data:
  for g in data[b]:
    for w,st in g['w']:
      if st in CF: continue
      m=re.match(r'^([STKPWHR]*)([AO]*)(\*?)([EU]*)-?([FRPBLGTSDZ]*)$',st);l,a,star,e,r=m.groups();v=a+e
      alts=[]
      for alt,rule in TW.get(v,[]):
        if v=='AO' and 'oa' not in w: continue
        alts.append((mk(l,alt,star,r),rule))
      if star and not starpart(w,r): alts.append((mk(l,v,'',r),'star'))
      if l=='KR' and re.match(r'c[eiy]',w): alts.append((mk('S',v,star,r),'kr'))
      hits=[]
      for st2,rule in alts:
        o=base.get(st2)
        if o and re.fullmatch(r"[A-Za-z']+",o) and o.lower()!=w: hits.append([st2,o,rule])
      if any(h[2] in ('aeu','aoe') for h in hits): hits=[h for h in hits if h[2]!='short']
      if hits: CF[st]=hits[:2]
data['CF']=CF
# Conflict drill: both words of each pair, answer = vowel chord incl. asterisk
CL={'aeu':('AE vs AEU','long a: ai/ei > a_e > ea'),'aoe':('AE vs AOE','long e: ee > ie > ea'),'short':('AE vs short vowel','ea vs short'),
    'oa':('AO vs OE','oa when OE is taken'),'au':('AU vs O','short o not spelled o')}
P=re.compile(r'^([STKPWHR]*)([AO]*)(\*?)([EU]*)-?([FRPBLGTSDZ]*)$')
CG=collections.defaultdict(list);seenp=set()
BW={t.split('\t')[0].lower() for c in d for sb in c['subs'] for t in sb['w'] if '\t' in t and ' ' not in t}
SPELL={'aeu':r'ai|ei|ay|ey|a[^aeiou]e\b','aoe':r'ee|ie','oa':r'o[^aeiou]e\b|ow|oe\b|oa','au':r'(^|[^aeiou])o(?!r)[^aeiouwy]+(le)?$','star':r'.','short':r'.'}
for st,hits in list(CF.items()):
  w=next(x[0] for b in ('V','L','R') for g in data[b] for x in g['w'] if x[1]==st)
  ok=[h for h in hits if h[2] in CL and P.match(h[0]) and h[1].lower() in BW and re.search(SPELL[h[2]],h[1].lower()) and not (h[2]=='oa' and 'AOU' in h[0])]
  if any(h[2]=='aeu' for h in ok) and any(h[2]=='aoe' for h in ok):
    longa='ea' not in w or re.match(r'(bear|pear|wear|swear|great|break|steak|yea)',w)
    ok=[h for h in ok if h[2]!=('aoe' if longa else 'aeu')]
  LA=r'^(bear|pear|wear|swear|great|break|steak|yea)'
  if 'ea' in w and not re.match(LA,w): ok=[h for h in ok if h[2]!='aeu']
  if not re.search(r'a[^aeiou]+e\b|ei|ai|ea',w): ok=[h for h in ok if h[2]!='aeu']
  if w=='bread': ok=[]
  CF[st]=ok+[h for h in hits if h[2] not in CL]
  for st2,o,rule in ok:
    if (st,st2) in seenp: continue
    seenp.add((st,st2));CG[rule].append([w,st,o.lower(),st2]);CG[rule].append([o.lower(),st2,w,st])
for k in [k for k,v in CF.items() if not v]: del CF[k]
data['C']=[{'c':k,'s':CL[k][0],'e':CL[k][1],'ch':8,'t':1,'w':CG[k]} for k in CL if CG[k]]
# Briefs: the book's brief tables (word | `STROKE` | why) from the chapter markdown, plus the lw.json brief drills
BR={}
for n in range(4,18):
  for line in open(f'{BOOK}/src/Chapter-{n:02d}.md'):
    m=re.match(r"^\|\s*([A-Za-z']+)\s*\|\s*`([A-Z*#/-]+)`(?:\s*or\s*`[^`]+`)?\s*\|\s*(.*?)\s*\|?\s*$",line)
    if m and m.group(1).lower() not in BR:
      why=re.sub(r'\[([^\]]+)\]\([^)]*\)',r'\1',m.group(3))
      why=re.sub(r'<ins>(.*?)</ins>',r'[\1]',why).replace('*','')
      BR[m.group(1).lower()]=[m.group(2),why,n]
for c in d:
  for sb in c['subs']:
    if not sb['id'].endswith('briefs') and 'Briefs' not in sb['t']: continue
    for t in sb['w']:
      if '\t' in t:
        w,st=t.split('\t');BR.setdefault(w.lower(),[st,'',c['n']])
used={x[0] for b in ('V','L','R','C') for g in data[b] for x in g['w'] if x[0] in BR and BR[x[0]][0]==x[1]}
data['BR']={w:BR[w] for w in sorted(used)}
json.dump(data,open(OUT,'w'),separators=(',',':'))
print({b:len(data[b]) for b in data})
