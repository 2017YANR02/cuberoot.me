import { block, front, localFace, sides, type Face } from './space-shanghai-block';
import { box } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { botanySlab } from './space-shanghai-huabin-botany-grade';
import { westBay, westWings, wingsGrade, wingsLawn, type WestWing } from './space-shanghai-huabin-botany-wings-plan';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Plot } from './space-xuhui-plot';

function finishes({g,finish,plot}: ReturnType<typeof block> & {plot:Plot}) {
  return {
    warm:new Members(g,exteriorFinish(finish('Warm render',0xd3caba,.053,.831,.048),'dash')),
    stone:new Members(g,plot.surface('Stone base','concrete',0x9d9991,.064,.866,.041)),
    trim:new Members(g,finish('Ivory trim',0xf2f2ee,.098,.728,.054)),
    cap:new Members(g,finish('Light roofing',0xd8d9d6,.154,.716,.047)),
    recess:new Members(g,finish('Recesses',0x766f67,.084,.758,.024)),
    iron:new Members(g,finish('Metal shade',0x455058,.262,.744,.028)),
    light:new Members(g,finish('Recessed diffusers',0xffe2b8,.043,.414,1.278)),
    rail:new Members(g,finish('Silver rails',0xb7c1c3,.341,.316,.043)),
    rose:new Members(g,exteriorFinish(finish('Dull red roof',0xb05c54,.192,.782,.039),'aluminium')),
    glass:new Members(g,curtain(finish('Residential glazing',0x78929a,.281,.304,.002),'apartment')),
    frost:new Members(g,curtain(finish('Muted glazing',0x99afb3,.264,.32,.001),'laminate')),
  };
}
type Trim=ReturnType<typeof finishes>;
const groundFloor=3.284;

// A continuous slab turns up at the balcony. Giving it a real top and
// soffit leaves the sash in shadow in oblique views down the river.
function ribbon(m:Trim,f:Face,width:number,level:number,depth:number,front:number) {
  const x=width/2,y=level-.11,r=front-.046;
  m.recess.quad(f(-x,y,depth),f(x,y,depth),f(x,y,front),f(-x,y,front));
  sheet(m.trim,f,y,y+.298,-x,x,front);
  sheet(m.cap,f,y+.298,y+.883,-x,x,r);
  sheet(m.trim,f,y+.883,y+1.063,-x,x,front);
  const edge=y+.298,cap=y+.883,top=y+1.063;
  m.trim.quad(f(-x,edge,front),f(x,edge,front),f(x,edge,r),f(-x,edge,r));
  m.recess.quad(f(-x,cap,r),f(x,cap,r),f(x,cap,front),f(-x,cap,front));
  m.warm.quad(f(-x,top,front),f(x,top,front),f(x,top,r-.111),f(-x,top,r-.111));
  m.cap.quad(f(-x,y,r-.111),f(-x,top,r-.111),f(x,top,r-.111),f(x,y,r-.111));
  m.cap.quad(f(-x,y+.12,r-.111),f(x,y+.12,r-.111),f(x,y+.12,depth),f(-x,y+.12,depth));
}

// Broader pale ends flank the narrow windows, then the side balconies
// turn the corner at the back of each block. The opposite side mirrors it.
function endBays(m:Trim,f:Face,width:number,height:number,n:number,flip:number,seed:number) {
  const base=groundFloor,pitch=(height-base)/(n-1);
  const x=width/2,window=-width*.209,edge=x-width*.322;
  const wall=(a:number,b:number,depth:number)=>{
    const left=Math.min(a*flip,b*flip),right=Math.max(a*flip,b*flip);
    sheet(m.trim,f,base,height,left,right,0);
    sheet(m.stone,f,-.173,base,left,right,0);
    for(const side of [-1,1]) {
      const u=side<0?left:right,r=side<0?0:depth;
      m.recess.quad(f(u,-.167,r),f(u,height,r),f(u,height,depth-r),f(u,-.167,depth-r));
    }
  };
  wall(-x,window-.496,-.284);
  wall(window+.496,edge,-.871);
  const u=flip*window;
  sheet(m.glass,f,.083,height,u-.496,u+.496,-.218,seed,0,seed+1,n);
  const balcony=(x+edge)/2*flip, length=x-edge;
  const bend:Face=(v,y,d=0)=>f(v+balcony,y,d);
  sheet(m.frost,bend,.091,height,-length/2,length/2,-.806,seed+1,0,seed+4,n);
  box(bend,m.trim,flip*(length/2-.109),height/2,-.367,.218,height,.861);
  sheet(m.stone,f,-.165,base-1.86,u-.496,u+.496,0);
  sheet(m.stone,f,base-.42,base,u-.496,u+.496,0);
  sheet(m.stone,bend,-.165,.839,-length/2,length/2,-.033);
  for(let k=1;k<n;k++) {
    const y=base+(k-1)*pitch;
    sheet(m.trim,f,y-(k===1?0:.391),y+.942,u-.496,u+.496,0);
    sheet(m.rail,f,y+.931,y+1.001,u-.55,u+.55,.036);
    ribbon(m,bend,length,y,-.808,.113);
  }
  sheet(m.trim,f,height-.392,height,u-.496,u+.496,0);
}

function streetFloor(m:Trim,f:Face,width:number,n:number,id:number,entry:boolean) {
  const h=groundFloor, bay=width/n, half=width/2;
  const count=2*Math.floor(n/4)+1,step=width/count;
  const opening=entry?1.195:0;
  sheet(m.stone,f,-.188,.328,-half,-opening,-.021);
  sheet(m.stone,f,-.188,.328,opening,half,-.021);
  sheet(m.glass,f,.304,h,-half,half,-.646,id,0,id+2*n,1);
  for(let i=0;i<=count;i++) {
    const x=(i-count/2)*(step-.384/count);
    box(f,m.stone,x,1.519,-.326,.407,3.314,.774);
    sheet(m.trim,f,.198,2.823,x-.156,x+.156,.091);
    box(f,m.recess,x,.151,-.139,.451,.212,.525);
    if(i<count) {
      const u=(i+.5-count/2)*(step-.384/count);
      const door=entry && Math.abs(u)<step*.5;
      if(!door) {
        sheet(m.stone,f,.308,.93,u-step/2,u+step/2,-.078);
        box(f,m.trim,u,.962,-.347,step-.333,.092,.681);
        sheet(m.iron,f,.921,2.492,u-.044,u+.044,-.58);
      }
      sheet(m.iron,f,2.42,2.545,u-step/2,u+step/2,-.588);
      for(const dir of [-1,1]) {
        const xx=u+dir*step*.247;
        sheet(m.rail,f,.434,2.824,xx-.021,xx+.021,-.577);
      }
    }
  }
  box(f,m.recess,0,2.914,-.271,width+.091,.213,.794);
  if(!entry)return;
  // Projecting lintel and two small side lights seen from the footpath.
  const a=bay*1.27;
  box(f,m.trim,0,2.938,.816,a*2+.402,.221,1.825);
  box(f,m.iron,0,2.794,.823,a*2+.25,.082,1.758);
  box(f,m.light,0,2.747,.694,a,.032,.14);
  box(f,m.rail,0,2.977,1.739,2*a+.402,.048,.037);
  for(const side of [-1,1]) {
    box(f,m.iron,side*1.196,1.332,-.388,.087,2.592,.326);
    box(f,m.stone,side*a,1.351,-.212,.415,2.786,.931);
    box(f,m.light,side*a,1.991,.268,.157,.522,.059);
    box(f,m.rail,side*.108,1.392,-.399,.042,.662,.064);
    for(const y of [1.105,1.661])box(f,m.rail,side*.108,y,-.51,.04,.064,.219);
  }
  sheet(m.frost,f,.021,2.445,-1.194,1.194,-.581,id+3,0,id+5,1);
  box(f,m.rail,0,.113,-.226,2.374,.124,.624);
  box(f,m.rail,0,1.235,-.539,.07,2.309,.096);
  box(f,m.recess,0,2.459,-.418,2.479,.116,.382);
}

function longBays(m:Trim,f:Face,width:number,height:number,n:number,south:boolean,seed:number) {
  const count=Math.round(width/westBay),base=groundFloor,pitch=(height-base)/(n-1);
  const x=width/2, inset=south?-.871:-.544;
  streetFloor(m,f,width,count,seed+113,!south);
  for(let i=0;i<count;i++) {
    const start=i*westBay-x, end=start+westBay;
    const core=!south&&(i%7===2||i%7===3);
    const depth=core?-.09:inset;
    const pane=core||i%7===1||i%9===5?m.frost:m.glass;
    const st=seed+i*3;
    sheet(pane,f,base,height,start,end,depth,st,1,st+(core?1:2),n);
    const pier=core?.676:i%4===0?.324:.187;
    const face=core?.022:i%2===0?-.062:depth+.198;
    box(f,core?m.recess:m.trim,start+pier/2,(height+base)/2,(depth+face)/2,pier,height-base,face-depth+.041);
    sheet(m.rail,f,base,height,start+1.308,start+1.361,depth+.046);
    if(south) {
      for(let k=1;k<n;k++) {
        const y=base+(k-1)*pitch;
        if(i%6===2) {
          // Vertical louvre stacks punctuate the otherwise continuous
          // balcony fronts. The scale and spacing are approximate.
          const a=start+.236,b=a+.74;
          sheet(m.iron,f,y+.948,y+2.33,a,b,-.298);
          for(let j=0;j<4;j++)sheet(m.rail,f,y+1.078+j*.316,y+1.157+j*.316,a,b,-.261);
        } else if ((i*41+k*11+seed)%13===3) {
          const a=end-.97,b=end-.083,lo=y+1.112,hi=y+2.218;
          m.frost.quad(f(b,lo,-.55),f(b,hi,-.801),f(a,hi,-.801),f(a,lo,-.55),st+1,k,st+2,k+1);
          sheet(m.rail,f,lo-.041,lo+.029,a-.027,b+.027,-.537);
          m.iron.quad(f(a,lo,-.551),f(a,hi,-.798),f(a,hi,depth),f(a,lo,depth));
        }
      }
    }
    if(core)box(f,m.trim,end-.11,(height+base)/2,-.018,.239,height-base,.245);
  }
  for(const s of [-1,1])box(f,m.trim,s*(x-.144),(height+base)/2,inset/2,.288,height-base,.11-inset);
  for(let i=1;i<n;i++) {
    const y=base+(i-1)*pitch;
    if(south) {
      ribbon(m,f,width+.038,y,inset-.006,.122);
      sheet(m.iron,f,y+2.219,y+2.293,-x,x,inset+.049);
    } else {
      sheet(m.warm,f,y-.112,y+.916,-x,x,.117);
      sheet(m.trim,f,y+.911,y+1.057,-x,x,.154);
      m.recess.quad(f(-x,y-.112,inset),f(x,y-.112,inset),f(x,y-.112,.119),f(-x,y-.112,.119));
    }
  }
}

function tower(m:Trim,b:WestWing,id:number) {
  const {x,z,w,d,height,points,floors}=b;
  const face=localFace(x,z,0),top=height-2.396;
  box(face,m.recess,0,(top-.171)/2,0,w-1.932,top+.171,d-1.932);
  sides(points,(a,q,j,len)=>{
    const f=front(a,q),seed=id*397+j*68;
    if(j%2===0)longBays(m,f,len,top,floors,j===2,seed);
    else endBays(m,f,len,top,floors,j===1?1:-1,seed);
    box(f,m.trim,0,top-.055,.064,len+.212,.624,.206);
    box(f,m.cap,0,top+.248,.083,len+.26,.085,.239);
    box(f,m.trim,0,3.123,.071,len+.234,.203,.335);
  });
  box(face,m.cap,0,top-.086,0,w+.081,.232,d+.093);
  // Short pairs of service enclosures along the level parapets, visible
  // in the oblique photograph. Keep a clear strip around the perimeter.
  for(const dir of [-1,1]) {
    const u=dir*w*.224;
    box(face,m.cap,u,top+1.144,-.26,5.273,2.288,4.08);
    box(face,m.trim,u,height-.068,-.26,5.471,.136,4.29);
    box(face,m.warm,u-dir*3.69,top+.748,-.536,2.062,1.462,3.055);
    box(face,m.iron,u,top+1.467,1.797,3.866,.536,.051);
    for(let k=0;k<4;k++)box(face,m.rail,u,top+1.284+k*.123,1.835,3.873,.044,.067);
  }
}

// The shorter buildings along Luocheng Road do not have the balcony runs.
function offices(m:Trim,b:WestWing,id:number) {
  const {x,z,w,d,height,points,floors}=b;
  const at=localFace(x,z,0),top=height-.592,h=top/floors;
  box(at,m.recess,0,(top-.192)/2,0,w-.841,top+.192,d-.841);
  sides(points,(a,q,j,len)=>{
    const f=front(a,q);
    const count=Math.max(1,Math.round((len-1.28)/3.95)),bay=(len-1.28)/count;
    sheet(m.frost,f,.082,top,-len/2,len/2,-.317,13*id+j*57,0,13*id+j*57+count*2,floors);
    for(let k=0;k<=count;k++) {
      const u=(k-count/2)*bay;
      box(f,m.warm,u,top/2,-.164,k===0||k===count?1.288:.546,top,.346);
    }
    for(let i=0;i<floors;i++) {
      const y=i*h,lo=i===0?-.167:y-.381;
      sheet(i?m.warm:m.stone,f,lo,y+.921,-len/2,len/2,.028);
      box(f,m.trim,0,y+.932,.037,len+.076,.139,.15);
    }
    box(f,m.trim,0,top-.053,.049,len+.29,.452,.258);
  });
  box(at,m.cap,0,top+.197,0,w+.364,.147,d+.364);
  for(const side of [-1,1]) {
    box(at,m.trim,0,top+.426,side*(d/2+.038),w+.268,.33,.15);
    box(at,m.trim,side*(w/2+.038),top+.426,0,.15,.33,d+.268);
  }
}

function sheds(m:Trim,b:WestWing) {
  const {kind,x,z,w,d,height}=b;
  const f=localFace(x,z,0),eave=height-1.22, panel=kind==='rose'?m.rose:m.trim;
  box(f,m.warm,0,(eave-.18)/2,0,w,eave+.18,d);
  for(const sign of [-1,1]) {
    const lo=sign<0?-d/2-.297:0,hi=lo+d/2+.297;
    const end=(u:number,v:number)=>f(u,Math.abs(v)>.1?eave:height,v);
    panel.quad(end(-w/2-.31,lo),end(-w/2-.31,hi),end(w/2+.31,hi),end(w/2+.31,lo));
    const u=sign*w/2;
    m.warm.triangle(f(u,eave,sign*d/2),f(u,height,0),f(u,eave,-sign*d/2));
    box(f,m.iron,0,eave-.067,sign*(d/2+.216),w+.638,.166,.203);
    const side=localFace(x,z+sign*d/2,sign<0?Math.PI:0);
    sheet(m.frost,side,1.151,eave-.718,-w/2+.53,w/2-.53,.028,0,0,9,2);
  }
  box(f,panel,0,height,0,w+.719,.128,.193);
}

export function westApartments(s:ReturnType<typeof block>&{plot:Plot}) {
  const m=finishes(s);
  const lawn=s.plot.surface('River lawn','turf',0x76894f,.004,.923,.018);
  botanySlab(s.g,wingsLawn,.65+wingsGrade,lawn);
  for(const [i,body] of westWings.bodies.entries()) {
    if (body.kind==='slab') tower(m,body,i);
    else if (body.floors>1) offices(m,body,i);
    else sheds(m,body);
  }
  for (const batch of Object.values(m)) batch.flush();
}
