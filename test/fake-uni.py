# fake Uni on a pty: answers the console and writes strokes when told to over stdin
import os,pty,tty,sys,threading
m,s=pty.openpty();tty.setraw(m);tty.setraw(s);print(os.ttyname(s),flush=True)
def out(t):
    d=t.encode()
    for i in range(0,len(d),64): os.write(m,d[i:i+64].ljust(64,b'\0'))
def rd():
    buf=b''
    while True:
        d=os.read(m,64);buf+=d.replace(b'\0',b'')
        while b'\n' in buf:
            l,buf=buf.split(b'\n',1);l=l.decode();print('CMD',l,flush=True)
            p=l[:4] if l[:1]=='c' and l[3:4]==' ' else '';out(p+('c01 ID Hello\n\n' if l=='hello' else 'OK\n\n'))
threading.Thread(target=rd,daemon=True).start()
for l in sys.stdin: out(l.encode().decode('unicode_escape'))
