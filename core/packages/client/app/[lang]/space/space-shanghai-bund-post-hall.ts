import { front, length, type Plan, type Point } from './space-shanghai-block';
import { flat, offices, signs, trading, turn, type PostOffice } from './space-shanghai-bund-post-kit';

const centre=-9.769;
const east=-8.38;
const west=-76.921;
const height=offices-trading-.287;
const mid=(east+west)/2;

function mosaic(k: PostOffice) {
  const {m,inlay}=k;
  const strip=(x: number,z: number,w: number,d: number,y=trading+.008) =>
    inlay([[x,z],[x+w,z],[x+w,z+d],[x,z+d]],y,m.nero);
  // A tessellated aisle with black diamond flowers and a meander turned
  // across each end. The broken ends let the cross-aisle meet the windows.
  for (const s of signs) {
    strip(-74.513,centre+s*2.297,63.578,.078);
    strip(-74.514,centre+s*1.847,63.58,.037);
    strip(-74.512,centre+s*2.162,63.58,.03);
    for(let i=0;i<79;i++) {
      const x=-74.41+i*.8,z=centre+s*2.031;
      const key:Plan=[[0,0],[.313,0],[.313,.072],[.121,.072],[.121,.125],[.388,.125],
        [.388,-.067],[.797,-.067],[.797,0],[.451,0],[.451,.181],[.061,.181],[.061,0]];
      inlay(key.map(([a,b])=>[x+a,z+s*(b-.077)]),trading+.009,m.nero);
    }
  }
  for (const x of [-74.55,-74.34,-46.84,-46.652,-41.142,-40.94,-11.253,-11.03])
    strip(x,centre-2.426,.076,4.877,trading+.012);
  for(let n=0;n<77;n++) for(let j=-2;j<=2;j++) {
    const x=-73.96+n*.818,z=centre+j*.761;
    const r=(j%2===0&&n%3===0)?.102:.049;
    if(r>.09) {
      const flower:Plan=Array.from({length:8},(_,i)=>{
        const a=i*Math.PI/4;
        return [x+(i%2?r:.046)*Math.cos(a),z+(i%2?r:.046)*Math.sin(a)];
      });
      inlay(flower,trading+.006,m.nero);
    } else inlay([[x-r,z],[x,z-r],[x+r,z],[x,z+r]],trading+.006,m.nero);
  }
}

function counters(k: PostOffice) {
  const {box,m,disc,sheet,relief,print}=k;
  for(const s of signs) {
    const z=centre-3.123*s;
    for(const [start,end] of [[-73.168,-46.947],[-40.802,-12.602]]) {
      const left=start< -60;
      // Each desk bends away from the centre at the end facing the public.
      const a:Point=[end,z-s*(left?0:.539)], b:Point=[start,z-s*(left?.539:0)];
      const f=s===1?front(a,b):front(b,a);
      const w=length(a,b),n=7,pitch=w/n;
      box(f,0,trading+.507,-.157,w,1.018,.814,m.nero);
      box(f,0,trading+1.074,-.184,w+.094,.128,.969,m.teak);
      box(f,0,trading+1.136,-.145,w+.083,.071,.952,m.nero);
      box(f,0,trading+2.277,-.171,w+.083,.111,.188,m.teak);
      box(f,0,trading+2.322,-.171,w+.097,.076,.229,m.nero);
      for(let j=0;j<=n;j++) {
        const x=(j-n/2)*pitch;
        box(f,x,trading+1.672,-.171,.14,1.204,.178,m.nero);
        if (j===n) continue;
        const u=x+pitch/2;
        sheet(f,u,trading+.544,.258,pitch-.076,.764,m.marble);
        sheet(f,u,trading+.552,.261,.081,.83,m.nero);
        for(const hand of signs) {
          box(f,u+hand*.541,trading+1.677,-.172,.077,1.163,.154,m.nero);
          box(f,u+hand*(pitch/4+.238),trading+1.759,-.13,pitch/2-.52,.051,.092,m.brass);
          // Dark iron pickets, a central ornament and the ear of wheat.
          for(let l=0;l<5;l++) {
            const dx=.687+l*(pitch/2-.872)/4;
            sheet(f,u+hand*dx,trading+1.708,-.087,.044,1.091,m.nero);
          }
          const leaf=u+hand*(pitch/4+.261);
          disc(f,leaf,trading+1.755,-.077,.108,0,m.brass,8);
          disc(f,leaf,trading+1.755,-.072,.074,0,m.nero,8);
          for(const d of signs) relief(f,[[leaf,trading+1.839],[leaf+d*.093,trading+2.06],
            [leaf+d*.041,trading+2.016]],-.057,0,m.brass);
        }
        if(!left) {
          const number=s>0?n-j:n+j+1;
          box(f,u,trading+2.059,-.145,1.023,.321,.113,m.post);
          print(f,String(number),[u-.284,trading+2.064,-.084],number>9?.23:.139,.218,m.gilding);
          sheet(f,u+.147,trading+2.107,-.081,.517,.04,m.ochre);
          sheet(f,u+.107,trading+2.018,-.081,.437,.025,m.ochre);
        }
        if(j%2===0) {
          // Workstations, recessed behind the actual opening in the grille.
          box(f,u,trading+1.069,-1.416,1.854,.107,.956,m.teak);
          box(f,u,trading+.512,-1.476,1.258,1.024,.42,m.teak);
          box(f,u,trading+1.38,-1.25,.487,.326,.096,m.ink);
          box(f,u,trading+1.178,-1.216,.051,.191,.12,m.metal);
          box(f,u+.312,trading+1.201,.142,.257,.064,.177,m.post);
        }
      }
    }
  }
}

function coffers(k: PostOffice) {
  const {g,box,m,lathe,lamps}=k;
  const pitch=6.231;
  for(const s of signs) {
    const z=centre+s*3.871;
    box(flat,mid,10.941,z,68.687,.61,.661,m.white);
    box(flat,mid,10.653,z,68.704,.109,.855,m.marble);
    box(flat,mid,11.124,centre+s*2.561,68.75,.314,.236,m.white);
    for(let i=0;i<11;i++) {
      const x=mid+(i-5)*pitch;
      g.box([.541,height,.541],[x,trading+height/2,z],m.white);
      g.box([.787,.18,.787],[x,10.492,z],m.marble);
      g.box([1.034,.129,.926],[x,10.602,z],m.white);
      if(s<0) {
        box(flat,x,10.994,centre,.497,.596,17.18,m.white);
        box(flat,x,10.708,centre,.613,.1,17.175,m.marble);
      }
      box(flat,x+pitch*.406,10.97,centre+s*2.356,4.706,.061,.079,m.lamp);
    }
  }
  for(let i=0;i<10;i++) {
    const x=mid+(i-4.5)*pitch;
    lathe([x,0,centre],[[.081,9.81],[.094,10.066],[.452,10.146],[.443,10.207],
      [.126,10.266],[.044,10.457],[.035,11.134],[.211,11.245],[.211,11.327]],m.brass,9);
    lathe([x,0,centre],[[.067,9.766],[.253,9.888],[.409,10.092],[.402,10.178]],m.lamp,10);
    lamps.push([x,9.708,centre]);
  }
}

function writingDesk(k: PostOffice,x: number) {
  const {m,g,box,sheet}=k;
  g.box([2.282,.146,1.047],[x,trading+.096,centre],m.nero);
  g.box([2.141,.935,.98],[x,trading+.495,centre],m.teak);
  g.box([2.388,.113,1.221],[x,trading+.967,centre],m.nero);
  g.box([1.791,.184,.188],[x,trading+1.116,centre],m.brass);
  for(const s of signs) {
    const f=turn(flat,x,centre,s===1?0:Math.PI);
    sheet(f,0,trading+.551,.493,1.837,.562,m.ochre);
    box(f,-.417,trading+1.037,.343,.42,.028,.247,m.marble);
    box(f,-.415,trading+1.058,.377,.233,.021,.026,m.ink);
    box(f,.594,trading+1.09,.282,.309,.134,.181,m.post);
    for(let n=0;n<5;n++) box(f,.589,trading+1.173+n*.017,.301,.207,.015,.097,m.white);
  }
}

export function tradingHall(k: PostOffice) {
  const {box,m,sheet}=k;
  mosaic(k);
  counters(k);
  coffers(k);
  for(const x of [-60.895,-24.9]) writingDesk(k,x);
  for (const s of signs) {
    const f=turn(flat,east,centre,-Math.PI/2);
    box(f,s*5.683,8.728,0,5.928,5.371,.424,m.white);
    box(f,s*2.767,8.668,.127,.389,5.215,.448,m.nero);
    box(f,s*2.999,8.628,.116,.114,5.121,.516,m.brass);
  }
  for(const [a,b] of [[-76.983,-45.97],[-43.029,-8.46]]) {
    box(flat,(a+b)/2,8.64,-18.536,b-a,5.363,.137,m.white);
    box(flat,(a+b)/2,6.713,-18.397,b-a,1.22,.142,m.marble);
  }
  const end=turn(flat,west,centre,-Math.PI/2);
  box(end,0,8.703,.137,6.865,3.628,.151,m.nero);
  sheet(end,0,8.769,.228,6.332,3.01,m.post);
  for(let i=0;i<7;i++) {
    sheet(end,0,9.791-i*.354,.242,5.322,.043,m.ochre);
    for(const s of signs) sheet(end,s*2.431,9.831-i*.354,.25,.458,.072,m.gilding);
  }
}

