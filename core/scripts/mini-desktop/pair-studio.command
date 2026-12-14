#!/bin/zsh
# Pair the actual Studio Display while it is attached to the MacBook Pro.
# The identifier lives in the Mini user's support folder, outside source control.
set -eu -o pipefail
link=(/usr/bin/ssh -T -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=5 -o BindInterface=bridge0 -o HostName=192.168.248.2 mini)
screen=$(xcrun swift -e '
import AppKit
let ids = NSScreen.screens.compactMap { screen -> CGDirectDisplayID? in
    guard screen.localizedName.contains("Studio Display") else { return nil }
    return screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? CGDirectDisplayID
}
guard ids.count == 1, let id = ids.first, CGDisplayIsBuiltin(id) == 0,
      CGDisplaySerialNumber(id) != 0 else { exit(1) }
print(CGDisplayVendorNumber(id), CGDisplayModelNumber(id), CGDisplaySerialNumber(id))
')
[[ "$screen" =~ '^[0-9]+ [0-9]+ [0-9]+$' ]] || exit 1
"${link[@]}" "/usr/bin/python3 -I - $screen" <<'PY'
import json, os, pathlib, plistlib, subprocess, sys
os.umask(0o077)
home = pathlib.Path.home()
assert os.stat('/dev/console').st_uid == os.getuid()
name = 'me.cuberoot.mini-studio'
job = 'gui/' + str(os.getuid())
program = home / 'Applications/CubeRoot Mini.app/Contents/Resources/autocast.py'
assert program.is_file() and not program.is_symlink()
folder = home / 'Library/Application Support/CubeRoot Mini/Studio'
folder.mkdir(mode=0o700, parents=True, exist_ok=True)
assert not folder.is_symlink()
paired = folder / 'display.json'
identity = list(map(int, sys.argv[1:]))
assert len(identity)==3 and identity[2]>0
if paired.exists() and json.loads(paired.read_text()) != identity:
    raise SystemExit('Another Studio Display is already paired. Keeping the current device.')
target = home / 'Library/LaunchAgents' / (name + '.plist')
target.parent.mkdir(parents=True, exist_ok=True)
spec = dict(Label=name, ProgramArguments=['/usr/bin/python3', '-I', '-B', str(program)],
            RunAtLoad=True, KeepAlive={'SuccessfulExit':False}, ThrottleInterval=20,
            LimitLoadToSessionType='Aqua')
if target.exists() and plistlib.loads(target.read_bytes()) != spec:
    raise SystemExit('Existing launch agent differs. Keeping it unchanged.')
if not paired.exists():
    paired.write_text(json.dumps(identity))
if not target.exists():
    target.write_bytes(plistlib.dumps(spec))
(folder/'check').touch()
if subprocess.run(['launchctl','print',job+'/'+name],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode:
    subprocess.run(['launchctl','bootstrap',job,str(target)],check=True)
else:
    subprocess.run(['launchctl','kickstart','-k',job+'/'+name],check=True)
print('Paired Studio Display with the Mini and enabled the user agent.')
PY
