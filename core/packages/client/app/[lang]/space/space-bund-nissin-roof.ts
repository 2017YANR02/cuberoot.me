import * as THREE from 'three';
import { front, length, onFace, planPoint, ribbon, type Face, type Plan } from './space-shanghai-block';
import { tree } from './space-shanghai-planting';
import { across, at, deck, hands, rect, steps, type Nissin } from './space-bund-nissin-kit';

// The setbacks and terrace follow the floor plan, not a second solid
// storey across the whole roof. M Restaurant Group, 2019 Function Kit,
// page 4. The operator has changed. Current furniture and glazed doors
// follow the Gulf 5 photos (Ctrip restaurant 135975472).
const floor = deck+.074;

function pavilion(k: Nissin, datum: Face) {
  const {g,m,box,reveal,sheet,window} = k;
  const plan: Plan = [[.514,-23.483],[.514,-4.335],[6.129,-4.335],[6.129,-6.413],
    [33.684,-6.413],[33.684,-.695],[47.911,-.695],[47.911,-19.905],
    [33.164,-19.905],[33.164,-23.942],[25.397,-23.942],[25.397,-19.821],
    [6.129,-19.821],[6.129,-23.483]];
  const points = plan.map(p => planPoint(datum,...p));
  const height = floor+3.074;
  g.extrude({points},height,.225,m.roof);
  // The seams of the flat membrane stop short of the raised flashing.
  for (const x of [35.721,38.251,40.781,43.311,45.841]) {
    const line = (u: number) => [datum(u,height+.229,-19.691),datum(u,height+.229,-.908)];
    ribbon(g,line(x+.021),line(x),m.iron);
  }
  for (const [i,a] of plan.entries()) {
    const b = plan[(i+1)%plan.length], w = length(a,b), f = across(datum,a,b);
    const terrace = i===6, frontWing = i===5 || i===7;
    const n = [7,2,0,6,1,5,6,5,0,3,0,4,0,1][i];
    const holes: Plan[] = [];
    for (const j of steps(n)) {
      const x = (w-.346)*((j+.5)/n-.5), bay = at(f,x);
      const width = (w-.346)/n*(terrace ? .943 : frontWing ? .526 : .666);
      const y = floor+(terrace ? .031 : frontWing ? .53 : .84);
      const high = height-(terrace ? .209 : .409);
      // The two northernmost terrace bays and two windows around the
      // corner face the Gulf 5 room. Its open leaves belong to bund05Dining.
      const clear = (terrace && j === 5) || (i === 7 && j < 2);
      const pane = clear ? m.clear : terrace ? m.glass[4] : m.glass[(i+j)%4];
      const opening = terrace && j === 4 ? rect(0,width,y,high)
        : window(bay,width,y,high,-.196,pane,terrace ? 4 : 3,3);
      reveal(bay,opening,-.196,0,m.court);
      holes.push(rect(x,width,y,high));
      if (terrace) {
        box(bay,0,high-.044,.049,width+.123,.115,.235,m.bronze);
        box(bay,0,floor+.034,-.051,width+.097,.064,.319,m.zinc);
        for (const side of hands) {
          const x = side*(width/2-.054);
          box(bay,x,(high+y)/2,-.069,.069,high-y,.123,m.bronze);
          box(bay,x,high-.413,.038,.096,.306,.139,m.copper);
          box(bay,x,high-.407,.099,.059,.202,.031,m.light);
          if (j === 4) continue;
          box(bay,side*.092,floor+1.166,-.093,.027,.56,.035,m.gold);
          for (const v of [.923,1.409]) box(bay,side*.092,floor+v,-.127,.024,.024,.08,m.bronze);
        }
      } else if (frontWing) {
        box(bay,0,y-.054,.016,width+.078,.119,.347,m.pale);
        if (i===5) for (const v of [.15,.484,.826]) {
          box(bay,0,y+v,.164,width+.131,.024,.022,m.zinc);
          for (const side of hands) box(bay,side*width*.477,y+v,.085,.022,.022,.18,m.zinc);
        }
      }
    }
    sheet(f,rect(0,w,deck-.014,height),0,terrace ? m.bronze : m.granite,holes);
    box(f,0,height+.142,-.032,w-.014,.316,.192,m.court);
    box(f,0,height+.317,-.047,w-.013,.091,.261,m.zinc);
    if (terrace) {
      box(f,0,height-.016,.187,w,.118,.757,m.bronze);
      box(f,0,height-.08,.47,w-.155,.039,.07,m.light);
    }
  }

  // Low fixed service roofs over the two stairs, then a recessed plant
  // strip on the inland side. Equipment is approximate and kept below
  // the flagstaffs and away from the occupied dining terrace.
  for (const [x,z,w,d,h] of [[3.377,-20.738,4.728,4.289,1.053],[28.976,-21.351,6.512,4.566,1.379],
    [30.471,-12.322,3.751,3.658,1.685]]) {
    const y = height+.215;
    box(datum,x,y+h/2,z,w,h,d,m.court);
    box(datum,x,y+h,z,w+.236,.163,d+.235,m.zinc);
    box(datum,x,y+h+.093,z,w,.068,d,m.roof);
    for (const s of hands) {
      box(datum,x,y+h/2,z+s*d/2,w*.623,h*.521,.046,m.iron);
      for (const j of steps(5)) box(datum,x,y+h*(.3+j*.094),z+s*(d/2+.056),w*.653,.049,.121,m.zinc);
    }
  }
  for (const x of [7.763,10.192,12.621,15.05]) {
    box(datum,x,height+.683,-15.812,1.73,.946,3.97,m.zinc);
    for (const u of [-.973,.973]) {
      k.round(datum(x,height+1.153,u-15.812),.745,.154,m.roof,14);
      k.round(datum(x,height+1.236,u-15.812),.53,.034,m.iron,12);
    }
    for (const s of hands) for (const y of [.627,.95])
      box(datum,x+s*.865,height+y,-15.812,.039,.21,3.622,m.iron);
  }
  box(datum,13.826,height+.593,-12.782,12.832,.502,.658,m.zinc);
  box(datum,19.839,height+.611,-14.833,.782,.569,4.331,m.zinc);
  for (const i of steps(12)) box(datum,7.892+i*1.069,height+.597,-12.782,.065,.548,.708,m.roof);
}

function table(k: Nissin, f: Face, paired: boolean) {
  const {g,box,m,round,bar} = k;
  const centre = f(0,floor,0);
  for (const dx of hands) for (const dz of hands)
    box(f,dx*.346,floor+.351,dz*.34,.051,.714,.053,m.bronze);
  box(f,0,floor+.69,0,.889,.091,.878,m.bronze);
  box(f,0,floor+.746,0,.976,.037,.974,m.shaft);
  round(f(0,floor+.796,0),.067,.064,m.light,8,.081);
  round(f(0,floor+.833,0),.083,.012,m.copper,8);
  round(f(0,floor+.839,0),.064,.006,m.pale,8);
  for (const [i,side] of (paired ? [0,2] : steps(4)).entries()) {
    const a = side*Math.PI/2+.037*Math.sin(centre[0]*7+i);
    const x = Math.cos(a), z = Math.sin(a);
    const dist = i%2 ? .774 : .846;
    const stool = across(f,[x*dist-z/2,z*dist+x/2],[x*dist+z/2,z*dist-x/2]);
    for (const dx of hands) for (const dz of hands)
      bar(stool(dx*.236,floor,dz*.223),stool(dx*.174,floor+.436,dz*.171),.035,m.bronze);
    box(stool,0,floor+.408,0,.489,.072,.451,m.wood);
    box(stool,0,floor+.473,-.018,.435,.069,.411,m.linen);
    // A bent frame, padded back and two crossed runs of woven straps.
    const back = (i: number, h: number, r: number) => {
      const t = Math.PI*(i/14-.5);
      return stool(.277*r*Math.sin(t),floor+h,.277*r*Math.cos(t));
    };
    const inner = (h: number,r: number) => steps(7).map(i=>back(2.8+i*1.4,h,r));
    const top = inner(.814,.913);
    ribbon(g,inner(.457,.616),top,m.linen);
    ribbon(g,top,inner(.467,.744),m.linen);
    for (const i of steps(14)) {
      bar(back(i,.777,1.03),back(i+1,.777,1.03),.028,m.bronze);
      for (const side of hands) {
        const strip = (u: number,h: number,r: number) => [back(u-.338,h,r),back(u+.338,h,r)];
        const offset = side*(i===0 || i===13 ? .101 : .638);
        const cane = side>0 ? m.wood : m.base;
        ribbon(g,strip(i+.5+offset,.792,1.043+side*.031),strip(i+.5-offset,.429,.806+side*.025),cane);
        if (i<3 || i>10) {
          ribbon(g,strip(i+.5-offset,.429,.791+side*.025),strip(i+.5+offset,.792,1.028+side*.031),cane);
        }
      }
    }
  }
}

function shade(k: Nissin, f: Face, x: number, z: number) {
  const {g,m,round} = k;
  round(f(x,floor+.04,z),.374,.085,m.zinc,12);
  round(f(x,floor+1.322,z),.035,2.617,m.bronze,8);
  // Closed canvas, its gathered folds alternate in radius and hem height.
  const ring = (r: number, h: number, ripple: number) => steps(21).map(i => {
    const a = i*Math.PI/10;
    const radius = r*(i%2 ? .76 : 1);
    return f(x+radius*Math.sin(a),floor+h+ripple*((i%2)+.61*Math.cos(a*3)),z+radius*Math.cos(a));
  });
  const neck = ring(.164,2.075,.013), hem = ring(.401,1.27,.158);
  ribbon(g,neck,hem,m.linen);
  ribbon(g,hem,ring(.272,1.725,.093),m.wood);
  ribbon(g,ring(.193,2.502,.012),neck,m.linen);
  ribbon(g,ring(.036,2.607,0),ring(.193,2.502,.012),m.linen);
  round(f(x,floor+2.102,z),.17,.048,m.bronze,10);
  round(f(x,floor+2.626,z),.049,.066,m.zinc,8);
}

export function roofDining(k: Nissin, p: Plan) {
  const {g,box,m,round} = k;
  const width = length(p[1],p[4]);
  const datum = at(front(p[4],p[1]),-width/2);
  pavilion(k,datum);
  const patio: Plan = [[47.864,-.412],[width-.294,-.412],[60.826,-4.356],
    [55.974,-23.41],[47.856,-23.917]];
  // Deck UVs are metres in the axes of the pavilion, including the
  // angled end cuts at the river edge and the short southeast chamfer.
  const shape = new THREE.Shape(patio.map(([x,z])=>new THREE.Vector2(x,-z)));
  onFace(g,datum,new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,floor,0),m.deck);
  const endCuts = (y: number) => [...patio,patio[0]].map(([x,z])=>datum(x,y,z));
  ribbon(g,endCuts(floor),endCuts(deck-.004),m.wood);
  // The central openings in the parapet are filled with stone balusters.
  // A thin, round-cornered handrail sits on the terrace side of the wall.
  for (const [i,a] of patio.slice(0,-1).entries()) {
    const b = patio[i+1], f = across(datum,a,b), w = length(a,b);
    const count = Math.ceil(w/2.536);
    for (const j of steps(count)) {
      const half = w/(2*count), rail = at(f,-w/2+(2*j+1)*half);
      const top = floor+1.206, side = half-.044, r = .215;
      const curve = (s:number): Plan => steps(5).map(n => {
        const a = n*Math.PI/8;
        return [s*(side-r+r*Math.cos(a)),top-r+r*Math.sin(a)];
      });
      k.sheet(rail,[[-side,floor+.118],...curve(-1),...curve(1).reverse(),[side,floor+.118]],-.004,m.clear);
      box(rail,0,top,-.004,2*(side-r)+.013,.038,.042,m.copper);
      for (const s of hands) {
        box(rail,s*side,floor+.498,-.004,.04,1.002,.052,m.copper);
        box(rail,s*side,floor+.026,-.004,.097,.061,.102,m.bronze);
        const arc = curve(s).map(([x,y])=>rail(x,y,-.004));
        for (const n of steps(4)) k.bar(arc[n],arc[n+1],.042,m.copper);
      }
    }
  }
  for (const [x,z,paired] of [[50.11,-2.81,0],[54.66,-2.746,0],[57.934,-5.192,0],
    [56.891,-8.466,0],[55.96,-11.748,0],[54.914,-15.112,0],[53.97,-18.372,1],
    [50.481,-18.008,1],[51.52,-21.587,1],[50.841,-8.713,1],[51.106,-13.786,1]]) {
    table(k,at(datum,x,z),Boolean(paired));
  }
  for (const [x,z] of [[52.264,-2.426],[57.966,-6.992],[56.216,-13.536],[53.903,-20.038]]) shade(k,datum,x,z);
  for (const [x,z,r,h] of [[49.117,-1.148,.736,2.153],[56.875,-1.164,.514,1.551],
    [59.734,-4.471,.462,1.604],[54.624,-22.41,.718,1.903],[49.618,-22.32,.557,1.639]]) {
    round(datum(x,floor+.337,z),.293,.643,m.pale,7,.431);
    round(datum(x,floor+.664,z),.359,.049,m.iron,8);
    tree(g,datum(x,floor+.671,z),h,r,m.wood,m.leaves);
  }
}
