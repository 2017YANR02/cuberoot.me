// Use the system render mix, never a microphone. The wire format is the Mini
// desktop's AUD1 stereo, planar float32, 48 kHz, without a temporary file.
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

sealed class RouteCapture : IDisposable {
    [ComImport,Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]class Enumerator{}
    [ComImport,Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Devices {
        void Enumerate();
        void Default(int flow,int role,out Device device);
    }
    [ComImport,Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Device {
        void Activate(ref Guid id,uint ctx,IntPtr parameters,[MarshalAs(UnmanagedType.IUnknown)]out object instance);
    }
    [ComImport,Guid("1CB9AD4C-DBFA-4C32-B178-C2F568A703B2"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Client {
        void Initialize(int share,uint flags,long duration,long period,IntPtr format,IntPtr session);
        void Size();void Latency();void Padding();void Supports();
        void Mix(out IntPtr format);
        void Period();void Start();void Stop();void Reset();void Event();
        void Service(ref Guid id,[MarshalAs(UnmanagedType.IUnknown)]out object instance);
    }
    [ComImport,Guid("C8ADBD64-E71E-48A0-A4DE-185C395CD317"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface Capture {
        void Buffer(out IntPtr data,out uint frames,out uint flags,IntPtr position,IntPtr time);
        void Release(uint frames);
        void Next(out uint frames);
    }

    readonly Action<string> emit;
    readonly Action<bool> status;
    volatile bool stopped;
    public RouteCapture(Action<string> send,Action<bool> reply){
        emit=send;status=reply;
        var thread=new Thread(Read){IsBackground=true};
        thread.SetApartmentState(ApartmentState.MTA);thread.Start();
    }
    void Read(){
        Devices devices=null;Device speaker=null;Client client=null;Capture capture=null;
        IntPtr fmt=IntPtr.Zero;
        try{
            devices=(Devices)new Enumerator();
            devices.Default(0,0,out speaker);
            object instance;
            Guid id=typeof(Client).GUID;
            speaker.Activate(ref id,23,IntPtr.Zero,out instance);
            client=(Client)instance;
            client.Mix(out fmt);
            int type=(ushort)Marshal.ReadInt16(fmt,0),channels=Marshal.ReadInt16(fmt,2);
            int rate=Marshal.ReadInt32(fmt,4),stride=Marshal.ReadInt16(fmt,12),bits=Marshal.ReadInt16(fmt,14);
            if(type==65534&&Marshal.ReadInt16(fmt,16)>=22)type=Marshal.ReadInt32(fmt,24);
            if(channels<1||channels>32||rate<8000||rate>384000||stride!=channels*(bits/8)||
                !((type==3&&bits==32)||(type==1&&(bits==16||bits==24||bits==32))))throw new NotSupportedException();
            client.Initialize(0,0x20000,600000,0,fmt,IntPtr.Zero);
            id=typeof(Capture).GUID;
            client.Service(ref id,out instance);
            capture=(Capture)instance;
            client.Start();status(true);
            double offset=0;
            while(!stopped){
                uint available;capture.Next(out available);
                if(available==0){Thread.Sleep(4);continue;}
                IntPtr data;uint frames,flags;
                capture.Buffer(out data,out frames,out flags,IntPtr.Zero,IntPtr.Zero);
                try{
                    if(frames==0||frames>rate)continue;
                    bool silent=(flags&2)!=0;
                    var bytes=new byte[frames*stride];
                    if(!silent)Marshal.Copy(data,bytes,0,bytes.Length);
                    var left=new float[2048];var right=new float[2048];int count=0;
                    while(offset<frames){
                        int at=(int)offset;
                        float t=(float)(offset-at);
                        int next=Math.Min((int)frames-1,at+1);
                        for(int i=0;i<2;i++){
                            int channel=i<channels?i*(bits/8):0;
                            var a=Sample(bytes,at*stride+channel,bits,type);
                            var b=Sample(bytes,next*stride+channel,bits,type);
                            (i==0?left:right)[count]=a+(b-a)*t;
                        }
                        ++count;offset+=rate/48000.0;
                        if(count==left.Length||offset>=frames){
                            byte[] wire=new byte[4+count*8];
                            wire[0]=65;wire[1]=85;wire[2]=68;wire[3]=49;
                            Buffer.BlockCopy(left,0,wire,4,count*4);
                            Buffer.BlockCopy(right,0,wire,4+count*4,count*4);
                            if(!stopped)emit(Convert.ToBase64String(wire));
                            count=0;
                        }
                    }
                    offset-=frames;
                }finally{capture.Release(frames);}
            }
        }catch{if(!stopped)status(false);}
        finally{
            if(client!=null)try{client.Stop();}catch{}
            if(fmt!=IntPtr.Zero)Marshal.FreeCoTaskMem(fmt);
            foreach(object item in new object[]{capture,client,speaker,devices})if(item!=null)Marshal.ReleaseComObject(item);
        }
    }
    static float Sample(byte[] input,int at,int bits,int type){
        if(type==3)return BitConverter.ToSingle(input,at);
        if(bits==16)return BitConverter.ToInt16(input,at)/32768f;
        if(bits==24)return (input[at]<<8|input[at+1]<<16|input[at+2]<<24)/2147483648f;
        return BitConverter.ToInt32(input,at)/2147483648f;
    }
    public void Dispose(){stopped=true;}
}

sealed class RoutePlayer : IDisposable {
    [StructLayout(LayoutKind.Sequential,Pack=2)]struct Format{
        public ushort type,channels;public uint rate,bytes;public ushort align,bits,extra;
    }
    [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]struct Caps{
        public ushort manufacturer,product;public uint version;
        [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)]public string name;
        public uint formats;public ushort channels,reserved;public uint support;
    }
    [StructLayout(LayoutKind.Sequential)]struct Header{
        public IntPtr data;public int length,recorded;public IntPtr user;
        public int flags,loops;public IntPtr next,reserved;
    }
    [DllImport("winmm.dll")]static extern uint waveOutGetNumDevs();
    [DllImport("winmm.dll",CharSet=CharSet.Unicode)]static extern int waveOutGetDevCapsW(UIntPtr id,out Caps caps,int size);
    [DllImport("winmm.dll")]static extern int waveOutOpen(out IntPtr handle,int id,ref Format format,IntPtr cb,IntPtr user,uint flags);
    [DllImport("winmm.dll")]static extern int waveOutPrepareHeader(IntPtr handle,IntPtr header,int size);
    [DllImport("winmm.dll")]static extern int waveOutUnprepareHeader(IntPtr handle,IntPtr header,int size);
    [DllImport("winmm.dll")]static extern int waveOutWrite(IntPtr handle,IntPtr header,int size);
    [DllImport("winmm.dll")]static extern int waveOutReset(IntPtr handle);
    [DllImport("winmm.dll")]static extern int waveOutClose(IntPtr handle);
    readonly Queue<IntPtr> pending=new Queue<IntPtr>();
    IntPtr handle;
    static readonly int size=Marshal.SizeOf(typeof(Header));
    static string Name(int id){
        Caps caps;
        if(waveOutGetDevCapsW(new UIntPtr((uint)id),out caps,Marshal.SizeOf(typeof(Caps)))!=0||String.IsNullOrEmpty(caps.name))return null;
        return Convert.ToBase64String(Encoding.UTF8.GetBytes(caps.name));
    }
    public static string Speakers(){
        string list="-:"+Convert.ToBase64String(Encoding.UTF8.GetBytes("Windows"));
        for(int i=0;i<Math.Min(waveOutGetNumDevs(),32u);i++){
            var name=Name(i);
            if(name!=null)list+=" "+i+"_"+name+":"+name;
        }
        return list;
    }
    public RoutePlayer(string uid){
        int id=-1;
        if(uid!="-"){
            var split=uid.Split('_');
            if(split.Length!=2||!Int32.TryParse(split[0],out id)||id<0||id>=waveOutGetNumDevs()||Name(id)!=split[1])
                throw new ArgumentException();
        }
        var format=new Format{type=1,channels=2,rate=48000,bytes=192000,align=4,bits=16};
        if(waveOutOpen(out handle,id,ref format,IntPtr.Zero,IntPtr.Zero,0)!=0)throw new InvalidOperationException();
    }
    void Reap(bool all){
        while(pending.Count!=0){
            var p=pending.Peek();
            var h=(Header)Marshal.PtrToStructure(p,typeof(Header));
            if(!all&&(h.flags&1)==0)break;
            if(waveOutUnprepareHeader(handle,p,size)!=0)break;
            pending.Dequeue();
            Marshal.FreeHGlobal(h.data);Marshal.FreeHGlobal(p);
        }
    }
    public void Play(string data){
        Reap(false);
        if(pending.Count>=12||data.Length>44000)return;
        byte[] samples=Convert.FromBase64String(data);
        int n=(samples.Length-4)/8;
        if(n<=0||n>4096||samples.Length!=n*8+4||Encoding.ASCII.GetString(samples,0,4)!="AUD1")return;
        var pcm=new short[n*2];
        for(int c=0;c<2;c++)for(int i=0;i<n;i++){
            float s=BitConverter.ToSingle(samples,4+4*(c*n+i));
            pcm[i*2+c]=Single.IsNaN(s)?(short)0:(short)(Math.Max(-1f,Math.Min(1f,s))*32767);
        }
        var header=new Header{data=Marshal.AllocHGlobal(n*4),length=n*4};
        var pointer=Marshal.AllocHGlobal(size);
        Marshal.Copy(pcm,0,header.data,pcm.Length);
        Marshal.StructureToPtr(header,pointer,false);
        if(waveOutPrepareHeader(handle,pointer,size)!=0){
            Marshal.FreeHGlobal(header.data);Marshal.FreeHGlobal(pointer);throw new InvalidOperationException();
        }
        pending.Enqueue(pointer);
        if(waveOutWrite(handle,pointer,size)!=0)throw new InvalidOperationException();
    }
    public void Dispose(){
        if(handle==IntPtr.Zero)return;
        waveOutReset(handle);Reap(true);waveOutClose(handle);
        handle=IntPtr.Zero;
    }
}
