import os,plistlib,subprocess,shutil,sys
from pathlib import Path
base=Path.home()/'Library/Application Support/CubeRoot Devices'
label='me.cuberoot.cross-display'
agent=Path.home()/f'Library/LaunchAgents/{label}.plist'
domain='gui/'+str(os.getuid())
exe=base/'CubeRoot Display.app/Contents/MacOS/CubeRootDisplay'
os.chdir(Path(__file__).resolve().parent)
assert exe.is_file()
capture=base/'FastDisplay.next'
subprocess.run(['zsh','build-display.sh',capture],check=True)
capture.replace(base/'FastDisplay')
mouse=base/'Pointer.next'
subprocess.run(['xcrun','clang','-O2','-Wall','-fobjc-arc','pointer.m','-framework','AppKit','-framework','UniformTypeIdentifiers','-framework','QuickLookThumbnailing','-framework','ApplicationServices','-o',mouse],check=True)
mouse.replace(base/'Pointer')
images=base/'ImageClipboard.next'
subprocess.run(['xcrun','swiftc','-O','ImageClipboard.swift','-o',images],check=True)
images.replace(base/'ImageClipboard')
staged=base/'DisplayLayout.next'
subprocess.run(['xcrun','swiftc','-O','display-layout.swift','-o',staged],check=True)
staged.replace(base/'DisplayLayout')
spec=dict(Label=label,ProgramArguments=[str(exe)],RunAtLoad=True,KeepAlive=True,LimitLoadToSessionType='Aqua',ThrottleInterval=8,StandardErrorPath=str(Path.home()/'Library/Logs/CubeRoot/display.log'))
if agent.exists():
 assert plistlib.loads(agent.read_bytes())==spec
 subprocess.run(['launchctl','bootout',domain,str(agent)])
shutil.copy2('transfer.py',base/'transfer.py')
shutil.copy2('projection.py',base/'projection.py')
shutil.copy2('agent.py',base/'agent.py')
agent.write_bytes(plistlib.dumps(spec))
subprocess.run(['launchctl','bootstrap',domain,str(agent)],check=True)
