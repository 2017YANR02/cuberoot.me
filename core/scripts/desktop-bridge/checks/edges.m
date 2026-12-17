#import <AppKit/AppKit.h>
#include <assert.h>
static uint32_t n=3;
static uint32_t ids[]={1,2,3}, fakeVendor[]={0,1552,1552,1633775724},fakeModel[]={0,44610,41065,1766875492},serial[]={0,101,102,103};
static CGRect rects[]={{{0,0},{0,0}},{{0,0},{2560,1440}},{{373,1440},{1736,1133}},{{-762,1133},{1135,789}}};
static CGError activeList(uint32_t max, CGDirectDisplayID *out,uint32_t *count){*count=n;memcpy(out,ids,n*sizeof *ids);return 0;}
static CGPoint warped;
static CGError warp(CGPoint p){warped=p;return 0;}
#define CGGetActiveDisplayList activeList
#define CGDisplayVendorNumber(i) fakeVendor[i]
#define CGDisplayModelNumber(i) fakeModel[i]
#define CGDisplaySerialNumber(i) serial[i]
#define CGDisplayBounds(i) rects[i]
#define CGDisplayIsAsleep(i) false
#define CGDisplayIsInMirrorSet(i) false
static bool controlPressed;
#define CGEventSourceFlagsState(source) (controlPressed ? kCGEventFlagMaskControl : 0)
#define CGWarpMouseCursorPosition warp
static CGError atPoint(CGPoint p,uint32_t max,CGDirectDisplayID *out,uint32_t *count){
 *count=0; for(int i=0;i<n;i++)if(CGRectContainsPoint(rects[ids[i]],p)){*out=ids[i];*count=1;break;}return 0;
}
#define CGGetDisplaysWithPoint atPoint
#define CGMainDisplayID() 1
#define main pointer_main
#include <pointer.m>
#undef main
static void verifyPair(void){
    assert(safe());assert(passageCount==2);
    assert(passageFor(1)->side==3&&passageFor(2)->side==0&&!passageFor(3));
    assert(passages[preferred].side==0&&passageFor(1)->bounds.size.width==373);
}
int main(){@autoreleasepool{
    verifyPair();
    current=*passageFor(2);remote=true;pos=CGPointMake(1919,1079);buttons=1;
    n=2;verifyPair();assert(!remote&&!buttons);
    n=1;ids[0]=2;assert(safe()&&passageCount==1&&passageFor(2)->side==0);
    ids[0]=1;assert(safe()&&passageCount==1&&passageFor(1)->side==3);
    n=3;verifyPair();
    rects[3].size.width=1160;verifyPair();
    n=2;verifyPair();
    for(int start=1;start<=2;start++)for(int end=1;end<=2;end++)for(int i=0;i<3;i++){
        pulse=now();remote=true;current=*passageFor(start);
        pos=CGPointMake(end==2?1919:i*959.5,end==1?0:i*539.5);
        CGEventRef e=CGEventCreateMouseEvent(NULL,kCGEventMouseMoved,CGPointMake(0,200),0);
        CGEventSetIntegerValueField(e,kCGMouseEventDeltaX,end==2?1:0);
        CGEventSetIntegerValueField(e,kCGMouseEventDeltaY,end==1?-1:0);
        assert(handle(NULL,kCGEventMouseMoved,e,NULL)==NULL);
        assert(!remote&&current.display==end&&CGRectContainsPoint(current.bounds,warped)); CFRelease(e);
    }
    assert(!enter(CGPointMake(2559,720),1,0));
    assert(!enter(CGPointMake(1500,1439),0,1));
    assert(enter(CGPointMake(373,1940),-2,0));leave();
    assert(enter(CGPointMake(188,1439),0,2));leave();
    pulse=now();cooldown=0;localActivity=false;
    for(int step=0;step<3;step++){
        CGEventRef scoped=CGEventCreateMouseEvent(NULL,kCGEventMouseMoved,CGPointMake(373,1940),0);
        CGEventSetFlags(scoped,0);
        CGEventSetIntegerValueField(scoped,kCGMouseEventDeltaX,-4);
        CGEventSetIntegerValueField(scoped,kCGEventSourceUserData,step==1?0x4352505403LL:0x4352505402LL);
        CGEventRef result=handle(NULL,kCGEventMouseMoved,scoped,NULL);
        assert(result==(step==0?scoped:NULL)&&remote==(step==1));
        if(step==0)assert(localActivity);
        CFRelease(scoped);
    }
    for(int i=0;i<3;i++){
        pulse=now();remote=true;buttons=1;controlPressed=i==0;
        if(i==1)pulse-=2;
        CGEventRef e=CGEventCreateMouseEvent(NULL,kCGEventMouseMoved,CGPointMake(0,200),0);
        if(i==2){
            buttons=0;
            CGEventSetIntegerValueField(e,kCGMouseEventDeltaX,1);
            CGEventSetIntegerValueField(e,kCGMouseEventDeltaY,-1);
            pos=CGPointMake(1919,0);
        }
        handle(NULL,kCGEventMouseMoved,e,NULL);
        assert(!remote&&!buttons);CFRelease(e);
    }
    printf("PASS profiles, change during capture, both entries, 12 return paths, native seam, Control, timeout and corner\n");
}}
