// External additions only. X and Y follow the built Art Tower and Foster
// campus. Z keeps the original SOM design grid, including its estimated levels.
// References, alignment and audit limits are in the accompanying handoff.
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, localFace, offsetPoint, scaled, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Members } from './space-shanghai-tower-members';
import { exterior, fold, gardenMaterials, plantedEdge, solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// Points in X's parent frame, with positive Z towards the south. The runs
// are [edge, cut from first end, cut from second end], in metres. Leave the
// party joints between leaning wings alone. Zero cuts share a mitred return.
type Wing=[corners:Plan,floors:number,lean:Point,runs:[number,number,number][]];
export const artWings:Wing[]=[
  [[[-28,-38],[2,-41],[5,-14],[-16,-11]],14,[3,-3],[[0,0,3.1],[2,5.4,.48],[3,8.6,0]]],
  [[[4,-46],[36,-46],[29,-16],[6,-17]],12,[-3,4],[[0,4.2,0],[1,0,13.3],[2,.71,1.93]]],
  [[[34,-34],[50,-29],[48,-8],[29,-16]],10,[2,-4],[[0,.48,0],[1,0,0],[2,0,.56]]],
  [[[28,-4],[45,6],[25,31],[11,10]],11,[-3,3],[[0,0,0],[1,0,4.8],[3,.55,0]]],
  [[[10,10],[24,32],[3,45],[-17,26]],13,[4,3],[[1,.49,0],[2,0,0],[3,0,5.1]]],
  [[[-43,4],[-16,-8],[-2,15],[-31,35]],14,[-4,-2],[[1,.47,0],[2,0,0],[3,0,.4]]],
  [[[-50,-23],[-26,-28],[-17,-11],[-43,3]],12,[3,-4],[[0,0,0],[1,0,6.6],[2,.54,8.6],[3,0,0]]],
];

const xLevel=(k:number)=>k?5.5+4.2*(k-1):0;

export function alibabaXBlades(lots:Lot, material:MaterialFactory, _font:Font) {
  const {finish,complete}=exterior('Art Tower X',[-3955,9730],0,lots,material);
  const sheet=finish('pierced wing sheet',0xd9dfe0,.46,.427,.02,'expanded',true);
  const lip=finish('rolled leading edge',0xe3e5e3,.59,.31,.032);
  const cleat=finish('swept brackets',0x858f94,.53,.41,.012);
  const post=finish('roof rail stanchions',0xb1b9bb,.56,.39,.014);
  const infill=finish('roof rail panes',0xa1bdc5,.1,.18,.003,'clear',true);
  infill.material.transparent=true;
  infill.material.opacity=.175;
  infill.material.depthWrite=false;
  for(const [corners,n,[dx,dz],runs] of artWings){
    const centre=corners.reduce<Point>((v,p)=>[v[0]+p[0]/4,v[1]+p[1]/4],[0,0]);
    const plan=scaled(corners,.966,centre), ring=[plan[3],...plan,plan[0]];
    const roof=xLevel(n),knee=Math.floor((roof*.52-5.5)/4.2)+1;
    // Each storey joins two existing model rings with a straight ruled
    // facade. The fold falls within a storey, not exactly on its slab.
    const drift=(y:number)=>1.9*Math.min(y/roof,.52-(y/roof-.52)*.35);
    const rise=(p:Point,t:number,h:number):Vec3=>[p[0]+t*dx,h,p[1]+t*dz];
    for(const [i,cutA,cutB] of runs){
      const a=ring[i+1],b=ring[i+2],w=length(a,b),at=front(a,b);
      const right=w/2-cutA,left=-w/2+cutB;
      const edgePoint=(end:number,u:number,v:number,cut:number):Point=>{
        if(!cut)return offsetPoint(ring,end,-v);
        const [x,,z]=at(u,0,v);
        return [x,z];
      };
      // The old rectangular blade reaches 430 mm past the glazing. Seat
      // the tapered sleeve on the last 18 mm, keeping the whole blade.
      const section:Point[]=[[-.029,.412],[-.015,.598],[.009,.598],[.034,.412]];
      const ends=section.map(([h,d])=>({
        a:edgePoint(i+1,right,d,cutA), b:edgePoint(i+2,left,d,cutB), h,
      }));
      for(let k=0;k<n;k++){
        const lo=xLevel(k),hi=xLevel(k+1);
        for(let j=0;j<7;j++){
          const f=(j+.35)/7, y=lo+f*(hi-lo), t=drift(lo)*(1-f)+drift(hi)*f;
          const A=ends.map(p=>rise(p.a,t,y+p.h)),B=ends.map(p=>rise(p.b,t,y+p.h));
          for(let q=0;q<3;q++){
            const batch=q===1?lip:sheet;
            batch.quad(A[q],A[q+1],B[q+1],B[q],.26,.16,right-left+.26,q===1?.184:.348);
          }
          if(cutA)cleat.quad(A[3],A[2],A[1],A[0]);
          if(cutB)cleat.quad(B[0],B[1],B[2],B[3]);
        }
      }
      // Clamp every other glazing mullion. Split only at the two levels
      // bounding the change of inclination to keep the angle continuous.
      const panes=Math.round(w/1.5);
      const rail:Face=(u,y,v=0)=>{
        const [x,,z]=at(u,0,v);
        return rise([x,z],drift(roof),roof+y);
      };
      post.strut(rail(left,.074),rail(right,.074),.082,4,.107);
      for(let j=0;j<panes;j++){
        const a=Math.max(left,(j/panes-.5)*w)+.012,b=Math.min(right,((j+1)/panes-.5)*w)-.012;
        if(b-a>.12)fold(infill,rail,a,b,[[.097,.009],[.969,.009]]);
      }
      for(let j=1;j<panes;j++){
        const u=(.5-j/panes)*w;
        if(u<left+.08||u>right-.08)continue;
        const [x,,z]=at(u,roof,0),foot=rise([x,z],drift(roof),roof-.02);
        post.strut(foot,[foot[0],foot[1]+1.02,foot[2]],.036);
        if(j%2===0)continue;
        const bracket=(y:number)=>[[u-.016,.017],[u+.016,.017],[u+.016,.447],[u-.016,.447]].map(([s,d])=>{
          const [px,,pz]=at(s,0,d);
          return rise([px,pz],drift(y),y);
        });
        let lower=bracket(.12);
        for(const y of [xLevel(knee),xLevel(knee+1),roof-.047]){
          const upper=bracket(y);
          for(let r=0;r<4;r++)cleat.quad(lower[r],upper[r],upper[(r+1)%4],lower[(r+1)%4]);
          lower=upper;
        }
      }
    }
  }
  return complete();
}

// Four broad portals already have original door leaves, closers and handles.
// Continue their reveals to the face of the sunshades without adding glazing
// or a threshold across the open centre. The linear source faces downwards.
function entrance(at:Face, metal:Members, seal:Members, strip:Members, glass?:Members,
  room?:Members, roomGlow?:Members) {
  // The portal has a recessed low-iron door plane behind the metal reveal.
  // Keeping the glass shallow leaves the original opening and its walkable
  // centre unobstructed while giving the close camera a second depth layer.
  if(glass){
    // Keep the door plane transparent enough to read a shallow lobby beyond
    // it. The dark backing is set behind the glass and the two warm strips
    // stand back from the reveal, so the entrance does not become a flat
    // luminous rectangle at night.
    if(room){
      solid(room,at,[0,2.08,-.028],[3.12,2.78,.045]);
      for(const u of [-.92,.92])solid(room,at,[u,2.08,.004],[.032,2.64,.018]);
    }
    if(roomGlow){
      for(const u of [-1.22,0,1.22])solid(roomGlow,at,[u,2.17,.026],[.026,1.88,.014]);
      solid(roomGlow,at,[0,3.27,.026],[2.36,.022,.014]);
    }
    solid(glass,at,[0,2.08,.041],[3.42,3.04,.035]);
    for(const u of [-.86,.86])solid(seal,at,[u,2.08,.078],[.037,2.96,.065]);
    solid(seal,at,[0,3.57,.078],[3.42,.045,.065]);
  }
  for(const s of [-1,1]){
    solid(seal,at,[s*1.827,1.725,-.211],[.073,3.438,.525]);
    solid(metal,at,[s*1.856,1.739,.062],[.118,3.452,.456]);
    solid(metal,at,[s*1.833,1.735,.318],[.146,3.459,.076]);
    solid(seal,at,[s*1.765,1.733,.122],[.029,3.41,.347]);
  }
  solid(seal,at,[0,3.629,-.129],[3.832,.56,.607]);
  fold(metal,at,-1.927,1.927,[[3.399,-.337],[3.399,.094],[3.454,.12],[3.454,.254],
    [3.399,.28],[3.399,.457],[3.48,.482],[3.515,.482],[3.535,.19]]);
  solid(strip,at,[0,3.425,.221],[3.508,.052,.101]);
  for(const side of [-1,1])solid(metal,at,[side*1.904,3.467,.246],[.043,.134,.46]);
  for(let i=0;i<5;i++){
    const h=3.57+.065*i;
    fold(metal,at,-1.902,1.902,[[h,.133],[h-.026,.268],[h-.015,.278],[h+.017,.15]]);
  }
  solid(metal,at,[0,3.938,-.044],[3.852,.094,.75]);
  // A thin rain canopy and sill make the entrance legible from the courtyard
  // without introducing a slab across the doorway or its collision opening.
  solid(metal,at,[0,4.105,.48],[4.32,.14,1.18]);
  solid(seal,at,[0,4.025,1.06],[4.18,.045,.055]);
  solid(metal,at,[0,.16,.18],[4.16,.12,.56]);
  for(const u of [-1.35,0,1.35])solid(strip,at,[u,4.015,.32],[.09,.045,.09]);
}

function entryPlanter(garden:ReturnType<typeof gardenMaterials>, at:Face, offset:number, seed:number) {
  const shifted:Face=(u,y,out=0)=>at(u+offset,y,out);
  plantedEdge(garden,shifted,.18,1.62,seed);
}

function roofBalustrade(at:Face, rail:Members, glass:Members, cap:Members, floor:number, out:number, span:number) {
  const edge:Face=(u,y,depth=0)=>at(u,y,depth+out);
  solid(cap,edge,[0,floor+.08,0],[span,.12,.1]);
  solid(glass,edge,[0,floor+.58,0],[span-.16,.82,.026]);
  solid(cap,edge,[0,floor+1.04,0],[span,.08,.08]);
  for(const u of [-4.8,-2.4,0,2.4,4.8]){
    if(Math.abs(u)>span/2-.1)continue;
    solid(rail,edge,[u,floor+.57,0],[.055,1.05,.11]);
  }
}

function skyGardenRail(at:Face, rail:Members, cap:Members, floor:number, length:number, out=.56) {
  const edge:Face=(u,y,depth=0)=>at(u,y,depth+out);
  solid(cap,edge,[0,floor+.08,0],[length,.12,.08]);
  solid(rail,edge,[0,floor+.94,0],[length,.08,.08]);
  for(let u=-length/2+1;u<length/2-.2;u+=1.8)solid(rail,edge,[u,floor+.51,0],[.055,.98,.08]);
}

// The installation contractor identifies solar hot-water collectors on
// the top floor, separate from the fan enclosures. Racks sit below the
// existing +1.75 m trellis and face south, elevated at the northern edge.
function thermalRack(x:number,z:number,absorber:Members,trim:Members,rail:Members,pipe:Members) {
  const south=localFace(x,z,0), y=51.5, tilt=.297;
  const c=Math.cos(tilt),s=Math.sin(tilt);
  const surface:Face=(u,h,d=0)=>south(u,y+.714+h*c-d*s,d*c+h*s);
  solid(rail,surface,[0,0,0],[10.47,.102,2.14]);
  for(let i=0;i<8;i++){
    const u=(i-3.5)*1.3;
    solid(absorber,surface,[u,.053,0],[1.25,.026,2.038]);
    if(i<7)solid(trim,surface,[u+.65,.06,0],[.026,.029,2.101]);
  }
  for(const side of [-1,1]){
    solid(trim,surface,[side*5.2,.057,0],[.047,.03,2.124]);
    solid(trim,surface,[0,.062,side*1.048],[10.334,.032,.041]);
    pipe.strut(surface(-5.366,-.082,side),surface(5.366,-.082,side),.102,8);
    for(const end of [-1,1]){
      const start=surface(end*5.366,-.082,side);
      pipe.chain([start,[start[0]+end*.053,start[1]-.04,start[2]],
        [start[0]+end*.053,y+.146,start[2]]],.071,8);
      solid(rail,south,[end*5.419,y+.094,start[2]-z],[.17,.217,.195]);
    }
  }
  for(const u of [-4.62,-1.55,1.55,4.62]){
    const base=south(u,y+.16,-.79);
    for(const d of [-.79,.79]){
      solid(rail,south,[u,y+.094,d],[.26,.205,.315]);
      trim.strut(south(u,y+.182,d),surface(u,-.04,d),.071);
    }
    trim.strut(base,surface(u,-.045,.75),.056);
    rail.strut(surface(u,-.067,-1.01),surface(u,-.067,1.01),.07,4,.058);
  }
}

export function alibabaYTerraces(lots:Lot, material:MaterialFactory, _font:Font) {
  const {finish,complete}=exterior('Riverside Y',[-3980.2,9594],-Math.atan2(15.7,105.8),lots,material);
  const silver=finish('folded aluminium',0xd3d6d3,.53,.32,.026);
  const seal=finish('shadow joint',0x273235,.31,.55,.009);
  const lamp=finish('portal downlight',0xffefd8,.05,.28,2.18);
  const plate=finish('collector glass',0x234457,.38,.19,.009);
  const pipe=finish('insulated headers',0x55616a,.37,.42);
  const lawn=finish('roof lawn',0x709043,.02,.94,.008,'turf');
  const door=finish('portal low iron glass',0x5a7d83,.12,.2,.004,'clear',true);
  door.material.transparent=true;
  door.material.opacity=.52;
  door.material.depthWrite=false;
  const room=finish('portal interior shadow',0x111a1d,.02,.74,.008);
  const roomGlow=finish('portal interior warm line',0xffc98e,.05,.31,.44);
  const corridorRail=finish('roof corridor rail',0x56656a,.54,.37,.006);
  const corridorGlass=finish('roof corridor glass',0x7d9fa4,.12,.22,.003,'clear',true);
  corridorGlass.material.transparent=true;
  corridorGlass.material.opacity=.26;
  corridorGlass.material.depthWrite=false;
  const corridorCap=finish('roof corridor coping',0xc7ceca,.57,.34,.012);
  const garden=gardenMaterials(finish);
  // The entrance pair on each side is at the original 13.5 x 10.5 grid.
  for(const side of [-1,1]){
    const south=localFace(side*20.25,42,0);
    entrance(south,silver,seal,lamp,door,room,roomGlow);
    entryPlanter(garden,south,-2.72,side>0?21:31);
    entryPlanter(garden,south,2.72,side>0?22:32);
    const east=localFace(side*13.5,26.25,side*Math.PI/2);
    entrance(east,silver,seal,lamp,door,room,roomGlow);
    entryPlanter(garden,east,-2.72,side>0?23:33);
    entryPlanter(garden,east,2.72,side>0?24:34);
  }
  for(const [i,j] of [[1,3],[2,3],[0,7],[1,7]]){
    for(const d of [-1.95,1.95])thermalRack((i-3.5)*13.5,(3.5-j)*10.5+d,plate,silver,seal,pipe);
  }

  // Upper river terrace. Avoid the roof slots, existing trees, ventilation
  // plant and the rows of uprights at 13.5 and 10.5 metre intervals.
  const roof=localFace(46.65,-2.43,0);
  solid(garden.soil,roof,[0,47.071,0],[10.92,.17,18.8]);
  solid(lawn,roof,[0,47.172,0],[10.77,.064,18.66]);
  for(const side of [-1,1]){
    solid(silver,roof,[0,47.164,side*9.36],[10.904,.058,.042]);
    solid(silver,roof,[side*5.422,47.161,0],[.04,.059,18.67]);
  }
  // Timber meeting platform separated from the grass by a slot drain.
  const deck=localFace(46.654,8.273,0);
  solid(seal,deck,[0,47.05,0],[10.91,.149,2.248]);
  for(let n=0;n<16;n++){
    const cut=(n%3-1)*1.213;
    for(const [a,b] of [[-5.457,cut-.007],[cut+.007,5.457]]){
      solid(garden.wood,deck,[(a+b)/2,47.158,(n-7.5)*.141],[b-a,.083,.134]);
    }
  }
  solid(seal,roof,[0,47.07,9.487],[10.912,.158,.168]);
  for(let n=0;n<3;n++)solid(silver,roof,[0,47.159,9.43+n*.056],[10.876,.032,.022]);
  // The river edge is a walkable roof corridor. A low glass balustrade keeps
  // the sight line open while its coping and posts provide readable scale.
  roofBalustrade(roof,corridorRail,corridorGlass,corridorCap,47.22,9.02,10.76);
  roofBalustrade(roof,corridorRail,corridorGlass,corridorCap,47.22,-9.02,10.76);
  // Two planted returns layer the lawn edge without covering the existing
  // collector racks or the timber meeting platform.
  plantedEdge(garden,(u,y,out=0)=>roof(u,y,out-9.30),47.22,8.4,41);
  plantedEdge(garden,(u,y,out=0)=>roof(u,y,out+9.30),47.22,8.4,42);
  // The fourth occupied tier ends at +20.0 m. Reserve the sight line at
  // the axis of the river entrance and keep clear of the ground landscape.
  for(const j of [1,2,3,4,5,6]){
    plantedEdge(garden,localFace(52.69,(3.5-j)*10.5,-Math.PI/2),20.08,j===3||j===4?5.03:8.6,j);
  }
  for(const i of [2,3,4,5]){
    plantedEdge(garden,localFace((i-3.5)*13.5,22.37,Math.PI),20.08,8.26,i+11);
  }
  return complete();
}

// West half of the existing Z plan from south to north. Mirror about the
// court centre. These setback masks direct the vents only, never new walls.
const baseZ=['###..','.##..','.##..','###..','.##..','#####'];
const bridgeZ=['##...','###..','##...','##...','#####','##.##'];
const middleZ=['##...','###..','##...','##...','###..','##.##'];
const topZ=['###..','.##..','###..','.##..','.##..','#####'];
const shoulderZ=['###..','.##..','###..','.##..','.##..','###..'];
const roofZ=['.##..','.##..','.....','.....','.##..','.##..'];
const stagesZ=[baseZ,baseZ,baseZ,bridgeZ,bridgeZ,middleZ,topZ,topZ,shoulderZ,roofZ];
function zBay(i:number,j:number,k:number) {
  return stagesZ[k]?.[j]?.[Math.min(i,9-i)]==='#';
}

export function alibabaZIntakes(lots:Lot, material:MaterialFactory, _font:Font) {
  const {finish,complete}=exterior('SOM Z proposal',[-3986,9479],Math.PI/90,lots,material);
  const edge=finish('vent weather hood',0xc6cece,.55,.338,.021);
  const slot=finish('perimeter air gap',0x233137,.19,.62,.006);
  const vane=finish('vent louvres',0x63757b,.48,.341,.015);
  const fascia=finish('soffit nosing',0xb77c50,.085,.465,.036,'wood');
  const gardenRail=finish('sky garden rail',0x59696b,.5,.39,.005);
  const gardenCap=finish('sky garden coping',0xbfc7c2,.56,.35,.01);
  const garden=gardenMaterials(finish);

  // SOM describes a continuous facade ventilator at the foot of each floor.
  // Leave the entrance level clear. Break only at the original bay joints.
  for(let k=1;k<10;k++)for(let i=0;i<10;i++)for(let j=0;j<6;j++){
    if(!zBay(i,j,k))continue;
    const h=k*4.9;
    for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(zBay(i+di,j+dj,k))continue;
      const w=di?13:12.8, a=-w/2+.014,b=w/2-.014;
      const face=localFace((i-4.5+di*.5)*12.8,(2.5-j-dj*.5)*13,Math.atan2(-di,-dj));
      // Return the section around convex and re-entrant corners. At a bay
      // joint on a straight facade the two ends are parallel instead.
      const mitre=(s:number)=>{
        const u=i-s*dj,v=j+s*di;
        return !zBay(u,v,k)?1:zBay(u+di,v+dj,k)?-1:0;
      };
      const start=mitre(-1),end=mitre(1);
      const at:Face=(u,y,d=0)=>face(u+(u===a?-start:u===b?end:0)*d,h+y,d);
      fold(slot,at,a,b,[[.271,-.055],[.285,.02],[.525,.02],[.526,-.069]]);
      fold(edge,at,a,b,[[.508,.019],[.483,.194],[.518,.203],[.565,-.073]]);
      fold(edge,at,a,b,[[.268,.01],[.25,.172],[.28,.188],[.309,.013]]);
      for(const l of [.356,.443]){
        fold(vane,at,a,b,[[l+.005,.018],[l-.034,.136],[l-.018,.144],[l+.019,.018]]);
      }
      if(zBay(i,j,k-1))continue;
      // Only free overhangs get a timber return. The ceiling grids, lamps
      // and drip edges already exist further under the original cantilevers.
      fold(fascia,at,a,b,[[-.091,.019],[-.102,.117],[.142,.117],[.175,.01]]);
      for(let n=1;n<8;n++){
        solid(slot,at,[(n/8-.5)*w,.025,.12],[.012,.225,.014]);
      }
    }
  }

  // Planting stays on exposed terraces, away from the photovoltaic fields,
  // the public court at grade, its pergola and the existing specimen trees.
  for(const i of [3,4,5,6]){
    const terrace=localFace((i-4.5)*12.8,-14.18,0);
    plantedEdge(garden,terrace,24.6,7.24,i*3);
    skyGardenRail(terrace,gardenRail,gardenCap,24.6,7.24);
  }
  for(const s of [-1,1]){
    for(const z of [-6.5,6.5]){
      if(s>0&&z<0)continue;
      const terrace=localFace(s*26.86,z,s*Math.PI/2);
      plantedEdge(garden,terrace,14.8,8.36,7+s+z);
      skyGardenRail(terrace,gardenRail,gardenCap,14.8,8.36);
    }
  }
  return complete();
}
