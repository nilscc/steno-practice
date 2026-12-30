// Daily goal, streaks and daily rounds. Needs: npm i playwright, python3 build.py
import * as pw from 'playwright';
const PAGE=new URL('../dist/index.html',import.meta.url).href,LS='steno-practice-v1';let failed=0;
const ok=(n,v)=>{if(!v)failed++;console.log(v?'ok  ':'FAIL',n)};
const b=await pw.chromium.launch(),c=await b.newContext({viewport:{width:1280,height:900},timezoneId:'Europe/Berlin',locale:'en-GB'});
await c.route(/^https?:/,x=>x.abort());
const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.clock.install({time:new Date('2026-03-27T18:00:00+01:00')});await p.goto(PAGE);
const T=s=>p.textContent(s),state=()=>p.evaluate(K=>JSON.parse(localStorage.getItem(K)),LS),shot=async n=>{if(process.env.SHOT){await p.evaluate(()=>{scrollTo(0,0)});await p.screenshot({path:process.env.SHOT+n+'.png'})}};
const set=x=>p.evaluate(x=>load(JSON.stringify({v:1,chapters:{},sessions:[],words:{},settings:{},...x})),x);
const write=async(n,ms=1000)=>{for(let i=0;i<n;i++){await p.clock.fastForward(ms);await p.fill('#typed',await p.evaluate(()=>(document.querySelector('#cur .cur')||document.querySelector('#cur')).textContent))}};
const done=async()=>(await T('#cur')).startsWith('Done');
await c.addInitScript(K=>{window.state0=()=>JSON.parse(localStorage.getItem(K))},LS);await p.reload();
// only read chapters
ok('nothing to start without a read chapter',await p.isDisabled('#dgo')&&await p.isVisible('#dread'));
await p.click('#lessons [data-c="lw-ch5"]');await p.click('#lessons [data-c="lw-ch6"]');
const opts=()=>p.evaluate(()=>[...document.querySelectorAll('#dtarget option')].map(o=>o.value));
const o=await opts();ok('targets come from read chapters only',o[0]==='all'&&o[1]==='briefs'&&o.includes('lw5')&&o.includes('lw6-6-fqm')&&o.slice(2).every(x=>/^lw[56](-|$)/.test(x))&&!await p.isDisabled('#dgo'));
ok('starts with 10 minutes',(await T('#dtoday'))==='0 of 10 min today');
const from=t=>p.evaluate(t=>{const s=dailySubs(t),r=dailyRound(s,20);return{n:r.reduce((a,[,w])=>a+w.split(' ').length,0),ids:[...new Set(r.map(([g])=>g.id))],dup:r.length-new Set(r.map(([,w])=>w)).size}},t);
let r=await from('all');ok('all: mixes the sections of read chapters, no tests, no repeats',r.n>=20&&r.n<30&&!r.dup&&r.ids.length>=8&&r.ids.every(x=>/^lw[56]-/.test(x)&&!x.endsWith('test')));
r=await from('briefs');ok('briefs only',r.n===20&&r.ids.sort().join()==='lw5-briefs,lw6-briefs');
r=await from('lw6');ok('one chapter',r.ids.every(x=>x.startsWith('lw6-')));r=await from('lw6-6-fqm');ok('one section',r.ids.join()==='lw6-6-fqm'&&r.n===20);
ok('unread chapter gives nothing',(await p.evaluate(()=>dailySubs('lw7').length))===0);
// a goal in words
await p.selectOption('#dkind','words');ok('words start at 100',(await p.inputValue('#dgoal'))==='100');
await p.fill('#dgoal','30');await p.press('#dgoal','Enter');ok('goal is kept',(await T('#dtoday'))==='0 of 30 words today'&&(await state()).goal.n===30);
await p.fill('#dgoal','0');await p.press('#dgoal','Enter');ok('an empty goal is refused',(await p.inputValue('#dgoal'))==='30');
await p.selectOption('#dtarget','briefs');await shot('page');await p.click('#dgo');
ok('daily round',(await T('#lname'))==='Daily: briefs'&&(await T('#mp'))==='0/20'&&await p.isVisible('#len')&&!await p.isVisible('#order'));
await write(20);ok('goal shown after a round',await done()&&(await T('#hintnote')).startsWith('20 of 30 words today.'));await shot('run');
await p.keyboard.press('Enter');await write(9);await p.click('#skip');ok('a skipped word does not count',(await T('#md'))==='29'&&(await state()).days['2026-03-27'].w===20);
await p.click('#close');ok('not reached yet',(await T('#dstreak'))==='0'&&(await T('#dgo'))==='Continue');
await p.reload();ok('survives a reload',(await T('#dtoday'))==='29 of 30 words today'&&(await p.inputValue('#dtarget'))==='briefs');
await p.click('[data-l=lw5-5-cvc]');await write(1);await p.click('#close');ok('other drills count too',(await T('#dstreak'))==='1'&&(await T('#dtoday')).endsWith('goal reached'));
await p.fill('#dgoal','50');await p.press('#dgoal','Enter');ok('a higher goal leaves the reached day alone',(await T('#dstreak'))==='1'&&(await T('#dnote')).includes('tomorrow'));
// the next days, over the change to summer time on 29 March
const at=async t=>{await p.clock.setSystemTime(new Date(t));await p.reload()};
await at('2026-03-28T00:30:00+01:00');ok('streak stands the day after, with the new goal',(await T('#dstreak'))==='1'&&(await T('#dtoday'))==='0 of 50 words today');
const D=(w,n=10)=>({w,ms:0,k:'words',n});
await set({chapters:{'lw-ch5':1},goal:{k:'words',n:10,at:1},days:{'2026-03-20':D(10),'2026-03-21':D(10),'2026-03-22':D(10),'2026-03-23':D(10),'2026-03-24':D(10),'2026-03-26':D(3),'2026-03-27':D(12),'2026-03-28':D(10),'2026-03-29':D(10),'2026-03-30':D(10)}});
await at('2026-03-31T00:10:00+02:00');const st=()=>p.evaluate(()=>streaks());let s=await st();ok('streak over summer time '+JSON.stringify(s),s.now===4&&s.best===5);await shot('week');
await at('2026-04-01T12:00:00+02:00');s=await st();ok('a missed day ends it',s.now===0&&s.best===5);
// minutes: pauses are capped
await set({chapters:{'lw-ch5':1},goal:{k:'min',n:1,at:1}});await p.selectOption('#dtarget','lw5-briefs');await p.click('#dgo');
await write(1,600000);const ms=(await state(),await p.evaluate(()=>{save();return JSON.parse(localStorage.getItem('steno-practice-v1')).days['2026-04-01'].ms}));ok('a long pause counts 30 s at most',ms===30000);
await write(6,6000);await p.click('#close');ok('goal in minutes',(await T('#dtoday')).startsWith('1 of 1 min today, goal'));
// missed words return, sentences count as one turn
await set({chapters:{'lw-ch5':1},turns:{'lw5-briefs':{'did\tTK':{n:1,r:2}}}});ok('a missed word is in the next round of all',await p.evaluate(()=>[1,2,3,4,5].every(()=>dailyRound(dailySubs('all'),20).some(([,w])=>w==='did\tTK'))));
await p.selectOption('#dtarget','lw5-sent');await p.click('#dgo');for(let i=0;i<80&&!await done();i++)await write(1);
ok('sentences have one turn each',await done()&&Object.values((await state()).turns['lw5-sent']).every(t=>t.n===1&&!t.r));await p.click('#close');
await p.click('nav a[data-v=progress]');await p.waitForSelector('#v-progress.on');ok('named on the progress page',(await T('#hist')).includes('Daily: Lapwing setup and basics: Sentences')&&(await T('#figs')).includes('longest streak'));
// summary of the mistakes
await set({chapters:{'lw-ch5':1,'lw-ch6':1},goal:{k:'words',n:40,at:1}});await p.click('nav a[data-v=practice]');await p.waitForSelector('#v-practice.on');
const skip=async n=>{for(let i=0;i<n;i++)await p.click('#skip')},rec=()=>p.evaluate(()=>{const r=recap();return{c:r.chs.map(c=>[c.p.n,c.m,c.n]),l:r.look.map(x=>x.id)}});
await p.selectOption('#dtarget','lw6-6-fqm');await p.click('#dgo');await skip(5);await write(15);ok('no summary before the goal',await done()&&!await p.isVisible('#rrecap')&&await p.isVisible('#kbwrap'));await p.click('#close');ok('nor on the page',!await p.isVisible('#drecap'));
await p.selectOption('#dtarget','lw5-5-cvc');await p.click('#dgo');await skip(1);await write(19);await p.keyboard.press('Enter');await write(20);
ok('summary once the goal is reached',await done()&&await p.isVisible('#rrecap')&&!await p.isVisible('#kbwrap')&&(await T('#rrecap')).includes('6. Left hand consonants continued'));await shot('recap');
let e=await rec();ok('mistakes per chapter, worst first '+JSON.stringify(e),JSON.stringify(e)==='{"c":[[6,5,20],[5,1,40]],"l":["lw6-6-fqm"]}');
await p.click('#rrecap [data-r]');ok('practise from the summary',(await T('#lname')).endsWith('FQM words')&&!await p.isVisible('#rrecap')&&await p.isVisible('#kbwrap'));await p.click('#close');
ok('stays on the page for the day',await p.isVisible('#drecap')&&(await T('#drecap')).includes('FQM words'));await p.locator('#daily').screenshot({path:(process.env.SHOT||'/tmp/')+'drecap.png'});
await p.click('[data-l=lw6-test]');const tw=await T('#cur');await skip(1);await p.click('#close');ok('a test word counts for its section',await p.evaluate(w=>{const L=findL('lw6'),b=state0().days,d=Object.values(b).at(-1).by,h=L.p.subs.find(x=>!x.test&&x.w.some(g=>g.split('\t')[0]===w));return !d['lw6-test']&&Object.keys(d[h.id].w).some(g=>g.split('\t')[0]===w)},tw));
{const old=await p.evaluate(()=>state0().days);await at('2026-04-02T12:00:00+02:00');ok('gone the next day',!await p.isVisible('#drecap'));await at('2026-04-16T12:00:00+02:00');await p.click('[data-l=lw5-5-cvc]');await write(1);await p.click('#close');
const d=await p.evaluate(()=>state0().days);ok('old details are dropped, the day stays',old['2026-04-01'].by&&!d['2026-04-01'].by&&d['2026-04-01'].w===old['2026-04-01'].w&&d['2026-04-16'].by)}
// sections with mistakes come up more often than those without
{const E=(n,m)=>({n,m,w:{}}),day=by=>({w:10,ms:0,k:'words',n:10,by}),easy='lw5-5-dbl',hard='lw6-6-gny',was='lw6-6-fqm';
await set({chapters:{'lw-ch5':1,'lw-ch6':1},days:{'2026-04-10':day({[easy]:E(10,0),[hard]:E(10,4),[was]:E(10,3)}),'2026-04-12':day({[easy]:E(10,0),[hard]:E(10,3),[was]:E(10,0)}),'2026-04-15':day({[easy]:E(10,0),[was]:E(10,0)}),'2026-04-01':day({'lw6-6-zvj':E(10,9)})}});
const w=await p.evaluate(a=>a.map(weight),[easy,was,'lw5-5-cvc','lw6-6-zvj',hard]);ok('weights '+w.map(x=>x.toFixed(2)),w[0]<.31&&w[0]>=.2&&w[1]>w[0]&&w[1]<w[4]&&w[2]===1&&w[3]===1&&w[4]>2);
const f=await p.evaluate(()=>{const c={};for(let i=0;i<500;i++)for(const [g] of dailyRound(dailySubs('all'),20))c[g.id]=(c[g.id]||0)+1;return c}),mid=f['lw5-5-cvc'];
ok(`easy sections are rarer but not gone, hard ones more frequent: ${f[easy]}, ${mid}, ${f[hard]}`,f[easy]>50&&f[easy]<mid*.45&&f[hard]>mid*1.5);
await set({chapters:{'lw-ch5':1},days:Object.fromEntries([3,4,5,6,7,8,9,10,11,12,13,14,15].map(d=>['2026-04-'+String(d).padStart(2,'0'),day({[easy]:E(10,0)})]))});ok('never below a fifth',await p.evaluate(e=>weight(e),easy)===.2)}
// two devices
const m=(x,y,o)=>p.evaluate(([x,y,o])=>{const f=(d,u,g)=>d&&{updated:u,chapters:{},words:{},sessions:[],settings:{},goal:g,days:d};const r=merge(f(x,2,{k:'min',n:5,at:1}),f(y,1,{k:'min',n:9,at:3}),f(o,0));return{d:r.days,g:r.goal.n}},[x,y,o]);
const k='2026-03-30';let q=await m({[k]:D(6)},{[k]:D(5)},{});ok('two devices reach the goal together',q.d[k].w===11&&q.g===9);
q=await m({[k]:D(8)},{[k]:D(6)},{[k]:D(5)});ok('shared words count once',q.d[k].w===9);q=await m({[k]:D(8)},{[k]:D(6)},null);ok('first sync does not double',q.d[k].w===8);
q=await m({[k]:D(4,50)},{[k]:D(10,10)},{});ok('a reached goal stays reached',q.d[k].n===10);
{const B=(m,w)=>({[k]:{...D(5),by:{a:{n:10,m,w}}}});q=await m(B(3,{x:3}),B(2,{x:1,y:1}),B(1,{x:1}));ok('mistakes of two devices add up',JSON.stringify(q.d[k].by.a)==='{"n":10,"m":4,"w":{"x":3,"y":1}}');
q=await m({[k]:D(5)},B(1,{x:1}),B(1,{x:1}));ok('dropped details stay dropped',!q.d[k].by);q=await m({[k]:D(5)},B(1,{x:1}),{});ok('details of one device are kept',q.d[k].by.a.m===1)}
await p.setViewportSize({width:390,height:800});await p.click('nav a[data-v=practice]');await p.waitForSelector('#v-practice.on');ok('fits a phone',await p.evaluate(()=>document.documentElement.scrollWidth<=390));await shot('phone');
ok('no page errors '+errs,!errs.length);await b.close();process.exit(failed?1:0);
