#import <AppKit/AppKit.h>
#import <ScreenCaptureKit/ScreenCaptureKit.h>
#import <CoreImage/CoreImage.h>
#import "virtual-display.h"
static CGVirtualDisplay *screen;
static CGDirectDisplayID sourceID;
static BOOL mirror;
static CGRect contentRect;
static SCStream *stream;
#import <turbojpeg.h>
#import <libdeflate.h>
#include <arpa/inet.h>

static int W,H;
static dispatch_queue_t encoder;
static dispatch_source_t repair;
static unsigned char *pixels;
enum { LANES=8 };
static struct libdeflate_compressor *deflaters[LANES];
static tjhandle jpeg[LANES];
static dispatch_semaphore_t slots;
static BOOL limited;
static BOOL valid,needsRepair;
static int rx,ry,rr,rb;
static void appendInt(NSMutableData *d,uint32_t n){
 n=htonl(n); [d appendBytes:&n length:4];
}
static void chunk(NSMutableData *data,const char *name,const void *p,size_t n){
 appendInt(data,(uint32_t)n);
 [data appendBytes:name length:4];
 uint32_t crc=libdeflate_crc32(0,name,4);
 if(n){[data appendBytes:p length:n];crc=libdeflate_crc32(crc,p,n);}
 appendInt(data,crc);
}
// The stream is opaque BGRA in sRGB. PNG uses RGB without subsampling.
static NSData *pngRect(int x,int y,int w,int h,int lane){
 struct libdeflate_compressor *deflater=deflaters[lane];
 size_t pitch=3*w+1,bytes=h*pitch;
 unsigned char *raw=malloc(bytes);
 for(int j=0;j<h;j++){
   const unsigned char *src=pixels+4*((y+j)*W+x);
   unsigned char *dst=raw+j*pitch;
   *dst++=0;
   for(int i=0;i<w;i++,src+=4,dst+=3){
     dst[0]=src[2];dst[1]=src[1];dst[2]=src[0];
   }
 }
 size_t cap=libdeflate_zlib_compress_bound(deflater,bytes);
 void *out=malloc(cap);
 size_t len=libdeflate_zlib_compress(deflater,raw,bytes,out,cap);
 free(raw);
 if(!len)exit(7);
 NSMutableData *d=[NSMutableData dataWithCapacity:len+80];
 [d appendBytes:"\x89PNG\r\n\x1a\n" length:8];
 uint32_t ihdr[4]={htonl(w),htonl(h),htonl(0x08020000),0};
 chunk(d,"IHDR",ihdr,13);
 chunk(d,"IDAT",out,len);
 chunk(d,"IEND",NULL,0);
 free(out);
 return d;
}
// One message contains independently decodable horizontal strips, drawn together.
static void sendRect(int x,int y,int w,int h,BOOL lossless){
 @autoreleasepool{
 int count=MIN(LANES,MIN(h,1+w*h/440000));
 NSMutableArray *parts=[NSMutableArray array];
 for(int i=0;i<count;i++)[parts addObject:NSNull.null];
 dispatch_apply(count,dispatch_get_global_queue(QOS_CLASS_USER_INTERACTIVE,0),^(size_t i){
  @autoreleasepool{
   int top=y+h*i/count,rows=y+h*(i+1)/count-top;
   NSData *part;
   if(lossless)part=pngRect(x,top,w,rows,(int)i);
   else{
    size_t n=0;unsigned char *buf=NULL;
    if(tj3Compress8(jpeg[i],pixels+4*(top*W+x),w,4*W,rows,TJPF_BGRA,&buf,&n))exit(8);
    part=[[NSData alloc]initWithBytesNoCopy:buf length:n deallocator:^(void *p,NSUInteger size){tj3Free(p);}];
   }
   @synchronized(parts){parts[i]=part;}
  }
 });
 uint32_t n=0;
 for(NSData *part in parts)n+=8+part.length;
 n=htonl(n);
 if(fwrite(&n,4,1,stdout)!=1)exit(3);
 for(int i=0;i<count;i++){
   NSData *part=parts[i];uint32_t header[]={htonl((x<<16)|(y+h*i/count)),htonl((uint32_t)part.length)};
   if(fwrite(header,8,1,stdout)!=1||fwrite(part.bytes,part.length,1,stdout)!=1)exit(3);
 }
 if(fflush(stdout))exit(3);
 }
}
static BOOL update(CVPixelBufferRef pix){
 if(!CGDisplayIsActive(sourceID)||(!mirror&&CGDisplayIsInMirrorSet(sourceID)))exit(2);
 if(CVPixelBufferGetWidth(pix)!=W||CVPixelBufferGetHeight(pix)!=H||
    CVPixelBufferGetPixelFormatType(pix)!=kCVPixelFormatType_32BGRA) exit(9);
 if(CVPixelBufferLockBaseAddress(pix,kCVPixelBufferLock_ReadOnly))return NO;
 unsigned char *base=CVPixelBufferGetBaseAddress(pix);
 size_t stride=CVPixelBufferGetBytesPerRow(pix);
 int x=W,y=H,r=0,b=0;
 for(int j=0;j<H;j++){
    unsigned char *src=base+j*stride,*dst=pixels+j*W*4;
    if(valid&&!memcmp(src,dst,W*4))continue;
    int l=0,t=W;
    if(valid){
      while(l+32<=t&&!memcmp(src+4*l,dst+4*l,128))l+=32;
      while(t-32>=l&&!memcmp(src+4*(t-32),dst+4*(t-32),128))t-=32;
    }
    memcpy(dst+4*l,src+4*l,4*(t-l));
    x=MIN(x,l);r=MAX(r,t);y=MIN(y,j);b=j+1;
 }
 CVPixelBufferUnlockBaseAddress(pix,kCVPixelBufferLock_ReadOnly);
 if(r<=x)return NO;
 BOOL small=(r-x)*(b-y)<=145000;
 valid=YES;
 sendRect(x,y,r-x,b-y,small);
 if(!small){
    if(!needsRepair){rx=x;ry=y;rr=r;rb=b;}
    else {rx=MIN(x,rx);ry=MIN(y,ry);rr=MAX(r,rr);rb=MAX(b,rb);}
    needsRepair=YES;
    dispatch_source_set_timer(repair,dispatch_time(DISPATCH_TIME_NOW,350*NSEC_PER_MSEC),DISPATCH_TIME_FOREVER,5*NSEC_PER_MSEC);
 }
 return YES;
}
// Keep only the newest capture while an earlier update is being encoded.
static CVPixelBufferRef latest;
static dispatch_source_t changed;
@interface Sender:NSObject<SCStreamOutput,SCStreamDelegate>
@end
@implementation Sender
-(void)stream:(SCStream*)s didStopWithError:(NSError*)err {NSLog(@"%@",err);exit(1);}
-(void)stream:(SCStream*)s didOutputSampleBuffer:(CMSampleBufferRef)b ofType:(SCStreamOutputType)t {
 CVPixelBufferRef pix=CMSampleBufferGetImageBuffer(b);
 if(!pix)return;
 @synchronized(self){
    if(latest)CVPixelBufferRelease(latest);
    latest=CVPixelBufferRetain(pix);
 }
 dispatch_source_merge_data(changed,1);
}
@end
static Sender *sender;
#include "input.h"

// The newly published display can take a few refreshes to acquire its mode.
static void startCapture(int scale,int attempts) {
 [SCShareableContent getShareableContentWithCompletionHandler:^(SCShareableContent *content,NSError *err){
 for(SCDisplay *m in content.displays)if(m.displayID==sourceID){
 CGDisplayModeRef md=CGDisplayCopyDisplayMode(m.displayID);
 if(!md||(!mirror&&(CGDisplayModeGetPixelWidth(md)!=W||CGDisplayModeGetPixelHeight(md)!=H||CGDisplayModeGetWidth(md)!=W/scale))){if(md)CGDisplayModeRelease(md);break;}
 CGDisplayModeRelease(md);
 NSLog(@"%@ %dx%d @%dx %@",@"Alienware M17 R4",W,H,scale,NSStringFromRect(CGDisplayBounds(m.displayID)));
 SCContentFilter *filter=[[SCContentFilter alloc]initWithDisplay:m excludingWindows:@[]];
 SCStreamConfiguration *cfg=[SCStreamConfiguration new];cfg.width=W;cfg.height=H;cfg.showsCursor=YES;cfg.minimumFrameInterval=CMTimeMake(1,60);cfg.queueDepth=4;
 contentRect=CGRectMake(0,0,W,H);
 if(mirror){
    CGRect r=CGDisplayBounds(sourceID);
    CGFloat fit=MIN(W/r.size.width,H/r.size.height);
    CGFloat w=round(r.size.width*fit),h=round(r.size.height*fit);
    contentRect=CGRectMake(floor((W-w)/2),floor((H-h)/2),w,h);
    cfg.destinationRect=contentRect;
    cfg.backgroundColor=CGColorGetConstantColor(kCGColorBlack);
 }
 cfg.pixelFormat=kCVPixelFormatType_32BGRA;cfg.colorSpaceName=kCGColorSpaceSRGB;
 stream=[[SCStream alloc]initWithFilter:filter configuration:cfg delegate:sender];
 NSError *error=nil;
 if(![stream addStreamOutput:sender type:SCStreamOutputTypeScreen sampleHandlerQueue:dispatch_queue_create("frames",NULL) error:&error]){NSLog(@"%@",error);exit(4);}
 [stream startCaptureWithCompletionHandler:^(NSError *e){if(e){NSLog(@"%@",e);exit(5);}}];return;
 }
 if(!attempts||err){NSLog(@"No virtual screen %@",err);exit(6);}
 dispatch_after(dispatch_time(DISPATCH_TIME_NOW,30*NSEC_PER_MSEC),dispatch_get_main_queue(),^{
    startCapture(scale,attempts-1);
 });
 }];
}
int main(int argc,char **argv){@autoreleasepool{
 if(argc!=4)return 1;
 W=atoi(argv[1]);H=atoi(argv[2]);int scale=atoi(argv[3]);
 if(W<640||H<480||W>5120||H>4320||W*H>15000000||(scale!=1&&scale!=2)||W%scale||H%scale)return 1;
 if(!CGPreflightScreenCaptureAccess()){fprintf(stderr,"请允许屏幕录制后重启第三屏\n");return 1;}
 CGVirtualDisplayDescriptor *d=[CGVirtualDisplayDescriptor new];
 d.name=@"Alienware M17 R4";d.vendorID=0x4567;d.productID=877;d.serialNum=121207;
 d.maxPixelsWide=W;d.maxPixelsHigh=H;d.sizeInMillimeters=CGSizeMake(360,360.0*H/W);
 d.whitePoint=CGPointMake(.3127,.329);d.redPrimary=CGPointMake(.64,.33);d.greenPrimary=CGPointMake(.30,.60);d.bluePrimary=CGPointMake(.15,.06);
 d.queue=dispatch_get_main_queue();
 sender=[Sender new];pixels=calloc(W*H,4);
 for(int i=0;i<LANES;i++){
    deflaters[i]=libdeflate_alloc_compressor(1);
    jpeg[i]=tj3Init(TJINIT_COMPRESS);
    if(!pixels||!deflaters[i]||!jpeg[i]||tj3Set(jpeg[i],TJPARAM_SUBSAMP,TJSAMP_444)||tj3Set(jpeg[i],TJPARAM_QUALITY,92))return 10;
 }
 // Pre-warm WindowServer and ScreenCaptureKit, without adding a display.
 // Losing the controller before activation is always a no-op.
 if(getenv("CROSS_PREPARE")){
    [SCShareableContent getShareableContentWithCompletionHandler:^(SCShareableContent *c,NSError *e){}];
    char activation[16];
    if(!fgets(activation,sizeof activation,stdin)||strcmp(activation,"go\n"))return 0;
 }
 mirror=getenv("CROSS_MIRROR")&&atoi(getenv("CROSS_MIRROR"))==1;
 if(mirror){
    CGDirectDisplayID ids[16];uint32_t n=0;
    if(CGGetActiveDisplayList(16,ids,&n)!=kCGErrorSuccess)return 2;
    for(int i=0;i<n;i++)if(CGDisplayIsBuiltin(ids[i]))sourceID=ids[i];
    if(!sourceID)return 2;
 }else{
 screen=[[CGVirtualDisplay alloc]initWithDescriptor:d];
 CGVirtualDisplaySettings *settings=[CGVirtualDisplaySettings new];
 settings.hiDPI=(scale==2);
 settings.modes=@[[[CGVirtualDisplayMode alloc]initWithWidth:W/scale height:H/scale refreshRate:60]];
 if(!screen||![screen applySettings:settings])return 2;
 sourceID=screen.displayID;
 }
 limited=getenv("CROSS_ACK")!=NULL;
 slots=dispatch_semaphore_create(3);
 if(limited)dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^{
    char line[120];while(fgets(line,sizeof line,stdin))handleInput(line);
    releaseInput();
    exit(0);
 });
 encoder=dispatch_queue_create("encoder",NULL);
 repair=dispatch_source_create(DISPATCH_SOURCE_TYPE_TIMER,0,0,encoder);
 dispatch_source_set_event_handler(repair,^{
   if(needsRepair){
     if(limited&&dispatch_semaphore_wait(slots,DISPATCH_TIME_NOW)){dispatch_source_set_timer(repair,dispatch_time(DISPATCH_TIME_NOW,50*NSEC_PER_MSEC),DISPATCH_TIME_FOREVER,0);return;}
     sendRect(rx,ry,rr-rx,rb-ry,YES);needsRepair=NO;}
 });
 dispatch_resume(repair);
 changed=dispatch_source_create(DISPATCH_SOURCE_TYPE_DATA_ADD,0,0,encoder);
 dispatch_source_set_event_handler(changed,^{
    if(limited&&dispatch_semaphore_wait(slots,dispatch_time(DISPATCH_TIME_NOW,5*NSEC_PER_SEC)))exit(12);
    CVPixelBufferRef pix;
    @synchronized(sender){pix=latest;latest=NULL;}
    if((!pix||!update(pix))&&limited)dispatch_semaphore_signal(slots);
    if(pix)CVPixelBufferRelease(pix);
 });
 dispatch_resume(changed);
 startCapture(scale,60);
 dispatch_main();
}}
