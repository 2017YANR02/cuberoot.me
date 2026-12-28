import { floor, frame, loop, lower, outer, overhead, pair, shift, side, west,
  type Court } from './space-shanghai-bund-russo-hall-kit';
import { bowl, sconce } from './space-shanghai-bund-russo-hall-lights';
import { frenchDoor, shaft, wainscot } from './space-shanghai-bund-russo-hall-trim';

// Short recessed threshold behind the preserved gates, then the long axis
// visible under the stair bridge in the June 2025 Shanghai Bank photo.
export function vestibule(k:Court) {
  const {m,box,part,sheet,line}=k;
  const first=.926,lobby=2.372,head=11.81,entry=1.752,width=2.336;
  const plate=(w:number,l:number,r:number,h:number)=>{
    box(0,-.094,(l+r)/2,2*w,.188,r-l,m.cream);
    box(0,h+.092,(l+r)/2,2*w,.184,r-l,m.chalk);
  };
  plate(entry,first,lobby,3.151);
  plate(width,lobby,head,3.664);
  // The upper slab doubles as the soffit of the last part of this room.
  box(0,-.094,(head+lower)/2,2*outer,.188,lower-head,m.cream);
  box(0,3.805,(head+lower)/2,2*outer,.254,lower-head,m.chalk);
  for(const s of pair){
    box(s*(entry+.065),1.604,(first+lobby)/2,.13,3.281,lobby-first+.188,m.cream);
    box(s*1.714,1.507,.913,.307,3.18,.087,m.oak);
    box(s*(width+.096),1.836,(lobby+head)/2,.192,3.672,head-lobby+.054,m.putty);
    box(s*(outer+.087),1.894,(head+lower)/2,.174,3.822,lower-head,m.cream);
    for(const [x,a,d,h] of [[entry,width,lobby,3.68],[width,outer,head,3.72]]) {
      box(s*(x+a)/2,h/2,d,a-x,h,.212,m.cream);
      box(s*x,.153,d,.357,.306,.364,m.nero);
      box(s*x,1.645,d,.29,2.989,.292,m.ivory);
      box(s*x,3.058,d,.419,.173,.419,m.chalk);
    }
    const f=side(s*width,(lobby+head)*.5);
    for(const d of [-3.601,-1.167,1.167,3.601]){
      const b=shift(f,d);
      wainscot(k,shift(b,0,.223),1.77,2.684,true);
      if(Math.abs(d)<2)sconce(k,shift(b,0,0,.059),1.831);
      part(b,0,3.18,.013,1.832,.312,.077,m.chalk);
      line(b,loop(frame(0,3.18,1.675,.214)),.056,.024,m.putty);
    }
    for(const u of [-2.342,0,2.342]){
      const d=(lobby+head)*.5+u;
      shaft(k,s*1.868,d,0,3.442,.741);
      box(s*1.869,3.558,d,.523,.232,.546,m.chalk);
    }
    for(const [y,h,d,x,mat] of [[.084,.168,.049,.181,m.nero],[.207,.069,.06,.255,m.cream],
      [3.507,.118,.062,.236,m.cream],[3.594,.077,.121,.317,m.chalk]] as const)
      part(f,0,y,d,head-lobby,h,x,mat);
    // Two lateral bays are seen from the foot of the stairs.
    const bay=side(s*outer,(head+lower)/2);
    for(const u of [-1.347,1.347]) {
      const b=shift(bay,u);
      wainscot(k,shift(b,0,.316),1.961,2.717,true);
      sconce(k,shift(b,0,0,.055),1.914);
    }
    box(s*3.222,1.841,lower+.082,2.579,3.682,.164,m.putty);
    frenchDoor(k,shift(west(lower),s*3.193),.861,2.234,false);
    // The 2020 photograph from the approach shows marble columns on
    // the two sides of the bottom tread and a panelled ceiling between.
    for(const d of [14.396,17.071]){
      shaft(k,s*2.127,d,0,3.449,.879);
      box(s*3.215,3.519,d,2.592,.354,.442,m.cream);
    }
    box(s*2.129,3.558,14.586,.454,.253,5.54,m.chalk);
    for(let i=0;i<23;i++)box(s*1.914,3.45,12.06+i*.224,.128,.104,.117,m.cream);
  }
  box(0,2.901,.951,3.479,.547,.123,m.stain);
  // One lintel across the entrance, with no hidden polygon through it.
  box(0,3.366,lobby,2*entry+.326,.532,.354,m.ivory);
  box(0,3.429,head,2*width+.341,.516,.394,m.ivory);
  for(const d of [14.396,17.071]){
    box(0,3.548,d,4.246,.27,.377,m.chalk);
    box(0,3.419,d,4.188,.073,.422,m.cream);
    for(let i=-8;i<=8;i++)box(i*.219,3.451,d-.208,.112,.106,.123,m.chalk);
  }
  const base=floor(.003,0);
  for(const s of pair){
    sheet(base,s*1.775,-7.195,.003,.174,9.236,m.nero);
    sheet(base,s*1.602,-7.195,.004,.04,9.236,m.amber);
    sheet(base,s*2.887,-14.59,.004,.149,5.527,m.nero);
    for(let i=0;i<11;i++){
      const d=3.047+i*1.265,x=s*(d>head?1.841:1.264);
      const w=d>head?.823:.291;
      line(base,[[x,-d-.589],[x+w,-d],[x,-d+.589],[x-w,-d],[x,-d-.589]],.006,.034,m.ochre);
    }
  }
  box(0,.009,(lower+1.826)/2,1.867,.018,lower-1.826,m.wool);
  for(const d of [3.934,7.163,10.347,13.163,15.738]){
    const h=d>head?3.677:3.663;
    box(0,h-.033,d,3.212,.064,1.891,m.cream);
    box(0,h-.075,d,3.071,.035,1.747,m.chalk);
    const f=overhead(h-.094,d);
    line(f,loop(frame(0,0,2.747,1.372)),0,.032,m.putty);
    for(const s of pair){
      sheet(f,s*1.093,0,.003,.029,1.721,m.cream);
      sheet(f,0,s*.495,.006,3.029,.024,m.cream);
    }
    bowl(k,0,d,2.666,h-.083,.353);
  }
}
