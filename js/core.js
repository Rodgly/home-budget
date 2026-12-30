'use strict';
const SEC=[['income','Money in'],['needs','Needs'],['wants','Wants'],['debt','Debt'],['fun','Guilt-free fun'],['short','Short-term goals'],['long','Long-term investment']];
const SN=Object.fromEntries(SEC);
const BUCK=[['essentials','Essentials',['needs','wants']],['debt','Debt',['debt']],['fun','Guilt-free fun',['fun']],['short','Short-term goals',['short']],['long','Long-term investment',['long']]];
const MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const VIEWS=['home','activity','plan','trends','goals','portfolio','mortgage','setup'];
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const now=()=>{const d=new Date();return{y:d.getFullYear(),m:d.getMonth(),d:d.getDate()}};
const p2=n=>String(n).padStart(2,'0');
const today=()=>{const n=now();return`${n.y}-${p2(n.m+1)}-${p2(n.d)}`};
const uid=()=>'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const r2=n=>Math.round((n+Number.EPSILON)*100)/100;
let ready=false;
/* Everything the screens read. store.js fills it. */
let D={books:{},plans:{},months:{},settings:{},wealth:{},loans:{}};
let S={view:'home',book:'',y:now().y,m:now().m,q:'',bar:null,open:{}};
let dlg=null,imp=null,undoFn=null,toastT;
try{S.book=JSON.parse(localStorage.getItem('hb-ui')||'{}').book||''}catch{}
const keep=()=>{try{localStorage.setItem('hb-ui',JSON.stringify({book:S.book}))}catch{}};

/* ---------- sums ---------- */
const books=()=>Object.entries(D.books).filter(([,b])=>!b.hidden).sort((a,b)=>(a[1].order||0)-(b[1].order||0));
const book=()=>D.books[S.book];
const lines=b=>Object.entries(D.books[b]?.lines||{}).filter(([,l])=>l).sort((a,b)=>(a[1].order||0)-(b[1].order||0));
const line=(b,l)=>D.books[b]?.lines?.[l]||{name:'Unknown line',sec:'needs',group:'Other'};
const mk=(b,y,m)=>`${b}-${y}-${p2(m+1)}`;
/* mk names where entries are stored, by the calendar month of their date. ents reads them by budget month (payday.js). */
const ents=(b,y,m)=>byMonth(b)[ym(y,m)]||[];
const cur=b=>D.books[b]?.currency||base();
const base=()=>D.settings.main?.base||'EUR';
const rate=c=>c===base()?1:(+D.settings.main?.rates?.[c]||1);
const ym=(y,m)=>y*12+m;
const tense=(y,m)=>Math.sign(ym(y,m)-ym(...cp()));
function sums(b,y,m){const o={};for(const e of ents(b,y,m))o[e.line]=(o[e.line]||0)+(+e.amt||0);return o}
/* Balances run on from month to month. The "last year balance" line in January is the opening balance, never part of the month's own result. */
const isOpen=(b,l,m)=>m===0&&!!line(b,l).opening;
const hasYear=(b,y)=>MN.some((_,m)=>ents(b,y,m).length);
function flow(b,o,m){const t={in:0,out:0};for(const l in o)if(!isOpen(b,l,m))t[line(b,l).sec==='income'?'in':'out']+=o[l];t.net=r2(t.in-t.out);return t}
const flowEnd=(b,y,m)=>flow(b,tense(y,m)<0?sums(b,y,m):best(b,y,m),m);
/* January opens with the recorded balance, or else with how December closed, or else with the plan. */
function openBal(b,y,m){if(m)return closeBal(b,y,m-1);const L=lines(b).filter(([l])=>isOpen(b,l,0)).map(([l])=>l),s=sums(b,y,0),got=L.filter(l=>l in s);if(got.length)return r2(got.reduce((t,l)=>t+s[l],0));
 return hasYear(b,y-1)||(tense(y-1,11)>=0&&hasPlan(b,y-1))?closeBal(b,y-1,11):r2(L.reduce((t,l)=>t+plan(b,y,l,0),0))}
function closeBal(b,y,m){let t=openBal(b,y,0);for(let i=0;i<=m;i++)t+=flowEnd(b,y,i).net;return r2(t)}
const closing=(b,y)=>hasYear(b,y)?closeBal(b,y,11):null;
/* The opening balance follows last year's real result once that year is over, as the spreadsheet link did. */
function plan(b,y,l,m){if(m===0&&line(b,l).opening&&y-1<cp()[0]){const c=closing(b,y-1);if(c!==null)return c}return +(D.plans[`${b}-${y}`]?.cells?.[l]?.[m])||0}
const hasPlan=(b,y)=>Object.values(D.plans[`${b}-${y}`]?.cells||{}).some(a=>a&&a.some(Boolean));
function best(b,y,m){const s=sums(b,y,m),t=tense(y,m),o={};const empty=!Object.keys(s).length;
 for(const[l]of lines(b)){o[l]=t<0&&!empty?(s[l]??(isOpen(b,l,m)?plan(b,y,l,m):0)):(l in s?(kind(line(b,l))==='day'?Math.max(s[l],plan(b,y,l,m)):s[l]):plan(b,y,l,m))}return o}
function tot(b,o,skip){const t={in:0,out:0};for(const[s]of SEC)t[s]=0;for(const l in o){const L=line(b,l);if(skip&&L.transfer)continue;t[L.sec]+=o[l];t[L.sec==='income'?'in':'out']+=o[l]}t.net=t.in-t.out;t.essentials=t.needs+t.wants;return t}
const planned=(b,y,m)=>{const o={};for(const[l]of lines(b)){const p=plan(b,y,l,m);if(p)o[l]=p}return o};
const add=(a,b,f=1)=>{for(const k in b)a[k]=(a[k]||0)+b[k]*f;return a};
const sel=()=>S.book==='*'?books().map(([id])=>[id,rate(cur(id))]):[[S.book,1]];
const unit=()=>S.book==='*'?base():cur(S.book);
function T(fn,y,m){const t={};for(const[b,f]of sel())add(t,tot(b,fn(b,y,m),S.book==='*'),f);return t}
const living=t=>t.needs+t.wants+t.fun;
const money=(n,c=unit(),d=0)=>{n=Math.abs(n)<.005?0:n;try{return new Intl.NumberFormat('en-GB',{style:'currency',currency:c,minimumFractionDigits:d,maximumFractionDigits:d}).format(n)}catch{return c+' '+n.toFixed(d)}};
const m2=(n,c)=>money(n,c,Number.isInteger(r2(n))?0:2);
const cls=n=>n<-.005?'neg':'';

/* ---------- words, icons and kinds ----------
 Every line is one of four kinds, so the app can ask for one simple action:
 in = tick when it arrives, bill = tick when paid, day = add as you spend, save = tick when moved. */
const ico=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||IC.tag}</svg>`;
const KIND={in:'Money coming in',day:'Everyday spending',bill:'Bills',save:'Savings and investing'};
const DAYRE=/grocer|nights|gift|hobb|shopping|holiday|clothes|fuel|bolt|transport|flights|accommodation|giving|^other|medical|dental|optician|expenses|ticket|debit card|chiroprac/i;
const kind=L=>L.sec==='income'?'in':L.sec==='short'||L.sec==='long'?'save':L.kind||(L.transfer?'bill':L.sec==='fun'||(L.sec!=='debt'&&DAYRE.test(L.name))?'day':'bill');
const ICON=[[/grocer/i,'cart'],[/nights|dining|restaurant/i,'food'],[/fuel/i,'fuel'],[/bolt|transport|car/i,'car'],[/debit card|credit card|flex/i,'card'],[/electric/i,'bolt'],[/gas\b/i,'flame'],[/water/i,'water'],[/internet/i,'wifi'],[/phone/i,'phone'],[/insurance|life star|critical/i,'shield'],[/clothes/i,'shirt'],[/holiday/i,'palm'],[/flight|travel/i,'plane'],[/gift/i,'gift'],[/giving/i,'hand'],[/shopping/i,'bag'],[/hobb/i,'game'],[/gym/i,'gym'],[/counsel|medical|dental|chiro|wellbeing/i,'heart'],[/vision|optician/i,'eye'],[/spotify/i,'music'],[/netflix|iptv|prime/i,'tv'],[/claude|chatgpt|gramm|apple|subs|ads/i,'app'],[/mortgage|rent|home loan/i,'house'],[/service|repair|safety|keeper/i,'tool'],[/tax/i,'receipt'],[/transfer/i,'swap'],[/ticket/i,'ticket'],[/crypto|bitcoin/i,'bitcoin'],[/main income|expenses|business/i,'brief'],[/balance/i,'cal'],[/bank|bov|loan|debt/i,'bank'],[/emergency|fund|reserve|savings|pension|sinking|goal/i,'pig']];
const iconOf=L=>(ICON.find(([r])=>r.test(L.name))||[])[1]||({in:'cash',save:'grow',day:'tag',bill:'receipt'})[kind(L)];
const dot=L=>`<span class="dot k-${kind(L)}">${ico(iconOf(L))}</span>`;
const nm=L=>/^other$/i.test(L.name)?(L.sec==='income'?'Other income':'Other: '+L.group):L.name;
const bn=()=>S.book==='*'?'':book().name;
const thisM=()=>tense(S.y,S.m)===0;
const dayw=(a,p)=>a>p+.5?`<span class="bad">${money(a-p)} over</span>`:`${money(p-a)} left`;
const pbar=(a,p,c='')=>`<div class="bar ${c}${a>p+.5?' over':''}"><i style="width:${p>0?Math.max(0,Math.min(100,a/p*100)):a>0?100:0}%"></i></div>`;
const stepper=(t,k,sub='')=>`<div class="step"><button class="ic" data-a="${k}" data-d="-1" aria-label="Previous">${ico('back')}</button><h2>${t}</h2><button class="ic" data-a="${k}" data-d="1" aria-label="Next">${ico('next')}</button></div>${sub}`;

