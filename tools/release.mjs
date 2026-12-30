// Run after changing any app file. Lists the files for offline use and gives them a new version.
//   node tools/release.mjs          update sw.js
//   node tools/release.mjs --check  fail if sw.js is out of date
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),files=['index.html','manifest.webmanifest'];
for(const d of['css','js','fonts','icons'])for(const f of fs.readdirSync(path.join(root,d)).sort())if(!f.startsWith('.')&&!f.endsWith('.txt'))files.push(`${d}/${f}`);
const h=crypto.createHash('sha256');for(const f of files)h.update(f).update(fs.readFileSync(path.join(root,f)));
const v=h.digest('hex').slice(0,12),p=path.join(root,'sw.js'),old=fs.readFileSync(p,'utf8');
const now=old.replace(/const V='[^']*';/,`const V='${v}';`).replace(/const FILES=\[[^\]]*\];/,`const FILES=${JSON.stringify(files.map(f=>'./'+f))};`);
if(process.argv[2]==='--check'){if(now!==old){console.error('sw.js is out of date. Run: node tools/release.mjs');process.exit(1)}console.log('sw.js is up to date',v)}
else{fs.writeFileSync(p,now);console.log('version',v)}
