import { front, length, localFace, type Face, type Plan } from './space-shanghai-block';
import {
  bay, east, frontStart, frontWidth, grade, level, office, pi, pitch, roof, sides,
  third, west, windowA, windowB, type Tailong,
} from './space-shanghai-pudong-tailong-kit';

const eastEdge = 46.62, southEdge = 55.22;
// The south elevation in the scale model has a narrow projecting leaf.
// It terminates over the podium, west of the light well.
const leaf = 11.45, projection = .627;
const north = localFace(0, 0, pi);
const ridge: Plan = [
  [0,0],[21.87,0],[21.87,9.31],[29.2,9.31],[29.2,39.31],
  [eastEdge,39.31],[eastEdge,southEdge],[leaf,southEdge],
  [leaf,southEdge+projection],[0,southEdge+projection],
];

// One UV unit per office light, independent of bay width and orientation.
// The continuous shadow box at each slab runs behind the projecting fins.
// Only clear glass occupies the furnished stretch of the twelfth floor.
function wall(k: Tailong, f: Face, start: number, width: number, n: number, offset: number,
  type: 'river' | 'rib' | 'light' | 'return' = 'light', continues = false) {
  const { m, pane, panel } = k;
  const rib = type === 'rib', glazed = type === 'river', recessed = type === 'return';
  const middle = start + width / 2, end = start + width;
  const glass = recessed || rib ? m.shade : m.skin;
  const shade = rib ? m.silver : m.spandrel;
  for (let row=0;row<14;row++) {
    const y = third+row*pitch;
    const segment = (a:number, b:number, count:number, column:number, open = false) => {
      pane(open ? m.clear : glass, f,a,b,y+.212,y+pitch-.824,-.012,offset+column,row+.093,count,.813);
    };
    if (glazed && row === 9) {
      segment(start,windowA,7,0);
      segment(windowA,windowB,18,7,true);
      segment(windowB,end,9,25);
    } else segment(start,end,n,0);
    panel(shade, f, middle, y-.307, -.064, width,.995,.164,true);
    panel(rib ? m.silver : m.ink, f, middle, y+.203,.004,width,.075,.113,true);
    panel(m.silver, f, middle, y-.807,.013,width,.046,.109,true);
  }
  panel(shade, f, middle,roof-.319,-.046,width,1.016,.147,true);
  panel(m.silver, f, middle,roof-.824,.036,width,.055,.119,true);
  // The east return carries full-height stone blades. On the water the
  // reveal is a slim aluminium spline with a lighter pressure plate.
  // Consecutive runs on one plane share the last mullion of the first run.
  for (let j=continues ? 1 : 0;j<=n;j++) {
    const u = start+j*width/n;
    const h = roof-third+1.01;
    if (rib && j && j<n) {
      panel(m.stone,f,u,third-.814+h/2,.121,.793,h,.527);
      panel(m.bronze,f,u-.387,third-.812+h/2,.384,.036,h-.02,.03);
    } else {
      panel(m.spandrel,f,u,third-.814+h/2,.042,.092,h,.173);
      panel(m.silver,f,u,third-.809+h/2,.131,.052,h-.016,.023);
    }
  }
  // A dark, recessed ventilation course and the projecting stone fascia
  // keep the service deck out of the river view.
  panel(m.ink, f, middle,roof+1.216,-.115,width,2.065,.19,true);
  for (let j=0;j<8;j++) panel(m.spandrel,f,middle,roof+.30+j*.251,.024,width,.132,.135,true);
  for (let j=1;j<n;j++) panel(m.bronze,f,start+j*width/n,roof+1.231,.123,.072,2.209,.106);
  panel(m.stone,f,middle,roof+2.907,.018,width,1.436,.804);
  panel(m.silver,f,middle,roof+3.627,.021,width,.091,.884);
  panel(m.amber,f,middle,roof+2.179,.238,width-.13,.067,.093);
}

function groundBay(k: Tailong, f: Face, start: number, width: number, count: number, column: number,
  fins = false) {
  const { m, panel, pane } = k;
  const mid = start + width/2;
  panel(m.basalt,f,mid,level+.264,-.078,width,.531,.238);
  for (let i=0;i<2;i++) {
    const y = level+.52+i*3.50;
    pane(m.shade,f,start,start+width,y,y+3.50,-.045,column,i+.12,count,.76);
  }
  panel(m.ink,f,mid,4.291,-.037,width,.16,.153);
  panel(m.silver,f,mid,7.671,-.039,width,.164,.214);
  for (let j=0;j<=count;j++) {
    const u = start + width*j/count;
    if (fins && j>0 && j<count) panel(m.stone,f,u,3.96,.115,.813,7.43,.534);
    else panel(m.silver,f,u,4.201,.043,.079,7.012,.176);
  }
}

function officeWalls(k:Tailong) {
  const { m, panel, slab, box } = k;
  const step = localFace(0,9.31,pi);
  const wing = localFace(0,39.31,pi);
  const side = localFace(eastEdge,0,-pi/2);
  const end = localFace(0,southEdge,0);
  const reveal = localFace(21.87,0,-pi/2);

  wall(k,west,frontStart,frontWidth,34,1,'river');
  wall(k,west,frontStart+frontWidth,southEdge+projection-frontStart-frontWidth,2,42,'return',true);
  wall(k,north,-21.87,20.15,13,61,'rib');
  wall(k,reveal,-9.31,9.31,6,78,'return');
  wall(k,step,-29.2,7.33,5,88,'rib');
  wall(k,east,-15.01,30,19,110);
  wall(k,wing,-eastEdge,eastEdge-29.2,11,142,'rib');
  wall(k,side,-southEdge,southEdge-39.31,10,167,'rib');
  wall(k,localFace(0,southEdge+projection,0),0,leaf,8,195,'return');
  wall(k,end,leaf,eastEdge-leaf,23,210);
  box(m.spandrel,leaf,36.71,southEdge+projection/2,.197,57.987,projection+.107);

  groundBay(k,west,frontStart,southEdge-frontStart,36,23);
  groundBay(k,north,-21.87,20.15,13,64,true);
  groundBay(k,reveal,-9.31,9.31,6,82);
  groundBay(k,step,-29.2,2.74,2,102);
  groundBay(k,wing,-eastEdge,eastEdge-29.2,11,125);
  groundBay(k,side,-southEdge,southEdge-39.31,10,145,true);
  groundBay(k,end,17.11,18.10,12,170);

  const cap = roof+3.64;
  box(m.stone,.817,cap/2,.829,1.882,cap,1.915);
  box(m.bronze,-.144,cap/2,1.781,.111,cap-.08,.081);
  panel(m.amber,west,1.669,cap*.5,.135,.076,cap-.67,.088);
  for (let i=0;i<16;i++) panel(m.bronze,west,.84,3.949+i*pitch,.128,1.676,.024,.014);
  // Projecting brow beyond the north corner, folded returns at the south
  // and the flange along the long river edge. Crown coping stays level.
  panel(m.stone,west,27.64,roof+2.952,.58,55.76,1.502,.414);
  panel(m.bronze,west,27.64,roof+2.198,.609,55.82,.084,.45);
  panel(m.amber,west,27.64,roof+2.149,.521,55.65,.032,.029);
  panel(m.stone,north,-10.73,roof+2.924,.465,22.83,1.483,.553);
  panel(m.bronze,north,-10.73,roof+2.175,.465,22.84,.069,.592);
  for (let j=1;j<=18;j++) panel(m.bronze,west,j*2.97,roof+2.966,.789,.021,1.466,.02);
  box(m.stone,45.87,32.913,55.121,1.528,65.417,.687);
  panel(m.bronze,end,leaf,35.01,.548,.288,54.57,.481);
  panel(m.silver,end,leaf,35.02,.794,.076,54.55,.055);
  // A real sill and mullion return on the inside, with no opaque backup.
  box(m.ink,.098,office+.081,(windowA+windowB)/2,.264,.165,windowB-windowA);
  box(m.silver,.129,office+.173,(windowA+windowB)/2,.206,.039,windowB-windowA);
  for (let j=0;j<=18;j++) {
    const z=windowA+j*bay;
    box(m.spandrel,.073,office+1.584,z,.128,2.846,.099);
    box(m.silver,.149,office+1.528,z,.028,2.631,.081);
  }
  slab(m.ink,ridge,roof-.788,.425);
  slab(m.paving,ridge,roof-.359,.401);
  slab(m.basalt,ridge,third-.867,.254);
}

function lowWing(k:Tailong) {
  const { outline:o, court:c, m, slab, panel, pane, box } = k;
  // Keep the OSM re-entrant edge intact. A three-dimensional return wraps
  // the open light well rather than carrying a solid podium across it.
  const plan:Plan = [[0,southEdge],...c,[eastEdge,southEdge],o[3],o[2],o[1]];
  const parapet = 10.28;
  slab(m.paving,o,-.035,grade+.035,[c]);
  slab(m.basalt,c,-.025,.211);
  slab(m.paving,plan,parapet-.66,.394);
  slab(m.spandrel,plan,4.51,.21);
  // Skip the two edges shared with the office slab.
  for (const i of [1,2,3,5,6,7,8]) {
    const a=plan[i], b=plan[(i+1)%plan.length], f=front(a,b), w=length(a,b);
    const bays=Math.max(2, Math.round(w/1.52));
    const back=i<=3;
    const offset=i*38;
    pane(m.shade,f,-w/2,w/2,grade+.46,4.52,-.053,offset,.04,bays,.89);
    pane(m.skin,f,-w/2,w/2,4.86,9.48,-.058,offset,1.04,bays,.89);
    panel(m.basalt,f,0,grade+.221,0,w,.53,.199,true);
    panel(m.spandrel,f,0,4.67,-.011,w,.53,.222,true);
    panel(m.ink,f,0,9.55,-.033,w,.407,.234,true);
    panel(m.silver,f,0,parapet-.212,.028,w,.517,.222,true);
    panel(m.amber,f,0,9.909,.142,w-.12,.037,.059,true);
    for (let j=0;j<bays;j++) {
      const u=-w/2+j*w/bays;
      panel(back?m.ink:m.silver,f,u,5.17,.072,.082,9.819,.155);
      if (j%5===2) panel(m.spandrel,f,u+.123,5.13,.128,.159,9.809,.192);
    }
    if (!back) panel(m.bronze,f,0,parapet+.064,.013,w,.09,.341,true);
  }
  // Four inset beds follow the long diagonal edge shown by the massing
  // model. A thin continuous coping closes each end at the parapet.
  const a=o[3], b=o[2], edge=front(a,b);
  for (let j=0;j<4;j++) {
    const u = (j-1.5)*9.77;
    panel(m.silver,edge,u,10.209,-4.28,7.62,.456,2.82);
    panel(m.green,edge,u,10.464,-4.28,7.31,.21,2.53);
    for (let h=0;h<6;h++) {
      panel((j+h)%3===0?m.lime:m.green,edge,u+(h-2.5)*1.13,10.581,-4.31,1.115,.158+.069*((j+h)%3),2.08);
    }
  }
  for (let i=0;i<3;i++) {
    const x = 4.9+i*2.87;
    box(m.ink,x,10.375,71.98,2.341,.748,7.339);
    for (let j=0;j<11;j++) box(m.silver,x,10.813,68.69+j*.654,2.413,.124,.441);
  }
  // Rain-garden paving and a recessed planting strip below the actual void.
  box(m.paving,23,.304,60.21,10.94,.229,7.624);
  box(m.green,22.94,.496,60.51,10.55,.294,6.563);
  for (let i=0;i<7;i++) {
    const x = 18.69+1.367*i;
    box(m.lime,x,.648,59.02+.43*i,1.23,.059,1.862);
  }
}

function roofDeck(k:Tailong) {
  const { m, box, panel, drum } = k;
  const y = roof+.043;
  // The transverse ribs and screened plant strip are visible from above,
  // not a second billboard or a glass block on the roof.
  for (let j=0;j<11;j++) box(m.stone,1.96+j*1.814,y+.239,27.412,.373,.49,52.911);
  for (const z of [15.6,30.4,45.2]) {
    box(m.ink,21.27,y+1.44,z,7.4,2.81,11.92);
    box(m.paving,21.27,y+2.92,z,7.79,.166,12.18);
    for (let i=0;i<8;i++) {
      const f = localFace(24.973,z,-pi/2);
      panel(m.silver,f,0,y+.312+i*.326,.043,11.813,.108,.188);
    }
    for (const sign of sides) {
      const zp = z+sign*2.8;
      box(m.silver,21.27,y+3.211,zp,4.824,.421,4.612);
      drum(m.ink,21.27,y+3.476,zp,1.935,.139,1.96,20);
      drum(m.silver,21.27,y+3.587,zp,.405,.19,.48,10);
      for (let i=0;i<7;i++) {
        const v = pi*2*i/7;
        box(m.spandrel,21.27+1.03*Math.cos(v),y+3.56,zp+1.03*Math.sin(v),1.57,.078,.575,v+.25);
      }
      for(let i=-3;i<=3;i++) box(m.silver,21.27+i*.491,y+3.712,zp,.071,.041,3.892);
    }
  }
  for (let i=0;i<6;i++) box(m.paving,34.90,y+.18,41.1+i*2.14,18.48,.316,.504);
  for (const [x,z] of [[1.05,1.2],[44.96,54.04],[1.1,54.17],[27.69,10.5]]) {
    drum(m.ink,x,y+1.971,z,.079,3.944,.125,8);
    drum(m.orange,x,y+3.981,z,.161,.255,.191,8);
  }
}

export function envelope(k:Tailong) {
  officeWalls(k);
  lowWing(k);
  roofDeck(k);
}
