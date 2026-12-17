// Runs in the logged-in user's session. A service session sees another desktop.
// Overwrite one small sample. No hooks, screenshots or input history.
using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

class CursorProbe {
    [StructLayout(LayoutKind.Sequential)]
    struct Info { public int size,flags; public IntPtr cursor; public int x,y; }
    [DllImport("user32.dll")] static extern bool GetCursorInfo(ref Info info);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern bool SetCursorPos(int x,int y);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    static void Main(){
        SetProcessDPIAware();
        var path=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"sample.txt");
        var wake=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"wake.test");
        var timer=Stopwatch.StartNew();
        while(timer.Elapsed.TotalMinutes<3){
            var info=new Info{size=Marshal.SizeOf(typeof(Info))};
            if(!GetCursorInfo(ref info))return;
            try{
                // Simulate a small Windows-side movement without clicking.
                if(File.Exists(wake)){
                    File.Delete(wake);
                    if(GetAsyncKeyState(1)>=0&&GetAsyncKeyState(2)>=0&&GetAsyncKeyState(4)>=0)
                        SetCursorPos(info.x+(info.x>8?-6:6),info.y);
                }
                File.WriteAllText(path,String.Format("{0} {1} {2} {3}",timer.ElapsedMilliseconds,
                    info.flags,info.x,info.y));
            }catch(IOException){}
            Thread.Sleep(50);
        }
    }
}
