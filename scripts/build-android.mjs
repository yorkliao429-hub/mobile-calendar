import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const android=path.join(root,'android');
function run(cmd,args,cwd=root){
 const result=spawnSync(cmd,args,{cwd,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)throw new Error(`Build failed: ${cmd}`);
}
run(process.execPath,[path.join(root,'scripts/prepare-android.mjs')]);
if(process.platform==='win32')run(process.env.ComSpec||'cmd.exe',['/d','/s','/c','gradlew.bat :app:assembleDebug --no-daemon'],android);
else run('./gradlew',[':app:assembleDebug','--no-daemon'],android);
const apk=path.join(android,'app/build/outputs/apk/debug/app-debug.apk');
if(!fs.existsSync(apk))throw new Error('APK missing');
fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
fs.copyFileSync(apk,path.join(root,'artifacts/calendar-debug.apk'));
console.log('APK: artifacts/calendar-debug.apk');
