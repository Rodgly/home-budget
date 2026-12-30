'use strict';
/* ---------- targets, month by month ----------
 books/<id>/targets: {essentials, debt, fun, short, long} in % of the month's income. A budget without targets shows no split card.
 Debt that is not needed for debt goes to the emergency fund, and once that is full, to long-term investment.
 The emergency fund is the Portfolio goal with "emergency" in its name. Lines with "emergency" in their name or group pay into it.
 A short-term goal is an ordinary "short" line with goal:{target, by:'yyyy-mm', had (saved before it was added)}. Money moved to the line counts towards it. */
const EMERG=/emergency/i;
const isEf=L=>L.sec==='short'&&EMERG.test(L.name+' '+L.group);
/* Money taken back out of savings is not income. */
const isBack=L=>L.sec==='income'&&/^from\s|emergency/i.test(L.name);
const aims=b=>{const t=D.books[b]?.targets||{};return Object.values(t).some(Boolean)?t:null};
const sumOf=(b,o,f)=>Object.keys(o).reduce((t,l)=>f(line(b,l),l)?t+o[l]:t,0);
const efIn=(b,o)=>sumOf(b,o,isEf)-sumOf(b,o,L=>L.sec==='income'&&EMERG.test(L.name));
const efGoal=()=>byOrder(W().goals).find(([,g])=>EMERG.test(g.name)&&W().accounts?.[g.acct]);
/* What the emergency fund holds when a month starts: its last known balance, less or plus what moves between then and now. Kept for each version of the data. */
let efs={d:null};
function efAt(b,k){const G=efGoal();if(!G)return null;if(efs.d!==D)efs={d:D,m:new Map()};const id=b+'/'+k;if(efs.m.has(id))return efs.m.get(id);
 const a=W().accounts[G[1].acct],B=ym(...perOf(a.date||today())),at=n=>[b,Math.floor(n/12),n%12];
 const known=()=>{const o={};for(const e of ents(...at(B)))if(e.date.length===7||e.date<=a.date)o[e.line]=(o[e.line]||0)+(+e.amt||0);return efIn(b,o)};
 let v;if(k===B)v=(+a.amt||0)*rate(a.cur)/rate(cur(b))-known();else if(k<B){v=efAt(b,B);for(let n=k;n<B;n++)v-=efIn(b,sums(...at(n)))}
 else{v=efAt(b,B);for(let n=B;n<k;n++)v+=efIn(b,best(...at(n)))}
 efs.m.set(id,v);return v}
const efRoom=(b,y,m)=>{const v=efAt(b,ym(y,m));return v===null?Infinity:Math.max(0,efGoal()[1].target*rate(W().accounts[efGoal()[1].acct].cur)/rate(cur(b))-v)};
/* One month: what came in, and target and amount for each part. `o` is what to count, `x` what the month is expected to be. */
function monthSplit(b,y,m,o,x=o){const t=aims(b),inc=sumOf(b,x,(L,l)=>L.sec==='income'&&!isOpen(b,l,m)&&!isBack(L)),part=k=>Math.max(0,inc)*(t?.[k]||0)/100,out=(...s)=>sumOf(b,o,L=>s.includes(L.sec)&&!isEf(L));
 const pool=part('debt'),debt=Math.min(pool,Math.max(0,sumOf(b,x,L=>L.sec==='debt'))),ef=Math.min(pool-debt,efRoom(b,y,m)),more=pool-debt-ef;
 return{inc,more,a:{essentials:out('needs','wants'),fun:out('fun'),debt:out('debt'),ef:sumOf(b,o,isEf),short:out('short'),long:out('long')},t:{essentials:part('essentials'),fun:part('fun'),debt,ef,short:part('short'),long:part('long')+more}}}
const homeSplit=(b,y,m)=>{const ts=tense(y,m);return monthSplit(b,y,m,ts>0?best(b,y,m):sums(b,y,m),ts<0?sums(b,y,m):best(b,y,m))};
function yearSplit(b,y,fn){const r={inc:0,more:0,a:{},t:{}};for(let m=0;m<12;m++){const s=monthSplit(b,y,m,fn(b,y,m));r.inc+=s.inc;r.more+=s.more;add(r.a,s.a);add(r.t,s.t)}return r}
const PART=[['essentials','Essentials',1],['fun','Guilt-free fun',1],['debt','Debt'],['ef','Emergency fund'],['short','Short-term goals'],['long','Long-term investment']];
/* ts: -1 past, 0 this month, 1 planned */
function splitRows(b,s,ts){const c=cur(b),x=n=>money(Math.abs(n),c);return PART.filter(([k])=>!['debt','ef'].includes(k)||s.a[k]>.5||s.t[k]>.5).map(([k,n,cap])=>{const a=s.a[k],t=s.t[k],d=a-t,top=Math.max(a,t,1),over=cap&&d>.5;
  const w=Math.abs(d)<=.5?'on target':cap?(over?`<span class="bad">${x(d)} over</span>`:x(d)+(ts<0?' not used':ts?' to spare':' left')):d>0?x(d)+' more than target':x(d)+(ts<0?' short':ts?' still to plan':' to go');
  const why=k==='ef'&&t>.5?(s.t.debt>.5?'The rest of your debt share':'Your debt share, as there is no debt'):k==='long'&&s.more>.5?`Includes ${x(s.more)} of your debt share, as your emergency fund is full`:'';
  return`<div style="margin-top:14px"><div class="ch" style="margin:0"><b>${n}${s.inc>0&&t>.5?`, ${Math.round(t/s.inc*100)}%`:''}</b><b>${money(a,c)}</b></div><div class="aim"><div class="bar${over?' over':''}"><i style="width:${Math.max(0,a/top*100)}%"></i></div>${t>.5?`<u style="left:${Math.min(99,t/top*100)}%"></u>`:''}</div><small>${t>.5?`${cap?'up to':'at least'} ${money(t,c)} · ${w}`:'No target'}${why?`<br>${why}`:''}</small></div>`}).join('')}
const aimsBtn='<button class="lnk" style="margin-top:8px;padding:0" data-a="targets">Change my targets</button>';
function splitCard(b,y,m){if(!aims(b))return'';const s=homeSplit(b,y,m),ts=tense(y,m),c=cur(b),i=money(s.inc,c);if(s.inc<.5)return'';
 return`<section class="card" id="split"><h2>How ${MN[m]}’s money ${ts<0?'was':'is'} split</h2><p class="mute">${ts<0?`From the ${i} that came in.`:ts?`Planned, from ${i} coming in.`:`So far, from ${i} expected this month.`} The black mark is your target.</p>${splitRows(b,s,ts)}<div style="display:flex;flex-wrap:wrap;gap:0 20px">${aimsBtn}${ts>=0?`<button class="lnk" style="margin-top:8px;padding:0" data-a="tab" data-v="goals">${goals(b).length?'See my goals':'Add a goal to save for'}</button>`:''}</div></section>`}

/* ---------- short-term goals ---------- */
const goals=b=>lines(b).filter(([,L])=>L.sec==='short'&&!L.retired&&L.goal?.target>0);
const savedFor=(b,l)=>r2((+line(b,l).goal?.had||0)+allEnts(b).reduce((t,M)=>t+M.E.reduce((s,e)=>s+(e.line===l?+e.amt||0:0),0),0));
/* The first month from now on that has a plan and where nothing was moved yet. */
function planFrom(b,l){const k0=ym(...cp());for(let k=k0;k<k0+24;k++){const y=Math.floor(k/12);if(hasPlan(b,y)&&!(l&&l in sums(b,y,k%12)))return k}return null}
function goalWords(b,l,L,share,n){const c=cur(b),left=r2(L.goal.target-savedFor(b,l)),k0=ym(...cp())+(l in sums(b,...cp())?1:0);if(left<=0)return'Reached';
 if(L.goal.by){const[y,m]=ymOf(L.goal.by),k=ym(y,m)-k0+1;return k<1?`Was due by ${MN[m]} ${y}`:`${money(Math.ceil(left/k),c)} a month to reach it by ${MN[m]} ${y}`}
 const p=share/n;if(!(p>.5))return'';const k=Math.ceil(left/p);return`${money(p,c)} a month reaches it in ${k} month${k>1?'s':''}`}
function vGoals(){const b=S.book,{y,m}=S;let o=stepper(`${MN[m]} ${y}`,'mon',spanM());
 if(b==='*')return o+`<div class="tip"><h3>Which goals?</h3><p style="margin-block:4px 12px">Each budget has its own goals.</p><div class="chips">${books().map(([i,B])=>`<button class="btn" data-a="pick" data-b="${esc(i)}">${esc(B.name)}</button>`).join('')}</div></div>`;
 const c=cur(b),s=aims(b)&&homeSplit(b,y,m),G=goals(b),open=G.filter(([l,L])=>savedFor(b,l)<L.goal.target),ts=tense(y,m),share=s?s.t.short:0;
 if(share>.5)o+=`<section class="hero"><div class="lab">To save for goals in ${MN[m]}</div><div class="big">${money(share,c)}</div><div class="sub">${aims(b).short}% of the ${money(s.inc,c)} ${ts<0?'that came in':'coming in'}${s.a.short>.5?`. ${money(s.a.short,c)} ${ts>0?'planned':'moved'}${ts?'':' so far'}`:''}.</div></section>`;
 const k0=ym(...cp()),need=open.reduce((t,[l,L])=>{if(!L.goal.by)return t;const k=ym(...ymOf(L.goal.by))-k0+1-(l in sums(b,...cp())?1:0);return k<1?t:t+(L.goal.target-savedFor(b,l))/k},0);
 if(share>.5&&ts>=0&&need>share+1)o+=`<div class="tip">Your goals with a date need ${money(need,c)} a month. That is ${money(need-share,c)} more than your target for ${MN[m]}.</div>`;
 o+=G.length?`<section class="card"><div class="ch"><h2>Saving up for</h2><button class="lnk" data-a="sgoal">Add</button></div>${G.map(([l,L])=>{const v=savedFor(b,l),w=goalWords(b,l,L,share,open.length);return`<button class="row" data-a="sgoal" data-l="${esc(l)}"><span class="t">${esc(L.name)}${pbar(Math.min(v,L.goal.target),L.goal.target)}${w?`<small>${w}</small>`:''}</span><span class="a">${money(v,c)}<small>of ${money(L.goal.target,c)}</small></span></button>`}).join('')}</section>`
  :`<div class="tip"><h3>What are you saving up for?</h3><p style="margin-block:4px 12px">For example, a holiday or a car. Give it a name and an amount.</p><button class="btn" data-a="sgoal">Add a goal</button></div>`;
 const E=efGoal();if(E){const[i,g]=E,a=W().accounts[g.acct],v=+a.amt||0,full=v>=g.target;o+=`<section class="card"><h2>Emergency fund</h2><button class="row first" data-a="goal" data-i="${esc(i)}"><span class="t">${esc(a.name)}${pbar(Math.min(v,g.target),g.target)}<small>Balance from ${dlabel(a.date)}</small></span><span class="a">${money(v,a.cur)}<small>of ${money(g.target,a.cur)}</small></span></button>${aims(b)?.debt?`<p class="mute">${full?`It is full, so your ${aims(b).debt}% for debt goes to investments when there is no debt.`:`Your ${aims(b).debt}% for debt goes here when there is no debt. Once this is full, it goes to your investments.`}</p>`:''}</section>`}
 return o}
Object.assign(DLG,{sgoal(a){const L=a.l?line(a.b,a.l):{},g=L.goal||{},k=planFrom(a.b,a.l),p=k===null?0:plan(a.b,Math.floor(k/12),a.l,k%12);
 return head(a.l?esc(L.name):'Add a goal')+`<form data-f="sgoal">${fld('name','What are you saving for?',L.name,'required placeholder="For example, a holiday"')}${fld('target','How much do you need?',g.target)}${fld('by','By when? (optional)',g.by,'type="month"')}${fld('had','Already saved (optional)',g.had||'')}${k===null?'':`${fld('each','Save each month (optional)',p||'')}<p class="mute">From ${MN[k%12]}, until you reach it. It goes into your plan, so you can tick it off on Home.</p>`}
  <div class="foot"><button class="btn wide">Save</button>${a.l?'<button type="button" class="btn2 wide" data-a="sgadd">Add money to it</button><button type="button" class="btn2 wide" data-a="sgdone">Finish or remove this goal</button>':''}</div></form>`}});
Object.assign(ACT,{
 sgoal(t){sheet('sgoal',{b:S.book,l:t.dataset.l})},sgadd(){const{b,l}=dlg.a;sheet('entry',{b,l})},
 /* The line stays, hidden, so past amounts are kept. Amounts planned from now on are taken out. */
 async sgdone(){const{b,l}=dlg.a,[now_,was]=planGoal(b,l,0,0);await commit({[`books/${b}/lines/${l}/retired`]:true,...now_});shut();toast('Goal removed. Past amounts are kept.',()=>commit({[`books/${b}/lines/${l}/retired`]:false,...was}))}});
/* Spreads what is left over the planned months ahead. Returns the new plan cells and the old ones. */
function planGoal(b,l,each,left){const k0=planFrom(b,l),out={},was={};if(k0===null)return[out,was];for(let y=Math.floor(k0/12),k=k0;hasPlan(b,y);y++){const old=D.plans[`${b}-${y}`].cells[l],v=[...(old||Array(12).fill(0))];for(;k<(y+1)*12;k++){v[k%12]=r2(Math.max(0,Math.min(each,left)));left-=v[k%12]}if(old||v.some(Boolean)){const p=`plans/${b}-${y}/cells/${l}`;out[p]=v;was[p]=old||null}}return[out,was]}
FORM.sgoal=async()=>{const{b,l}=dlg.a,o=l&&line(b,l),v=i=>{const s=$('f-'+i)?.value.trim();return s?calc(s):0},name=$('f-name').value.trim(),target=v('target'),had=v('had'),each=v('each'),by=$('f-by').value;
 if(!name||!(target>0))return toast('Enter a name and an amount');if(!(had>=0)||!(each>=0))return toast('One amount is not a number');if(by&&!/^\d{4}-\d\d$/.test(by))return toast('Choose a month');
 const id=l||slug(name),p=`books/${b}/lines/${id}`,was={},ch=flat({name,goal:{target,by,had}},p);if(!l)Object.assign(ch,flat({sec:'short',group:'Goals',order:lines(b).reduce((t,[,x])=>x.sec==='short'?Math.max(t,x.order||0):t,0)+1},p));
 const E=$('f-each');if(E&&(E.value!==E.defaultValue||(each&&(target!==o?.goal?.target||had!==(o?.goal?.had||0))))){const[n,w]=planGoal(b,id,each,target-had-(l?savedFor(b,l)-(+o.goal?.had||0):0));Object.assign(ch,n);Object.assign(was,w)}
 Object.assign(was,l?flat({name:o.name,goal:{target:o.goal.target,by:o.goal.by||'',had:o.goal.had||0}},p):{[p]:null});await commit(ch);shut();toast('Saved',()=>commit(was))};
