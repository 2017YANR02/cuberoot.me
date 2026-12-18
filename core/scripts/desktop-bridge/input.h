#import <ApplicationServices/ApplicationServices.h>
// Only normal foreground-window messages from the paired receiver are accepted.
#include "windows-keys.h"
static BOOL held[128];
static int mouseDown;
static CGPoint lastPoint;
static void post(CGEventRef ev,int mods){
 if(!ev)return;
 CGEventSetFlags(ev,((mods&1)?kCGEventFlagMaskShift:0)|((mods&2)?kCGEventFlagMaskCommand:0)|((mods&4)?kCGEventFlagMaskAlternate:0));
 CGEventPost(kCGHIDEventTap,ev); CFRelease(ev);
}
static void releaseInput(void){
 for(int i=0;i<128;i++)if(held[i]){post(CGEventCreateKeyboardEvent(NULL,i,false),0);held[i]=NO;}
 if(mouseDown)post(CGEventCreateMouseEvent(NULL,mouseDown==1?kCGEventLeftMouseUp:kCGEventRightMouseUp,lastPoint,mouseDown-1),0);
 mouseDown=0;
}
static void handleInput(char *line){
 if(line[0]=='a'){dispatch_semaphore_signal(slots);return;}
 if(line[0]=='r'){releaseInput();return;}
 if(!AXIsProcessTrusted()||!CGDisplayIsActive(sourceID)||(!mirror&&CGDisplayIsInMirrorSet(sourceID)))return;
 int a,b,c,d,e;
 if(sscanf(line,"k %d %d %d",&a,&b,&c)==3){
    int k=crossMacKeyCode(a);if(k<0)return;
    CGEventRef event=CGEventCreateKeyboardEvent(NULL,k,b!=0);
    if(event&&held[k]&&b)CGEventSetIntegerValueField(event,kCGKeyboardEventAutorepeat,1);
    held[k]=b!=0;post(event,c);
 }else if(sscanf(line,"m %d %d %d %d %d",&a,&b,&c,&d,&e)==5){
   if(a<0||a>=1920||b<0||b>=1080||c<0||c>4)return;
   CGRect bounds=CGDisplayBounds(sourceID);
   if(CGRectIsEmpty(contentRect))return;
   if(!CGRectContainsPoint(contentRect,CGPointMake(a,b))&&!mouseDown)return;
   CGFloat x=(a-contentRect.origin.x)*bounds.size.width/contentRect.size.width;
   CGFloat y=(b-contentRect.origin.y)*bounds.size.height/contentRect.size.height;
   lastPoint=CGPointMake(bounds.origin.x+fmin(bounds.size.width-1,fmax(0,x)),
                         bounds.origin.y+fmin(bounds.size.height-1,fmax(0,y)));
   CGEventType types[]={kCGEventMouseMoved,kCGEventLeftMouseDown,kCGEventLeftMouseUp,kCGEventRightMouseDown,kCGEventRightMouseUp};
   CGEventType type=types[c];
   if(c==0&&mouseDown)type=mouseDown==1?kCGEventLeftMouseDragged:kCGEventRightMouseDragged;
   int button=c>=3||(!c&&mouseDown==2);
   if(c)mouseDown=(c%2)?button+1:0;
   CGEventRef event=CGEventCreateMouseEvent(NULL,type,lastPoint,button);
   if(event&&c)CGEventSetIntegerValueField(event,kCGMouseEventClickState,MAX(1,MIN(3,e)));
   post(event,d);
 }else if(sscanf(line,"w %d %d %d",&a,&b,&c)==3){
    post(CGEventCreateScrollWheelEvent(NULL,kCGScrollEventUnitPixel,2,MAX(-600,MIN(a,600)),MAX(-600,MIN(b,600))),c);
 }
}
