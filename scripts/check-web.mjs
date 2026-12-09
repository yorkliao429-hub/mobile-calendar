import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
const root = fileURLToPath(new URL('../', import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(root,'capacitor.config.json'),'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
assert.equal(config.webDir,'www');
assert(!config.server.url && !config.server.allowNavigation?.length, 'Remote navigation is forbidden');
assert.equal(config.server.androidScheme,'https');
assert.equal(config.server.cleartext,false);
assert.equal(config.android.allowMixedContent,false);
assert.equal(pkg.dependencies['@capacitor/core'],pkg.dependencies['@capacitor/android']);
assert.equal(pkg.dependencies['@capacitor/core'],pkg.devDependencies['@capacitor/cli']);
const html=fs.readFileSync(path.join(root,'www/index.html'),'utf8');
assert(/<head>/.test(html));
assert(html.includes("connect-src 'none'"));
assert(!/<(?:iframe|object|embed)\b/i.test(html));
for (const [,ref] of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
  assert(ref.startsWith('./') && !ref.includes('..'), `Non-local resource: ${ref}`);
  assert(fs.statSync(path.join(root,'www',ref)).isFile());
}
const css=fs.readFileSync(path.join(root,'www/styles.css'),'utf8');
assert(!/@import\b|url\s*\(/i.test(css),'Unexpected CSS resource');
const js=fs.readFileSync(path.join(root,'www/app.js'),'utf8');
new Script(js,{filename:'app.js'});
assert(/new Date\(2026, 7, 30, 12\)/.test(js),'Fixed date changed');
assert(!/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b/.test(js),'Unexpected network API');
assert(js.includes('localStorage'));
const manifest=fs.readFileSync(path.join(root,'android-overlay/app/src/main/AndroidManifest.xml'),'utf8');
assert(manifest.includes('android.permission.INTERNET" tools:node="remove"'));
assert(manifest.includes('android.permission.ACCESS_NETWORK_STATE" tools:node="remove"'));
assert(manifest.includes('android.intent.category.LAUNCHER'));
for (const density of ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi']) {
  assert(fs.statSync(path.join(root,`android-overlay/app/src/main/res/mipmap-${density}/calendar_launcher.png`)).size>0);
}
console.log('PASS: local paths, JS syntax, fixed date, CSP, dependencies, manifest overlay, launcher resources');
