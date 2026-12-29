// Separate, paired SSH side channel. No desktop hooks, file access
// or global keyboard capture. WinForms only forwards its own foreground events.
using System;
using System.Collections.Generic;
using System.Collections.Concurrent;
using System.IO;
using System.IO.Pipes;
using System.Diagnostics;
using System.Drawing;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using UIA = System.Windows.Automation;

partial class Cross {
    const string RouteName=PipeName+".Routes";
    [DllImport("kernel32.dll")] static extern bool GetNamedPipeClientProcessId(Microsoft.Win32.SafeHandles.SafePipeHandle pipe,out uint pid);
    [DllImport("kernel32.dll")] static extern bool GetNamedPipeClientSessionId(Microsoft.Win32.SafeHandles.SafePipeHandle pipe,out uint session);
    [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access,bool inherit,uint process);
    [DllImport("kernel32.dll",CharSet=CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr process,uint flags,StringBuilder path,ref int capacity);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);
    static void LinkDiagnostic(string state){
        try{
            File.WriteAllText(Path.Combine(Path.GetDirectoryName(Application.ExecutablePath),"routing.txt"),
                DateTime.Now.ToString("s")+" "+state);
        }catch{}
    }
    [DllImport("user32.dll")] static extern IntPtr OpenInputDesktop(int flags,bool inherit,int access);
    [DllImport("user32.dll")] static extern bool CloseDesktop(IntPtr desktop);
    static bool DesktopAvailable(){
        // Only the user's current unlocked interactive desktop can be opened.
        IntPtr handle=OpenInputDesktop(0,false,1);
        if(handle==IntPtr.Zero)return false;
        CloseDesktop(handle);return Environment.UserInteractive;
    }
    static int RouteBridge(string name){
        string[] endpoint=(Environment.GetEnvironmentVariable("SSH_CONNECTION")??"").Split(' ');
        if(endpoint.Length!=4||endpoint[0]!="192.168.247.2"||endpoint[2]!="192.168.247.1")return 2;
        try{return Bridge(name);}catch{return 1;}
    }
    sealed class RouteChannel : IDisposable {
        readonly NamedPipeServerStream pipe,ack;
        readonly BlockingCollection<string> queue=new BlockingCollection<string>(96);
        public int beat=Environment.TickCount;
        public RouteChannel(NamedPipeServerStream input,NamedPipeServerStream output){
            pipe=input;ack=output;
            Task.Run((Action)Write);
        }
        public void Send(string message){
            try{if(!queue.TryAdd(message))Dispose();}catch(InvalidOperationException){}
        }
        void Write(){
            try{
                foreach(string s in queue.GetConsumingEnumerable()){
                    byte[] bytes=Encoding.ASCII.GetBytes(s+"\n");
                    ack.Write(bytes,0,bytes.Length);
                }
            }catch(IOException){}catch(InvalidOperationException){}
            finally{Dispose();}
        }
        int ending;
        public void Dispose(){
            if(Interlocked.Exchange(ref ending,1)!=0)return;
            queue.CompleteAdding();pipe.Dispose();ack.Dispose();
        }
    }
    volatile RouteChannel routes;
    static bool Owned(NamedPipeServerStream pipe,NamedPipeServerStream replies){
        uint first,second;
        if(!GetNamedPipeClientProcessId(pipe.SafePipeHandle,out first)||!GetNamedPipeClientProcessId(replies.SafePipeHandle,out second)||first!=second){
            LinkDiagnostic("mismatched peer");return false;
        }
        uint session;
        if(!GetNamedPipeClientSessionId(pipe.SafePipeHandle,out session)||session!=0){LinkDiagnostic("not a service");return false;}
        // The SSH client is in a different session. Query just its image name
        // with limited rights, never enumerate its loaded modules.
        IntPtr handle=OpenProcess(0x1000,false,first);
        if(handle==IntPtr.Zero){
            // A normal desktop process cannot always open the sshd child in
            // session 0. Check the same-user, local session-0 pipe client
            // against the process table without demanding extra privileges.
            foreach(var peer in Process.GetProcessesByName(Path.GetFileNameWithoutExtension(Application.ExecutablePath))){
                using(peer){if(peer.Id==first&&peer.SessionId==0)return true;}
            }
            LinkDiagnostic("unknown client");return false;
        }
        try{
            int size=1024;var path=new StringBuilder(size);
            if(!QueryFullProcessImageName(handle,0,path,ref size)||
                !String.Equals(path.ToString(),Application.ExecutablePath,StringComparison.OrdinalIgnoreCase)){
                LinkDiagnostic("client path mismatch");return false;
            }
            return true;
        }finally{CloseHandle(handle);}
    }
    void ListenRoutes(){
        var acl=UserPipeSecurity();
        while(!quitting){
            try{
                using(var ack=new NamedPipeServerStream(RouteName+"Ack",PipeDirection.Out,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,65536,65536,acl))
                using(var pipe=new NamedPipeServerStream(RouteName,PipeDirection.In,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,65536,65536,acl)){
                    pipe.WaitForConnection();ack.WaitForConnection();
                    if(!Owned(pipe,ack))continue;
                    using(var channel=new RouteChannel(pipe,ack))
                    using(var reader=new StreamReader(pipe,Encoding.ASCII,false,32768)){
                        Invoke((Action)(()=>{routes=channel;LinkDiagnostic("paired");RouteTick();}));
                        string line;
                        while(!quitting&&(line=reader.ReadLine())!=null&&line.Length<=49152){
                            channel.beat=Environment.TickCount;
                            if(line=="p")continue;
                            var command=line;
                            Invoke((Action)(()=>{if(routes==channel)RouteCommand(command);}));
                        }
                    }
                }
            }catch(IOException){}catch(InvalidOperationException){}
             catch(Exception error){LinkDiagnostic(error.GetType().Name);}
            finally{
                if(!quitting&&!IsDisposed)try{Invoke((Action)StopRoutes);}catch(InvalidOperationException){}
            }
            Thread.Sleep(100);
        }
    }

    // Only UI-thread methods below own or release a live input session.
    readonly Dictionary<string,RemoteInput> receiving=new Dictionary<string,RemoteInput>();
    readonly Dictionary<string,RoutePlayer> playback=new Dictionary<string,RoutePlayer>();
    RouteCapture capture;
    string captureId,routeKeys,routePad;
    RouteSurface surface;
    string outputs;
    int lastOutputs;
    bool controls {get{return routeKeys!=null||routePad!=null;}}
    void RouteTick(){
        var ch=routes;if(ch==null)return;
        if(unchecked(Environment.TickCount-ch.beat)>4500){StopRoutes();return;}
        bool ok=DesktopAvailable();
        if(!ok){LinkDiagnostic("locked");StopRoutes();return;}
        if(shown&&receiving.Count>0)foreach(string key in new List<string>(receiving.Keys))RouteError(key,"viewer");
        if(controls&&((shown&&!Foreground)||(!shown&&(surface==null||!surface.ContainsFocus))))EndRouteControl();
        if(outputs==null||unchecked(Environment.TickCount-lastOutputs)>5000){
            outputs=RoutePlayer.Speakers();lastOutputs=Environment.TickCount;
        }
        // Old hubs ignore unrecognised non-speaker fields. Report the actual
        // foreground fallback even while one of the two devices is overridden.
        string fallback=ActiveInput?(MiniVisible?" view=mini":" view=book"):"";
        ch.Send("pc 1 "+(shown?"1 ":"0 ")+outputs+fallback);
    }
    void StopRoutes(){
        var previous=routes;
        routes=null;
        if(previous!=null)previous.Dispose();
        EndRouteControl();
        foreach(var sink in receiving.Values)sink.Reset();
        receiving.Clear();
        foreach(var player in playback.Values)player.Dispose();
        playback.Clear();
        if(capture!=null){capture.Dispose();capture=null;}
        captureId=null;
    }
    void EndRouteControl(){
        if(routeKeys!=null)RouteError(routeKeys,"focus");
        if(routePad!=null)RouteError(routePad,"focus");
    }
    void Off(string id){
        if(id==null)return;
        if(routeKeys==id)routeKeys=null;
        if(routePad==id){routePad=null;RawMouse(false);RememberViewerPoint();}
        if(!controls&&surface!=null){var panel=surface;surface=null;panel.Dispose();}
        else if(surface!=null)surface.Invalidate();
        RemoteInput sink;
        if(receiving.TryGetValue(id,out sink)){receiving.Remove(id);sink.Reset();}
        if(captureId==id&&capture!=null){captureId=null;capture.Dispose();capture=null;}
        RoutePlayer player;
        if(playback.TryGetValue(id,out player)){playback.Remove(id);player.Dispose();}
    }
    void RouteError(string token,string reason){
        Off(token);
        var ch=routes;if(ch!=null)ch.Send("err "+token+" "+reason);
    }
    void RouteCommand(string line){
        string[] f=line.Split(new[]{' '},3);
        Guid uuid;if(f.Length<2||!Guid.TryParseExact(f[1],"D",out uuid))return;
        string id=f[1];
        if(f[0]=="off"){Off(id);return;}
        if(f.Length!=3)return;
        if(f[0]=="d"){
            RemoteInput inputSink;RoutePlayer audio;
            if(receiving.TryGetValue(id,out inputSink)){
                if(shown||!DesktopAvailable()){RouteError(id,"viewer");return;}
                if(inputSink.Phone && f[2].StartsWith("pre ",StringComparison.Ordinal)){
                    TypedText.Preview(f[2].Substring(4));
                }else if(inputSink.Phone && f[2].StartsWith("text ",StringComparison.Ordinal)){
                    TypedText.ClearPreview();
                    string[] text=f[2].Split(new[]{' '},3);
                    Guid request;
                    if(text.Length==3 && Guid.TryParseExact(text[1],"D",out request)){
                        int result=TypedText.Insert(text[2]);
                        var reply=routes;
                        if(reply!=null)reply.Send("typed "+id+" "+text[1]+" "+result);
                    }
                }else if(f[2].Length<100){
                    if(!inputSink.Keyboard&&f[2]!="r")spot.Restore();
                    inputSink.Deliver(f[2]);
                }
            }else if(playback.TryGetValue(id,out audio)){
                try{audio.Play(f[2]);}catch{RouteError(id,"speaker");}
            }
            return;
        }
        if(f[0]!="open")return;
        var c=f[2].Split(' ');
        if(c.Length!=4||c[1]==c[2]||!DesktopAvailable()){RouteError(id,"locked");return;}
        bool fromPC=c[1]=="windows",toPC=c[2]=="windows";
        if(!fromPC&&!toPC)return;
        RouteChannel channel=routes;
        try{
            if(fromPC&&c[0]=="winAudio"){
                if(capture!=null||playback.Count>0){RouteError(id,"loop");return;}
                captureId=id;
                capture=new RouteCapture(bytes=>channel.Send("d "+id+" "+bytes),ok=>{
                    if(quitting||IsDisposed)return;
                    try{BeginInvoke((Action)(()=>{
                        if(routes!=channel||captureId!=id)return;
                        if(ok)channel.Send("ready "+id);else RouteError(id,"capture");
                    }));}catch(InvalidOperationException){}
                });
                return;
            }
            if(toPC&&(c[0]=="bookAudio"||c[0]=="miniAudio")){
                if(capture!=null){RouteError(id,"loop");return;}
                if(playback.Count>=2){RouteError(id,"speaker");return;}
                playback.Add(id,new RoutePlayer(c[3]));
            }else if(fromPC&&(c[0]=="winKeys"||c[0]=="winPad")){
                if(receiving.Count>0){RouteError(id,"input-loop");return;}
                if(shown){Forward("r");FocusViewer();}
                else if(surface==null){surface=new RouteSurface(this);surface.Show();surface.Activate();}
                if(c[0]=="winKeys")routeKeys=id;else{spot.Restore();routePad=id;RememberViewerPoint();RawMouse(true);}
                if(surface!=null)surface.Invalidate();
                if(shown?!Foreground:!surface.ContainsFocus){RouteError(id,"focus");return;}
            }else if(toPC){
                if(controls){RouteError(id,"input-loop");return;}
                if(shown||receiving.Count>=10){RouteError(id,"viewer");return;}
                bool keyboard=c[0]=="bookKeys"||c[0]=="magicKeys";
                if(!keyboard&&Array.IndexOf(new[]{"mxMouse","bookPad","magicMouse","magicPad","phone"},c[0])<0)return;
                receiving.Add(id,new RemoteInput(keyboard,c[0]=="phone",CaptureRegion));
            }else return;
            channel.Send("ready "+id);
        }catch(Exception error){
            Report("route "+error.GetType().Name);
            RouteError(id,c[0].EndsWith("Audio")?"speaker":"input");
        }
    }
    bool Routed(string id,string data){
        var ch=routes;
        if(id==null||ch==null)return false;
        ch.Send("d "+id+" "+data);return true;
    }
    bool RouteKey(Keys data,bool down){
        if(!controls)return false;
        if(down&&(data==Keys.Escape||data==(Keys.Control|Keys.Escape))){EndRouteControl();return true;}
        if(data==(Keys.Alt|Keys.Tab)||data==(Keys.Alt|Keys.F4))return false;
        return Routed(routeKeys,"k "+(int)(data&Keys.KeyCode)+" "+(down?1:0)+" "+Mods);
    }
    bool RouteScroll(int x,int y){return routePad!=null&&Routed(routePad,"w "+(x/3)+" "+(y/3));}
    bool RouteMouse(MouseEventArgs e,int type,Point? before){
        if(routePad==null)return false;
        if(type==0){
            if(before.HasValue&&(!rawSeen||unchecked(Environment.TickCount-rawAt)>100)){
                int x=e.X-before.Value.X,y=e.Y-before.Value.Y;
                if(Math.Abs(x)<700&&Math.Abs(y)<700&&(x!=0||y!=0))Routed(routePad,"m "+x+" "+y);
            }
        }else{
            int b=e.Button==MouseButtons.Right?1:e.Button==MouseButtons.Middle?2:0;
            Routed(routePad,"b "+b+" "+((type&1)!=0?1:0)+" "+Math.Max(1,Math.Min(3,e.Clicks)));
        }
        return true;
    }
    // Relative motion continues at a screen edge. Flags=0 only subscribes the
    // foreground window. Do not warp, clip, park or globally hide this cursor.
    [StructLayout(LayoutKind.Sequential)]struct RawDevice {public ushort page,usage;public uint flags;public IntPtr target;}
    [DllImport("user32.dll")]static extern bool RegisterRawInputDevices(RawDevice[] list,uint count,uint size);
    [DllImport("user32.dll")]static extern uint GetRawInputData(IntPtr handle,uint command,byte[] result,ref uint size,uint header);
    bool rawSeen;
    int rawAt;
    void RawMouse(bool on){
        rawSeen=false;
        var item=new RawDevice{page=1,usage=2,flags=on?0u:1u,target=IntPtr.Zero};
        RegisterRawInputDevices(new[]{item},1,(uint)Marshal.SizeOf(item));
    }
    void RouteDelta(IntPtr raw){
        if(routePad==null)return;
        uint header=(uint)(8+IntPtr.Size*2),size=header+24;
        byte[] payload=new byte[size];
        if(GetRawInputData(raw,0x10000003,payload,ref size,header)!=header+24||BitConverter.ToInt32(payload,0)!=0||
            (BitConverter.ToUInt16(payload,(int)header)&1)!=0)return;
        int x=BitConverter.ToInt32(payload,(int)header+12),y=BitConverter.ToInt32(payload,(int)header+16);
        if(x==0&&y==0)return;
        rawSeen=true;rawAt=Environment.TickCount;
        Routed(routePad,"m "+x+" "+y);
    }

    sealed class RouteSurface : Form {
        readonly Cross owner;
        Point? last;
        public RouteSurface(Cross form){
            owner=form;
            Text="CubeRoot   /   Esc 返回本机";
            StartPosition=FormStartPosition.CenterScreen;ClientSize=new Size(520,328);
            BackColor=SystemColors.Window;
            MouseMove+=(s,e)=>MouseAt(e,0);
            MouseDown+=(s,e)=>MouseAt(e,1);
            MouseUp+=(s,e)=>MouseAt(e,2);
            MouseWheel+=(s,e)=>form.RouteScroll(0,e.Delta);
            KeyDown+=(s,e)=>e.Handled=form.RouteKey(e.KeyData,true);
            KeyUp+=(s,e)=>e.Handled=form.RouteKey(e.KeyData,false);
            Deactivate+=(s,e)=>{if(!IsDisposed&&!Disposing)BeginInvoke((Action)(()=>{if(form.surface==this&&!ContainsFocus)form.EndRouteControl();}));};
            FormClosed+=(s,e)=>{if(form.surface==this){form.surface=null;form.EndRouteControl();}};
        }
        void MouseAt(MouseEventArgs e,int type){owner.RouteMouse(e,type,last);last=e.Location;}
        protected override void OnPaint(PaintEventArgs e){
            string active=owner.routeKeys==null?"触控板":owner.routePad==null?"键盘":"键盘和触控板";
            TextRenderer.DrawText(e.Graphics,active+"   /   Esc 返回",SystemFonts.MessageBoxFont,ClientRectangle,
                SystemColors.GrayText,TextFormatFlags.HorizontalCenter|TextFormatFlags.VerticalCenter);
        }
        protected override bool ProcessCmdKey(ref Message message,Keys data){
            return owner.RouteKey(data,true)||base.ProcessCmdKey(ref message,data);
        }
        protected override void WndProc(ref Message msg){
            if(owner!=null&&msg.Msg==0xff&&ContainsFocus)owner.RouteDelta(msg.LParam);
            if(owner!=null&&msg.Msg==0x20e&&owner.RouteScroll(-(short)(msg.WParam.ToInt64()>>16),0))return;
            base.WndProc(ref msg);
        }
    }

    // The authenticated phone can write committed text on the selected PC.
    // Never read the user's clipboard or paste into an unverified control.
    static class TypedText {
        [StructLayout(LayoutKind.Sequential)]
        struct Keyboard { public ushort key,scan; public uint flags,time; public UIntPtr extra; }
        [StructLayout(LayoutKind.Sequential)]
        struct Mouse { public int x,y; public uint data,flags,time; public UIntPtr extra; }
        [StructLayout(LayoutKind.Explicit)]
        struct Payload { [FieldOffset(0)] public Keyboard kb; [FieldOffset(0)] public Mouse mouse; }
        [StructLayout(LayoutKind.Sequential)]
        struct Input { public uint type; public Payload payload; }
        [DllImport("user32.dll",SetLastError=true)]
        static extern uint SendInput(uint count,Input[] events,int size);
        [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window,out uint process);
        [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
        static string Decode(string raw){
            if(raw.Length==0||raw.Length>5464)return null;
            byte[] bytes=Convert.FromBase64String(raw);
            if(bytes.Length==0||bytes.Length>4096||Convert.ToBase64String(bytes)!=raw)return null;
            string value=new UTF8Encoding(false,true).GetString(bytes);
            foreach(char c in value)if(Char.IsControl(c)||c=='\u2028'||c=='\u2029')return null;
            return value;
        }
        static bool Editable(IntPtr foreground){
            uint pid;
            if(foreground==IntPtr.Zero||GetWindowThreadProcessId(foreground,out pid)==0||
               pid==Process.GetCurrentProcess().Id)return false;
            UIA.AutomationElement field=UIA.AutomationElement.FocusedElement;
            if(field==null)return false;
            var p=field.Current;
            if(p.ProcessId!=pid||!p.HasKeyboardFocus||p.IsPassword||!p.IsEnabled||
               (p.ControlType!=UIA.ControlType.Edit && p.ControlType!=UIA.ControlType.Document))return false;
            object pattern;
            bool editable=false;
            if(field.TryGetCurrentPattern(UIA.ValuePattern.Pattern,out pattern)){
                editable=!((UIA.ValuePattern)pattern).Current.IsReadOnly;
            }else if(field.TryGetCurrentPattern(UIA.TextPattern.Pattern,out pattern)){
                var selection=((UIA.TextPattern)pattern).GetSelection();
                editable=selection.Length==1 && object.Equals(selection[0].GetAttributeValue(UIA.TextPattern.IsReadOnlyAttribute),false);
            }
            return editable && UIA.AutomationElement.FocusedElement==field;
        }
        // A transient, click-through label. Composition never uses SendInput.
        sealed class Reading : Form {
            protected override bool ShowWithoutActivation {get{return true;}}
            protected override CreateParams CreateParams {
                get { var p=base.CreateParams;p.ExStyle|=0x08000000|0x80|0x20;return p; }
            }
        }
        static Reading reading;
        static System.Windows.Forms.Timer expiry;
        public static void ClearPreview(){
            if(expiry!=null){expiry.Dispose();expiry=null;}
            if(reading!=null){reading.Dispose();reading=null;}
        }
        public static void Preview(string raw){
            ClearPreview();
            if(raw=="-"||raw.Length>172)return;
            try{
                string value=Decode(raw);
                if(String.IsNullOrWhiteSpace(value)||!System.Text.RegularExpressions.Regex.IsMatch(value,
                    @"\A[a-zA-ZüÜ'’ āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+\z"))return;
                var foreground=GetForegroundWindow();
                if(!Editable(foreground))return;
                var field=UIA.AutomationElement.FocusedElement;
                Point p=Cursor.Position;
                object pattern;
                if(field.TryGetCurrentPattern(UIA.TextPattern.Pattern,out pattern)){
                    var selection=((UIA.TextPattern)pattern).GetSelection();
                    if(selection.Length==1){
                        var boxes=selection[0].GetBoundingRectangles();
                        if(boxes.Length>0)p=new Point((int)boxes[0].Left,(int)boxes[0].Bottom);
                    }
                }
                if(GetForegroundWindow()!=foreground || UIA.AutomationElement.FocusedElement!=field)return;
                var area=Screen.FromPoint(p).WorkingArea;
                int width=Math.Min(360,TextRenderer.MeasureText(value,SystemFonts.MessageBoxFont).Width+22);
                reading=new Reading{FormBorderStyle=FormBorderStyle.None,ShowInTaskbar=false,TopMost=true,
                    StartPosition=FormStartPosition.Manual,BackColor=SystemColors.Info,
                    Bounds=new Rectangle(Math.Max(area.Left,Math.Min(p.X,area.Right-width)),
                        Math.Max(area.Top,p.Y+44>area.Bottom?p.Y-54:p.Y+8),width,34)};
                reading.Controls.Add(new Label{Text=value,ForeColor=SystemColors.InfoText,AutoEllipsis=true,
                    TextAlign=ContentAlignment.MiddleCenter,Dock=DockStyle.Fill});
                reading.Show();
                var until=DateTime.UtcNow.AddSeconds(6);
                expiry=new System.Windows.Forms.Timer{Interval=250};
                expiry.Tick+=delegate{
                    try{if(DateTime.UtcNow>=until||GetForegroundWindow()!=foreground||
                        UIA.AutomationElement.FocusedElement!=field)ClearPreview();}
                    catch{ClearPreview();}
                };
                expiry.Start();
            }catch{ClearPreview();}
        }
        static Input Key(Keys key,bool up){
            Input e=new Input();e.type=1;e.payload.kb.key=(ushort)key;e.payload.kb.flags=up?2u:0u;
            return e;
        }
        public static bool DesktopShortcut(Keys key){
            if(key!=Keys.D&&key!=Keys.Left&&key!=Keys.Right)return false;
            if(!DesktopAvailable()||Control.MouseButtons!=MouseButtons.None||Control.ModifierKeys!=Keys.None||
               GetAsyncKeyState((int)Keys.LWin)<0||GetAsyncKeyState((int)Keys.RWin)<0)return false;
            Input[] keys={Key(Keys.LWin,false),Key(Keys.ControlKey,false),Key(key,false),
                Key(key,true),Key(Keys.ControlKey,true),Key(Keys.LWin,true)};
            int size=Marshal.SizeOf(typeof(Input));
            uint sent=SendInput((uint)keys.Length,keys,size);
            if(sent>0&&sent<keys.Length)SendInput(3,new[]{keys[3],keys[4],keys[5]},size);
            return sent==keys.Length;
        }
        static bool ReadyToPaste(IntPtr foreground,uint version){
            return foreground==GetForegroundWindow()&&version==GetClipboardSequenceNumber()&&
                Control.ModifierKeys==Keys.None&&GetAsyncKeyState((int)Keys.LWin)>=0&&GetAsyncKeyState((int)Keys.RWin)>=0&&
                DesktopAvailable();
        }
        public static bool Paste(IntPtr foreground,uint version){
            if(!ReadyToPaste(foreground,version))return false;
            Input[] chord={Key(Keys.ControlKey,false),Key(Keys.V,false),Key(Keys.V,true),Key(Keys.ControlKey,true)};
            uint count=SendInput((uint)chord.Length,chord,Marshal.SizeOf(typeof(Input)));
            if(count>0 && count<chord.Length){
                SendInput(2,new[]{Key(Keys.V,true),Key(Keys.ControlKey,true)},Marshal.SizeOf(typeof(Input)));
            }
            return count==chord.Length;
        }
        // Resolve only the focused editor underneath the drop. Never read its content.
        static bool Composer(IntPtr window,UIA.AutomationElement field,Point pt){
            if(field==null||!Editable(window)||UIA.AutomationElement.FocusedElement!=field||
               !field.Current.BoundingRectangle.Contains(pt.X,pt.Y))return false;
            string classes=field.Current.ClassName??"";
            if(Array.IndexOf(classes.Split(' '),"ProseMirror")<0)return false;
            object pattern;
            if(!field.TryGetCurrentPattern(UIA.TextPattern.Pattern,out pattern))return false;
            var ranges=((UIA.TextPattern)pattern).GetSelection();
            return ranges.Length==1&&ranges[0].CompareEndpoints(UIA.Text.TextPatternRangeEndpoint.Start,
                ranges[0],UIA.Text.TextPatternRangeEndpoint.End)==0;
        }
        public static Func<string,bool> ScreenshotTarget(Point point){
            try{
                IntPtr window=GetAncestor(WindowFromPoint(point),2);
                uint version=GetClipboardSequenceNumber();
                long start=Stopwatch.GetTimestamp();
                if(!ReadyToPaste(window,version))return null;
                var field=UIA.AutomationElement.FocusedElement;
                if(!Composer(window,field,point))return null;
                return saved=>{
                    try{
                        if(!saved.EndsWith(".png",StringComparison.OrdinalIgnoreCase)||new FileInfo(saved).Length>64*1024*1024)return false;
                        byte[] png=File.ReadAllBytes(saved);
                        if(png.Length<8||BitConverter.ToUInt64(png,0)!=0x0A1A0A0D474E5089UL)return false;
                        if(Stopwatch.GetTimestamp()-start>60L*Stopwatch.Frequency||
                           !Composer(window,field,point)||!ReadyToPaste(window,version))return false;
                        var data=new DataObject();
                        using(var bytes=new MemoryStream(png)){
                            data.SetData("PNG",false,bytes);
                            Clipboard.SetDataObject(data,true,3,20);
                        }
                        uint written=GetClipboardSequenceNumber();
                        return Composer(window,field,point)&&Paste(window,written);
                    }catch{return false;}
                };
            }catch{return null;}
        }
        // 0 failed, 1 paste dispatched, 2 clipboard only. Never send Enter.
        public static int Insert(string raw){
            int status=0;
            try{
                string value=Decode(raw);
                if(value==null||!DesktopAvailable())return 0;
                IntPtr foreground=GetForegroundWindow();
                Clipboard.SetDataObject(new DataObject(DataFormats.UnicodeText,value),true,3,20);
                status=2;
                uint version=GetClipboardSequenceNumber();
                return Editable(foreground)&&Paste(foreground,version)?1:status;
            }catch(Exception){return status;}
        }
    }
    sealed class RemoteInput {
        [DllImport("user32.dll")]static extern void keybd_event(byte vk,byte scan,uint flags,UIntPtr extra);
        [DllImport("user32.dll")]static extern uint MapVirtualKey(uint code,uint kind);
        [StructLayout(LayoutKind.Sequential)]
        struct GuiThread {
            public int size,flags;
            public IntPtr active,focus,capture,menu,move,caret;
            public Rectangle caretRect;
        }
        [DllImport("user32.dll")]static extern bool GetGUIThreadInfo(uint thread,ref GuiThread info);
        [DllImport("user32.dll")]static extern bool PostMessage(IntPtr window,uint msg,IntPtr key,IntPtr data);
        // A global Ctrl+Z registration can steal Undo. Keep that system binding
        // intact and address the focused control while Ctrl is still held.
        static bool FocusedUndo(){
            if(RegisterHotKey(IntPtr.Zero,0x4352,2,(uint)Keys.Z)){
                UnregisterHotKey(IntPtr.Zero,0x4352);
                return false;
            }
            var gui=new GuiThread{size=Marshal.SizeOf(typeof(GuiThread))};
            if(!GetGUIThreadInfo(0,ref gui)||gui.focus==IntPtr.Zero||gui.active!=GetForegroundWindow()||
               GetAncestor(gui.focus,2)!=gui.active||!DesktopAvailable())return true;
            IntPtr z=new IntPtr((int)Keys.Z);
            int data=1|((int)MapVirtualKey((uint)Keys.Z,0)<<16);
            if(PostMessage(gui.focus,0x100,z,new IntPtr(data)))
                PostMessage(gui.focus,0x101,z,new IntPtr(data|unchecked((int)0xc0000000)));
            return true;
        }
        readonly bool keyboard;
        public bool Keyboard {get{return keyboard;}}
        public bool ControlOnly {get{return held.Contains((byte)Keys.ControlKey)&&!held.Contains((byte)Keys.ShiftKey)&&!held.Contains((byte)Keys.Menu)&&!held.Contains((byte)Keys.LWin);}}
        readonly HashSet<byte> held=new HashSet<byte>();
        int buttons;
        public readonly bool Phone;
        readonly Action capture;
        bool pendingWin,capturing,captured;
        public RemoteInput(bool keys,bool phone,Action capture){keyboard=keys;Phone=phone;this.capture=capture;}
        // WindowsKey converts Mac Control to Win. Wait for the next key
        // before sending Win so Ctrl+Z opens neither Snap nor Start.
        void RoutedKey(byte code,bool down){
            if(code==(byte)Keys.LWin){
                if(down&&held.Count==0){pendingWin=true;return;}
                if(!down&&pendingWin){
                    pendingWin=false;
                    if(!captured)Key(code,true);
                    captured=false;
                }
            }else if(code==(byte)Keys.Z&&(capturing||(pendingWin&&down))){
                if(down&&!capturing){captured=true;capture();}
                capturing=down;
                return;
            }else if(pendingWin&&down){
                pendingWin=captured=false;
                Key((byte)Keys.LWin,true);
            }
            if(code==(byte)Keys.Z&&down&&ControlOnly&&FocusedUndo())return;
            Key(code,down);
        }
        void Key(byte code,bool down){
            if(down)held.Add(code);else if(!held.Remove(code))return;
            uint extra=(code>=33&&code<=46)||code==91?1u:0u;
            keybd_event(code,(byte)MapVirtualKey(code,0),extra|(down?0u:2u),UIntPtr.Zero);
        }
        public void Reset(){
            pendingWin=capturing=captured=false;
            if(Phone)TypedText.ClearPreview();
            foreach(byte key in new List<byte>(held))Key(key,false);
            for(int i=0;i<3;i++)if((buttons&(1<<i))!=0)MouseFlag(4u<<(2*i));
            buttons=0;
        }
        public void Deliver(string data){
            if(data=="r"){Reset();return;}
            string[] f=data.Split(' ');
            int a,b;
            if(f.Length<3||f.Length>5||!Int32.TryParse(f[1],out a)||!Int32.TryParse(f[2],out b)
                ||a < -16384||a>16384||b < -16384||b>16384)return;
            if(keyboard){
                if(f[0]=="k"&&a>0&&a<255&&(b==0||b==1))RoutedKey((byte)a,b==1);
            }else if(f[0]=="m"){
                if(a==0&&b==0)return;
                Point p=Cursor.Position;
                Rectangle screen=SystemInformation.VirtualScreen;
                SetCursorPos(Math.Max(screen.Left,Math.Min(screen.Right-1,p.X+a)),Math.Max(screen.Top,Math.Min(screen.Bottom-1,p.Y+b)));
            }else if(f[0]=="w"){
                if(b!=0)MouseFlag(0x800,b*3);
                if(a!=0)MouseFlag(0x1000,-a*3);
            }else if(f[0]=="b"&&a>=0&&a<=2&&(b==0||b==1)){
                int mask=1<<a;if(((buttons&mask)!=0)==(b!=0))return;
                buttons^=mask;MouseFlag((b==1?2u:4u)<<(2*a));
            }
        }
    }
}
