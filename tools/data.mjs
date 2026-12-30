// Read or change the budget data from the command line. Used by Claude or any script.
//   node tools/data.mjs get months/mt-2027-01            print a document, or part of one
//   node tools/data.mjs set '{"wealth/main/accounts/ibkr/amt":15200,"wealth/main/accounts/ibkr/date":"2027-01-26"}'
// `set` writes only data/devices/claude.json. The app picks it up the next time it syncs.
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),dd=process.env.HB_DATA||path.join(root,'data/devices');
const src=fs.readFileSync(path.join(root,'js/store.js'),'utf8').split('/* ---------- IndexedDB')[0];
const{merge,build,flat,okPath}=vm.runInNewContext(src+';({merge,build,flat,okPath})',{JSON,Number,Array,Object,Math});
const all={};for(const f of fs.readdirSync(dd).filter(f=>f.endsWith('.json'))){try{const o=JSON.parse(fs.readFileSync(path.join(dd,f),'utf8'));if(o.app==='home-budget')merge(all,o.changes)}catch(e){console.error(`skipped ${f}: ${e.message}`);if(process.argv[2]==='set')process.exit(1)}}
const[,,cmd,arg]=process.argv;
if(cmd==='get'){let o=build(all);for(const k of(arg||'').split('/').filter(Boolean))o=o?.[k];console.log(JSON.stringify(o??null,null,1))}
else if(cmd==='set'){const inp=JSON.parse(arg),ch={};for(const p in inp)flat(inp[p],p,ch);const bad=Object.keys(ch).filter(p=>!okPath(p));if(bad.length)throw Error('Not a data path: '+bad);
 const f=path.join(dd,'claude.json'),mine=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')).changes:{};const t=Math.max(Date.now(),...Object.values(all).map(c=>c[0]+1));
 for(const p in ch)mine[p]=[t,ch[p]];fs.writeFileSync(f+'.tmp',JSON.stringify({app:'home-budget',v:1,device:'claude',name:'Claude',changes:mine},null,1));fs.renameSync(f+'.tmp',f);console.log(`${Object.keys(ch).length} saved to data/devices/claude.json`)}
else console.log(fs.readFileSync(fileURLToPath(import.meta.url),'utf8').split('\nimport')[0]);
