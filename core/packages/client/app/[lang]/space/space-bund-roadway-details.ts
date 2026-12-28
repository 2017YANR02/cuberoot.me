import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, front, length, localFace, onFace, panel, wordmark, type block, type Point } from './space-shanghai-block';
import names from './space-shanghai-inscriptions.json';
import { local, move, roadLevel, sideStreets, unit, type RoadwayPlan } from './space-bund-roadway-plan';

type Works = ReturnType<typeof block>;

// Removable rail panels beside the former North-China Daily News building.
// The other street views show paired yellow lines, not a continuous fence
// between opposing vehicles. Keep the feet on the western sidewalk.
function crowdBarriers({g,finish}: Works, plan: RoadwayPlan, font: Font) {
  const tube=finish('galvanised rails',0x93999a,.54,.47,.046);
  const feet=finish('rubber pads',0x292d31,.02,.91,.018);
  const panelWhite=finish('rail enamel',0xe2e3da,.16,.51,.085);
  const policeBlue=finish('rail lettering',0x194c91,.07,.54,.081);
  const red=finish('no entry roundels',0xc73434,.12,.53,.106);
  const base=.21; // west paving at Y = -0.44
  // The May 2025 view shows two blank panels in front of the lamp
  // bearing the Jiujiang sign, then four police plates to its south.
  for (let i=0;i<6;i++) {
    const z=1464.22+2.28*i;
    const edge=plan.curb(1,z), tangent=unit(plan.curb(1,z-1),plan.curb(1,z+1));
    const centre=move(edge,[-tangent[1],tangent[0]],.413);
    const a=local(move(centre,tangent,-1.085)), b=local(move(centre,tangent,1.085));
    const f=front(a,b);
    const run=(u:number,v:number,x:number,y:number,w=.036) =>
      g.beam(f(u,base+v),f(x,base+y),w,tube,w,true);
    // Bent galvanised tubing with a radiused top return and two A-feet.
    run(-1.002,1.071,1.002,1.071);
    run(-1.079,.212,1.079,.212,.031);
    for (const side of [1,-1]) {
      run(side*1.085,.213,side*1.085,.988);
      const bend=new THREE.TorusGeometry(.083,.018,8,7,Math.PI/2);
      if (side<0) bend.rotateZ(Math.PI/2);
      onFace(g,f,bend.translate(side*1.002,base+.988,0),tube);
      const x=side*.914;
      for (const depth of [1,-1]) {
        g.beam(f(x,base+.21),f(x,base+.026,depth*.203),.032,tube,.032,true);
        panel(g,f,[.067,.024,.085],[x,base+.012,depth*.205],feet);
      }
      panel(g,f,[.054,.038,.446],[x,base+.037,0],tube);
    }
    for (let k=-6;k<=6;k++) run(k*.154,.215,k*.154,1.069,.016);
    for (const face of [f, front(b,a)]) {
      panel(g,face,[1.925,.261,.016],[0,base+.688,.025],panelWhite);
      for (const u of [-.925,.925]) for (const v of [.59,.79])
        onFace(g,face,new THREE.CircleGeometry(.009,8).translate(u,base+v,.036),tube);
      if (i<2) continue;
      wordmark(g,face,font,names.bundPolice,[-.56,base+.688,.036],.452,.151,policeBlue,{depth:.003,weight:0,spacing:.53});
      wordmark(g,face,font,names.bundPoliceEn,[.51,base+.688,.036],.686,.131,policeBlue,{depth:.003,weight:0,spacing:.069});
      onFace(g,face,new THREE.CircleGeometry(.096,32).translate(-.057,base+.688,.036),red);
      panel(g,face,[.14,.032,.002],[-.057,base+.688,.039],panelWhite);
    }
  }
}

// The round iron cover interrupts one bar of the Dianchi Road crossing.
// Its frame fits a matching circular cut in the painted stripe.
export const dianchiRim=.365;
function ironCover({g,finish}: Works) {
  const {a,b}=sideStreets.find(c=>c.id===11624193)!;
  const [x,z]=local(between(a,b,4.5/8));
  const collar=finish('casting gap',0x2a2e30,.28,.83,.021);
  const metal=finish('cast iron',0x4a4c4c,.43,.69,.036);
  const ridges=finish('worn iron edges',0x6d6c65,.54,.53,.049);
  g.add(new THREE.CylinderGeometry(dianchiRim,dianchiRim,.025,48),collar,[x,roadLevel-.010,z]);
  g.add(new THREE.RingGeometry(.342,.36,48).rotateX(-Math.PI/2),ridges,[x,roadLevel+.004,z]);
  g.add(new THREE.CylinderGeometry(.323,.328,.016,48),metal,[x,roadLevel-.002,z]);
  g.add(new THREE.RingGeometry(.294,.307,48).rotateX(-Math.PI/2),ridges,[x,roadLevel+.007,z]);
  const f=localFace(x,z,.49);
  for (let row=-4;row<=4;row++) for (let j=-4;j<=4;j++) {
    const u=(j+Math.abs(row%2)*.5)*.067, v=row*.062;
    if (Math.hypot(u,v)>.258 || (Math.abs(row)===3 && Math.abs(j)<2)) continue;
    panel(g,f,[.042,.004,.018],[u,roadLevel+.007,v],ridges);
  }
  for (const sign of [-1,1]) panel(g,f,[.073,.002,.028],[0,roadLevel+.0065,sign*.204],collar);
}

export function roadwayDetails(site: Works, plan: RoadwayPlan, font: Font) {
  crowdBarriers(site,plan,font);
  ironCover(site);
  const {g,finish}=site;
  // The recessed light strips between successive bars at both Nanjing
  // crossings have opal covers. No timing state is added to the car graph.
  const gasket=finish('crossing recess',0x363d3e,.09,.84,.029);
  const frame=finish('lens bezel',0x858883,.57,.38,.063);
  const lens=finish('opal crossing strips',0xe4decc,.09,.49,.38);
  return (a:Point,b:Point) => {
    const f=front(local(a),local(b)), w=length(a,b);
    panel(g,f,[w,.028,.156],[0,roadLevel-.012,0],gasket);
    panel(g,f,[w-.018,.01,.133],[0,roadLevel,0],frame);
    panel(g,f,[w-.078,.006,.106],[0,roadLevel+.005,0],lens);
    for (const end of [-1,1]) g.add(new THREE.CylinderGeometry(.008,.008,.005,6),gasket,f(end*(w/2-.023),roadLevel+.004));
  };
}
