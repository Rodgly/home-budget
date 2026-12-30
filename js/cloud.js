'use strict';
/* ---------- OneDrive without a folder, for phones ----------
 Signs in with Microsoft (authorization code with PKCE, no secret) and may only touch its own folder, OneDrive/Apps/<app name>.
 Microsoft ends a browser sign-in after 24 hours. The app then renews it by itself with a quick redirect when it opens. */
const SCOPE='Files.ReadWrite.AppFolder offline_access openid',MSK='hb-ms';
const canCloud=()=>!!CLOUD.clientId&&/^https?:$/.test(location.protocol);
let ms=null,access=null;try{ms=JSON.parse(localStorage.getItem(MSK)||'null')}catch{}
const keepMs=()=>ms?localStorage.setItem(MSK,JSON.stringify(ms)):localStorage.removeItem(MSK);
const cloudOn=()=>canCloud()&&!!ms;
const home_=()=>location.origin+location.pathname.replace(/[^/]*$/,'');
const b64u=u=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
class NeedSignIn extends Error{}
async function signIn(quiet){const v=b64u(crypto.getRandomValues(new Uint8Array(48))),state=b64u(crypto.getRandomValues(new Uint8Array(16)));
 localStorage.setItem(MSK+'-go',JSON.stringify({v,state,view:S.view,quiet:!!quiet}));
 const q=new URLSearchParams({client_id:CLOUD.clientId,response_type:'code',redirect_uri:home_(),response_mode:'query',scope:SCOPE,state,code_challenge:b64u(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),code_challenge_method:'S256',...(quiet?{prompt:'none'}:{}),...(ms?.hint?{login_hint:ms.hint}:{})});
 location.assign(CLOUD.login+'/authorize?'+q)}
async function token(body){const r=await fetch(CLOUD.login+'/token',{method:'POST',body:new URLSearchParams({client_id:CLOUD.clientId,scope:SCOPE,...body})}),j=await r.json().catch(()=>({}));
 if(!r.ok){if(['invalid_grant','interaction_required','login_required','consent_required'].includes(j.error))throw new NeedSignIn(j.error);throw Error('sign-in '+(j.error||r.status))}
 access={t:j.access_token,till:Date.now()+(j.expires_in-120)*1000};let hint=ms?.hint;try{hint=JSON.parse(atob(j.id_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).preferred_username||hint}catch{}
 ms={rt:j.refresh_token||ms?.rt,hint};keepMs();return access.t}
/* Runs once at start: finishes a sign-in that has just come back from Microsoft. */
async function signedBack(){const q=new URLSearchParams(location.search);if(!q.has('state'))return'';let go=null;try{go=JSON.parse(localStorage.getItem(MSK+'-go'))}catch{}localStorage.removeItem(MSK+'-go');
 history.replaceState(null,'',location.pathname+'#'+(VIEWS.includes(go?.view)?go.view:'home'));if(!go||go.state!==q.get('state'))return'';
 if(q.has('code')){try{await token({grant_type:'authorization_code',code:q.get('code'),redirect_uri:home_(),code_verifier:go.v});return go.quiet?'':'Signed in to OneDrive'}catch{return'The sign-in did not finish. Try again.'}}
 return go.quiet||q.get('error')==='access_denied'?'':'The sign-in did not finish. Try again.'}
async function bearer(fresh){if(!fresh&&access&&access.till>Date.now())return access.t;if(!ms?.rt)throw new NeedSignIn;return token({grant_type:'refresh_token',refresh_token:ms.rt})}
async function graph(path,o={}){let r;for(const again of[false,true]){r=await fetch(CLOUD.graph+path,{...o,headers:{...o.headers,Authorization:'Bearer '+await bearer(again)}});if(r.status!==401)break}
 if(r.status===401)throw new NeedSignIn;if(r.status===404)return null;if(!r.ok&&r.status!==409)throw Error('onedrive '+r.status);return r.json()}
const AR='/me/drive/special/approot';
const cloudDrive={
 async list(){let j=await graph(AR+':/data/devices:/children?$top=200');if(!j){await graph(AR);return[]}const out=[];for(;;){for(const f of j.value)if(f.file)out.push({name:f.name,stamp:f.eTag,text:async()=>{const r=await fetch(f['@microsoft.graph.downloadUrl']);if(!r.ok)throw Error('download '+r.status);return r.text()}});const n=j['@odata.nextLink'];if(!n)return out;j=await graph(n.replace(CLOUD.graph,''))}},
 async write(name,text){const up=()=>graph(`${AR}:/data/devices/${encodeURIComponent(name)}:/content`,{method:'PUT',headers:{'Content-Type':'application/json'},body:text});if(await up())return;
  const mk=(at,n)=>graph(at+'/children',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:n,folder:{},'@microsoft.graph.conflictBehavior':'fail'})});await mk(AR,'data');await mk(AR+':/data:','devices');if(!await up())throw Error('onedrive 404')}};
/* At most one quiet try every ten minutes, so a failed renewal can never loop. */
function renewQuietly(){const k=MSK+'-try',t=+localStorage.getItem(k)||0;if(!navigator.onLine||dlg||Date.now()-t<6e5)return false;localStorage.setItem(k,Date.now());signIn(true);return true}
const CLOUDACT={signin(){return signIn()},async signout(){ms=access=null;keepMs();sy={state:'none',at:0,wrote:0,err:'',seen:{}};await keepSy();render();toast('Signed out. Your budget is still on this device.')}};
