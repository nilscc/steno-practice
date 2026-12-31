// ---------- daily goal ----------
// S.goal = {k:'min'|'words', n, at}: the goal, at = when it was set.
// S.days[YYYY-MM-DD] = {w: words written, ms: time practised, k, n: the goal of that day}, so a new goal leaves past days alone.
const GOALS={min:{n:10,max:600,unit:'min'},words:{n:100,max:20000,unit:'words'}},PAUSE=30000;
const isoDay=(back=0)=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()-back,12).toLocaleDateString('sv')};
const goal=()=>{const g=S.goal,ok=g&&GOALS[g.k]&&g.n>0;return ok?{k:g.k,n:+g.n}:{k:'min',n:GOALS.min.n}};
const amount=(d,k)=>k==='min'?(d.ms||0)/60000:d.w||0;
const met=d=>!!(d&&d.n>0&&amount(d,d.k)>=d.n);
const dayNow=()=>{const d=(S.days||{})[isoDay()]||{w:0,ms:0};return met(d)?d:{...d,...goal()}};
// Every word of every drill counts, and every answer in the touch drills. A pause counts as PAUSE at most, a skipped word only with its time.
function countDay(words,ms){
  const all=S.days||(S.days={}),t=isoDay(),d=all[t]||(all[t]={w:0,ms:0});
  if(!met(d))Object.assign(d,goal());
  d.w+=words;d.ms+=Math.max(0,Math.min(ms,PAUSE));
}
// Today only adds to the streak: until its goal is reached, the streak of yesterday stands.
function streaks(){
  const D=S.days||{};let now=met(D[isoDay()])?1:0,best=0,run=0,prev=0;
  for(let i=1;met(D[isoDay(i)]);i++)now++;
  for(const k of Object.keys(D).filter(k=>met(D[k])).sort()){const n=Math.round(Date.parse(k)/864e5);run=n===prev+1?run+1:1;prev=n;best=Math.max(best,run)}
  return {now,best};
}
const dayText=d=>`${d.k==='min'?Math.floor(amount(d,'min')):d.w} of ${d.n} ${GOALS[d.k].unit}`;
const daysText=n=>n+(n===1?' day':' days');
function goalNote(){const d=dayNow();return met(d)?`Daily goal reached, streak ${daysText(streaks().now)}.`:`${dayText(d)} today.`}
// ---------- mistakes of the day ----------
// S.days[day].by[section] = {n: words, m: missed, w: {word: times missed}}, kept for the last KEEP days only.
const WEEK=7,KEEP=14;
// A word of a chapter test belongs to the section that teaches it
function homeOf(id,w){
  const L=findL(id);if(!L||!L.s)return null; // review drills
  return L.s.test?(L.p.subs.find(x=>!x.test&&x.w.includes(w))||L.s).id:id;
}
function countMiss(id,w,miss){
  const all=S.days,t=isoDay(),d=all[t],h=homeOf(id,w);if(!h)return;
  if(!d.by){d.by={};for(const k in all)if(k<=isoDay(KEEP))delete all[k].by}
  const e=d.by[h]||(d.by[h]={n:0,m:0,w:{}});e.n++;if(miss){e.m++;e.w[w]=(e.w[w]||0)+1}
}
// One day is little to judge a section by, so the advice looks at the week: 3 misses and a fifth of the words, with one of them today.
const AGAIN_M=3,AGAIN_RATE=.2;
function recap(){
  const D=S.days||{},by=(D[isoDay()]||{}).by||{},chs=[],look=[];
  for(const [id,e] of Object.entries(by)){
    const L=findL(id);if(!L)continue;
    let c=chs.find(x=>x.p===L.p);if(!c)chs.push(c={p:L.p,n:0,m:0,w:{}});
    c.n+=e.n;c.m+=e.m;for(const w in e.w)c.w[w]=(c.w[w]||0)+e.w[w];
    let n=0,m=0;for(let i=0;i<WEEK;i++){const x=((D[isoDay(i)]||{}).by||{})[id];if(x){n+=x.n;m+=x.m}}
    if(e.m&&m>=AGAIN_M&&m/n>=AGAIN_RATE)look.push({id,L,n,m});
  }
  chs.sort((a,b)=>b.m/b.n-a.m/a.n||b.m-a.m||a.p.n-b.p.n);look.sort((a,b)=>b.m/b.n-a.m/a.n);
  return {chs,look};
}
function recapHTML(){
  const {chs,look}=recap(),bad=chs.filter(c=>c.m),fine=chs.filter(c=>!c.m).sort((a,b)=>a.p.n-b.p.n);if(!chs.length)return '';
  const top=c=>Object.entries(c.w).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([w,k])=>`<span>${esc(word(w))} <b>${esc(strk(w))}</b>${k>1?' ×'+k:''}</span>`).join('');
  return `<h3>Mistakes today</h3>${bad.map(c=>`<div class="rc"><div class="rch"><span>${c.p.n}. ${esc(c.p.t)}</span><span>${c.m} of ${c.n} words</span></div><div class="rcb"><i style="width:${100*c.m/c.n}%"></i></div><div class="rcw">${top(c)}</div></div>`).join('')||'<p>None. Every word was right.</p>'}
    ${bad.length&&fine.length?`<p>No mistakes in chapter ${fine.map(c=>c.p.n).join(', ')}.</p>`:''}
    ${bad.length?`<h3>Worth another look</h3>${look.slice(0,4).map(x=>`<div class="rl"><span>${x.L.p.n}. ${esc(x.L.s.t)}<small>${x.m} of ${x.n} words missed in the last ${WEEK} days</small></span><a href="${x.L.p.url}" target="_blank" rel="noopener">Read chapter ${x.L.p.n}</a><button data-r="${x.id}">Practise</button></div>`).join('')||'<p>Nothing stands out. No section had many mistakes this week.</p>'}`:''}`;
}
// In the drill once a round ends with the goal reached, and on the Practice page for the rest of the day
function showRecap(){
  const h=met(dayNow())&&recapHTML();$('#run').classList.toggle('recap',!!h);
  $('#rrecap').innerHTML=h?`<p>${esc(goalNote())} Press Restart or Enter to go on.</p>`+h:'';
}
const hideRecap=()=>{$('#run').classList.remove('recap');$('#rrecap').textContent=''};
for(const q of ['#rrecap','#drecap'])$(q).onclick=e=>{const b=e.target.closest('[data-r]');if(b)pick(b.dataset.r)};
// ---------- daily practice ----------
// Rounds made only from chapters ticked as read. What to practise is kept per device in S.settings.daily: 'all', 'briefs', or the id of
// a chapter or section. The rounds are saved as lesson 'daily:<that>'.
const isRead=p=>!!(p.url&&S.chapters['lw-ch'+p.n]);
const isBriefs=x=>/-(briefs|function)$/.test(x.id);
function dailySubs(t){
  const ps=TREE.filter(isRead),mixed=ps.flatMap(p=>p.subs).filter(x=>!x.test&&x.w.length>1); // a test repeats the words of its chapter
  if(t==='all')return mixed;
  if(t==='briefs')return mixed.filter(isBriefs);
  for(const p of ps){if(p.id===t)return p.subs.filter(x=>mixed.includes(x));const s=p.subs.find(x=>x.id===t);if(s)return [s]}
  return [];
}
const dailyTarget=()=>{const t=S.settings.daily;return t&&dailySubs(t).length?t:'all'};
function dailyL(id){
  const t=id.slice(6),L=t==='all'?{t:'all read chapters',p:{}}:t==='briefs'?{t:'briefs',p:{}}:findL(t);
  return L&&{...L,t:'Daily: '+L.t};
}
// How often a section gets a turn in a mixed round. 1 is normal, also for a section without practice in the last KEEP days, so
// an easy one that was not drawn for that long is back to normal. Mistakes raise it up to 3, and every practice day since the last
// mistake takes a third off. It never drops below EASY, so easy sections are still tested now and then.
const EASY=.2;
function weight(id){
  let n=0,m=0,clean=0;
  for(let i=0;i<KEEP;i++){const e=((S.days||{})[isoDay(i)]||{}).by?.[id];if(!e||!e.n)continue;if(!m&&!e.m)clean++;n+=e.n;m+=e.m}
  return Math.max(EASY,(1+Math.min(2,6*m/(n+5)))*(2/3)**clean);
}
// The sections take turns by weight, so a long word list does not crowd out the briefs. Within a section the words with the fewest turns come first.
// Words missed lately, from any of the sections, take up to a third of the round.
function dailyRound(subs,len){
  const T=id=>(S.turns||{})[id]||{},seen=new Set(),out=[];let n=0;
  const add=(g,w)=>{if(seen.has(w))return false;seen.add(w);out.push([g,w]);n+=toks(w);return true};
  const again=mix(subs.flatMap(g=>g.w.filter(w=>(T(g.id)[w]||{}).r).map(w=>[g,w])));
  for(const [g,w] of again){if(n>=len*AGAIN_SHARE)break;add(g,w)}
  const late=new Set(again.map(([,w])=>w)),num=(g,w)=>(T(g.id)[w]||{n:0}).n;
  const qs=subs.map(g=>{const step=1/weight(g.id);return {g,step,at:Math.random()*step,q:mix(g.w.filter(w=>!late.has(w))).sort((a,b)=>num(g,a)-num(g,b))}});
  while(n<len){
    const x=qs.filter(x=>x.q.length).sort((a,b)=>a.at-b.at)[0];if(!x)break;
    while(x.q.length)if(add(x.g,x.q.shift())){x.at+=x.step;break}
  }
  for(const [g,w] of again){if(n>=len)break;add(g,w)}
  return mix(out);
}
function renderDaily(){
  const d=dayNow(),done=met(d),g=goal(),s=streaks(),ps=TREE.filter(isRead),t=dailyTarget(),D=S.days||{};
  $('#dstreak').textContent=s.now;
  $('#dbest').textContent=s.best>s.now?'Longest: '+daysText(s.best):'';
  $('#dweek').innerHTML=[6,5,4,3,2,1,0].map(i=>{const k=isoDay(i),x=D[k],at=new Date(k+'T12:00'),ok=met(x);
    return `<span class="${ok?'met':x&&(x.w||x.ms)?'some':''}${i?'':' now'}" title="${esc(at.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'}))}: ${ok?'goal reached':x?'goal not reached':'no practice'}"><i>${ok?'✓':''}</i>${esc(at.toLocaleDateString(undefined,{weekday:'short'}))}</span>`}).join('');
  $('#dtoday').textContent=dayText(d)+' today'+(done?', goal reached':'');
  $('#dbar').style.width=Math.min(100,100*amount(d,d.k)/d.n)+'%';
  if(document.activeElement!==$('#dgoal'))$('#dgoal').value=g.n;
  $('#dgoal').max=GOALS[g.k].max;$('#dkind').value=g.k;
  $('#dnote').textContent=done&&(d.k!==g.k||d.n!==g.n)?'The new goal counts from tomorrow.':'';
  $('#dtarget').innerHTML=ps.length?[`<option value="all">Everything I have read</option>`,dailySubs('briefs').length?'<option value="briefs">Briefs</option>':'',
    ...ps.map(p=>`<optgroup label="${esc(p.n+'. '+p.t)}"><option value="${p.id}">Chapter ${p.n}, all sections</option>${p.subs.map(x=>`<option value="${x.id}">${p.n}: ${esc(x.t)}</option>`).join('')}</optgroup>`)].join(''):'<option value="all">No chapter read yet</option>';
  $('#dtarget').value=t;$('#dtarget').disabled=$('#dgo').disabled=!ps.length;
  $('#dgo').textContent=done?'Practise more':d.w||d.ms?'Continue':'Start';
  $('#dread').hidden=!!ps.length;
  {const h=done?recapHTML():'';$('#drecap').innerHTML=h;$('#drecap').hidden=!h}
}
function setGoal(k,n){
  n=Math.round(+n);S.goal={k,n:n>0?Math.min(n,GOALS[k].max):goal().k===k?goal().n:GOALS[k].n,at:Date.now()};
  const d=(S.days||{})[isoDay()];if(d&&!met(d))Object.assign(d,goal());
  save();renderDaily();
}
$('#dgoal').onchange=e=>{setGoal(goal().k,e.target.value);e.target.value=goal().n};
$('#dkind').onchange=e=>{setGoal(e.target.value,GOALS[e.target.value].n);$('#dgoal').value=goal().n};
$('#dtarget').onchange=e=>{S.settings.daily=e.target.value;save()};
$('#dgo').onclick=()=>pick('daily:'+dailyTarget());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderDaily()}); // it may be another day
