// The app in Chromium with a simulated Uni on navigator.hid. Needs: npm i playwright, python3 build.py
import * as pw from 'playwright';
import {readFileSync} from 'node:fs';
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
{const known=new Set(),split=[];let joined=0;
  for(const c of JSON.parse(readFileSync(new URL('../data/lw.json',import.meta.url)))){const w=(k)=>c.subs.filter(s=>s.id.endsWith(k)).flatMap(s=>s.w);
    for(const g of w('-briefs'))known.add(g.split('\t')[0].toLowerCase());
    for(const g of w('-sent')){const t=g.split(' ').map(x=>x.split('\t')[0].toLowerCase());t.forEach((x,i)=>{if(x.includes('\u00a0'))joined++;else if(known.has(x+'\u00a0'+t[i+1]))split.push(x+' '+t[i+1])})}}
  console.log(split);ok('taught phrases are one stroke in sentences',joined>10&&!split.length)}
await p.evaluate(()=>st('STKPW','zz'));console.log(await cur());
{const m=(await cur()).m;await p.evaluate(()=>st('*','',1));ok('drill hint stays after an undo',m.startsWith('You wrote STKPW')&&(await cur()).m===m&&await p.locator('#kb .k.extra').count()>0)}
await p.keyboard.type('zz ');ok('uni text ignored',(await cur()).p.startsWith('0/'));
for(const o of x.o.split('/'))await p.evaluate(o=>st(o,'x'),o);
let y=await cur();console.log(y);ok('retry advances',y.p.startsWith('1/')&&y.a==='0%');
await p.evaluate(w=>st('KPWHR',w),y.w);ok('other outline accepted',(await cur()).p.startsWith('2/'));
ok('tape shows the outline of the drill in full',await p.evaluate(()=>{const e=document.querySelector('#roll div:last-child .rs'),r=e.getBoundingClientRect(),o=document.querySelector('#roll').getBoundingClientRect();return /^Drill outline: \S+$/.test(e.textContent)&&e.scrollWidth<=e.clientWidth&&r.bottom<=o.bottom&&r.right<=o.right}));
for(let i=0;i<400;i++){const z=await cur();if(z.w.startsWith('Done'))break;for(const o of z.o.split('/'))await p.evaluate(o=>st(o,''),o)}
console.log(await cur());await p.keyboard.type(' ');ok('space does not restart',(await cur()).w.startsWith('Done'));await p.keyboard.press('Enter');ok('enter restarts',(await cur()).p.startsWith('0/'));
// The stroke that pressed Enter arrives after the key press
await p.evaluate(()=>st('R-R','{#Return}'));{const m=(await cur()).m;ok('the stroke of that enter is no miss',m==='Write it on the Uni')}
await p.waitForTimeout(600);await p.evaluate(()=>st('R-R','{#Return}'));ok('the same stroke later on is one',(await cur()).m.startsWith('You wrote'));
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
// hints after a miss: only for the missed stroke, not the next one
{const seen=()=>p.evaluate(()=>!document.querySelector('#kbwrap').classList.contains('hidden-hint')),veil=()=>p.evaluate(()=>[...document.querySelectorAll('#stroke .veil')].map(e=>e.textContent).join());
const find=async()=>{for(let i=0;i<200;i++){const z=await cur(),q=z.o.split('/');if(q.length===2&&q[0]!==q[1]&&!z.o.includes('*'))return q;for(const o of q)await p.evaluate(o=>st(o,''),o)}};
await p.evaluate(()=>document.querySelector('#restart').click());await p.selectOption('#hintmode','miss');const q=await find();
ok('no hint before a miss',!await seen());
await p.evaluate(()=>st('STKPW','zz'));ok('a miss shows its stroke, the next stays hidden',await seen()&&await veil()===q[1]&&/^[^|]+\|$/.test(await lit('on')));
await p.evaluate(o=>st(o,'x'),q[0]);ok('the next stroke gets no hint',!await seen());
await p.evaluate(()=>st('*','',1));ok('back on the missed stroke the hint is back',await seen()&&await veil()===q[1]);
await p.evaluate(o=>st(o,'x'),q[0]);await p.evaluate(()=>st('STKPW','zz'));ok('until it is missed too',await seen()&&await veil()===''&&/^\|[^|]+$/.test(await lit('on')));
await p.evaluate(o=>st(o,'x'),q[1]);ok('the next word starts hidden',!await seen());await p.selectOption('#hintmode','always')}
await p.click('#close');
// the sidebar on other pages, and words collected by the former Free writing page
await p.click('nav a[data-v=practice]');await p.waitForTimeout(100);ok('no note while connected',!await p.isVisible('#unote'));
await p.click('#ttoggle');ok('sidebar closes',!await p.isVisible('#roll')&&await p.evaluate(()=>JSON.parse(localStorage.getItem('steno-practice-v1')).settings.tapeClosed===true));await p.click('#ttoggle');
ok('lookups from two devices add up',await p.evaluate(()=>{const f=(n,x)=>({chapters:{},words:{},sessions:[],settings:{},look:{cat:{o:'KAT',n},...x}});const m=merge(f(5,{a:{o:'A',n:1}}),f(4,{b:{o:'PW',n:2}}),f(3)).look;return m.cat.n===6&&m.a.n===1&&m.b.n===2}));
ok('no empty review drills',await p.locator('[data-l=look],[data-l=short]').count()===0);
{const o=await c.newPage(),K='steno-practice-v1',old={look:{cat:{o:'KAT',n:3},cotter:{o:'KOT/TER',n:1}},short:{'in the':{o:'TPH-T',n:2,v:2,u:'TPH/-T',b:1},stoop:{o:'STAOP',n:1,v:1,u:'',b:0,x:1}}};
await o.goto(PAGE);await o.evaluate(([K,x])=>{const s=JSON.parse(localStorage.getItem(K));localStorage.setItem(K,JSON.stringify({...s,...x}));localStorage.setItem('steno-practice-free','my draft')},[K,old]);await o.goto(PAGE+'#write');await o.reload();
ok('old free writing address shows the drills',await o.isVisible('#lessons')&&await o.locator('nav a').count()===4);
for(const [l,t] of [['look','Looked-up'],['short','Shorter']]){await o.click(`[data-l=${l}]`);ok(l+' words can still be drilled',(await o.textContent('#lname')).startsWith(t)&&(await o.textContent('#mp'))===(l==='look'?'0/2':'0/1'));await o.click('#close')}
await o.click('#lessons [data-c="lw-ch6"]');await o.click('#lessons [data-c="lw-ch6"]'); // saves
ok('collected words stay in the progress',await o.evaluate(([K,x])=>{const s=JSON.parse(localStorage.getItem(K));return JSON.stringify([s.look,s.short])===JSON.stringify([x.look,x.short])&&localStorage.getItem('steno-practice-free')==='my draft'},[K,old]));
await o.evaluate(K=>{const s=JSON.parse(localStorage.getItem(K));delete s.look;delete s.short;localStorage.setItem(K,JSON.stringify(s))},K);await o.close()}
await p.click('#udis');await p.waitForTimeout(100);ok('events off on disconnect',await p.evaluate(()=>DEV.cmds.at(-1)==='c01 disable_events paper_tape button_state'));
// typed drill still works
await p.click('nav a[data-v=practice]');await p.click('[data-l=lw5-5-cvc]');const w=(await cur()).w;await p.type('#typed',w);ok('typed drill',(await cur()).p.startsWith('1/'));await p.click('#close');
{const o=await c.newPage(),K='steno-practice-v1';await o.goto(PAGE);await o.evaluate(K=>{const s=JSON.parse(localStorage.getItem(K));s.look={cotter:{o:'KOT/TER',n:1}};s.settings.hint='miss';localStorage.setItem(K,JSON.stringify(s))},K);await o.reload();await o.click('[data-l=look]');
const seen=()=>o.evaluate(()=>!document.querySelector('#kbwrap').classList.contains('hidden-hint'));
await o.fill('#typed','zzz');await o.waitForTimeout(600);ok('typed miss shows its stroke only',await seen()&&await o.textContent('#stroke .veil')==='TER');
await o.fill('#typed','cot');await o.waitForTimeout(150);ok('typed: the next stroke gets no hint',!await seen());
await o.fill('#typed','cotzz');await o.waitForTimeout(600);ok('typed: until it is missed too',await seen()&&await o.locator('#stroke .veil').count()===0);await o.close()}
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
// even shuffle: equal turns for all words, missed ones come back sooner but never fill a round
{const e=await c.newPage();e.on('pageerror',x=>errs.push(String(x)));await e.goto(PAGE);await e.evaluate(()=>{localStorage.clear()});await e.reload();
// The state is private to the page: set it with load(), read it from the browser storage, and play the rounds.
await e.evaluate(()=>{window.state=()=>{save();return JSON.parse(localStorage.getItem('steno-practice-v1'))};
  window.setup=x=>{const s=state();load(JSON.stringify({...s,turns:{},...x,settings:{...s.settings,off:{},lesson:'lw5-5-cvc',order:'rand',...x.settings}}))}});
const sim=(rounds,len,bad)=>e.evaluate(([rounds,len,bad])=>{const w=findL('lw5-5-cvc').s.w.map(g=>g.split('\t')[0]),out=[];setup({settings:{len}});
  for(let k=0;k<rounds;k++){newRound();const r=[];for(let i=0;i<len;i++){r.push(document.querySelector('#cur').textContent);if(bad==='all'||(k===0&&i<bad))document.querySelector('#skip').click();else advance(true)}out.push(r)}
  const T=Object.fromEntries(Object.entries(state().turns['lw5-5-cvc']).map(([g,t])=>[g.split('\t')[0],t]));
  return{out,n:w.length,turns:w.map(g=>T[g]||{n:0,r:0})}},[rounds,len,bad]);
const spread=x=>Math.max(...x.turns.map(t=>t.n))-Math.min(...x.turns.map(t=>t.n));
let a=await sim(40,20,0);ok('even shuffle: words differ by one turn at most',spread(a)<=1&&a.turns.reduce((s,t)=>s+t.n,0)===800);
ok('no word twice in a round',a.out.every(r=>new Set(r).size===20));ok('all words before any repeats',new Set(a.out.slice(0,Math.floor(a.n/20)).flat()).size===Math.floor(a.n/20)*20);
a=await sim(3,20,3);const bad=a.out[0].slice(0,3);ok('missed words come back in the next two rounds',bad.every(g=>a.out[1].includes(g)&&a.out[2].includes(g))&&a.turns.every(t=>!t.r));
a=await sim(4,20,'all');ok('many misses still leave most of a round to other words',a.out.slice(1).every((r,k)=>{const old=new Set(a.out.slice(0,k+1).flat());return r.filter(g=>old.has(g)).length===6}));
a=await sim(30,20,20);ok('missed words have nothing to catch up on',spread(a)<=1&&a.turns.every(t=>!t.r));
ok('rounds longer than the exercise',await e.evaluate(()=>{setup({});const p=['a','b','c'],r=evenly('x',p,20),n=p.map(g=>r.filter(x=>x===g).length);return r.length===20&&Math.max(...n)-Math.min(...n)<=1&&r.every((g,i)=>g!==r[i-1])}));
ok('book order unchanged',await e.evaluate(()=>{setup({settings:{order:'freq',len:20}});const r=[];for(let i=0;i<20;i++){r.push(document.querySelector('#cur').textContent);advance(true)}return r.join()===findL('lw5-5-cvc').s.w.slice(0,20).map(g=>g.split('\t')[0]).join()}));
ok('turns from two devices add up',await e.evaluate(()=>{const f=(n,r,x)=>({chapters:{},words:{},sessions:[],settings:{},turns:{a:{cat:{n,r},...x}}});const m=merge(f(5,0,{dog:{n:1,r:2}}),f(4,2,{dog:{n:1,r:2}}),f(3,2)).turns.a;return m.cat.n===6&&m.cat.r===0&&m.dog.n===2&&m.dog.r===2}));
await e.evaluate(()=>{setup({});pick('lw5-5-cvc')});await e.fill('#typed',await e.textContent('#cur'));await e.click('#close');await e.reload();
ok('a round left early counts',await e.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('steno-practice-v1')).turns['lw5-5-cvc']).length===1));await e.close()}
ok('no page errors',!errs.length);
await p.setViewportSize({width:390,height:800});for(const h of ['chapters','progress','practice']){await p.evaluate(h=>location.hash=h,h);await p.waitForTimeout(80);ok('fits phone '+h,await p.evaluate(()=>document.documentElement.scrollWidth<=390))}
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
{const m=await b.newContext({viewport:{width:375,height:812},hasTouch:true,isMobile:true});await m.route(/^https?:/,x=>x.abort());const q=await m.newPage();await q.goto(PAGE+'#chapters');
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
