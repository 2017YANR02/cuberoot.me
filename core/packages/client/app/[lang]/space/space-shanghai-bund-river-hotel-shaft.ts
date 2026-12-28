import type { Material } from 'three';
import { front, sides, wall, type Face, type Plan } from './space-shanghai-block';
import { attic, base, offset, pair, roomWidth, sampleRow, tier, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import { maxx } from './space-shanghai-bund-river-hotel-signs';

// Each pair of profile points describes a continuous mitred face. Negative
// rises form exposed cornice undersides, even through the little return.
export function moulding(k: RiverHotel, plan: Plan, path: [number, number, Material][]) {
  for (let i=1;i<path.length;i++) {
    const [from,low]=path[i-1], [to,high,mat]=path[i];
    wall(k.g,offset(plan,from),low,high,mat,offset(plan,to));
  }
}

function standardBay(k: RiverHotel, f: Face, x: number, w: number, index: number, side: number) {
  const {m,flat,lip,box}=k;
  const frontRow=side<4, narrow=side===2;
  let prev=base;
  for (let j=0;j<14;j++) {
    const floor=base+j*tier;
    const sill=floor+.577, head=floor+2.427, h=head-sill;
    const clear=side===3 && j===sampleRow && (index===1 || index===2);
    const occupied=(11*index+23*side+7*j+3*j*index+side*j)%23<9;
    const mat=clear?m.clear:occupied?m.lit:m.night;
    const casing=frontRow?m.stone:m.rust;
    lip(f,w,sill-prev,.376,[x,(prev+sill)/2,0],casing,'sill');
    prev=head;
    // Unit UVs on every individual pane keep the existing blind parallax.
    flat(f,w+.018,h+.021,[x,(sill+head)/2,-.217],mat);
    if (clear) {
      for (const d of pair) box(f,[.088,h+.051,.213],[x+d*(w-.068)/2,sill+h/2,-.191],m.iron);
      for (const y of [sill,sill+.321,head-.019]) box(f,[w,.071,.167],[x,y,-.157],m.iron);
      box(f,[w+.014,.071,.47],[x,sill-.002,-.215],m.nero);
    } else {
      for (const d of pair) flat(f,.059,h,[x+d*(w-.056)/2,sill+h/2,-.199],m.iron);
      flat(f,w,.061,[x,sill+.213,-.184],m.iron);
    }
    if (frontRow) {
      lip(f,w+.012,.143,.133,[x,head-.064,-.043],m.iron,'sill');
      flat(f,w,.032,[x,head-.028,-.032],m.zinc);
      lip(f,w+.426,.134,.238,[x,sill-.044,.192],m.trim);
      if (!narrow) lip(f,w+.214,.095,.126,[x,sill-.157,.102],m.rust,'sill');
    } else {
      flat(f,w,.084,[x,head-.039,-.184],m.iron);
      lip(f,w+.248,.115,.176,[x,sill-.043,.129],m.trim,'sill');
    }
  }
  lip(f,w,attic-prev,.364,[x,(attic+prev)/2,0],side<4?m.stone:m.rust,'sill');
}

function atticBay(k: RiverHotel,f: Face,x: number,w: number,i: number) {
  const {m,flat,lip}=k, bottom=attic+.383,top=66.04;
  for (let j=0;j<2;j++) {
    const y=bottom+j*(top-bottom)/2;
    flat(f,w+.035,(top-bottom)/2,[x,y+(top-bottom)/4,-.219],(i+3*j)%5===2?m.lit:m.night);
    lip(f,w,.297,.166,[x,y+.133,-.069],m.iron,'sill');
    flat(f,w,.053,[x,y+.841,-.128],m.iron);
  }
  for(const s of pair) lip(f,.098,top-bottom,.186,[x+s*(w-.091)/2,(top+bottom)/2,-.077],m.iron,'pier');
  lip(f,w,.19,.31,[x,top-.082,.021],m.trim,'sill');
}

function flutes(k: RiverHotel,f: Face,x: number,w: number) {
  const {m,lip,flat}=k;
  const span=Math.min(w-.09,1.47);
  lip(f,span,5.69,.176,[x,63.03,.155],m.pier,'pier');
  for (const d of pair) lip(f,.091,5.612,.054,[x+d*(span/2-.13),63.09,.202],m.trim,'pier');
  for(let i=-2;i<=2;i++) flat(f,.032,5.41,[x+i*span*.127,63.02,.168],m.rust);
  lip(f,span+.07,.162,.243,[x,60.318,.231],m.trim);
  lip(f,span+.135,.19,.249,[x,65.721,.236],m.trim);
  for (const d of pair) lip(f,.284,.333,.081,[x+d*span*.235,65.412,.225],m.trim);
}

export function shaft(k: RiverHotel) {
  const {g,upper,lip,m}=k;
  // Nine Jinling bays, two chamfer lights, a slit and four river bays.
  const bays=[9,2,1,4,3,2,0,2,1,4,6];
  sides(upper,(a,b,side,span)=>{
    const f=front(a,b), n=bays[side], pitch=side===0?3.46:span/Math.max(1,n);
    const w=side===2?.77:side<4?roomWidth:1.45;
    const pier=(left:number,right:number)=>{
      const x=(left+right)/2,width=right-left;
      if(width<.001) return;
      lip(f,width,attic-base,.382,[x,(attic+base)/2,0],side<4?m.stone:m.rust,'pier');
      lip(f,width,66.192-attic,.41,[x,(attic+66.192)/2,0],m.stone,'pier');
      if (side<4 && width>.88 && side!==2) flutes(k,f,x,width);
    };
    let prev=-span/2;
    for(let i=0;i<n;i++) {
      const x=(i-(n-1)/2)*pitch;
      pier(prev,x-w/2);
      standardBay(k,f,x,w,i,side);
      atticBay(k,f,x,w,i);
      prev=x+w/2;
    }
    pier(prev,span/2);
    if (side===3) {
      for (const y of [61.271,62.69,63.873]) lip(f,10.48,.077,.374,[0,y,.36],m.iron);
      maxx(k,f,[0,62.519,.359],9.843);
    }
    // Individual corbels and a recessed shadow slot at the top of the
    // giant order. Vary spacing on the inner returns to close each corner.
    const count=Math.max(1,Math.round(span/(side<4?.407:.61)));
    for (let i=0;i<count;i++) {
      const x=span*((i+.5)/count-.5);
      lip(f,.192,.493,.543,[x,66.332,.519],m.trim);
      if (side<4) lip(f,.226,.143,.646,[x,66.519,.634],m.pier);
    }
  });
  moulding(k,upper,[
    [0,attic-.106,m.stone],[.122,attic-.106,m.trim],[.15,attic+.031,m.trim],
    [.301,attic+.108,m.rust],[.307,attic+.258,m.trim],[.102,attic+.296,m.trim],
    [.102,attic+.363,m.pier],[-.255,attic+.414,m.trim],
  ]);
  moulding(k,upper,[
    [-.24,65.873,m.trim],[.218,65.94,m.trim],[.278,66.047,m.rust],
    [.13,66.089,m.trim],[.134,66.56,m.zinc],[.71,66.591,m.trim],[.796,66.683,m.pier],
    [.819,66.718,m.edge],[1.15,66.964,m.trim],[1.284,67.09,m.pier],
    [1.39,67.126,m.trim],[1.402,67.31,m.trim],[1.417,67.354,m.zinc],[.034,67.442,m.zinc],
  ]);
  g.extrude({points:upper},67.398,.195,m.zinc);
}

