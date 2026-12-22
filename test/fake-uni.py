# fake Uni on a pty: answers the console and writes strokes when told to over stdin
import os,pty,tty,sys,threading
m,s=pty.openpty();tty.setraw(m);tty.setraw(s);print(os.ttyname(s),flush=True)
def out(t):
    d=t.encode()
    for i in range(0,len(d),64): os.write(m,d[i:i+64].ljust(64,b'\0'))
D={'KAT':'cat'}
def dic(l):
    c,_,a=l.partition(' ')
    if c=='lookup_stroke': return '{t: %s,d: main.json}\n\n'%D[a] if a in D else '[]\n\n'
    if c=='add_user_entry': o,_,w=a.partition(' ');D[o]=w
    if c=='lookup': return '['+','.join('{o: %s,d: main.json}'%o for o in D if D[o]==a)+']\n\n'
    return 'OK\n\n'
def rd():
    buf=b''
    while True:
        d=os.read(m,64);buf+=d.replace(b'\0',b'')
        while b'\n' in buf:
            l,buf=buf.split(b'\n',1);l=l.decode();print('CMD',l,flush=True)
            p=l[:4] if l[:1]=='c' and l[3:4]==' ' else '';out(p+('c01 ID Hello\n\n' if l=='hello' else dic(l[4:])))
threading.Thread(target=rd,daemon=True).start()
for l in sys.stdin: out(l.encode().decode('unicode_escape'))
