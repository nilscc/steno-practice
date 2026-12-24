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
    async sendReport(id,p){if(id!==0||p.length!==63)throw Error('bad report');let t=dec.decode(p.filter(x=>x)),pre='';if(/^c\d\d /.test(t)){pre=t.slice(0,4);t=t.slice(4)}this.line+=t;if(this.line.endsWith('\n')){const l=this.line.slice(0,-1);this.line='';this.cmds.push(pre+l);this.out(pre+(/^(lookup|lookup_stroke|add_user_entry) /.test(l)?dict(l):l==='hello'?'c01 ID Hello\n\n':/^(enable_events (paper_tape|button_state)|disable_events paper_tape button_state)$/.test(l)?'OK\n\n':'ERR Invalid command\n\n'))}}}
  const DICT=window.DICT={KAT:'cat',KUT:'cut','KAOU/PWER/TPHE/TES':'taken already'};
  const dict=l=>{const [c,a,...x]=l.split(' '),w=x.join(' ');
    if(c==='add_user_entry'){DICT[a]=w;return 'OK\n\n'}
    if(c==='lookup_stroke')return DICT[a]?`{t: ${JSON.stringify(DICT[a])},d: user_dictionary,r: 1}\n\n`:a.startsWith('KAOU/PWER')?'t: "cue burr"\n\n':'[]\n\n';
    const os=Object.keys(DICT).filter(o=>DICT[o]===a).map((o,i)=>`{o: ${o},d: ${i?0:'main.json'}}`);return (os.length===1?os[0]:'['+os+']')+'\n\n'};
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
ok('tape shows the outline of the drill in full',await p.evaluate(()=>{const e=document.querySelector('#roll div:last-child .rs'),r=e.getBoundingClientRect(),o=document.querySelector('#roll').getBoundingClientRect();return /^Drill outline: \S+$/.test(e.textContent)&&e.scrollWidth<=e.clientWidth&&r.bottom<=o.bottom&&r.right<=o.right}));
for(let i=0;i<400;i++){const z=await cur();if(z.w.startsWith('Done'))break;for(const o of z.o.split('/'))await p.evaluate(o=>st(o,''),o)}
console.log(await cur());await p.keyboard.type(' ');ok('space does not restart',(await cur()).w.startsWith('Done'));await p.keyboard.press('Enter');ok('enter restarts',(await cur()).p.startsWith('0/'));
{const id=()=>p.evaluate(()=>document.activeElement.id);
await p.focus('#restart');await p.keyboard.press('Enter');ok('restart by key lets go of the button',await id()!=='restart');
let n=0;await p.exposeFunction('again',()=>n++);await p.evaluate(()=>document.querySelector('#restart').addEventListener('click',()=>again()));await p.keyboard.type(' cat ');await p.keyboard.press('Enter');ok('text from the uni does not restart',n===0);
await p.focus('#skip');await p.keyboard.press('Enter');ok('skip too',await id()!=='skip')}
await p.keyboard.press('Escape');await p.click('#close');
// several strokes: only the keyboard of the current one is lit
let two;for(const l of await p.evaluate(()=>[...document.querySelectorAll('[data-l]')].map(e=>e.dataset.l))){await p.evaluate(l=>pick(l),l);
  for(let i=0;i<60;i++){const z=await cur();if(!z.o||z.w.startsWith('Done'))break;const q=z.o.split('/');if(q.length===2&&q[0]!==q[1]&&!z.o.includes('*')){two=q;break}for(const o of q)await p.evaluate(o=>st(o,''),o)}
  if(two)break;await p.click('#close')}
console.log(two);const lit=c=>p.evaluate(c=>[...document.querySelectorAll('#kb .kb')].map(b=>[...b.querySelectorAll('.k.'+c)].map(k=>k.textContent).join('')).join('|'),c);
const btns=(...n)=>p.evaluate(n=>{const b=[0,0,0,0,0];for(const k of n)b[k>>3]|=1<<(k&7);DEV.out('EV e: b\nd: '+btoa(String.fromCharCode(...b))+'\n\n')},n);
ok('hint shows the first stroke only',/^[^|]+\|$/.test(await lit('on'))&&(await cur()).o===two.join('/'));
await btns(0,1);const l1=await lit('live');ok('pressed keys on the first keyboard only',l1.endsWith('|')&&l1.length===3&&await p.evaluate(()=>!document.querySelector('#side .live')));
await p.evaluate(two=>st(two[0],'x'),two);ok('then the second stroke only',/^\|[^|]+$/.test(await lit('on')));
await btns(0);ok('keys being let go do not light up',await lit('live')==='|');await btns(0,2);ok('new ones do, on the second keyboard',/^\|..$/.test(await lit('live')));await btns();
await p.evaluate(()=>st('STKPW','zz'));const ex=await lit('extra');ok('wrong keys on the second keyboard',ex.startsWith('|')&&ex.length>1);
await p.evaluate(()=>st('*','',1));ok('hint stays on the second stroke after an undo',(await lit('on')).startsWith('|'));
await p.click('#close');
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
// suggestions
const W=ms=>p.waitForTimeout(ms),sug=async()=>(await p.isVisible('#sug'))?(await p.innerText('#sug')).replace(/\s+/g,' '):'';
await p.click('nav a[data-v=write]');await W(100);ok('no note while connected',!await p.isVisible('#unote'));
const ev=f=>p.evaluate(f),rows=()=>p.evaluate(()=>[...document.querySelectorAll('#sug .row2')].map(x=>x.dataset.w)),look=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('steno-practice-v1')).look||{});
await ev(()=>{st('-FPLT','{.}');st('KAT','cat');st('*','',1)});let r1=await rows();console.log(r1);ok('suggests on the first undo',r1.length===6&&!r1.includes('cat'));
await ev(()=>st('KAT','cat'));let r2=await rows();console.log(r2);ok('same word again brings others',r2.length>0&&!r2.some(w=>r1.includes(w)));
await ev(()=>st('*','',1));ok('and its undo does not skip twice',(await rows()).join()===r2.join());
await ev(()=>{st('KUT','cut');st('*','',1)});console.log(await rows());
await ev(()=>st('KOT','cot'));ok('stays while the word may go on',(await rows()).length>0&&!(await look()).cot);
await ev(()=>st('TKOG','dog'));ok('next word hides them',!await p.isVisible('#sug'));ok('accepted word is counted',(await look()).cot?.n===1&&(await look()).cot.o==='KOT');
await ev(()=>{st('*','',1);st('*','',1)});ok('undoing it takes that back',!(await look()).cot&&await p.isVisible('#sug'));
await ev(()=>{st('KOT','cot');st('TER','cotter',1);st('-T','the')});let lk=await look();ok('counts the whole word, not half of it',lk.cotter?.o==='KOT/TER'&&!lk.cot);
await ev(()=>{st('-FPLT','{.}');st('KAT','cat');st('*','',1);st('KAT','cat');st('-T','the')});ok('rewriting the same word is no lookup',!(await look()).cat);
await ev(()=>{st('-FPLT','{.}');st('*','',1)});ok('undone punctuation suggests nothing',!await p.isVisible('#sug'));
await ev(()=>{st('-FPLT','{.}');st('TPHES','nes');st('SAEUR','sair');st('*','',1);st('*','',1)});let g=await sug();console.log(g);ok('longer attempt',g.includes('necessary'));
await p.hover('#sug [data-w=necessary]');ok('hover shows it in the hint box',(await T('#fhint h3'))==='necessary');
const spell=async w=>{for(const c of w){await p.evaluate(c=>st(c.toUpperCase()==='K'?'K*':'T*','{>}{&'+c+'}'),c);await W(15)}};
await p.evaluate(()=>st('-FPLT','{.}'));await spell('cat');await W(100);g=await sug();console.log(g);ok('spelled word is looked up',g.startsWith('cat ✕ cat KAT'));
for(let i=0;i<3;i++)await p.evaluate(()=>st('*','',1));ok('result stays while letters are undone',(await sug()).startsWith('cat ✕ cat KAT'));
await ev(()=>{st('KAT','cat');st('-T','the')});ok('looked-up word is counted and hidden',(await look()).cat?.n===1&&!await p.isVisible('#sug'));
await spell('cat');await W(100);await ev(()=>st('-FPLT','{.}'));ok('spelled word counts too',(await look()).cat?.n===2&&!await p.isVisible('#sug'));
ok('lookups from two devices add up',await ev(()=>{const f=(n,x)=>({chapters:{},words:{},sessions:[],settings:{},look:{cat:{o:'KAT',n},...x}});const m=merge(f(5,{a:{o:'A',n:1}}),f(4,{b:{o:'PW',n:2}}),f(3)).look;return m.cat.n===6&&m.a.n===1&&m.b.n===2}));
await p.click('#ldrill');ok('looked-up words drill',(await T('#lname')).startsWith('Looked-up'));await p.click('#close');await p.click('nav a[data-v=write]');await W(100);
await p.evaluate(()=>st('-FPLT','{.}'));await spell('kubernetes');await W(1200);g=await sug();console.log(g);
ok('offers free outlines only',g.includes('still free')&&!g.includes('KAOU/PWER/TPHE/TES'));
await p.click('#sug [data-a=cap]');await p.evaluate(()=>st('KAT','cat'));await W(100);g=await sug();ok('taken outline cannot be saved',g.includes('KAT is taken by "cat"')&&await p.isDisabled('#sug [data-a=save]'));
const ft=await p.inputValue('#ftext');await p.keyboard.type('x');ok('text is dropped while capturing',await p.inputValue('#ftext')===ft);
await p.evaluate(()=>{st('*','',1);st('KAOUB','')});await W(100);ok('own outline is free',(await sug()).includes('KAOUB is free'));
await p.click('#sug [data-a=save]');await W(150);g=await sug();console.log(g);ok('saved on the Uni',g.includes('Saved')&&await p.evaluate(()=>DICT.KAOUB==='kubernetes'&&DICT.KAT==='cat'));
ok('text field has the focus again',await p.evaluate(()=>document.activeElement.id==='ftext'));
await p.keyboard.type(' ');await W(1000);await p.keyboard.type('squirr');await W(400);g=await sug();console.log(g);ok('typed word is looked up',g.startsWith('squirr ')&&g.includes('squirrel'));
// worth learning: hover and lock
const h3=()=>T('#fhint h3');await p.evaluate(()=>{st('TPH','in');st('-T','the')});await p.evaluate(()=>{st('TKPWO','go');st('SRERPB','govern',1);st('-PLT','government',1)});const top=await h3();
const other=await p.evaluate(t=>[...document.querySelectorAll('#flist tr[data-w]')].map(x=>x.dataset.w).find(w=>w!==t),top);
await p.hover(`#flist tr[data-w="${other}"]`);ok('hover previews',await h3()===other);await p.hover('#ftext');ok('and goes back',await h3()===top);
await p.click(`#flist tr[data-w="${other}"] td.s`);await p.hover('#ftext');ok('click locks',await h3()===other&&await p.locator('#flist tr.lock').count()===1);
await p.evaluate(()=>{st('-FPLT','{.}');st('TPH','in');st('-T','the')});ok('a new hint ends the lock',await h3()==='in the'||other==='in the');
await p.click('#udis');await p.waitForTimeout(100);ok('events off on disconnect',await p.evaluate(()=>DEV.cmds.at(-1)==='c01 disable_events paper_tape button_state'));await p.click('nav a[data-v=write]');
await p.fill('#ftext','');await p.type('#ftext','The information about the water, as well as people. ');
console.log((await T('#flist')).replace(/\s+/g,' '));
// typed drill still works
await p.click('nav a[data-v=practice]');await p.click('[data-l=lw5-5-cvc]');const w=(await cur()).w;await p.type('#typed',w);ok('typed drill',(await cur()).p.startsWith('1/'));await p.click('#close');
// typed text alone: the stroke is told from what an unfinished outline writes
{const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y),stg=(o,w)=>p.evaluate(([o,w])=>{const m=stages(o,w);return m&&[...m]},[o,w]);
ok('first stroke',eq(await stg('KOT/TER','cotter'),[['',0],['cot',1]]));ok('prefix and stroke without entry',eq(await stg('A/TPHAL/TKPWULS','analgous'),[['',0],['a',1],['atphal',2]]));
ok('ending changes the spelling',(await stg('RUPB/-G/KAT','x')).some(x=>x[0]==='running'&&x[1]===2));ok('stage that writes the word is unclear',await stg('SRAEUR/KWREU','vary')===null);
const lit2=()=>p.evaluate(()=>[...document.querySelectorAll('#kb .kb')].map(b=>b.querySelectorAll('.k.on').length?1:0).join(''));
let w;for(const l of await p.evaluate(()=>[...document.querySelectorAll('[data-l]')].map(e=>e.dataset.l))){await p.evaluate(l=>pick(l),l);await p.waitForTimeout(70);
  for(let i=0;i<40;i++){const z=await cur();if(!z.o||z.w.startsWith('Done'))break;const m=z.o.split('/').length===2&&await stg(z.o,z.w);if(m&&!z.w.toLowerCase().startsWith(m[1][0])){w={...z,t:m[1][0]};break}await p.fill('#typed',z.w)}
  if(w)break;await p.click('#close')}
console.log(w);ok('typed: first keyboard lit',await lit2()==='10');const miss=(await cur()).a;
await p.type('#typed',w.t);await p.waitForTimeout(80);ok('typed: then the second',await lit2()==='01');
await p.waitForTimeout(500);ok('unfinished outline is no miss',await p.evaluate(()=>document.querySelector('#typed').className)==='good');
await p.fill('#typed',w.t+' zzz');await p.waitForTimeout(80);ok('stays after a wrong stroke',await lit2()==='01');
await p.fill('#typed','');await p.waitForTimeout(80);ok('back to the first after undoing it',await lit2()==='10');
await p.fill('#typed',w.t);await p.waitForTimeout(80);await p.fill('#typed',w.w);ok('word accepted',(await cur()).w!==w.w||(await cur()).p.split('/')[0]!==w.p.split('/')[0]);await p.click('#close')}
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
// read chapters have a section of their own below the others
{const secs=()=>n.evaluate(()=>[...document.querySelectorAll('#lessons .sech')].map(h=>h.textContent+':'+[...h.nextElementSibling.querySelectorAll('[data-c]')].map(c=>c.dataset.c.slice(5)).join())),parts=()=>n.evaluate(()=>[...document.querySelectorAll('#parts>.part')].map(e=>e.querySelector('h3').textContent+':'+[...e.querySelectorAll('[data-c]')].map(c=>c.dataset.c.slice(5)).join()));
await n.evaluate(()=>location.hash='practice');await n.waitForTimeout(60);const s0=await secs(),p0=await parts();ok('no read section without read chapters',!s0.some(x=>x.startsWith('Already read:')));
await n.click('#lessons [data-c="lw-ch6"]');await n.click('#lessons [data-c="lw-ch5"]');const s1=await secs();console.log(s0,s1);
ok('read chapters come last, in book order',s1.at(-1)==='Already read:5,6'&&s1.at(-2).startsWith('Review')&&!s1.slice(0,-1).some(x=>/[:,][56](,|$)/.test(x)));ok('focus stays on the ticked chapter',await n.evaluate(()=>document.activeElement.dataset.c==='lw-ch5'));
await n.evaluate(()=>location.hash='chapters');await n.waitForTimeout(60);const p1=await parts();console.log(p1);ok('chapters page too',/^Already read2\/\d+:5,6$/.test(p1.at(-1)));
await n.click('#parts [data-c="lw-ch5"]');await n.click('#parts [data-c="lw-ch6"]');ok('unticking puts them back',JSON.stringify([await secs(),await parts()])===JSON.stringify([s0,p0]))}
// on a touch screen the page scrolls above the tape, which stays at the bottom edge without position:fixed
{const m=await b.newContext({viewport:{width:375,height:812},hasTouch:true,isMobile:true});await m.route(/^https?:/,x=>x.abort());const q=await m.newPage();await q.goto(PAGE+'#write');
const box=s=>q.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return{t:Math.round(r.top),b:Math.round(r.bottom)}},s),shot=async n=>{if(process.env.SHOT)await q.screenshot({path:process.env.SHOT+n+'.png'})};
const low=async()=>{const a=await box('#side'),v=await q.evaluate(()=>innerHeight);return a.b===v&&a.t<v-40};
ok('touch: tape in view without scrolling',await low()&&(await box('#page')).b===(await box('#side')).t&&await q.evaluate(()=>getComputedStyle(document.querySelector('#side')).position==='static'));await shot(1);
await q.evaluate(()=>location.hash='practice');await q.waitForTimeout(80);await q.evaluate(()=>{document.querySelector('#page').scrollTop=600;scrollTo(0,300)});
ok('touch: page scrolls, window and tape stay',await low()&&await q.evaluate(()=>document.querySelector('#page').scrollTop===600&&scrollY===0));
await q.tap('#ttoggle');await q.waitForTimeout(80);ok('touch: opens in view',await q.isVisible('#sbody')&&await low()&&(await box('#page')).b>400);await shot(2);
await q.evaluate(()=>document.querySelector('[data-l=lw5-5-cvc]').click());await q.waitForTimeout(100);
ok('touch: tape below the drill',await low()&&(await box('#run')).b===(await box('#side')).t&&(await box('#run')).t===0&&await q.evaluate(()=>document.documentElement.scrollWidth<=375));await shot(3);
await q.tap('#ttoggle');await shot(4);ok('touch: closed in the drill',await low());
// on-screen keyboard: only a large difference in height counts
const vv=h=>q.evaluate(h=>{Object.defineProperty(visualViewport,'height',{value:h,configurable:true});visualViewport.dispatchEvent(new Event('resize'))},h);
await vv(480);ok('touch: tape above the keyboard',(await box('#side')).b===480);await shot(5);await vv(745);ok('touch: back at the edge after it',await low());
await q.evaluate(()=>document.querySelector('#close').click());ok('touch: list where it was',await q.evaluate(()=>document.querySelector('#page').scrollTop===600))}
await b.close();process.exit(failed?1:0);
