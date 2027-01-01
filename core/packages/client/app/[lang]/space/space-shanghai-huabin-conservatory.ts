import { CylinderGeometry, DoubleSide, ShapeUtils, Vector2, type Material, type Mesh } from 'three';
import { block, type Plan, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import {
  conservatoryBridge as bridge, conservatoryOrigin, conservatoryPlan,
  conservatoryPortal as portal, conservatorySide, conservatorySteps, conservatoryTree, conservatoryPaving, conservatoryYaw,
} from './space-shanghai-huabin-conservatory-plan';
import { conservatorySign } from './space-shanghai-huabin-conservatory-portal';
import { huabinSecondConservatory } from './space-shanghai-huabin-conservatory-ii';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Shanghai Botanical Garden, Exhibition Conservatory I. The park's 2022
// oblique views distinguish the sloping front glass, the lower hipped roof
// behind its clerestory and the open triangular trusses at all three tips.
const deck = conservatorySteps[0].y;
const high = (_x: number, z: number) => 7.47 - .373 * z;
const low = (x: number, z: number) => 10.65 + .352 * Math.min(30.6 - Math.abs(x), z + 66);
const ridge = 13.32;
const gable = (x: number) => ridge - (ridge - portal.height) * Math.abs(x) / portal.x;
const meets = (x: number) => (high(0, 0) - gable(x)) / .373;
const at = (a: Vec3, b: Vec3, t: number): Vec3 => a.map((x, i) => x + t * (b[i] - x)) as Vec3;
const shift = ([x,y,z]: Vec3, dy: number): Vec3 => [x, y + dy, z];

export const huabinConservatorySites: ShanghaiSite[] = [{
  key: 'huabinConservatory', ways: [163798693],
  build(lots, material, font) {
    const {g, finish, group} = block('Shanghai Botanical Garden Conservatory I', conservatoryOrigin, lots, material);
    const city = civicFinishes(finish);
    const aluminium = finish('Pale alloy', 0xdde2df, .34, .389, .142);
    const steel = finish('Grey glazing bars', 0x89969c, .44, .36, .049);
    const dark = finish('Powder coated steel', 0x3f5154, .39, .43, .036);
    const stone = city('pale-pavers'), curb = city('light-concrete');
    const glass = new Members(g, architecturalGlass(finish('Laminated glass', 0x7696a0, .36, .21, .021)));
    const ribs = new Members(g, aluminium), bars = new Members(g, steel), frame = new Members(g, dark);
    const roofGlass = new Members(g, curtain(finish('Tinted roof glass',0x557381,.29,.246), 'pleat'));
    roofGlass.material.side=DoubleSide;
    const bed = bedding(finish('Rain forest undergrowth',0x3e5535,.018,.94,.092));
    const limestone = new Members(g, curb);
    const red = new Members(g, finish('Crimson braid',0xa72e31,.04,.6,.221));
    const opal = finish('Lamps under the portal',0xffeed4,.093,.422,.575);
    const box = (m: Material, x: number, y: number, z: number, w: number, h: number, d: number) =>
      g.box([w,h,d], [x,y,z], m);
    const mirror = (half: Plan): Plan => [...half, ...half.slice().reverse().map(([x,z]): Point => [-x,z])];

    // Sweep each line only over the glazed intervals of a planar face.
    // This keeps the grilles clear of the vent, the two towers and the
    // little gable piercing the main roof.
    function roof(plan: Plan, y: (x: number, z: number) => number, holes: Plan[] = [], secondary = false) {
      const point = ([x,z]: Point): Vec3 => [x,y(x,z),z];
      const flatten = (ring: Plan) => ring.map(([x,z]) => new Vector2(x,-z));
      const rows = [plan, ...holes], p = rows.flat().map(point);
      for (const [a,b,c] of ShapeUtils.triangulateShape(flatten(plan), holes.map(flatten)))
        roofGlass.triangle(p[a],p[b],p[c],p[a][0]/1.75,p[a][2]/2.67,
          p[b][0]/1.75,p[b][2]/2.67,p[c][0]/1.75,p[c][2]/2.67);
      for (const axis of [0,1]) {
        const span = plan.map(q => q[axis]), pitch = axis ? 2.67 : 1.75;
        const start = Math.ceil(Math.min(...span) / pitch), end = Math.max(...span) / pitch;
        for (let i = start; i < end; i++) {
          const k = pitch*i, uv = (t: number): Point => axis ? [t,k] : [k,t];
          const cuts: number[] = [];
          for (const ring of rows) ring.forEach((a,j) => {
            const b = ring[(j+1)%ring.length];
            if ((a[axis] < k) === (b[axis] < k)) return;
            const t = (k-a[axis]) / (b[axis]-a[axis]);
            cuts.push(a[1-axis]+t*(b[1-axis]-a[1-axis]));
          });
          cuts.sort((a,b) => a-b);
          for (let j = 1; j < cuts.length; j += 2) {
            const a = point(uv(cuts[j-1])), b = point(uv(cuts[j]));
            if (!secondary && axis===0 && i!==0 && i%6===0) continue;
            const major = !secondary && i%3===0 && (axis===1 || i!==0);
            if (major) ribs.strut(shift(a,-.073), shift(b,-.073), .285, 4, .36);
            else bars.strut(a,b,.088,4,.113);
          }
        }
      }
    }
    // Vertical glazed panels. The interior chords and alternating diagonal
    // webs are visible through the glass, especially over the flower beds.
    function wall(a: Point, b: Point, from: number, to: number, hi = to, lo = from) {
      const width = Math.hypot(a[0]-b[0],a[1]-b[1]);
      const corners: Vec3[] = [[a[0],from,a[1]], [a[0],to,a[1]], [b[0],hi,b[1]], [b[0],lo,b[1]]];
      const [p,q,r,t] = corners;
      glass.quad(p,q,r,t);
      ribs.strut(q,r,.384,4,.541);
      bars.strut(p,t,.129);
      ribs.strut(p,q,.226);
      const bays = Math.ceil(width / 1.64), n = Math.ceil(Math.min(to-from,hi-lo) / 2.27);
      for (let i=1; i<bays; i++) bars.strut(at(p,t,i/bays), at(q,r,i/bays), .084);
      for (let i=1; i<n; i++) bars.strut(at(p,q,i/n), at(t,r,i/n), .086);
    }
    function web(a: Vec3, b: Vec3, depth: number, n: number, sharedPost = false) {
      const lower = shift(a,-depth), end = shift(b,-depth);
      bars.strut(lower,end,.163);
      for (let j=0; j<n; j++) {
        const u = j/n, v = (j+1)/n;
        if (j || !sharedPost) bars.strut(at(a,b,u),at(lower,end,u),.088);
        bars.strut(at(a,b,u),at(lower,end,v),.091);
      }
    }

    // The glass breaks short of the three corners. The northernmost
    // mast sits in the uncovered part of the triangular roof frame.
    const wide = 8.5, cut = -51.9, tip = -60.4;
    const rearJoin = (66-30.6+tip)/2;
    const clerestory = mirror([[-30.6,-29.8], [rearJoin,tip-rearJoin], [-wide,cut]]);
    const sail = mirror([[wide,cut], [40.5,-19.9], [30,-9.3], [21,-9.3], [21,0],
      [portal.x,0], [portal.x,meets(portal.x)]]);
    sail.splice(sail.length/2,0,[0,meets(0)]);
    const opening: Plan = [[-10.5,-26.7],[10.5,-26.7],[10.5,-21.36],[-10.5,-21.36]];
    roof(sail, high, [opening]);
    const backSlope = mirror([[wide,cut], [-rearJoin,tip-rearJoin], [30.6,-66]]);
    roof(backSlope,low,[],true);
    for (const side of [-1,1]) {
      const hip: Point = [-rearJoin*side,tip-rearJoin];
      const rear: Point = [30.6*side,-66];
      roof([hip,rear,[30.6*side,-29.8]],low,[],true);
      ribs.strut([hip[0],low(...hip),hip[1]], [rear[0],low(...rear),rear[1]],.364);
      const mast: Vec3 = [0,high(0,tip),tip];
      const top: Vec3 = [wide*side,high(0,cut),cut];
      ribs.strut(top,mast,.197);
      web(top,mast,1.36,4);
      for (const x of [10.5, 21, 31.5]) {
        const z = x+tip, end = x>21 ? -10.81 : 0;
        const a: Vec3 = [side*x, high(x,z), z], b: Vec3 = [side*x,high(x,end),end];
        ribs.strut(a,b,.419,4,.541);
        web(shift(a,-.176),shift(b,-.176),1.28,Math.round((end-z)/3.72));
      }
    }
    for (let j=1; j<clerestory.length; j++) {
      const a = clerestory[j-1], b = clerestory[j];
      wall(a,b,low(...a),high(...a),high(...b),low(...b));
    }
    box(aluminium,0,19.16,tip,.723,20.75,.723);
    g.add(new CylinderGeometry(.072,.211,3.02,8),aluminium,[0,30.49,tip]);

    // Opened ventilation sash and four short dividing ribs.
    for (const v of [-26.7, -21.36]) ribs.strut([-10.5,high(0,v),v],[10.5,high(0,v),v],.298);
    for (let i=-2; i<=2; i++) {
      const x = i*5.25;
      const a: Vec3 = [x,high(0,-26.7),-26.7], b: Vec3 = [x,high(0,-21.36),-21.36];
      const end: Vec3 = [x, a[1]-.18,-22.86];
      ribs.strut(a,b,.173);
      bars.strut(b,end,.083);
      bars.strut(a,end,.138);
      if (i<2) glass.quad(a,end,[x+5.25,end[1],end[2]],[x+5.25,a[1],a[2]]);
    }

    g.extrude({points:conservatoryPlan},-.31,deck+.31,curb);
    g.extrude({points:conservatoryPlan},deck+.004,.07,bed);
    const back = conservatorySide[0];
    wall([-back[0],back[1]],back,4.6,low(...back));
    box(curb,0,(deck+4.6)/2,-65.83,61.2,4.6-deck,.34);
    box(curb,0,2.535,-68.3,24.8,5.27,4.6);
    for (let j=-5;j<=5;j++) {
      const x = j*5.52;
      const z = Math.abs(x)<12.4 ? -70.61 : -66.02;
      box(dark,x,2.63,z,3.28,.943,.071);
      box(aluminium,x,3.27,z-.143,3.83,.079,.372);
    }
    for (const side of [-1,1]) {
      const path = conservatorySide.map(([x,z]): Point => [side*x,z]);
      const orient = (a: Point, b: Point, bottom: number, y: typeof high) => {
        if (side>0) wall(a,b,bottom,y(...a),y(...b));
        else wall(b,a,bottom,y(...b),y(...a));
      };
      orient(path[0],path[1],4.6,low);
      box(curb,side*30.43,(deck+4.6)/2,-51.8,.34,4.6-deck,28.4);
      for (let j=4;j<path.length-1;j++) orient(path[j],path[j+1],deck,high);
      const cantilever: Vec3 = [side*54.6,10.82,-5.8];
      for (const [u,z] of [[40.5,-19.9],[30,-9.3]]) {
        const a: Vec3 = [side*u,high(u,z),z];
        ribs.strut(a,cantilever,.19);
        web(a,cantilever,1.23,6);
      }
      ribs.strut([side*30.6,10.65,-66],[side*41.7,9.94,-75.1],.175);
      web([side*30.6,10.65,-66],[side*41.7,9.94,-75.1],.94,5);

      // Two square rooftop lanterns over opaque side cores. The lattice
      // sunshades stand free of the small panes on all four sides.
      const x = side*27.68, z = -32.41;
      box(curb,side*33.29,(deck+7.71)/2,-32.9,5.42,7.71-deck,9.4);
      box(aluminium,side*33.34,7.735,-32.9,5.62,.23,9.66);
      for (const y of [3.65,5.58]) box(dark,side*36.024,y,-32.9,.073,.54,7.29);
      for (const t of [-63.4,-57.7,-52,-46.3,-40.6]) {
        box(dark,side*30.615,2.77,t,.092,.91,3.42);
        ribs.strut([side*30.87,4.57,t],[side*30.63,10.8,t],.243);
      }
      box(aluminium,x,10.43,z,7.32,18.76,7.34);
      const cap: Plan = [[x-3.66,z-3.67],[x+3.66,z-3.67],[x+3.66,z+3.67],[x-3.66,z+3.67]];
      cap.forEach((a,i) => {
        wall(a,cap[(i+1)%4],19.81,23.545);
        box(aluminium,a[0],21.755,a[1],.465,4.14,.465);
      });
      for (let i=-2; i<=2; i++) {
        box(aluminium,x,24.115,z+i*2.51,10.29,.46,.22);
        box(steel,x+i*2.51,24.085,z,.226,.42,10.33);
      }
      box(steel,x,23.655,z,8.04,.21,8.04);
    }

    // Projecting glazed gable. The entrance fanlight sits behind a canopy
    // supported by the two jambs, with a clear landing under the trusses.
    for (const side of [-1,1]) {
      const x = side * portal.x, end = meets(x);
      const peak: Vec3 = [0,ridge,portal.z], sill: Vec3 = [x,portal.height,portal.z];
      const corner: Vec3 = [x,portal.height,end];
      glass.quad(peak,sill,corner,[0,ridge,meets(0)]);
      glass.triangle(corner,[x,high(0,0),0],[x,portal.height,0]);
      ribs.strut(corner,sill,.29);
      box(aluminium,x,(deck+portal.height)/2,portal.z,portal.width,portal.height-deck,portal.width);
      ribs.strut(peak,sill,.713);
      for (let i=1;i<8;i++) {
        const u=i/8;
        const top = at(peak,sill,u);
        bars.strut(top,[x*u,top[1],meets(x*u)],.104);
      }
      for (let j=1; j<=6; j++) {
        const z = portal.z - 1.76*j;
        const a: Vec3 = [0,ridge,z], b: Vec3 = [x,portal.height,z];
        bars.strut(a,b,.143);
        if (j===1 || j===4) web(shift(a,-.07),shift(b,-.07),.538,5,side===1);
      }
      const a: Point = [x,-1.46];
      const b: Point = [0,-1.46];
      if (side===1) wall(a,b,deck,portal.height,ridge);
      else wall(b,a,deck,ridge,portal.height);
      glass.quad([x,high(0,0),0],[x,portal.height,0],[x,portal.height,-1.46],[x,high(0,-1.46),-1.46]);
      for (let j=0; j<3; j++) {
        const u=side*(.87+j*.896);
        box(steel,u,2.48,-1.368,.082,2.87,.097);
      }
    }
    ribs.strut([0,ridge,portal.z],[0,ridge,meets(0)],.305);
    // A second set of darker doors is visible through the lobby glazing.
    // The visitor route ends at the outer glass.
    box(opal,0,3.968,-1.267,5.62,.661,.312);
    box(dark,0,4.099,-3.046,5.74,.15,3.27);
    box(stone,0,deck+.05,-3.046,5.77,.115,3.191);
    box(dark,0,2.61,-4.616,5.73,3.07,.116);
    for (const side of [-1,1]) {
      box(steel,side*2.83,2.575,-3.006,.091,3.07,3.033);
      for (const x of [.127, 1.27, 2.38]) box(steel,side*x,2.58,-4.511,.053,3.04,.081);
      for (const y of [1.18,2.009,3.72]) box(steel,side*1.31,y,-1.34,2.6,.071,.071);
      box(aluminium,side*.136,2.14,-1.234,.056,.724,.117);
    }
    box(steel,0,3.61,-1.216,5.286,.074,.278);
    for (const x of [-3,3]) box(opal,x,7.25,-1.522,.117,.117,.524);
    box(opal,0,3.562,-1.197,4.829,.036,.176);
    for (const side of [-1,1]) {
      box(opal,side*2.716,2.47,-4.21,.065,2.44,.075);
      for (let j=0; j<3; j++) {
        const x = side*(6.95+5.22*j);
        box(steel,x,7.284,-.132,1.57,.132,.349);
        box(opal,x,7.197,-.132,1.469,.076,.281);
      }
    }

    const radial = (i: number,r: number): Vec3 => [r*Math.cos(i*Math.PI/18),6.91+r*Math.sin(i*Math.PI/18),-1.217];
    for (const r of [2.973,3.13, .802]) {
      const count = r<1 ? 36 : 18;
      bars.chain(Array.from({length:count+1},(_,i)=>radial(i,r)),.105);
    }
    for (let j=0; j<=18; j+=2) bars.strut(radial(j,.8),radial(j,2.97),.073);
    conservatorySign(frame,red);

    // The staired forecourt narrows at the causeway. Each pair of stone
    // posts carries a pair of shallow curved rails and a short upright.
    for (const {points, y} of conservatoryPaving) g.extrude({points},-.274,y+.274,stone);
    for (const step of conservatorySteps) {
      const h = step.y+.084;
      box(stone,0,step.y-h/2,(Math.max(0,step.back)+step.front)/2,
        2*step.x,h,step.front-Math.max(0,step.back));
      box(curb,0,step.y-.037,step.front+.01,2*step.x,.073,.049);
    }
    box(stone,0,(deck-.074)/2,-.73,11.8,deck+.074,1.46);
    const grade = bridge.y, bays = 10, run = (bridge.end-bridge.start)/bays;
    for (const side of [-1,1]) {
      const x = side*bridge.x;
      box(curb,x,grade+.066,(bridge.start+bridge.end)/2,.307,.134,bridge.end-bridge.start);
      for (let j=0;j<=bays;j++) {
        const z = bridge.start+j*run;
        const post = j===0 || j===bays;
        const w = post ? .357 : .247;
        box(curb,x,grade+.625,z,w,post ? 1.255 : 1.161,w);
        if (j===bays) continue;
        const arch = (t: number,h: number): Vec3 => [x, grade+h-.239*Math.sin(t*Math.PI),z+t*run];
        for (const h of [1.068,.789])
          limestone.chain(Array.from({length:7},(_,i)=>arch(i/6,h)),.117,4,false,.134);
        for (const t of [.25,.5,.75]) limestone.strut([x,grade+.125,z+t*run],arch(t,.789),.102);
      }
    }

    // The canopy of the rain forest is seen through the roof. Keep the
    // crowns below the lower glazing and out of the exposed corner frames.
    const plot = new Plot(material,font,0,0,'Conservatory planting');
    const plants = new Plants(plot);
    for (let j=0; j<7; j++) {
      const z = -5.6-9.19*j;
      for (let i=-3;i<=3;i++) {
        if (!j && (!i || Math.abs(i)===3)) continue;
        const x = i*7.11+(plot.random()-.5)*3.96;
        // A leaning spray can reach beyond the centreline by 1.5 radii.
        // Test the flat top and both diagonal edges of the clerestory.
        const clearance = Math.min(z-cut, (z-tip-Math.abs(x))*Math.SQRT1_2);
        const limit = clearance < 7.8 ? low(x,z) : high(x,z);
        const size = (limit-3.2)*(.74+.26*plot.random()), r = Math.min(4.62,size*.445);
        const h = Math.min(size, limit-1.24*r-.38);
        const root: Vec3 = [x,deck,z], crown: Vec3 = [x-.48+plot.random(),h,z-.476+plot.random()];
        frame.strut(root,crown,.238);
        for(let k=0;k<11;k++) {
          const a = 2.4*k, ring = k%3 === 0 ? .2 : .64;
          const u = crown[0] + Math.cos(a)*r*ring, v = crown[2]+Math.sin(a)*r*ring;
          const y = h-r*(.33+ring+plot.random()*.395);
          if (k%3===2) frame.strut(at(root,crown,.57),[u,y+.62,v],.133);
          plants.spray(k%4 ? leaf.camphor : leaf.lime, 'tree',u,y,v,r*1.42,r*1.279,
            -a,r*.61, .24*(plot.random()-.5),[Math.cos(a),.83,Math.sin(a)]);
        }
        plants.tuft(leaf.privet,x,deck,z+1.12,6.29,2.17+plot.random()*1.67,5);
        plants.tuft(leaf.privet,x-2,deck,z-1.49,5.59,1.33+plot.random()*1.88,4);
      }
    }
    // A single tree occupies the curved western return of the forecourt.
    // Keep the ribbon of low planting inside the two angled wings clear
    // of the south bridge and of the paved walk behind the western bed.
    const {x, z, h, radius} = conservatoryTree;
    plot.surface('bark-ridge','bark',0x534336,.01,.92,.013);
    plants.tree('camphor',x,-.073,z,h,radius);
    for (let i=0; i<17; i++) {
      const a = .59*i;
      const u = x+Math.sin(a)*(4.6+plot.random()*.9), v = z+Math.cos(a)*(4.57+plot.random()*.68);
      plants.tuft(leaf.privet,u,-.069,v,3.18,1.31+plot.random(),5);
      plants.tuft(i%2 ? leaf.purple : leaf.pink,u+.92,-.065,v,1.276,.842,3);
    }
    for (const side of [-1,1]) {
      for (let j=0;j<9;j++) {
        const x = side*(22.367+1.174*j), z = -6.9-Math.max(0,j-6);
        plants.tuft(leaf.privet,x,-.072,z,2.88,1.14+.337*plot.random(),5);
        plants.tuft(leaf.gold,x,-.071,z+1.34,1.388,.794,3);
      }
      for (let i=0;i<5;i++) {
        const x = side*(24.72+2.1*i), z = -14.6-i*1.28;
        plants.tuft(leaf.privet,x,deck,z,6.37,3.9+2.1*plot.random(),6);
      }
    }
    plants.flush();
    g.group.add(...plot.finish().children);
    for (const batch of [ribs,bars,glass,roofGlass,frame,limestone,red]) batch.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(conservatoryYaw);
    return result;
  },
}, huabinSecondConservatory];
