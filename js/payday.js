'use strict';
/* ---------- budget months ----------
 A budget month is a calendar month, or runs from one payday to the day before the next. Only the grouping changes:
 entries keep their real date and stay stored under months/<book>-<calendar month>, so switching back needs no conversion.
 settings/main/pay: {on, day, dec (December's payday, 0 = same), moved:{'yyyy-mm':'yyyy-mm-dd'} (one month's own start), asked:{book:'yyyy-mm'}}
 A payday after the 15th pays for the month that follows it: 25 January starts February. */
const isoOf=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const isoAdd=(s,n)=>isoOf(new Date(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10)+n));
const daysTo=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const paySet=()=>{const p=D.settings.main?.pay;return p?.on&&p.day>=1?p:null};
/* Groups are worked out once for each version of the data. */
let grp={d:null};
const groups=()=>grp.d===D?grp:grp={d:D,start:new Map(),by:null};
/* The usual start: the payday, or the Friday before when it falls on a weekend. */
function usualStart(p,y,m){const c=ym(y,m)-(p.day>15?1:0),Y=Math.floor(c/12),M=c%12,d=new Date(Y,M,Math.min(M===11&&p.dec||p.day,new Date(Y,M+1,0).getDate())),w=d.getDay();d.setDate(d.getDate()-(w===6?1:w===0?2:0));return isoOf(d)}
function startOf(y,m){const k=ym(y,m);y=Math.floor(k/12);m=k%12;const p=paySet();if(!p)return`${y}-${p2(m+1)}-01`;
 const g=groups().start;if(!g.has(k)){const u=usualStart(p,y,m),v=p.moved?.[`${y}-${p2(m+1)}`];g.set(k,v&&Math.abs(daysTo(u,v))<=20?v:u)}return g.get(k)}
const endOf=(y,m)=>isoAdd(startOf(y,m+1),-1);
/* The budget month a date belongs to. A month total (yyyy-mm) stays in the month it names. */
function perOf(date){const[y,m]=ymOf(date);if(date.length<10||!paySet())return[y,m];let k=ym(y,m);if(startOf(y,m+1)<=date)k++;else if(startOf(y,m)>date)k--;return[Math.floor(k/12),k%12]}
const cp=()=>perOf(today());
/* A date inside a budget month, for ticks made ahead of time or afterwards. */
function dayIn(y,m){const f=`${y}-${p2(m+1)}-01`,[a,b]=perOf(f);return a===y&&b===m?f:startOf(y,m)}
/* Every entry, by budget and then by budget month. */
function byMonth(b){const g=groups();if(!g.by){g.by={};for(const k in D.months){const x=k.match(/^(.*)-(\d{4})-(\d\d)$/);if(!x)continue;for(const[id,e]of Object.entries(D.months[k]?.entries||{})){if(!e)continue;const[y,m]=paySet()&&e.date?.length===10?perOf(e.date):[+x[2],x[3]-1];((g.by[x[1]]??={})[ym(y,m)]??=[]).push({id,...e})}}}return g.by[b]||{}}
const allEnts=b=>Object.entries(byMonth(b)).sort((a,b)=>b[0]-a[0]).map(([k,E])=>({y:Math.floor(k/12),m:k%12,E}));
const dm=(s,y)=>`${+s.slice(8)} ${MN[+s.slice(5,7)-1].slice(0,3)}${y?' '+s.slice(0,4):''}`;
const span1=(y,m)=>paySet()?`${dm(startOf(y,m))} to ${dm(endOf(y,m))}`:'';
const spanY=y=>paySet()?`<p class="mute" style="text-align:center;margin-block:-8px 10px">${dm(startOf(y,0),1)} to ${dm(endOf(y,11),1)}</p>`:'';
const spanM=()=>paySet()?`<div style="text-align:center;margin-block:-12px 6px"><button class="lnk" style="margin:0;font-size:15px" data-a="start1" aria-label="${span1(S.y,S.m)}. Change when this month starts">${span1(S.y,S.m)}</button></div>`:'';
const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
const payWords=()=>{const p=paySet();return p?`On payday, the ${nth(p.day)}${p.dec&&p.dec!==p.day?`, or the ${nth(p.dec)} in December`:''}`:'On the 1st'};
/* Asked once per budget: money already inside last month's total may be the pay that started this month. */
function earlyPay(b){const p=paySet();if(!p||!thisM()||p.asked?.[b])return[];const k=ym(S.y,S.m)-1,now_=sums(b,S.y,S.m);return ents(b,Math.floor(k/12),k%12).filter(e=>{const L=line(b,e.line);return e.date.length===7&&L.sec==='income'&&!L.opening&&!(e.line in now_)&&plan(b,S.y,e.line,S.m)})}
function payTip(b){const E=earlyPay(b);if(!E.length)return'';const k=ym(S.y,S.m)-1,o=MN[k%12];return`<div class="tip"><h3>Did any of this arrive since ${dm(startOf(S.y,S.m))}?</h3><p style="margin-top:4px">It is in ${o}’s total. If it did, move it to ${MN[S.m]} so it is not counted twice.</p>${E.map(e=>`<div class="row first"><span class="t">${esc(nm(line(b,e.line)))}<small>${m2(+e.amt,cur(b))}</small></span><button class="btn2" data-a="paymove" data-id="${esc(e.id)}">Move</button></div>`).join('')}<button class="lnk" style="padding:0" data-a="payleave">Leave the rest in ${o}</button></div>`}
const savePay=v=>put('settings/main',{pay:v},{base:'EUR',rates:{},rules:{}});
/* What the form says now, so the example can follow it. */
function payForm(){const on=$('f-on').value==='1',i=s=>/^\d{1,2}$/.test(s)&&+s>=1&&+s<=31?+s:NaN,x=$('f-dec').value.trim();return{on,day:i($('f-day').value.trim()),dec:x?i(x):0}}
function payEcho(){const p=payForm();$('payopts').hidden=!p.on;document.querySelectorAll('[data-a=payon]').forEach(x=>{const on=(x.dataset.v==='1')===p.on;x.setAttribute('aria-pressed',on);x.style.borderColor=on?'var(--accent)':'transparent'});
 const[y,m]=cp(),k=ym(y,m)+1,Y=Math.floor(k/12),M=k%12,bad=isNaN(p.day)||isNaN(p.dec),n=ym(Y,M)+1;$('payeg').textContent=bad?'Enter a day from 1 to 31.':`${MN[M]} ${Y} would run from ${dm(usualStart(p,Y,M))} to ${dm(isoAdd(usualStart(p,Math.floor(n/12),n%12),-1))}.`}
Object.assign(DLG,{
 pay(){const p=D.settings.main?.pay||{},on=!!paySet();return head('When does your month start?')+`<form data-f="pay"><input type="hidden" id="f-on" value="${on?1:0}"><div class="stack" style="gap:8px">${[[0,'On the 1st','Ordinary calendar months'],[1,'On payday','From one payday to the day before the next']].map(([v,n,d])=>`<button type="button" class="card row first" style="margin:0;border:2px solid transparent" data-a="payon" data-v="${v}"><span class="t">${n}<small>${d}</small></span></button>`).join('')}</div>
  <div id="payopts" class="stack"><div class="two"><label>Payday<input id="f-day" inputmode="numeric" autocomplete="off" value="${p.day||25}"></label><label>In December<input id="f-dec" inputmode="numeric" autocomplete="off" placeholder="Same" value="${p.dec||''}"></label></div><p class="mute">On a weekend, it moves to the Friday before. To change one month, tap the dates under its name on Home.</p><p id="payeg" style="font-weight:600" role="status"></p></div>
  <div class="foot"><button class="btn wide">Save</button><p class="mute" style="text-align:center">Your entries keep their dates. You can switch back at any time.</p></div></form>`},
 start1(a){const{y,m}=a;return head(`When does ${MN[m]} start?`)+`<form data-f="start1"><label>First day of ${MN[m]} ${y}<input id="f-start" type="date" required value="${startOf(y,m)}"></label><p class="mute">${MN[(m+11)%12]} ends the day before. Usually this is ${dm(usualStart(paySet(),y,m))}.</p><div class="foot"><button class="btn wide">Save</button>${startOf(y,m)!==usualStart(paySet(),y,m)?'<button type="button" class="btn2 wide" data-a="startusual">Use the usual date</button>':''}</div></form>`}});
const saveStart=async(y,m,v)=>{const k=`${y}-${p2(m+1)}`,old=paySet().moved?.[k]||null;await savePay({moved:{[k]:v}});shut();toast('Saved',()=>savePay({moved:{[k]:old}}))};
Object.assign(ACT,{
 pay(){sheet('pay');payEcho()},payon(t){$('f-on').value=t.dataset.v;payEcho()},
 start1(){sheet('start1',{y:S.y,m:S.m})},startusual(){const{y,m}=dlg.a;return saveStart(y,m,null)},
 async paymove(t){const b=S.book,e=earlyPay(b).find(x=>x.id===t.dataset.id);if(!e)return;const{id,...o}=e,[y,m]=ymOf(o.date),to=[S.y,S.m],n={...o,date:`${S.y}-${p2(S.m+1)}`,src:'app'};
  await patchEntries(b,[[...to,id,n],[y,m,id,null]]);toast(`${nm(line(b,o.line))} moved to ${MN[to[1]]}`,()=>patchEntries(b,[[y,m,id,o],[...to,id,null]]))},
 async payleave(){const b=S.book;await savePay({asked:{[b]:`${S.y}-${p2(S.m+1)}`}});toast('Left as they are',()=>savePay({asked:{[b]:null}}))}});
Object.assign(FORM,{
 async pay(){const p=payForm(),q=D.settings.main?.pay||{},old={on:!!q.on,day:q.day||0,dec:q.dec||0};if(p.on&&(isNaN(p.day)||isNaN(p.dec)))return toast('Enter a day from 1 to 31');await savePay(p.on?p:{on:false});shut();toast(p.on?'Months now start on payday':'Months now start on the 1st',()=>savePay(old))},
 async start1(){const{y,m}=dlg.a,v=$('f-start').value,u=usualStart(paySet(),y,m);if(!/^\d{4}-\d\d-\d\d$/.test(v))return toast('Choose a date');if(Math.abs(daysTo(u,v))>20||v<=startOf(y,m-1)||v>=startOf(y,m+1))return toast(`Choose a date nearer to ${dm(u)}`);await saveStart(y,m,v===u?null:v)}});
document.addEventListener('input',e=>{if(dlg?.k==='pay'&&['f-day','f-dec'].includes(e.target.id))payEcho()});
