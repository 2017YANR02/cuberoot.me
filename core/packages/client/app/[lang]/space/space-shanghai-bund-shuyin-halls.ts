import { RIGHT, type Courtyard, type CourtFrame } from './space-shanghai-bund-shuyin-kit';
import { bracket, fret, lantern, lights, post, roof, sides } from './space-shanghai-bund-shuyin-timber';
import { ceremonialGate, diamond, fireDoors, laneGate, titleBoard } from './space-shanghai-bund-shuyin-carving';
import { armchair, table, tea } from './space-shanghai-bund-shuyin-study';

function coping(f:CourtFrame,w:number,h:number,d:number) {
  const {m,box}=f;
  box(m.sill,0,h-.279,0,w+.024,.141,d+.104);
  box(m.dark,0,h-.149,0,w+.084,.11,d+.177);
  box(m.tile,0,h-.041,0,w+.126,.093,d+.242);
}

export function precinct(k:Courtyard) {
  const { frame, footprint, m }=k;
  k.floor(footprint,0,.21,m.walk);
  const {slab}=frame();
  const [a,b,c,d,e,h,j,p]=footprint;
  const boundary=(l:number[],r:number[],top:number)=>{
    const dx=r[0]-l[0],dz=r[1]-l[1],w=Math.hypot(dx,dz);
    const f=frame((l[0]+r[0])/2,(l[1]+r[1])/2,Math.atan2(dz,dx));
    const mid=f.sub(0,.189);
    mid.box(m.lime,0,(top+.116)/2,0,w+.026,top-.239,.333);
    mid.box(m.brick,0,.657,0,w+.04,.936,.372);
    coping(mid,w,top,.319);
  };
  boundary([26.478,a[1]-.289],b,4.62);
  boundary(b,c,4.717);
  boundary(c,d,4.883);
  boundary(d,e,4.417);
  boundary(e,[14.873,e[1]],4.104);
  boundary([12.431,e[1]],h,4.104);
  boundary(j,p,3.978);
  boundary(p,[0,33.68],4.324);
  const street=frame((j[0]+h[0])/2,(j[1]+h[1])/2,Math.atan2(h[1]-j[1],h[0]-j[0]));
  street.slab(m.walk,-3.03,3.03,0,.208,-.012,3.996);
  laneGate(street);
  const south=frame(13.65,50.51);
  fireDoors(south,2.31,2.96);
  south.box(m.lime,0,3.561,0,2.989,.898,.369);
  coping(south,2.678,4.13,.4);
  south.slab(m.walk,-1.605,1.605,0,.207,.221,2.394);

  // The fire enclosure stands above all the roofs. Its highest coping is
  // twelve metres over the courtyard. The historic two-chi section is
  // represented as a 0.64 m core. Openings continue through its full depth.
  const high=12.21;
  slab(m.lime,.077,.717,.168,11.943,.19,33.82);
  slab(m.lime,25.901,26.541,.168,11.937,.235,33.825);
  slab(m.lime,.706,25.919,.167,11.94,.11,.75);
  for(const x of [.397,26.221]) {
    const edge=frame(x,17.018,RIGHT);
    coping(edge,33.71,high,.639);
    edge.box(m.brick,0,.756,0,33.644,1.128,.672);
  }
  coping(frame(13.31,.431),26.2,high-.013,.64);
  for(const [x0,x1] of [[.682,11.839],[14.161,25.94]]) {
    slab(m.lime,x0,x1,.165,11.946,33.18,33.82);
    slab(m.brick,x0,x1,.193,1.344,33.169,33.847);
  }
  slab(m.lime,11.786,14.212,3.018,11.969,33.18,33.82);
  coping(frame(13.32,33.5),26.027,high,.64);
  // The carved title faces into the residential court. The plain rear of
  // the threshold faces the reception hall (Wenhui, 27 April 2023).
  ceremonialGate(frame(13,33.157,Math.PI));
  frame().box(m.sill,13,3.113,33.836,3.013,.243,.189);
  for(const dir of sides)frame().box(m.sill,13+dir*1.273,1.641,33.817,.227,2.913,.202);
  diamond(frame(-6.05,37.548,-.083),1.933);

  // Gate bay from the lane and the low south court between the screen
  // wall and the hall. The OSM street surface remains untouched.
  const porch=street.sub(0,-3.082);
  roof(porch,5.015,5.162,3.661,1.185,{rolls:.33});
  for(const s of sides) {
    post(porch,s*2.061,-2.083,.21,3.545);
    porch.box(m.frame,s*2.061,3.421,.185,.191,.198,4.737);
  }
  porch.box(m.frame,0,3.543,-2.083,4.836,.175,.227);
  frame().box(m.sill,-6.858,.234,44.124,11.102,.066,1.736);
  frame().box(m.sill,13.65,.238,47.936,2.445,.069,5.027);
}

// Three forward halls, each with its own street-facing eave line. The
// seven longitudinal purlins can be counted from the main hall floor.
function mainHall(k:Courtyard) {
  const f=k.frame(13.65,40.143),{m,slab,box,beam}=f;
  slab(m.floor,-7.417,7.417,.199,.38,-5.518,5.513);
  roof(f,15.105,11.582,5.38,2.936,{gable:true,rafters:true,rolls:.235});
  const height=(v:number)=>5.38+2.936*(v<.57?1-v*.71/.57:.29*(1-v)/.43);
  for(let i=-3;i<=3;i++){
    const z=i*1.718;
    box(m.frame,0,height(Math.abs(z)/5.791)-.387,z,14.969,.273,.236);
  }
  for(const x of [-6.962,-4.993,-2.025,2.025,4.993,6.962]) {
    for(const dir of sides) post(f,x,dir*5.132,.38,5.42,.152);
    box(m.frame,x,4.857,0,.244,.331,10.59);
    if(Math.abs(x)>6)continue;
    for(let j=1;j<=2;j++) {
      const z=(3-j)*1.718;
      const bottom=j===1?4.972:5.754;
      const top=j===1?5.774:6.712;
      box(m.strip,x,top-.147,0,.214,.28,z*2+.24);
      for(const dir of sides)box(m.frame,x,(top+bottom)/2,dir*z,.209,top-bottom+.078,.203);
    }
    box(m.frame,x,7.277,0,.186,1.26,.192);
    for(const dir of sides)beam(m.wood,[x,6.67,dir*1.454],[x,7.296,0],.148);
    beam(m.frame,[x,5.174,-5.61],[x,5.922,-3.317],.129);
    beam(m.frame,[x,5.174,5.61],[x,5.922,3.317],.129);
  }
  for(const dir of sides){
    const front=f.sub(0,dir*5.154,dir>0?0:Math.PI);
    front.box(m.frame,0,4.479,0,14.624,.245,.251);
    for(const x of [-5,-2.035,2.035,5]) bracket(front,x,4.417,-Math.sign(x),.932);
    for(const side of sides) {
      const bay=front.sub(side*4.639,0);
      lights(bay,4.925,1.41,4.343,8);
      bay.box(m.lime,0,.912,0,4.934,1.059,.136);
      bay.box(m.strip,0,1.419,0,4.956,.137,.198);
    }
    const end=f.sub(dir*7.358,0,-dir*RIGHT);
    for(const side of sides)end.box(m.lime,side*3.255,2.733,0,4.252,4.755,.226);
    end.box(m.lime,0,4.051,0,2.282,2.108,.244);
    end.box(m.frame,0,2.961,0,2.56,.175,.303);
    for(const s of sides) end.box(m.strip,s*1.141,1.678,0,.133,2.662,.284);
  }
  // Occupy the side bays only. The centre remains a through passage from
  // the southern stone gate to the right-to-left inscription.
  for(const dir of sides) {
    const setting=f.sub(dir*4.719,1.988,-dir*RIGHT);
    table(setting,.38,1.133,.633);
    for(const s of sides)armchair(setting.sub(s*1.127,0),.38);
    tea(setting,.38+.836);
  }
  box(m.frame,0,4.78,-1.755,10.053,.158,.163);
  titleBoard(f.sub(0,-4.974),3.965);
  lantern(f,0,3.625,-1.755,4.793,.308);
}

function flankingHall(f:CourtFrame,w:number,d:number,flower:boolean){
  const {m,slab,box}=f;
  const rise=flower?1.964:1.665, y=flower?4.352:3.907;
  slab(m.floor,-w/2,w/2,.195,.38,-d/2,d/2);
  roof(f,w+.356,d+.701,y,rise,{gable:true,rolls:.31});
  for(const side of sides){
    const z=side*(d/2-.142);
    box(m.frame,0,y-.248,z,w,.226,.214);
    box(m.frame,0,y-.422,z,w-.127,.117,.178);
    for(const x of [-w*.471,-w*.166,w*.166,w*.471])post(f,x,z,.38,y-.206,.134);
    const wall=f.sub(side*(w/2-.094),0,-side*RIGHT);
    wall.box(m.frame,0,y-.232,0,d,.214,.223);
    for(const dir of sides) {
      const depth=d/2-1.114;
      wall.box(m.lime,dir*(1.114+depth/2),(y+.15)/2,0,depth,y-.562,.196);
    }
    lights(wall,2.216,3.064,y-.303,3);
    wall.box(m.strip,0,3.071,0,2.455,.138,.246);
    if(flower) {
      const bay=f.sub(side*w*.321,d/2-.129);
      for(let j=-1;j<=1;j++)fret(bay.sub(j*.857,0),.846,.38,3.761);
    }
  }
  for(const x of [-w*.166,w*.166]){
    box(m.frame,x,y-.291,0,.235,.238,d);
    box(m.strip,x,y+rise/2-.203,0,.158,rise+.2,.164);
  }
  box(m.frame,0,y+rise-.275,0,w,.208,.214);
  if(flower) {
    table(f,.38,1.831,.711);
    tea(f,.38+.836);
    for(const s of sides)armchair(f.sub(s*1.534,0,s*RIGHT),.38);
  } else {
    for(const dir of sides) {
      box(m.frame,dir*w*.337,1.076,-d*.481,w*.277,1.379,.089);
      lights(f.sub(dir*w*.337,-d*.481),w*.28,1.752,y-.391,4);
    }
  }
}

export function southernHalls(k:Courtyard) {
  mainHall(k);
  flankingHall(k.frame(.172,42.628),8.127,8.129,false);
  flankingHall(k.frame(28.811,41.216),12.056,9.418,true);
}
