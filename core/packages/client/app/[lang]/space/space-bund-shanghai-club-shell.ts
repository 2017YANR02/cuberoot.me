import { between, front, length, offsetPoint, ribbon, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import { pair, rect, seq, shift, street, type Club, type Mat } from './space-bund-shanghai-club-kit';
import { casement, cut, type Bay } from './space-bund-shanghai-club-craft';
import { courses, endWing } from './space-bund-shanghai-club-front';

function lane(k: Club, a: Point, b: Point, north: boolean) {
  const { m, box, round, skin } = k;
  const f = front(a,b), w = length(a,b);
  const holes: Plan[] = [];
  const add = (bay: Bay) => {
    holes.push(cut(bay));
    casement(k,f,bay,0,.218,m.pane,2,4,[],.04,true);
    box(f,bay.x,bay.lo-.05,.051,bay.w+.211,.103,.147,m.ivory);
  };
  for (const i of pair) {
    add({x:i*w*.205,w:.825,lo:2.43,hi:4.937,rise:.374});
    if (!north) add({x:i*w*.205,w:1.164,lo:15.111,hi:17.224});
  }
  skin(f,rect(0,w,-.218,19.243),0,m.ashlar,holes);
  courses(k,f,w,holes,[1.349,2.127,2.897,3.672,4.467,5.238,6.022,6.803,7.581,
    ...seq(15).map(i=>8.323+i*.595)]);
  box(f,0,.543,.007,w,1.329,.127,m.base);
  box(f,0,18.935,.013,w,.532,.318,m.ivory);
  box(f,0,19.262,.012,w,.122,.432,m.rim);
  const pipe = (north ? 1:-1)*(w/2-.561);
  round(f,pipe,.137,.204,19.267,.064,m.bronze);
  for (const h of [2.331,7.942,13.617,18.482]) box(f,pipe,h,.09,.189,.077,.25,m.iron);
  const attic: Plan[] = [];
  for (const i of pair) {
    const bay = {x:i*w*.205,w:1.134,lo:19.89,hi:21.942};
    attic.push(cut(bay));
    casement(k,f,bay,0,.217,north ? m.pane:m.lit,2,4,[],.042,true);
  }
  skin(f,rect(0,w,19.268,22.83),0,m.return,attic);
  box(f,0,22.799,-.042,w,.192,.366,m.ivory);
}

function serviceWall(k: Club, f: Face, w: number, n: number, rear: boolean, side: number) {
  const { m, skin, box, round } = k;
  const holes: Plan[] = [];
  const pitch = w/n;
  const levels = [[1.285,2.87],[4.29,7.33],[9.143,12.886],[14.842,17.106],[19.411,21.416]];
  for (const i of seq(n)) {
    const x = (i+.5)*pitch-w/2;
    const stair = !rear && i===(side<0 ? n-3:2);
    for (const [j,[lo,hi]] of levels.entries()) {
      if (!rear && ((i===0 && j===3) || (i===n-1 && j===2))) continue;
      const light = (i*29+side*11+j*7)%11;
      const lower = stair && j>1 ? 1.118:0;
      const pairWindow = !stair && j>0 && (rear || i%4===2);
      const bay: Bay = {x,lo:lo-lower,hi:hi-lower,w:stair ? .896:pairWindow ? 1.993:1.331};
      if (rear && i===Math.floor(n/2) && j===0) {
        bay.lo=.164; bay.w=2.316; bay.hi=3.291;
        box(f,x,.21,.179,2.56,.218,.439,m.base);
      }
      // Retain the high light and its head moulding over the through door.
      if (rear && i===Math.floor(n/2) && j===1) {
        holes.push(cut({...bay,lo:3.47}));
        casement(k,f,{...bay,lo:6.7},0,.173,m.glass,4,1,[],.051,true);
        box(f,x,6.7,-.074,bay.w,.082,.201,m.bronze);
      } else {
        holes.push(cut(bay));
        casement(k,f,bay,0,.173,(light+11)%11<3 ? m.lit:m.pane,pairWindow ? 4:2,j===0 ? 2:3,[],.051,true);
        if (!stair) box(f,x,bay.lo-.047,.01,bay.w+.25,.11,.204,m.ashlar);
      }
      if (j===1 || j===4) box(f,x,bay.hi+.085,.018,bay.w+.231,.155,.153,m.ivory);
    }
  }
  skin(f,rect(0,w,-.184,22.773),0,m.return,holes);
  if (rear) {
    for (const sign of pair) box(f,sign*(w+1.993)/4,3.813,.041,(w-1.993)/2,.157,.157,m.ivory);
  } else box(f,0,3.813,.041,w,.157,.157,m.ivory);
  box(f,0,8.172,.05,w,.233,.264,m.ashlar);
  box(f,0,18.265,.012,w,.218,.26,m.ivory);
  box(f,0,22.4,.016,w,.363,.245,m.ashlar);
  box(f,0,22.746,-.017,w,.236,.419,m.ivory);
  for (const t of [-.5+1/n,.5-1/n]) {
    round(f,w*t,.117,.199,22.579,.068,m.bronze,.068,8);
    for (const h of [1.034,6.853,13.938,21.739]) box(f,w*t,h,.096,.183,.073,.171,m.iron);
  }
}

// The front returns are taken from the adjacent lot edges themselves. South
// steps inward at 16.36 m. The opposite side continues to the back in one line.
export function shell(k: Club) {
  const { m, g, box, plan, half } = k;
  const [nw,sw,recess,corner,se,ne] = plan;
  const w = half-11.02, mid = (half+11.02)/2;
  for (const s of pair) endWing(k,shift(street,s*mid),w,s,true);
  const top = between(ne,nw,w/length(ne,nw));
  const bottom = between(se,corner,w/length(se,corner));
  endWing(k,front(top,ne),w,-1,false);
  endWing(k,front(se,bottom),w,1,false);
  const step = between(ne,nw,length(se,corner)/length(ne,nw));
  lane(k,bottom,corner,false);
  lane(k,step,top,true);
  serviceWall(k,front(nw,step),length(step,nw),11,false,1);
  serviceWall(k,front(recess,sw),length(recess,sw),10,false,-1);
  serviceWall(k,front(sw,nw),length(nw,sw),9,true,0);
  const setback = front(corner,recess), edge = length(recess,corner);
  k.skin(setback,rect(0,edge,-.214,22.774),0,m.return);
  for (const y of [3.85,8.21,18.22,22.72]) box(setback,0,y,.046,edge,.201,.211,m.ashlar);

  g.extrude({points:scaled(plan,.999,[0,-12])},-.245,.149,m.base);
  const deck: Plan = [[nw[0]-.117,nw[1]+.14],[sw[0]+.115,sw[1]+.1],
    [recess[0]+.127,recess[1]+.147],[corner[0]+.136,corner[1]+.117],
    [se[0]+.128,-.414],[ne[0]-.116,-.414]];
  g.extrude({points:deck},22.143,.375,m.slate);
  for (const s of pair) box(street,s*11.036,20.984,-.165,.109,3.479,.334,m.ivory);
  // Rear parapet has its own inner upstand. End it at the setback, keeping
  // the rearward tower site and connecting courtyard outside this group.
  const edgePath: Plan = [between(step,top,.017),nw,sw,recess,corner];
  function parapet(lo:number,hi:number,inside:number,outside:number,mat:Mat) {
    const ring = (y:number,d:number) => edgePath.map((_,i) => {
      const [x,z] = offsetPoint(edgePath,i,d);
      return street(x,y,z);
    });
    const a=ring(lo,inside), b=ring(hi,inside), c=ring(hi,outside), d=ring(lo,outside);
    ribbon(g,a,b,mat);
    ribbon(g,b,c,mat);
    ribbon(g,c,d,mat);
    ribbon(g,d,a,mat);
    const i = edgePath.length-1;
    ribbon(g,[a[0],b[0]],[d[0],c[0]],mat);
    ribbon(g,[a[i],d[i]],[b[i],c[i]],mat);
  }
  parapet(22.248,22.866,-.3,-.026,m.return);
  parapet(22.866,22.938,-.335,.041,m.zinc);
}
