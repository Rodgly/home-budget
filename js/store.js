'use strict';
/* ---------- the data store ----------
 Everything is a flat map of  path -> [time, value], for example
   "months/mt-2027-01/entries/e1" -> [1798609000000, {line:"groceries", amt:42.5, ...}]
 The newest time wins for each path, so copies from several devices always merge the same way.
 `all`  is everything this device knows. It lives in the browser's own storage (IndexedDB), so the app opens offline.
 `mine` is only what was changed on this device. sync.js writes it to data/devices/<this device>.json. */
const COLS=['books','plans','months','settings','wealth','loans'];
let all={},mine={},dev={id:'',name:''},last=0;
const okPath=p=>typeof p==='string'&&COLS.includes(p.split('/')[0])&&p.split('/').length>1&&!/(^|\/)(__proto__|constructor|prototype)(\/|$)/.test(p);
const newer=(a,b)=>!b||a[0]>b[0]||(a[0]===b[0]&&JSON.stringify(a[1])>JSON.stringify(b[1]));
/* An entry is saved whole; everything else is saved field by field. */
const whole=p=>{const s=p.split('/');return s[0]==='months'&&s[2]==='entries'&&s.length===4};
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
function flat(v,p,out={}){if(isObj(v)&&!whole(p)){for(const k in v)if(v[k]!==undefined)flat(v[k],p+'/'+k,out)}else out[p]=v;return out}
function merge(into,from){let n=0;for(const p in from){const c=from[p];if(okPath(p)&&Array.isArray(c)&&Number.isFinite(c[0])&&newer(c,into[p])){into[p]=[c[0],c[1]??null];last=Math.max(last,c[0]);n++}}return n}
/* Turns the flat map into the objects the screens read. A deleted parent hides anything older below it. */
function build(map){const out={};for(const c of COLS)out[c]={};const gone={};
 for(const p of Object.keys(map).sort()){const[t,v]=map[p],s=p.split('/');let o=out,q='',skip=false;
  for(let i=0;i<s.length-1;i++){q+=(i?'/':'')+s[i];if(gone[q]>=t){skip=true;break}if(!isObj(o[s[i]]))o[s[i]]={};o=o[s[i]]}
  if(skip)continue;if(v===null)gone[p]=t;o[s[s.length-1]]=v}
 return out}

/* ---------- IndexedDB ---------- */
let idb=null;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function openDb(){const r=indexedDB.open('home-budget',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');idb=await req(r)}
const kv={get:k=>req(idb.transaction('kv').objectStore('kv').get(k)),
 set:(k,v)=>new Promise((ok,no)=>{const t=idb.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>ok();t.onabort=t.onerror=()=>no(t.error)})};
/* Reads, merges and writes in one step, so two open windows cannot overwrite each other. */
function keepAll(chAll,chMine){return new Promise((ok,no)=>{const t=idb.transaction('kv','readwrite'),s=t.objectStore('kv');
 for(const[k,mem,ch]of[['all',all,chAll],['mine',mine,chMine]])if(ch){const g=s.get(k);g.onsuccess=()=>{const cur=g.result||{};merge(cur,ch);merge(mem,cur);s.put(cur,k)}}
 t.oncomplete=()=>ok();t.onabort=t.onerror=()=>no(t.error)})}

const chan='BroadcastChannel'in window?new BroadcastChannel('home-budget'):null;
if(chan)chan.onmessage=e=>{if(ready&&merge(all,e.data?.all||{}))refresh();if(e.data?.mine)merge(mine,e.data.mine)};
/* If the current month was showing it still is, even when the change moved the payday. */
function reload(){const at=thisM();D=build(all);if(at)[S.y,S.m]=cp()}
function refresh(){reload();render();if(dlg?.k==='line')$('dlg').innerHTML=DLG.line(dlg.a)}

/* Saves changes on this device first. The folder copy follows a moment later. */
async function commit(vals){const t=last=Math.max(Date.now(),last+1),ch={};for(const p in vals)ch[p]=[t,vals[p]];
 try{await keepAll(ch,ch)}catch(e){toast(e?.name==='QuotaExceededError'?'Not saved: this device is full.':'Not saved. Close other Home budget windows and try again.');throw e}
 chan?.postMessage({all:ch,mine:ch});refresh();syncSoon()}
/* Changes only the fields in `data`. `seed` fills in a document that does not exist yet. */
const put=(path,data,seed)=>{const[c,id]=path.split('/');return commit(flat(D[c]?.[id]?data:{...seed,...data},path))};
function patchEntries(b,list){/* list: [y,m,id,entry|null] */const v={};for(const[y,m,id,e]of list){const k='months/'+mk(b,y,m);Object.assign(v,{[k+'/book']:b,[k+'/year']:y,[k+'/month']:m+1,[`${k}/entries/${id}`]:e})}return commit(v)}
const ymOf=d=>[+d.slice(0,4),+d.slice(5,7)-1];
const pack=(changes,id=dev.id,name=dev.name)=>JSON.stringify({app:'home-budget',v:1,device:id,name,changes},null,1);
function unpack(text){const o=JSON.parse(text);if(o?.app!=='home-budget'||!isObj(o.changes))throw Error('not a Home budget file');return o.changes}

function toast(t,undo){clearTimeout(toastT);undoFn=undo||null;const el=$('toast');el.textContent=t+' ';if(undo){const b=document.createElement('button');b.textContent='Undo';b.dataset.a='undo';el.append(b)}
 (($('dlg').open&&$('dlg'))||document.body).append(el);el.hidden=false;toastT=setTimeout(()=>{el.hidden=true},undo?9000:4500)}
