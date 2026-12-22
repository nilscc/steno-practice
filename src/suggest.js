// ---------- outline suggestions: pure functions, no page access ----------
const Suggest=(()=>{
const KEYS='#STKPWHRAO*EUFRPBLGTSDZ';
// A stroke as bits, one per key in steno order. 0 if it is not a stroke.
function bits(s){let p=0,b=0;for(const c of s){if(c==='-'){p=Math.max(p,13);continue}p=KEYS.indexOf(c,p);if(p<0)return 0;b|=1<<p;p++}return b}
function text(b){let s='';for(let i=0;i<KEYS.length;i++){if(i===13&&!(b&0x1f00)&&b>>13)s+='-';if(b>>i&1)s+=KEYS[i]}return s}
const pop=x=>{let n=0;while(x){x&=x-1;n++}return n};
let W=null; // [{w,l,o:[outline],b:[[bits]]}], most common first
function load(txt){
  W=txt.trim().split('\n').map(x=>{const [w,o]=x.split('\t');return {w,l:w.toLowerCase(),o:o.split(' '),b:null}});
}
const exact=w=>{const l=w.toLowerCase();return W.filter(x=>x.l===l)};
const starting=(w,n)=>{const l=w.toLowerCase(),r=[];for(const x of W){if(x.l.length>l.length&&x.l.startsWith(l)&&r.push(x)===n)break}return r};
// Wrong keys in a stroke. One key pressed instead of another is less than two mistakes.
const strokeOff=(a,b)=>{const p=pop(a&~b),q=pop(b&~a);return Math.max(p,q)+Math.min(p,q)/2};
// Number of wrong keys between two outlines. Strokes that are still missing at the end cost little: the attempt may have stopped early.
function keysOff(a,b){
  let row=b.map((_,j)=>(j+1)*4);row.unshift(0);
  for(let i=0;i<a.length;i++){
    const next=[(i+1)*4];
    for(let j=0;j<b.length;j++)next.push(Math.min(row[j]+strokeOff(a[i],b[j]),row[j+1]+4,next[j]+4));
    row=next;
  }
  let best=row[b.length];
  for(let j=1;j<b.length;j++)best=Math.min(best,row[j]+1.5+.5*(b.length-j));
  return best;
}
function lettersOff(a,b){
  let row=Array.from({length:b.length+1},(_,j)=>j);
  for(let i=0;i<a.length;i++){const next=[i+1];for(let j=0;j<b.length;j++)next.push(Math.min(row[j]+(a[i]!==b[j]),row[j+1]+1,next[j]+1));row=next}
  return row[b.length];
}
// Words close to all of the attempts [{o:outline, t:what it wrote}], by keys or by spelling, without those in skip. first: the first word of an attempt that wrote several. Common words win ties.
function near(tries,n,skip){
  const T=tries.slice(-4).map(x=>({b:[x.o,x.first].filter(Boolean).map(o=>o.split('/').map(bits)),t:/^[a-z'-]{2,}$/i.test(x.t)?x.t.toLowerCase():''})),not=new Set(T.map(x=>x.t)),top=[];
  W.forEach((x,i)=>{
    if(not.has(x.l)||x.l.length<2||(skip&&skip.has(x.w)))return;
    const common=1.2*Math.log10(i+1000);if(top.length===n&&common>=top[n-1].c)return;
    if(!x.b)x.b=x.o.map(o=>o.split('/').map(bits));
    let sum=0;x.k=0;
    for(const a of T){
      let c=8;x.b.forEach((b,k)=>{for(const q of a.b)if(Math.abs(b.length-q.length)<4){const d=keysOff(q,b);if(d<c){c=d;x.k=k}}});
      if(a.t&&a.t[0]===x.l[0]&&Math.abs(a.t.length-x.l.length)<3)c=Math.min(c,1.5*lettersOff(a.t,x.l));
      sum+=c;
    }
    const c=sum/T.length+common;
    if(sum/T.length<5&&(top.length<n||c<top[n-1].c)){top.push({c,x});top.sort((p,q)=>p.c-q.c);if(top.length>n)top.pop()}
  });
  // show the outline that is close to the attempt, unless the usual one is as short
  return top.map(({x})=>({w:x.w,l:x.l,out:x.k&&x.b[x.k].length<x.b[0].length?x.o[x.k]:x.o[0]}));
}
// ---- outlines for a word no dictionary has, following Lapwing's letter patterns ----
const L={b:'PW',c:'K',ch:'KH',d:'TK',f:'TP',g:'TKPW',h:'H',j:'SKWR',k:'K',l:'HR',m:'PH',n:'TPH',p:'P',ph:'TP',q:'KW',qu:'KW',r:'R',s:'S',sh:'SH',t:'T',th:'TH',v:'SR',w:'W',wh:'WH',x:'KP',y:'KWR',z:'STKPW',kn:'TPH',wr:'WR',sc:'SK',sch:'SKH',ck:'K',rh:'R',gh:'TKPW'};
const R={b:'B',c:'BG',ch:'FP',tch:'FP',d:'D',f:'F',g:'G',j:'PBLG',dg:'PBLG',k:'BG',ck:'BG',l:'L',m:'PL',n:'PB',ng:'PBG',p:'P',ph:'F',r:'R',s:'S',sh:'RB',t:'T',v:'F',x:'BGS',z:'Z',q:'BG',th:'*T',nk:'*PBG',mp:'*PL',st:'FT',nch:'FRPB',lk:'*LG',gh:''};
const V={a:['A','AEU'],e:['E','AOE'],i:['EU','AOEU'],o:['O','OE'],u:['U','AOU'],y:['EU','AOEU'],ai:['AEU'],ay:['AEU'],ei:['AEU','AOE'],ey:['AEU','AOE'],ee:['AOE'],ea:['AOE','AE'],ie:['AOE','AOEU'],oa:['OE','AO'],oe:['OE'],ow:['OU','OE'],ou:['OU','AOU'],oo:['AO'],oi:['OEU'],oy:['OEU'],au:['AU'],aw:['AU'],ue:['AOU'],ew:['AOU'],ui:['AOU'],eu:['AOU'],igh:['AOEU']};
const rx=o=>new RegExp(Object.keys(o).sort((a,b)=>b.length-a.length).join('|'),'y');
const LX=rx(L),RX=rx(R);
function chord(cons,map,re,from,loose){ // consonants to one chord. If the keys are out of order: null, or without the ones that do not fit when loose
  let s='',star=false;re.lastIndex=0;
  for(let i=0;i<cons.length;){
    re.lastIndex=i;const m=re.exec(cons);if(!m)return null;
    let c=map[m[0]];if(c[0]==='*'){star=true;c=c.slice(1)}
    if(i&&cons[i]===cons[i-1]&&m[0].length===1)c='';
    s+=c;i+=m[0].length;
  }
  let p=from,b=0;for(const c of s){const q=KEYS.indexOf(c,p);if(q<0||(from===1&&q>7)){if(loose)continue;return null}b|=1<<q;p=q+1}
  return star?b|1024:b;
}
const vb=v=>{let b=0;for(const c of v)b|=1<<KEYS.indexOf(c,8);return b};
function invent(word){
  let w=word.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss').replace(/[^a-z]/g,'');
  if(w.length<2)return {full:[],short:[]};
  let longLast=false;const m=w.match(/^(.*[aeiouy][^aeiouywx]+)e$/);if(m){w=m[1];longLast=/(^|[^aeiouy])[aeiouy][^aeiouy]$/.test(w)}
  const parts=w.match(/igh|qu|^y(?=[aeiou])|[aeiouy]+[w](?![aeiouy])|[aeiouy]+|(?:(?!qu|igh)[^aeiouy])+/g).reduce((a,x)=>{ // join consonant parts
    const v=/^(igh|[aeiouy]+w?)$/.test(x)&&!(x==='y'&&!a.length);const p=a[a.length-1];if(!v&&p&&!p.v)p.x+=x;else a.push({v,x});return a},[]);
  const soft=(c,n)=>/^[eiy]/.test(n||'')?c.replace(/c$/,'s').replace(/(^|[^g])g$/,'$1g'):c;
  // vowels that are not one known sound become two
  const seq=[];for(const p of parts){if(!p.v||V[p.x]){seq.push(p);continue}for(let i=0;i<p.x.length;){const k=[3,2,1].find(k=>V[p.x.substr(i,k)]);if(!k){i++;continue}seq.push({v:true,x:p.x.substr(i,k)});i+=k}}
  const vs=seq.map((p,i)=>p.v?i:-1).filter(i=>i>=0);if(!vs.length){const b=chord(w[0],L,LX,1,true)|chord(w.slice(1),R,RX,13,true);return {full:[],short:[b,b|1024].map(text)}} // initials such as QMK
  let beam=[{s:[],c:0,lead:null}];
  vs.forEach((vi,k)=>{
    const prev=k?null:(vi?seq[vi-1].x:''),cons=vi+1<seq.length&&!seq[vi+1].v?seq[vi+1].x:'',last=k===vs.length-1,nv=last?'':seq[vs[k+1]].x,out=[];
    for(const h of beam){
      const lead=h.lead!==null?h.lead:soft(prev,seq[vi].x);
      const lb=lead===''?(k?bits('KWR'):0):chord(lead,L,LX,1,!k);if(lb===null)continue;
      for(let cut=0;cut<=cons.length;cut++){
        if(last&&cut<cons.length)continue;
        const tail=cons.slice(0,cut),rest=soft(cons.slice(cut),nv);
        const tb=chord(tail,R,RX,13,last);if(tb===null)continue;
        if(!last&&rest&&chord(rest,L,LX,1)===null)continue;
        // one consonant between vowels goes left, of several the first goes right
        const split=last?0:cons.length<2?(cut?1:0):cut===1?0:cut===0?1:1.5;
        const open=!tail;
        V[seq[vi].x].forEach((v,j,all)=>{
          let c=split;if(all.length>1&&seq[vi].x.length===1){const long=last?longLast||(open&&seq[vi].x!=='y'&&seq[vi].x!=='a'):open&&!k;c+=(j===1)===long?0:1}else c+=j;
          let b=lb|vb(v)|tb;out.push({s:[...h.s,b],c:h.c+c,lead:last?null:rest});
        });
      }
    }
    beam=out.sort((a,b)=>a.c-b.c).slice(0,40);
  });
  const uniq=l=>[...new Set(l)],full=uniq(beam.map(h=>h.s.map(text).join('/')));
  // briefs: the first syllable, or its start with the last sound of the word
  const short=[],end=seq[seq.length-1].v?'':seq[seq.length-1].x,tail=end&&chord(end,R,RX,13,true);
  if(vs.length>1){
    for(const h of beam.slice(0,6)){
      const a=h.s[0],start=a&0x1fff;
      if(tail)short.push(start|tail);
      if(tail&&(a>>13)&&!((a>>13)&(tail>>13))&&(tail>>13)>(a>>13))short.push(a|tail);
      short.push(a,a|1024);if(tail)short.push(start|tail|1024);
    }
  }else for(const h of beam.slice(0,3))short.push(h.s[0]|1024);
  return {full,short:uniq(short.filter(b=>pop(b)>2).map(text)).filter(o=>!full.includes(o))};
}
return {load,loaded:()=>!!W,exact,starting,near,invent,bits,text};
})();
