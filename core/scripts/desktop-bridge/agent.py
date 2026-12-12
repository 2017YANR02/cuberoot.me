"""Host controller. Data and feedback travel inside SSH, never via an HTTP listener."""
import fcntl, select
import os, time, sys, subprocess as sp, threading, struct, queue, json, re, signal
from pathlib import Path

home=Path.cwd()
def get(name,default):
    try:return (home/name).read_text().strip()
    except OSError:return default
def save(name,value):
    temp=home/(name+'.writing')
    temp.write_text(value)
    temp.replace(home/name)
def mode():
    value=get('mode','auto')
    return value if value in ('auto','on','off') else 'off'
def perms():
    return get('permissions','0 0').split()
def allowed():
    return perms()==['1','1'] and get('input','1')=='1'
def status(phase,fps=0,pointer=""):
    save('status.json',json.dumps(dict(phase=phase,fps=fps,pointer=pointer,time=time.time())))
def stop(p):
    if p and p.poll() is None:
        p.terminate()
        try:p.wait(1)
        except sp.TimeoutExpired:p.kill();p.wait()
def reader(link,events):
    try:
        for line in link.stdout:
            if len(line)<=16001:events.put(line.strip())
    finally:events.put(None)
def stream(child,link,lock,events):
    try:
        while True:
            header=child.stdout.read(4)
            size=int.from_bytes(header,'big')
            if not 8<size<12000000:break
            data=child.stdout.read(size)
            if len(data)!=size:break
            with lock:
                link.stdin.write(header)
                link.stdin.write(data)
                link.stdin.flush()
    except OSError:pass
    finally:events.put(b'ended')
def cast_lock():
    f=open(home/'project.lock','a')
    try:
        fcntl.flock(f,fcntl.LOCK_EX | fcntl.LOCK_NB)
        return f
    except BlockingIOError:
        f.close()
        return None

def casting():
    f=cast_lock()
    if f is None:return True
    f.close()
    return False

def forward_stopped():
    # Identify the real virtual display by vendor/model/serial, never its changeable title.
    # The agent has stopped the capture child before reporting waiting/projecting.
    import ctypes as c
    cg=c.CDLL('/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics')
    ids=(c.c_uint32*32)()
    count=c.c_uint32()
    deadline=time.monotonic()+6
    while time.monotonic()<deadline:
        if cg.CGGetOnlineDisplayList(32,ids,c.byref(count))==0 and 0<count.value<32:
            if not any(cg.CGDisplayVendorNumber(d)==0x4567 and cg.CGDisplayModelNumber(d)==877 and
                       cg.CGDisplaySerialNumber(d)==121207 for d in ids[:count.value]):
                return True
        time.sleep(.08)
    return False

def project():
    # Lock exists only while a viewer is alive. Never change the user's saved mode.
    lock=cast_lock()
    if lock is None:return 2
    # Do not even connect the reverse bridge until macOS has removed our third screen.
    if not forward_stopped():return 6
    until=time.monotonic()+8
    while time.monotonic()<until and os.getppid()!=1:
        link=connect()
        try:
            if not select.select([link.stdout],[],[],5)[0]:continue
            if link.stdout.readline(64)!=b'hello\n':continue
            pulse=struct.pack('!I',5)
            link.stdin.write(pulse);link.stdin.flush()
            beat=0
            while True:
                reply=link.stdout.readline(64)
                if reply==b'video\n':break
                if reply!=b'p\n':return 3
            last=time.monotonic()
            while os.getppid()!=1:
                now=time.monotonic()
                if now-last>6:return 4
                if now-beat>0.7:
                    link.stdin.write(pulse);link.stdin.flush()
                    beat=now
                if select.select([link.stdout],[],[],.25)[0]:
                    data=link.stdout.read1(65536)
                    if not data:return 0
                    sys.stdout.buffer.write(data);sys.stdout.buffer.flush()
                    last=time.monotonic()
        finally:
            stop(link)
        return 0
    return 5

def connect():
    # Force the physical Thunderbolt interface even when the normal mini alias falls back.
    proxy='exec /usr/bin/ssh -T -oBatchMode=yes -oHostname=192.168.248.2 -oBindInterface=bridge0 -oConnectTimeout=3 -W 192.168.247.1:22 mini'
    cmd=['/usr/bin/ssh','-T','-oProxyCommand='+proxy,'-oServerAliveInterval=3','-oServerAliveCountMax=2',
         '-oLogLevel=ERROR','cross-windows',r'%LOCALAPPDATA%\CubeRootCross\CubeRootCross.exe bridge']
    return sp.Popen(cmd,stdin=sp.PIPE,stdout=sp.PIPE,stderr=sp.DEVNULL)
def pointerReader(p,events):
    for line in p.stdout:
        events.put((p,line.strip()))
    events.put((p,b'end'))

def independent(link,events):
    # No capture child or virtual display is kept alive in this session.
    pointer=None
    state=''
    retry=ack=0;lastBeat=-1;enabled=False
    last=time.monotonic()
    def write(*fields):
        link.stdin.write(struct.pack('!'+'i'*len(fields),*fields))
        link.stdin.flush()
    def close():
        if pointer:
            pointer.stdin.close()
            try:pointer.wait(.4)
            except sp.TimeoutExpired:stop(pointer)
            write(6,-1,0,0,0,0)
    try:
        while os.getppid()!=1 and mode()=='off' and not casting():
            now=time.monotonic()
            if now-last>4:break
            if now-lastBeat>=.45:
                lastBeat=now
                enabled=get('share-pointer','1')=='1' and perms()[-1:] == ['1'] and not (home/'hold').exists()
                if pointer and (not enabled or now-ack>1.55):
                    close();pointer=None;state=''
                write(7 if enabled else 3)
                status('off',pointer=state or ('unavailable' if not enabled or now-last>2 else ''))
            try:line=events.get(timeout=.08)
            except queue.Empty:continue
            if isinstance(line,tuple):
                owner,message=line
                if owner is not pointer:continue
                if message==b'end':
                    print('Pointer suspended:',pointer.wait(),file=sys.stderr)
                    close();pointer=None;state='unavailable';retry=now+3
                elif message in (b'left',b'right',b'top',b'bottom',b'remote'):
                    state=message.decode()
                    status('off',pointer=state)
                elif len(message)<=16000 and re.fullmatch(rb'(?:preview |edge |cancel|drop |pull )[a-zA-Z0-9 /:=+]*',message):
                    if enabled and now-ack<1.5:
                        link.stdin.write(struct.pack('!II',8,len(message))+message)
                        link.stdin.flush()
                elif message==b'release':
                    write(6,-1,0,0,0,0)
                elif state=='remote' and now-ack<1.5 and re.fullmatch(rb'm( -?[0-9]{1,4}){5}',message):
                    write(6,*map(int,message.split()[1:]))
                continue
            if line is None:break
            last=time.monotonic()
            if line in (b'on',b'auto'):
                save('mode',line.decode());break
            if line==b'blocked':
                close();pointer=None;state='unavailable';retry=now+3
            if pointer and enabled and line.startswith((b'offer ',b'take ')) and len(line)<=16000:
                try:pointer.stdin.write(line+b'\n');pointer.stdin.flush()
                except BrokenPipeError:pass
            if line==b'pointer' and enabled:
                ack=last
                if pointer is None and now>=retry:
                    pointer=sp.Popen([home/'Pointer'],stdin=sp.PIPE,stdout=sp.PIPE)
                    threading.Thread(target=pointerReader,args=(pointer,events),daemon=True).start()
                if pointer:
                    try:pointer.stdin.write(b'.\n');pointer.stdin.flush()
                    except BrokenPipeError:pass
    finally:close()

def run():
    link=connect()
    events=queue.Queue()
    threading.Thread(target=reader,args=(link,events),daemon=True).start()
    lock=threading.Lock()
    child=None
    layout=None
    last=time.monotonic()
    lastBeat=-1
    viewer=False
    frames=0
    lastMode=None
    lastAllowed=False
    received=False
    try:
        while os.getppid()!=1:
            now=time.monotonic()
            if now-last>8 or casting():break
            if now-lastBeat>=1 or lastMode!=mode():
                lastBeat=now
                current=mode()
                ready=perms()[0]=='1'
                show=viewer and ready and current!='off' and not (home/'hold').exists()
                if child and not show:break
                if viewer and current=='off':
                    independent(link,events)
                    break
                if lastAllowed and not allowed() and child:
                    child.stdin.write(b'r\n');child.stdin.flush()
                lastAllowed=allowed()
                lastMode=current
                with lock:
                    value=(dict(auto=1,on=2,off=3)[current] if show or current=='off' else 4)
                    link.stdin.write(struct.pack('!I',value+(16 if lastAllowed else 0)))
                    link.stdin.flush()
                if show and not child:
                    child=sp.Popen([sys.argv[1],'1920','1080','1'],stdin=sp.PIPE,stdout=sp.PIPE,env=dict(os.environ,CROSS_ACK='1'))
                    threading.Thread(target=stream,args=(child,link,lock,events),daemon=True).start()
                    try:
                        layout=sp.Popen([home/'DisplayLayout'],stdin=sp.DEVNULL,stdout=sp.DEVNULL)
                    except OSError as exc:
                        print('Display layout unavailable:',exc,file=sys.stderr)
                phase=('connecting' if not viewer else 'off' if current=='off' else 'permission' if not ready
                       else 'live' if received else 'starting')
                status(phase,frames)
                frames=0
            try:line=events.get(timeout=.15)
            except queue.Empty:continue
            if line in (None,b"ended"):
                break
            last=time.monotonic()
            if line==b'hello':
                viewer=True;lastBeat=-1
            elif line in (b'auto',b'on',b'off'):
                save('mode',line.decode());lastBeat=-1
            elif child and line==b'a':
                frames+=1;received=True
                child.stdin.write(b'a\n');child.stdin.flush()
            elif child and (line==b'r' or (lastAllowed and re.fullmatch(rb'[kmw]( -?[0-9]{1,5}){3,5}',line))):
                child.stdin.write(line+b'\n');child.stdin.flush()
    finally:
        stop(layout)
        if child:
            try:child.stdin.close();child.wait(.4)
            except (OSError,sp.TimeoutExpired):stop(child)
        stop(link)
signal.signal(signal.SIGTERM,lambda *_:sys.exit())
if sys.argv[1]=='--project':
    try:sys.exit(project())
    except (OSError,ValueError):sys.exit(1)
while os.getppid()!=1:
    if casting():
        status('projecting')
        time.sleep(.4)
        continue
    status('waiting')
    started=time.monotonic()
    try:run()
    except (OSError,ValueError):pass
    status('waiting')
    time.sleep(.45 if time.monotonic()-started>2 else 2)
