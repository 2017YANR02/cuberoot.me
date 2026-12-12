"""One file per operation. Only random transfer IDs cross the SMB boundary."""
import os,sys,stat,re,time,subprocess as sp,shlex,tempfile
from pathlib import Path

# Runs on the paired mini only. Use the existing user-only mount and its local
# SMB login if macOS has dropped it. Never pass credentials to either peer.
RELAY=r'''
import sys,os,re,pty,select,time,shutil,subprocess as sp,fcntl
from pathlib import Path
root=Path.home()/'Library/Caches/CubeRoot-Users'
def connected():
    return any(s.startswith('//') and '@192.168.247.1/Users on '+str(root)+' (smbfs,' in s
               for s in sp.check_output(['/sbin/mount'],text=True).splitlines())
if not connected():
    root.mkdir(exist_ok=True,mode=0o700)
    with (root.parent/'CubeRoot-Users.lock').open('a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        if not connected():
            assert not root.is_symlink() and not os.path.ismount(root)
            account=(Path.home()/'Developer/cuberoot.me/.password.md').read_text().split('Windows 直连 SMB（Mac mini）')[-1].split('\n#')[0]
            pw=re.search(r'账户密码[:：] *(.+)',account).group(1).strip().strip(chr(96)).encode()
            pid,fd=pty.fork()
            if not pid:os.execl('/sbin/mount_smbfs','mount_smbfs','-o','nobrowse','//CubeRoot@192.168.247.1/Users',str(root))
            while select.select([fd],[],[],8)[0]:
                try:b=os.read(fd,1024)
                except OSError:break
                if not b:break
                if b'assword' in b and pw:os.write(fd,pw+b'\n');pw=b''
            os.close(fd)
            os.waitpid(pid,0)
if not connected():sys.exit(2)
base=root/'CubeRoot/AppData/Local/CubeRootCross/Transfers'
cmd,token=sys.argv[1:]
if not re.fullmatch('[0-9a-f]{32}',token):sys.exit(3)
base.mkdir(exist_ok=True)
if base.is_symlink():sys.exit(5)
def item(ext):return base/(token+'.'+ext)
def emit(*args):print(*args,flush=True)
def remove(ext):
    try:item(ext).unlink()
    except FileNotFoundError:pass
def digest(path,n):
    import hashlib
    h=hashlib.sha256()
    with path.open('rb') as f:
        while n:
            b=f.read(min(n,1048576))
            if not b:raise EOFError()
            h.update(b);n-=len(b)
    return h.hexdigest()
if cmd=='clean':
    for ext in ['out','treeout','error']:remove(ext)
elif cmd=='cancel':
    if not item('ok').exists():
        item('stop').touch()
        for ext in ['partial','out','treeout']:remove(ext)
elif cmd=='push':
    import hashlib
    if item('ok').exists():emit('OK');sys.exit()
    if item('error').exists():emit('ERROR');sys.exit()
    if not (item('in').exists() or item('treein').exists()):
        fpath=item('partial')
        if fpath.is_symlink():sys.exit(5)
        if not fpath.exists():fpath.touch(exist_ok=False)
        offset=fpath.stat().st_size
        emit('OFFSET',offset,digest(fpath,offset))
        start,length,kind=sys.stdin.buffer.readline(96).split()
        start,length=int(start),int(length)
        if start not in (offset,0) or length<start or kind not in (b'in',b'treein'):sys.exit(6)
        with fpath.open('r+b') as out:
            out.truncate(start);out.seek(start)
            left=length-start
            while left:
                data=sys.stdin.buffer.read(min(1048576,left))
                if not data:sys.exit(7)
                out.write(data);left-=len(data)
        if sys.stdin.buffer.readline(16)!=b'COMMIT\n':sys.exit(7)
        fpath.rename(item(kind.decode()))
    emit('SAVING')
    for i in range(2400):
        if item('ok').exists():emit('OK');break
        if item('error').exists():emit('ERROR');break
        time.sleep(.25)
elif cmd=='pull':
    for i in range(2400):
        file=item('treeout') if item('treeout').is_file() else item('out')
        if file.is_file():break
        if item('error').exists():emit('ERROR');sys.exit()
        time.sleep(.25)
    if file.is_symlink():sys.exit(5)
    with file.open('rb') as f:
        length=os.fstat(f.fileno()).st_size
        emit('FILE',length,file.suffix[1:])
        start=int(sys.stdin.buffer.readline(32))
        if start<0 or start>length:sys.exit(6)
        emit(digest(file,start))
        start=int(sys.stdin.buffer.readline(32))
        if start<0 or start>length:sys.exit(6)
        f.seek(start)
        shutil.copyfileobj(f,sys.stdout.buffer,1048576)
else:sys.exit(3)
'''
def ssh_command(action,token):
    return ['/usr/bin/ssh','-T','-oBatchMode=yes','-oHostname=192.168.248.2','-oBindInterface=bridge0',
         '-oConnectTimeout=4','-oServerAliveInterval=4','-oServerAliveCountMax=2','mini',
         '/usr/bin/python3 -c '+shlex.quote(RELAY)+' '+action+' '+token]
import json,fcntl,ctypes,errno,hashlib,zipfile,shutil,signal,threading
ROOT=Path.home()/'Library/Application Support/CubeRoot Devices/Transfers'
BLOCK=1024*1024
class Stopped(Exception):pass
class Invalid(Exception):pass

def safe(name):
    if not name or name in ('.','..') or any(ord(c)<32 or c in '/\\:*?"<>|' for c in name) or name.endswith((' ','.')) or re.match(r'^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)',name,re.I):
        raise Invalid('文件名与 Windows 不兼容')
    return name

def regular(p):
    f=os.fdopen(os.open(p,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK),'rb')
    if not stat.S_ISREG(os.fstat(f.fileno()).st_mode):
        f.close();raise Invalid('不支持特殊文件')
    return f

def publish(src,target):
    libc=ctypes.CDLL(None,use_errno=True)
    for n in range(1,1000):
        path=target if n==1 else target.with_name(target.stem+' ('+str(n)+')'+target.suffix)
        if libc.renamex_np(os.fsencode(src),os.fsencode(path),4)==0:return path
        if ctypes.get_errno()!=errno.EEXIST:raise OSError(ctypes.get_errno(),'rename')
    raise FileExistsError()

class Job:
    def __init__(self,key):
        if not re.fullmatch('[0-9a-f]{32}',key):raise ValueError()
        self.key=key
        ROOT.mkdir(parents=True,exist_ok=True,mode=0o700)
        self.file=ROOT/(key+'.json')
        self.control=ROOT/(key+'.control')
        self.archive=ROOT/(key+'.zip')
        self.process=None
        self.last=0;self.progress=0;self.rate=0
    def save(self,status,error='',force=True):
        now=time.monotonic()
        if not force and now-self.last<.24:return
        count=self.record['done']
        if status=='running' and self.record.get('status')=='running' and count>=self.progress:
            self.rate=int((count-self.progress)/max(.01,now-self.last))
        else:self.rate=0
        self.progress=count;self.last=now
        self.record.update(status=status,error=error,updated=time.time(),speed=self.rate,pid=os.getpid())
        tmp=self.file.with_suffix('.next')
        tmp.write_text(json.dumps(self.record,ensure_ascii=False))
        tmp.replace(self.file)
    def check(self):
        if self.control.exists():raise Stopped()
    def digest(self,f,n):
        h=hashlib.sha256();f.seek(0)
        while n:
            self.check()
            b=f.read(min(n,BLOCK))
            if not b:raise EOFError()
            h.update(b);n-=len(b)
        return h.hexdigest()
    def pipe(self,src,dst,n,network=False):
        while n:
            self.check()
            b=src.read(min(n,BLOCK))
            if not b:raise EOFError()
            dst.write(b);n-=len(b)
            if network:
                self.record['done']+=len(b);self.save('running',force=False)
    def pack(self,src):
        if self.archive.exists():return
        fn=self.archive.with_suffix('.packing')
        try:
            with zipfile.ZipFile(fn,'x',compression=zipfile.ZIP_STORED,allowZip64=True) as z:
                def add(folder,prefix):
                    self.check()
                    for p in folder.iterdir():
                        self.check()
                        name=prefix+safe(p.name)
                        if p.is_symlink():raise Invalid('目录中有符号链接，已停止')
                        if p.is_dir():
                            z.writestr(name+'/',b'');add(p,name+'/')
                        else:
                            with regular(p) as f,z.open(name,'w',force_zip64=True) as out:
                                self.pipe(f,out,os.fstat(f.fileno()).st_size)
                add(src,'')
            fn.replace(self.archive)
        finally:fn.unlink(missing_ok=True)
    def unpack(self):
        tree=self.tmp.with_suffix('.unpack')
        if tree.exists():shutil.rmtree(tree)
        tree.mkdir(mode=0o700)
        try:
            with zipfile.ZipFile(self.tmp) as z:
                if len(z.infolist())>200000 or sum(i.file_size for i in z.infolist())>shutil.disk_usage(tree).free:
                    raise Invalid('文件过多或磁盘空间不足')
                for entry in z.infolist():
                    self.check()
                    if stat.S_ISLNK(entry.external_attr>>16):raise Invalid('不支持符号链接')
                    parts=entry.filename.rstrip('/').split('/')
                    dest=tree.joinpath(*(safe(c) for c in parts))
                    if entry.is_dir():dest.mkdir(parents=True,exist_ok=True);continue
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    with z.open(entry) as f,dest.open('xb') as out:self.pipe(f,out,entry.file_size)
            result=publish(tree,self.path)
            self.tmp.unlink(missing_ok=True)
            return result
        finally:
            if tree.exists():shutil.rmtree(tree)
    def remote(self,action):
        return ssh_command(action,self.key)
    def send(self,*args):
        self.process.stdin.write((' '.join(map(str,args))+'\n').encode());self.process.stdin.flush()
    def read(self):
        line=self.process.stdout.readline(200).decode().split()
        if not line:raise EOFError()
        if line[0]=='ERROR':raise Invalid('Windows 端处理失败')
        return line
    def start(self,action):
        self.process=sp.Popen(self.remote(action),stdin=sp.PIPE,stdout=sp.PIPE,stderr=sp.DEVNULL)
    def end(self):
        p=self.process;self.process=None
        if not p:return
        if p.poll() is None:p.terminate()
        try:p.wait(timeout=2)
        except sp.TimeoutExpired:p.kill();p.wait()
        p.stdout.close();p.stdin.close()
    def push(self):
        safe(self.path.name)
        if self.path.is_symlink():raise Invalid('不支持链接')
        tree=self.archive.exists() or self.path.is_dir()
        if tree:self.pack(self.path)
        self.start('push')
        line=self.read()
        if line[0]=='OFFSET':
            with regular(self.archive if tree else self.path) as f:
                meta=os.fstat(f.fileno());size=meta.st_size
                start=int(line[1])
                if start>size or self.digest(f,start)!=line[2]:start=0
                f.seek(start);self.send(start,size,'treein' if tree else 'in')
                self.record.update(done=start,total=size);self.save('running')
                self.pipe(f,self.process.stdin,size-start,True)
                if os.fstat(f.fileno()).st_mtime_ns!=meta.st_mtime_ns:raise Invalid('传输期间文件已变化')
                self.check();self.send('COMMIT')
            line=self.read()
        if line[0]=='SAVING':
            self.record['done']=self.record['total'];self.save('saving')
            line=self.read()
        if line!=['OK']:raise EOFError()
        self.archive.unlink(missing_ok=True)
    def pull(self):
        self.start('pull')
        tag,size,kind=self.read();size=int(size)
        if tag!='FILE' or kind not in ('out','treeout') or size<0:raise Invalid('文件信息无效')
        fd=os.open(self.tmp,os.O_CREAT|os.O_RDWR|os.O_NOFOLLOW,0o600)
        with os.fdopen(fd,'r+b') as out:
            if not stat.S_ISREG(os.fstat(fd).st_mode) or os.fstat(fd).st_nlink!=1:raise Invalid('临时文件无效')
            start=min(size,os.fstat(fd).st_size);self.send(start)
            if self.digest(out,start)!=self.read()[0]:start=0
            self.send(start);out.truncate(start);out.seek(start)
            self.record.update(done=start,total=size);self.save('running')
            self.pipe(self.process.stdout,out,size-start,True)
            if self.process.wait():raise IOError()
        self.check();self.record['done']=size;self.save('saving')
        result=self.unpack() if kind=='treeout' else publish(self.tmp,self.path)
        self.record['result']=str(result)
    def watch(self,stop):
        while not stop.wait(.18):
            p=self.process
            if p and self.control.exists() and self.record.get('status')!='saving':
                try:p.terminate()
                except ProcessLookupError:pass
    def clean(self,action):
        try:sp.run(self.remote(action),timeout=10,stdin=sp.DEVNULL,stdout=sp.DEVNULL,stderr=sp.DEVNULL)
        except Exception:pass
    def run(self,action,path=None):
        with self.file.with_suffix('.lock').open('a') as lock:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            if action in ('resume','cancel'):
                self.record=json.loads(self.file.read_text())
                if self.record['status'] in ('complete','cancelled'):return
                if action=='resume':self.control.unlink(missing_ok=True)
                else:self.control.write_text('cancel')
            elif action in ('push','pull') and path and not self.file.exists():
                self.record=dict(id=self.key,action=action,name=Path(path).name,path=str(path),peer='Alienware M17 R4',done=0,total=0,result='',status='queued')
            else:raise ValueError()
            self.path=Path(self.record['path'])
            self.tmp=self.path.with_name('.cuberoot-'+self.key+'.part')
            op=self.record['action'];self.save('preparing')
            stop=threading.Event()
            threading.Thread(target=self.watch,args=(stop,),daemon=True).start()
            try:
                self.check()
                if op=='push':self.push()
                elif op=='pull':self.pull()
                else:raise ValueError()
                self.save('complete')
                if op=='pull':self.clean('clean')
            except Exception as exc:
                cmd=self.control.read_text().strip() if self.control.exists() else ''
                if cmd=='cancel':
                    if op=='pull':self.tmp.unlink(missing_ok=True)
                    self.archive.unlink(missing_ok=True);self.save('cancelled');self.clean('cancel')
                elif cmd=='pause':self.save('paused')
                else:
                    error=str(exc) if isinstance(exc,Invalid) else '检查磁盘空间、文件权限和有线连接后继续'
                    self.save('failed',error)
                raise
            finally:
                stop.set();self.end()
if __name__=='__main__':
    try:Job(sys.argv[2]).run(sys.argv[1],*sys.argv[3:])
    except Exception:sys.exit(1)
