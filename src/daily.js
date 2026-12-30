// ---------- daily goal ----------
// S.goal = {k:'min'|'words', n, at}: the goal, at = when it was set.
// S.days[YYYY-MM-DD] = {w: words written, ms: time practised, k, n: the goal of that day}, so a new goal leaves past days alone.
const GOALS={min:{n:10,max:600,unit:'min'},words:{n:100,max:20000,unit:'words'}},PAUSE=30000;
const isoDay=(back=0)=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate()-back,12).toLocaleDateString('sv')};
const goal=()=>{const g=S.goal,ok=g&&GOALS[g.k]&&g.n>0;return ok?{k:g.k,n:+g.n}:{k:'min',n:GOALS.min.n}};
const amount=(d,k)=>k==='min'?(d.ms||0)/60000:d.w||0;
const met=d=>!!(d&&d.n>0&&amount(d,d.k)>=d.n);
const dayNow=()=>{const d=(S.days||{})[isoDay()]||{w:0,ms:0};return met(d)?d:{...d,...goal()}};
// Every word of every drill counts. A pause counts as PAUSE at most, a skipped word only with its time.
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
// The sections take turns, so a long word list does not crowd out the briefs. Within a section the words with the fewest turns come first.
// Words missed lately, from any of the sections, take up to a third of the round.
function dailyRound(subs,len){
  const T=id=>(S.turns||{})[id]||{},seen=new Set(),out=[];let n=0;
  const add=(g,w)=>{if(seen.has(w))return false;seen.add(w);out.push([g,w]);n+=toks(w);return true};
  const again=mix(subs.flatMap(g=>g.w.filter(w=>(T(g.id)[w]||{}).r).map(w=>[g,w])));
  for(const [g,w] of again){if(n>=len*AGAIN_SHARE)break;add(g,w)}
  const late=new Set(again.map(([,w])=>w)),num=(g,w)=>(T(g.id)[w]||{n:0}).n;
  const qs=mix(subs.map(g=>[g,mix(g.w.filter(w=>!late.has(w))).sort((a,b)=>num(g,a)-num(g,b))]));
  for(let more=true;more&&n<len;){more=false;for(const [g,q] of qs){if(n>=len)break;while(q.length)if(add(g,q.shift())){more=true;break}}}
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
