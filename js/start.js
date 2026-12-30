'use strict';
/* ---------- navigation and start ---------- */
/* ph = phone bar only, dk = wide screens only */
const TABS=[['home','Home','home',''],['activity','Budget','list','ph'],['activity','Activity','list','dk'],['plan','Plan','plan','dk'],['trends','Trends','trends','dk'],['goals','Goals','pig','dk'],null,['portfolio','Portfolio','grow',''],['mortgage','Mortgage','house','']];
const SUB=['activity','plan','trends','goals'];
$('gear').innerHTML=ico('gear');
$('nav').innerHTML=TABS.map(t=>t?`<a href="#${t[0]}" class="${t[3]}"${t[3]==='ph'?' data-sub':''}>${ico(t[2])}${t[1]}</a>`:`<button data-a="add"><span>${ico('plus')}</span>Add</button>`).join('');
const subnav=()=>SUB.includes(S.view)?`<div class="seg ph" style="margin-bottom:6px" role="group" aria-label="Budget views">${[['activity','Activity'],['plan','Plan'],['trends','Trends'],['goals','Goals']].map(([v,n])=>`<button data-a="tab" data-v="${v}" aria-pressed="${S.view===v}">${n}</button>`).join('')}</div>`:'';
function render(){if(!ready)return;pill();const v=S.view,w=v==='portfolio'||v==='mortgage';
 document.querySelectorAll('nav a,#gear').forEach(a=>a.hash==='#'+v||(a.dataset.sub!==undefined&&SUB.includes(v))?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 if(!books().length&&!w){$('books').hidden=true;$('h1').hidden=false;$('main').innerHTML=`${canSync()?`<div class="tip"><h2>Already have a budget?</h2><p style="margin-block:6px 14px">${canCloud()?'Sign in to OneDrive':'Choose your Home budget folder'} and everything comes back.</p>${cloudOn()?'<p class="mute">Signed in. Looking for your budget…</p>':`<div class="stack" style="gap:8px">${setupBtns()}</div>`}</div>`:''}<div class="tip"><h2>Start your first budget</h2><p style="margin-block:6px 14px">Give it a name and a currency. You can change everything later.</p><div class="chips"><button class="btn" data-a="newbook">Create a budget</button><button class="btn2" data-a="bringin">Use a backup</button></div></div>`;return}
 if(books().length&&(S.book!=='*'&&!D.books[S.book]||S.book==='*'&&books().length<2))S.book=books()[0][0];
 const many=books().length>1&&!w;$('h1').hidden=many;$('h1').textContent=v==='portfolio'?'Portfolio':v==='mortgage'?'Mortgage':'Home budget';$('books').hidden=!many;
 $('books').innerHTML=[...books().map(([i,b])=>[i,b.name]),['*',books().length===2?'Both':'All']].map(([i,n])=>`<button data-a="pick" data-b="${esc(i)}" aria-pressed="${S.book===i}">${esc(n)}</button>`).join('');
 if(v==='activity'&&document.activeElement?.id==='q'){$('list').innerHTML=entList();return}
 $('main').innerHTML=subnav()+{home:vHome,activity:vActivity,plan:vPlan,trends:vTrends,goals:vGoals,portfolio:vPortfolio,mortgage:vMortgage,setup:vSetup}[v]()}
Object.assign(ACT,SYNCACT,CLOUDACT);
function startData(){return new Promise(ok=>{if(location.protocol!=='file:')return ok();const s=document.createElement('script');s.src='data/start.js';s.onload=s.onerror=()=>ok();document.head.append(s)})}
(async()=>{try{await openDb();
  all=await kv.get('all')||{};mine=await kv.get('mine')||{};last=Math.max(top_(all),top_(mine));dev=await kv.get('dev')||dev;
  if(!dev.id){const n=/iPhone|iPad/.test(navigator.userAgent)?'iPhone':/Android/.test(navigator.userAgent)?'Android':/Mac/.test(navigator.userAgent)?'Mac':/Windows/.test(navigator.userAgent)?'Windows':'Computer';dev={id:n.toLowerCase()+'-'+Math.random().toString(36).slice(2,8),name:n};await kv.set('dev',dev)}
  Object.assign(sy,await kv.get('sync')||{});dir=canFolder?await kv.get('dir').catch(()=>null)||null:null;
  await startData();if(window.HB_START){const ch={};for(const p in HB_START.changes)if(newer(HB_START.changes[p],all[p]))ch[p]=HB_START.changes[p];if(Object.keys(ch).length){await keepAll(ch);merge(all,ch)}}
  navigator.storage?.persist?.().catch(()=>{});
 }catch(e){$('main').innerHTML='<p class="tip">This browser is not letting the app save on this device. Close private windows, or open it in Chrome or Edge.</p>';console.error(e);return}
 const said=await signedBack();D=build(all);[S.y,S.m]=cp();ready=true;route();if(said)toast(said);await syncFolder();if(!dir&&cloudOn()&&sy.state==='ask'&&renewQuietly())return;copies()})();
addEventListener('focus',()=>ready&&syncFolder());addEventListener('online',()=>ready&&syncFolder());
document.addEventListener('visibilitychange',()=>{if(ready)syncFolder().then(()=>document.hidden&&copies())});
setInterval(()=>{if(ready&&!document.hidden)syncFolder()},60000);
/* When installed from a web address, a service worker keeps the app itself on the device and updates it. */
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)){const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!dlg)location.reload()})}
