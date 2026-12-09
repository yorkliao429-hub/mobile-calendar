import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const android=path.join(root,'android');
function run(cmd,args,cwd=root) {
  const result=spawnSync(cmd,args,{cwd,stdio:'inherit'});
  if(result.error) throw result.error;
  if(result.status!==0) throw new Error(`Command failed: ${cmd} ${args.join(' ')}`);
}
const cli=path.join(root,'node_modules/@capacitor/cli/bin/capacitor');
if(!fs.existsSync(cli)) throw new Error('Run npm install (or npm ci with a lockfile) first.');
run(process.execPath,[path.join(root,'scripts/check-web.mjs')]);
if(!fs.existsSync(path.join(android,'gradlew'))){
  if(fs.existsSync(android)) throw new Error('Incomplete android/ directory. Remove or rename it, then retry.');
  run(process.execPath,[cli,'add','android']);
}
run(process.execPath,[cli,'sync','android']);
// Apply committed native source overlay after each sync so CI and local builds match.
fs.cpSync(path.join(root,'android-overlay'),android,{recursive:true,force:true});
if(process.platform!=='win32')fs.chmodSync(path.join(android,'gradlew'),0o755);
for(const name of ['index.html','styles.css','app.js']){
  const from=fs.readFileSync(path.join(root,'www',name));
  const to=fs.readFileSync(path.join(android,'app/src/main/assets/public',name));
  if(!from.equals(to))throw new Error(`Copied asset differs: ${name}`);
}
const nativeConfig=JSON.parse(fs.readFileSync(path.join(android,'app/src/main/assets/capacitor.config.json'),'utf8'));
if(nativeConfig.server?.url)throw new Error('Unexpected remote server URL in native config');
console.log('PASS: Android platform prepared, local assets copied and verified.');
