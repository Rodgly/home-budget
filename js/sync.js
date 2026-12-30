'use strict';
/* ---------- the OneDrive copy ----------
 On a computer this goes through the Home budget folder. On a phone, or anywhere no folder was chosen, it goes through a OneDrive sign-in (cloud.js).
 The app keeps working from this device's storage. When it may use the Home budget folder it also
  1. reads data/devices/*.json, one file per device, and merges anything newer
  2. writes this device's own file, and no other device's, so OneDrive never has two versions to choose from
  3. refreshes the Excel and CSV copies.
 OneDrive uploads the folder by itself once there is internet. */
const canFolder='showDirectoryPicker'in window;
const XLNAME='Home budget.xlsx',CSVNAME='Home budget entries.csv';
let dir=null,sy={state:'none',at:0,wrote:0,err:'',seen:{}},syT,exT,syncing=null,lastX='';
const top_=m=>{let t=0;for(const p in m)if(m[p][0]>t)t=m[p][0];return t};
const waiting=()=>Object.values(mine).filter(c=>c[0]>sy.wrote).length;
const ago=t=>{const d=new Date(t);return(d.toDateString()===new Date().toDateString()?'today':`on ${d.getDate()} ${MN[d.getMonth()]}`)+` at ${p2(d.getHours())}:${p2(d.getMinutes())}`};
const setSy=(state,err='')=>{const ch=sy.state!==state||sy.err!==err;sy.state=state;sy.err=err;pill();if(ch&&ready&&(S.view==='setup'||S.view==='home')&&!dlg)render()};
const keepSy=()=>kv.set('sync',{at:sy.at,wrote:sy.wrote,seen:sy.seen}).catch(()=>{});
async function writeTo(d,name,data){const w=await(await d.getFileHandle(name,{create:true})).createWritable();try{await w.write(data);await w.close()}catch(e){await w.abort().catch(()=>{});throw e}}
function syncSoon(){pill();clearTimeout(syT);syT=setTimeout(()=>syncFolder(),1200);clearTimeout(exT);exT=setTimeout(copies,6000)}
/* The folder and OneDrive offer the same two calls: list the device files, write one. */
const folderDrive={
 async dd(){return(await dir.getDirectoryHandle('data',{create:true})).getDirectoryHandle('devices',{create:true})},
 async list(){const out=[];for await(const h of(await this.dd()).values())if(h.kind==='file'){const f=await h.getFile().catch(()=>null);out.push({name:h.name,stamp:f?f.lastModified+':'+f.size:'?',text:()=>f?f.text():Promise.reject(Error('gone'))})}return out},
 async write(name,text){await writeTo(await this.dd(),name,text)}};
function syncFolder(){return syncing||=(async()=>{await null;/* so `syncing` is set before it can be cleared */try{
 if(!dir&&!cloudOn())return setSy('none');
 if(dir&&await dir.queryPermission({mode:'readwrite'})!=='granted')return setSy('ask');
 if(!dir&&!navigator.onLine)return setSy('off');
 merge(mine,await kv.get('mine')||{});merge(all,await kv.get('all')||{});
 const dr=dir?folderDrive:cloudDrive,me=dev.id+'.json',news={};let bad=0,own=false;
 for(const f of await dr.list()){if(!f.name.endsWith('.json'))continue;if(f.name===me)own=true;if(sy.seen[f.name]===f.stamp)continue;try{merge(news,unpack(await f.text()));sy.seen[f.name]=f.stamp}catch{bad++}}
 const fresh={};for(const q in news)if(newer(news[q],all[q]))fresh[q]=news[q];
 if(Object.keys(fresh).length){await keepAll(fresh);merge(all,fresh);chan?.postMessage({all:fresh});dlg?(D=build(all)):refresh()}
 const t=top_(mine);if(t>sy.wrote||(!own&&t)){await dr.write(me,pack(mine));sy.wrote=t}
 sy.at=Date.now();await keepSy();setSy('ok',bad?`${bad} file${bad>1?'s':''} in data/devices could not be read. If you are offline, they may still be in the cloud.`:'');
 }catch(e){if(e instanceof NeedSignIn)return setSy('ask');if(!dir&&(e instanceof TypeError||!navigator.onLine))return setSy('off');
  setSy('err',!dir?'OneDrive could not be updated. It will try again.':e?.name==='NotFoundError'?'The folder was moved or renamed. Choose it again.':e?.name==='NotAllowedError'?'The browser is not allowed to save in the folder.':'The folder could not be updated. It will try again.')}
 finally{syncing=null}})()}
async function copies(){if(!dir||sy.state!=='ok')return;const s=JSON.stringify(D);if(s===lastX)return;
 try{await writeTo(dir,XLNAME,workbook());await writeTo(dir,CSVNAME,'\ufeff'+csv());lastX=s}catch{setSy('ok','The Excel copy could not be replaced. Your budget is saved. Close the Excel file and it will update next time.')}}
async function pickDir(){let h;try{h=await showDirectoryPicker({id:'home-budget',mode:'readwrite'})}catch(e){if(e?.name!=='AbortError')toast('The folder could not be opened');return}
 const has=async(f,n)=>{try{await h[f](n);return true}catch{return false}};
 if(!await has('getFileHandle','index.html')||!await has('getDirectoryHandle','js'))return toast('Choose the Home budget folder itself, the one with index.html in it.');
 dir=h;sy={state:'ok',at:0,wrote:0,err:'',seen:{}};await kv.set('dir',h);await syncFolder();await copies();if(sy.state==='ok')toast('Connected. Your budget now saves to this folder.')}
const canSync=()=>canFolder||canCloud();
const syncWords=()=>{const n=waiting();return!canSync()?['off','Saved on this device']:sy.state==='ok'?['ok',n?'Saving…':dir?'Saved to your folder':'Saved to OneDrive']:sy.state==='off'?['wait',n?'Offline, saved on this device':'Offline']:sy.state==='ask'?['wait',n?'Changes to save':'Tap to sync']:sy.state==='err'?['bad','OneDrive needs a look']:['wait','Only on this device']};
function pill(){const el=$('sync');if(!el)return;const[c,t]=syncWords();el.className='pill s-'+c;el.setAttribute('aria-label',t);el.innerHTML=`${ico(c==='ok'?'cloudok':c==='off'?'check':'cloud')}<span>${t}</span>`}
const setupBtns=()=>`${canCloud()?`<button class="btn wide" data-a="signin">Sign in to OneDrive</button>`:''}${canFolder?`<button class="${canCloud()?'btn2':'btn'} wide" data-a="folder">Choose the folder</button>`:''}`;
function syncCard(){const n=waiting();let o=`<h2>Saving and OneDrive</h2>`;
 if(!canSync())o+=`<p style="margin-top:4px">Everything is saved on this device and works without internet. ${/iPhone|iPad|Android/.test(navigator.userAgent)?'To move changes to your computer, save a backup below into OneDrive.':'To save into your OneDrive folder, open the app in Chrome or Edge.'}</p>`;
 else if(sy.state==='none')o+=`<p style="margin-block:4px 14px">Everything is saved on this device. ${canCloud()?'Sign in once to keep your phone and computer in step.':'Choose your Home budget folder once, and it is saved in OneDrive too.'}</p><div class="stack" style="gap:8px">${setupBtns()}</div>`;
 else o+=`<p class="mute">${dir?esc(dir.name)+' folder':esc(ms?.hint||'OneDrive')}${sy.at?` · saved ${ago(sy.at)}`:''}</p>${sy.err?`<p class="bad" style="margin-top:8px">${esc(sy.err)}</p>`:''}<p style="margin-block:8px 14px">${sy.state==='ask'?`${dir?'Your browser asks once more before it saves here.':'Microsoft wants you to sign in again.'} ${n?'Your latest changes are safe on this device until then.':''}`:dir?'Works without internet. OneDrive uploads the folder when you are back online.':'Works without internet. Changes go to OneDrive when you are back online.'}</p><div class="stack" style="gap:8px"><button class="btn wide" data-a="syncnow">${sy.state==='ask'?dir?'Allow and save':'Sign in again':'Save now'}</button><button class="btn2 wide" data-a="${dir?'folder':'signout'}">${dir?'Choose another folder':'Sign out'}</button></div>`;
 return`<section class="card">${o}</section>`}
const syncTip=()=>!canSync()||['ok','off'].includes(sy.state)?'':sy.state==='none'?`<div class="tip"><h3>Keep this in OneDrive</h3><p style="margin-block:4px 12px">Your budget is saved on this device. ${canCloud()?'Sign in once to keep your phone and computer in step.':'Choose the Home budget folder once to save it there too.'}</p><div class="stack" style="gap:8px">${setupBtns()}</div></div>`:sy.state==='ask'&&waiting()?`<div class="tip"><h3>Save your changes to OneDrive</h3><p style="margin-block:4px 12px">They are safe on this device. ${dir?'Your browser asks for permission once each time you open the app.':'Microsoft wants you to sign in again.'}</p><button class="btn" data-a="syncnow">${dir?'Save to OneDrive':'Sign in again'}</button></div>`:sy.state==='err'?`<div class="alert">${ico('warn')}<div>${esc(sy.err)}<br><button class="lnk" data-a="tab" data-v="setup">Open settings</button></div></div>`:'';

/* ---------- files in and out ---------- */
async function save(name,data){const b=data instanceof Blob?data:new Blob([data]),f=new File([b],name);
 if(/iPhone|iPad|Android/.test(navigator.userAgent)&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch{}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
const SYNCACT={folder:pickDir,syncpill(){return!canSync()||sy.state==='none'&&canCloud()||sy.state==='ok'&&sy.err?void(location.hash='setup'):SYNCACT.syncnow()},
 async syncnow(){if(!dir&&!cloudOn())return pickDir();if(!dir&&sy.state==='ask')return signIn();if(dir&&await dir.queryPermission({mode:'readwrite'})!=='granted'&&await dir.requestPermission({mode:'readwrite'})!=='granted')return toast('Not allowed, so the folder was not changed');await syncFolder();await copies();if(sy.state==='ok'&&!sy.err)toast(dir?'Saved to your folder':'Saved to OneDrive')},
 excel(){return save(`Home budget ${today()}.xlsx`,workbook())},
 backup(){return save(`Home budget backup ${today()}.json`,pack(all))},
 bringin(){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=async()=>{const f=i.files[0];if(!f)return;let c;try{c=unpack(await f.text())}catch{return toast('That is not a Home budget backup')}
  const ch={};for(const p in c)if(okPath(p)&&Array.isArray(c[p])&&newer(c[p],all[p]))ch[p]=c[p];const n=Object.keys(ch).length;if(!n)return toast('Nothing new in that file');await keepAll(ch,ch);merge(all,ch);merge(mine,ch);sy.wrote=0;refresh();syncSoon();toast(`${n} change${n>1?'s':''} added`)};i.click()}};
