// .NET Framework 4.x. Standard foreground WinForms input only. No global input hooks.
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.IO.Pipes;
using System.Drawing;
using System.Drawing.Imaging;
using System.Drawing.Drawing2D;
using System.Threading;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Security.Principal;
using System.Security.AccessControl;
using System.Windows.Forms;
using System.Text;
using System.Threading.Tasks;

class Cross : Form {
    const string DisplayName="Alienware M17 R4";
    const string PipeName="CubeRoot.Cross.Display.3";
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr hwnd,int id,uint mods,uint key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr hwnd,int id);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("kernel32.dll")] static extern bool GetNamedPipeServerProcessId(Microsoft.Win32.SafeHandles.SafePipeHandle pipe,out uint pid);
    [DllImport("kernel32.dll")] static extern IntPtr GetStdHandle(int id);
    static int Bridge(string name) {
        using(var replies=new NamedPipeClientStream(".",name+"Ack",PipeDirection.In,PipeOptions.Asynchronous,TokenImpersonationLevel.Identification))
        using(var pipe=new NamedPipeClientStream(".",name,PipeDirection.Out,PipeOptions.Asynchronous,TokenImpersonationLevel.Identification)){
            pipe.Connect(4000);replies.Connect(4000);
            uint pid;
            if(!GetNamedPipeServerProcessId(pipe.SafePipeHandle,out pid))return 2;
            uint peer;if(!GetNamedPipeServerProcessId(replies.SafePipeHandle,out peer)||peer!=pid)return 4;
            var owner=Process.GetProcessById((int)pid);
            if(!String.Equals(owner.MainModule.FileName,Application.ExecutablePath,StringComparison.OrdinalIgnoreCase))return 3;
            var output=Console.OpenStandardOutput();
            var input=new FileStream(new Microsoft.Win32.SafeHandles.SafeFileHandle(GetStdHandle(-10),false),FileAccess.Read,1,false);
            var task=Task.Run(()=>{try {
                var buf=new byte[32768];int n;
                while((n=input.Read(buf,0,buf.Length))>0){pipe.Write(buf,0,n);}
            } catch(IOException){}catch(Exception e){Report(e.GetType().Name);} finally {pipe.Dispose();replies.Dispose();}});
            var small=new byte[4096];int size;
            while((size=replies.Read(small,0,small.Length))>0){output.Write(small,0,size);output.Flush();}
        }
        return 0;
    }
    [STAThread] static int Main(string[] args){
        if(args.Length==1 && (args[0]=="bridge"||args[0]=="warm")){try{return Bridge(PipeName+(args[0]=="warm"?".Mini":""));}catch{return 1;}}
        bool created;
        using(var mutex=new Mutex(true,"Local\\CubeRoot.Cross.3",out created)){
            if(!created)return 0;
            SetProcessDPIAware();
            Application.EnableVisualStyles();
            using(var form=new Cross()){Application.Run();}
        }
        return 0;
    }
    readonly Bitmap back=new Bitmap(1920,1080,PixelFormat.Format32bppPArgb);
    readonly NotifyIcon icon=new NotifyIcon();
    readonly System.Windows.Forms.Timer timer=new System.Windows.Forms.Timer();
    readonly object gate=new object();
    NamedPipeServerStream channel;
    volatile bool connected, input, quitting;
    bool shown,hideCursor;
    volatile int state;
    int lastBeat=Environment.TickCount;
    int clickCount=1;
    bool hotkey;
    static int Number(byte[] data,int i){return (data[i]<<24)|(data[i+1]<<16)|(data[i+2]<<8)|data[i+3];}
    static void Read(Stream s,byte[] data,int n){
        for(int i=0;i<n;){int k=s.Read(data,i,n-i);if(k<=0)throw new EndOfStreamException();i+=k;}
    }
    void Send(string line){
        var b=Encoding.ASCII.GetBytes(line+"\n");
        lock(gate){try{if(channel!=null && connected && !projecting)channel.Write(b,0,b.Length);}catch(IOException){}catch(InvalidOperationException){}}
    }
    // DrawImageUnscaled still uses the physical size of a JPEG at the
    // destination DPI. Keep all three steps in the wire's pixel coordinates.
    internal static void DrawPixels(Graphics g,Image image,Rectangle dest){
        g.PageUnit=GraphicsUnit.Pixel;
        g.CompositingMode=CompositingMode.SourceCopy;
        g.InterpolationMode=dest.Size==image.Size?InterpolationMode.NearestNeighbor:InterpolationMode.HighQualityBicubic;
        g.PixelOffsetMode=PixelOffsetMode.Half;
        g.DrawImage(image,dest,0,0,image.Width,image.Height,GraphicsUnit.Pixel);
    }
    internal static Rectangle Fit(Size viewport,Size source){
        if(viewport.Width<=0||viewport.Height<=0)return Rectangle.Empty;
        double scale=Math.Min((double)viewport.Width/source.Width,(double)viewport.Height/source.Height);
        int w=Math.Max(1,(int)Math.Round(source.Width*scale)),h=Math.Max(1,(int)Math.Round(source.Height*scale));
        return new Rectangle((viewport.Width-w)/2,(viewport.Height-h)/2,w,h);
    }
    // Both streams use the same 1080p canvas. Only the selected pipe may
    // replace it, starting with a complete frame. All draws run on the UI thread.
    volatile bool switching;
    int switchedAt;
    void Decode(byte[] data,int count,bool mini=false,bool first=false){
        bool painted=false;
        int pos=0;
        var pieces=new System.Collections.Generic.List<Tuple<int,int,int,int>>();
        while(pos<count){
            if(pos+8>count)throw new InvalidDataException();
            int xy=Number(data,pos),size=Number(data,pos+4);pos+=8;
            if(size<1||size>count-pos||pieces.Count>=8)throw new InvalidDataException();
            pieces.Add(Tuple.Create(xy>>16,xy&65535,pos,size));pos+=size;
        }
        var patches=new Bitmap[pieces.Count];
        try{
            Parallel.For(0,pieces.Count,i=>{
                var p=pieces[i];
                using(var src=new MemoryStream(data,p.Item3,p.Item4,false,true))
                using(var img=Image.FromStream(src,false,false)){
                    if(p.Item1<0||img.Width+p.Item1>1920||img.Height+p.Item2>1080)throw new InvalidDataException();
                    patches[i]=new Bitmap(img.Width,img.Height,PixelFormat.Format32bppPArgb);
                    using(var g=Graphics.FromImage(patches[i]))DrawPixels(g,img,new Rectangle(Point.Empty,img.Size));
                }
            });
            Invoke((Action)(()=>{
                if(mini ? state!=12 : (state!=1&&state!=2&&state!=10))return;
                if(switching){
                    // Parallel encoders can finish strips in any order.
                    var coverage=new bool[1080];
                    for(int i=0;i<patches.Length;i++){
                        if(pieces[i].Item1!=0||patches[i].Width!=1920)throw new InvalidDataException();
                        for(int y=pieces[i].Item2;y<pieces[i].Item2+patches[i].Height;y++)coverage[y]=true;
                    }
                    if(Array.IndexOf(coverage,false)>=0)throw new InvalidDataException();
                }
                Rectangle area=Rectangle.Empty;
                using(var g=Graphics.FromImage(back)){
                    for(int i=0;i<patches.Length;i++){
                        var p=pieces[i];
                        var rect=new Rectangle(p.Item1,p.Item2,patches[i].Width,patches[i].Height);
                        DrawPixels(g,patches[i],rect);
                        area=area.IsEmpty?rect:Rectangle.Union(area,rect);
                    }
                }
                if(!shown || switching)PresentFullscreen();
                if(ClientSize==back.Size)Invalidate(area);else Invalidate();
                Update();
                bool refresh=geometry==null;
                painted=true;
                switching=false;
                if(refresh)RefreshCursor();
            }));
        }finally{foreach(var p in patches)if(p!=null)p.Dispose();}
        if(mini)WarmSend(first&&painted?"painted":"a");else Send("a");
    }
    static void Report(string msg){
        try{File.WriteAllText(Path.Combine(Path.GetDirectoryName(Application.ExecutablePath),"receiver.txt"),DateTime.Now.ToString()+" "+msg+"\r\n");}catch{}
    }
    volatile bool projecting;
    volatile Process encoder;
    void StopProject(){
        var p=encoder;
        if(p!=null)try{p.Kill();}catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
    }
    // A single, attended session. The same authenticated bridge carries either
    // Mac pixels or this Windows desktop, never both. No listening TCP port.
    void Project(NamedPipeServerStream pipe,NamedPipeServerStream replies){
        lock(gate){projecting=true;state=5;input=false;lastBeat=Environment.TickCount;}
        Invoke((Action)(()=>{
            Dismiss();
            icon.Text=DisplayName+" · 正在投屏到 Studio Display";
            icon.ShowBalloonTip(3000,DisplayName,"正在向 Studio Display 共享屏幕。按 Ctrl+Alt+F12 或使用托盘菜单停止。",ToolTipIcon.Info);
        }));
        var info=new ProcessStartInfo();
        var packages=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            @"Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe");
        var binaries=Directory.GetFiles(packages,"ffmpeg.exe",SearchOption.AllDirectories);
        if(binaries.Length==0)throw new FileNotFoundException("FFmpeg");
        Array.Sort(binaries,StringComparer.OrdinalIgnoreCase);
        info.FileName=binaries[binaries.Length-1];
        info.Arguments="-hide_banner -loglevel error -nostdin -f lavfi -i ddagrab=framerate=60:draw_mouse=1:dup_frames=1 "+
            "-an -c:v h264_nvenc -preset p4 -tune ull -rc constqp -qp 13 -g 60 -bf 0 -delay 0 -zerolatency 1 "+
            "-bsf:v h264_metadata=aud=insert -f h264 -flush_packets 1 pipe:1";
        info.UseShellExecute=false;info.CreateNoWindow=true;
        info.RedirectStandardOutput=true;info.RedirectStandardError=true;
        using(var p=Process.Start(info)){
            encoder=p;
            try {
                p.ErrorDataReceived+=(s,e)=>{if(!String.IsNullOrWhiteSpace(e.Data))Report(e.Data);};
                p.BeginErrorReadLine();
                var start=Encoding.ASCII.GetBytes("video\n");
                replies.Write(start,0,start.Length);
                var transfer=Task.Run(()=>{
                    try {p.StandardOutput.BaseStream.CopyTo(replies,32768);}
                    catch(IOException){}catch(ObjectDisposedException){}
                    finally {try{pipe.Dispose();}catch{}}
                });
                byte[] pulse=new byte[4];
                try {
                    while(!quitting){
                        Read(pipe,pulse,4);
                        if(Number(pulse,0)!=5)break;
                        lastBeat=Environment.TickCount;
                    }
                }finally{
                    StopProject();
                    transfer.Wait(1000);
                }
            }finally{StopProject();encoder=null;}
        }
    }
    // Only an Explorer FileDrop that reaches our edge can create a readable offer.
    // Paths stay on this computer. The peer sees only the names and one-use IDs.
    static readonly string transferDir=Path.Combine(Path.GetDirectoryName(Application.ExecutablePath),"Transfers");
    class Offered {
        public string path; public DateTime until;
    }
    readonly Dictionary<string,Offered> offers=new Dictionary<string,Offered>();
    readonly List<Tuple<string,string>> incoming=new List<Tuple<string,string>>();
    class Hover : Form {
        public Hover(){
            FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=false;TopMost=true;
            StartPosition=FormStartPosition.Manual;AutoScaleMode=AutoScaleMode.None;
        }
        protected override bool ShowWithoutActivation{get{return true;}}
        protected override CreateParams CreateParams{get{
            var p=base.CreateParams;p.ExStyle|=0x08000080;return p;
        }}
    }
    class Badge : Hover {
        public string title="";
        public bool returning;
        public Icon image;
        [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]
        struct Info {
            public IntPtr icon;public int index;public uint flags;
            [MarshalAs(UnmanagedType.ByValTStr,SizeConst=260)] public string display;
            [MarshalAs(UnmanagedType.ByValTStr,SizeConst=80)] public string type;
        }
        [DllImport("shell32.dll",CharSet=CharSet.Unicode)] static extern IntPtr SHGetFileInfo(string path,uint attrs,out Info info,uint size,uint flags);
        [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr icon);
        public Badge(){
            DoubleBuffered=true;BackColor=Color.FromArgb(38,39,43);Opacity=.96;
            Size=new Size(266,42);Font=new Font("Microsoft YaHei UI",10);
        }
        protected override CreateParams CreateParams{get{var p=base.CreateParams;p.ExStyle|=0x20;return p;}}
        public void Preview(string file,int count){
            title=count==1?file:file+"  +"+(count-1);
            Width=57+Math.Min(212,TextRenderer.MeasureText(title,Font,Size.Empty,TextFormatFlags.NoPrefix|TextFormatFlags.SingleLine).Width);
            if(image!=null){image.Dispose();image=null;}
            Info info;
            if(SHGetFileInfo(file,128,out info,(uint)Marshal.SizeOf(typeof(Info)),0x110)!=IntPtr.Zero&&info.icon!=IntPtr.Zero){
                image=(Icon)Icon.FromHandle(info.icon).Clone();DestroyIcon(info.icon);
            }
        }
        protected override void OnPaint(PaintEventArgs e){
            var g=e.Graphics;
            g.DrawIcon(image??SystemIcons.Application,new Rectangle(7,5,32,32));
            var flags=TextFormatFlags.VerticalCenter|TextFormatFlags.EndEllipsis|TextFormatFlags.NoPrefix|TextFormatFlags.SingleLine;
            TextRenderer.DrawText(g,title,Font,new Rectangle(45,0,Width-53,Height),Color.White,flags);
        }
        public void Follow(Point p){
            Rectangle r=Screen.PrimaryScreen.Bounds;
            int x=p.X+16+Width<r.Right?p.X+16:p.X-Width-16;
            int y=Math.Max(r.Top,Math.Min(p.Y+12,r.Bottom-Height));
            Location=new Point(x,y);
            if(!Visible)Show();
        }
    }
    static readonly string desktop=Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
    [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point p);
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h,uint kind);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h,StringBuilder name,int n);
    static string Destination(Point pt){
        IntPtr top=GetAncestor(WindowFromPoint(pt),2);
        StringBuilder name=new StringBuilder(128);GetClassName(top,name,128);
        if(name.ToString()=="Progman"||name.ToString()=="WorkerW")return desktop;
        if(name.ToString()!="CabinetWClass")return null;
        try {
            string match=null;
            dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
            try{
                foreach(dynamic window in shell.Windows()){
                    if((long)window.HWND!=top.ToInt64())continue;
                    string path=window.Document.Folder.Self.Path;
                    if(String.IsNullOrEmpty(path)||path.StartsWith(@"\\")||!Path.IsPathRooted(path)||!Directory.Exists(path))continue;
                    if(match!=null&&match!=path)return null;
                    match=path;
                }
            }finally{Marshal.ReleaseComObject(shell);}
            return match;
        }catch{return null;}
    }
    readonly Hover edge=new Hover();
    readonly Badge badge=new Badge();
    readonly System.Windows.Forms.Timer dragTimer=new System.Windows.Forms.Timer();
    long untilEdge;
    bool offered;
    static bool validName(string s){
        return !String.IsNullOrEmpty(s)&&s.Length<=255&&s!="."&&s!=".."&&s.IndexOfAny(Path.GetInvalidFileNameChars())<0&&
        !s.EndsWith(" ")&&!s.EndsWith(".")&&!System.Text.RegularExpressions.Regex.IsMatch(s,@"^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)",System.Text.RegularExpressions.RegexOptions.IgnoreCase);
    }
    void NotifyCopy(string msg){
        if(quitting||IsDisposed)return;
        try{BeginInvoke((Action)(()=>icon.ShowBalloonTip(2600,DisplayName,msg,ToolTipIcon.Info)));}catch(InvalidOperationException){}
    }
    void InitDrag(){
        edge.AllowDrop=true;edge.Opacity=.025;
        edge.DragEnter+=(s,e)=>{
            e.Effect=DragDropEffects.None;
            if(!pointerEnabled||offered||state!=3||!edge.Visible||(e.KeyState&1)==0)return;
            try{
                var paths=e.Data.GetData(DataFormats.FileDrop,false) as string[];
                if(paths==null||paths.Length==0)return;
                if(paths.Length>12){NotifyCopy("一次最多拖放 12 个文件");return;}
                var reply=new StringBuilder("offer");
                foreach(string path in paths){
                    if(!Path.IsPathRooted(path)||path.StartsWith(@"\\")||(!File.Exists(path)&&!Directory.Exists(path))||
                        (File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0){
                        NotifyCopy("请拖动本地文件或目录，不能包含链接");return;
                    }
                    string id=Guid.NewGuid().ToString("N");
                    offers[id]=new Offered{path=path,until=DateTime.UtcNow.AddMinutes(5)};
                    reply.Append(" "+id+":"+Convert.ToBase64String(Encoding.UTF8.GetBytes(Path.GetFileName(path))));
                }
                offered=true;Send(reply.ToString());
            }catch(Exception){NotifyCopy("无法读取所拖文件");}
        };
        // Never report Move to Explorer, even when the drop is cancelled.
        edge.DragOver+=(s,e)=>{e.Effect=DragDropEffects.None;};
        dragTimer.Interval=20;
        dragTimer.Tick+=(s,e)=>{
            if(edge.Visible && (DateTime.UtcNow.Ticks>untilEdge||!edge.Bounds.Contains(Cursor.Position)||pressed!=1)){
                edge.Hide();offered=false;
            }
            if(incoming.Count!=0){
                Point p=Cursor.Position;
                badge.Follow(p);
            }else if(!edge.Visible)dragTimer.Stop();
        };
        Task.Run((Action)CleanDrops);
    }
    static void CleanDrops(){
        try{
            Directory.CreateDirectory(transferDir);
            foreach(string path in Directory.GetFiles(transferDir)){
                if(System.Text.RegularExpressions.Regex.IsMatch(Path.GetFileName(path),@"^[a-f0-9]{32}\.(partial|out|in|treein|treeout|ok|stop|error|writing)$")
                   &&File.GetLastWriteTimeUtc(path)<DateTime.UtcNow.AddDays(-1))File.Delete(path);
            }
        }catch{}
    }
    void CancelDrag(){
        incoming.Clear();badge.Hide();badge.returning=false;edge.Hide();offered=false;dragTimer.Stop();
    }
    void AtEdge(int side){
        if(!pointerEnabled||state!=3||pressed!=1||incoming.Count!=0)return;
        untilEdge=DateTime.UtcNow.AddSeconds(1.2).Ticks;
        if(edge.Visible)return;
        Point p=Cursor.Position;
        Rectangle r=Screen.PrimaryScreen.Bounds;
        int dx=side==0?-1:side==1?1:0,dy=side==2?-1:side==3?1:0;
        if((side==0&&p.X<r.Right-4)||(side==1&&p.X>r.Left+3)||(side==2&&p.Y<r.Bottom-4)||(side==3&&p.Y>r.Top+3))return;
        edge.Bounds=Rectangle.Intersect(r,new Rectangle(p.X-14,p.Y-14,29,29));
        edge.Show();dragTimer.Start();
        SetCursorPos(p.X+dx,p.Y+dy);
        SetCursorPos(p.X,p.Y);
    }
    static void Pump(Stream src,Stream dst,string stem){
        byte[] block=new byte[1024*1024];
        for(;;){
            if(File.Exists(stem+".stop"))throw new OperationCanceledException();
            int read=src.Read(block,0,block.Length);
            if(read==0)break;
            dst.Write(block,0,read);
        }
    }
    static void AddTree(ZipArchive archive,string folder,string prefix,string stem){
        if((File.GetAttributes(folder)&FileAttributes.ReparsePoint)!=0)throw new IOException();
        foreach(var path in Directory.EnumerateFileSystemEntries(folder)){
            if(File.Exists(stem+".stop"))throw new OperationCanceledException();
            var attr=File.GetAttributes(path);
            if((attr&FileAttributes.ReparsePoint)!=0)throw new IOException();
            string name=prefix+Path.GetFileName(path);
            if((attr&FileAttributes.Directory)!=0){
                archive.CreateEntry(name+"/");
                AddTree(archive,path,name+"/",stem);
            }else{
                using(var f=File.OpenRead(path))
                using(var output=archive.CreateEntry(name,CompressionLevel.NoCompression).Open())Pump(f,output,stem);
            }
        }
    }
    static void Stage(string path,string id){
        string tmp=Path.Combine(transferDir,id);
        try{
            Directory.CreateDirectory(transferDir);
            if((File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)throw new IOException();
            bool tree=Directory.Exists(path);
            using(var output=new FileStream(tmp+".writing",FileMode.CreateNew,FileAccess.Write)){
                if(tree){
                    using(var zip=new ZipArchive(output,ZipArchiveMode.Create,false,Encoding.UTF8))AddTree(zip,path,"",tmp);
                }else using(var input=File.OpenRead(path))Pump(input,output,tmp);
            }
            if(File.Exists(tmp+".stop"))throw new OperationCanceledException();
            File.Move(tmp+".writing",tmp+(tree?".treeout":".out"));
        }catch{try{File.Delete(tmp+".writing");File.WriteAllText(tmp+".error","");}catch{}}
    }
    static void ExtractTree(string staged,string part,string stem){
        Directory.CreateDirectory(part);
        using(var src=File.OpenRead(staged))
        using(var zip=new ZipArchive(src,ZipArchiveMode.Read,false,Encoding.UTF8)){
            if(zip.Entries.Count>200000)throw new IOException();
            foreach(var entry in zip.Entries){
                string dest=part;
                foreach(string seg in entry.FullName.TrimEnd('/').Split('/')){
                    if(!validName(seg))throw new IOException();
                    dest=Path.Combine(dest,seg);
                }
                if(entry.FullName.EndsWith("/")){Directory.CreateDirectory(dest);continue;}
                Directory.CreateDirectory(Path.GetDirectoryName(dest));
                using(var input=entry.Open())
                using(var output=new FileStream(dest,FileMode.CreateNew,FileAccess.Write))Pump(input,output,stem);
            }
        }
    }
    static string FinishCopy(string staged,string folder,string name){
        if(!validName(name))throw new IOException();
        string stem=Path.ChangeExtension(staged,null);
        bool tree=staged.EndsWith(".treein");
        string part=Path.Combine(folder,".cuberoot-"+Guid.NewGuid().ToString("N")+".partial");
        try{
            if(tree)ExtractTree(staged,part,stem);
            else using(var input=File.OpenRead(staged))
                 using(var output=new FileStream(part,FileMode.CreateNew,FileAccess.Write))Pump(input,output,stem);
            for(int i=1;i<1000;i++){
                string suffix=" ("+i+")";
                string dest=Path.Combine(folder,i==1?name:tree?name+suffix:Path.GetFileNameWithoutExtension(name)+suffix+Path.GetExtension(name));
                if(File.Exists(dest)||Directory.Exists(dest))continue;
                if(File.Exists(stem+".stop"))throw new OperationCanceledException();
                if(tree)Directory.Move(part,dest);else File.Move(part,dest);
                return dest;
            }
            throw new IOException();
        }finally{try{if(Directory.Exists(part))Directory.Delete(part,true);else File.Delete(part);}catch{}}
    }
    // The user initiates the drop from this native file source. Never send a
    // message, inject a click or submit a web form on their behalf.
    void OfferFile(string saved){
        var box=new Hover();
        box.BackColor=Color.FromArgb(38,39,43);box.Size=new Size(270,46);
        var pt=Cursor.Position;var bounds=Screen.FromPoint(pt).WorkingArea;
        box.Location=new Point(Math.Max(bounds.Left,Math.Min(pt.X+10,bounds.Right-box.Width)),
                               Math.Max(bounds.Top,Math.Min(pt.Y+12,bounds.Bottom-box.Height)));
        var dismiss=new Button{Text="×",Dock=DockStyle.Right,Width=34,ForeColor=Color.White,FlatStyle=FlatStyle.Flat};
        dismiss.Click+=(s,e)=>box.Close();
        var name=new Label{Text=Path.GetFileName(saved),ForeColor=Color.White,UseMnemonic=false,
            AutoEllipsis=true,TextAlign=ContentAlignment.MiddleCenter,Dock=DockStyle.Fill,Cursor=Cursors.Hand};
        name.MouseDown+=(s,e)=>{
            if(e.Button!=MouseButtons.Left)return;
            var data=new DataObject();data.SetData(DataFormats.FileDrop,new string[]{saved});
            var result=name.DoDragDrop(data,DragDropEffects.Copy);
            if(result!=DragDropEffects.None)box.Close();
        };
        box.Controls.Add(name);box.Controls.Add(dismiss);box.Show();
    }
    static bool IsFileApp(Point point){
        try{
            uint pid=0; GetWindowThreadProcessId(GetAncestor(WindowFromPoint(point),2),out pid);
            using(var proc=Process.GetProcessById((int)pid)){
                string exe=proc.ProcessName.ToLowerInvariant();
                return exe=="chrome"||exe=="wechat"||exe=="weixin";
            }
        }catch{return false;}
    }
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint pid);
    async void ReceiveFile(string id,string folder,string name,bool app=false){
        string stem=Path.Combine(transferDir,id);
        try{
            string src=await Task.Run(()=>{
                for(int i=0;i<86400;i++){
                    if(File.Exists(stem+".stop"))return null;
                    if(File.Exists(stem+".in"))return stem+".in";
                    if(File.Exists(stem+".treein"))return stem+".treein";
                    Thread.Sleep(i<20?100:1000);
                }
                throw new IOException();
            });
            if(src==null)return;
            string saved=await Task.Run(()=>FinishCopy(src,folder,name));
            File.WriteAllText(stem+".ok","");
            try{File.Delete(src);}catch{}
            if(app)OfferFile(saved);
            else NotifyCopy("已复制到 Windows · "+Path.GetFileName(saved));
        }catch{
            try{File.WriteAllText(stem+".error","");}catch{}
            if(!File.Exists(stem+".stop"))NotifyCopy("复制失败，请检查文件名、链接和磁盘空间");
        }
    }
    void DragMessage(string msg){
        if(!pointerEnabled||state!=3||projecting||!connected)return;
        try{
            if(msg=="cancel"){CancelDrag();return;}
            if(msg.StartsWith("edge ")&&msg.Length==6&&msg[5]>='0'&&msg[5]<='3'){
                AtEdge(msg[5]-'0');return;
            }
            if(msg.StartsWith("pull ")){
                string id=msg.Substring(5);Offered f;
                if(offers.TryGetValue(id,out f)&&DateTime.UtcNow<f.until){
                    offers.Remove(id);Task.Run(()=>Stage(f.path,id));
                }
                return;
            }
            if(msg.StartsWith("preview ")){
                CancelDrag();
                string[] entries=msg.Substring(8).Split(' ');
                if(entries.Length>12)return;
                foreach(string entry in entries){
                    var parts=entry.Split(':');
                    if(parts.Length!=2||!System.Text.RegularExpressions.Regex.IsMatch(parts[0],"^[0-9a-f]{32}$"))throw new FormatException();
                    string name=Encoding.UTF8.GetString(Convert.FromBase64String(parts[1]));
                    if(!validName(name))throw new FormatException();
                    incoming.Add(Tuple.Create(parts[0],name));
                }
                // A preview carrying our own Explorer offer is travelling back
                // home. Never treat it as permission to copy a second file.
                badge.returning=incoming.Exists(file=>offers.ContainsKey(file.Item1));
                badge.Preview(incoming[0].Item2,incoming.Count);dragTimer.Start();return;
            }
            if(incoming.Count!=0&&msg=="drop "+incoming[0].Item1){
                if(badge.returning){CancelDrag();return;}
                string dir=Destination(Cursor.Position);
                bool app=dir==null&&IsFileApp(Cursor.Position);
                if(app){
                    dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),"Downloads","CubeRoot");
                    Directory.CreateDirectory(dir);
                }
                if(dir==null||!Directory.Exists(dir)){NotifyCopy("请放到桌面或已打开的文件夹");CancelDrag();return;}
                foreach(var file in incoming){
                    Send("take "+file.Item1);
                    ReceiveFile(file.Item1,dir,file.Item2,app);
                }
                CancelDrag();
            }
        }catch{CancelDrag();NotifyCopy("无法复制，请检查文件名或放置位置");}
    }
    // The same paired pipe carries mouse-only packets exclusively in independent mode.
    [DllImport("user32.dll")] static extern bool SetCursorPos(int x,int y);
    [DllImport("user32.dll")] static extern void mouse_event(uint flags,uint x,uint y,int data,UIntPtr extra);
    // When the Mac takes over, hide only our cursor at the last shared pixel.
    // As soon as the pointer moves, Windows picks the cursor of the real window.
    sealed class CursorSpot : NativeWindow, IDisposable {
        [DllImport("user32.dll")] static extern IntPtr SetCursor(IntPtr cursor);
        [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Point p);
        [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr wnd,uint key,byte alpha,uint flags);
        [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr wnd,IntPtr after,int x,int y,int w,int h,uint flags);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr wnd,int cmd);
        readonly System.Windows.Forms.Timer watch=new System.Windows.Forms.Timer();
        Point pixel;
        bool parked;
        public CursorSpot(){
            watch.Interval=40;
            watch.Tick+=(s,e)=>{if(!OwnsPixel())Restore();};
        }
        bool OwnsPixel(){return parked&&Cursor.Position==pixel&&WindowFromPoint(pixel)==Handle;}
        public void Park(Point last){
            Restore();
            if(Cursor.Position!=last||Control.MouseButtons!=MouseButtons.None)return;
            if(Handle==IntPtr.Zero){
                var cp=new CreateParams();
                cp.Style=unchecked((int)0x80000000); // WS_POPUP
                cp.ExStyle=0x08080088; // NOACTIVATE | LAYERED | TOOLWINDOW | TOPMOST
                cp.Width=cp.Height=1;cp.X=last.X;cp.Y=last.Y;
                CreateHandle(cp);
                // Alpha zero passes hit testing through to the underlying window.
                if(!SetLayeredWindowAttributes(Handle,0,1,2)){DestroyHandle();return;}
            }
            pixel=last;
            parked=true;
            SetWindowPos(Handle,new IntPtr(-1),last.X,last.Y,1,1,0x10);
            ShowWindow(Handle,4);
            if(!SetWindowPos(Handle,new IntPtr(-1),last.X,last.Y,1,1,0x50)||!OwnsPixel()){
                Restore();return;
            }
            SetCursor(IntPtr.Zero);
            watch.Start();
        }
        public void Restore(){
            if(!parked)return;
            parked=false;
            watch.Stop();
            if(Cursor.Position==pixel)SetCursor(Cursors.Default.Handle);
            ShowWindow(Handle,0);
        }
        protected override void WndProc(ref Message m){
            if(m.Msg==0x84){m.Result=new IntPtr(1);return;}
            if(parked&&m.Msg==0x20){ // WM_SETCURSOR
                SetCursor(IntPtr.Zero);m.Result=new IntPtr(1);return;
            }
            if(parked&&(m.Msg==0x21||(m.Msg>=0x201&&m.Msg<=0x20E))){
                Restore();
                if(m.Msg==0x21)m.Result=new IntPtr(4); // MA_NOACTIVATEANDEAT
                return;
            }
            base.WndProc(ref m);
        }
        public void Dispose(){Restore();watch.Dispose();if(Handle!=IntPtr.Zero)DestroyHandle();}
    }
    readonly CursorSpot spot=new CursorSpot();
    Point lastShared;
    bool driving;
    readonly object pointerLock=new object();
    volatile bool pointerEnabled;
    volatile int pressed;
    static void MouseFlag(uint flags,int data=0){mouse_event(flags,0,0,data,UIntPtr.Zero);}
    void Buttons(int next){
        int changed=pressed^next;
        if((changed&1)!=0)MouseFlag((next&1)!=0?2u:4u);
        if((changed&2)!=0)MouseFlag((next&2)!=0?8u:16u);
        if((changed&4)!=0)MouseFlag((next&4)!=0?32u:64u);
        pressed=next;
    }
    void EndPointer(){
        lock(pointerLock){pointerEnabled=false;driving=false;Buttons(0);}
        if(InvokeRequired){
            if(!quitting)BeginInvoke((Action)(()=>{spot.Restore();CancelDrag();}));
        }else {spot.Restore();CancelDrag();}
    }
    void PointerPacket(byte[] packet){
        // Keep UI dispatch outside pointerLock. The UI thread also stops sharing.
        bool restore=false;
        lock(pointerLock){
            if(!pointerEnabled||state!=3||projecting||!connected)return;
            if(Number(packet,0)==-1){
                Buttons(0);
                if(driving){
                    driving=false;
                    Point last=lastShared;
                    BeginInvoke((Action)(()=>{
                        if(pointerEnabled&&state==3&&!projecting&&connected&&!quitting)spot.Park(last);
                    }));
                }
                return;
            }
            restore=!driving;
        }
        if(restore)Invoke((Action)spot.Restore);
        lock(pointerLock){
            if(!pointerEnabled||state!=3||projecting||!connected)return;
            int x=Number(packet,0),y=Number(packet,4),b=Number(packet,8),v=Number(packet,12),h=Number(packet,16);
            if(x<0||x>=1920||y<0||y>=1080||b<0||b>7||v< -1200||v>1200||h< -1200||h>1200)
                throw new InvalidDataException();
            Rectangle r=Screen.PrimaryScreen.Bounds;
            lastShared=new Point(r.Left+x*(r.Width-1)/1919,r.Top+y*(r.Height-1)/1079);
            if(!SetCursorPos(lastShared.X,lastShared.Y)){
                EndPointer();Send("blocked");return;
            }
            driving=true;Buttons(b);
            if(v!=0)MouseFlag(0x800,v);
            if(h!=0)MouseFlag(0x1000,h);
        }
    }
    static PipeSecurity UserPipeSecurity(){
        var acl=new PipeSecurity();
        acl.SetAccessRuleProtection(true,false);
        acl.AddAccessRule(new PipeAccessRule(WindowsIdentity.GetCurrent().User,PipeAccessRights.FullControl,AccessControlType.Allow));
        return acl;
    }
    readonly object warmGate=new object();
    volatile NamedPipeServerStream warmReply;
    volatile int warmBeat;
    volatile bool warmInput;
    bool MiniVisible { get { return state==10||state==12; } }
    bool InputEnabled { get { return state==12 ? warmInput && warmReply!=null : input; } }
    // Called on the UI thread. Switches are serialized here, so a Mini key
    // can never be sent to the parked third-screen channel.
    void Forward(string line){
        if(state==12)WarmSend(line);else Send(line);
    }
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hwnd);
    [DllImport("user32.dll")] static extern IntPtr SetCursor(IntPtr cursor);
    [StructLayout(LayoutKind.Sequential)]
    struct CursorInfo { public int size,flags; public IntPtr cursor; public Point position; }
    [DllImport("user32.dll")] static extern bool GetCursorInfo(ref CursorInfo info);
    bool Foreground { get { return GetForegroundWindow()==Handle; } }
    bool OverViewer { get { return WindowFromPoint(Cursor.Position)==Handle; } }
    bool MiniPointer { get { return shown&&!switching&&connected&&MiniVisible; } }
    void RefreshCursor(){
        // A composited Mini pointer is present even in view-only mode. Only
        // set the cursor over our client area. Do not hide a foreground app's cursor.
        bool here=shown&&!switching&&connected&&OverViewer;
        CursorMode(here&&!MiniVisible&&InputEnabled&&Foreground);
        if(here&&MiniVisible)SetCursor(IntPtr.Zero);
    }
    void FocusViewer(){
        if(!Foreground)SetForegroundWindow(Handle);
        if(Foreground&&!Focused)Focus();
    }
    void WarmSend(string text){
        byte[] b=Encoding.ASCII.GetBytes(text+"\n");
        lock(warmGate){
            try{if(warmReply!=null)warmReply.Write(b,0,b.Length);}
            catch(IOException){}catch(InvalidOperationException){}
        }
    }
    void ChangeSource(int next,bool enable){
        if(state!=next&&(next==12||state==12)){
            input=false;
            Invoke((Action)(()=>{
                CursorMode(false);
                if(state==12){
                    WarmSend("r");
                    if(shown&&OverViewer)SetCursor(Cursors.Default.Handle);
                }else Send("r");
                warmInput=false;
                switching=true;
                switchedAt=Environment.TickCount;
                state=next;
            }));
            WarmSend(next==12?"go":"pause");
        }
        state=next;input=enable&&next!=12;
    }
    // Same-user video pipe. Only the selected Mini can lease foreground input.
    // A standby peer only sends heartbeats until the primary requests mode 12.
    void ListenMini(){
        var acl=UserPipeSecurity();
        const string name=PipeName+".Mini";
        while(!quitting){
            try{
                using(var replies=new NamedPipeServerStream(name+"Ack",PipeDirection.Out,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,65536,65536,acl))
                using(var pipe=new NamedPipeServerStream(name,PipeDirection.In,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,65536,65536,acl)){
                    pipe.WaitForConnection();replies.WaitForConnection();
                    lock(warmGate){
                        warmBeat=Environment.TickCount;
                        warmReply=replies;
                        WarmSend("hello");WarmSend("mini-input");
                        if(state==12)WarmSend("go");
                    }
                    bool first=false;
                    byte[] buffer=null,h=new byte[4];
                    while(!quitting){
                        Read(pipe,h,4);
                        int n=Number(h,0);
                        warmBeat=Environment.TickCount;
                        if(n==2||n==10||n==11){
                            warmInput=n==11&&state==12&&!switching;
                            continue;
                        }
                        if(n==9){first=true;continue;}
                        if(n<=20||n>12000000)throw new InvalidDataException();
                        if(buffer==null||buffer.Length<n)buffer=new byte[n];
                        Read(pipe,buffer,n);
                        if(state==12&&!projecting&&(!switching||first))Decode(buffer,n,true,first);
                        else WarmSend("a");
                        first=false;
                    }
                }
            }catch(IOException){}catch(Exception e){Report(e.GetType().Name);}
            finally{
                lock(warmGate){warmInput=false;warmReply=null;}
                if(!quitting)Invoke((Action)(()=>{if(state==12)Dismiss();}));
            }
            Thread.Sleep(30);
        }
    }
    void Listen(){
        var acl=UserPipeSecurity();
        var buffer=new byte[12000000];var h=new byte[4];
        while(!quitting){
            try{
                using(var replies=new NamedPipeServerStream(PipeName+"Ack",PipeDirection.Out,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,65536,65536,acl))
                using(var pipe=new NamedPipeServerStream(PipeName,PipeDirection.In,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,65536,65536,acl)){
                    pipe.WaitForConnection();replies.WaitForConnection();
                    lock(gate){channel=replies;connected=true;lastBeat=Environment.TickCount;}
                    Send("hello");
                    while(!quitting){
                        Read(pipe,h,4);int n=Number(h,0);
                        if(n==2 && state==0)Send("mini-input");
                        // 10/11 identify a Mini with a composited cursor and
                        // distinguish view-only from a live input grant.
                        if(n==10||n==11){
                            lastBeat=Environment.TickCount;
                            ChangeSource(10,n==11);continue;
                        }
                        if(n==5 && state==0){Project(pipe,replies);break;}
                        if(n==6){Read(pipe,buffer,20);PointerPacket(buffer);continue;}
                        if(n==8){
                            Read(pipe,h,4);int len=Number(h,0);
                            if(len<1||len>16000||!pointerEnabled||state!=3)throw new InvalidDataException();
                            Read(pipe,buffer,len);
                            string msg=Encoding.ASCII.GetString(buffer,0,len);
                            BeginInvoke((Action)(()=>DragMessage(msg)));continue;
                        }
                        if(n==7){
                            if(state!=3)Invoke((Action)Dismiss);
                            state=3;input=false;lastBeat=Environment.TickCount;
                            pointerEnabled=true;Send("pointer");continue;
                        }
                        if(n>0&&n<=20){
                            EndPointer();
                            lastBeat=Environment.TickCount;
                            ChangeSource(n&15,(n&16)!=0);
                            continue;
                        }
                        if(n<=20||n>buffer.Length)throw new InvalidDataException();
                        Read(pipe,buffer,n);lastBeat=Environment.TickCount;
                        Decode(buffer,n);
                    }
                }
            }catch(IOException){}catch(Exception e){Report(e.GetType().Name);}
            finally{
                EndPointer();
                if(state==12)WarmSend("pause");
                switching=false;
                lock(gate){channel=null;connected=false;projecting=false;state=0;input=false;}
                if(!quitting)Invoke((Action)Dismiss);
            }
            Thread.Sleep(30);
        }
    }
    // Only mark our own viewer. Never hide Shell_TrayWnd or change the
    // user's auto-hide setting. All Shell and window operations run on the STA.
    [ComImport,Guid("602D4995-B13A-429B-A66E-1935E44F4317"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface ITaskbarList2 {
        void HrInit();
        void AddTab(IntPtr hwnd);
        void DeleteTab(IntPtr hwnd);
        void ActivateTab(IntPtr hwnd);
        void SetActiveAlt(IntPtr hwnd);
        void MarkFullscreenWindow(IntPtr hwnd,[MarshalAs(UnmanagedType.Bool)] bool full);
    }
    bool marked;
    string geometry;
    void MarkFullscreen(bool full){
        if(!IsHandleCreated||(!full&&!marked))return;
        ITaskbarList2 shell=null;
        try{
            var cls=Type.GetTypeFromCLSID(new Guid("56FDF344-FD6D-11D0-958A-006097C9A090"));
            shell=(ITaskbarList2)Activator.CreateInstance(cls);
            shell.HrInit();
            shell.MarkFullscreenWindow(Handle,full);
            marked=full;
        }catch(COMException){marked=false;}
         catch(InvalidCastException){marked=false;}
        finally{if(shell!=null)Marshal.ReleaseComObject(shell);}
    }
    void PresentFullscreen(){
        if(WindowState!=FormWindowState.Normal)WindowState=FormWindowState.Normal;
        Bounds=Screen.PrimaryScreen.Bounds;
        if(!shown){Show();shown=true;Activate();}
        geometry=null;
        MarkFullscreen(true);
        TopMost=true;
        if(MiniVisible)FocusViewer();
    }
    void CheckFullscreen(){
        if(!shown||switching||!Visible||WindowState==FormWindowState.Minimized)return;
        var r=Screen.PrimaryScreen.Bounds;
        if(Bounds!=r)Bounds=r;
        // Probe actual window coverage, including the taskbar band. No pixels,
        // titles or other application identifiers are stored.
        bool covered=true,taskbar=false;
        foreach(int x in new int[]{r.Left+5,r.Left+r.Width/2,r.Right-6}){
            var owner=GetAncestor(WindowFromPoint(new Point(x,r.Bottom-10)),2);
            if(owner==Handle)continue;
            covered=false;
            var cls=new StringBuilder(64);
            GetClassName(owner,cls,cls.Capacity);
            if(cls.ToString()=="Shell_TrayWnd"||cls.ToString()=="Shell_SecondaryTrayWnd")taskbar=true;
        }
        var pointer=new CursorInfo{size=Marshal.SizeOf(typeof(CursorInfo))};
        bool hidden=GetCursorInfo(ref pointer)&&(pointer.flags&1)==0;
        string info=" frame="+back.Size+" screen="+r+" window="+Bounds+" client="+ClientSize+
            " fit="+Fit(ClientSize,back.Size)+" mode="+state+" fullscreen="+marked+" bottom="+covered+" taskbar="+taskbar+
            " input="+InputEnabled+" foreground="+Foreground+" overViewer="+OverViewer+" localCursorHidden="+hidden;
        if(geometry!=info){
            geometry=info;
            try{File.WriteAllText(Path.Combine(Path.GetDirectoryName(Application.ExecutablePath),"display.txt"),
                DateTime.Now.ToString("s")+info);}catch(IOException){}catch(UnauthorizedAccessException){}
        }
        // Restore only when Explorer has raised its bar above the active viewer.
        // Never take focus back from Alt+Tab or another application.
        if(taskbar&&(ActiveForm==this||TopMost)){
            MarkFullscreen(true);
            TopMost=false;TopMost=true;
        }
    }
    void ReleaseFullscreen(){
        if(TopMost)TopMost=false;
        MarkFullscreen(false);
    }
    void Dismiss(){
        if(shown&&OverViewer)SetCursor(Cursors.Default.Handle);
        if(shown){shown=false;ReleaseFullscreen();Hide();using(var g=Graphics.FromImage(back))g.Clear(Color.Black);}
        CursorMode(false);
    }
    void CursorMode(bool hide){
        if(hideCursor==hide)return;
        if(hide)Cursor.Hide();else Cursor.Show();
        hideCursor=hide;
    }
    void SelectMode(string mode){
        if(projecting){StopProject();return;}
        if(!connected){icon.ShowBalloonTip(1800,"CubeRoot","请检查 Mac、雷雳线和网线连接。",ToolTipIcon.Info);return;}
        EndPointer();Forward("r");
        if(state==12)WarmSend(mode);else Send(mode);
        if(mode=="off"){state=3;Dismiss();}
    }
    void Toggle(){SelectMode(shown?"off":"on");}
    Cross(){
        FormBorderStyle=FormBorderStyle.None;StartPosition=FormStartPosition.Manual;
        AutoScaleMode=AutoScaleMode.None;BackColor=Color.Black;DoubleBuffered=true;ResizeRedraw=true;
        Text=DisplayName;ShowInTaskbar=true;KeyPreview=true;
        var menu=new ContextMenuStrip();
        var status=menu.Items.Add("正在连接");status.Enabled=false;
        menu.Items.Add(new ToolStripSeparator());
        var stopCast=menu.Items.Add("停止投屏到 Studio Display",null,(s,e)=>StopProject());stopCast.Visible=false;
        var auto=menu.Items.Add("自动模式",null,(s,e)=>SelectMode("auto"));
        var on=menu.Items.Add("第三屏模式",null,(s,e)=>SelectMode("on"));
        var off=menu.Items.Add("独立 Windows",null,(s,e)=>SelectMode("off"));
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("退出接收程序",null,(s,e)=>{quitting=true;Send("r");icon.Visible=false;Application.ExitThread();});
        icon.Icon=SystemIcons.Application;icon.ContextMenuStrip=menu;icon.DoubleClick+=(s,e)=>Toggle();icon.Visible=true;
        hotkey=RegisterHotKey(Handle,1,0x4003,123);
        timer.Interval=700;timer.Tick+=(s,e)=>{
            foreach(var key in new List<string>(offers.Keys))if(offers[key].until<DateTime.UtcNow)offers.Remove(key);
            if(pointerEnabled&&unchecked(Environment.TickCount-lastBeat)>1700)EndPointer();
            if(connected&&unchecked(Environment.TickCount-lastBeat)>6500){
                StopProject();try{if(channel!=null)channel.Dispose();}catch{}Dismiss();
            }
            if(warmReply!=null){
                if(unchecked(Environment.TickCount-warmBeat)>4000){
                    try{warmReply.Dispose();}catch{}
                    if(state==12)Dismiss();
                }else WarmSend("p");
            }
            if(!connected||state==3||state==4||(switching&&unchecked(Environment.TickCount-switchedAt)>2000))Dismiss();
            RefreshCursor();
            CheckFullscreen();
            stopCast.Visible=projecting;
            auto.Enabled=on.Enabled=off.Enabled=!projecting;
            string text=MiniVisible?(switching?"正在切换到 Mac mini":"Mac mini · 1080p"+(InputEnabled?" · 键鼠已启用":" · 仅画面")):projecting?"正在投屏到 Studio Display":!connected?"等待有线连接":state==3?(pointerEnabled?"独立 Windows · Mac 鼠标共享":"独立 Windows"):state==4?"等待 Mac 准备就绪":shown?"第三屏 · 1080p · 60 Hz"+(input?" · 键鼠已启用":" · 仅画面"):"正在连接";
            icon.Text=DisplayName+" · "+text;
            status.Text=text+(hotkey?"   Ctrl+Alt+F12":"");
            ((ToolStripMenuItem)auto).Checked=state==1;
            ((ToolStripMenuItem)on).Checked=state==2;
            ((ToolStripMenuItem)off).Checked=state==3;
            if(connected&&!projecting)Send("p");
        };
        timer.Start();
        Activated+=(s,e)=>{if(shown&&!quitting){MarkFullscreen(true);TopMost=true;RefreshCursor();}};
        MouseEnter+=(s,e)=>RefreshCursor();MouseLeave+=(s,e)=>CursorMode(false);
        Deactivate+=(s,e)=>{Forward("r");CursorMode(false);if(shown)ReleaseFullscreen();};
        FormClosing+=(s,e)=>{if(e.CloseReason==CloseReason.UserClosing&&!quitting){e.Cancel=true;SelectMode("off");}};
        InitDrag();
        new Thread(ListenMini){IsBackground=true}.Start();
        var listener=new Thread(Listen){IsBackground=true};listener.Start();
    }
    protected override void Dispose(bool disposing){
        quitting=true;
        if(disposing){if(shown)ReleaseFullscreen();EndPointer();spot.Dispose();dragTimer.Dispose();edge.Dispose();badge.Dispose();StopProject();if(hotkey)UnregisterHotKey(Handle,1);CursorMode(false);icon.Dispose();timer.Dispose();back.Dispose();}
        base.Dispose(disposing);
    }
    protected override void OnPaint(PaintEventArgs e){
        var dest=Fit(ClientSize,back.Size);
        if(!dest.IsEmpty)DrawPixels(e.Graphics,back,dest);
    }
    bool ActiveInput {get{return shown&&!switching&&InputEnabled&&connected&&Foreground;}}
    int Mods {get{return (ModifierKeys.HasFlag(Keys.Shift)?1:0)|(ModifierKeys.HasFlag(Keys.Control)?2:0)|(ModifierKeys.HasFlag(Keys.Alt)?4:0);}}
    void MouseEvent(MouseEventArgs e,int type){
        if(!ActiveInput)return;
        var dest=Fit(ClientSize,back.Size);
        // Don't initiate a click in a letterbox. Always deliver button-up for drags.
        if(dest.IsEmpty||((type==1||type==3)&&!dest.Contains(e.Location)))return;
        int x=Math.Min(back.Width-1,Math.Max(0,(e.X-dest.Left)*back.Width/dest.Width));
        int y=Math.Min(back.Height-1,Math.Max(0,(e.Y-dest.Top)*back.Height/dest.Height));
        Forward("m "+x+" "+y+" "+type+" "+Mods+" "+clickCount);
    }
    protected override void OnMouseMove(MouseEventArgs e){MouseEvent(e,0);}
    protected override void OnMouseDown(MouseEventArgs e){if(MiniPointer&&InputEnabled)FocusViewer();clickCount=e.Clicks;MouseEvent(e,e.Button==MouseButtons.Right?3:1);}
    protected override void OnMouseUp(MouseEventArgs e){MouseEvent(e,e.Button==MouseButtons.Right?4:2);}
    protected override void OnMouseWheel(MouseEventArgs e){if(ActiveInput&&Fit(ClientSize,back.Size).Contains(e.Location)){MouseEvent(e,0);Forward("w "+e.Delta+" 0 "+Mods);}}
    protected override bool ProcessCmdKey(ref Message msg,Keys data){
        if(data==(Keys.Alt|Keys.F4)){SelectMode("off");return true;}
        if(ActiveInput&&data!=(Keys.Alt|Keys.Tab)){
            int key=(int)(data&Keys.KeyCode);
            if(key!=123||Mods!=6)Forward("k "+key+" 1 "+Mods);
            return true;
        }
        return base.ProcessCmdKey(ref msg,data);
    }
    protected override void OnKeyDown(KeyEventArgs e){if(ActiveInput){Forward("k "+e.KeyValue+" 1 "+Mods);e.Handled=true;}}
    protected override void OnKeyUp(KeyEventArgs e){if(ActiveInput){Forward("k "+e.KeyValue+" 0 "+Mods);e.Handled=true;}}
    protected override void WndProc(ref Message msg){
        // WM_SETCURSOR, HTCLIENT. The next window supplies its own cursor.
        if(msg.Msg==0x20&&(msg.LParam.ToInt64()&65535)==1&&MiniPointer){
            SetCursor(IntPtr.Zero);msg.Result=new IntPtr(1);return;
        }
        if(msg.Msg==0x312&&msg.WParam.ToInt32()==1){Toggle();return;}
        if(msg.Msg==0x20e&&ActiveInput&&Fit(ClientSize,back.Size).Contains(PointToClient(Cursor.Position))){Forward("w 0 "+(-(short)(msg.WParam.ToInt64()>>16))+" "+Mods);return;}
        base.WndProc(ref msg);
    }
}
