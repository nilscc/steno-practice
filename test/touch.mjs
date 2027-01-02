// Touch drills on a phone-sized touch screen: input modes, progress, sync merge and old progress. Needs: npm i playwright, python3 build.py
import * as pw from 'playwright';
const PAGE=new URL('../dist/index.html',import.meta.url).href;let failed=0;
const ok=(n,v)=>{if(!v)failed++;console.log(v?'ok  ':'FAIL',n)},W=ms=>new Promise(r=>setTimeout(r,ms));
const b=await pw.chromium.launch();const c=await b.newContext({...pw.devices['iPhone 13'],defaultBrowserType:undefined});await c.route(/^https?:/,x=>x.abort());
const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(String(e)));await p.goto(PAGE);
const cdp=await c.newCDPSession(p),T=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});
const mid=async k=>{const r=await p.locator(`#touch .key[data-k="${k}"]`).boundingBox();return[r.x+r.width/2,r.y+r.height/2]};
const lit=()=>p.evaluate(()=>[...document.querySelector('#touch').shadowRoot.querySelectorAll('.key.on')].map(k=>k.dataset.k).join(''));
const S=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('steno-practice-v1')||'{}'));
const swipe=async(...pts)=>{await T('touchStart',pts[0]);for(let i=1;i<pts.length;i++)for(let k=1;k<=3;k++)await T('touchMove',pts[i].map((v,j)=>pts[i-1][j]+(v-pts[i-1][j])*k/3));await T('touchEnd')};
const text=s=>p.locator('#touch '+s).textContent();
// The answer to the word on screen, looked up in the drill data by word and shown consonants
const answer=()=>p.evaluate(()=>{const r=document.querySelector('#touch').shadowRoot,D=JSON.parse(document.querySelector('#touchdata').textContent),w=r.getElementById('word').textContent,bank=r.querySelector('#banks [aria-pressed=true]').dataset.b;for(const g of D[bank])for(const x of g.w)if(x[0]===w)return g.c});
await p.click('nav a[data-v=touch]');await p.waitForFunction(()=>!document.querySelector('#touch').hidden); // opens a moment after the click
ok('opens full screen',await p.evaluate(()=>{const r=document.querySelector('#touch').getBoundingClientRect();return r.top===0&&r.width===innerWidth&&r.height===innerHeight}));
ok('fits the phone',await p.evaluate(()=>{const r=document.querySelector('#touch').shadowRoot;return document.documentElement.scrollWidth<=innerWidth&&r.getElementById('pad').getBoundingClientRect().bottom<=innerHeight}));
// tap mode
const A=await mid('A'),O=await mid('O'),E=await mid('E');
await swipe(A,O,E);ok('swipe collects keys',await lit()==='AOE');await p.click('#clr');
await swipe([(A[0]+O[0])/2,A[1]]);ok('gap tap presses both',await lit()==='AO');await p.click('#clr');ok('clear',await lit()==='');
await swipe(A,[(A[0]+O[0])/2,A[1]]);ok('gap does not count in a swipe',await lit()==='A');await p.click('#clr');
const w1=await text('#word'),a1=await answer();for(const k of a1)await swipe(await mid(k));await p.click('#go');
ok('right answer moves on at once',await text('#word')!==w1&&(await S()).touch.dok===1);
await p.click('#word');ok('last answer shows',(await text('#last')).includes(w1));await p.click('#title');ok('tap outside closes it',!await p.isVisible('#last'));
const a2=await answer(),wrong=a2==='A'?'O':'A';await swipe(await mid(wrong));await p.click('#go');{const t=await text('#fb');ok('wrong answer explains',/^(You wrote "|[A-Z*-]+ (is not a word|also writes ))/.test(t)&&t.includes(' It is '+a2))}
await W(300);for(const k of a2)await swipe(await mid(k));await p.click('#go');let s=await S();ok('a miss counts once',s.touch.dn===2&&s.touch.dok===1);
{const d=Object.values((await S()).days)[0];ok('answers count for the daily goal, a corrected one too',d.w===2&&d.ms>0&&d.ms<60000)}
// hold and lift
await p.click('#menu');await p.click('[data-i=chord]');await p.click('#sheet #close');ok('no Check in lift mode',!await p.isVisible('#go'));
const a3=await answer(),pts=[];for(const k of a3)pts.push(await mid(k));await T('touchStart',...pts);ok('all fingers light up',await lit()===a3);await T('touchEnd');await W(200);ok('lifting sends the chord',(await S()).touch.dok===2);
// other drills
for(const x of ['L','R','C']){await p.click(`#banks [data-b=${x}]`);ok('fits '+x,await p.evaluate(()=>{const r=document.querySelector('#touch').shadowRoot;return r.getElementById('pad').getBoundingClientRect().bottom<=innerHeight&&r.getElementById('word').textContent.length>0}))}
await swipe(await mid('*'));ok('* toggles in Conflicts',await lit()==='*');await swipe(await mid('*'));ok('* toggles off',await lit()==='');
await p.click('#banks [data-b=R]');await p.click('#modes [data-m=rev]');const n0=(await S()).touch.dn;for(let i=0;i<4&&(await S()).touch.dn===n0;i++)await p.locator('#touch #choices button').nth(i).click();ok('read chord records',(await S()).touch.dn===n0+1);
await p.reload();ok('address opens it, menus kept',await p.isVisible('#touch #choices')&&(await p.getAttribute('#banks [data-b=R]','aria-pressed'))==='true');
await p.click('#back');await W(100);ok('back to the app',!await p.isVisible('#touch')&&await p.isVisible('#v-practice'));
await p.click('nav a[data-v=touch]');await p.goBack();ok('phone back button works',!await p.isVisible('#touch'));
// old progress
await p.click('nav a[data-v=progress]');const before=await S();
const old=JSON.stringify({v:1,bank:'L',mode:'word',input:'tap',sets:{V:['A','O'],L:['ST'],R:[],C:[],bogus:1},stats:{A:{n:500,ok:400},'L:ST':{n:7,ok:5},'L:nope':{n:3,ok:3},E:{n:'x',ok:1}},day:'2026-12-20',dn:3,dok:2});
for(let i=0;i<2;i++){await p.fill('#paste',old);await p.click('#load')}
s=await S();ok('old progress loads once',s.touch.stats.A.n===500&&s.touch.stats['L:ST'].ok===5&&!s.touch.stats['L:nope']&&s.settings.touch.sets.V.join()==='A,O'&&s.settings.touch.sets.R.length>1);
ok('and touches nothing else',JSON.stringify([s.sessions,s.words,s.chapters])===JSON.stringify([before.sessions,before.words,before.chapters]));
ok('message',(await p.textContent('#msg')).includes('507 answers'));
await p.click('nav a[data-v=touch]');await p.click('#menu');await p.click('#reset');ok('reset asks first',(await S()).touch.stats.A.n===500);await p.click('#reset');ok('reset',!Object.keys((await S()).touch.stats).length);
await p.click('#sheet #close');
// the word a wrong chord writes, in every drill: drill, chord group, word, wrong chord, what it says
for(const [bank,c,w,bad,says] of [['V','A','pat','E','You wrote "pet" (PET). It is A,'],['L','P','pat','K','You wrote "cat" (KAT). It is P,'],['R','T','pat','D','You wrote "pad" (PAD). It is -T,'],['C','aeu','stair','AE','You wrote "stare" (STAER). It is AEU'],['V','A','pat','AOU','PAOUT is not a word. It is A,']]){
  await p.evaluate(touch=>load(JSON.stringify({v:1,chapters:{},sessions:[],words:{},settings:{touch}})),{bank,sets:{[bank]:[c]}});
  await p.click(`#banks [data-b=${bank}]`);for(let i=0;i<900&&await text('#word')!==w;i++)await p.click(`#banks [data-b=${bank}]`);
  for(const k of bad)await swipe(await mid(k));await p.click('#go');const t=await text('#fb');
  ok(`miss in ${bank}: ${t.slice(0,40)}`,t.startsWith(says)&&await text('#word')===w&&await p.evaluate(()=>document.querySelector('#touch').shadowRoot.getElementById('pad').getBoundingClientRect().bottom<=innerHeight));}
// desktop
const d=await (await b.newContext({viewport:{width:1280,height:800}})).newPage();d.on('pageerror',e=>errs.push(String(e)));await d.goto(PAGE+'#touch');
await d.keyboard.down('c');ok('desktop keys work',await d.evaluate(()=>[...document.querySelector('#touch').shadowRoot.querySelectorAll('.key.on')].map(k=>k.dataset.k).join())==='A');await d.keyboard.up('c');
await d.click('#back');await d.waitForFunction(()=>document.querySelector('#touch').hidden);await d.keyboard.press('c');ok('quiet when closed',(await d.evaluate(()=>JSON.parse(localStorage.getItem('steno-practice-v1')||'{}').touch?.dn||0))<=1);
ok('no page errors',!errs.length);if(errs.length)console.log(errs);
// daily goal: reached with touch drills alone, a long pause counts 30 s
{const q=await c.newPage();q.on('pageerror',e=>errs.push(String(e)));await q.clock.install({time:new Date('2026-12-30T12:00:00')});await q.goto(PAGE);
await q.evaluate(()=>load(JSON.stringify({v:1,chapters:{},sessions:[],words:{},settings:{touch:{mode:'rev'}},goal:{k:'min',n:1,at:1}})));await q.evaluate(()=>location.hash='touch');await q.waitForSelector('#touch #choices button');
const go=async ms=>{await q.clock.fastForward(ms);const n=await q.evaluate(()=>save()||JSON.parse(localStorage.getItem('steno-practice-v1')).days?.['2026-12-30']?.w||0);for(let i=0;i<4;i++){await q.locator('#touch #choices button:not([disabled])').first().click();if(await q.evaluate(()=>save()||JSON.parse(localStorage.getItem('steno-practice-v1')).days?.['2026-12-30']?.w||0)>n)break}},goal=()=>q.locator('#touch #goal').textContent();
await go(600000);const g1=await goal();await go(31000);ok('goal in the touch drills '+g1,/^5\d%$/.test(g1)&&await goal()==='✓');
await q.click('#touch #back');await q.waitForFunction(()=>document.querySelector('#touch').hidden);ok('streak on the page',await q.textContent('#dstreak')==='1'&&(await q.textContent('#dtoday')).endsWith('goal reached')&&!await q.isVisible('#drecap'));await q.close()}
await b.close();process.exit(failed?1:0);
