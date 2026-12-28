import * as THREE from 'three';
import { localFace, ribbon, type Plan } from './space-shanghai-block';
import { arc, depth, floors, pair, range, rect, street, type Kit } from './space-bund-rock-museum-kit';
import type { Vec3 } from './space-state';

// The entrance lobbies and three upper levels preserve the sightlines
// through the building. Rotating exhibitions are left out.
function slabOpenings(i:number): Plan[] {
  const stair=rect(2.74,-5.703,5.804,i===5?-3.481:-1.469);
  if (i===0 || i===6) return [];
  if (i===4) return [stair,
    [...arc(-1.577,-21.374,.638,Math.PI,1.5*Math.PI,7), ...arc(1.577,-21.374,.638,1.5*Math.PI,2*Math.PI,7),
      ...arc(1.577,-8.038,.638,0,.5*Math.PI,7),...arc(-1.577,-8.038,.638,.5*Math.PI,Math.PI,7)]];
  if (i===5) return [stair,rect(-1.976,-22.019,1.976,-7.941)];
  return [stair];
}

function groundHall(k: Kit) {
  const {g,cyl,m}=k;
  // Maple shelving, exposed beams and a low counter as seen through the
  // entrance. Preserve the clear path between the two banks of doors.
  for (const x of [-4.27,4.271]) for(const d of [11.89,17.994]) {
    g.box([.619,3.883,.623],[x,2.448,-d],m.plaster);
    g.box([.648,.187,.647],[x,.629,-d],m.zinc);
  }
  for(const x of [-4.273,-1.74,1.74,4.273])
    g.box([.24,.345,18.103],[x,4.109,-17.963],m.plaster);
  for(const j of range(7)) {
    const d=7.014+j*3.046;
    g.box([11.721,.307,.322],[0,4.109,-d],m.plaster);
    for(const s of pair) {
      cyl([s*2.683,4.241,-d+1.471],.165,.158,m.chalk);
      cyl([s*2.683,4.147,-d+1.471],.122,.028,m.light);
    }
  }
  for(const s of pair) {
    g.box([3.915,3.852,.402],[s*3.985,2.444,-8.963],m.plaster);
    g.box([3.729,3.861,.384],[s*4.021,2.459,-24.178],m.plaster);
    // Keep the opening at the foot of the south museum stair.
    const wall=s>0?3.119:4.186;
    g.box([.291,3.777,wall],[2.737*s,2.391,wall/2-8.851],m.plaster);
    g.box([.097,.069,16.914],[4.685*s,3.924,-16.432],m.black);
    for(const i of range(6)) {
      const z=-9.337-i*2.685;
      g.beam([4.685*s,3.905,z],[4.619*s,3.742,z],.084,m.black,.084,true);
      g.beam([4.625*s,3.749,z],[4.611*s,3.723,z],.062,m.light,.062,true);
    }
  }
  g.box([4.087,.918,.739],[-.818,.999,-7.786],m.black);
  g.box([4.133,.073,.796],[-.818,1.46,-7.78],m.wood);
  for (const x of [-2.607,.789]) g.box([.413,.152,.308],[x,1.561,-7.777],m.ink);
  for(const d of [11.844,16.94,22.028]) {
    for(const s of pair) {
      const x=s*2.506;
      for (const h of [.637,.992,1.352]) g.box([.841,.061,3.259],[x,h,-d],m.wood);
      for (const i of range(6)) g.box([.791,.713,.039],[x,.982,-d+1.584-i*.634],m.wood);
      for (const j of range(4)) g.box([.369,.078,.459],[x+.104,1.421,-d+1.169-.715*j],j%2?m.floor:m.chalk);
    }
  }
  // The shop fittings are low enough for the plaza and foyer to read as
  // connected, even when looking through the glazing from the sidewalk.
  for (const s of pair) {
    g.box([.247,3.969,6.856],[s*2.453,2.508,-27.745],m.plaster);
    g.box([.262,17.513,5.19],[s*2.422,13.199,-28.948],m.plaster);
  }
  g.box([.282,3.819,7.451],[-2.995,2.431,-5.061],m.plaster);
  for(const x of [-1.487,0,1.487]) {
    cyl([x,4.282,-3.781],.211,.12,m.plaster);
    cyl([x,4.217,-3.781],.142,.035,m.light);
  }
}

function upperGalleries(k:Kit) {
  const {g,m,box}=k;
  for (const i of [1,2,3,4]) {
    const lo=floors[i], hi=floors[i+1], h=hi-lo-.171;
    g.box([.303,h,4.796],[-2.974,lo+h/2,-3.378],m.plaster);
    for(const s of pair) {
      g.box([4.396,h,.259],[3.702*s,lo+h/2,-5.814],m.plaster);
      g.box([4.374,h,.222],[3.69*s,lo+h/2,-24.2],m.plaster);
      g.box([.285,h,2.144],[s*2.407,lo+h/2,-25.25],m.plaster);
      if (i!==1) g.box([4.288,.184,.144],[s*3.692,lo+.056,-5.978],m.zinc);
      for (const d of [11.97,18.027]) {
        if (i===1) k.cyl([s*4.157,lo+h/2,-d],.328,h,m.plaster);
        else g.box([.389,h,.393],[s*4.157,lo+h/2,-d],m.plaster);
      }
      if (i!==1) {
        box(street,s*1.823,lo+.444,-1.566,1.837,.409,.528,m.zinc);
        box(street,s*1.823,lo+.824,-1.337,1.831,.427,.103,m.ink);
        box(street,s*1.823,lo+.131,-1.567,1.772,.278,.443,m.ink);
      }
      box(street,s*1.315,hi-.517,-1.281,.478,.094,.112,m.black);
      box(street,s*1.315,hi-.557,-1.299,.417,.029,.099,m.light);
      g.box([.169,.311,18.342],[s*2.514,hi-.317,-15.085],m.plaster);
      g.box([.061,.052,17.292],[s*2.516,hi-.485,-15.094],m.zinc);
      for(const j of range(5)) {
        const z=-8.724-j*3.226;
        g.beam([s*2.514,hi-.509,z],[s*2.627,hi-.672,z],.091,m.black,.091,true);
        g.beam([s*2.622,hi-.666,z],[s*2.635,hi-.687,z],.078,m.light,.078,true);
      }
    }
    g.box([3.017,h-2.473,.247],[0,lo+(h+2.473)/2,-5.814],m.plaster);
    for(const d of [4.143,8.271,11.282,14.243,17.316,20.404,26.297,29.611]) {
      if(i===4 && d>26.4) continue;
      if(i>=3 && d>7 && d<22) {
        for(const s of pair) g.box([3.466,.278,.274],[4.212*s,hi-.312,-d],m.plaster);
      } else if (d<5) {
        g.box([8.492,.231,.274],[-1.531,hi-.297,-d],m.plaster);
      } else g.box([11.77,.231,.274],[0,hi-.297,-d],m.plaster);
    }
    for(const s of pair) {
      g.box([.168,.281,i===4?1.933:5.222],[1.109*s,hi-.32,i===4?-25.313:-28.819],m.plaster);
      const z=i===4?-24.918:-28.654;
      g.box([.161,.041,.121],[s*1.109,hi-.469,z],m.ivory);
    }
  }
  const upper=floors[4];
  g.box([1.836,.949,.092],[0,upper+.461,-1.332],m.ink);
  g.box([1.812,.454,.447],[0,upper+.227,-1.61],m.zinc);
  for(const s of pair) {
    // Bench and two reading desks below the fanlight in the west lobby.
    const x=s*1.233;
    g.box([1.897,.098,.772],[x,upper+.729,-2.837],m.zinc);
    for(const a of pair) {
      g.box([.074,.696,.748],[x+.886*a,upper+.347,-2.837],m.black);
      g.box([.471,.019,.284],[x+.245*a,upper+.784,-2.883],a===s?m.slab:m.trim);
    }
    for(const y of [.178,.398,.639,.879,1.059])
      g.box([.033,y>1?.061:.021,13.436],[s*2.237,upper+y,-14.71],m.black);
    for (const i of range(11))
      g.box([.034,1.063,.034],[s*2.231,upper+.527,-8.019-i*1.337],m.black);
    for(const y of [.178,.398,.639,.879,1.059])
      g.box([3.178,y>1?.061:.021,.036],[0,upper+y,-14.705+s*7.323],m.black);
    for(const a of pair) {
      const angle=a<0?Math.PI/2:0;
      const start=s>0?angle:angle+Math.PI;
      for (const y of [.19,.421,.661,.901,1.059]) {
        const path=arc(1.582*s*a,-14.705+s*6.677,.665,start,start+Math.PI/2,6);
        for(const [i,p] of path.slice(1).entries())
          g.beam([path[i][0],upper+y,path[i][1]],[p[0],upper+y,p[1]],y>1?.055:.022,m.black);
      }
      g.box([.037,1.061,.031],[a*1.582,upper+.526,-14.704+s*7.316],m.black);
    }
  }
}

function roofLight(k: Kit) {
  const {g,m,cut,box,sheet}=k;
  // The continuous slot between the two sixth-floor library aisles rises
  // above the parapet. Section AA shows a single slope to the glass.
  const x=2.072, d0=7.943, d1=22.019, y0=floors[5], y1=26.788;
  const ceiling=(u:number)=>y1+.087*(u+x);
  const apertures = range(7).map(i=>rect(8.456+1.966*i,y0+.026,9.626+1.966*i,y0+2.573));
  for(const s of pair) {
    const side=localFace(x*s,0,-Math.PI/2);
    cut(side,rect(d0,y0,d1,ceiling(s*x)),s>0?-.177:0,.177,m.plaster,apertures);
    box(side,(d0+d1)/2,(ceiling(s*x)+25.475)/2,.009*s,d1-d0-.019,ceiling(s*x)-25.54,.035,m.lime);
    box(side,(d0+d1)/2,ceiling(s*x),-.087*s,d1-d0+.094,.158,.241,m.zinc);
    for(const hole of apertures) {
      const d=(hole[0][0]+hole[1][0])/2;
      sheet(side,d,23.259,-.094*s,1.174,2.551,m.glass);
      box(side,d,y0+2.579,-.105*s,1.186,.075,.128,m.zinc);
      for(const a of pair) box(side,d+.564*a,23.244,-.101*s,.048,2.55,.116,m.zinc);
    }
    for(const d of [11.97,17.96]) g.box([.392,3.498,.367],[s*4.029,23.708,-d],m.plaster);
    g.box([.254,.306,18.738],[s*4.027,25.218,-15.624],m.plaster);
    g.box([.053,.051,17.641],[s*4.013,25.055,-15.086],m.zinc);
    for(const j of range(9)) {
      g.box([3.971,.252,.146],[s*4.021,25.219,-7.02-j*1.985],m.plaster);
      const z=-7.349-j*1.973;
      g.beam([s*4.012,25.06,z],[s*4.116,24.894,z],.103,m.plaster,.103,true);
      g.beam([s*4.11,24.904,z],[s*4.124,24.88,z],.081,m.light,.081,true);
    }
  }
  for(const [i,d] of [d0,d1].entries()) {
    const edge=x-.085;
    const gable:Plan=[[-edge,y0],[edge,y0],[edge,ceiling(edge)],[-edge,ceiling(-edge)]];
    const windows=pair.map(s=>rect(s*.963-.615,22.504,s*.963+.615,24.641));
    cut(street,gable,-d-(i===0?.156:.009),.173,m.plaster,windows);
    cut(street,[[-x,25.54],[x,25.54],[x,ceiling(x)-.035],[-x,ceiling(-x)-.035]],
      i===0?-d+.016:-d-.054,.047,m.lime);
    for (const s of pair) {
      const z=-d+(i===0?-.087:.071);
      sheet(street,s*.963,23.573,z,1.234,2.145,m.glass);
      for(const a of pair) {
        box(street,s*.963+a*.596,23.573,z,.043,2.152,.081,m.black);
        box(street,s*.963,23.573+a*1.057,z,1.227,.041,.091,m.black);
      }
    }
  }
  const along=(u:number):Vec3[]=>[[u,ceiling(u)-.05,-d0],[u,ceiling(u)-.05,-d1]];
  ribbon(g,along(x),along(-x),m.glass);
  for(const i of range(8)) {
    const d=d0+i*(d1-d0)/7;
    g.beam([-x,ceiling(-x),-d],[x,ceiling(x),-d],.107,m.zinc,.145);
    if (i!==7) for(const s of pair)
      g.beam([s*.716,ceiling(s*.716)-.028,-d],[s*.716,ceiling(s*.716)-.028,-d-(d1-d0)/7],.049,m.zinc);
  }
}

function roofEdges(k:Kit) {
  const {g,m}=k;
  const level=floors[6];
  // The roof guard in section AA is inboard of the coping. Its eastern
  // end returns to the stairs and leaves a clear route to the service door.
  const guard:Plan=[[2.817,-25.738],[-5.462,-25.738],[-5.462,-3.841],[5.462,-3.841],[5.462,-24.093]];
  for(const [i,[x,z]] of guard.slice(1).entries()) {
    const [u,v]=guard[i], n=Math.ceil(Math.hypot(x-u,z-v)/1.6);
    for (const step of range(n)) {
      const a=u+(x-u)*step/n, b=v+(z-v)*step/n;
      g.box([.053,1.019,.053],[a,level+.509,b],m.zinc);
      g.box([.151,.063,.156],[a,level+.028,b],m.trim);
    }
    for (const y of [.128,.538,1.015]) {
      const w=y===1.015?.058:.035;
      g.beam([u,level+y,v],[x,level+y,z],w,m.zinc);
    }
  }
  // Flashing and the continuous gutter under the low side of the rooflight.
  for(const s of pair) {
    g.box([.095,.157,14.275],[s*2.085,level+.061,-14.981],m.zinc);
    g.box([4.218,.153,.097],[0,level+.059,-14.981+s*7.051],m.zinc);
    g.box([.241,.039,14.487],[s*2.189,level+.013,-14.981],m.trim);
    g.box([4.61,.041,.24],[0,level+.016,-14.981+s*7.187],m.trim);
    g.box([.085,.141,22.749],[s*5.807,level+.056,-14.608],m.trim);
    for(const j of range(10)) {
      const d=5.141+2.104*j;
      const w=d<7.6||d>22.1?5.729:3.466;
      g.box([w,.017,.021],[s*(5.747-w/2),level+.003,-d],m.lime);
    }
  }
  g.box([.153,.093,14.122],[-2.151,26.709,-14.981],m.zinc);
  for(const d of [8.057,21.903]) {
    k.cyl([-2.149,26.122,-d],.059,1.179,m.zinc);
    k.cyl([-2.149,25.697,-d],.084,.137,m.zinc);
  }
}

export function galleries(k:Kit) {
  const {g,m}=k;
  for (const [i,y] of floors.entries()) {
    const outline=rect(-5.986,i<5?-depth+.259:-26.447,5.986,i===6?-3.166:i===0?-.731:-1.081);
    const voids=i===6?[rect(-1.958,-21.985,1.958,-7.993)]:slabOpenings(i);
    const slab={points:outline,holes:voids};
    g.extrude(slab,y-(i===0?.721:.181),i===0?.721:.181,m.floor);
    if(i>0) {
      const soffit=new THREE.ShapeGeometry(k.profile(outline,voids)).rotateX(Math.PI/2);
      g.add(soffit,m.plaster,[0,y-.191,0]);
    }
  }
  groundHall(k);
  // The museum library group supplies the flights within these openings.
  upperGalleries(k);
  roofLight(k);
  roofEdges(k);
}
