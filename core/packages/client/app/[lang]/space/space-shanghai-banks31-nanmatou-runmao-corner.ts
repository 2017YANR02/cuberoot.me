import { hotelKit } from './space-shanghai-banks31-nanmatou-hotel-kit';
import { rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { cornerFronts, runmaoEaves } from './space-shanghai-banks31-nanmatou-runmao-fronts';
import { counterclockwise, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const cornerWay=1005505132;
export const runmaoCorner:ShanghaiSite={
  key:'nanmatouRunmaoCorner',ways:[cornerWay],
  build(lots,material,font) {
    // Set local u along the short face looking into Weishan No. 3.
    // The original thirteen-sided footprint remains the ground mask.
    const source=counterclockwise(lots.get('way/'+cornerWay)!.points.slice(0,-1));
    const i=source.length-1;
    const a=source[i],b=source[0],width=length(a,b);
    const c=(b[0]-a[0])/width,s=(b[1]-a[1])/width;
    const local=([x,z]:Point):Point=>[(x-a[0])*c+(z-a[1])*s,(z-a[1])*c-(x-a[0])*s];
    const ring=[a,...source.slice(0,i)].map(local);
    const closed=[ring[i],...ring,ring[0]];
    const inset=(d:number):Plan=>ring.map((_,j)=>offsetPoint(closed,j+1,d));
    const k=riverLot('Runmao Road courtyard corner',lots,material,cornerWay,i,0x60727d,0xe4e1d8,0x493b36);
    const {m,box,slab,band,frame}=k;
    const kit=hotelKit(k,font,0xb0937f);
    const {brick,stone,terrace,finish}=kit;
    const eaves=runmaoEaves,ridge=eaves+2.438;
    const walls=inset(.516);
    // Make room for the entire metal stair on edge 0. Keep the same
    // centreline and align the two returns with the surveyed corners.
    const corner=(v:Point,target:Point):Point=>{
      const t=(1.98-v[1])/(target[1]-v[1]);
      return [v[0]+t*(target[0]-v[0]),1.98];
    };
    walls[0]=corner(walls[0],walls[i]);
    walls[1]=corner(walls[1],walls[2]);
    slab(brick,walls,.149,eaves);
    const skipCourt=(a:Point,b:Point)=>a===walls[0]&&b===walls[1];
    for (const [h,r,d] of [[.155,.318,.132],[4.092,.261,.237],[4.493,.164,.364],
      [7.802,.154,.086],[17.763,.189,.093],[20.597,.339,.221],[21.028,.391,.368]])
      band(stone,walls,h,r,d,undefined,skipCourt);
    for (const h of [4.38,21.267]) band(m.fascia,walls,h,.116,.446,undefined,skipCourt);
    cornerFronts(k,kit,walls);
    const edge=inset(.114),top=inset(2.884);
    slab(m.trim,edge,eaves-.121,eaves+.04);
    terrace(edge,eaves+.01,top,ridge);
    band(m.fascia,top,ridge+.019,.112,.137);
    // A short stair head over the clipped corner. The other two
    // service units stand on the flat strip behind the dormers.
    const core=rect(6.558,17.337,11.984,22.069);
    slab(stone,core,ridge-.052,27.694);
    band(m.fascia,core,27.453,.25,.146);
    terrace(core,27.682,rect(8.526,19.614,9.98,19.889),29.13);
    for (const u of [7.637,9.244,10.828]) {
      box(m.grille,u,22.105,25.914,1.158,.137,1.719);
      box(m.accent,u,22.176,26.814,1.317,.181,.134);
    }
    for (const [u,v] of [[5.688,7.916],[22.413,19.687],[26.116,10.147]]) {
      box(m.grille,u,v,ridge+.671,3.441,4.786,1.411);
      box(m.trim,u,v,ridge+1.432,3.651,4.938,.198);
      for (let j=0;j<3;j++) {
        const s=v+1.511*(j-1);
        box(m.accent,u,s,ridge+1.578,3.317,1.279,.113);
        for (const sign of [-1,1]) for (let t=-2;t<=2;t++)
          box(m.trim,u+sign*.828,s+.22*t,ridge+1.668,1.359,.121,.069);
      }
    }
    for (const [x,v] of [[15.556,18.447],[17.993,19.511],[13.127,17.314]]) {
      box(stone,x,v,ridge+.508,1.326,1.036,1.238);
      box(m.grille,x,v,ridge+1.265,1.369,1.16,.342);
      box(m.fascia,x,v,ridge+1.478,1.558,1.247,.127);
    }
    m.trim.strut(frame(9.395,29.089,19.758),frame(9.395,29.292,19.758),.092);
    return finish();
  },
};
