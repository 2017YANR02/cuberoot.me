import { front, length, localFace, sides, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-huangpu-street-kit';
import { longruiBearing } from './space-shanghai-huabin-neighbors-plan';
import { avenueKit, type AvenueKit } from './space-shanghai-huabin-street-avenue-kit';
import {
  cornerArc, cornerCentre, cornerFloor, cornerKey, cornerLevel, cornerRadius, cornerRing, cornerRoof, cornerTop, cornerWay,
} from './space-shanghai-huabin-street-longrui-north-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';

const levels=Array.from({length:7},(_,i)=>i===0?.142:cornerLevel+(i-1)*cornerFloor);
const third=levels[2];

// Sills and glazing share the vertices of the turning facade. Move each
// jamb along its own radius so the cross-joints still meet at the corners.
function curvedFront(k:AvenueKit) {
  const {stone,coping,frame,dark,glass,clay}=k;
  const ivory=k.batch(k.finish('Ivory vertical fascia',0xe0ded6,.097,.683,.045));
  const r=cornerRadius,curve=(d:number)=>k.local(cornerArc(r+d));
  const arc=curve(0);
  function band(y:number,h:number,d:number,m=coping) {
    k.slab(m,[...curve(d),...curve(-.087).reverse()],y,y+h);
  }
  for(let i=0;i<arc.length-1;i++){
    const a=arc[i],b=arc[i+1],chord=length(a,b),base=front(a,b);
    const f:Face=(u,y,d=0)=>{
      const [x,,z]=base(u,y);
      return [x*(1+d/r),y,z*(1+d/r)];
    };
    const left=-chord/2,right=chord/2;
    if(i===0||i===7) {
      box(clay,f,0,cornerRoof/2,.187,chord-.119,cornerRoof,.54);
      box(stone,f,0,third/2,.461,chord-.052,third,.16);
      for(let j=0;j<levels.length;j++)k.window(f,0,levels[j]+.739,levels[j]+2.634,1.547,.575,2,3*j+i);
      continue;
    }
    for(let j=0;j<levels.length;j++) {
      const y=levels[j],lo=y+.538,hi=y+2.807;
      sheet(dark,f,lo-.113,hi+.067,left,right,.393);
      sheet(glass,f,lo,hi,left+.024,right-.024,.418,i*2,j,i*2+2,j+1);
      sheet(frame,f,lo+.802,lo+.851,left,right,.471);
      sheet(frame,f,lo,hi,-.023,.023,.497);
      box(frame,f,left+.006,(lo+hi)/2,.497,.061,hi-lo+.056,.116);
      if(j>=2){
        box(frame,f,0,lo+.347,.564,chord,.037,.041);
        for(const s of [-1,1])box(frame,f,s*.823,lo+.172,.562,.036,.339,.037);
      }
    }
  }
  for(const y of levels) {
    band(y+.193,.222,.658);
    band(y+.412,.083,.702,frame);
  }
  band(cornerRoof-.237,.191,.813);
  band(cornerRoof-.056,.298,.619,clay);
  band(cornerRoof+.282,.261,.764);
  // The white spine continues above the parapet, dividing the curved
  // glazing into the two banks visible from the river promenade.
  const f=localFace(0,0,longruiBearing-Math.PI/4);
  const crown=cornerTop+.51;
  box(ivory,f,0,crown/2,r+.441,1.124,crown,1.443);
  for(const x of [-.551,.551])box(coping,f,x,crown/2,r+1.132,.114,crown,.221);
  for(const y of levels.slice(1))sheet(frame,f,y-.016,y+.016,-.494,.494,r+1.185);
  box(ivory,f,0,crown,r+.651,1.351,.162,1.393);
}

function streetWing(k:AvenueKit,f:Face,width:number,east:boolean) {
  const {frame,coping,clay,dark,stone,glass}=k;
  const half=width/2;
  const bays=east?[0,.217,.39,.538,.797,1]:[0,.231,.414,.58,.748,1];
  for(let j=1;j<bays.length;j++) {
    const i=east?5-j:j-1;
    const l=bays[j-1]*width-half,r=bays[j]*width-half,u=(l+r)/2,w=r-l;
    const extent=i===1||i===3?.119:i===2?.561:.953;
    const side=(s:number):Face=>(x,y,out=0)=>f(u+s*(w/2-.077+out),y,extent*.5-s*x);
    box(i===0?stone:clay,f,u,third/2,.436*extent,w-.106,third,1.118*extent);
    box(clay,f,u,(third+cornerRoof)/2,.436*extent,w-.106,cornerRoof-third,1.118*extent);
    for(let level=0;level<levels.length;level++) {
      const y=levels[level],idx=i*5+level,lo=y+.638,hi=y+2.726;
      const open=i===4 && level===5;
      const screen=extent+.083;
      if(open) {
        sheet(dark,f,lo-.227,hi,l+.234,r-.234,screen);
        sheet(glass,f,lo-.207,lo+.417,l+.292,r-.292,screen+.375,idx,0,idx+2,.61);
        box(frame,f,u,lo+.52,screen+.376,w-.501,.06,.071);
        for(const s of [-1,1])box(frame,f,u+s*(w/2-.289),lo+.144,screen+.374,.064,.736,.067);
      } else {
        const narrow=i===1||i===3;
        const clear=w-(narrow?.862:.469);
        k.window(f,u,lo,hi,clear,screen,narrow?2:4,idx);
        if(level===0)sheet(frame,f,hi-.297,hi-.237,u-clear/2,u+clear/2,screen+.079);
        if(!narrow) {
          if(i!==2)for(const s of [-1,1]){
            const end=side(s);
            sheet(dark,end,lo-.041,hi+.046,-.42,.421,.063);
            sheet(glass,end,lo,hi,-.347,.384,.079,idx,0,idx+1,1);
            sheet(frame,end,lo+.593,lo+.649,-.361,.39,.116);
          }
          const h=lo+.505;
          box(frame,f,u,h,screen+.241,clear+.062,.045,.062);
          for(const s of [-1,1])frame.strut(f(u+s*(clear/2-.08),lo-.12,screen+.247),
            f(u+s*(clear/2-.08),h,screen+.247),.051);
        }
      }
      if(i!==1&&i!==3) {
        box(coping,f,u,y+.083,.523*extent,w+.077,.199,extent+.503);
        box(frame,f,u,y+.192,extent+.193,w+.126,.061,.193);
      }
    }
    for(const y of [third,levels[4],levels[6],cornerRoof-.061]){
      const d=extent+.284;
      box(coping,f,u,y-.097,d/2,w-.011,.184,d);
    }
  }
  box(coping,f,0,cornerTop-.132,.295,width+.135,.264,1.51);
}

export const huabinLongruiCorner:ShanghaiSite={
  key:cornerKey,ways:[cornerWay],
  build(lots,material){
    const k=avenueKit('Longrui Road corner residence',cornerCentre,lots,material);
    const plan=k.local(cornerRing);
    k.slab(k.clay,plan,-.231,cornerTop);
    curvedFront(k);
    sides(plan,(a,b,i,w)=>{
      if(i>=4&&i<12)return;
      const f=front(a,b);
      if(i===3||i===12) {
        streetWing(k,f,w,i===3);
      } else if(i===13) {
        // The west end is a mostly blank gable with a narrow end stack.
        box(k.stone,f,0,third*.5,.035,w-.091,third,.127);
        box(k.clay,f,w*.311,(third+cornerRoof)*.5,.268,3.157,cornerRoof-third,.615);
        for(const y of levels.slice(2))k.window(f,w*.311,y+.868,y+2.458,1.683,.617,2,i*3);
        for(const y of [third,levels[4],levels[6],cornerRoof]){
          box(k.coping,f,w*.311,y,.369,3.552,.202,.789);
        }
      } else {
        const n=Math.max(2,Math.round(w/3.826));
        for(let j=0;j<n;j++) {
          const u=w*((j+.5)/n-.5);
          for(let h=0;h<levels.length;h++) {
            const y=levels[h],slim=j===n-2;
            if(h===0 && i!==2 && j===1)k.entrance(f,u,.106,2.866,2.008,.073,i*5);
            else k.window(f,u,y+.823,y+2.543,slim?1.516:2.349,.061,slim?2:3,i*3+j);
          }
        }
      }
    });
    return k.flush();
  },
};
