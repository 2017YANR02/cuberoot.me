"""Host controller. Data and feedback travel inside SSH, never via an HTTP listener."""
import fcntl, select, socket, stat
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
def status(phase,fps=0,pointer="",mirror=False):
    save('status.json',json.dumps(dict(phase=phase,fps=fps,pointer=pointer,time=time.time(),mirror=mirror)))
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
def stream(child,link,lock,events,paused):
    try:
        while True:
            header=child.stdout.read(4)
            size=int.from_bytes(header,'big')
            if not 8<size<12000000:break
            data=child.stdout.read(size)
            if len(data)!=size:break
            with lock:
                if paused.is_set():continue
                link.stdin.write(header)
                link.stdin.write(data)
                link.stdin.flush()
    except OSError:pass
    finally:events.put(b'ended')
def cast_lock(name="project.lock"):
    f=open(home/name,'a')
    try:
        fcntl.flock(f,fcntl.LOCK_EX | fcntl.LOCK_NB)
        return f
    except BlockingIOError:
        f.close()
        return None

def casting(name="project.lock"):
    f=cast_lock(name)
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

def project(extend):
    # Lock exists only while a viewer is alive. Never change the user's saved mode.
    for _ in range(30):
        lock=cast_lock()
        if lock is not None:break
        time.sleep(.05)
    else:return 2
    # Do not even connect the reverse bridge until macOS has removed our third screen.
    if not forward_stopped():return 6
    until=time.monotonic()+8
    while time.monotonic()<until and os.getppid()!=1:
        link=connect()
        try:
            if not select.select([link.stdout],[],[],7)[0]:continue
            if link.stdout.readline(64)!=b'hello\n':continue
            pulse=struct.pack('!I',5)
            link.stdin.write(struct.pack('!I',13) if extend else pulse);link.stdin.flush()
            beat=0
            while True:
                reply=link.stdout.readline(64)
                if reply==b'video\n':break
                if reply!=b'p\n':return 3
            last=time.monotonic()
            while os.getppid()!=1:
                now=time.monotonic()
                if now-last>6 and not extend:return 4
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

def connect(service='bridge'):
    # Force the physical Thunderbolt interface even when the normal mini alias falls back.
    proxy='exec /usr/bin/ssh -T -oBatchMode=yes -oHostname=192.168.248.2 -oBindInterface=bridge0 -oConnectTimeout=3 -W 192.168.247.1:22 mini'
    cmd=['/usr/bin/ssh','-T','-oProxyCommand='+proxy,'-oServerAliveInterval=3','-oServerAliveCountMax=2',
         '-oLogLevel=ERROR','win',r'%LOCALAPPDATA%\CubeRootCross\CubeRootCross.exe '+service]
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
    image_link=images=None
    retry_images=0
    last=time.monotonic()
    def write(*fields):
        link.stdin.write(struct.pack('!'+'i'*len(fields),*fields))
        link.stdin.flush()
    def close_images():
        nonlocal image_link, images
        stop(images)
        stop(image_link)
        image_link=images=None
    def close():
        close_images()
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
                elif (state=='remote' and (message==b'capture' or re.fullmatch(rb'paste-image [0-9]{1,10}',message))) or (
                        len(message)<=16000 and re.fullmatch(rb'(?:preview |edge |cancel|drop |pull )[a-zA-Z0-9 /:=+]*',message)):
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
            if pointer and enabled and line.startswith((b'offer ',b'take ',b'image ')) and len(line)<=16000:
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
                # A separate full-duplex SSH stream carries only clipboard
                # images. Its lifetime follows the paired pointer heartbeat.
                if pointer and state and now>=retry_images and (not images or
                        images.poll() is not None or image_link.poll() is not None):
                    close_images()
                    retry_images=now+4
                    try:
                        image_link=connect('images')
                        images=sp.Popen([home/'ImageClipboard'],stdin=image_link.stdout,stdout=image_link.stdin)
                        image_link.stdout.close()
                        image_link.stdin.close()
                    except OSError:close_images()
    finally:close()

def warm_lease():
    return casting('standby.lock') and mode()=='on' and not (home/'hold').exists()

def book_mirror():
    return get('book-mirror','0')=='1'
def prepare_display():
    if book_mirror():return None
    capture=home/'FastDisplay'
    if not capture.is_file() or mode()=='off' or perms()[0]!='1' or (home/'hold').exists():return None
    return sp.Popen([capture,'1920','1080','1'],stdin=sp.PIPE,stdout=sp.PIPE,
                    env=dict(os.environ,CROSS_ACK='1',CROSS_PREPARE='1'))

def run():
    link=connect()
    events=queue.Queue()
    threading.Thread(target=reader,args=(link,events),daemon=True).start()
    lock=threading.Lock()
    child=None
    prepared=None
    paused=threading.Event()
    pump=None
    layout=edges=None
    local_until=0
    pointer_state=''
    last=time.monotonic()
    lastBeat=-1
    viewer=False
    frames=0
    lastMode=None
    mirrored=False
    lastAllowed=False
    received=False
    try:
        prepared=prepare_display()
        while os.getppid()!=1:
            now=time.monotonic()
            if now-last>8:break
            if casting():
                if not warm_lease():break
                # Suppress input before tearing down the virtual display. Wait for
                # its writer to finish so no patch crosses the mode boundary.
                if child:
                    with lock:
                        paused.set()
                        link.stdin.write(struct.pack('!I',12))
                        link.stdin.flush()
                    child.stdin.close()
                    try:child.wait(.25)
                    except sp.TimeoutExpired:stop(child)
                    pump.join(.5)
                    if pump.is_alive():break
                    child=None
                stop(edges)
                stop(layout)
                layout=edges=None
                local_until=0
                pointer_state=''
                if prepared is None:prepared=prepare_display()
                if not parked(link,events,viewer):break
                paused.clear()
                viewer=True
                last=time.monotonic()
                received=False
                frames=0
                lastBeat=-1
                continue
            if now-lastBeat>=1 or lastMode!=mode() or (child and mirrored!=book_mirror()):
                lastBeat=now
                current=mode()
                ready=perms()[0]=='1'
                show=viewer and ready and current!='off' and not (home/'hold').exists()
                if child and (not show or mirrored!=book_mirror()):break
                if viewer and current=='off':
                    stop(prepared);prepared=None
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
                    mirrored=book_mirror()
                    if mirrored:stop(prepared);prepared=None
                    if prepared and prepared.poll() is None:
                        child,prepared=prepared,None
                        child.stdin.write(b'go\n');child.stdin.flush()
                    else:
                        capture=home/'FastDisplay' if mirrored else sys.argv[1]
                        child=sp.Popen([capture,'1920','1080','1'],stdin=sp.PIPE,stdout=sp.PIPE,env=dict(os.environ,CROSS_ACK='1',CROSS_MIRROR=str(int(mirrored))))
                    pump=threading.Thread(target=stream,args=(child,link,lock,events,paused),daemon=True)
                    pump.start()
                    try:
                        if not mirrored:
                            layout=sp.Popen([home/'DisplayLayout'],stdin=sp.DEVNULL,stdout=sp.DEVNULL)
                            edges=sp.Popen([home/'Pointer','--extended'],stdin=sp.PIPE,stdout=sp.PIPE)
                            threading.Thread(target=pointerReader,args=(edges,events),daemon=True).start()
                    except OSError as exc:
                        print('Display layout unavailable:',exc,file=sys.stderr)
                phase=('connecting' if not viewer else 'off' if current=='off' else 'permission' if not ready
                       else 'live' if received else 'starting')
                status(phase,frames,pointer_state if now<local_until else '',mirror=mirrored)
                frames=0
            try:line=events.get(timeout=.012)
            except queue.Empty:continue
            if isinstance(line,tuple):
                owner,message=line
                if owner is not edges:continue
                if message in (b'end',b'release'):
                    fields=(-1,0,0,0,0)
                    pointer_state='local' if message==b'release' and now<local_until else ''
                elif now<local_until and re.fullmatch(rb'm( -?[0-9]{1,4}){5}',message):
                    fields=tuple(map(int,message.split()[1:]))
                    pointer_state='remote'
                else:continue
                with lock:
                    link.stdin.write(struct.pack('!6i',6,*fields))
                    link.stdin.flush()
                continue
            if line in (None,b"ended"):
                break
            last=time.monotonic()
            if line==b'hello':
                viewer=True;lastBeat=-1
            elif edges and line in (b'local-pointer',b'viewer'):
                local=line==b'local-pointer' and allowed() and get('share-pointer','1')=='1'
                local_until=last+1.15 if local else 0
                pointer_state=(pointer_state or 'local') if local else ''
                try:
                    edges.stdin.write(b'.' if local else b'-')
                    edges.stdin.flush()
                except BrokenPipeError:pass
            elif line in (b'auto',b'on',b'off'):
                save('mode',line.decode());lastBeat=-1
                if line==b'off':save('book-mirror','0')
            elif child and line==b'a':
                if not received:
                    status('live',1,mirror=mirrored)
                    save('first-paint',str(time.time()))
                frames+=1;received=True
                child.stdin.write(b'a\n');child.stdin.flush()
            elif child and (line==b'r' or (lastAllowed and re.fullmatch(rb'[kmw]( -?[0-9]{1,5}){3,5}',line))):
                child.stdin.write(line+b'\n');child.stdin.flush()
    finally:
        stop(prepared)
        stop(edges)
        stop(layout)
        if child:
            try:child.stdin.close();child.wait(.4)
            except (OSError,sp.TimeoutExpired):stop(child)
        stop(link)
def workbench_peer(conn):
    # Darwin SOL_LOCAL / LOCAL_PEERPID. Only the current user's workbench
    # may request the mouse helper, never an arbitrary local socket client.
    import ctypes as c
    lib=c.CDLL(None)
    uid=c.c_uint32()
    gid=c.c_uint32()
    if lib.getpeereid(conn.fileno(),c.byref(uid),c.byref(gid)) or uid.value!=os.getuid():return False
    pid=conn.getsockopt(0,2)
    path=c.create_string_buffer(4096)
    target=Path.home()/'Applications/CubeRoot Dev.app/Contents/MacOS/Launch'
    return pid>1 and lib.proc_pidpath(pid,path,len(path))>0 and os.fsdecode(path.value)==str(target)

def parked(link=None,events=None,viewer=False):
    sent=published=0
    reply=time.monotonic()
    # The existing Display agent owns Accessibility. Its normal Windows input
    # and file transfer loop is stopped. Never open a network listener.
    path=home/'mini-pointer.sock'
    if path.exists():
        if not stat.S_ISSOCK(path.lstat().st_mode):raise OSError('Unexpected pointer endpoint')
        path.unlink()
    pointer=None
    with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as server:
        server.bind(str(path))
        try:
            path.chmod(0o600)
            server.listen(1)
            server.settimeout(.012 if link else .04)
            while os.getppid()!=1 and casting():
                now=time.monotonic()
                if link:
                    if not warm_lease():
                        if not casting():break
                        return False
                    if now-reply>5:return False
                    while not events.empty():
                        line=events.get_nowait()
                        if line is None:return False
                        if line==b'hello':viewer=True
                        if line in (b'off',b'auto',b'on'):
                            save('mode',line.decode())
                            return False
                        if line in (b'p',b'hello'):reply=now
                    if viewer and now-sent>=.5:
                        # 12 requests Mini. The receiver disables Pro input first.
                        link.stdin.write(struct.pack('!I',12))
                        link.stdin.flush()
                        sent=now
                enabled=perms()[-1:]==['1'] and not (home/'hold').exists()
                if pointer and (pointer.poll() is not None or not enabled):
                    stop(pointer)
                    pointer=None
                if now-published>=.25:
                    status('projecting',pointer='mini' if pointer else '')
                    published=now
                try:conn,_=server.accept()
                except socket.timeout:continue
                with conn:
                    if not enabled or pointer or not workbench_peer(conn) or not casting():continue
                    pointer=sp.Popen([home/'Pointer','--mini'],stdin=conn,stdout=conn)
        finally:
            path.unlink(missing_ok=True)
            if pointer:
                try:pointer.wait(.3)
                except sp.TimeoutExpired:stop(pointer)
    return viewer and sent>0 and link.poll() is None

signal.signal(signal.SIGTERM,lambda *_:sys.exit())
if sys.argv[1] in ('--project','--extend'):
    try:sys.exit(project(sys.argv[1]=='--extend'))
    except (OSError,ValueError):sys.exit(1)
while os.getppid()!=1:
    if casting() and not warm_lease():
        status('projecting')
        try:parked()
        except OSError as exc:
            print('Pointer unavailable:',exc,file=sys.stderr)
            time.sleep(.4)
        continue
    status('waiting')
    started=time.monotonic()
    try:run()
    except (OSError,ValueError):pass
    status('waiting')
    if casting() and not warm_lease():continue
    # A genuine connection failure still backs off. New leases wake promptly.
    until=time.monotonic()+(.3 if time.monotonic()-started>2 else 1.5)
    while time.monotonic()<until and not casting():time.sleep(.04)
    if casting() and warm_lease():time.sleep(.25)
