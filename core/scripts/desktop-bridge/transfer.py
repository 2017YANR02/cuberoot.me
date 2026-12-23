"""Drag and drop. Windows accepts an opaque transfer ID, never a remote source path."""
import os,sys,stat,re,time,subprocess as sp,shlex,base64,unicodedata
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
        for ext in ['partial','out','treeout','source']:remove(ext)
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
    if action in ('fetch','receive','discard'):
        proxy='exec /usr/bin/ssh -T -oBatchMode=yes -oHostname=192.168.248.2 -oBindInterface=bridge0 -oConnectTimeout=4 -W 192.168.247.1:22 mini'
        return ['/usr/bin/ssh','-T','-oBatchMode=yes','-oProxyCommand='+proxy,'-oConnectTimeout=6',
                '-oServerAliveInterval=4','-oServerAliveCountMax=2','win',
                r'%LOCALAPPDATA%\CubeRootCross\CubeRootCross.exe '+action+' '+token]
    return ['/usr/bin/ssh','-T','-oBatchMode=yes','-oHostname=192.168.248.2','-oBindInterface=bridge0',
         '-oConnectTimeout=4','-oServerAliveInterval=4','-oServerAliveCountMax=2','mini',
         '/usr/bin/python3 -c '+shlex.quote(RELAY)+' '+action+' '+token]
import json,fcntl,ctypes,errno,hashlib,zipfile,shutil,signal,threading
ROOT=Path.home()/'Library/Application Support/CubeRoot Devices/Transfers'
PROGRESS_HELPER=Path.home()/'Applications/CubeRoot Dev.app/Contents/MacOS/TransferProgress'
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

class NamedDestination:
    """Reserve the Finder name up front. Never adopt or recursively remove user files."""
    def __init__(self,job):
        self.journal=job.file.with_suffix('.owned')
        self.root=job.path
        self.owned={}
        if self.journal.exists():
            with self.journal.open() as log:
                for line in log:
                    parts,identity=json.loads(line)
                    dest=self.root.joinpath(*(safe(part) for part in parts))
                    self.owned[dest]=identity

    @staticmethod
    def identity(meta):
        if stat.S_ISDIR(meta.st_mode):return [meta.st_dev,meta.st_ino]
        if stat.S_ISREG(meta.st_mode) and meta.st_nlink==1:
            return [meta.st_dev,meta.st_ino,meta.st_size,meta.st_mtime_ns]
        raise Invalid('目标文件类型已变化')

    def remember(self,dest,meta):
        identity=self.identity(meta)
        self.owned[dest]=identity
        with self.journal.open('a') as log:
            log.write(json.dumps([dest.relative_to(self.root).parts,identity])+'\n')

    def verify(self,dest,meta):
        if self.identity(meta)!=self.owned.get(dest):
            raise Invalid('目标文件已变化，请取消后重新拖入')

    def verify_parents(self,dest):
        # The visible folder may have been moved or replaced while copying.
        while dest!=self.root:
            dest=dest.parent
            self.verify(dest,dest.lstat())

    def reserve(self,job,folder):
        if self.root in self.owned:
            self.verify(self.root,self.root.lstat())
            return
        target=job.path
        for n in range(1,1000):
            stem,ext=(target.name,'') if folder else (target.stem,target.suffix)
            dest=target if n==1 else target.with_name(stem+' ('+str(n)+')'+ext)
            try:
                if folder:dest.mkdir(mode=0o700)
                else:os.close(os.open(dest,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600))
            except FileExistsError:continue
            self.root=job.path=dest
            job.record.update(path=str(dest),name=dest.name)
            job.save('listing')
            self.remember(dest,dest.lstat())
            return
        raise FileExistsError()

    def cancel(self):
        # Only descend through directories that still belong to this job. rmdir
        # deliberately leaves any folder containing unrelated additions intact.
        verified=set()
        for dest,identity in self.owned.items():
            if dest!=self.root and dest.parent not in verified:continue
            try:
                meta=dest.lstat()
                if self.identity(meta)!=identity:continue
                if stat.S_ISDIR(meta.st_mode):verified.add(dest)
                else:dest.unlink()
            except (FileNotFoundError,Invalid):continue
        for dest in sorted(verified,key=lambda p:len(p.parts),reverse=True):
            try:dest.rmdir()
            except OSError as exc:
                if exc.errno not in (errno.ENOENT,errno.ENOTEMPTY):raise
        self.journal.unlink(missing_ok=True)


def finder_state(dest):
    return dest.name.casefold() in ('.ds_store','._.ds_store')

def completion_sound():
    # Independent of the optional panel. Avoid overlapping sounds for rapid drops.
    try:
        with (ROOT/'sound.lock').open('a') as lock:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            sp.Popen([PROGRESS_HELPER,'--copy-complete'],stdin=sp.DEVNULL,stdout=sp.DEVNULL,stderr=sp.DEVNULL,
                     pass_fds=(lock.fileno(),),start_new_session=True)
    except OSError:pass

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
    def stream_push(self):
        self.start('receive')
        reply=self.read()
        if reply==['OK']:
            self.record['done']=self.record['total']
            return
        if reply==['EXPIRED']:raise Invalid('拖放已失效，请从 Mac 重新拖入')
        if reply!=['STREAM1']:raise Invalid('请更新 Windows 接收器')
        self.save('listing')
        entries=[];manifest=bytearray();seen=set()
        def visit(path,relative):
            self.check()
            st=path.lstat()
            folder=stat.S_ISDIR(st.st_mode)
            if not folder and not stat.S_ISREG(st.st_mode):raise Invalid('不支持链接或特殊文件')
            size=-1 if folder else st.st_size
            key=unicodedata.normalize('NFC',relative).casefold()
            if key in seen:raise Invalid('Windows 目标文件名重复')
            seen.add(key)
            manifest.extend(('%d %d '%(size,st.st_mtime_ns)).encode()+base64.b64encode(relative.encode())+b'\n')
            entries.append((path,size,st.st_mtime_ns,st.st_dev,st.st_ino))
            if len(entries)>200000 or len(manifest)>64*1024*1024:raise Invalid('文件列表过大')
            if folder:
                for child in sorted(path.iterdir()):
                    if finder_state(child):continue
                    name=safe(child.name)
                    visit(child,relative+'/'+name if relative else name)
        safe(self.path.name)
        visit(self.path,'')
        total=sum(max(0,e[1]) for e in entries)
        self.process.stdin.write(len(manifest).to_bytes(4,'little')+manifest)
        self.process.stdin.flush()
        line=self.read()
        if line==['SPACE']:raise Invalid('Windows 目标磁盘空间不足')
        if line==['CHANGED']:raise Invalid('源文件已变化，请取消后重新拖入')
        if line==['DESTINATION']:raise Invalid('目标文件已变化，请取消后重新拖入')
        if len(line)!=2 or line[0]!='OFFSET':raise EOFError()
        start=int(line[1])
        if start<0 or start>total:raise Invalid('无效的续传位置')
        self.record.update(done=start,total=total);self.save('running')
        skip=start
        for path,size,stamp,device,inode in entries:
            self.check()
            if size<0:continue
            offset=min(skip,size);skip-=offset
            if offset==size:continue
            with regular(path) as f:
                before=os.fstat(f.fileno())
                if (before.st_size,before.st_mtime_ns,before.st_dev,before.st_ino)!=(size,stamp,device,inode):
                    raise Invalid('传输期间文件已变化')
                f.seek(offset)
                self.pipe(f,self.process.stdin,size-offset,True)
                after=os.fstat(f.fileno())
                if after.st_size!=size or after.st_mtime_ns!=stamp:raise Invalid('传输期间文件已变化')
        self.check()
        if self.record['done']!=total:raise EOFError()
        self.save('saving');self.send('COMMIT')
        if self.read()!=['OK']:raise EOFError()

    def discard_push(self):
        # A paused writer may still be closing its last handle after SSH disconnects.
        self.end()
        for _ in range(4):
            try:
                response=sp.check_output(self.remote('discard'),timeout=8,stdin=sp.DEVNULL,stderr=sp.DEVNULL).strip()
                if response==b'OK':return 'complete'
                if response in (b'STOPPED',b'EXPIRED'):return 'cancelled'
            except (OSError,sp.SubprocessError):pass
            time.sleep(.25)
        self.save('failed','连接 Windows 后再点取消，以清理未传完的文件')
        raise Invalid('未能清理 Windows 上的文件')

    def legacy_push(self):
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
    def stream_pull(self):
        self.start('fetch')
        header=self.read()
        if header==['EXPIRED']:raise Invalid('拖放已失效，请从 Windows 重新拖入')
        if header!=['STREAM1']:raise Invalid('请更新 Windows 接收器')
        self.save('listing')
        # Only names, lengths and write times cross the wire before the first byte.
        entries=[];seen=set();folders=set();total=0
        manifest=bytearray()
        while True:
            self.check()
            line=self.process.stdout.readline(131072)
            if line.rstrip(b'\r\n')==b'END':break
            if not line.endswith(b'\n'):raise EOFError()
            if len(entries)>=200000 or len(manifest)+len(line)>64*1024*1024:
                raise Invalid('文件列表过大')
            size,stamp,name=line.rstrip(b'\r\n').split(b' ')
            size=int(size)
            name=base64.b64decode(name,validate=True).decode('utf-8')
            parts=tuple(safe(x) for x in name.split('/')) if name else ()
            key=unicodedata.normalize('NFC',name).casefold()
            if (size < -1 or key in seen or (parts and parts[:-1] not in folders)):
                raise Invalid('目录路径无效或文件重名')
            seen.add(key)
            if size<0:folders.add(parts)
            else:total+=size
            manifest.extend(line)
            entries.append((parts,size))
        if not entries:raise Invalid('没有收到文件信息')
        if entries[0][0]:raise Invalid('缺少根目录')
        if self.listing.exists():
            if self.listing.read_bytes()!=manifest:raise Invalid('源文件已变化，请取消后重新拖入')
        else:
            if not self.named and self.stream.exists():raise Invalid('临时文件已存在')
            with self.listing.open('xb') as f:f.write(manifest)
        if self.named:
            self.named.reserve(self,entries[0][1]<0)
            self.stream=self.named.root
        entries=[(self.stream.joinpath(*parts),size) for parts,size in entries]
        # Only a contiguous prefix may be resumed. Do not read file contents again.
        start=0;partial=False
        for dest,size in entries:
            self.check()
            if size<0:
                if self.named:
                    if dest not in self.named.owned:
                        self.named.verify_parents(dest)
                        dest.mkdir(mode=0o700)
                        self.named.remember(dest,dest.lstat())
                    self.named.verify(dest,dest.lstat())
                else:
                    if dest.is_symlink():raise Invalid('临时目录无效')
                    dest.mkdir(mode=0o700,exist_ok=True)
                continue
            # Finder creates/rewrites .DS_Store as soon as the user opens a folder.
            # Keep wire offsets intact without ever opening the local view settings.
            if dest!=self.stream and finder_state(dest):
                if not partial:start+=size
                continue
            try:meta=dest.lstat()
            except FileNotFoundError:
                if self.named and dest in self.named.owned:raise Invalid('已传文件被移走')
                if size:partial=True
                continue
            if self.named:self.named.verify(dest,meta)
            if (not stat.S_ISREG(meta.st_mode) or meta.st_nlink!=1 or meta.st_size>size
                    or (partial and meta.st_size)):raise Invalid('目标文件已变化，请取消后重新拖入')
            start+=meta.st_size
            if meta.st_size<size:partial=True
        if total-start>shutil.disk_usage(self.path.parent).free:
            raise Invalid('Mac 目标磁盘空间不足')
        self.record.update(done=start,total=total);self.save('running')
        self.send(start)
        skip=start
        for dest,size in entries:
            self.check()
            if size<0:continue
            offset=min(skip,size);skip-=offset
            if size and offset==size:continue
            if dest!=self.stream and finder_state(dest):
                with open(os.devnull,'wb') as sink:self.pipe(self.process.stdout,sink,size-offset,True)
                continue
            if self.named:self.named.verify_parents(dest)
            flags=os.O_WRONLY|os.O_NOFOLLOW|os.O_NONBLOCK
            if not self.named:flags|=os.O_CREAT
            elif dest not in self.named.owned:flags|=os.O_CREAT|os.O_EXCL
            fd=os.open(dest,flags,0o600)
            with os.fdopen(fd,'wb') as out:
                meta=os.fstat(fd)
                if not stat.S_ISREG(meta.st_mode) or meta.st_nlink!=1 or meta.st_size!=offset:
                    raise Invalid('目标文件已变化')
                if self.named and dest in self.named.owned:self.named.verify(dest,meta)
                out.seek(offset)
                try:self.pipe(self.process.stdout,out,size-offset,True)
                finally:
                    out.flush()
                    if self.named:self.named.remember(dest,os.fstat(fd))
                if os.fstat(fd).st_size!=size:raise Invalid('写入未完成')
        if self.named:
            for dest in self.named.owned:self.named.verify(dest,dest.lstat())
        if self.read()!=['DONE'] or self.record['done']!=total:raise EOFError()
        self.check();self.save('saving')
        self.record['result']=str(self.stream if self.named else publish(self.stream,self.path))
        try:
            if self.named:self.named.journal.unlink(missing_ok=True)
            self.listing.unlink(missing_ok=True)
            self.send('SAVED')
            self.process.wait(timeout=3)
        except (OSError,sp.TimeoutExpired):pass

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
    def copy_slot(self):
        # Publish the whole selection before throttling disk and network traffic.
        while True:
            self.check()
            for n in range(3):
                slot=(ROOT/('copy-%d.lock'%n)).open('a')
                try:
                    fcntl.flock(slot,fcntl.LOCK_EX|fcntl.LOCK_NB)
                    return slot
                except BlockingIOError:slot.close()
            time.sleep(.15)
    def run(self,action,path=None,batch=None):
        with self.file.with_suffix('.lock').open('a') as lock:
            fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
            if action in ('start','resume','cancel'):
                self.record=json.loads(self.file.read_text())
                pending=self.record.pop('awaitingWorker',False)
                if action=='start':
                    # Only the registering Pointer can hand off this job, once.
                    # Keep pause/cancel requests made while waiting in its queue.
                    if not (pending and self.record['pid']==os.getppid() and self.record['id']==self.key
                            and self.record['status']=='queued' and self.record['action'] in ('pull','push')):
                        raise ValueError()
                elif self.record['status'] in ('complete','cancelled'):return
                elif action=='resume':self.control.unlink(missing_ok=True)
                else:self.control.write_text('cancel')
            elif action in ('push','pull') and path and not self.file.exists():
                self.record=dict(id=self.key,action=action,name=Path(path).name,path=str(path),peer='Alienware M17 R4',done=0,total=0,result='',status='queued')
            else:raise ValueError()
            if action in ('pull','push'):
                self.record.update(stream=True,named=action=='pull',batch=batch or self.key)
            self.path=Path(self.record['path'])
            self.named=NamedDestination(self) if self.record.get('named') else None
            self.listing=self.file.with_suffix('.list')
            self.stream=self.path.with_name('.cuberoot-'+self.key+'.stream')
            self.tmp=self.path.with_name('.cuberoot-'+self.key+'.part')
            op=self.record['action'];self.save('queued')
            slot=None
            if op in ('pull','push') and action!='cancel':
                # An optional observer, independent of the transfer and Dev's main window.
                try:
                    observer=sp.Popen([PROGRESS_HELPER,self.key],stdin=sp.DEVNULL,stdout=sp.DEVNULL,
                                      stderr=sp.DEVNULL,start_new_session=True)
                    threading.Thread(target=observer.wait,daemon=True).start()
                except (OSError,RuntimeError):pass
            stop=threading.Event()
            threading.Thread(target=self.watch,args=(stop,),daemon=True).start()
            try:
                self.check()
                slot=self.copy_slot()
                self.save('preparing')
                if op=='push' and self.record.get('stream'):self.stream_push()
                elif op=='push':self.legacy_push()
                elif op=='pull' and self.record.get('stream'):self.stream_pull()
                elif op=='pull':self.pull()  # Transfers queued by the previous receiver.
                else:raise ValueError()
                self.save('complete')
                completion_sound()
                if op=='pull' and not self.record.get('stream'):self.clean('clean')
            except Exception as exc:
                cmd=self.control.read_text().strip() if self.control.exists() else ''
                if cmd=='cancel':
                    if op=='push' and self.record.get('stream'):
                        state=self.discard_push()
                        self.save(state)
                        if state=='complete':completion_sound();return
                        raise
                    if op=='pull' and self.record.get('stream'):
                        if self.listing.exists():
                            if self.named:self.named.cancel()
                            elif self.stream.is_dir() and not self.stream.is_symlink():shutil.rmtree(self.stream)
                            else:self.stream.unlink(missing_ok=True)
                            self.listing.unlink()
                    elif op=='pull':self.tmp.unlink(missing_ok=True)
                    self.archive.unlink(missing_ok=True);self.save('cancelled');self.clean('cancel')
                elif cmd=='pause':self.save('paused')
                else:
                    error=str(exc) if isinstance(exc,Invalid) else '检查磁盘空间、文件权限和有线连接后继续'
                    self.save('failed',error)
                raise
            finally:
                if slot:slot.close()
                stop.set();self.end()
if __name__=='__main__':
    try:Job(sys.argv[2]).run(sys.argv[1],*sys.argv[3:])
    except Exception:sys.exit(1)
