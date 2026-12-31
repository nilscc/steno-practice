"""Read drills, briefs and sentences from a checkout of github.com/aerickt/lapwing-for-beginners and write data/lw.json.

    python3 tools/drills.py path/to/lapwing-for-beginners path/to/lapwing-base.json data/lw.json
"""
import re,json,sys,os
BOOK,DICT,OUT=sys.argv[1:4]
CH=BOOK+'/src';PR=CH+'/practice'
out=[]
for n in range(5,18):
    t=open(f'{CH}/Chapter-{n:02d}.md').read()
    title=re.search(r'# Chapter \d+:\s*(.+)',t).group(1).strip()
    links=re.findall(r'\[([^\]]+)\]\((practice/[^)]+)\)',t)
    drills=[];test=None
    for txt,f in links:
        rows=[l.rstrip('\n').split('\t') for l in open(f'{PR}/'+os.path.basename(f)) if l.strip()]
        rows=[(r[0],r[1]) for r in rows if len(r)>=2]
        if 'test' in os.path.basename(f): test=rows;continue
        if any(d['f']==f for d in drills): continue
        drills.append({'t':txt.strip(),'f':f,'rows':rows})
    # briefs table
    br=[]
    m=re.search(r'## Chapter briefs(.*?)(?=\n### |\n## |\Z)',t,re.S)
    if m:
        for line in m.group(1).splitlines():
            c=[x.strip() for x in line.strip().strip('|').split('|')]
            if len(c)>=2 and '`' in c[1] and not c[0].startswith('-'):
                st=re.search(r'`([^`]+)`',c[1]).group(1)
                br.append((c[0],st))
    ex=[]
    m=re.search(r'### Extra briefs(.*?)(?=\n### |\n## |\Z)',t,re.S)
    if m:
        for line in m.group(1).splitlines():
            c=[x.strip() for x in line.strip().strip('|').split('|')]
            if len(c)>=2 and '`' in c[1] and not c[0].startswith('-'):
                ex.append((c[0],re.search(r'`([^`]+)`',c[1]).group(1)))
    sents=[];ans=[]
    m=re.search(r'### Practice sentences(.*?)#### Answers(.*?)(?=\n### |\n## |\Z)',t,re.S)
    if m:
        sents=re.findall(r'^\s*\d+\.\s*(.+)$',m.group(1),re.M)
        ans=re.findall(r'^\s*\d+\.\s*`([^`]+)`',m.group(2),re.M)
    out.append({'n':n,'t':title,'drills':drills,'test':test,'br':br,'ex':ex,'sents':sents,'ans':ans})
    print(n,title,'|',[(d['t'],len(d['rows'])) for d in drills],'test',len(test or []),'br',len(br),'ex',len(ex),'sent',len(sents),len(ans))

# ---- drills in the app's format ----
P=json.loads(json.dumps(out))
base=json.load(open(DICT))
NB=' '
rev={}
for st,w in base.items():
    if w not in rev or (st.count('/'),len(st))<(rev[w].count('/'),len(rev[w])): rev[w]=st
punct={'.':'TP-PL','?':'KW-PL',',':'KW-BG','!':'TP-BG',':':'STPH-FPLT'}
SEC={5:'Left hand',6:'Left hand',7:'Vowels',8:'Vowels',9:'Right hand',10:'Right hand',11:'Right hand',12:'Longer words',13:'Longer words',14:'Longer words',15:'Longer words',16:'Briefs and shortening',17:'Briefs and shortening'}
def clean(t):
    t=t.replace('`','').replace('  ',' ')
    t=re.sub(r'\s*drill$','',t);t=re.sub(r'^Single syllable ','',t);t=re.sub(r'^right hand ','Right hand ',t)
    t=re.sub(r'^(dbl|fqm|gny|zvj|Dbl|Fqm|Gny|Zvj)\b',lambda m:m.group(1).upper(),t)
    return t[0].upper()+t[1:]
def tok(w,s): return w.replace(' ',NB)+'\t'+s
# The book's answers write most phrases word by word. Use the one-stroke phrases from the briefs of this and earlier chapters instead.
PHRASES={}
def learn(briefs):
    for w,s in briefs:
        k=tuple(w.lower().split())
        if len(k)==2: PHRASES.setdefault(k,s)
def phrases(ts,ans):
    out=[];i=0
    while i<len(ts):
        s=PHRASES.get(tuple(t.lower() for t in ts[i:i+2]))
        out.append((' '.join(ts[i:i+2]),s) if s else (ts[i],ans[i]))
        i+=2 if s else 1
    return out
seen=set();chs=[];miss=[]
for c in P:
    n=c['n'];subs=[]
    lk={}
    for d in c['drills']:
        for w,s in d['rows']: lk.setdefault(w.lower(),s)
    allbr=c['br']+c.get('ex',[])
    learn(allbr)
    for w,s in c['br']: lk[w.lower()]=s
    for d in c['drills']:
        if d['f'] in seen: continue
        seen.add(d['f'])
        sid=f"lw{n}-"+re.sub(r'\W+','-',d['f'].split('/')[-1][:-4])
        subs.append({'id':sid,'t':clean(d['t']),'w':[tok(w,s) for w,s in d['rows']]})
    if c['sents']:
        ss=[]
        for i,sn in enumerate(c['sents']):
            toks=re.findall(r"[A-Za-z']+|[.,?!:]",sn)
            ans=c['ans'][i].split('/') if i<len(c['ans']) else []
            if len(ans)!=len(toks):
                ans=[lk.get(t.lower()) or punct.get(t) or rev.get(t) or rev.get(t.lower()) for t in toks]
            if None in ans: miss.append((n,sn,toks,ans));continue
            ss.append(' '.join(tok(t,a) for t,a in phrases(toks,ans)))
        subs.append({'id':f'lw{n}-sent','t':'Sentences','w':ss,'fixed':1})
    if allbr:
        subs.append({'id':f'lw{n}-briefs','t':'Briefs','w':[tok(w,s) for w,s in allbr]*2,'fixed':1})
    if c['test']:
        subs.append({'id':f'lw{n}-test','t':'Chapter test','w':[tok(w,s) for w,s in c['test']],'test':1})
    chs.append({'id':f'lw{n}','n':n,'sec':SEC[n],'t':c['t'],'subs':subs})
# chapter 18
L='a A* b PW* c KR* d TK* e *E f TP* g TKPW* h H* i *EU j SKWR* k K* l HR* m PH* n TPH* o O* p P* q KW* r R* s S* t T* u *U v SR* w W* x KP* y KWH* z STKPW*'.split()
letters=[tok(L[i],L[i+1]) for i in range(0,len(L),2)]
upper=[tok(L[i].upper(),L[i+1]+'P') for i in range(0,len(L),2)]
D={'1':'#-R','2':'#-B','3':'#-G','4':'#-FR','5':'#-PB','6':'#-LG','7':'#-F','8':'#-P','9':'#-L','0':'#E'}
digits=[tok(k,v) for k,v in D.items()]
zeros=[tok('10','#ER'),tok('5000','#EUPB'),tok('800','#UP'),tok('20','#EB'),tok('100','#UR'),tok('300','#UG'),tok('2000','#EUB'),tok('70','#EF'),tok('400','#UFR'),tok('90','#EL')]
import random;random.seed(4)
multi=[]
for _ in range(30):
    k=random.randint(2,4);num=''.join(random.choice('123456789') if i==0 else random.choice('0123456789') for i in range(k))
    multi.append(tok(num,'/'.join(D[ch] for ch in num)))
chs.append({'id':'lw18','n':18,'sec':'Fingerspelling and numbers','t':'Fingerspelling and numbers','subs':[
 {'id':'lw18-az','t':'Alphabet a to z','w':[' '.join(letters)],'fixed':1},
 {'id':'lw18-letters','t':'Random letters','w':letters},
 {'id':'lw18-upper','t':'Capital letters','w':upper},
 {'id':'lw18-digits','t':'Digits','w':digits},
 {'id':'lw18-zeros','t':'Trailing zeros','w':zeros},
 {'id':'lw18-multi','t':'Longer numbers','w':multi}]})
for c in chs: print(c['id'],c['sec'],c['t'],[(s['t'],len(s['w'])) for s in c['subs']])
print('sentence misses',miss)
json.dump(chs,open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
