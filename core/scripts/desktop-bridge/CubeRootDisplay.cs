// Parsec VDD 0.45 device protocol (GUID, control IDs and packet layout):
// https://github.com/nomi-san/parsec-vdd/blob/main/core/parsec-vdd.h
// Only the attended receiver owns this lease. No service or network listener.
using System;
using System.IO;
using System.Threading;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
using System.Windows.Forms;

partial class Cross {
    sealed class ExtensionDisplay : IDisposable {
        [DllImport("cfgmgr32.dll",CharSet=CharSet.Unicode)]
        static extern int CM_Get_Device_Interface_List(ref Guid id,string device,[Out] char[] list,int length,int flags);
        [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
        static extern SafeFileHandle CreateFile(string path,uint access,int share,IntPtr security,int creation,uint flags,IntPtr template);
        [DllImport("kernel32.dll",SetLastError=true)]
        static extern bool DeviceIoControl(SafeFileHandle file,uint code,byte[] bytes,int size,
                                         out int result,int capacity,out int length,IntPtr asyncState);
        [DllImport("user32.dll")]
        static extern int SetDisplayConfig(uint paths,IntPtr pathInfo,uint modes,IntPtr modeInfo,uint flags);
        readonly SafeFileHandle device;
        readonly System.Threading.Timer heartbeat;
        readonly int slot;
        int Command(uint code,int index=0){
            byte[] packet=new byte[32];
            packet[0]=(byte)(index>>8);packet[1]=(byte)index;
            int result,length;
            if(!DeviceIoControl(device,code,packet,packet.Length,out result,4,out length,IntPtr.Zero))
                throw new System.ComponentModel.Win32Exception();
            return result;
        }
        public ExtensionDisplay(){
            if(Screen.AllScreens.Length!=1||ParsecOutput()!=null)throw new IOException("Virtual monitor already in use");
            Guid id=new Guid("00b41627-04c4-429e-a26e-0265cf50c8fa");
            var list=new char[4096];
            if(CM_Get_Device_Interface_List(ref id,null,list,list.Length,0)!=0||list[0]==0)
                throw new IOException("Parsec VDD is unavailable");
            device=CreateFile(new string(list,0,Array.IndexOf(list,'\0')),0xc0000000,3,IntPtr.Zero,3,0,IntPtr.Zero);
            if(device.IsInvalid)throw new System.ComponentModel.Win32Exception();
            try{
                slot=Command(0x22e004);
                if(slot<0||slot>=8)throw new IOException("Cannot create virtual monitor");
                heartbeat=new System.Threading.Timer(Renew,null,0,100);
                // Windows sometimes clones the internal panel on first plug.
                // Request Extend only for the laptop plus our own output.
                for(int i=0;i<32;i++){
                    if(StudioMonitor()!=IntPtr.Zero)break;
                    if(i>=4 && ParsecOutput()!=null && Screen.AllScreens.Length==1 && OnlyLaptopAndParsec()){
                        int error=SetDisplayConfig(0,IntPtr.Zero,0,IntPtr.Zero,0x80|4);
                        if(error!=0)throw new System.ComponentModel.Win32Exception(error);
                        break;
                    }
                    Thread.Sleep(100);
                }
            }catch{if(heartbeat!=null)Dispose();else device.Dispose();throw;}
        }
        void Renew(object unused){
            lock(device){
                if(device.IsClosed)return;
                try{Command(0x22a00c);}catch(System.ComponentModel.Win32Exception){}
            }
        }
        public void Dispose(){
            heartbeat.Dispose();
            lock(device){
                try{Command(0x22a008,slot);Command(0x22a00c);}
                catch(System.ComponentModel.Win32Exception){}
                finally{device.Dispose();}
            }
        }
    }
    [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]
    struct Adapter {
        public int size;
        [MarshalAs(UnmanagedType.ByValTStr,SizeConst=32)] public string name;
        [MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)] public string description;
        public uint flags;
        [MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)] public string id;
        [MarshalAs(UnmanagedType.ByValTStr,SizeConst=128)] public string key;
    }
    [DllImport("user32.dll",CharSet=CharSet.Unicode)]
    static extern bool EnumDisplayDevices(string name,int index,ref Adapter device,uint flags);
    [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(System.Drawing.Point point,uint flags);
    static bool OnlyLaptopAndParsec(){
        int count=0;
        var a=new Adapter {size=Marshal.SizeOf(typeof(Adapter))};
        for(int i=0;EnumDisplayDevices(null,i,ref a,0);i++){
            var m=new Adapter{size=a.size};
            for(int k=0;EnumDisplayDevices(a.name,k,ref m,0);k++)
                if((m.flags&1)!=0)count++;
        }
        return count==2;
    }
    static string ParsecOutput(bool separate=false){
        var a=new Adapter { size=Marshal.SizeOf(typeof(Adapter)) };
        string found=null;
        for(int i=0;EnumDisplayDevices(null,i,ref a,0);i++){
            if((a.flags&1)==0)continue;
            var panel=new Adapter {size=a.size};
            for(int k=0;EnumDisplayDevices(a.name,k,ref panel,0);k++){
                if(!panel.id.StartsWith(@"MONITOR\PSCCDD0\",StringComparison.OrdinalIgnoreCase))continue;
                // A cloned Parsec panel also appears on the physical GPU.
                // Allow that for initial detection, never for capture.
                if(separate && !String.Equals(a.id,@"Root\Parsec\VDA",StringComparison.OrdinalIgnoreCase))continue;
                if(found!=null)throw new IOException("Ambiguous Parsec output");
                found=a.name;
            }
        }
        return found;
    }
    static IntPtr StudioMonitor(){
        string target=ParsecOutput(true);
        if(target==null)return IntPtr.Zero;
        foreach(var s in Screen.AllScreens){
            if(s.DeviceName!=target||s.Primary||s.Bounds.IntersectsWith(Screen.PrimaryScreen.Bounds))continue;
            return MonitorFromPoint(s.Bounds.Location,0);
        }
        return IntPtr.Zero;
    }
}
