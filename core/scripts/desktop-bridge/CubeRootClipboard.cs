using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.IO.Pipes;
using System.Runtime.InteropServices;
using System.Threading;
using System.Text;
using System.Windows.Forms;

partial class Cross {
    const string ImagePipe=PipeName+".PNG1";
    const int MaxImageBytes=64*1024*1024;
    [DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
    [DllImport("user32.dll")] static extern IntPtr GetClipboardOwner();
    const uint MarkScreenshots=0x53435232; // SCR2 in the otherwise unused initial peer field
    const uint ClipboardProtocol=0x434c5031; // CLP1: explicit opt-in for UTF-8
    const uint TextFlag=0x40000000;
    const int MaxTextBytes=4*1024*1024;
    const string ReceivedText="CubeRoot.ReceivedText";
    const uint ScreenshotFlag=0x80000000;
    volatile uint captureBefore;
    volatile int captureStart;
    void ArmScreenshot(){
        captureBefore=GetClipboardSequenceNumber();
        captureStart=Environment.TickCount;
    }
    bool IsCapture(uint sequence){
        int start=captureStart;
        if(start==0||sequence==captureBefore||unchecked(Environment.TickCount-start)>120000)return false;
        uint pid;
        if(GetWindowThreadProcessId(GetClipboardOwner(),out pid)==0)return false;
        try{
            using(var owner=System.Diagnostics.Process.GetProcessById((int)pid)){
                switch(owner.ProcessName.ToLowerInvariant()){
                    case "sharex":case "snippingtool":case "screenclippinghost":case "screensketch":return true;
                }
            }
        }catch(ArgumentException){}catch(InvalidOperationException){}catch(System.ComponentModel.Win32Exception){}
        return false;
    }
    bool ProDisplay {get{return input&&(state==1||state==2);}}

    bool ImageSession(){
        return !quitting&&connected&&(ProDisplay||(pointerEnabled&&state==3)||(localPointer&&input&&state==10))&&!projecting&&
            unchecked(Environment.TickCount-lastBeat)<1700&&DesktopAvailable();
    }
    // The direct Mini Studio stream retains its explicit editing shortcuts.
    const int MaxStudioText=256*1024;
    readonly UTF8Encoding studioUTF8=new UTF8Encoding(false,true);
    uint studioSequence,copySource,copyBefore;
    IntPtr copyTarget;
    int copyStarted;
    void WatchStudioCopy(uint source){
        copyTarget=GetForegroundWindow();
        copySource=source;
        copyBefore=GetClipboardSequenceNumber();
        copyStarted=Environment.TickCount;
    }
    void PollStudioClipboard(bool first){
        uint current=GetClipboardSequenceNumber();
        if(first||studioSequence!=current){
            studioSequence=current;
            Send("clip "+current);
        }
        if(copyTarget==IntPtr.Zero)return;
        if(first||unchecked(Environment.TickCount-copyStarted)>600||GetForegroundWindow()!=copyTarget){
            copyTarget=IntPtr.Zero;return;
        }
        if(current==copyBefore)return;
        try{
            var item=Clipboard.GetDataObject();
            if(item==null)return;
            copyTarget=IntPtr.Zero;
            if(item.GetDataPresent(DataFormats.FileDrop,false)||
               item.GetDataPresent("ExcludeClipboardContentFromMonitorProcessing",false)||
               !item.GetDataPresent(DataFormats.UnicodeText,false))return;
            string value=item.GetData(DataFormats.UnicodeText,false) as string;
            if(String.IsNullOrEmpty(value)||value.Length>MaxStudioText)return;
            byte[] bytes=studioUTF8.GetBytes(value);
            if(bytes.Length<=MaxStudioText&&current==GetClipboardSequenceNumber()&&LocalSurface())
                Send("copied "+copySource+" "+Convert.ToBase64String(bytes));
        }catch(ExternalException){}catch(ArgumentException){}
    }
    bool InstallStudioText(byte[] bytes,uint expected){
        copyTarget=IntPtr.Zero;
        try{
            string value=studioUTF8.GetString(bytes);
            if(value.IndexOf((char)0)>=0||expected!=GetClipboardSequenceNumber())return false;
            Clipboard.SetDataObject(new DataObject(DataFormats.UnicodeText,value),true,0,0);
            return true;
        }catch(ExternalException){return false;}catch(ArgumentException){return false;}
    }
    static bool PrivateOrFile(IDataObject item){
        return item==null||item.GetDataPresent(DataFormats.FileDrop,false)||
            item.GetDataPresent("FileGroupDescriptorW",false)||item.GetDataPresent("FileGroupDescriptor",false)||
            item.GetDataPresent("ExcludeClipboardContentFromMonitorProcessing",false)||
            item.GetDataPresent("CanIncludeInClipboardHistory",false)||
            item.GetDataPresent("CanUploadToCloudClipboard",false);
    }
    byte[] ReadSharedText(IDataObject item){
        if(PrivateOrFile(item)||item.GetDataPresent(ReceivedText,false)||
           !item.GetDataPresent(DataFormats.UnicodeText))return null;
        string value=item.GetData(DataFormats.UnicodeText) as string;
        if(String.IsNullOrEmpty(value)||value.Length>MaxTextBytes||value.IndexOf((char)0)>=0||
           studioUTF8.GetByteCount(value)>MaxTextBytes)return null;
        return studioUTF8.GetBytes(value);
    }
    bool WriteSharedText(byte[] bytes,uint expected){
        string text=studioUTF8.GetString(bytes);
        if(String.IsNullOrEmpty(text)||text.IndexOf((char)0)>=0)return false;
        var item=new DataObject(DataFormats.UnicodeText,text);
        // OLE may advance the sequence again when a format is rendered.
        item.SetData(ReceivedText,false,new MemoryStream(new byte[]{1}));
        if(!ImageSession()||expected!=GetClipboardSequenceNumber())return false;
        Clipboard.SetDataObject(item,true,0,0);
        return true;
    }
    static bool ImageSize(int w,int h){
        return w>0&&h>0&&w<=16384&&h<=16384&&(long)w*h<=32000000;
    }
    static bool PNGHeader(byte[] data){
        return data.Length>=33&&data.Length<=MaxImageBytes&&Number(data,0)==unchecked((int)0x89504e47)&&
            Number(data,4)==0x0d0a1a0a&&Number(data,8)==13&&Number(data,12)==0x49484452&&
            ImageSize(Number(data,16),Number(data,20));
    }
    static byte[] ReadClipboardPNG(IDataObject obj){
        if(PrivateOrFile(obj)||obj.GetDataPresent(DataFormats.UnicodeText,false)||obj.GetDataPresent(DataFormats.Text,false))return null;
        foreach(string name in new[]{"PNG","image/png"}){
            if(!obj.GetDataPresent(name,false))continue;
            var stream=obj.GetData(name,false) as MemoryStream;
            if(stream==null||stream.Length>MaxImageBytes)continue;
            var data=stream.ToArray();
            if(PNGHeader(data))return data;
        }
        if(!Clipboard.ContainsImage())return null;
        using(var image=Clipboard.GetImage()){
            if(image==null||!ImageSize(image.Width,image.Height))return null;
            using(var output=new MemoryStream()){
                image.Save(output,ImageFormat.Png);
                return output.Length<=MaxImageBytes?output.ToArray():null;
            }
        }
    }
    bool WriteClipboardPNG(byte[] data,uint expected){
        if(!PNGHeader(data)||GetClipboardSequenceNumber()!=expected)return false;
        using(var stream=new MemoryStream(data,false))
        using(var image=Image.FromStream(stream,false,true))
        using(var bitmap=new Bitmap(image.Width,image.Height,PixelFormat.Format24bppRgb)){
            // Classic Win32 editors consume a bitmap, Chromium prefers PNG.
            // Set both formats in one clipboard operation, with no file name.
            using(var graphics=Graphics.FromImage(bitmap)){
                graphics.Clear(Color.White);
                graphics.DrawImage(image,new Rectangle(0,0,image.Width,image.Height),0,0,image.Width,image.Height,GraphicsUnit.Pixel);
            }
            var item=new DataObject();
            item.SetImage(bitmap);
            stream.Position=0;
            item.SetData("PNG",false,stream);
            if(!ImageSession()||GetClipboardSequenceNumber()!=expected)return false;
            Clipboard.SetDataObject(item,true,0,0);
            return true;
        }
    }

    // A pointer-only Mac keyboard can request a paste only for the exact
    // Mac image we just installed. A local copy makes the grant obsolete.
    volatile uint imageSource,imageSequence;
    void PasteSharedImage(string value){
        uint revision,seq=imageSequence;
        if(!driving||pressed!=0||seq==0||!UInt32.TryParse(value,out revision)||
           revision!=imageSource||!ImageSession())return;
        IntPtr target=GetForegroundWindow();
        if(target!=IntPtr.Zero)TypedText.Paste(target,seq);
    }
    void ForgetImage(){
        if(imageSequence!=0){imageSequence=0;Send("image 0");}
    }
    static void ImageField(byte[] header,int at,uint value){
        for(int i=3;i>=0;i--){header[at+i]=(byte)value;value>>=8;}
    }
    void ExchangeImages(Stream pipe,Stream ack){
        var header=new byte[12];
        uint peer=0,seen=GetClipboardSequenceNumber();
        bool first=true,mark=false,allowText=false;
        while(ImageSession()){
            Read(pipe,header,12);
            uint source=(uint)Number(header,0),expected=(uint)Number(header,4);
            if(first){
                allowText=expected==ClipboardProtocol&&(ProDisplay||state==3);
                mark=expected==MarkScreenshots||allowText;
                if(allowText)peer=ClipboardProtocol;
            }
            if(ProDisplay&&!mark)return;
            uint tagged=(uint)Number(header,8);
            bool text=(tagged&TextFlag)!=0;
            int length=(int)(tagged&~TextFlag);
            if(length<0||length>(text?MaxTextBytes:MaxImageBytes)||(first&&tagged!=0)||
               (text&&(!allowText||length==0)))return;
            byte[] incoming=null,outgoing=null;
            if(length>0){incoming=new byte[length];Read(pipe,incoming,length);}
            if(!ImageSession())return;
            uint current=GetClipboardSequenceNumber();
            uint flag=0;
            if(current!=seen)ForgetImage();
            try{
                if(incoming!=null&&(text?WriteSharedText(incoming,expected):WriteClipboardPNG(incoming,expected))){
                    current=seen=GetClipboardSequenceNumber();
                    if(text)ForgetImage();
                    else{
                        imageSource=source;imageSequence=current;
                        Send("image "+source);
                    }
                }else if(!first&&current!=seen){
                    bool screenshot=mark&&IsCapture(current);
                    var item=Clipboard.GetDataObject();
                    if(allowText)outgoing=ReadSharedText(item);
                    if(outgoing!=null)flag=TextFlag;
                    else if(!ProDisplay||screenshot){
                        outgoing=ReadClipboardPNG(item);
                        if(screenshot)flag=ScreenshotFlag;
                    }
                    if(current!=GetClipboardSequenceNumber())outgoing=null;
                    else if(item!=null){
                        if(flag==ScreenshotFlag&&outgoing!=null)captureStart=0;
                        seen=current;
                    }
                }
            }catch(ExternalException){
                // Another application may still own the clipboard. A local
                // read is retried next poll without blocking the input loop.
            }catch(ArgumentException){seen=current;}
            if(!ImageSession())return;
            ImageField(header,0,current);
            ImageField(header,4,peer);
            ImageField(header,8,outgoing==null?0:(uint)outgoing.Length|flag);
            ack.Write(header,0,header.Length);
            if(outgoing!=null)ack.Write(outgoing,0,outgoing.Length);
            first=false;peer=source;
        }
    }
    // Dedicated STA: neither GDI+ nor clipboard contention may stall the
    // pointer, video, or the receiver's UI thread. No files are staged.
    void ListenImages(){
        var acl=UserPipeSecurity();
        while(!quitting){
            try{
                using(var ack=new NamedPipeServerStream(ImagePipe+"Ack",PipeDirection.Out,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,65536,65536,acl))
                using(var pipe=new NamedPipeServerStream(ImagePipe,PipeDirection.In,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,65536,65536,acl)){
                    pipe.WaitForConnection();ack.WaitForConnection();
                    if(Owned(pipe,ack))ExchangeImages(pipe,ack);
                }
            }catch(IOException){}catch(InvalidOperationException){}catch(ExternalException){}
             catch(Exception error){Report(error.GetType().Name);}
            finally{ForgetImage();}
            Thread.Sleep(100);
        }
    }
}
