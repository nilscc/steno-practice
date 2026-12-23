// ---------- following typed text stroke by stroke ----------
// Without the Uni connected, the text after each stroke of a longer outline still shows how far it got: KOT/TER first writes
// "cot". The word list of the suggestions (data/words.txt) knows most of these, data/parts.txt has the rest. A stroke without an entry comes out as the stroke itself.
let PARTMAP=null;
function partsMap(){
  if(PARTMAP)return PARTMAP;
  PARTMAP=new Map($('#partials').textContent.split('\n').map(l=>l.split('\t')));
  for(const l of $('#words').textContent.split('\n')){const [w,os]=l.split('\t');if(os)for(const o of os.split(' '))PARTMAP.set(o,w)}
  return PARTMAP;
}
// Spellings an ending can lead to: run+ing, make+ing, happy+ly. All are accepted, as only the stroke matters here.
const spellings=(a,b)=>{const r=[a+b];
  if(/[a-z]$/i.test(a)&&/^[a-z]/i.test(b)){r.push(a+a.slice(-1)+b);if(/e$/i.test(a))r.push(a.slice(0,-1)+b);if(/y$/i.test(a))r.push(a.slice(0,-1)+'i'+b,a.slice(0,-1)+b)}
  return r};
// Every way the text after these strokes may look, or null if it can't be told
function partText(strokes){
  const D=partsMap();let texts=[''],stick=true,glue=false;
  const add=(x,left,right,g)=>{const near=stick||left||(g&&glue);texts=[...new Set(texts.flatMap(t=>!t||!near?[t+(t&&!near?' ':'')+x]:left&&!stick?spellings(t,x):[t+x]))].slice(0,12);stick=right;glue=g};
  for(let i=0;i<strokes.length;){
    let j=strokes.length;while(j>i&&!D.has(strokes.slice(i,j).join('/')))j--;
    if(j===i){add(strokes[i],false,false);i++;continue}
    const e=D.get(strokes.slice(i,j).join('/'));i=j;
    for(const [t,c] of e.matchAll(/\{([^{}]*)\}|[^{}]+/g)){
      if(c===undefined){if(t.trim())add(t.trim(),false,false);continue}
      let x=c.replace(/^~\|/,'');
      if(x===''||x==='-|'||x==='>')continue;
      if(/^[.,:;?!]$/.test(x)){add(x,true,false);continue}
      if(x[0]==='&'){add(x.slice(1),false,false,true);continue}
      const l=x[0]==='^',r=x.length>1&&x.endsWith('^');
      if(x==='^'){stick=true;continue}
      if(!l&&!r)return null; // a command
      x=x.slice(l?1:0,r?-1:undefined);add(x,l,r);
    }
  }
  return texts;
}
const plainText=x=>x.replace(/\s+/g,' ').trim().toLowerCase();
// For an outline: text -> number of strokes written so far. null if two stages can't be told apart.
function stages(outline,word){
  const s=outline.split('/'),m=new Map([['',0]]);if(s.length<2)return null;
  for(let k=1;k<s.length;k++){
    const ts=partText(s.slice(0,k));if(!ts)return null;
    for(const t of ts.map(plainText)){if(t===plainText(word)||(m.has(t)&&m.get(t)!==k))return null;m.set(t,k)}
  }
  return m;
}
