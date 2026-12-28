import * as THREE from 'three';
import { block, front, length, offsetPoint, onFace, panel, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The east end of the Yangshupu Waterworks boardwalk, just upstream of the
// bend. The 12 m shell belongs to skyline-261218.json.gz, not the foreground
// lot index. Preserve its four surveyed edges and its estimated roof level.
// https://www.openstreetmap.org/way/1370141576
// https://www.shanghai.gov.cn/sjbmkf/20220830/bf3ddbacf61e44a9abb23eb31f6cd71d.html
const anchor: Point = [2337.5, 197.975];
const footprint: Plan = [[2325,195.2], [2348.6,191.9], [2350,200.4], [2326.4,204.4]];
const plan: Plan = footprint.map(([x,z]) => [x-anchor[0], z-anchor[1]]);
const river = front(plan[2],plan[3]);
const span = length(plan[2],plan[3]);
const roof = 12;

// Two views of the same ten bays. Sill, springing, oculus and projection
// depths are photo estimates scaled to the river wall and the existing roof.
// https://www.ly.com/travels/907267.html
// https://hot.online.sh.cn/content/2021-05/14/content_9756478_4.htm
const pitch = (span-.96)/10;
const sill = 1.02, spring = 3.16, eye = 9.27;

function pointedHead(u: number, trim: number) {
  const half = .64+trim, rise = .84+trim;
  return Array.from({length: 11}, (_,i) => {
    const t = 1-Math.abs(i-5)/5;
    return new THREE.Vector2(u+Math.sign(i-5)*half*(1-t*t), spring+rise*t*(1.25-.25*t));
  });
}

function lancet(u: number, trim: number) {
  const head = pointedHead(u,trim);
  const base = sill-trim*.4;
  return new THREE.Shape([new THREE.Vector2(head[0].x,base), ...head, new THREE.Vector2(head[10].x,base)]);
}

function octagon(u: number, radius: number) {
  return new THREE.Shape(Array.from({length: 8}, (_,i) => {
    const angle = i*Math.PI/4;
    return new THREE.Vector2(u+radius*Math.cos(angle),eye+radius*Math.sin(angle));
  }));
}

export const waterworksDetail: ShanghaiSite = {
  key: 'yangshupuWaterworksFacade',
  ways: [],
  build(lots,material) {
    const {g,finish,group} = block('Yangshupu Waterworks river elevation', anchor, lots, material);
    const grey = exteriorFinish(finish('blue brick',0x574e4c,.02,.85,.036),'brick');
    const red = exteriorFinish(finish('red brick dressings',0xaf5235,.025,.78,.064),'brick');
    const stone = finish('lime render',0xead9be,.025,.76,.14);
    const frame = finish('painted timber',0x633328,.055,.59,.054);
    const iron = finish('drains and planter',0x363638,.44,.58,.038);
    const glass = finish('recessed lights',0x354957,.16,.28,.13);
    const warm = finish('occupied lights',0xb49369,.11,.34,.37);
    const leaves = finish('border planting',0x6c7445,0,.92,.035);
    const face = (shape: THREE.Shape, from: number, to: number, m: THREE.Material) => {
      const part = new THREE.ExtrudeGeometry(shape,{depth:to-from,bevelEnabled:false});
      onFace(g,river,part.translate(0,0,from),m);
    };
    const half = span/2;
    const skin = new THREE.Shape([
      new THREE.Vector2(-half,.05), new THREE.Vector2(half,.05),
      new THREE.Vector2(half,roof), new THREE.Vector2(-half,roof),
    ]);
    // Open the cladding and both brick surrounds. Keep the glazing in front
    // of the horizon wall, behind the actual jambs and recessed upper rims.
    for (let i=0; i<10; i++) {
      const u = (i-4.5)*pitch;
      skin.holes.push(lancet(u,.16),octagon(u,.74));
      const surround = lancet(u,.19);
      surround.holes.push(lancet(u,0));
      face(surround,.025,.235,red);
      const hood = new THREE.Shape([...pointedHead(u,.29),...pointedHead(u,.18).reverse()]);
      face(hood,.17,.32,stone);
      const rim = octagon(u,.78);
      rim.holes.push(octagon(u,.505));
      face(rim,.024,.284,red);
      face(octagon(u,.56),.03,.061,glass);
      face(lancet(u,.06),.03,.063,i===2 || i===7 ? warm : glass);
      panel(g,river,[.058,spring+.84-sill,.068],[u,(spring+.84+sill)/2,.091],frame);
      panel(g,river,[1.32,.083,.09],[u,spring,.103],frame);
      panel(g,river,[1.32,.045,.068],[u,(sill+spring)/2,.088],frame);
      panel(g,river,[1.78,.112,.39],[u,sill-.071,.19],stone);
      panel(g,river,[.041,1.014,.053],[u,eye,.083],frame);
      panel(g,river,[1.01,.04,.054],[u,eye+.035,.09],frame);
      if (i<9) panel(g,river,[pitch-1.82,.095,.17],[u+pitch/2,spring,.244],stone);
    }
    face(skin,-.018,.19,grey);

    // Follow the slightly skew lot all the way round with mitred courses.
    // The rear faces retain their original openings.
    const closed = [plan[3],...plan,plan[0]];
    const offset = (distance: number) => plan.map((_,i) => offsetPoint(closed,i+1,-distance));
    function course(y: number, h: number, outer: number, m: THREE.Material, inner = -.022) {
      g.extrude({points:offset(outer),holes:[offset(inner)]},y,h,m);
    }
    // The skyline wall starts at -0.65. Between the lot and the separate
    // footway the city ground is at -1. Seat the plinth below that plane.
    const footing = -1.02-g.group.position.y;
    course(footing,.55-footing,.218,grey);
    for (const y of [6.07,11.32]) {
      course(y,.182,.224,red);
      course(y+.177,.067,.268,stone);
    }
    course(roof-.55,.71,.21,grey,-.26);
    course(roof+.14,.078,.239,red,-.278);
    for (let edge=0; edge<4; edge++) {
      const a = plan[edge], b = plan[(edge+1)%4];
      const f = front(a,b), width = length(a,b);
      const bays = edge%2 ? 7 : 20;
      const step = (width-(edge%2 ? 1.24 : .24))/(bays-1);
      for (let j=0; j<bays; j++) {
        const u = (j-(bays-1)/2)*step;
        panel(g,f,[.65,.56,.435],[u,roof+.47,-.013],grey);
        panel(g,f,[.71,.085,.507],[u,roof+.787,-.013],red);
      }
      for (const sign of [-1,1]) {
        const u = sign*(width/2-.108);
        panel(g,f,[.684,10.93,.265],[u,5.95,.098],red);
        if (edge===2) {
          panel(g,f,[pitch*.5-.43,.095,.17],[sign*(half-(pitch*.5-.43)*.5),spring,.244],stone);
          for (let j=0; j<36; j++)
            panel(g,f,[.172,.127,.068],[u-sign*.41,.79+j*.294,.205],red);
        }
      }
    }
    for (let i=-2; i<=2; i++) {
      const u = i*2*pitch;
      panel(g,river,[.64,1.01,.623],[u,11.481,.467],grey);
      panel(g,river,[.695,.106,.681],[u,11.997,.47],red);
    }
    const pipe = 4*pitch;
    g.beam(river(pipe,.29,.423),river(pipe,11.66,.423),.115,iron,.115,true);
    g.beam(river(pipe,11.66,.423),river(pipe,11.9,.14),.133,iron,.133,true);
    for (const y of [1.15,3.66,6.53,9.74,11.39])
      panel(g,river,[.163,.082,.306],[pipe,y,.344],iron);

    // A shallow planted sill bed stays on the building side of way/806275577.
    const bedBottom = footing+.01, bedTop = .442;
    panel(g,river,[span-.5,bedTop-bedBottom,.62],[0,(bedTop+bedBottom)/2,.516],iron);
    panel(g,river,[span-.62,.142,.52],[0,.48,.514],leaves);
    for (let i=0; i<10; i++) {
      const u = (i-4.5)*pitch;
      g.beam(river(u,.535,.545),river(u,.8,.406),.068,iron);
      panel(g,river,[.274,.093,.17],[u,.797,.41],iron);
      panel(g,river,[.224,.029,.096],[u,.85,.413],warm);
    }
    return group();
  },
};
