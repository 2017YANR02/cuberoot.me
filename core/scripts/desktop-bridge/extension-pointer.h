#pragma once
#import <ApplicationServices/ApplicationServices.h>

// Shared by the Pro helper and the Mini host. Only the owner of a live
// Windows desktop lease may consume events on its own virtual display.
// The workspace HID tap may consume Ctrl+Esc before this session tap.
static inline bool returnChord(void){
    return (CGEventSourceFlagsState(kCGEventSourceStateHIDSystemState)&kCGEventFlagMaskControl)
        && CGEventSourceKeyState(kCGEventSourceStateHIDSystemState,53);
}

static inline CGEventMask CRExtensionMask(void){
    CGEventMask moves=CGEventMaskBit(kCGEventScrollWheel)|CGEventMaskBit(kCGEventOtherMouseDown)|
                      CGEventMaskBit(kCGEventOtherMouseUp)|CGEventMaskBit(kCGEventOtherMouseDragged);
    for(int i=kCGEventLeftMouseDown;i<=kCGEventRightMouseDragged;i++)moves|=CGEventMaskBit(i);
    return moves;
}

static inline bool CRButtonOrWheel(CGEventType t,CGEventRef _Nonnull e,bool mini,
                                   int * _Nonnull mask,int * _Nonnull vertical,int * _Nonnull horizontal){
    int v=0,h=0;
    switch(t){
    case kCGEventLeftMouseDown:*mask|=1;break;
    case kCGEventLeftMouseUp:*mask&=~1;break;
    case kCGEventRightMouseDown:*mask|=2;break;
    case kCGEventRightMouseUp:*mask&=~2;break;
    case kCGEventOtherMouseDown:case kCGEventOtherMouseUp:
        if(CGEventGetIntegerValueField(e,kCGMouseEventButtonNumber)==2){
            if(t==kCGEventOtherMouseDown)*mask|=4;else *mask&=~4;
        }
        break;
    case kCGEventScrollWheel:{
        bool smooth=CGEventGetIntegerValueField(e,kCGScrollWheelEventIsContinuous);
        if(mini){
            v=(int)CGEventGetIntegerValueField(e,smooth?kCGScrollWheelEventPointDeltaAxis1:kCGScrollWheelEventDeltaAxis1)*(smooth?1:12);
            h=(int)CGEventGetIntegerValueField(e,smooth?kCGScrollWheelEventPointDeltaAxis2:kCGScrollWheelEventDeltaAxis2)*(smooth?1:12);
            break;
        }
        v=(int)CGEventGetIntegerValueField(e,smooth?kCGScrollWheelEventPointDeltaAxis1:kCGScrollWheelEventDeltaAxis1)*(smooth?4:120);
        h=-(int)CGEventGetIntegerValueField(e,smooth?kCGScrollWheelEventPointDeltaAxis2:kCGScrollWheelEventDeltaAxis2)*(smooth?4:120);
        break;
    }
    default:return false;
    }
    *vertical=MAX(-1200,MIN(1200,v));
    *horizontal=MAX(-1200,MIN(1200,h));
    return true;
}

typedef struct {
    CGPoint position;
    int buttons,vertical,horizontal;
} CRWindowsMouse;

static inline bool CRExtensionEvent(CGEventType type,CGEventRef _Nonnull e,CGRect bounds,
                                    CRWindowsMouse * _Nonnull mouse){
    CGPoint p=CGEventGetLocation(e);
    int64_t scope=CGEventGetIntegerValueField(e,kCGEventSourceUserData);
    bool excluded=(scope&~3LL)==0x4352505400LL && !(scope&1);
    if(returnChord()||(!mouse->buttons&&(excluded||!CGRectContainsPoint(bounds,p))))return false;
    // A gesture begun in a Mac window must also finish there.
    if(!mouse->buttons&&(type==kCGEventLeftMouseDragged||type==kCGEventRightMouseDragged||
       type==kCGEventOtherMouseDragged||type==kCGEventLeftMouseUp||
       type==kCGEventRightMouseUp||type==kCGEventOtherMouseUp))return false;
    mouse->position=CGPointMake(fmin(1919,fmax(0,p.x-bounds.origin.x)),
                                fmin(1079,fmax(0,p.y-bounds.origin.y)));
    if(!CRButtonOrWheel(type,e,false,&mouse->buttons,&mouse->vertical,&mouse->horizontal)){
        mouse->vertical=mouse->horizontal=0;
        CGWarpMouseCursorPosition(CGPointMake(bounds.origin.x+mouse->position.x,bounds.origin.y+mouse->position.y));
    }
    return true;
}
