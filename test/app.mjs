// The app in Chromium with a simulated Uni on navigator.hid. Needs: npm i playwright, python3 build.py
import * as pw from 'playwright';
const PAGE=new URL('../dist/index.html',import.meta.url).href;let failed=0;
const b=await pw.chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900}});
await c.route(/^https?:/,x=>x.abort());
await c.addInitScript(()=>{ // simulated Uni speaking Javelin's console protocol over 64-byte reports
  const enc=new TextEncoder(),dec=new TextDecoder();
  class Dev extends EventTarget{constructor(){super();this.opened=false;this.collections=[{usagePage:0x4c4a,usage:1}];this.productName='The Uni (Javelin)';this.cmds=[];this.line=''}
    async open(){this.opened=true}async close(){this.opened=false}
    out(s){const d=enc.encode(s);for(let i=0;i<d.length;i+=64){const p=new Uint8Array(64);p.set(d.slice(i,i+64));const e=new Event('inputreport');e.data=new DataView(p.buffer);e.reportId=0;this.dispatchEvent(e)}}
    async sendReport(id,p){if(id!==0||p.length!==63)throw Error('bad report');let t=dec.decode(p.filter(x=>x)),pre='';if(/^c\d\d /.test(t)){pre=t.slice(0,4);t=t.slice(4)}this.line+=t;if(this.line.endsWith('\n')){const l=this.line.slice(0,-1);this.line='';this.cmds.push(pre+l);this.out(pre+(l==='hello'?'c01 ID Hello\n\n':/^(enable_events (paper_tape|button_state)|disable_events paper_tape button_state)$/.test(l)?'OK\n\n':'ERR Invalid command\n\n'))}}}
  const dev=new Dev();window.DEV=dev;
  const hid=new EventTarget();hid.getDevices=async()=>[];hid.requestDevice=async()=>[dev];
  Object.defineProperty(navigator,'hid',{value:hid,configurable:true});
  const q=s=>/^[A-Z]/.test(s)&&!/[#,\[\]{}]|: /.test(s)?s:JSON.stringify(s);
  window.st=(o,t,u)=>dev.out('EV e: p\no: '+(/^[A-Z-][A-Z*-]*$/.test(o)?o:JSON.stringify(o))+'\n'+(u?'u: '+u+'\n':'')+(t?'d: main.json\nt: '+(/[{},]/.test(t)?JSON.stringify(t):t)+'\n':'')+'\n');
});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(PAGE);
const T=s=>p.textContent(s);const ok=(n,v)=>{if(!v)failed++;console.log(v?'ok  ':'FAIL',n)};
await p.click('#uni');await p.waitForTimeout(200);
ok('connects',(await T('#uni'))==='Uni connected');console.log(await p.evaluate(()=>DEV.cmds));
// tape
ok('tape beside practice',await p.isVisible('#roll')&&await p.isVisible('#lessons,#v-practice'));
await p.evaluate(()=>{st('KAT','cat');st('WAU','wau');st('TER','water',1);st('*','',1);st('#-R','1');st('19','x');DEV.out('EV e: b\nd: '+btoa(String.fromCharCode(1|32,0,128,0))+'\n\n')});
console.log(await p.evaluate(()=>[...document.querySelectorAll('#roll div')].map(d=>d.className+'|'+d.innerText.replace(/\n/g,'|'))));
ok('live keys',await p.evaluate(()=>[...document.querySelectorAll('#rollkb .live')].map(k=>k.textContent).join())==='S,*,A');

await p.evaluate(()=>st('*','',1));
// drill
await p.click('nav a[data-v=practice]');await p.click('[data-l=lw12-sent]');
const cur=()=>p.evaluate(()=>({w:document.querySelector('#cur .cur')?.textContent||document.querySelector('#cur').textContent,o:document.querySelector('#stroke').textContent,m:document.querySelector('#rawmsg').textContent,p:document.querySelector('#mp').textContent,a:document.querySelector('#ma').textContent}));
let x=await cur();console.log(x);
await p.evaluate(()=>st('STKPW','zz'));console.log(await cur());
{const m=(await cur()).m;await p.evaluate(()=>st('*','',1));ok('drill hint stays after an undo',m.startsWith('You wrote STKPW')&&(await cur()).m===m&&await p.locator('#kb .k.extra').count()>0)}
await p.keyboard.type('zz ');ok('uni text ignored',(await cur()).p.startsWith('0/'));
for(const o of x.o.split('/'))await p.evaluate(o=>st(o,'x'),o);
let y=await cur();console.log(y);ok('retry advances',y.p.startsWith('1/')&&y.a==='0%');
await p.evaluate(w=>st('KPWHR',w),y.w);ok('other outline accepted',(await cur()).p.startsWith('2/'));
for(let i=0;i<400;i++){const z=await cur();if(z.w.startsWith('Done'))break;for(const o of z.o.split('/'))await p.evaluate(o=>st(o,''),o)}
console.log(await cur());await p.keyboard.type(' ');ok('space does not restart',(await cur()).w.startsWith('Done'));await p.keyboard.press('Enter');ok('enter restarts',(await cur()).p.startsWith('0/'));
await p.keyboard.press('Escape');await p.click('#close');
// free writing, raw
await p.click('nav a[data-v=write]');await p.waitForTimeout(150);await p.click('#ttoggle');ok('sidebar closes',!await p.isVisible('#roll')&&await p.evaluate(()=>JSON.parse(localStorage.getItem('steno-practice-v1')).settings.tapeClosed===true));await p.click('#ttoggle');await p.keyboard.type('hello');ok('uni text lands in free writing',await p.inputValue('#ftext')==='hello');
await p.evaluate(()=>{st('TKPWO','go');st('SRERPB','govern',1);st('-PLT','government',1)});console.log((await T('#fhint')).replace(/\s+/g,' ').slice(0,140));
await p.evaluate(()=>{st('TPH','in');st('-T','the')});console.log((await T('#fhint')).replace(/\s+/g,' ').slice(0,140));
const cnt=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('steno-practice-v1')).short['in the'].n);const n0=await cnt();
await p.evaluate(()=>st('*','',1));ok('hint stays after an undo',(await T('#fhint h3'))==='in the'&&(await T('#flist')).includes('in the'));
await p.evaluate(()=>st('-T','the'));ok('rewriting counts once',await cnt()===n0&&(await T('#fhint h3'))==='in the');
await p.evaluate(()=>{st('WAURT','water')});ok('no hint for short outline',(await T('#fhint h3'))==='in the');
await p.evaluate(()=>{st('STAOP','stoop');st('-G','{^ing}')});console.log((await T('#fhint')).replace(/\s+/g,' ').slice(0,140));

await p.click('[data-hide="stooping"]');ok('hide',!(await T('#flist')).includes('stooping'));
ok('no hint for half a word',!(await T('#flist')).includes('governTK'));await p.click('#fdrill');console.log(await cur());await p.click('#close');
await p.click('#udis');await p.waitForTimeout(100);ok('events off on disconnect',await p.evaluate(()=>DEV.cmds.at(-1)==='c01 disable_events paper_tape button_state'));await p.click('nav a[data-v=write]');
await p.fill('#ftext','');await p.type('#ftext','The information about the water, as well as people. ');
console.log((await T('#flist')).replace(/\s+/g,' '));
// typed drill still works
await p.click('nav a[data-v=practice]');await p.click('[data-l=lw5-5-cvc]');const w=(await cur()).w;await p.type('#typed',w);ok('typed drill',(await cur()).p.startsWith('1/'));await p.click('#close');
// touch drills with the Uni: its strokes count, its text does not press keys
await p.click('#uni');await p.waitForTimeout(200);await p.evaluate(()=>location.hash='touch');await p.waitForTimeout(100);
const tch=()=>p.evaluate(()=>{const r=document.querySelector('#touch').shadowRoot,S=JSON.parse(localStorage.getItem('steno-practice-v1')),w=r.getElementById('word').textContent;return{n:S.touch?.dn||0,ok:S.touch?.dok||0,on:r.querySelectorAll('.key.on').length,st:JSON.parse(document.querySelector('#touchdata').textContent).V.flatMap(g=>g.w).find(x=>x[0]===w)[1]}});
await p.keyboard.down('c');ok('uni text presses no touch key',(await tch()).on===0);await p.keyboard.up('c');
await p.evaluate(o=>st(o,'x'),(await tch()).st);let q=await tch();ok('whole word on the Uni answers a vowel drill',q.n===1&&q.ok===1);
await p.evaluate(()=>st('*','',1));ok('undo is no answer',(await tch()).n===1);await p.click('#back');await p.waitForTimeout(80);
ok('no page errors',!errs.length);
await p.setViewportSize({width:390,height:800});for(const h of ['write','progress','practice']){await p.evaluate(h=>location.hash=h,h);await p.waitForTimeout(80);ok('fits phone '+h,await p.evaluate(()=>document.documentElement.scrollWidth<=390))}
const n=await c.newPage();await n.setViewportSize({width:390,height:800});await n.goto(PAGE);await n.evaluate(()=>localStorage.clear());await n.reload();
ok('starts closed on a phone',!await n.isVisible('#sbody'));await n.click('#ttoggle');await n.reload();ok('remembers open',await n.isVisible('#sbody'));
await n.evaluate(()=>location.hash='touch');await n.waitForTimeout(80);ok('hidden over touch drills on a phone',!await n.isVisible('#side'));
await n.goto(PAGE+'#tape');await n.reload();ok('old tape address opens it',await n.isVisible('#sbody')&&await n.evaluate(()=>location.hash==='#practice'));
await b.close();process.exit(failed?1:0);
