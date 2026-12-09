#!/usr/bin/env python3
"""Verify archive contents, the built manifest, and the debug signature."""
import argparse, hashlib, json, os, re, subprocess, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument('apk', nargs='?', default=str(ROOT/'artifacts/calendar-debug.apk'))
parser.add_argument('--build-tools', default=None, help='Android SDK build-tools directory (35.0.0)')
args = parser.parse_args()
apk = Path(args.apk).resolve()
if args.build_tools:
    tools = Path(args.build_tools)
else:
    sdk = os.environ.get('ANDROID_SDK_ROOT') or os.environ.get('ANDROID_HOME')
    if not sdk:
        raise SystemExit('Set ANDROID_HOME or supply --build-tools.')
    tools = Path(sdk)/'build-tools'/'35.0.0'

def run(name, *arguments):
    suffix = '.bat' if os.name == 'nt' and name == 'apksigner' else '.exe' if os.name == 'nt' else ''
    exe = tools / (name + suffix)
    return subprocess.check_output([str(exe), *map(str, arguments)], text=True, stderr=subprocess.STDOUT)

with zipfile.ZipFile(apk) as z:
    for name in ('index.html','styles.css','app.js'):
        assert z.read('assets/public/'+name) == (ROOT/'www'/name).read_bytes(), f'Asset mismatch: {name}'
    config = json.loads(z.read('assets/capacitor.config.json'))
    assert config.get('server',{}).get('hostname') == 'localhost'
    assert config['server']['androidScheme'] == 'https'
    assert not config['server'].get('url'), 'Unexpected remote server'
    assert 'AndroidManifest.xml' in z.namelist()
    assert any(re.fullmatch(r'classes\d*\.dex', n) for n in z.namelist()), 'No Android executable code'
permissions=run('aapt','dump','permissions',apk)
for permission in ('android.permission.INTERNET','android.permission.ACCESS_NETWORK_STATE'):
    assert permission not in permissions, 'Unexpected permission: '+permission
badging=run('aapt','dump','badging',apk)
assert "package: name='com.offlinecalendar.mobile'" in badging, 'Unexpected applicationId'
assert 'launchable-activity:' in badging, 'No launcher activity'
assert "sdkVersion:'23'" in badging, 'Unexpected min SDK'
assert "targetSdkVersion:'35'" in badging, 'Unexpected target SDK'
signature=run('apksigner','verify','--verbose','--print-certs',apk)
digest=hashlib.sha256(apk.read_bytes()).hexdigest()
(apk.parent/'SHA256SUMS.txt').write_text(f'{digest}  {apk.name}\n',encoding='utf-8')
(apk.parent/'verification.txt').write_text('PASS: packaged web assets, local-only config, no network permissions, launcher, SDK, APK signature.\n\n'+permissions+'\n'+signature,encoding='utf-8')
print('PASS: APK contents, network permissions, launcher, SDK, and signature')
print('SHA256:',digest)
