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

partial class Cross : Form {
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
        if(args.Length==2&&args[0]=="swipe-preview")return SwipePreview(args[1]);
        if(args.Length==2 && args[0]=="view")return ViewCommand(args[1]);
        if(args.Length==1&&args[0]=="swipe")return RouteBridge(SwipePipe);
        if(args.Length==1&&args[0]=="route")return RouteBridge(RouteName);
        if(args.Length==1&&args[0]=="images")return RouteBridge(ImagePipe);
        if(args.Length==1 && (args[0]=="bridge"||args[0]=="warm")){try{return Bridge(PipeName+(args[0]=="warm"?".Mini":""));}catch{return 1;}}
        if(args.Length==2 && (args[0]=="receive"||args[0]=="discard")){
            try{return ReceiveStream(args[1],args[0]=="discard");}catch{return 1;}
        }
        if(args.Length==2 && args[0]=="fetch"){
            try{return Fetch(args[1]);}catch{return 1;}
        }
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
    volatile bool shown;
    bool hideCursor;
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
                if(!shown || switching)PresentViewer();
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
    void Project(NamedPipeServerStream pipe,NamedPipeServerStream replies,bool extend){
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
        IntPtr monitor=IntPtr.Zero;
        string grab="ddagrab=framerate=60:draw_mouse=1:dup_frames=1";
        if(extend){
            for(int i=0;i<55 && !quitting;i++){
                monitor=StudioMonitor();
                if(monitor!=IntPtr.Zero)break;
                Thread.Sleep(100);
            }
            if(monitor==IntPtr.Zero)throw new IOException("No separate Studio output");
            // Bind the capture session to a monitor handle. Never reuse a desktop
            // rectangle that could contain the primary screen after unplugging.
            grab="gfxcapture=hmonitor="+monitor.ToInt64()+":width=1920:height=1080:resize_mode=scale_aspect:capture_cursor=1:max_framerate=60";
        }
        info.Arguments="-hide_banner -loglevel error -nostdin -f lavfi -i "+grab+" "+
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
                        if(Number(pulse,0)!=5 || (extend && StudioMonitor()!=monitor))break;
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
    // Paths stay local. The peer sees names, kinds, IDs and an optional thumbnail.
    static readonly string transferDir=Path.Combine(Path.GetDirectoryName(Application.ExecutablePath),"Transfers");
    class Offered {
        public string path; public DateTime until;
    }
    readonly Dictionary<string,Offered> offers=new Dictionary<string,Offered>();
    readonly List<Tuple<string,string,bool>> incoming=new List<Tuple<string,string,bool>>();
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
    // A single bounded 52x52 BGRA preview, never a source path. Use the shell's
    // thumbnail provider away from the pointer thread. The fallback is the
    // receiving system's own icon, including for folders with file-like names.
    const int ThumbSide=52,ThumbBytes=ThumbSide*ThumbSide*4;
    [ComImport,Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IThumbnail {
        [PreserveSig] int GetImage(Size size,uint flags,out IntPtr bitmap);
    }
    [DllImport("shell32.dll",CharSet=CharSet.Unicode,ExactSpelling=true)]
    static extern int SHCreateItemFromParsingName(string path,IntPtr context,ref Guid iid,out IThumbnail item);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr obj);
    static byte[] ShellThumbnail(string path){
        var iid=typeof(IThumbnail).GUID;
        IThumbnail item;
        if(SHCreateItemFromParsingName(path,IntPtr.Zero,ref iid,out item)!=0)return null;
        IntPtr handle=IntPtr.Zero;
        try{
            // SIIGBF_THUMBNAILONLY: a Windows document icon must not replace a Mac icon.
            if(item.GetImage(new Size(128,128),8,out handle)!=0||handle==IntPtr.Zero)return null;
            using(var src=Image.FromHbitmap(handle))
            using(var dst=new Bitmap(ThumbSide,ThumbSide,PixelFormat.Format32bppPArgb)){
                using(var g=Graphics.FromImage(dst))DrawPixels(g,src,Fit(dst.Size,src.Size));
                var data=dst.LockBits(new Rectangle(Point.Empty,dst.Size),ImageLockMode.ReadOnly,dst.PixelFormat);
                try{var bytes=new byte[ThumbBytes];Marshal.Copy(data.Scan0,bytes,0,bytes.Length);return bytes;}
                finally{dst.UnlockBits(data);}
            }
        }finally{
            if(handle!=IntPtr.Zero)DeleteObject(handle);
            Marshal.ReleaseComObject(item);
        }
    }
    async void OfferThumbnail(string id,string path){
        if(!System.Text.RegularExpressions.Regex.IsMatch(path,@"\.(jpe?g|png|webp|gif|heic|heif|tiff?|bmp|mov|mp4|m4v|avi|mkv|webm)$",System.Text.RegularExpressions.RegexOptions.IgnoreCase))return;
        try{
            byte[] bytes=await Task.Run(()=>ShellThumbnail(path));
            if(bytes!=null&&offers.ContainsKey(id)&&pointerEnabled&&state==3)Send("offer icon:"+id+":"+Convert.ToBase64String(bytes));
        }catch{ /* A missing codec or thumbnail must not interrupt the drag. */ }
    }
    class Badge : Hover {
        Tuple<string,string,bool>[] items;
        public bool returning;
        [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]
        struct Info {
            public IntPtr icon;public int index;public uint flags;
            [MarshalAs(UnmanagedType.ByValTStr,SizeConst=260)] public string display;
            [MarshalAs(UnmanagedType.ByValTStr,SizeConst=80)] public string type;
        }
        [DllImport("shell32.dll",CharSet=CharSet.Unicode)] static extern IntPtr SHGetFileInfo(string path,uint attrs,out Info info,uint size,uint flags);
        [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr icon);
        [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr dc);
        [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);
        [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr dc,IntPtr obj);
        [DllImport("user32.dll")] static extern bool UpdateLayeredWindow(IntPtr hwnd,IntPtr dst,ref Point pt,ref Size size,IntPtr src,ref Point origin,uint key,ref uint blend,uint flags);
        int side,columns,cellWidth,cellHeight;
        readonly StringBuilder thumb=new StringBuilder();
        public Badge(){
            Font=SystemFonts.IconTitleFont;
            side=48;
            try{
                object n=Microsoft.Win32.Registry.GetValue(@"HKEY_CURRENT_USER\Software\Microsoft\Windows\Shell\Bags\1\Desktop","IconSize",48);
                side=Math.Max(24,Math.Min(128,Convert.ToInt32(n)));
            }catch{}
            cellHeight=side+Font.Height*2+16;
        }
        protected override CreateParams CreateParams{get{var p=base.CreateParams;p.ExStyle|=0x80020;return p;}}
        public void Preview(List<Tuple<string,string,bool>> files){
            items=files.ToArray();thumb.Clear();
            columns=Math.Min(3,items.Length);
            cellWidth=Math.Max(side+22,items.Length>1?152:112);
            Size=new Size(cellWidth*columns,cellHeight*((items.Length+columns-1)/columns));
            Render(null);
        }
        static Bitmap IconFor(string file,bool folder){
            Info info;
            if(SHGetFileInfo(file,folder?16u:128u,out info,(uint)Marshal.SizeOf(typeof(Info)),0x110)!=IntPtr.Zero&&info.icon!=IntPtr.Zero){
                try{return Icon.FromHandle(info.icon).ToBitmap();}
                finally{DestroyIcon(info.icon);}
            }
            return (folder?SystemIcons.WinLogo:SystemIcons.Application).ToBitmap();
        }
        public void Chunk(string position,string part){
            int start;
            if(items==null||items[0].Item3||!int.TryParse(position,out start)||start!=thumb.Length||part.Length>448)return;
            thumb.Append(part);
            if(thumb.Length==((ThumbBytes+2)/3)*4)Thumbnail(Convert.FromBase64String(thumb.ToString()));
        }
        void Thumbnail(byte[] pixels){
            if(pixels.Length!=ThumbBytes)return;
            using(var bitmap=new Bitmap(ThumbSide,ThumbSide,PixelFormat.Format32bppPArgb)){
                var data=bitmap.LockBits(new Rectangle(Point.Empty,bitmap.Size),ImageLockMode.WriteOnly,bitmap.PixelFormat);
                try{Marshal.Copy(pixels,0,data.Scan0,pixels.Length);}
                finally{bitmap.UnlockBits(data);}
                Render(bitmap);
            }
        }
        void Render(Bitmap image){
            using(var surface=new Bitmap(Width,Height,PixelFormat.Format32bppPArgb)){
                using(var g=Graphics.FromImage(surface))
                using(var text=new StringFormat{Alignment=StringAlignment.Center,Trimming=StringTrimming.EllipsisCharacter,FormatFlags=StringFormatFlags.LineLimit}){
                    g.TextRenderingHint=System.Drawing.Text.TextRenderingHint.AntiAliasGridFit;
                    using(var shadow=new SolidBrush(Color.FromArgb(170,0,0,0))){
                        for(int i=0;i<items.Length;i++){
                            int x=i%columns*cellWidth,y=i/columns*cellHeight;
                            var rect=new Rectangle(x+(cellWidth-side)/2,y+4,side,side);
                            if(i==0&&image!=null)DrawPixels(g,image,rect);
                            else using(var icon=IconFor(items[i].Item2,items[i].Item3))DrawPixels(g,icon,rect);
                            g.CompositingMode=CompositingMode.SourceOver;
                            var r=new RectangleF(x+2,y+side+8,cellWidth-4,cellHeight-side-8);
                            for(int k=-1;k<=1;k++)g.DrawString(items[i].Item2,Font,shadow,new RectangleF(r.X+k,r.Y+1,r.Width,r.Height),text);
                            g.DrawString(items[i].Item2,Font,Brushes.White,r,text);
                        }
                    }
                    if(items.Length>1){
                        int x=(cellWidth+side)/2-11;
                        g.FillEllipse(SystemBrushes.Highlight,x,0,22,22);
                        text.LineAlignment=StringAlignment.Center;
                        g.DrawString(items.Length.ToString(),Font,SystemBrushes.HighlightText,new RectangleF(x,0,22,22),text);
                    }
                }
                IntPtr dc=CreateCompatibleDC(IntPtr.Zero),bitmap=surface.GetHbitmap(Color.FromArgb(0)),old=SelectObject(dc,bitmap);
                try{
                    Point pt=Location,origin=Point.Empty;Size size=Size;
                    uint blend=0x01ff0000; // AC_SRC_ALPHA, fully opaque foreground
                    UpdateLayeredWindow(Handle,IntPtr.Zero,ref pt,ref size,dc,ref origin,0,ref blend,2);
                }finally{SelectObject(dc,old);DeleteObject(bitmap);DeleteDC(dc);}
            }
        }
        public void Follow(Point p){
            Rectangle r=Screen.PrimaryScreen.Bounds;
            int x=Math.Max(r.Left,Math.Min(p.X-Width/2+10,r.Right-Width));
            int y=Math.Max(r.Top,Math.Min(p.Y-14,r.Bottom-Height));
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
                string thumbnailId=null;
                foreach(string path in paths){
                    if(!Path.IsPathRooted(path)||path.StartsWith(@"\\")||(!File.Exists(path)&&!Directory.Exists(path))||
                        (File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0){
                        NotifyCopy("请拖动本地文件或目录，不能包含链接");return;
                    }
                    string id=Guid.NewGuid().ToString("N");
                    offers[id]=new Offered{path=path,until=DateTime.UtcNow.AddMinutes(5)};
                    bool folder=Directory.Exists(path);
                    if(reply.Length==5&&!folder)thumbnailId=id;
                    reply.Append(" "+id+":"+Convert.ToBase64String(Encoding.UTF8.GetBytes(Path.GetFileName(path)))+(folder?":D":":F"));
                }
                offered=true;Send(reply.ToString());
                if(thumbnailId!=null)OfferThumbnail(thumbnailId,paths[0]);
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
                if(System.Text.RegularExpressions.Regex.IsMatch(Path.GetFileName(path),@"^[a-f0-9]{32}\.(partial|out|in|treein|treeout|ok|stop|error|writing|source|received|reserved|owned|plan|target|ready)$")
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
    // Only a confirmed Explorer drop creates a ticket. SSH receives its random ID,
    // never a path to read. The original stays on its volume throughout the copy.
    static void Stage(string path,string id){
        string tmp=Path.Combine(transferDir,id);
        try{
            Directory.CreateDirectory(transferDir);
            using(var f=new FileStream(tmp+".writing",FileMode.CreateNew,FileAccess.Write))
            using(var writer=new StreamWriter(f,new UTF8Encoding(false)))writer.Write(path);
            if(File.Exists(tmp+".stop"))throw new OperationCanceledException();
            File.Move(tmp+".writing",tmp+".source");
        }catch{try{File.Delete(tmp+".writing");File.WriteAllText(tmp+".error","");}catch{}}
    }
    sealed class SourceEntry {
        public string path;
        public long size,modified;
    }
    static void ListSource(string path,string relative,List<SourceEntry> entries,StreamWriter output){
        var attr=File.GetAttributes(path);
        if((attr&FileAttributes.ReparsePoint)!=0||entries.Count>=200000)throw new IOException();
        bool folder=(attr&FileAttributes.Directory)!=0;
        var entry=new SourceEntry{path=path,size=folder?-1:new FileInfo(path).Length,
                                  modified=File.GetLastWriteTimeUtc(path).Ticks};
        entries.Add(entry);
        string name=Convert.ToBase64String(Encoding.UTF8.GetBytes(relative));
        output.WriteLine("{0} {1} {2}",entry.size,entry.modified,name);
        if(!folder)return;
        var children=Directory.GetFileSystemEntries(path);
        Array.Sort(children,StringComparer.Ordinal);
        foreach(string child in children)
            ListSource(child,relative.Length==0?Path.GetFileName(child):relative+"/"+Path.GetFileName(child),entries,output);
    }
    static int Fetch(string id){
        if(!System.Text.RegularExpressions.Regex.IsMatch(id,@"\A[a-f0-9]{32}\z"))return 2;
        string stem=Path.Combine(transferDir,id),ticket=stem+".source";
        using(var data=Console.OpenStandardOutput())
        using(var output=new StreamWriter(data,new UTF8Encoding(false),65536,true))
        using(var input=new FileStream(new Microsoft.Win32.SafeHandles.SafeFileHandle(GetStdHandle(-10),false),FileAccess.Read,1,false))
        using(var control=new StreamReader(input,Encoding.ASCII)){
            for(int i=0;!File.Exists(ticket);i++){
                if(i>=100||File.Exists(stem+".stop")||File.Exists(stem+".error")){
                    output.WriteLine("EXPIRED");return 3;
                }
                Thread.Sleep(50);
            }
            if(File.GetLastWriteTimeUtc(ticket)<DateTime.UtcNow.AddDays(-1)){
                output.WriteLine("EXPIRED");return 3;
            }
            string path=File.ReadAllText(ticket);
            if(!System.Text.RegularExpressions.Regex.IsMatch(path,@"^[A-Za-z]:\\")||
               (File.GetAttributes(ticket)&FileAttributes.ReparsePoint)!=0)return 4;
            var entries=new List<SourceEntry>();
            output.WriteLine("STREAM1");output.Flush();
            ListSource(path,"",entries,output);
            output.WriteLine("END");output.Flush();
            long skip;
            if(!long.TryParse(control.ReadLine(),out skip)||skip<0)return 5;
            byte[] block=new byte[1024*1024];
            foreach(var e in entries){
                if(e.size<0)continue;
                var info=new FileInfo(e.path);
                if((info.Attributes&FileAttributes.ReparsePoint)!=0||info.Length!=e.size||
                   info.LastWriteTimeUtc.Ticks!=e.modified)return 6;
                if(skip>=e.size){skip-=e.size;continue;}
                using(var f=new FileStream(e.path,FileMode.Open,FileAccess.Read,FileShare.Read,
                                           65536,FileOptions.SequentialScan)){
                    if(f.Length!=e.size||File.GetLastWriteTimeUtc(e.path).Ticks!=e.modified)return 6;
                    f.Position=skip;skip=0;
                    for(int n;(n=f.Read(block,0,block.Length))>0;)data.Write(block,0,n);
                }
            }
            if(skip!=0)return 5;
            output.WriteLine("DONE");output.Flush();
            if(control.ReadLine()=="SAVED")File.Delete(ticket);
            return 0;
        }
    }
    // Only the interactive drop handler chooses the parent and the top-level name.
    // The stream supplies relative names, sizes and timestamps, never a target path.
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
    static extern bool CreateDirectoryW(string path,IntPtr security);
    sealed class IncomingEntry {
        public string relative,path,stamp;
        public long size,offset;
    }
    static byte[] ReadBytes(Stream input,int length){
        byte[] bytes=new byte[length];
        for(int i=0,n;i<length;i+=n){
            n=input.Read(bytes,i,length-i);
            if(n==0)throw new EndOfStreamException();
        }
        return bytes;
    }
    static List<IncomingEntry> ParsePlan(byte[] data){
        var rows=new List<IncomingEntry>();
        var names=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var folders=new HashSet<string>(StringComparer.Ordinal);
        var utf8=new UTF8Encoding(false,true);
        using(var lines=new StringReader(utf8.GetString(data))){
            string line;
            while((line=lines.ReadLine())!=null){
                string[] fields=line.Split(' ');
                long size;
                if(rows.Count>=200000||fields.Length!=3||!long.TryParse(fields[0],out size)||size< -1)throw new IOException();
                string name=utf8.GetString(Convert.FromBase64String(fields[2]));
                if(!names.Add(name)||(rows.Count==0)!=(name==""))throw new IOException();
                if(name!=""){
                    foreach(string part in name.Split('/'))if(!validName(part))throw new IOException();
                    if(!folders.Contains(name.Substring(0,Math.Max(0,name.LastIndexOf('/')))))throw new IOException();
                }
                if(size<0)folders.Add(name);
                rows.Add(new IncomingEntry{relative=name.Replace('/','\\'),size=size});
            }
        }
        if(rows.Count==0)throw new IOException();
        return rows;
    }
    static void NoLinks(string path){
        for(var d=new DirectoryInfo(path);d!=null;d=d.Parent)
            if(!d.Exists||(d.Attributes&FileAttributes.ReparsePoint)!=0)throw new IOException();
    }
    static string Identity(IncomingEntry row){
        var info=new FileInfo(row.path);
        var attr=File.GetAttributes(row.path);
        if((attr&FileAttributes.ReparsePoint)!=0||((attr&FileAttributes.Directory)!=0)!=(row.size<0))throw new IOException();
        if(row.size<0)return Directory.GetCreationTimeUtc(row.path).Ticks.ToString();
        return info.CreationTimeUtc.Ticks+":"+info.Length+":"+info.LastWriteTimeUtc.Ticks;
    }
    static void Remember(string stem,IncomingEntry row,int index){
        row.stamp=Identity(row);
        File.AppendAllText(stem+".owned",index+" "+row.stamp+"\n");
    }
    static string Reserve(string folder,string name,bool tree){
        NoLinks(folder);
        for(int i=1;i<1000;i++){
            string suffix=" ("+i+")";
            string leaf=i==1?name:tree?name+suffix:Path.GetFileNameWithoutExtension(name)+suffix+Path.GetExtension(name);
            string dest=Path.Combine(folder,leaf);
            if(tree){
                if(CreateDirectoryW(dest,IntPtr.Zero))return leaf;
                if(Marshal.GetLastWin32Error()!=183)throw new IOException();
            }else{
                try{using(File.Open(dest,FileMode.CreateNew,FileAccess.Write)){}return leaf;}
                catch(IOException){if(!File.Exists(dest)&&!Directory.Exists(dest))throw;}
            }
        }
        throw new IOException();
    }
    static void Attach(string stem,string folder,string leaf,List<IncomingEntry> rows){
        if(!validName(leaf))throw new IOException();
        string root=Path.Combine(folder,leaf);
        foreach(var e in rows)e.path=e.relative==""?root:Path.Combine(root,e.relative);
        if(File.Exists(stem+".owned"))foreach(string item in File.ReadLines(stem+".owned")){
            string[] fields=item.Split(' ');
            rows[int.Parse(fields[0])].stamp=fields[1];
        }
    }
    static void DiscardCopy(string stem,string folder){
        // Cancellation must not recursively delete a folder the user can edit.
        if(File.Exists(stem+".reserved")&&File.Exists(stem+".plan")){
            var rows=ParsePlan(File.ReadAllBytes(stem+".plan"));
            Attach(stem,folder,File.ReadAllText(stem+".reserved"),rows);
            rows.Reverse();
            foreach(var e in rows)if(e.stamp!=null){
                try{
                    NoLinks(Path.GetDirectoryName(e.path));
                    if(Identity(e)!=e.stamp)continue;
                    if(e.size<0)Directory.Delete(e.path,false);else File.Delete(e.path);
                }catch(IOException){}
            }
        }
        File.WriteAllText(stem+".stop","");
        ClearCopy(stem);
    }
    static void ClearCopy(string stem){
        foreach(string ext in new[]{".owned",".reserved",".plan",".target"})File.Delete(stem+ext);
    }
    static int ReceiveStream(string id,bool cancel){
        if(!System.Text.RegularExpressions.Regex.IsMatch(id,@"\A[a-f0-9]{32}\z"))return 2;
        string stem=Path.Combine(transferDir,id);
        using(var output=new StreamWriter(Console.OpenStandardOutput(),new UTF8Encoding(false)){AutoFlush=true}){
            if(File.Exists(stem+".received")){output.WriteLine("OK");return 0;}
            if(!File.Exists(stem+".target")||File.GetLastWriteTimeUtc(stem+".target")<DateTime.UtcNow.AddDays(-1)){
                output.WriteLine("EXPIRED");return 3;
            }
            using(var ticket=new FileStream(stem+".target",FileMode.Open,FileAccess.Read,FileShare.Delete))
            using(var reader=new StreamReader(ticket,Encoding.UTF8)){
                string folder=reader.ReadLine(),name=reader.ReadLine();
                if(!validName(name)||!Path.IsPathRooted(folder))throw new IOException();
                if(cancel){DiscardCopy(stem,folder);output.WriteLine("STOPPED");return 0;}
                NoLinks(folder);
                using(var input=new FileStream(new Microsoft.Win32.SafeHandles.SafeFileHandle(GetStdHandle(-10),false),FileAccess.Read,1,false)){
                    output.WriteLine("STREAM1");
                    int length=BitConverter.ToInt32(ReadBytes(input,4),0);
                    if(length<1||length>64*1024*1024)throw new IOException();
                    var data=ReadBytes(input,length);
                    var rows=ParsePlan(data);
                    if(File.Exists(stem+".plan")){
                        if(!System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(stem+".plan"),data)){
                            output.WriteLine("CHANGED");return 4;
                        }
                    }else File.WriteAllBytes(stem+".plan",data);
                    bool fresh=!File.Exists(stem+".reserved");
                    string leaf=fresh?Reserve(folder,name,rows[0].size<0):File.ReadAllText(stem+".reserved");
                    Attach(stem,folder,leaf,rows);
                    if(fresh){
                        File.WriteAllText(stem+".reserved",leaf);
                        Remember(stem,rows[0],0);
                    }
                    long start=0,total=0;
                    bool partial=false;
                    for(int i=0;i<rows.Count;i++){
                        var e=rows[i];
                        if(e.stamp!=null&&Identity(e)!=e.stamp){output.WriteLine("DESTINATION");return 5;}
                        if(e.size<0){
                            if(e.stamp==null){
                                NoLinks(Path.GetDirectoryName(e.path));
                                if(!CreateDirectoryW(e.path,IntPtr.Zero))throw new IOException();
                                Remember(stem,e,i);
                            }
                            continue;
                        }
                        if(e.stamp!=null)e.offset=new FileInfo(e.path).Length;
                        if(e.offset>e.size||(partial&&e.offset>0))throw new IOException();
                        if(e.offset<e.size)partial=true;
                        checked{total+=e.size;start+=e.offset;}
                    }
                    if(total-start>new DriveInfo(Path.GetPathRoot(folder)).AvailableFreeSpace){
                        output.WriteLine("SPACE");return 6;
                    }
                    output.WriteLine("OFFSET "+start);
                    var block=new byte[1024*1024];
                    for(int i=0;i<rows.Count;i++){
                        var e=rows[i];
                        if(e.size<0||(e.offset==e.size&&e.stamp!=null))continue;
                        NoLinks(Path.GetDirectoryName(e.path));
                        if(e.stamp!=null&&Identity(e)!=e.stamp)throw new IOException();
                        var file=new FileStream(e.path,e.stamp==null?FileMode.CreateNew:FileMode.Open,FileAccess.Write,FileShare.Read,65536,FileOptions.SequentialScan);
                        try{
                            using(file){
                                if(file.Length!=e.offset)throw new IOException();
                                file.Position=e.offset;
                                for(long left=e.size-e.offset;left>0;){
                                    int n=input.Read(block,0,(int)Math.Min(block.Length,left));
                                    if(n==0)throw new EndOfStreamException();
                                    file.Write(block,0,n);left-=n;
                                }
                            }
                        }finally{Remember(stem,e,i);}
                    }
                    if(Encoding.ASCII.GetString(ReadBytes(input,7))!="COMMIT\n")throw new IOException();
                    foreach(var e in rows)if(Identity(e)!=e.stamp)throw new IOException();
                    File.WriteAllText(stem+".ready",leaf);
                    File.Move(stem+".ready",stem+".received");
                    output.WriteLine("OK");
                    ClearCopy(stem);
                    return 0;
                }
            }
        }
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
    static bool IsFileApp(Point point,out bool codex){
        codex=false;
        try{
            uint pid=0; GetWindowThreadProcessId(GetAncestor(WindowFromPoint(point),2),out pid);
            using(var proc=Process.GetProcessById((int)pid)){
                string exe=proc.ProcessName.ToLowerInvariant();
                if(exe=="codex"||exe=="chatgpt"){
                    string package=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"WindowsApps","OpenAI.Codex_");
                    codex=proc.MainModule.FileName.StartsWith(package,StringComparison.OrdinalIgnoreCase);
                }
                return codex||exe=="chrome"||exe=="wechat"||exe=="weixin";
            }
        }catch{return false;}
    }
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hwnd,out uint pid);
    async void ReceiveFile(string id,string folder,string name,bool app,Func<string,bool> paste){
        string stem=Path.Combine(transferDir,id);
        try{
            string src=await Task.Run(()=>{
                for(int i=0;i<86400;i++){
                    if(File.Exists(stem+".stop"))return null;
                    if(File.Exists(stem+".received"))return stem+".received";
                    if(File.Exists(stem+".in"))return stem+".in";
                    if(File.Exists(stem+".treein"))return stem+".treein";
                    Thread.Sleep(i<20?100:1000);
                }
                throw new IOException();
            });
            if(src==null)return;
            string saved;
            if(src==stem+".received"){
                string leaf=File.ReadAllText(src);
                if(!validName(leaf))throw new IOException();
                saved=Path.Combine(folder,leaf);
            }else{
                saved=await Task.Run(()=>FinishCopy(src,folder,name));
                File.WriteAllText(stem+".ok","");
                try{File.Delete(src);File.Delete(stem+".target");}catch{}
            }
            if(app){
                if(paste==null||!paste(saved))OfferFile(saved);
            }
            else NotifyCopy("已复制到 Windows · "+Path.GetFileName(saved));
        }catch{
            try{File.WriteAllText(stem+".error","");}catch{}
            if(!File.Exists(stem+".stop"))NotifyCopy("复制失败，请检查文件名、链接和磁盘空间");
        }
    }
    // Both input paths run on the UI thread. Never inject Ctrl+Z into the
    // foreground application: without a registered hotkey that would undo.
    DateTime lastCapture;
    void CaptureRegion(){
        var now=DateTime.UtcNow;
        if(quitting||(shown&&!localPointer)||projecting||pressed!=0||(now-lastCapture).TotalMilliseconds<400)return;
        lastCapture=now;
        ArmScreenshot();
        try{
            string tool=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),"ShareX","ShareX.exe");
            if(File.Exists(tool)){
                using(var self=Process.GetCurrentProcess()){
                    foreach(var proc in Process.GetProcessesByName("ShareX"))using(proc){
                        if(proc.SessionId!=self.SessionId)continue;
                        using(Process.Start(new ProcessStartInfo(tool,"-RectangleRegion"){UseShellExecute=false})){}
                        return;
                    }
                }
            }
        }catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
        try{using(Process.Start(new ProcessStartInfo("ms-screenclip:"){UseShellExecute=true})){}}
        catch(System.ComponentModel.Win32Exception){System.Media.SystemSounds.Beep.Play();}
    }
    void DragMessage(string msg){
        if(!pointerEnabled||state!=3||projecting||!connected)return;
        try{
            if(msg.StartsWith("paste-image ")){PasteSharedImage(msg.Substring(12));return;}
            if(msg=="capture"){if(driving)CaptureRegion();return;}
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
            if(msg.StartsWith("preview icon:")){
                var image=msg.Split(':');
                if(image.Length==4&&incoming.Count>0&&image[1]==incoming[0].Item1){
                    try{badge.Chunk(image[2],image[3]);}catch{}
                }
                return;
            }
            if(msg.StartsWith("preview ")){
                CancelDrag();
                string[] entries=msg.Substring(8).Split(' ');
                if(entries.Length>12)return;
                foreach(string entry in entries){
                    var parts=entry.Split(':');
                    if((parts.Length!=2&&parts.Length!=3)||(parts.Length==3&&parts[2]!="D"&&parts[2]!="F")||!System.Text.RegularExpressions.Regex.IsMatch(parts[0],"^[0-9a-f]{32}$"))throw new FormatException();
                    string name=Encoding.UTF8.GetString(Convert.FromBase64String(parts[1]));
                    if(!validName(name))throw new FormatException();
                    incoming.Add(Tuple.Create(parts[0],name,parts.Length==3&&parts[2]=="D"));
                }
                // A preview carrying our own Explorer offer is travelling back
                // home. Never treat it as permission to copy a second file.
                badge.returning=incoming.Exists(file=>offers.ContainsKey(file.Item1));
                badge.Preview(incoming);dragTimer.Start();return;
            }
            if(incoming.Count!=0&&msg=="drop "+incoming[0].Item1){
                if(badge.returning){CancelDrag();return;}
                badge.Hide();
                Point point=Cursor.Position;
                string dir=Destination(point);
                bool codex=false;
                bool app=dir==null&&IsFileApp(point,out codex);
                var paste=codex&&incoming.Count==1&&incoming[0].Item2.EndsWith(".png",StringComparison.OrdinalIgnoreCase)
                    ?TypedText.ScreenshotTarget(point):null;
                if(app){
                    dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile),"Downloads","CubeRoot");
                    Directory.CreateDirectory(dir);
                }
                if(dir==null||!Directory.Exists(dir)){NotifyCopy("请放到桌面或已打开的文件夹");CancelDrag();return;}
                Directory.CreateDirectory(transferDir);
                foreach(var file in incoming){
                    string ticket=Path.Combine(transferDir,file.Item1+".target");
                    using(var f=new FileStream(ticket,FileMode.CreateNew,FileAccess.Write))
                    using(var w=new StreamWriter(f,new UTF8Encoding(false))){
                        w.WriteLine(dir);w.WriteLine(file.Item2);
                    }
                    Send("take "+file.Item1);
                    ReceiveFile(file.Item1,dir,file.Item2,app,paste);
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
            watch.Tick+=(s,e)=>{
                if(!OwnsPixel()){Restore();return;}
                var info=new CursorInfo{size=Marshal.SizeOf(typeof(CursorInfo))};
                if(GetCursorInfo(ref info)&&(info.flags&1)!=0)SetCursor(IntPtr.Zero);
            };
        }
        bool OwnsPixel(){return parked&&Cursor.Position==pixel&&WindowFromPoint(pixel)==Handle;}
        public void Park(Point last){
            if(OwnsPixel())return;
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
    volatile bool driving;
    readonly object pointerLock=new object();
    readonly RemoteInput studioKeys;
    bool studioClicked;
    void ReleaseStudioKeys(){
        studioClicked=false;
        studioKeys.Reset();
    }
    // Called on the UI thread, ordered after the click on the same pipe.
    void StudioKey(int key,int down,uint? copyTo=null,byte[] paste=null,uint expected=0){
        lock(pointerLock){
            if(key==0||!studioClicked||state!=10||!driving||!localPointer||!LocalSurface()){
                ReleaseStudioKeys();return;
            }
            if((copyTo.HasValue||paste!=null)&&!studioKeys.ControlOnly)return;
            if(copyTo.HasValue)WatchStudioCopy(copyTo.Value);
            if(paste!=null&&!InstallStudioText(paste,expected))return;
            if(key>0&&key<255&&(down==0||down==1))
                studioKeys.Deliver("k "+key+" "+down);
        }
    }
    volatile bool pointerEnabled;
    // The video can stay connected on another desktop. Only the visible
    // surface owns the mouse. Independent file drag stays off here.
    volatile bool localPointer;
    readonly System.Windows.Forms.Timer surfaceTimer=new System.Windows.Forms.Timer();
    int lastSurface;
    // The direct Mini stream (10) shares this pipe. The standby Mini (12)
    // has a separate channel and must never receive the primary pointer.
    bool PointerSurface {get{return ViewerVisible&&input&&(state==1||state==2||state==10);}}
    bool LocalSurface(){
        if(!PointerSurface||changingDesk||Foreground||
           controls||projecting||!DesktopAvailable())return false;
        int cloak;
        return WindowState==FormWindowState.Minimized||
            (DwmGetWindowAttribute(Handle,14,out cloak,4)==0&&(cloak&2)!=0);
    }
    void CheckSurface(){
        bool local=LocalSurface();
        if(local&&state==10)PollStudioClipboard(!localPointer);
        else copyTarget=IntPtr.Zero;
        if(local!=localPointer){
            if(!local)EndPointer();
            else localPointer=true;
        }else if(!local||unchecked(Environment.TickCount-lastSurface)<350)return;
        lastSurface=Environment.TickCount;
        Send(local?"local-pointer":"viewer");
    }
    bool AcceptPointer {get{return connected&&!projecting&&
        ((state==3&&pointerEnabled)||(localPointer&&PointerSurface));}}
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
        lock(pointerLock){localPointer=pointerEnabled=false;driving=false;Buttons(0);ReleaseStudioKeys();}
        if(InvokeRequired){
            if(!quitting)BeginInvoke((Action)(()=>{spot.Restore();CancelDrag();}));
        }else {spot.Restore();CancelDrag();}
    }
    void PointerPacket(byte[] packet){
        // Keep UI dispatch outside pointerLock. The UI thread also stops sharing.
        bool restore=false;
        lock(pointerLock){
            if(!AcceptPointer)return;
            if(Number(packet,0)==-1){
                ReleaseStudioKeys();
                Buttons(0);
                // On reconnect there is no last shared position. Park only if
                // Windows is still at the sampled pixel when the UI catches up.
                Point last=driving?lastShared:Cursor.Position;
                driving=false;
                BeginInvoke((Action)(()=>{
                    if(AcceptPointer&&!driving&&!quitting&&routePad==null&&
                       (!shown||(localPointer&&LocalSurface())))spot.Park(last);
                }));
                return;
            }
            restore=!driving;
        }
        if(restore)Invoke((Action)spot.Restore);
        lock(pointerLock){
            if(!AcceptPointer)return;
            int x=Number(packet,0),y=Number(packet,4),b=Number(packet,8),v=Number(packet,12),h=Number(packet,16);
            if(x<0||x>=1920||y<0||y>=1080||b<0||b>7||v< -1200||v>1200||h< -1200||h>1200)
                throw new InvalidDataException();
            Rectangle r=Screen.PrimaryScreen.Bounds;
            lastShared=new Point(r.Left+x*(r.Width-1)/1919,r.Top+y*(r.Height-1)/1079);
            if(!SetCursorPos(lastShared.X,lastShared.Y)){
                EndPointer();Send("blocked");return;
            }
            // Touchpad desktop gestures can leave CURSOR_SUPPRESSED set.
            // SetCursorPos alone moves an invisible cursor until mouse input.
            if(restore){
                var info=new CursorInfo{size=Marshal.SizeOf(typeof(CursorInfo))};
                if(GetCursorInfo(ref info)&&(info.flags&2)!=0)
                    mouse_event(0x8001,(uint)(((long)(lastShared.X-r.Left)*65536+32768)/r.Width),
                        (uint)(((long)(lastShared.Y-r.Top)*65536+32768)/r.Height),0,UIntPtr.Zero);
            }
            if(state==10&&localPointer&&(b&~pressed&3)!=0)studioClicked=true;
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
    bool ViewerVisible { get { return shown&&!switching&&connected; } }
    void RefreshCursor(){
        // Both video sources composite the Mac cursor. Focus gates input,
        // but even a view-only or inactive viewer must not draw a second cursor.
        bool here=ViewerVisible&&OverViewer&&!changingDesk;
        CursorMode(here&&!MiniVisible&&InputEnabled&&Foreground);
        if(here)SetCursor(IntPtr.Zero);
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
                RememberViewerPoint();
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
                    bool advertisedCapture=false;
                    while(!quitting){
                        Read(pipe,h,4);int n=Number(h,0);
                        if(n==2 && state==0){Send("mini-input");Send("mini-keys");Send("mini-clipboard");}
                        // 10/11 identify a Mini with a composited cursor and
                        // distinguish view-only from a live input grant.
                        if(n==10||n==11){
                            lastBeat=Environment.TickCount;
                            if(n==10&&localPointer)EndPointer();
                            ChangeSource(10,n==11);continue;
                        }
                        if((n==5||n==13) && state==0){
                            using(var display=n==13?new ExtensionDisplay():null)Project(pipe,replies,n==13);
                            break;
                        }
                        if(n==6){Read(pipe,buffer,20);PointerPacket(buffer);continue;}
                        if(n==14){
                            Read(pipe,buffer,8);
                            int key=Number(buffer,0),down=Number(buffer,4);
                            Invoke((Action)(()=>StudioKey(key,down)));
                            continue;
                        }
                        if(n==15){
                            // Only an explicit C/X/V chord carries clipboard metadata.
                            Read(pipe,buffer,16);
                            int key=Number(buffer,0),len=Number(buffer,12);
                            uint source=(uint)Number(buffer,4),expected=(uint)Number(buffer,8);
                            if(state!=10||len<0||len>MaxStudioText||
                               !(key==86?len>0:((key==67||key==88)&&len==0)))throw new InvalidDataException();
                            byte[] paste=len==0?null:new byte[len];
                            if(paste!=null)Read(pipe,paste,len);
                            Invoke((Action)(()=>StudioKey(key,1,len==0?(uint?)source:null,paste,expected)));
                            continue;
                        }
                        if(n==8){
                            Read(pipe,h,4);int len=Number(h,0);
                            if(len<1||len>16000)throw new InvalidDataException();
                            Read(pipe,buffer,len);
                            string msg=Encoding.ASCII.GetString(buffer,0,len);
                            if(state==1||state==2){
                                if(msg=="capture")BeginInvoke((Action)(()=>{
                                    if((state==1||state==2)&&driving&&AcceptPointer&&LocalSurface())CaptureRegion();
                                }));
                                continue;
                            }
                            if(!pointerEnabled||state!=3)continue;
                            BeginInvoke((Action)(()=>DragMessage(msg)));continue;
                        }
                        if(n==7){
                            if(state!=3)Invoke((Action)Dismiss);
                            state=3;input=false;lastBeat=Environment.TickCount;
                            pointerEnabled=true;Send("pointer");continue;
                        }
                        if(n>0&&n<=20){
                            if(!localPointer||(n!=17&&n!=18))EndPointer();
                            lastBeat=Environment.TickCount;
                            ChangeSource(n&15,(n&16)!=0);
                            if(!advertisedCapture&&(n==17||n==18)){
                                Send("screen-capture");
                                advertisedCapture=true;
                            }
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
    // Steady-state fullscreen only marks our viewer. Leave the user's
    // taskbar preferences alone. The gesture snapshot is handled separately.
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
    // Keep the two desktops separate from video transport. Switching desktops
    // never releases the capture or changes the Mac's display arrangement.
    [ComImport,Guid("A5CD92FF-29BE-454C-8D04-D82879FB3F1B"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface DesktopManager {
        [PreserveSig] int IsWindowOnCurrentVirtualDesktop(IntPtr hwnd,out int current);
        [PreserveSig] int GetWindowDesktopId(IntPtr hwnd,out Guid id);
        [PreserveSig] int MoveWindowToDesktop(IntPtr hwnd,ref Guid id);
    }
    sealed class Desks {
        public Guid current;
        public List<Guid> ids=new List<Guid>();
        public static Desks Read(){
            const string key=@"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Explorer\VirtualDesktops";
            var active=Microsoft.Win32.Registry.GetValue(key,"CurrentVirtualDesktop",null) as byte[];
            var list=Microsoft.Win32.Registry.GetValue(key,"VirtualDesktopIDs",null) as byte[];
            if(active==null||active.Length!=16||list==null||list.Length%16!=0)return null;
            var result=new Desks{current=new Guid(active)};
            var id=new byte[16];
            for(int i=0;i<list.Length;i+=16){
                Buffer.BlockCopy(list,i,id,0,16);
                result.ids.Add(new Guid(id));
            }
            return result.ids.Contains(result.current)?result:null;
        }
    }
    readonly string deskFile=Path.Combine(Path.GetDirectoryName(Application.ExecutablePath),"viewer-desktops.txt");
    Guid localDesk,macDesk;
    bool changingDesk,parkedForApp,leftWhileParked;
    int viewGeneration;
    bool PlaceOnMac(){
        var type=Type.GetTypeFromCLSID(new Guid("AA509086-5CA9-4C25-8F95-589D3C07B48A"));
        var manager=(DesktopManager)Activator.CreateInstance(type);
        try{
            Guid id;
            if(manager.GetWindowDesktopId(Handle,out id)!=0||id!=macDesk){
                var target=macDesk;
                if(manager.MoveWindowToDesktop(Handle,ref target)!=0)return false;
            }
            int visible;
            return manager.IsWindowOnCurrentVirtualDesktop(Handle,out visible)==0&&visible!=0;
        }finally{Marshal.ReleaseComObject(manager);}
    }
    // Windows exposes movement of our own window via COM. Ask the shell to
    // create/switch desktops with its ordinary shortcuts. Check each transition
    // before proceeding and never close or repurpose a user's other desktop.
    async Task<byte> SelectDesk(int op){
        if(!ViewerVisible||changingDesk)return 2;
        int generation=viewGeneration;
        changingDesk=true;
        try{
            var desks=Desks.Read();
            if(desks==null)return 2;
            if(op==0)return (byte)(desks.current==macDesk?(WindowState==FormWindowState.Minimized?0:1):desks.current==localDesk?0:2);
            if(Control.MouseButtons!=MouseButtons.None||!DesktopAvailable())return 2;
            Forward("r");CursorMode(false);
            if(op==2&&!desks.ids.Contains(macDesk)){
                if(File.Exists(deskFile)){
                    var pair=File.ReadAllLines(deskFile);
                    if(pair.Length==2){Guid.TryParse(pair[0],out localDesk);Guid.TryParse(pair[1],out macDesk);}
                }
                if(!desks.ids.Contains(macDesk)){
                    localDesk=desks.current;
                    if(!TypedText.DesktopShortcut(Keys.D))return 2;
                    var before=desks;
                    for(int i=0;i<35;i++){
                        await Task.Delay(50);
                        if(generation!=viewGeneration||!ViewerVisible)return 2;
                        desks=Desks.Read();
                        if(desks!=null&&!before.ids.Contains(desks.current)&&desks.ids.Count==before.ids.Count+1)break;
                    }
                    if(desks==null||before.ids.Contains(desks.current)||desks.ids.Count!=before.ids.Count+1)return 2;
                    macDesk=desks.current;
                    try{File.WriteAllLines(deskFile,new[]{localDesk.ToString(),macDesk.ToString()});}catch(IOException){}
                }
            }
            Guid goal=op==1?localDesk:macDesk;
            if(!desks.ids.Contains(goal))return 2;
            for(int step=0;desks.current!=goal&&step<8;step++){
                int index=desks.ids.IndexOf(desks.current),next=desks.ids.IndexOf(goal);
                if(index<0||next<0)return 2;
                Guid expected=desks.ids[index+Math.Sign(next-index)];
                if(!TypedText.DesktopShortcut(next<index?Keys.Left:Keys.Right))return 2;
                for(int i=0;i<22;i++){
                    await Task.Delay(50);
                    if(generation!=viewGeneration||!ViewerVisible)return 2;
                    desks=Desks.Read();
                    if(desks!=null&&desks.current==expected)break;
                }
                if(desks==null||desks.current!=expected)return 2;
                await Task.Delay(200);
                desks=Desks.Read();
                if(generation!=viewGeneration||!ViewerVisible||desks==null||desks.current!=expected)return 2;
            }
            if(desks.current!=goal)return 2;
            if(op==1){
                if(parkedForApp)leftWhileParked=true;
                return 0;
            }
            if(!PlaceOnMac())return 2;
            RestoreViewer();
            return 1;
        }catch(Exception e){Report("desktop "+e.GetType().Name);return 2;}
        finally{changingDesk=false;}
    }
    async void OpenMacDesk(){
        if(await SelectDesk(2)==2&&ViewerVisible)Report("desktop unavailable; staying full screen");
    }
    void ReturnToLocal(){
        if(changingDesk||!Foreground||localDesk==Guid.Empty)return;
        try{
            var desks=Desks.Read();
            if(desks==null||desks.current!=macDesk||!desks.ids.Contains(localDesk))return;
            int delta=desks.ids.IndexOf(localDesk)-desks.ids.IndexOf(macDesk);
            if(Math.Abs(delta)==1)TypedText.DesktopShortcut(delta<0?Keys.Left:Keys.Right);
        }catch(Exception e){Report("desktop return "+e.GetType().Name);}
    }
    // A separate ordered SSH stream avoids waiting behind video or launching
    // a new process per swipe. Only a horizontal four-contact gesture is valid.
    const string SwipePipe=PipeName+".Swipe";
    sealed class DesktopPad : IDisposable {
        [StructLayout(LayoutKind.Sequential)] struct PadParams {
            public uint type,count,feedback;
            public IntPtr monitor;
            public uint width,height,options;
        }
        [StructLayout(LayoutKind.Sequential)] struct Contact {
            public uint pointerType,id,frame,flags;
            public IntPtr device,window;
            public Point pixel,location,rawPixel,rawLocation;
            public uint time,history;
            public int input;
            public uint keys;
            public ulong performance;
            public uint button;
        }
        [StructLayout(LayoutKind.Sequential)] struct Touch {
            public uint type;
            public Contact contact;
            public uint flags,mask;
            public Rectangle rect,rawRect;
            public uint orientation,pressure;
        }
        [DllImport("user32.dll",SetLastError=true)] static extern IntPtr CreateSyntheticPointerDevice2(ref PadParams p);
        [DllImport("user32.dll",SetLastError=true)] static extern bool InjectSyntheticPointerInput(IntPtr d,[In] Touch[] contacts,uint n);
        [DllImport("user32.dll")] static extern void DestroySyntheticPointerDevice(IntPtr d);
        const uint touchpad=5, confidence=0x4000, down=0x10006, move=0x20006, up=0x40000;
        readonly Touch[] fingers=new Touch[4];
        readonly IntPtr device;
        int x;
        public bool active {get;private set;}
        public DesktopPad(){
            // Hundredths of a millimetre. Physical size + gesture-only excludes clicks.
            var p=new PadParams{type=touchpad,count=4,feedback=3,width=16000,height=9000,options=3};
            device=CreateSyntheticPointerDevice2(ref p);
            if(device==IntPtr.Zero)throw new System.ComponentModel.Win32Exception();
        }
        void Frame(int offset,uint phase){
            for(int i=0;i<fingers.Length;i++){
                fingers[i].type=touchpad;
                fingers[i].contact=new Contact{pointerType=touchpad,id=(uint)i+1,flags=phase|confidence,
                    location=new Point(6000+i*1300+offset,3800)};
            }
            if(!InjectSyntheticPointerInput(device,fingers,4))throw new System.ComponentModel.Win32Exception();
            x=offset;active=phase!=up;
        }
        public void Start(){Frame(0,down);}
        public void Move(int offset){Frame(offset,move);}
        public void Hold(){Frame(x,move);}
        public void Finish(bool cancel){
            if(!active)return;
            if(cancel&&x!=0){
                // An instantaneous jump to zero followed by lift can get
                // coalesced, committing the desktop we were previewing.
                int start=x;
                for(int i=7;i>=0;i--){Move(start*i/8);Thread.Sleep(9);}
                Hold();
            }
            Frame(x,up);
        }
        public void Dispose(){
            try{Finish(true);}finally{DestroySyntheticPointerDevice(device);}
        }
    }
    // The direct Studio extension (10) owns the primary pipe just like
    // the Pro. A standby Mini (12) has no swipe channel of its own.
    bool SwipeEnabled {get{return PointerSurface&&!projecting&&unchecked(Environment.TickCount-lastBeat)<1700;}}
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] static extern IntPtr FindWindow(string cls,string title);
    [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr hwnd,int command);
    // Explorer snapshots the outgoing taskbar separately, even behind a
    // fullscreen viewer. Once VirtualDesktopGestureSwitcher appears the
    // snapshot is fixed. Restore immediately, including on cancel or pipe EOF.
    // The short restoration timer must survive a receiver crash or stalled UI.
    static int SwipePreview(string parent){
        int pid;
        if(!int.TryParse(parent,out pid)||!Console.IsInputRedirected)return 2;
        SetProcessDPIAware();
        try{
            using(var owner=Process.GetProcessById(pid))
            using(var requests=Console.OpenStandardInput()){
                if(!String.Equals(owner.MainModule.FileName,Application.ExecutablePath,StringComparison.OrdinalIgnoreCase))return 2;
                while(requests.ReadByte()==1&&!owner.HasExited){
                    var screen=Screen.PrimaryScreen.Bounds;
                    var viewer=GetAncestor(WindowFromPoint(new Point(screen.Left+screen.Width/2,screen.Top+screen.Height/2)),2);
                    uint process;
                    if(GetWindowThreadProcessId(viewer,out process)==0||process!=pid||
                       GetAncestor(WindowFromPoint(new Point(screen.Left+5,screen.Bottom-5)),2)!=viewer||
                       Control.MouseButtons!=MouseButtons.None||!DesktopAvailable())continue;
                    var bar=FindWindow("Shell_TrayWnd",null);
                    if(bar==IntPtr.Zero||!IsWindowVisible(bar)||!ShowWindowAsync(bar,0))continue;
                    try{
                        var wait=Stopwatch.StartNew();
                        while(wait.ElapsedMilliseconds<350&&!owner.HasExited){
                            Thread.Sleep(10);
                            if(IsWindowVisible(FindWindow("VirtualDesktopGestureSwitcher",null))){
                                Thread.Sleep(50);
                                break;
                            }
                        }
                    }finally{
                        if(FindWindow("Shell_TrayWnd",null)==bar)ShowWindowAsync(bar,8); // SW_SHOWNA
                    }
                }
            }
        }catch(IOException){}catch(ArgumentException){}catch(System.ComponentModel.Win32Exception){}
        return 0;
    }
    Process preview;
    void StartPreview(){
        if(preview!=null&&!preview.HasExited)return;
        StopPreview();
        try{
            preview=Process.Start(new ProcessStartInfo(Application.ExecutablePath,"swipe-preview "+Process.GetCurrentProcess().Id){
                UseShellExecute=false,RedirectStandardInput=true,CreateNoWindow=true
            });
        }catch(System.ComponentModel.Win32Exception){}
    }
    void StopPreview(){
        if(preview==null)return;
        try{preview.StandardInput.Close();}catch(IOException){}
        preview.Dispose();preview=null;
    }
    IntPtr PrepareSwipe(){
        if(!ViewerVisible||changingDesk||WindowState!=FormWindowState.Normal)return IntPtr.Zero;
        var bar=FindWindow("Shell_TrayWnd",null);
        if(bar==IntPtr.Zero||!IsWindowVisible(bar))return IntPtr.Zero;
        StartPreview();
        if(preview==null)return IntPtr.Zero;
        try{
            var output=preview.StandardInput.BaseStream;
            output.WriteByte(1);
            output.Flush();
            return bar;
        }catch(IOException){StopPreview();return IntPtr.Zero;}
    }
    // The built-in precision touchpad bypasses the Mac swipe pipe. Only
    // inspect the HID contact count while the Mac viewer is on this desktop.
    [DllImport("user32.dll")] static extern uint GetRawInputDeviceInfoW(IntPtr device,uint cmd,byte[] buffer,ref uint size);
    [DllImport("hid.dll")] static extern int HidP_GetUsageValue(int type,ushort page,ushort link,ushort usage,
        out uint value,byte[] descriptor,byte[] report,uint length);
    IntPtr padDevice;
    byte[] padDescriptor;
    bool watchingPad;
    int lastContacts;
    void WatchPad(bool enable){
        if(watchingPad==enable)return;
        var item=new RawDevice{page=13,usage=5,flags=enable?0x100u:1u,target=enable?Handle:IntPtr.Zero};
        if(RegisterRawInputDevices(new[]{item},1,(uint)Marshal.SizeOf(item)))watchingPad=enable;
        padDevice=IntPtr.Zero;padDescriptor=null;lastContacts=0;
    }
    void PadContacts(IntPtr raw){
        uint header=(uint)(8+IntPtr.Size*2),size=0;
        if(GetRawInputData(raw,0x10000003,null,ref size,header)!=0||size<=header+8||size>4096)return;
        var data=new byte[size];
        if(GetRawInputData(raw,0x10000003,data,ref size,header)!=size||BitConverter.ToInt32(data,0)!=2)return;
        var device=IntPtr.Size==8?new IntPtr(BitConverter.ToInt64(data,8)):new IntPtr(BitConverter.ToInt32(data,8));
        if(device==IntPtr.Zero)return;
        if(device!=padDevice){
            uint bytes=0;
            if(GetRawInputDeviceInfoW(device,0x20000005,null,ref bytes)!=0||bytes==0||bytes>65536)return;
            var descriptor=new byte[bytes];
            if(GetRawInputDeviceInfoW(device,0x20000005,descriptor,ref bytes)!=bytes)return;
            padDevice=device;padDescriptor=descriptor;
        }
        int length=BitConverter.ToInt32(data,(int)header);
        if(length<=0||length>data.Length-header-8)return;
        var report=new byte[length];
        Buffer.BlockCopy(data,(int)header+8,report,0,length);
        uint count;
        if(HidP_GetUsageValue(0,13,0,0x54,out count,padDescriptor,report,(uint)length)!=0x110000)return;
        if(count<3||count>4)return;
        int now=Environment.TickCount;
        if(lastContacts==0||unchecked(now-lastContacts)>180)PrepareSwipe();
        lastContacts=now;
    }
    int SwipeDirection(out bool fromMac){
        fromMac=false;
        if(!SwipeEnabled||changingDesk||Control.MouseButtons!=MouseButtons.None||
           Control.ModifierKeys!=Keys.None||!DesktopAvailable())return 0;
        var desks=Desks.Read();
        if(desks==null||!desks.ids.Contains(localDesk)||!desks.ids.Contains(macDesk))return 0;
        int order=desks.ids.IndexOf(macDesk)-desks.ids.IndexOf(localDesk);
        if(Math.Abs(order)!=1)return 0;
        fromMac=desks.current==macDesk;
        return fromMac?order:desks.current==localDesk?-order:0;
    }
    void TrackSwipe(Stream pipe,DesktopPad pad){
        // 250 begin, 1..241 signed displacement centred on 121, 251 lift,
        // 252 cancel. Absolute positions allow coalescing after a delayed read.
        var buffer=new byte[256];
        int last=0,direction=0;
        bool fromMac=false;
        while(!quitting){
            var read=pipe.ReadAsync(buffer,0,buffer.Length);
            while(pad.active&&!read.Wait(10)){
                if(unchecked(Environment.TickCount-last)>300||!SwipeEnabled){
                    pad.Finish(true);direction=0;
                }else pad.Hold();
            }
            int count=read.GetAwaiter().GetResult();
            if(count==0)return;
            last=Environment.TickCount;
            for(int i=0;i<count;i++){
                int value=buffer[i];
                if(value==250){
                    pad.Finish(true);
                    direction=(int)Invoke((Func<int>)(()=>SwipeDirection(out fromMac)));
                }else if(value==251||value==252||!SwipeEnabled){
                    pad.Finish(value!=251||!SwipeEnabled);
                    direction=0;
                }else if(direction!=0&&value>=1&&value<=241){
                    while(i+1<count&&buffer[i+1]>=1&&buffer[i+1]<=241)value=buffer[++i];
                    int x=(value-121)*45;
                    if(!pad.active){
                        if(x*direction<=0)continue;
                        // Start the snapshot window on the first valid motion,
                        // not on touch-down. Only the pipe thread waits.
                        if(fromMac){
                            var bar=(IntPtr)Invoke((Func<IntPtr>)PrepareSwipe);
                            var wait=Stopwatch.StartNew();
                            while(bar!=IntPtr.Zero&&IsWindowVisible(bar)&&wait.ElapsedMilliseconds<55)Thread.Sleep(1);
                        }
                        pad.Start();
                    }
                    pad.Move(x*direction<0?0:x);
                }
            }
        }
    }
    void ListenSwipe(){
        var acl=UserPipeSecurity();
        while(!quitting){
            try{
                using(var ack=new NamedPipeServerStream(SwipePipe+"Ack",PipeDirection.Out,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,256,256,acl))
                using(var pipe=new NamedPipeServerStream(SwipePipe,PipeDirection.In,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,256,256,acl)){
                    pipe.WaitForConnection();ack.WaitForConnection();
                    if(!Owned(pipe,ack))continue;
                    using(var pad=new DesktopPad()){
                        ack.WriteByte(1);
                        TrackSwipe(pipe,pad);
                    }
                }
            }catch(Exception e){
                if(!quitting){Report("swipe "+e.Message);Thread.Sleep(500);}
            }
        }
    }
    const string ViewPipe=PipeName+".View";
    static int ViewCommand(string action){
        int op=Array.IndexOf(new[]{"status","local","mac"},action);
        if(op<0)return 2;
        try{
            using(var pipe=new NamedPipeClientStream(".",ViewPipe,PipeDirection.InOut,PipeOptions.Asynchronous,TokenImpersonationLevel.Identification)){
                pipe.Connect(2000);
                pipe.WriteByte((byte)op);
                byte[] reply=new byte[1];
                var read=pipe.ReadAsync(reply,0,1);
                if(!read.Wait(5500)||read.Result!=1||reply[0]>1)return 3;
                Console.WriteLine(reply[0]==1?"mac":"local");
                return 0;
            }
        }catch(Exception){return 1;}
    }
    void ListenView(){
        var acl=UserPipeSecurity();
        while(!quitting){
            try{
                using(var pipe=new NamedPipeServerStream(ViewPipe,PipeDirection.InOut,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,256,256,acl)){
                    pipe.WaitForConnection();
                    byte[] data=new byte[1];
                    var read=pipe.ReadAsync(data,0,1);
                    if(!read.Wait(2000)||read.Result!=1||data[0]>2)continue;
                    int op=data[0];
                    var work=(Task<byte>)Invoke((Func<Task<byte>>)(()=>SelectDesk(op)));
                    byte result=work.GetAwaiter().GetResult();
                    pipe.WriteByte(result);
                }
            }catch(Exception){if(!quitting)Thread.Sleep(200);}
        }
    }
    void PresentViewer(){
        bool opening=!shown;
        Text=MiniVisible?"Mac Mini":"MacBook Pro";
        if(WindowState!=FormWindowState.Normal)WindowState=FormWindowState.Normal;
        Bounds=Screen.PrimaryScreen.Bounds;
        if(!shown){Show();shown=true;Activate();}
        StartPreview();
        geometry=null;
        MarkFullscreen(true);
        TopMost=true;
        if(MiniVisible||InputEnabled)FocusViewer();
        if(opening){viewGeneration++;BeginInvoke((Action)OpenMacDesk);}
    }
    [StructLayout(LayoutKind.Sequential)]
    struct WindowRect { public int left,top,right,bottom; }
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr hwnd,out WindowRect rect);
    [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr hwnd,uint command);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr hwnd,IntPtr after,int x,int y,int width,int height,uint flags);

    // The remote cursor is part of the video. A background Windows dialog
    // above it covers both the desktop and cursor, even when the local mouse
    // hasn't moved. Raise only our foreground viewer, never the dialog.
    internal static void KeepVideoVisible(IntPtr viewer,Rectangle bounds){
        if(GetForegroundWindow()!=viewer||Control.MouseButtons!=MouseButtons.None)return;
        const uint previous=3; // GW_HWNDPREV
        uint ownProcess;
        GetWindowThreadProcessId(viewer,out ownProcess);
        var cls=new StringBuilder(64);
        IntPtr h=viewer;
        for(int i=0;i<64;i++){
            h=GetWindow(h,previous);
            if(h==IntPtr.Zero)return;
            if(!IsWindowVisible(h)||GetClassName(h,cls,cls.Capacity)==0||cls.ToString()!="#32770")continue;
            uint process;
            WindowRect rect;
            if(GetWindowThreadProcessId(h,out process)==0||process==ownProcess||!GetWindowRect(h,out rect))continue;
            Rectangle area=Rectangle.Intersect(bounds,Rectangle.FromLTRB(rect.left,rect.top,rect.right,rect.bottom));
            if(area.Width<=0||area.Height<=0)continue;
            var center=new Point(area.Left+area.Width/2,area.Top+area.Height/2);
            if(GetAncestor(WindowFromPoint(center),2)!=h)continue;
            // HWND_TOPMOST, no move, resize, activation or owner reordering.
            if(GetForegroundWindow()==viewer&&Control.MouseButtons==MouseButtons.None)
                SetWindowPos(viewer,new IntPtr(-1),0,0,0,0,0x0013|0x0200);
            return;
        }
    }
    void RestoreViewer(){
        parkedForApp=leftWhileParked=false;
        if(WindowState==FormWindowState.Minimized)WindowState=FormWindowState.Normal;
        FocusViewer();
        if(Foreground){MarkFullscreen(true);TopMost=true;RefreshCursor();}
    }
    [DllImport("user32.dll",EntryPoint="GetWindowLongW")]
    static extern int WindowFlags(IntPtr hwnd,int index);
    [DllImport("dwmapi.dll")]
    static extern int DwmGetWindowAttribute(IntPtr hwnd,int attribute,out int value,int size);
    // An app switch can leave a full-screen video behind a local window on
    // the very same desktop. Park only our viewer. Ignore task view, menus,
    // notifications, our own UI and windows on a different virtual desktop.
    bool LocalAppInFront(){
        var h=GetForegroundWindow();
        if(h==IntPtr.Zero||h==Handle||!IsWindowVisible(h)||Control.MouseButtons!=MouseButtons.None)return false;
        uint pid,own;
        if(GetWindowThreadProcessId(h,out pid)==0||GetWindowThreadProcessId(Handle,out own)==0||pid==own)return false;
        const int caption=0x00c00000,toolWindow=0x80,appWindow=0x40000;
        int ex=WindowFlags(h,-20);
        if((ex&toolWindow)!=0||((WindowFlags(h,-16)&caption)!=caption&&(ex&appWindow)==0))return false;
        int cloak;
        return DwmGetWindowAttribute(Handle,14,out cloak,4)==0&&cloak==0&&
            DwmGetWindowAttribute(h,14,out cloak,4)==0&&cloak==0&&GetForegroundWindow()==h;
    }
    // After a desktop switch Windows can leave foreground on a window the
    // shell has cloaked on the previous desktop. Never raise over a visible app.
    bool CanCoverTaskbar(Rectangle bounds){
        if(!ViewerVisible||Control.MouseButtons!=MouseButtons.None||Control.ModifierKeys!=Keys.None)return false;
        var active=GetForegroundWindow();
        if(active==Handle)return true;
        const int cloakedByShell=2;
        int cloak;
        if(active==IntPtr.Zero||DwmGetWindowAttribute(active,14,out cloak,4)!=0||(cloak&cloakedByShell)==0)return false;
        var center=new Point(bounds.Left+bounds.Width/2,bounds.Top+bounds.Height/2);
        return DesktopAvailable()&&DwmGetWindowAttribute(Handle,14,out cloak,4)==0&&cloak==0&&
            GetAncestor(WindowFromPoint(center),2)==Handle&&GetForegroundWindow()==active;
    }
    void CheckFullscreen(){
        if(!shown||switching||changingDesk||!Visible)return;
        if(WindowState==FormWindowState.Minimized){
            // Restore on a native swipe away and back, never on a timer
            // while the user is working in another app on the same desk.
            if(parkedForApp&&macDesk!=Guid.Empty){
                var desks=Desks.Read();
                if(desks==null||!desks.ids.Contains(macDesk))return;
                if(desks.current!=macDesk)leftWhileParked=true;
                else if(leftWhileParked&&Control.MouseButtons==MouseButtons.None&&DesktopAvailable())RestoreViewer();
            }
            return;
        }
        parkedForApp=leftWhileParked=false;
        if(LocalAppInFront()){
            ReleaseFullscreen();
            CursorMode(false);
            parkedForApp=true;
            WindowState=FormWindowState.Minimized;
            geometry=null;
            return;
        }
        var r=Screen.PrimaryScreen.Bounds;
        if(Bounds!=r)Bounds=r;
        if(TopMost&&ViewerVisible)KeepVideoVisible(Handle,r);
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
        if(taskbar&&CanCoverTaskbar(r)){
            MarkFullscreen(true);
            if(!TopMost)TopMost=true;
            else SetWindowPos(Handle,new IntPtr(-1),0,0,0,0,0x0013|0x0200);
        }
    }
    void ReleaseFullscreen(){
        if(TopMost)TopMost=false;
        MarkFullscreen(false);
    }
    void Dismiss(){
        WatchPad(false);StopPreview();
        if(shown)EndRouteControl();
        if(shown&&OverViewer)SetCursor(Cursors.Default.Handle);
        if(shown){viewGeneration++;parkedForApp=leftWhileParked=false;ReturnToLocal();}
        if(shown){shown=false;ReleaseFullscreen();Hide();using(var g=Graphics.FromImage(back))g.Clear(Color.Black);}
        CursorMode(false);
    }
    void CursorMode(bool hide){
        if(hideCursor==hide)return;
        RememberViewerPoint();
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
        studioKeys=new RemoteInput(true,false,CaptureRegion);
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
            RouteTick();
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
        surfaceTimer.Interval=80;
        surfaceTimer.Tick+=(s,e)=>{
            CheckSurface();
            int cloak;
            WatchPad(ViewerVisible&&!changingDesk&&!localPointer&&WindowState==FormWindowState.Normal&&
                DwmGetWindowAttribute(Handle,14,out cloak,4)==0&&cloak==0);
        };
        surfaceTimer.Start();
        Activated+=(s,e)=>{if(localPointer)CheckSurface();RememberViewerPoint();if(shown&&!quitting){MarkFullscreen(true);TopMost=true;RefreshCursor();}};
        MouseEnter+=(s,e)=>RefreshCursor();MouseLeave+=(s,e)=>CursorMode(false);
        Deactivate+=(s,e)=>{EndRouteControl();Forward("r");CursorMode(false);if(shown)ReleaseFullscreen();};
        FormClosing+=(s,e)=>{if(e.CloseReason==CloseReason.UserClosing&&!quitting){e.Cancel=true;SelectMode("off");}};
        InitDrag();
        new Thread(ListenSwipe){IsBackground=true}.Start();
        new Thread(ListenView){IsBackground=true}.Start();
        new Thread(ListenMini){IsBackground=true}.Start();
        var images=new Thread(ListenImages){IsBackground=true};
        images.SetApartmentState(ApartmentState.STA);images.Start();
        new Thread(ListenRoutes){IsBackground=true}.Start();
        var listener=new Thread(Listen){IsBackground=true};listener.Start();
    }
    protected override void Dispose(bool disposing){
        if(disposing){surfaceTimer.Dispose();WatchPad(false);StopPreview();StopRoutes();}
        quitting=true;
        if(disposing){if(shown)ReleaseFullscreen();EndPointer();spot.Dispose();dragTimer.Dispose();edge.Dispose();badge.Dispose();StopProject();if(hotkey)UnregisterHotKey(Handle,1);CursorMode(false);icon.Dispose();timer.Dispose();back.Dispose();}
        base.Dispose(disposing);
    }
    protected override void OnPaint(PaintEventArgs e){
        var dest=Fit(ClientSize,back.Size);
        if(!dest.IsEmpty)DrawPixels(e.Graphics,back,dest);
    }
    bool ActiveInput {get{return shown&&!changingDesk&&!switching&&InputEnabled&&connected&&Foreground;}}
    int Mods {get{return (ModifierKeys.HasFlag(Keys.Shift)?1:0)|(ModifierKeys.HasFlag(Keys.Control)?2:0)|(ModifierKeys.HasFlag(Keys.Alt)?4:0);}}
    // A keyboard explicitly routed elsewhere must not modify clicks here.
    int ViewerPointerMods {get{return routeKeys==null?Mods:0;}}
    Point? lastViewerPoint;
    void RememberViewerPoint(){
        if(IsHandleCreated)lastViewerPoint=PointToClient(Cursor.Position);
    }
    void MouseEvent(MouseEventArgs e,int type){
        // Windows can reissue WM_MOUSEMOVE at a stationary cursor on focus,
        // cursor visibility or window changes. That isn't a request to take
        // the pointer back from another display. Never suppress clicks or ups.
        Point? previous=lastViewerPoint;
        lastViewerPoint=e.Location;
        if(StationaryMove(previous,e.Location,type))return;
        if(shown&&Foreground&&RouteMouse(e,type,previous))return;
        if(!ActiveInput)return;
        var dest=Fit(ClientSize,back.Size);
        // Don't initiate a click in a letterbox. Always deliver button-up for drags.
        if(dest.IsEmpty||((type==1||type==3)&&!dest.Contains(e.Location)))return;
        int x=Math.Min(back.Width-1,Math.Max(0,(e.X-dest.Left)*back.Width/dest.Width));
        int y=Math.Min(back.Height-1,Math.Max(0,(e.Y-dest.Top)*back.Height/dest.Height));
        Forward("m "+x+" "+y+" "+type+" "+ViewerPointerMods+" "+clickCount);
    }
    protected override void OnMouseMove(MouseEventArgs e){MouseEvent(e,0);}
    protected override void OnMouseDown(MouseEventArgs e){if(ViewerVisible&&MiniVisible&&InputEnabled)FocusViewer();clickCount=e.Clicks;MouseEvent(e,e.Button==MouseButtons.Right?3:1);}
    protected override void OnMouseUp(MouseEventArgs e){MouseEvent(e,e.Button==MouseButtons.Right?4:2);}
    protected override void OnMouseWheel(MouseEventArgs e){if(shown&&Foreground&&RouteScroll(0,e.Delta))return;if(ActiveInput&&Fit(ClientSize,back.Size).Contains(e.Location)){MouseEvent(e,0);Forward("w "+e.Delta+" 0 "+ViewerPointerMods);}}
    internal static bool StationaryMove(Point? previous,Point current,int type){
        return type==0&&(!previous.HasValue||previous.Value==current);
    }
    protected override bool ProcessCmdKey(ref Message msg,Keys data){
        if(changingDesk)return base.ProcessCmdKey(ref msg,data);
        if(data==(Keys.Alt|Keys.F4)){SelectMode("off");return true;}
        if(shown&&Foreground&&RouteKey(data,true))return true;
        if(ActiveInput&&data!=(Keys.Alt|Keys.Tab)){
            int key=(int)(data&Keys.KeyCode);
            if(key!=123||Mods!=6)Forward("k "+key+" 1 "+Mods);
            return true;
        }
        return base.ProcessCmdKey(ref msg,data);
    }
    protected override void OnKeyDown(KeyEventArgs e){if(changingDesk)return;if(shown&&Foreground&&RouteKey(e.KeyData,true)){e.Handled=true;return;}if(ActiveInput){Forward("k "+e.KeyValue+" 1 "+Mods);e.Handled=true;}}
    protected override void OnKeyUp(KeyEventArgs e){if(changingDesk)return;if(shown&&Foreground&&RouteKey(e.KeyData,false)){e.Handled=true;return;}if(ActiveInput){Forward("k "+e.KeyValue+" 0 "+Mods);e.Handled=true;}}
    protected override void WndProc(ref Message msg){
        if(msg.Msg==0xff&&watchingPad)PadContacts(msg.LParam);
        if(msg.Msg==0xff&&shown&&Foreground&&!changingDesk)RouteDelta(msg.LParam);
        if(msg.Msg==0x20e&&shown&&Foreground&&RouteScroll(-(short)(msg.WParam.ToInt64()>>16),0))return;
        // WM_SETCURSOR, HTCLIENT. The next window supplies its own cursor.
        if(msg.Msg==0x20&&(msg.LParam.ToInt64()&65535)==1&&ViewerVisible&&!changingDesk){
            SetCursor(IntPtr.Zero);msg.Result=new IntPtr(1);return;
        }
        if(msg.Msg==0x312&&msg.WParam.ToInt32()==1){Toggle();return;}
        if(msg.Msg==0x20e&&ActiveInput&&Fit(ClientSize,back.Size).Contains(PointToClient(Cursor.Position))){Forward("w 0 "+(-(short)(msg.WParam.ToInt64()>>16))+" "+ViewerPointerMods);return;}
        base.WndProc(ref msg);
    }
}
