'use strict';
/* ---------- actions ---------- */
const slug=s=>(s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,24)||'item')+'-'+Math.random().toString(36).slice(2,6);
const DONE={in:'received',bill:'paid',save:'moved'};
async function tick(ls,b=S.book,y=S.y,m=S.m){if(!ls.length)return;const d=tense(y,m)===0?today():dayIn(y,m),[Y,M]=ymOf(d),ch=ls.map(l=>[Y,M,uid(),{line:l,amt:plan(b,y,l,m),date:d,note:'',src:'plan'}]);await patchEntries(b,ch);const k=DONE[kind(line(b,ls[0]))]||'added';toast(ls.length===1?`${nm(line(b,ls[0]))} ${k}`:`${ls.length} ${k}`,()=>patchEntries(b,ch.map(c=>[Y,M,c[2],null])))}
const setv=(i,v)=>{$(i).value=v;sync()};
const ACT={
 pick(t){S.book=t.dataset.b;S.bar=null;keep();render()},
 tab(t){location.hash=t.dataset.v},
 mon(t){const k=ym(S.y,S.m)+ +t.dataset.d;S.y=Math.floor(k/12);S.m=k%12;S.bar=null;render()},
 yr(t){S.y+=+t.dataset.d;S.bar=null;render()},
 bar(t){S.bar=+t.dataset.m;render()},
 add(){if(!books().length)return;sheet('entry',{b:S.book==='*'?books()[0][0]:S.book})},
 line(t){sheet('line',{b:S.book,l:t.dataset.l,y:S.y,m:S.m})},
 addline(){const a=dlg.a;sheet('entry',{b:a.b,l:a.l})},
 async tick1(){const a=dlg.a;await tick([a.l],a.b,a.y,a.m);shut()},
 pline(t){sheet('pline',{b:S.book,l:t.dataset.l,y:S.y})},pline2(){const a=dlg.a;sheet('pline',{b:a.b,l:a.l,y:a.y})},
 mode(t){if(t.dataset.v==='many'&&$('f-amt').value&&!MN.some((_,i)=>$('f-m'+i).value))MN.forEach((_,i)=>$('f-m'+i).value=$('f-amt').value);setv('f-mode',t.dataset.v)},
 edit(t){sheet('entry',{b:t.dataset.b,id:t.dataset.id,y:+t.dataset.y,m:+t.dataset.m})},
 etype(t){$('f-line').value='';$('f-more').value='';setv('f-type',t.dataset.v)},ebook(t){$('f-line').value='';$('f-more').value='';setv('f-book',t.dataset.v)},
 eline1(t){$('f-more').value='';setv('f-line',t.dataset.v)},emore(){setv('f-more','1')},
 edate(t){const v=t.dataset.v,i=$('f-date');i.hidden=!!v;if(v)i.value=v;else if([today(),isoAgo(1)].includes(i.value))i.value=isoAgo(2);sync();if(!v)i.focus()},
 kind(t){$('f-kind').value=t.dataset.v;$('f-sec').value='';document.querySelectorAll('#kinds button').forEach(x=>{const on=x===t;x.setAttribute('aria-pressed',on);x.style.borderColor=on?'var(--accent)':'transparent'})},
 async del(){const{b,id,y,m}=dlg.a,e=D.months[mk(b,y,m)].entries[id];await patchEntries(b,[[y,m,id,null]]);shut();toast('Deleted',()=>patchEntries(b,[[y,m,id,{...e}]]))},
 tick(t){return tick([t.dataset.l])},
 async untick(t){const b=S.book,{y,m}=S,l=t.dataset.l,E=ents(b,y,m).filter(e=>e.line===l);if(E.length!==1||E[0].src!=='plan')return sheet('line',{b,l,y,m});const{id,...e}=E[0],[Y,M]=ymOf(e.date);await patchEntries(b,[[Y,M,id,null]]);toast(`${nm(line(b,l))} unticked`,()=>patchEntries(b,[[Y,M,id,e]]))},
 tickall(t){return tick(monthInfo(S.book,S.y,S.m).I[t.dataset.k].filter(r=>!r.has).map(r=>r.l))},
 targets(){sheet('targets',{b:S.book})},
 async copyplan(){const b=S.book,y=S.y,P=D.plans[`${b}-${y-1}`],cells={};for(const l in P.cells){if(!P.cells[l]||line(b,l).opening||line(b,l).retired)continue;cells[l]=[...P.cells[l]]}await put(`plans/${b}-${y}`,{cells},{book:b,year:y});toast(`${y} plan ready`)},
 newline(){sheet('eline',{b:S.book})},eline(t){sheet('eline',{b:S.book,l:t.dataset.l})},
 async hide(){const{b,l}=dlg.a,r=!line(b,l).retired;await put('books/'+b,{lines:{[l]:{retired:r}}});shut();toast(r?'Hidden. Past amounts are kept.':'Back in your categories',()=>put('books/'+b,{lines:{[l]:{retired:!r}}}))},
 newbook(){sheet('book')},book(t){sheet('book',{b:t.dataset.b})},rate(t){sheet('rate',{c:t.dataset.c})},
 import(){imp=null;sheet('import')},impback(){imp=null;sheet('import')},doimport:doImport,
 async undo(){const f=undoFn;$('toast').hidden=true;undoFn=null;if(f){await f();toast('Undone')}},
 close:shut};
let busy=false;
document.addEventListener('click',async e=>{const t=e.target.closest('[data-a]');if(!t||busy)return;const r=ACT[t.dataset.a]?.(t);if(r?.then){busy=true;try{await r}catch{}busy=false}});
const FORM={
 async entry(){const a=dlg.a,b=a.id?a.b:$('f-book').value,amt=calc($('f-amt').value),l=$('f-line').value,date=$('f-date').value,note=$('f-note').value.trim();
  if(!amt){toast('Enter an amount first');$('f-amt').focus();return}if(!l||!D.books[b].lines[l])return toast('Choose a category');if(!/^\d{4}-\d\d/.test(date))return toast('Choose a date');const[y,m]=ymOf(date);
  if(a.id){const old=D.months[mk(b,a.y,a.m)].entries[a.id],e={...old,line:l,amt,date,note,...(old.src==='plan'&&amt!==old.amt?{src:'app'}:{})};await patchEntries(b,[[y,m,a.id,e]]);if(y!==a.y||m!==a.m)await patchEntries(b,[[a.y,a.m,a.id,null]]);shut();toast('Saved',async()=>{await patchEntries(b,[[a.y,a.m,a.id,{...old}]]);if(y!==a.y||m!==a.m)await patchEntries(b,[[y,m,a.id,null]])});return}
  const id=uid();await patchEntries(b,[[y,m,id,{line:l,amt,date,note,src:'app'}]]);shut();toast(`${m2(amt,cur(b))} saved to ${nm(line(b,l))}${ym(...perOf(date))===ym(S.y,S.m)?'':', '+MN[perOf(date)[1]]}`,()=>patchEntries(b,[[y,m,id,null]]))},
 async pline(){const{b,l,y}=dlg.a,one=$('f-mode').value==='one',x=one?($('f-amt').value.trim()?calc($('f-amt').value):0):0,v=MN.map((_,i)=>{if(one)return x;const s=$('f-m'+i).value.trim();return s?calc(s):0});if(v.some(isNaN))return toast('One amount is not a number');const P=D.plans[`${b}-${y}`],old=[...(P?.cells?.[l]||Array(12).fill(0))],on=P?.notes?.[l]||'';await put(`plans/${b}-${y}`,{cells:{[l]:v},notes:{[l]:$('f-note').value.trim()}},{book:b,year:y});shut();toast('Plan saved',()=>put(`plans/${b}-${y}`,{cells:{[l]:old},notes:{[l]:on}}))},
 async targets(){const t={};let s=0;for(const[k]of BUCK){t[k]=num($('f-'+k).value)||0;s+=t[k]}if(s&&Math.abs(s-100)>.01)return toast(`This adds up to ${r2(s)}%. Make it 100%.`);await put('books/'+dlg.a.b,{targets:t});shut();toast('Saved')},
 async eline(){const{b,l}=dlg.a,o=l&&line(b,l),k=$('f-kind').value,name=$('f-name').value.trim();if(!name)return toast('Give it a name');
  let sec=$('f-sec').value;const fits=s=>SN[s]&&(k==='in'?s==='income':k==='save'?s==='short'||s==='long':!['income','short','long'].includes(s));if(!fits(sec))sec=k==='in'?'income':k==='save'?'long':k==='day'?'fun':'needs';
  const group=$('f-group').value.trim()||lines(b).find(([,x])=>x.sec===sec)?.[1].group||SN[sec],d={name,sec,group,transfer:$('f-tr').checked,...(k==='day'||k==='bill'?{kind:k}:{})};
  if(!o||o.sec!==sec||o.group!==group){const all=lines(b).filter(([x])=>x!==l),g=all.filter(([,x])=>x.sec===sec&&x.group===group),mx=all.reduce((a,[,x])=>Math.max(a,x.order||0),0);if(g.length){const last=g[g.length-1][1].order,nx=all.map(([,x])=>x.order).filter(v=>v>last).sort((a,b)=>a-b)[0]??last+10;d.order=(last+nx)/2}else d.order=mx+10}
  await put('books/'+b,{lines:{[l||slug(name)]:d}});shut();toast('Saved')},
 async book(){const name=$('f-name').value.trim(),c=$('f-cur').value.trim().toUpperCase(),b=dlg.a.b;if(!name||!/^[A-Z]{3}$/.test(c))return toast('Enter a name and a three-letter currency');if(b){await put('books/'+b,{name,currency:c})}else{const from=$('f-copy').value;let L={};if(from){for(const[l,x]of lines(from))if(!x.retired)L[l]={...x}}else[['income','Money in','Main income'],['income','Money in','Last year balance'],['needs','Home','Rent or mortgage'],['needs','Home','Groceries'],['needs','Home','Electric'],['needs','Everything else','Transport'],['wants','Subscriptions','Subscriptions'],['debt','Debt','Loan repayment'],['fun','Rewards','Nights out'],['fun','Rewards','Holiday'],['short','Goals','Emergency fund'],['long','Investments','Index fund']].forEach(([sec,group,n],i)=>L['l'+i]={name:n,sec,group,order:i*10,...(i===1?{opening:true}:{})});
  const id=slug(name);await put('books/'+id,{name,currency:c,order:Object.keys(D.books).length+1,targets:{...(D.books[from]?.targets||{})},lines:L});S.book=id;keep()}const need=c!==base()&&!D.settings.main?.rates?.[c];shut();render();if(need)sheet('rate',{c});else toast('Saved')},
 async rate(){const v=num($('f-rate').value);if(!(v>0))return toast('Enter a rate above zero');await put('settings/main',{rates:{[dlg.a.c]:v}},{base:'EUR',rules:{}});shut();toast('Saved')},
 async read(){const b=$('f-book').value,f=$('f-file').files[0],t=f?await f.text():$('f-paste').value;if(f&&/^PK/.test(t))return toast('That is an Excel file. Save it as CSV first.');if(!t.trim())return toast('Choose a file first');startImport(t,b)}
};
document.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;try{await FORM[e.target.dataset.f]?.()}catch{}busy=false});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='q'){S.q=t.value;$('st').hidden=!!S.q;$('list').innerHTML=entList()}else if(t.id==='f-find'){const q=t.value.toLowerCase();document.querySelectorAll('#alltiles .tile').forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(q));document.querySelectorAll('#alltiles .gh').forEach(g=>g.hidden=![...g.nextElementSibling.children].some(x=>!x.hidden))}else if(t.id==='f-amt'||t.dataset.pct!==undefined||t.id==='f-date')sync()});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;
 if(d.col){imp.cols[d.col]=+t.value;readRows();sheet('import')}
 else if(d.ion){imp.rows[d.ion].on=t.checked;$('ic').textContent=impCount()}
 else if(d.il){const r=imp.rows[d.il];r.line=t.value;const k=rkey(r.desc);if(k)imp.rows.forEach((x,i)=>{if(!x.line&&rkey(x.desc)===k){x.line=t.value;const s=$('i-l'+i);if(s)s.value=t.value}});$('ic').textContent=impCount()}});
const OLD={month:'home',entries:'activity',year:'trends'};
function route(){let h=location.hash.slice(1);h=OLD[h]||h;const v=VIEWS.includes(h)?h:'home';if(v!==S.view){S.bar=null;S.q='';
  if(v==='plan'&&S.book&&!hasPlan(S.book,S.y)&&hasPlan(S.book,S.y+1))S.y++}
 S.view=v;render();scrollTo(0,0)}
addEventListener('hashchange',route);

document.addEventListener('toggle',e=>{const k=e.target.dataset?.k;if(k)(S.open??={})[k]=e.target.open},true);
