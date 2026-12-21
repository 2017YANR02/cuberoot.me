import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { between, block, corners, counterclockwise, front, length, localFace, panel, planPoint, roundedPlan, scaled, sides, wall, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';

type Material = THREE.Material;

// Local elevations use the long side of each mapped apartment, with positive
// depth towards the Huangpu. The service core of D is handed opposite A.
// The four eaves are reconstructed from photographs. Only the development's
// overall maximum of 153 m is given directly by the developer.
export const TOMSON = [
  { id: 'relation/12966760', key: 'tomsonD', centre: [-163.94,2113.42], yaw: 54.02, floors: 40, seed: 110 },
  { id: 'relation/12966761', key: 'tomsonA', centre: [-249.22,2018.19], yaw: 54.84, floors: 40, seed: 230 },
  { id: 'way/964405391', key: 'tomsonC', centre: [-136.8,2059.85], yaw: 58.19, floors: 44, seed: 340 },
  { id: 'way/964405392', key: 'tomsonB', centre: [-175.11,2003.51], yaw: 50.54, floors: 44, seed: 490 },
] as const;

function arc(cx: number, cz: number, rx: number, rz: number, from: number, to: number, steps: number): Plan {
  return Array.from({ length: steps+1 }, (_,i) => {
    const t = (from + (to-from)*i/steps)*Math.PI/180;
    return [cx+rx*Math.cos(t), cz+rz*Math.sin(t)];
  });
}

// The river towers have two rounded, enclosed winter gardens. Only the
// recessed living room opens to the long terrace between them.
function river(hand:number, penthouse=false):Plan {
  const end=7.713-2.447*hand, start=-7.713-2.447*hand;
  const left=Math.min(-9.85,start), right=Math.max(8.46,end);
  const recess:Plan = penthouse ? [] : [
    ...(end<right ? [[end,11.98] as Point] : []),[end,9.41],[start,9.41],
    ...(start>left ? [[start,11.98] as Point] : []),
  ];
  return [
    [-11.66,3.43],[-11.8,-11.89],[-4.9,-11.96],[-4.9,-9.13],[-.36,-9.21],[-.38,-13.5],
    [9.36,-13.62],[9.5,-1.8],...arc(right,5.09,14.88-right,6.89,-66,90,13),
    ...recess,...arc(left,7.16,14.88+left,4.82,90,180,6),[-14.88,3.46],
  ];
}
const inland: Plan = [
  [-17.83,-2.04],[-15.25,-4.96],[-9.91,-5.94],[-9.91,-12.31],[-3.49,-12.31],[-3.49,-15.28],
  [5.22,-15.28],[5.22,-11.91],[11.03,-11.8],[11.03,-5.54],[15.32,-5.34],[17.83,-2.16],
  [17.83,10.15],[15.46,12.63],[11.91,12.63],[11.91,15.26],[7.34,15.26],[7.34,12.63],
  [-7.34,12.63],[-7.34,15.26],[-11.91,15.26],[-11.91,12.63],[-15.46,12.63],[-17.83,10.15],
];

export function tomsonTower(tower: typeof TOMSON[number], material: MaterialFactory) {
  const {g, finish, group} = block('Tomson Riviera '+tower.id, [...tower.centre], new Map(), material);
  const facade = localFace(0,0,tower.yaw*Math.PI/180);
  const hand = tower.key==='tomsonD' ? -1 : 1;
  const point = ([u,v]: Point) => planPoint(facade, hand*u, v);
  const map = (plan: Plan) => counterclockwise(plan.map(point));
  const box = (u: number, v: number, lo: number, hi: number, w: number, d: number, m: Material) =>
    panel(g,facade,[w,hi-lo,d],[u*hand,(lo+hi)/2,v],m);
  const plate = (plan: Plan, y: number, height: number, m: Material) => g.extrude({points:corners(plan)},y,height,m);
  const glass = curtain(finish('Winter gardens',0x485d6d,.351,.32,.001),'home');
  const guard = architecturalGlass(finish('Balustrades',0x79928b,.23,.24,.001));
  const cream = exteriorFinish(finish('Champagne panels',0xe4d0af,.243,.431,.001),'aluminium');
  const gold = exteriorFinish(finish('Folded corners',0xccac84,.25,.428,.001),'aluminium');
  const bronze = finish('Window frames',0x745541,.58,.3,.017);
  const handrail = finish('Caps',0xcab188,.522,.38,.021);
  const drainage = finish('Channels',0x473d35,.52,.41);
  const deck = exteriorFinish(finish('Terraces',0xcebea9,.09,.631,.001),'terrace');
  const louvre = exteriorFinish(finish('Service screens',0x817362,.41,.48,.001),'louvre');
  const wash = finish('Soffit lights',0xffdda6,.31,.43,.98);
  const seaward = tower.floors===40;
  const pitch = 3.3, eaves = seaward ? 136.7 : 150.4, height = seaward ? 142 : 153;
  const floor = (n:number) => 4.8+(n-1)*pitch;
  const setback = floor(tower.floors-3), top = floor(tower.floors)+.3;
  const duplex = tower.floors-7;
  const profile = map(seaward ? river(hand) : inland);
  const roofAxis = seaward ? 5.72 : 7.83;
  const centre = point([0,roofAxis]);
  const crown = (rx:number,rz:number,power:number,n=64) =>
    roundedPlan(localFace(...centre,tower.yaw*Math.PI/180),rx,rz,power,n);
  const upper = seaward ? map(river(hand,true)) : map([
    ...inland.slice(0,12),...arc(12.65,8.76,5.18,5.55,0,90,8),
    ...arc(-12.65,8.76,5.18,5.55,90,180,8),
  ]);
  g.group.userData.reconstruction = 'OSM and Tomson Group exterior photographs, estimated slab and eave levels';
  wall(g,profile,.23,setback,glass,profile,true,tower.seed*1.42);
  wall(g,upper,setback,top,glass,upper,true,tower.seed*1.42);
  plate(profile,0,.24,gold);
  plate(scaled(profile,1.034),4.34,.45,cream);
  plate(scaled(profile,1.044),4.54,.107,bronze);
  plate(scaled(upper,1.021),setback-.31,.42,cream);
  plate(scaled(upper,1.034),top-.34,.41,cream);
  plate(scaled(upper,1.042),top-.1,.12,handrail);

  // Structural mullions continue behind the terrace guards. Put their
  // centres on each chord, including the tight return to the bedrooms.
  function frame(plan:Plan,lo:number,hi:number) {
    sides(plan,(a,b,_,w)=>{
      const count=Math.max(1,Math.round(w/1.42));
      for(let j=0;j<count;j++){
        panel(g,front(a,b),[j===0?.126:.083,hi-lo,.163],[w*(.5-j/count),(hi+lo)/2,.047],handrail);
      }
    });
  }
  frame(profile,.22,setback);
  frame(upper,setback,top);
  for(let i=2;i<tower.floors;i++){
    const y=floor(i);
    if(i===tower.floors-3) continue;
    const plan=i>tower.floors-3 ? upper : profile;
    const rim=scaled(plan,1.014);
    // Full-height duplex windows are uninterrupted behind the voids.
    if(i===duplex+1 || i===duplex+3) continue;
    plate(rim,y-.281,.483,cream);
    wall(g,scaled(plan,1.016),y-.291,y-.206,bronze);
  }

  // A terrace section is swept along its own plan, including the two
  // deep returns on B and C. Distances are from the outside of the slab.
  function terrace(curve:(inset:number)=>Plan, count:number, lo:number, hi:number) {
    const line=(inset:number)=>curve(inset).map(point);
    const run=(a:number,b:number)=>corners([...line(a),...line(b).reverse()]);
    // Terminate the slab at the straight door sill. Offsetting the bow
    // alone would leave a slot at the centre of each terrace.
    const back = seaward ? curve(0).map(([u]):Point=>[u,9.353]) :
      count===11 ? curve(0).map(([u]):Point=>[u,12.56]) : curve(2.91);
    const slab=(edge:number)=>corners([...line(edge),...back.map(point).reverse()]);
    const posts:Plan=[];
    const edge=line(.148);
    let runLength=0;
    for(let i=1;i<edge.length;i++) runLength+=length(edge[i-1],edge[i]);
    let at=0, next=1;
    for(let j=0;j<=count;j++){
      const dist=runLength*j/count;
      while(next<edge.length-1 && dist>at+length(edge[next-1],edge[next])) {
        at+=length(edge[next-1],edge[next++]);
      }
      posts.push(between(edge[next-1],edge[next],(dist-at)/length(edge[next-1],edge[next])));
    }
    for(let n=1;n<tower.floors-3;n++){
      if(n===duplex+1||n===duplex+3) continue;
      const y=floor(n), full=n>=duplex;
      plate(slab(0),y-(full?.52:.231),full?.52:.231,deck);
      plate(run(.024,.267),y-.094,.588,cream);
      plate(run(.286,.388),y+.006,.025,drainage);
      plate(run(.019,.261),y+.493,.068,gold);
      wall(g,edge,y+.543,y+1.333,guard,edge,false);
      plate(run(.032,.262),y+1.306,.094,handrail);
      for(const [x,z] of posts) g.box([.055,.827,.055],[x,y+.932,z],bronze);
      if(full) {
        plate(run(-.074,.269),y-.515,.261,gold);
        plate(run(-.086,.218),y-.294,.076,cream);
      }
    }
    plate(slab(-.08),setback-.58,.59,cream);
    plate(run(-.103,.208),setback-.233,.079,handrail);
    for(const u of [lo,hi]) {
      const a=line(.17)[u], b=point(back[u]);
      const w=length(a,b);
      panel(g,front(a,b),[w,setback-4.8,.274],[0,(4.8+setback)/2,0],gold);
    }
  }

  if(seaward) {
    // On the river elevation the terrace is offset towards the north.
    // Narrow punched windows mediate between it and the enclosed corner.
    const axis=-2.447*hand, half=7.713;
    const bow=(inset:number):Plan=>Array.from({length:13},(_,j)=>{
      const t=j/6-1;
      return [axis+t*half,12.103+.82*(1-t*t)-inset];
    });
    terrace(bow,12,0,12);
    for(const u of [axis-half,axis+half]) {
      box(u,11.25,.22,top,.874,2.077,cream);
      box(u,12.29,4.8,top,.489,.163,gold);
      box(u,12.246,4.9,setback,.073,.371,handrail);
    }
    const shoulder=7.342*hand;
    const panes=map([[shoulder-1.657,11.694],[shoulder+1.657,11.694],
      [shoulder+1.657,12.092],[shoulder-1.657,12.092]]);
    wall(g,panes,.23,setback,glass,panes,true,tower.seed*2.84);
    for(const du of [-1.476,1.476]) box(shoulder+du,11.49,.23,setback,.613,1.68,cream);
    for(const du of [-.505,.505]) box(shoulder+du,12.096,.23,setback,.098,.153,handrail);
    for(let n=1;n<tower.floors-3;n++){
      const y=floor(n);
      box(shoulder,12.117,y-.583,y+.516,3.82,.344,cream);
      box(shoulder,12.305,y-.512,y+.35,2.843,.117,gold);
    }
    // Shaded reveals, bronze sliding door tracks and ceiling downlights.
    for(let n=1;n<tower.floors-3;n++){
      const y=floor(n);
      if(n===duplex+1||n===duplex+3) continue;
      const next=y+(n>=duplex?2*pitch-.536:pitch-(n+1===duplex?.533:.234));
      for(const level of [y+.24,next-.093]) box(axis,9.558,level-.081,level+.031,half*2,.25,bronze);
      for(const u of [-5.52,-2.758,0,2.758,5.52]){
        box(axis+u,9.497,y+.201,next,.136,.267,bronze);
        box(axis+u+.13,9.718,y+.832,y+1.39,.034,.046,handrail);
        for(const h of [.867,1.369]) box(axis+u+.13,9.647,y+h,y+h+.029,.027,.126,handrail);
        box(axis+u,10.18,next-.029,next+.025,.168,.168,bronze);
        box(axis+u,10.18,next-.038,next-.028,.094,.094,(n*31+tower.seed)%17<3||n===11?wash:deck);
      }
    }
    const leaves=finish('Planters',0x345438,.0,.89,.074);
    const upholstery=finish('Canvas',0xc6bcab,.0,.861,.096);
    for(const n of [4,8,11,19,24,32]){
      const y=floor(n), origin=axis+((n===11||n%2===0)?2.822:-3.267);
      // Loose furniture indicates scale without specifying the layout of
      // any particular apartment. Low backs stay below the clear guard.
      const disc=(u:number,v:number,h:number,r:number,thickness:number,m:Material) =>
        g.add(new THREE.CylinderGeometry(r,r,thickness,16),m,facade(u*hand,y+h,v));
      disc(origin,11.005,.447,.437,.063,gold);
      disc(origin,11.005,.472,.428,.021,upholstery);
      disc(origin,11.005,.229,.071,.422,bronze);
      disc(origin,11.005,.032,.238,.06,drainage);
      function cushion(u:number, v:number, h:number, w:number, d:number, height:number, tilt=0) {
        const geo=new RoundedBoxGeometry(w,height,d,1,.046);
        geo.rotateZ(tilt*hand).rotateY(-tower.yaw*Math.PI/180);
        g.add(geo,upholstery,facade(u*hand,y+h,v));
      }
      for(const sign of [-1,1]){
        const u=origin+sign*1.04;
        box(u,11.005,y+.287,y+.339,.684,.729,bronze);
        cushion(u-sign*.031,11.005,.393,.667,.691,.142);
        cushion(u+sign*.307,11.005,.623,.124,.679,.493,-sign*.145);
        for(const dv of [-.35,.35]){
          box(u,11.005+dv,y+.581,y+.617,.672,.042,bronze);
          box(u,11.005+dv,y+.614,y+.637,.68,.056,gold);
          for(const du of [-.31,.31]) box(u+du,11.005+dv,y+.003,y+.581,.039,.041,bronze);
        }
        for(let j=-2;j<=2;j++){
          box(u+sign*.371,11.005+j*.141,y+.323,y+.801,.021,.037,bronze);
        }
        const at=facade((origin+.216*sign)*hand,y+.553,11+.098*sign);
        disc(origin+.216*sign,11+.098*sign,.49,.081,.011,cream);
        g.add(new THREE.CylinderGeometry(.042,.031,.085,12),cream,[at[0],y+.538,at[2]]);
        disc(origin+.216*sign,11+.098*sign,.581,.038,.003,drainage);
        g.add(new THREE.TorusGeometry(.021,.005,4,12).rotateY(-tower.yaw*Math.PI/180),
          cream,facade((origin+.258*sign)*hand,y+.541,11+.098*sign));
      }
      for(const u of [axis-6.581,axis+6.581]){
        box(u,10.993,y,y+.509,.654,.63,gold);
        box(u,10.993,y+.478,y+.536,.689,.677,drainage);
        for(let k=0;k<39;k++){
          const a=k*2.398,j=Math.sqrt(k/39);
          const geo=new THREE.SphereGeometry(.053,5,4).scale(1,6.63-2.12*j,.353);
          geo.rotateZ(j*1.36).rotateY(a);
          g.add(geo,leaves,facade(u*hand-j*.26*Math.cos(a),y+.829-.163*j+.045*Math.cos(k),10.993+j*.26*Math.sin(a)));
        }
      }
    }
    box(axis,11.37,floor(duplex),setback,.957,2.912,cream);
    box(axis,12.795,floor(duplex),setback,.523,.213,gold);
    // The pair of tall terraces face the river across projecting stone sills.
    for(const n of [duplex,duplex+2]){
      const y=floor(n);
      for(const u of [axis-.854,axis+.854]) box(u,11.573,y,y+6.316,.17,2.56,handrail);
    }
    for(const sign of [-1,1]) {
      box(axis+sign*(half-.53),12.069,setback+.17,top-.119,.65,.53,cream);
    }
    for(const u of [-11.44,-9.34,-6.02,-4.93,-.33,4.32,8.98]) {
      const v=u< -4.92?-11.8:u<-.36?-9.09:-13.43;
      box(u,v,.21,top,.765,.836,cream);
    }
    for(const z of [-10.84,-6.52,-2.16,2.1]) box(-11.704,z,.21,top,.711,2.327,cream);
    for(let n=1;n<tower.floors;n++){
      const y=floor(n);
      for(const [u,v,w] of [[-11.763,-4.24,15.045],[9.463,-7.61,11.84]]) {
        box(u,v,y-.458,y+.576,.478,w,gold);
        box(u,v,y-.371,y+.339,.618,w-.417,cream);
      }
    }
    for(const u of [-9.43,-5.3]) box(u,-8.62,.21,top,.47,6.74,gold);
    for(const z of [-12.51,-9.67,-6.28,-2.91]) box(9.36,z,.21,top,.714,1.838,cream);
    for(const u of [-9.63,-5.52,-.52,4.55,9.25]) {
      const z=u< -4.92?-12.17:-13.68;
      box(u,z,.32,top,.723,.775,gold);
    }
    for(let n=1;n<tower.floors-2;n++){
      const y=floor(n);
      box(6.87,-14.002,y-.319,y+.207,4.357,1.063,cream);
      box(6.87,-14.397,y+.186,y+1.098,4.326,.188,louvre);
    }
    for(const v of [-11.55,-7.18,-3.26,.9]) {
      const u=v< -2 ? 9.78 : 11.9;
      box(u,v,.26,top,.29,1.07,cream);
    }
    for(const [u,v,w] of [[-7.59,-12.09,2.61],[2.3,-13.7,3.56]]) {
      box(u,v,4.58,top,w,.43,louvre);
    }
  } else {
    terrace(depth=>[[-7.36,15.42-depth],[0,15.92-depth],[7.36,15.42-depth]],11,0,2);
    for(const u of [-7.356,7.356]){
      box(u,13.033,setback,top,.885,2.731,cream);
      box(u,14.384,setback,top,.48,.117,handrail);
    }
    box(0,14.275,.23,setback,.453,3.426,cream);
    for(const sign of [-1,1]){
      // Each corner is a separate wraparound terrace, ending against
      // a recessed vertical run of service windows on the short side.
      terrace(depth=>[
        [sign*11.9,15.21-depth],[sign*(20.56-depth),15.21-depth],[sign*(20.56-depth),1.66],
      ],17,0,2);
      for(const u of [7.41,11.79]){
        box(sign*u,14.241,.2,setback,1.094,2.322,cream);
        box(sign*u,15.354,4.79,setback,.762,.269,gold);
      }
      box(sign*9.611,15.279,.24,setback,.116,.31,gold);
      box(sign*20.26,1.53,.24,setback,.81,.774,cream);
      box(sign*19.125,-.622,0,setback,2.952,4.275,cream);
      box(sign*19.175,-2.79,.06,setback,2.15,.268,gold);
      box(sign*20.578,-.611,.05,setback,.214,2.113,gold);
      for(const u of [16.16,17.72]){
        box(sign*u,u===16.16?-4.18:-2.21,.28,top,.97,2.8,cream);
      }
      box(sign*17.85,.014,.22,top,.43,4.31,gold);
      for(let i=1;i<tower.floors-3;i++){
        const y=floor(i);
        box(sign*9.61,15.34,y-.61,y+.783,3.99,.217,gold);
        box(sign*9.61,15.443,y-.462,y+.52,3.33,.118,cream);
      }
    }
    for(const [u,v,w,d] of [
      [-9.89,-9.28,.952,6.44],[-3.56,-13.63,.758,3.71],[5.11,-13.3,.741,3.576],[10.84,-8.77,1,6.64],
      [-14.04,-5.562,1.948,.816],[-6.76,-12.23,1.07,.84],[.764,-15.23,.83,.878],
      [8.166,-11.85,.96,.85],[14.05,-5.54,1.68,.764],
    ]) box(u,v,.21,top,w,d,cream);
    for(const [u,v,w] of [[-8.325,-12.34,1.953],[-1.42,-15.421,3.48],[2.968,-15.421,3.52],[9.596,-12.042,1.927]]) {
      box(u,v,4.51,top,w,.483,louvre);
    }
  }

  // Ground-floor portico, stone skirting and paired canopy brackets.
  const width=seaward?8.9:7.13, frontV=seaward?9.41:12.63;
  for(const u of [-width,-width*.54,width*.54,width]){
    box(u,frontV+1.667,0,4.42,.703,.973,cream);
    box(u,frontV+1.667,.07,.74,.84,1.123,bronze);
    box(u,frontV+1.667,4.06,4.43,.948,1.182,handrail);
    box(u,frontV+2.068,2.618,3.215,.212,.226,wash);
  }
  box(0,frontV+1.14,.05,.17,2*width+.7,2.921,deck);
  box(0,frontV+.91,3.792,4.018,2*width+.295,1.994,bronze);
  box(0,frontV+1.84,3.748,3.797,2*width+.221,.079,wash);

  // Separate clerestory, thin cantilever, three rolled edges, gently
  // crowned sheet metal and a set-back plant enclosure on the land side.
  const rx=seaward?16.32:19.49, rz=seaward?8.39:8.34;
  const lantern=crown(rx-2,rz-1.48,3.26,48);
  wall(g,lantern,top,eaves-.472,glass,lantern,true,40*tower.seed);
  for(const [x,z] of lantern) {
    g.box([.25,eaves-top-.43,.25],[x,(eaves+top-.43)/2,z],cream);
  }
  const lip=crown(rx,rz,3.21);
  plate(scaled(lip,.985,centre),eaves-.53,.267,gold);
  plate(lip,eaves-.306,.213,bronze);
  plate(scaled(lip,.991,centre),eaves-.121,.125,handrail);
  plate(scaled(lip,.943,centre),eaves-.565,.052,wash);
  const roof=scaled(lip,.715,centre), ridge=eaves+(seaward?1.29:.91);
  wall(g,lip,eaves,ridge,handrail,roof);
  plate(roof,ridge-.125,.125,handrail);
  for(let i=0;i<lip.length;i++){
    const [x,z]=lip[i], [u,v]=roof[i];
    g.beam([x,eaves+.006,z],[u,ridge+.006,v],.042,bronze);
  }
  for(let n=-3;n<=3;n++){
    const w=(seaward?9.673:11.77)*(1-.204*(n/3)**4);
    box(0,roofAxis+n*1.166,ridge-.014,ridge+.033,2*w,.028,bronze);
  }
  const back=seaward?-6.137:-7.613;
  box(0,back,top,height-.417,seaward?13.34:14.28,8.348,louvre);
  for(let n=0;n<(seaward?3:2);n++){
    box(0,back,top+.26+n*2.344,top+.627+n*2.344,seaward?13.57:14.51,8.61,gold);
  }
  for(const u of [-6.35,0,6.35]) box(u,back,top,height-.19,.435,8.658,cream);
  box(0,back,height-.528,height-.032,seaward?13.77:14.71,8.716,gold);
  for(let i=-2;i<=2;i++){
    box(i*2.49,back,height-.036,height,2.137,6.223,bronze);
  }
  const root=group();
  const tiled=root.children.find(o=>(o as THREE.Mesh).material===deck) as THREE.Mesh;
  const {position,uv}=tiled.geometry.attributes;
  const tiles=localFace(0,0,-tower.yaw*Math.PI/180);
  for(let i=0;i<uv.count;i++){
    const [u,,v]=tiles(position.getX(i),0,position.getZ(i));
    uv.setXY(i,u,v);
  }
  return root;
}
