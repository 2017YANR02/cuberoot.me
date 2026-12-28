import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { between, type Lot, type Plan, type Point } from './space-shanghai-block';
import { serviceKit, levels, pavement, way, type Service } from './space-bund-service-kit';
import { portico } from './space-bund-service-portico';
import { jiujiang } from './space-bund-service-jiujiang';
import { terraces } from './space-bund-service-roof';

// No. 15-1 (15甲). The old catalogue name identifies the original site.
// The 2022 project retained both street fronts. The current tenant-facing
// name on the river is 外滩国际. Do not use the former bronze service doors.
// Sources: ECADI completion photographs, Shanghai Green Building Report
// 2023, pp. 83–85, and the 2019 site plan published by Wenhui.
export function bundService(lots: Lot, material: MaterialFactory, font: Font) {
  const k = serviceKit(lots,material);
  const {plan, width, group} = k;
  const [court, northEast, northWest, back, elbow, notch, south, north] = plan;
  const east = between(north,court,5.74/court[1]);
  const west = between(south,notch,5.74/notch[1]);
  const turn = between(north,court,notch[1]/court[1]);
  const end = between(northEast,court,.17), rear = between(northWest,back,.114);
  portico(k,font);
  entranceHall(k,west,east,notch,turn);
  courtyard(k,east,turn,court,northEast);
  // The Jiujiang end has a lower street wall, then steps up before the
  // meeting of the two wings. The east end is a largely open stone screen.
  const lower: Plan = [west,east,court,northEast,northWest,back,elbow,notch];
  k.slab(lower,10.41,18.88,k.m.joints);
  k.slab([west,east,court,end,rear,back,elbow,notch],18.848,22.735,k.m.joints);
  k.slab([court,northEast,northWest,back,elbow,notch,turn],pavement-.46,pavement-.019,k.m.joints);
  k.slab([court,northEast,northWest,back,elbow,notch,turn],9.919,10.44,k.m.soffit);
  const gateEast=between(northEast,court,.061), gateWest=between(northWest,back,.041);
  k.slab([court,gateEast,gateWest,back,elbow,[-.36,20.63],[.41,42.88]],pavement-.052,10.062,k.m.joints);

  glassEnvelope(k,east,turn,court,end,northEast);
  // Return the south wall into the end pier. Its skew end cap would
  // otherwise sit within a millimetre of the river-facing stonework.
  secondaryWall(k,between(south,notch,.068/notch[1]),notch,22.67,6,true);
  secondaryWall(k,elbow,back,22.67,8);
  secondaryWall(k,back,rear,22.67,13);
  secondaryWall(k,rear,northWest,18.796,2);
  jiujiang(k,northEast,northWest,end,rear);
  terraces(k,west,east,turn,court,end,rear);
  const result=group();
  Object.assign(result.userData,{
    osmIds:[way], bundNumber:15.1, frontage:width, groundOpeningWidth:5.268,
    signTexts:['外滩国际','中山东一路','15-1'], facadeLighting:serviceLighting(k),
    reconstruction:'Bund International Building, 15-1. ECADI 2022 entrance, courtyard and terrace. Six floors, 27.32 m, upper storey set back.',
  });
  return result;
}

// Shared six-light pool. Most of the visible spill in the ECADI dusk
// photograph comes from inside the glass lobby, under the bridge.
function serviceLighting({width, datum, east}:Service) {
  const front=[-8.817,-3.521,3.521,8.817].map(x=>({
    position:east(x,4.985,8.391), target:east(x*.97,13.189,0),
    color:[1,.914,.807], intensity:77, distance:28, angle:.724, penumbra:.865,
  }));
  const entry=[-1,1].map(s=>({
    position:east(s*2.917,9.183,-4.796), target:east(s*3.291,1.441,-10.341),
    color:[1,.788,.51], intensity:264, distance:27.4, angle:1.044, penumbra:.731,
  }));
  return {width,height:23.268+datum,centre:east(0,10.881,-.283),lamps:[...front,...entry]};
}

// The north wall of the double-height lobby looks out onto the adjoining
// bank's south elevation. The lobby and the covered court have a continuous
// floor but distinct ceilings, with twin slots and flush bronze reveals.
function entranceHall(k: Service, south: Point, north: Point, back: Point, corner: Point) {
  const {east:f, box, pane, slab, m, line, curtain, rod} = k;
  const floor: Plan = [south,north,corner,back];
  slab(floor,-.955,-.021,m.floor);
  slab(floor,-.027,.003,m.polished);
  slab(floor,9.746,10.431,m.lobby);
  const side=line(north,corner);
  const count=8, pitch=side.w/count;
  for(let i=0;i<count;i++) {
    const x=(i+.5)*pitch;
    const door=i===1 || i===6;
    pane(side.f,x,door?2.715:.021,9.759,-.029,pitch-.01,m.rail);
    box(side.f,x,.002,.055,.022,pitch-.017,.089,m.black);
    box(side.f,i*pitch,.006,9.769,.017,.041,.141,m.black);
    if (door) {
      // The west pair is swung into the hall by bundServiceInterior.
      if (i === 1) for (const s of [-1,1]) {
        pane(side.f,x+s*pitch*.247,.04,2.692,-.014,pitch*.487,m.clear);
        rod(side.f,x+s*.102,.514,2.1,.051,.015,m.metal,10);
        for (const y of [.624,2.012]) box(side.f,x+s*.102,y-.019,y+.019,.06,.033,.107,m.black);
      }
      box(side.f,x,2.683,2.751,.028,pitch-.022,.129,m.black);
    }
  }
  for (const i of [0,2,5,7]) {
    const x=(i+.65)*pitch;
    box(side.f,x,.007,9.78,-.147,.792,.528,m.lobby);
    for (const s of [-1,1]) box(side.f,x+.361*s,-.01,9.756,-.123,.018,.577,m.bronze);
    for (const low of [.061,8.853,8.899]) box(side.f,x,low,low+.028,-.123,.794,.578,m.bronze);
  }
  for (const y of [5.33,9.571]) box(side.f,side.w/2,y-.052,y+.052,.016,side.w,.227,m.black);
  const end=line(corner,back);
  curtain(end.f,0,6.025,0,9.818,.002,5,0,true);
  const inner=line(back,corner), length=inner.w-6.018;
  const left=line(south,back);
  const rear={f:inner.f,w:length};
  for(const wall of [rear,left]) {
    const {f:inside,w}=wall;
    const count=wall===rear ? 9 : 8;
    box(inside,w/2,-.03,9.828,.422,w-.054,.504,m.lobby);
    for(let i=1;i<count;i++) {
      const x=i*w/count;
      box(inside,x,.021,9.749,.439,.011,.024,m.metal);
      if (wall===rear && (i===4 || i===6)) {
        box(inside,x,.001,2.828,.59,1.437,.217,m.bronze);
        box(inside,x,.054,2.769,.616,1.287,.073,m.transom);
        for(const s of [-1,1]) {
          box(inside,x+s*.312,.071,2.727,.63,.614,.048,m.polished);
          rod(inside,x+s*.086,.638,1.521,.697,.015,m.metal,8);
          for(const y of [.721,1.461]) box(inside,x+s*.086,y,y+.026,.707,.024,.082,m.metal);
        }
        box(inside,x,2.825,2.914,.604,1.473,.178,m.metal);
        box(inside,x,2.816,2.849,.609,1.357,.072,m.light);
      }
    }
    for(let i=1;i<8;i++) box(inside,w/2,i*1.217,i*1.217+.009,.434,w-.013,.026,m.metal);
    for(const y of [.087,8.83]) {
      box(inside,w/2,y-.087,y+.126,.477,w-.009,.081,m.bronze);
      box(inside,w/2,y+.09,y+.137,.495,w-.021,.066,m.metal);
    }
    box(inside,w/2,8.951,8.996,.455,w-.163,.087,m.light);
  }
  for(const x of [-10.91,-6.096,5.993]) {
    box(f,x,.002,9.796,-6.372,.828,.872,m.lobby);
    for (const s of [-1,1]) box(f,x+.351*s,.025,9.727,-6.361,.018,.898,m.bronze);
    for (const low of [.059,8.835,8.887]) box(f,x,low,low+.027,-6.347,.846,.923,m.bronze);
  }
  for (let i=0;i<6;i++) {
    const x=-9.16+i*3.33;
    box(f,x,9.677,9.761,-5.878,.085,14.237,m.black);
    box(f,x,9.67,9.689,-6.357,.035,13.129,m.light);
    box(f,x,.003,.007,-5.841,.016,14.349,m.metal);
  }
  for(let i=0;i<7;i++) {
    const z=-6.089-2.186*i;
    const w=21.315-i*.214;
    box(f,-.237-i*.129,.001,.006,z,w,.013,m.metal);
  }
  for (const z of [-6.12,-9.74,-14.124,-19.83]) {
    box(f,0,9.611,9.742,z,19.695,.103,m.black);
    for(let i=-4;i<=4;i++) for(const s of [-1,1])
      rod(f,i*2.152+.047*s,9.598,9.624,z-.051,.027,m.light,8);
  }
}

// The opening is cut out below the long bridge. From the west end the
// service court is a narrow view of the river and the Oriental Pearl.
function courtyard(k: Service, entrance:Point, start: Point, end: Point, corner:Point) {
  const {line, box, pane, m, curtain, slab} = k;
  const {f,w} = line(start,end);
  const depth=6.012;
  const steps=line(entrance,end), base=line(end,corner);
  box(base.f,base.w/2,pavement-.1,.034,.102,base.w,.289,m.grey);
  // The lobby doors and covered part of the court share a level.
  // Three stone rises end inside the edge of our own 0.9 m apron.
  for(let i=0;i<3;i++) {
    const lip=.164+i*.319, y=.002+i*pavement/3;
    const span=steps.w-.051;
    box(steps.f,span/2,pavement-.115,y-.033,lip,span,.378,m.grey);
    for(let j=0;j<21;j++) {
      const x=(j+.5)*span/21;
      box(steps.f,x,y-.044,y,lip+.014,span/21-.011,.327,m.floor);
    }
  }
  const returnWall=line([end[0]-depth,end[1]-.66],end);
  const office: Plan = [start,end,[end[0]-6.64,end[1]-.69],[start[0]-6.66,start[1]-.58]];
  slab(office,-.127,-.013,m.floor);
  for (const row of [0,1]) {
    const low=levels[row], high=row===0?6.3:9.927;
    curtain(f,.012,w-.022,low,high,-depth,16,row);
    curtain(returnWall.f,0,returnWall.w,low,high,0,5,row);
  }
  for(let i=0;i<15;i++) {
    const x=(i+.5)*w/15;
    box(f,x,-.019,.006,-.034,w/15-.011,depth-.069,i%3===2?m.grey:m.floor);
    box(f,x,9.851,9.946,-.022,w/15-.012,depth-.019,m.soffit);
    const joint=i*w/15;
    box(f,joint,9.842,9.855,-.053,.032,depth-.129,m.transom);
    if (i%2===0) for(let n=0;n<7;n++) box(f,joint,9.833,9.849,-.574-.647*n,.024,.433,m.light);
    if (i%3===1) box(f,joint,-.012,.009,-.073,.074,depth-.136,m.transom);
  }
  for (const z of [-.344,-5.48]) box(f,w/2,-.004,.013,z,w-.023,.11,m.transom);
  // Vertical stainless-steel beads pick up the frame edges at the far end.
  for(let i=0;i<6;i++) {
    const x=i*returnWall.w/5;
    box(returnWall.f,x,.102,9.83,.081,.012,.029,m.metal);
    if(i<5) pane(returnWall.f,x+returnWall.w/10,.734,9.63,.026,returnWall.w/5-.076,m.clear);
  }
}

function glassEnvelope(k: Service, near: Point, turn: Point, end: Point, shoulder: Point, north: Point) {
  const {line, box, m, east, curtain, width} = k;
  // Behind the colonnade, including the tall glazed return visible over
  // the bank when approaching along the Bund from the north.
  const tip: Point = [width/2-.06,1.038];
  const returnWall = line(tip,near);
  const side = line(near,turn);
  const undercroft = line(turn,end);
  const long = line(end,shoulder);
  const short = line(shoulder,north);
  const elevations = [side,undercroft,long,short];
  for(let row=0;row<5;row++) {
    const lo=levels[row], hi=row===4?22.284:levels[row+1];
    for (const wall of elevations) {
      if(row<2 && (wall===side || wall===undercroft)) continue;
      // The two top rows on the rear return share one stone surround.
      if(row===4 && (wall===short || wall===long)) continue;
      curtain(wall.f,.038,wall.w-.048,lo,hi,.031,Math.round(wall.w/1.383),row);
    }
    if(row<2) continue;
    curtain(east,-11.171,near[0]-.087,lo,hi,-5.685,16,row);
    curtain(returnWall.f,.008,returnWall.w-.008,lo,hi,-.015,4,row,true);
  }
  box(returnWall.f,returnWall.w/2,21.69,23.21,.046,returnWall.w+.045,.26,m.black);
  box(returnWall.f,returnWall.w/2,23.176,23.261,.079,returnWall.w+.081,.31,m.pale);
  for (const edge of [side,undercroft])
    box(edge.f,edge.w/2,22.244,22.791,.158,edge.w+.032,.294,m.stone);
  const lineD = line([width/2-.113,1.04],near);
  box(lineD.f,lineD.w/2,9.985,10.471,.053,lineD.w+.06,.221,m.black);
  box(lineD.f,lineD.w/2,18.425,18.935,.08,lineD.w+.05,.224,m.black);
}

// Restrained service elevations inside the narrow alleys. The notch in
// the south return is part of the original footprint, not a generic box.
function secondaryWall(k: Service, a: Point, b: Point, high: number, bays: number, gallery=false) {
  const {box, m, line, pane} = k;
  const {f,w}=line(b,a);
  const pitch=w/bays;
  const clearWidth=Math.min(2.174,pitch*.59);
  if (gallery) box(f,w/2,pavement-.062,23.203,.058,w,.394,m.grey);
  box(f,w/2,pavement-.07,.032,.14,w-.006,.184,m.grey);
  for (let i=0;i<bays;i++) {
    const x=pitch*(i+.5);
    for(let row=0;row<(high<19?4:5);row++) {
      const y=levels[row], ht=row===0?6.3:Math.min(high-y,4.2);
      const blank=i===0 || (i===bays-1 && (gallery || row%2===1));
      const mechanical = (i%5===3 || (bays===2&&i===0)) && row>0;
      box(f,x,y+.009,y+ht-.008,.127,pitch-.017,.142,m.grey);
      if (blank) continue;
      const u=y+(row===0?.38:.845), top=y+ht-.574;
      const ww=clearWidth*(mechanical?.77:1);
      pane(f,x,u,top,.152,ww,mechanical?m.black:(row*5+i)%7===1?m.lit:m.glass);
      for(const s of [-1,1]) box(f,x+s*ww/2,u-.037,top+.069,.259,.114,.18,m.stone);
      box(f,x,u-.12,u+.024,.302,ww+.217,.201,m.pale);
      box(f,x,top-.052,top+.109,.26,ww+.131,.169,m.stone);
      if(mechanical) {
        for(let j=0;j<9;j++) box(f,x,u+.103+j*.287,u+.16+j*.287,.223,ww,.102,m.metal);
      } else {
        box(f,x,u,top,.191,.059,.069,m.black);
        box(f,x,top-.82,top-.773,.197,ww,.064,m.black);
      }
    }
  }
  box(f,w/2,high-.187,high+.012,.261,w+.033,.34,m.stone);
  for (const x of [.34,w-.34]) {
    k.rod(f,x,pavement-.17,high-.15,.228,.061,m.metal,8);
    for(let y=1.17;y<high;y+=4.2) box(f,x,y,y+.069,.305,.148,.21,m.metal);
  }
}
