// ---------- touch drills ----------
// Single chords on big on-screen keys, for the phone. The page is src/touch.html in a shadow root, so its ids and styles stay apart from the rest.
const Touch=(()=>{
const host=document.getElementById('touch'),root=host.attachShadow({mode:'open'});
root.append(document.getElementById('touchui').content);
const $=i=>root.getElementById(i);
const {CF,BR,...D}=JSON.parse(document.getElementById('touchdata').textContent);
const fmt=t=>esc(t).replace(/`([^`]+)`/g,'<b>$1</b>').replace(/\[([^\]]+)\]/g,'<u>$1</u>');
const brief=()=>{const b=cur&&BR[cur.w];return b&&b[0]===cur.st?b:null};
const briefNote=()=>{const b=brief();return b?'<span class="why">Brief from chapter '+b[2]+(b[1]?': '+fmt(b[1]):'')+'</span>':''};
const RULES={
 aeu:'Long a priority: "ai" or "ei" spellings keep AEU, then "a_e", then "ea". The lower one takes AE.',
 aoe:'Long e priority: "ee" spellings keep AOE, then "ie", then "ea". The lower one takes AE.',
 short:'"ea" words take AE when the short-vowel stroke is already used.',
 oa:'"oa" words take AO when the OE stroke is already used.',
 au:'Short o is O only when spelled with a single "o". Other spellings use AU.',
 star:'The asterisk marks the lower-priority word of a conflict.',
 kr:'Soft c takes KR when the S stroke is already used.'};
const BRULES={V:['aeu','aoe','short','oa','au','star'],L:['kr'],R:['star'],C:[]};
const BANK={
 V:{name:'Vowels',order:'AOEU',cls:'v',keys:[['A'],['O'],['|gap'],['E'],['U']],kb:{c:'A',v:'O',n:'E',m:'U'},ask:'Write the vowel of'},
 L:{name:'Left hand',order:'STKPWHR',cls:'l',keys:[['S','S','tall'],['T'],['P'],['H'],['K'],['W'],['R']],kb:{q:'S',a:'S',w:'T',s:'K',e:'P',d:'W',r:'H',f:'R'},ask:'Write the left-hand chord of'},
 C:{name:'Conflict',order:'AO*EU',cls:'c',keys:[['A'],['O'],['*'],['E'],['U']],kb:{c:'A',v:'O',n:'E',m:'U',t:'*',y:'*',g:'*',h:'*'},ask:'Which vowel does this one get?'},
 R:{name:'Right hand',order:'*FRPBLGTSDZ',cls:'r',keys:[['*','*','tall'],['F'],['P'],['L'],['T'],['D'],['R'],['B'],['G'],['S'],['Z']],kb:{t:'*',y:'*',g:'*',h:'*',u:'F',j:'R',i:'P',k:'B',o:'L',l:'G',p:'T',';':'S','[':'D',"'":'Z'},ask:'Write the right-hand chord of'}};
const G={};for(const b in D){G[b]={};D[b].forEach(g=>G[b][g.c]=g)}
const presets=b=>{const all=D[b].map(g=>g.c);
  if(b==='C')return[['All',all]];
  if(b==='V')return[['All but AE',all.filter(v=>v!=='AE')],['Short',['A','O','E','U','EU']],['Ch 7',['OE','OU','OEU','AEU','AOU']],['Ch 8',['AOE','AOEU','AU','AE','AO']],['Long',['AEU','AOE','AOEU','OE','AOU']]];
  const chs=[...new Set(D[b].map(g=>g.ch))].sort((a,c)=>a-c);
  return[['Book chords',D[b].filter(g=>g.t&&g.w.length).map(g=>g.c)],['Clusters',D[b].filter(g=>!g.t).map(g=>g.c)],...chs.map(n=>['Ch '+n,D[b].filter(g=>g.ch===n&&g.w.length).map(g=>g.c)]),['All',all.filter(c=>G[b][c].w.length)]].filter(p=>p[1].length)};
const disp=(b,c)=>b==='C'?(G.C&&G.C[c]?G.C[c].s:c):b==='R'&&c[0]!=='*'?'-'+c:c;
const sk=b=>b==='V'?'':b+':'; // vowel stats have no prefix
// The app replaces S when it syncs or imports, so always go through these. The menus are kept per device, the numbers are synced.
let checked=null;
function cfg(){
  let c=S.settings.touch;if(c&&c===checked)return c;
  c=S.settings.touch=Object.assign({bank:'V',mode:'word',input:'tap'},c);
  const sets=c.sets||{};c.sets={};
  for(const b in BANK){c.sets[b]=(Array.isArray(sets[b])?sets[b]:[]).filter(x=>G[b][x]);if(!c.sets[b].length)c.sets[b]=presets(b)[0][1]}
  if(!BANK[c.bank])c.bank='V';if(!['word','sound','rev'].includes(c.mode))c.mode='word';
  return checked=c;
}
const today=()=>new Date().toLocaleDateString('sv');
const stats=()=>S.touch?S.touch.stats:{};
const day=()=>S.touch&&S.touch.day===today()?S.touch:{dn:0,dok:0};
let cur=null,pressed=new Set(),missed=false,streak=0,locked=false,last='',keys=[];
const B=()=>BANK[cfg().bank],M=()=>cfg().bank==='C'?'word':cfg().mode;
const canon=s=>B().order.split('').filter(k=>s.includes(k)).join('');

function drawKeys(){const b=B();$('keys').className='keys '+b.cls;
  $('keys').innerHTML=b.keys.map(([k,l,c])=>k==='|gap'?'<div class="gap" aria-hidden="true">|</div>':'<button class="key '+(c||'')+'" data-k="'+k+'">'+(l||k)+'</button>').join('');
  keys=[...root.querySelectorAll('.key')]}
function pool(){const b=cfg().bank,set=cfg().sets[b].filter(c=>G[b][c]);
  const p=M()==='word'?set.filter(c=>G[b][c].w.length):set;return p.length?p:D[b].filter(g=>g.w.length).map(g=>g.c)}
function pick(){
  const P=pool(),ws=P.map(c=>{const s=stats()[sk(cfg().bank)+c]||{n:0,ok:0};return 1+(s.n<4?1.5:0)+4*(1-(s.ok+1)/(s.n+2))});
  let r=Math.random()*ws.reduce((a,b)=>a+b,0),c=P[0];
  for(let i=0;i<P.length;i++){if((r-=ws[i])<=0){c=P[i];break}}
  const g=G[cfg().bank][c],list=g.w;let w=['',''];
  if(list.length){do{w=list[Math.random()*list.length|0]}while(list.length>1&&w[0]===last)}
  last=w[0];let ans=c;
  if(cfg().bank==='C'){const q=parts(w[1]);ans=q.a+q.s+q.e}
  return{c,g,w:w[0],st:w[1],o:w[2],ost:w[3],ans};
}
function parts(st){const m=st.match(/^([STKPWHR]*)([AO]*)(\*?)([EU]*)-?([FRPBLGTSDZ]*)$/);return m?{l:m[1],a:m[2],s:m[3],e:m[4],r:m[5]}:null}
function skel(st,show){const p=parts(st);if(!p)return esc(st);const blank=x=>'<i>'+(show?x:'_'.repeat(Math.max(2,x.length)))+'</i>';
  const vow=p.a+p.s+p.e;
  if(cfg().bank==='V')return p.l+(show?'<i>'+vow+'</i>':'<i>'+(p.s?'_*_':'__')+'</i>')+p.r;
  if(cfg().bank==='L')return blank(p.l)+vow+p.r;
  if(cfg().bank==='C')return p.l+'<i>'+(show?vow:'__')+'</i>'+p.r;
  return p.l+p.a+p.e+blank(p.s+p.r)}
// conflict note for the current word: which stroke is taken by which word, and the priority rule
function why(){
  if(cfg().bank==='C')return '<span class="why">"'+esc(cur.w)+'" is <b>'+esc(cur.st)+'</b>, "'+esc(cur.o)+'" is <b>'+esc(cur.ost)+'</b>. '+esc(RULES[cur.c])+'</span>';
  if(cfg().mode!=='word'||!CF[cur.st])return'';
  const hits=CF[cur.st].filter(h=>BRULES[cfg().bank].includes(h[2]));if(!hits.length)return'';
  const rules=[...new Set(hits.map(h=>h[2]))].map(r=>RULES[r]).join(' ');
  return '<span class="why">Conflict: '+hits.map(h=>'<b>'+esc(h[0])+'</b> is already "'+esc(h[1])+'"').join(', ')+', so "'+esc(cur.w)+'" is <b>'+esc(cur.st)+'</b>. '+esc(rules)+'</span>'}
// What a wrong chord writes: the word's stroke with this chord in place of the asked one, looked up in the dictionary
function wrote(given){
  const p=parts(cur.st),b=cfg().bank;if(!p)return null;
  if(b==='L')p.l=given;else if(b==='R'){p.s=given.includes('*')?'*':'';p.r=given.replace('*','')}
  else{p.a=given.replace(/[^AO]/g,'');p.e=given.replace(/[^EU]/g,'');if(b==='C')p.s=given.includes('*')?'*':''}
  const mid=p.a+p.s+p.e,st=p.l+(mid||(p.r?'-':''))+p.r,t=partsMap().get(st);
  // prefixes and suffixes get a hyphen, commands count as no word
  const w=t&&t[0]!=='='?t.replace(/\{\^(?:~\|)?([^{}^]+)\^?\}/g,'-$1').replace(/\{([^{}^]+)\^\}/g,'$1-').replace(/\{&([^{}]+)\}/g,'$1').trim():'';
  return{st,w:/[{}]/.test(w)?'':w}}
function missText(given){
  const c=x=>'<span class="chord">'+esc(x)+'</span>',dg=disp(cfg().bank,given),x=M()==='word'?wrote(given):null;
  if(!x)return'Not '+c(dg)+'.';
  if(!x.w)return c(x.st)+' is not a word.';
  if(x.w===cur.w)return c(x.st)+' also writes "'+esc(x.w)+'", but here it is another chord.';
  return'You wrote '+c('"'+x.w+'"')+' ('+esc(x.st)+').'}
function setKeys(set,cls){keys.forEach(k=>k.classList.toggle(cls,set.has(k.dataset.k)))}
function clear(){pressed.clear();setKeys(pressed,'on')}
function next(){
  $('peek').hidden=!prev;
  cur=pick();missed=false;locked=false;clear();setKeys(new Set(),'want');
  $('fb').textContent='';$('fb').className='';
  const ch=$('choices');ch.hidden=true;$('word').classList.remove('snd');
  keys.forEach(k=>k.disabled=false);
  if(cfg().bank==='C'){$('ask').textContent=B().ask;$('word').textContent=cur.w;$('skel').innerHTML=skel(cur.st,false)+' <span style="color:var(--mute)">vs "'+esc(cur.o)+'"</span>'}
  else if(cfg().mode==='word'){$('ask').textContent=B().ask;$('word').textContent=cur.w;$('skel').innerHTML=skel(cur.st,false)}
  else if(cfg().mode==='sound'){$('ask').textContent='Write the '+(cfg().bank==='V'?'vowel chord':B().name.toLowerCase()+' chord')+' for';$('word').classList.add('snd');$('word').textContent=cur.g.s;$('skel').textContent=cur.g.e?'as in '+cur.g.e:''}
  else{
    $('ask').textContent='Which sound is this chord?';$('word').textContent=disp(cfg().bank,cur.c);$('skel').textContent='';
    keys.forEach(k=>k.disabled=true);setKeys(new Set(cur.c),'on');
    const opts=[cur.c],P=cfg().sets[cfg().bank].length>=4?cfg().sets[cfg().bank]:D[cfg().bank].map(g=>g.c);
    const labs=new Set([cur.g.s]);let tries=0;
    while(opts.length<Math.min(4,P.length)&&tries++<200){const o=P[Math.random()*P.length|0];const g=G[cfg().bank][o];if(g&&!opts.includes(o)&&!labs.has(g.s)){opts.push(o);labs.add(g.s)}}
    opts.sort(()=>Math.random()-.5);
    ch.innerHTML='';opts.forEach(o=>{const g=G[cfg().bank][o],b=document.createElement('button');b.dataset.c=o;b.append(g.s);
      if(g.e){b.append(document.createElement('br'));const sm=document.createElement('small');sm.textContent=g.e;b.append(sm)}ch.append(b)});
    ch.hidden=false;
  }
  if(M()==='word'&&brief())$('ask').insertAdjacentHTML('beforeend',' <span class="tag">brief</span>');
  paint();
}
let prev=null;
const flash=()=>{const p=$('pad');p.classList.remove('good');void p.offsetWidth;p.classList.add('good')};
function showLast(){if(!prev)return;$('last').innerHTML='<div class="lt">Last answer · swipe down or tap to close</div><div class="lw">'+prev.word+'</div>'+(prev.skel?'<div class="skel">'+prev.skel+'</div>':'')+'<div>'+prev.html+'</div>'+prev.why;$('last').hidden=false;place()}
function place(){const m=root.querySelector('main').getBoundingClientRect(),l=$('last');l.style.top=Math.max(8,m.top+(m.height-l.offsetHeight)/2)+'px'}
addEventListener('resize',()=>{if(!$('last').hidden)place()});
const hideLast=()=>{$('last').hidden=true};
function record(ok){
  const t=S.touch||(S.touch={stats:{},day:'',dn:0,dok:0}),k=sk(cfg().bank)+cur.c,s=t.stats[k]||(t.stats[k]={n:0,ok:0});
  if(t.day!==today()){t.day=today();t.dn=t.dok=0}
  s.n++;t.dn++;if(ok){s.ok++;t.dok++}save();
}
// Every finished answer is a word for the daily goal, also one written after a miss, like in the other drills
let at=0;
function finished(){const now=Date.now();countDay(1,now-at);at=now;if(missed)save();else{record(true);streak++}}
function paint(){const g=dayNow();$('goal').textContent=met(g)?'✓':Math.floor(100*amount(g,g.k)/g.n)+'%';$('goal').parentNode.title=dayText(g)+' today';
  $('streak').textContent=streak;const d=day();$('acc').textContent=d.dn?Math.round(100*d.dok/d.dn)+'%':'–'}
function judge(given){
  hideLast();if(locked)return;given=canon(given);if(!given)return;
  const want=canon(cur.ans),dc=disp(cfg().bank,cur.ans);
  if(given===want){
    const w=why();
    finished();
    locked=true;$('fb').className='ok';
    $('fb').innerHTML='<span class="chord">'+esc(dc)+'</span>'+(cfg().bank==='C'?'':' · '+esc(cur.g.s))+(M()==='word'?' · '+esc(cur.st):'')+(missed?'':w);
    if(cfg().bank==='C')$('skel').innerHTML=skel(cur.st,true)+' <span style="color:var(--mute)">vs "'+esc(cur.o)+'" '+esc(cur.ost)+'</span>';
    else if(cfg().mode==='word')$('skel').innerHTML=skel(cur.st,true);
    prev={word:esc(cur.w)||esc(cur.g.s),html:$('fb').innerHTML.replace(/<span class="why">[\s\S]*<\/span>$/,''),why:(w||why())+briefNote(),skel:M()==='word'?$('skel').innerHTML:''};
    paint();flash();next();
  }else{
    if(!missed){record(false);streak=0;missed=true;paint()}
    try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}
    $('fb').className='bad';
    $('fb').innerHTML=missText(given)+' It is <span class="chord">'+esc(dc)+'</span>'+(cfg().bank==='C'?'':', '+esc(cur.g.s))+(M()==='word'?' ('+esc(cur.st)+')':'')+'. Now write it.'+why()+briefNote();
    setKeys(new Set(want),'want');setTimeout(clear,250);
  }
}
// touch: press or swipe. While a finger is down the lit keys follow it: keys whose middle it has crossed stay,
// keys it only grazes at an edge or gap stay only if it lifts there, so you can slide back to recenter.
// In lift-to-send mode a finger only holds what is under it right now; a lifted finger keeps its keys until the chord is sent.
// A touch in the gap or on the border of two keys presses both, like a thumb across A and O.
const ptrs=new Map(),kz=$('keys');let base=new Set();
const rad=w=>Math.min(26,Math.max(12,(w||0)/2));
const box=k=>k.getBoundingClientRect();
const hit=(x,y,w,strict)=>{const r=rad(w),near=keys.filter(k=>cfg().bank!=='C'||k.dataset.k!=='*').filter(k=>{const b=box(k);return x>=b.left-r&&x<=b.right+r&&y>=b.top-r&&y<=b.bottom+r});
  const inside=near.find(k=>{const b=box(k);return x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom});
  if(!inside)return{tent:strict?[]:near,core:null};
  const b=box(inside),edge=x<b.left+r||x>b.right-r||y<b.top+r||y>b.bottom-r;
  return{tent:edge&&!strict?near:[inside],core:inside}};
function recompute(){const r=new Set(base);
  for(const p of ptrs.values()){const eff=cfg().input==='chord'?[...p.tent]:[...new Set([...p.core,...p.tent])];if(!eff.length)continue;
    if(cfg().input==='tap'){if(p.add===null)p.add=!base.has(eff[0]);eff.forEach(c=>p.add?r.add(c):r.delete(c))}else eff.forEach(c=>r.add(c))}
  pressed=r;setKeys(pressed,'on')}
// the gap/border double-press only counts for a touch that hasn't moved; once swiping, only the key under the finger counts
const feel=(p,x,y)=>{if(p.x0===undefined){p.x0=x;p.y0=y;p.lx=x;p.ly=y}
  // fill in points between sparse move events so a fast swipe can't skip a key
  const d=Math.hypot(x-p.lx,y-p.ly),n=Math.floor(d/6);for(let i=1;i<n;i++)step(p,p.lx+(x-p.lx)*i/n,p.ly+(y-p.ly)*i/n);p.lx=x;p.ly=y;step(p,x,y)};
const step=(p,x,y)=>{if(!p.moved&&Math.hypot(x-p.x0,y-p.y0)>10)p.moved=true;const h=hit(x,y,p.w,p.moved);p.tent=h.tent.map(k=>k.dataset.k);if(h.core)p.core.add(h.core.dataset.k)};
kz.addEventListener('pointerdown',e=>{if(M()==='rev'||locked)return;e.preventDefault();
  try{kz.releasePointerCapture(e.pointerId)}catch(_){}
  // next to the vowels the asterisk is a finger key, not a thumb key: a tap toggles it on its own
  const st=cfg().bank==='C'&&keys.find(k=>k.dataset.k==='*');if(st){const b=box(st);if(e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom){
    if(pressed.has('*')){pressed.delete('*');base.delete('*')}else{pressed.add('*');base.add('*')}setKeys(pressed,'on');return}}
  clearTimeout(sendT);
  if(e.isPrimary&&ptrs.size){ptrs.clear();acc=new Set()} // a new gesture: drop fingers whose lift never arrived
  if(!ptrs.size)base=new Set(cfg().input==='chord'?[...pressed].filter(k=>k==='*'&&cfg().bank==='C'):pressed);
  const p={core:new Set(),tent:[],add:null,w:e.width};ptrs.set(e.pointerId,p);feel(p,e.clientX,e.clientY);recompute()});
addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;e.preventDefault();
  const cs=e.getCoalescedEvents?e.getCoalescedEvents():[];for(const ev of (cs.length?cs:[e]))feel(p,ev.clientX,ev.clientY);recompute()},{passive:false});
// lift-to-send: a lifted finger's keys go dark at once but still count for the chord, which is sent when the last finger lifts
let acc=new Set(),sendT=0;
const lift=e=>{const p=ptrs.get(e.pointerId);if(!p)return;
  if(cfg().input==='chord'){p.tent.forEach(c=>acc.add(c));ptrs.delete(e.pointerId);recompute();
    // grace: wait a moment after the last lift, so a finger landing late still joins this stroke
    if(!ptrs.size){clearTimeout(sendT);sendT=setTimeout(()=>{const g=[...new Set([...acc,...pressed])].join('');acc=new Set();if(g){judge(g);if(!locked)clear()}},120)}
    return}
  recompute();ptrs.delete(e.pointerId);base=new Set(pressed)};
addEventListener('pointerup',lift);addEventListener('pointercancel',lift);
kz.addEventListener('contextmenu',e=>e.preventDefault());
{let y0=null;const m=root.querySelector('main');
  let skip=false;
  root.addEventListener('pointerdown',e=>{if(!$('last').hidden&&!$('last').contains(e.target)){hideLast();skip=!!e.target.closest('main')}},true);
  m.addEventListener('pointerdown',e=>{y0=skip?null:e.clientY;skip=false});
  m.addEventListener('pointerup',e=>{if(y0!==null&&(y0-e.clientY>40||(Math.abs(y0-e.clientY)<12&&!e.target.closest('#choices button'))))showLast();y0=null});
  $('last').addEventListener('pointerdown',e=>{y0=e.clientY});
  $('last').addEventListener('pointerup',e=>{hideLast();y0=null});
  $('peek').onclick=showLast;
  addEventListener('keydown',e=>{if(host.hidden)return;if(e.key==='ArrowUp')showLast();if(e.key==='ArrowDown'||(!$('last').hidden&&e.key==='Escape'))hideLast()})}
$('go').onclick=()=>judge([...pressed].join(''));
$('clr').onclick=clear;
$('choices').onclick=e=>{const b=e.target.closest('button');if(!b||locked)return;const c=b.dataset.c;
  if(c===cur.c){b.classList.add('ok');finished();locked=true;paint();$('fb').className='ok';$('fb').textContent=cur.g.s+(cur.g.e?', as in '+cur.g.e:'');prev={word:esc(disp(cfg().bank,cur.c)),html:esc($('fb').textContent),why:'',skel:''};flash();next()}
  else{b.classList.add('bad');b.disabled=true;if(!missed){record(false);streak=0;missed=true;paint()}try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}}};
// keyboard (Plover QWERTY)
const down=new Set(),kb=new Set();
addEventListener('keydown',e=>{if(host.hidden||!$('sheet').hidden||e.altKey||e.metaKey||e.ctrlKey||e.repeat)return;const k=e.key.toLowerCase(),c=B().kb[k];
  if(c&&M()!=='rev'&&!locked){e.preventDefault();down.add(k);kb.add(c);pressed=new Set(kb);setKeys(pressed,'on')}
  else if(e.key==='Enter'&&cfg().input==='tap'){judge([...pressed].join(''))}
  else if(e.key==='Backspace'||e.key==='Escape'){clear()}
  else if(M()==='rev'&&/^[1-4]$/.test(e.key)){$('choices').children[e.key-1]?.click()}});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(!down.has(k))return;down.delete(k);
  if(!down.size&&kb.size){const g=[...kb].join('');kb.clear();judge(g);if(!locked)clear()}});
// tabs
root.querySelectorAll('#modes button').forEach(b=>b.onclick=()=>{cfg().mode=b.dataset.m;save();syncUI();next()});
root.querySelectorAll('#banks button').forEach(b=>b.onclick=()=>{cfg().bank=b.dataset.b;save();drawKeys();syncUI();next()});
function syncUI(){
  root.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===cfg().mode));
  root.querySelectorAll('#banks button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.b===cfg().bank));
  root.querySelectorAll('#inmode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.i===cfg().input));
  $('row').classList.toggle('chordmode',cfg().input==='chord');
  $('modes').hidden=cfg().bank==='C';
  $('row').hidden=M()==='rev';
  $('hint').textContent=M()==='rev'?'Pick the sound above':cfg().input==='tap'?'Tap or swipe across keys, then Check':'Hold the chord, lift all fingers to send. Tap * first if needed';
}
// settings sheet
function sheet(){const b=cfg().bank,P=presets(b);
  $('chh').textContent=b==='C'?'Conflict types to drill':BANK[b].name+' chords to drill';
  $('presets').innerHTML=P.map((p,i)=>'<button data-p="'+i+'">'+esc(p[0])+'</button>').join('');
  $('chips').innerHTML=D[b].map(g=>'<button data-c="'+esc(g.c)+'" aria-pressed="'+cfg().sets[b].includes(g.c)+'">'+esc(disp(b,g.c))+'<small>'+esc(b==='C'?g.e:g.s)+'</small></button>').join('');
  $('bars').innerHTML=D[b].map(g=>{const s=stats()[sk(b)+g.c]||{n:0,ok:0},p=s.n?Math.round(100*s.ok/s.n):0;
    return '<div class="bar"><b>'+esc(disp(b,g.c))+'</b><span><i style="width:'+p+'%;background:'+(p>=85?'var(--ok)':p>=60?'#e8a33a':'var(--bad)')+'"></i></span><em>'+(s.n?p+'% of '+s.n:'not yet')+'</em></div>'}).join('');
}
$('menu').onclick=()=>{sheet();$('sheet').hidden=false;$('close').focus()};
const closeSheet=()=>{$('sheet').hidden=true;syncUI();at=Date.now();next()};
$('close').onclick=closeSheet;
$('sheet').onclick=e=>{if(e.target.id==='sheet')closeSheet()};
$('presets').onclick=e=>{const b=e.target.closest('button');if(!b)return;cfg().sets[cfg().bank]=[...presets(cfg().bank)[b.dataset.p][1]];save();sheet()};
$('chips').onclick=e=>{const b=e.target.closest('button');if(!b)return;const c=b.dataset.c,set=cfg().sets[cfg().bank];
  if(set.includes(c)){if(set.length>1)cfg().sets[cfg().bank]=set.filter(x=>x!==c)}else cfg().sets[cfg().bank]=D[cfg().bank].map(g=>g.c).filter(x=>x===c||set.includes(x));save();sheet()};
$('inmode').onclick=e=>{const b=e.target.closest('button');if(!b)return;cfg().input=b.dataset.i;save();syncUI()};
let armed=false;
$('reset').onclick=()=>{if(!armed){armed=true;$('reset').textContent='Tap again to reset all';return}armed=false;if(S.touch)S.touch={stats:{},day:'',dn:0,dok:0};save();$('reset').textContent='Reset stats';sheet();paint()};
$('back').onclick=()=>{location.hash='practice'};
let shown='';
const draw=()=>{at=Date.now();shown=cfg().bank+M();drawKeys();syncUI();next()};
return{
  open(){if(!host.hidden)return;host.hidden=false;document.body.classList.add('running');prev=null;draw()},
  close(){if(host.hidden)return;host.hidden=true;document.body.classList.remove('running');hideLast();$('sheet').hidden=true;ptrs.clear();clearTimeout(sendT);acc=new Set();down.clear();kb.clear();if(ghTimer)ghSoon(1000);renderDaily()},
  isOpen:()=>!host.hidden,
  // S was replaced by a sync: keep the word on screen unless another drill is selected now
  refresh(){if(host.hidden)return;if(shown!==cfg().bank+M())draw();else paint()},
  // a stroke read from the Uni: only this drill's keys count
  stroke(o){
    if(M()==='rev'||!$('sheet').hidden)return;
    const b=cfg().bank,ks=[...parseRaw(o)].filter(k=>b==='L'?k.endsWith('-'):b==='R'?k[0]==='-'||k==='*':'AO*EU'.includes(k)).map(k=>k.replace('-',''));
    if(ks.some(k=>k!=='*'))judge(ks.join(''));
  },
  answers:()=>Object.values(stats()).reduce((a,s)=>a+s.n,0),
  // progress copied out of the separate "Steno drills" app; per chord the longer record wins, so loading it twice is harmless
  isOld:j=>!!j&&j.v===1&&!!j.stats&&typeof j.stats==='object'&&!!j.sets,
  load(j){
    const t=S.touch||(S.touch={stats:{},day:'',dn:0,dok:0});let n=0;
    for(const [k,s] of Object.entries(j.stats)){
      const m=k.match(/^(?:([LRC]):)?(.+)$/),b=m&&(m[1]||'V');if(!m||!G[b][m[2]]||!s||!(s.n>0)||!(s.ok>=0&&s.ok<=s.n))continue;
      n+=s.n;if(!t.stats[k]||t.stats[k].n<s.n)t.stats[k]={n:s.n,ok:s.ok};
    }
    S.settings.touch={bank:j.bank,mode:j.mode,input:j.input==='chord'?'chord':'tap',sets:j.sets};cfg();save();return n;
  }
};
})();
