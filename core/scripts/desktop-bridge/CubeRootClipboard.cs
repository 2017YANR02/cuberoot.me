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

    bool ImageSession(){
        return !quitting&&connected&&((pointerEnabled&&state==3)||(localPointer&&input&&state==10))&&!projecting&&
            unchecked(Environment.TickCount-lastBeat)<1700&&DesktopAvailable();
    }
    // Studio text is only exchanged on an explicit editing shortcut.
    // A sequence change alone never authorizes sending clipboard contents.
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
    static bool ImageSize(int w,int h){
        return w>0&&h>0&&w<=16384&&h<=16384&&(long)w*h<=32000000;
    }
    static bool PNGHeader(byte[] data){
        return data.Length>=33&&data.Length<=MaxImageBytes&&Number(data,0)==unchecked((int)0x89504e47)&&
            Number(data,4)==0x0d0a1a0a&&Number(data,8)==13&&Number(data,12)==0x49484452&&
            ImageSize(Number(data,16),Number(data,20));
    }
    static byte[] ReadClipboardPNG(){
        var obj=Clipboard.GetDataObject();
        if(obj==null||obj.GetDataPresent(DataFormats.FileDrop,false)||
           obj.GetDataPresent(DataFormats.UnicodeText,false)||obj.GetDataPresent(DataFormats.Text,false)||
           obj.GetDataPresent("ExcludeClipboardContentFromMonitorProcessing",false))return null;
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
        bool first=true;
        while(ImageSession()){
            Read(pipe,header,12);
            uint source=(uint)Number(header,0),expected=(uint)Number(header,4);
            int length=Number(header,8);
            if(length<0||length>MaxImageBytes||(first&&length!=0))return;
            byte[] incoming=null,outgoing=null;
            if(length>0){incoming=new byte[length];Read(pipe,incoming,length);}
            if(!ImageSession())return;
            uint current=GetClipboardSequenceNumber();
            if(current!=seen)ForgetImage();
            try{
                if(incoming!=null&&WriteClipboardPNG(incoming,expected)){
                    current=seen=GetClipboardSequenceNumber();
                    imageSource=source;imageSequence=current;
                    Send("image "+source);
                }else if(!first&&current!=seen){
                    outgoing=ReadClipboardPNG();
                    if(current!=GetClipboardSequenceNumber())outgoing=null;
                    seen=current;
                }
            }catch(ExternalException){
                // Another application may still own the clipboard. A local
                // read is retried next poll without blocking the input loop.
            }catch(ArgumentException){seen=current;}
            if(!ImageSession())return;
            ImageField(header,0,current);
            ImageField(header,4,peer);
            ImageField(header,8,outgoing==null?0:(uint)outgoing.Length);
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
