import { ShapeUtils, Vector2, Vector3 } from 'three';
import { boss, centerSkirt, printDial, radial, relief } from './gan16';
import type { HardwareMold } from './hardwareMold';
import { camLevel } from './maglevMechanism';
import { axes, type Mold, turn, X, Y, Z } from './speedMold';
import { block, boardPalette, circle, coil, contactSeats, cornerAxis as C, crossBlade as B, EC, edgeAxis as E,
  loft, padPlane, sheet, smartCore } from './smartCore';

// X-Man Design Tornado V4 AI UV. See QiYi product 230, plates 24–26,
// and the centre, corner and edge closeups in the local reference set.
// Internal offsets are fits to those views, in a nominal 56-unit shell.
const T = {
  skin:170, star:171, lever:172, mark:173, ramp:174, spring:175, washer:176,
  blue:177, green:178, yellow:179, orange:180, pink:181, ink:182, wheel:183,
  bolt:184, seal:185, fixed:186, inset:187, pole:188, disk:189,
  knob:190, slot:193, carriage:196, collar:197, screw:198, lip:199,
} as const;
const tooth = 2*Math.PI/15;
const pin = new Vector2(0,4.56);
const face = (z: number) => (p: Vector2) => new Vector3(p.x,p.y,z);
const seat = 23.16;

function star(m: Mold) {
  // Three repetitions of five colours. Each slice carries one tooth
  // marking and a second reading under the moving round aperture.
  turn(m,Z,T.star,[[22.87,1.98],[22.87,5.71],[23.19,6.16],[23.67,6.16],
    [23.76,6.06],[23.76,1.98],[22.87,1.98]],60);
  for (let j=0; j<15; j++) {
    const a = -j*tooth, id = T.blue+j%5;
    const outline = [[-.205,3.46],[-.205,6.24],[-.035,7.34],[-.014,7.41],[.014,7.41],
      [.035,7.34],[.205,6.24],[.205,3.46]].map(([da,r]) => radial(a+da,r));
    boss(m,id,outline,[[23.13,-.08,-1.22],[23.26,0,0],[23.79,0,0],[23.89,-.056,1.57]]);
    printDial(m,T.ink,String(j%5+1),a,6.41,23.912,.74);
    printDial(m,T.ink,String(j%5+1),a,pin.y,23.912,.81);
    // Two followers share a five-level cam with a steep return.
    const direction = radial(a,1);
    block(m,T.star,radial(a,3,23.89),Z,direction,1.2,.99,.17+.081*(j%5));
    block(m,T.ramp,radial(a,3.15,19.65),Z,direction,2.33,1.14,.51+.12*(j%5));
  }
}

function lever(m: Mold) {
  const origin = new Vector2();
  for (const top of [false,true]) {
    sheet(m,T.lever,circle(origin,5.68,60),[circle(origin,1.79,32),circle(pin,.815)],
      face(top ? 24.92 : 24.08),top ? Z : Z.clone().negate(),.83);
  }
  turn(m,Z,T.lever,[[24.08,5.68],[24.18,5.79],[24.79,5.79],[24.92,5.68]],60);
  turn(m,Z,T.lever,[[24.92,1.79],[24.8,1.68],[24.24,1.68],[24.08,1.79]],32);
  turn(m,Z,T.lever,[[24.92,.815],[24.86,.76],[24.14,.76],[24.08,.815]],24,face(0)(pin));
  turn(m,Z,T.lever,[[24.89,2.81],[25.31,2.81],[25.53,2.66],[25.53,2.05],[25.33,1.93],[24.89,1.93]],40);
  // Folded handle on two journals, opposite the readout. The white AI
  // sample differs from the black illustrative disc in the catalogue.
  const rim = Array.from({length:33},(_,j) => radial(Math.PI*(.5+j/32),5.6));
  const inner = Array.from({length:33},(_,j) => radial(Math.PI*(1.5-j/32),3.76));
  boss(m,T.lever,[...rim,...inner],[[24.99,-.13,-1.54],[25.16,0,0],[25.72,0,0],[25.9,-.15,1.57]]);
  for (const sign of [-1,1]) {
    const pivot = new Vector3(sign*4.65,0,25.33);
    turn(m,X,T.lever,[[-1.17,0],[-1.17,.46],[-1.04,.59],[.95,.59],[1.06,.47],[1.06,0]],20,pivot);
    turn(m,X,T.lip,[[-1.19,0],[-1.19,.23],[1.09,.23],[1.09,0]],16,pivot);
  }
  turn(m,Z,T.bolt,[[24.91,0],[24.91,1.49],[25.28,1.49],[25.47,1.36],[25.47,1.26],[25.27,1.24]],24);
  turn(m,Z,T.bolt,[[25.27,1.24],[25.78,1.24],[25.88,1.1],[25.88,0]],6);
}

function center(m: Mold) {
  const {wall,lip} = centerSkirt(m);
  relief(m,T.skin,wall,[[17.62,-1.17,-.8],[19.32,-.74,0],[24.82,-.12,0],
    [lip-.15,0,0],[lip,-.12,1.57],[lip,-.62,1.57],[lip-.13,-.77,Math.PI],
    [22.02,-1.16,Math.PI],[19.31,-1.52,Math.PI]]);
  turn(m,Z,T.skin,[[19.32,8.84],[19.32,1.7],[10.17,1.7]],64);
  for (let j=0;j<4;j++) {
    const a = Math.PI/2*(j+.5)+.216, d = radial(a,1);
    block(m,T.skin,radial(a,8.43,24.95),Z,d,1.39,1.29,.72);
    block(m,T.skin,radial(a,8.43,25.33),Z,d,.61,.98,.13);
  }
  const point = (x: number, y: number) => m.vertex(new Vector3(x,y,lip+.013),Z,T.mark,.96);
  m.triangle(point(-.59,8.74),point(.59,8.74),point(0,8.02));
  turn(m,Z,T.ramp,[[19.28,1.87],[19.28,4.98],[19.44,5.07],[19.76,5.07],[19.86,4.98],[19.86,1.87]],48);
  turn(m,Z,T.washer,[[20.09,1.78],[20.09,4.26],[20.17,4.44],[20.32,4.44],[20.41,4.31],[20.41,1.78],[20.09,1.78]],44);
  coil(m,T.spring,20.583,22.477,3.17,.171,4.2);
  turn(m,Z,T.collar,[[22.65,1.78],[22.65,4.31],[22.74,4.44],[22.86,4.44],[22.94,4.29],[22.94,1.78],[22.65,1.78]],44);
  star(m);
  lever(m);
}

// The corner faces are synchronized by the bevel gear around the central
// stalk. A red slotted plug and yellow bezel occur only on the adjustable
// side. The opposite edge has a red insert in a white, fixed socket.
function pad(m: Mold,w: number,plane: number,lo: number,hi: number,edge: boolean) {
  const { outline,u,v,normal,point } = padPlane(w,plane,lo,hi,edge);
  const hole = new Vector2(seat,seat), origin = point(hole);
  const axis = u.clone().add(v).normalize();
  sheet(m,T.skin,outline,[circle(hole,2.55,36)],point,normal,.68);
  turn(m,normal,T.skin,[[0,2.55],[-.043,2.46],[-.19,2.34],[-.21,2.08]],36,origin,.58);
  turn(m,normal,edge ? T.lip : T.seal,[[-.44,2.34],[-.17,2.34],[-.055,2.21],
    [-.018,2.08],[-.018,1.82],[-.11,1.71],[-.42,1.71]],36,origin);
  const cap = edge ? T.fixed : T.knob+w;
  turn(m,normal,cap,[[-1.87,1.63],[-.182,1.67],[-.076,1.55],[-.059,1.34],[-.059,0]],32,origin,.82);
  block(m,edge ? T.inset : T.slot+w,origin.clone().addScaledVector(normal,-.05),normal,axis,edge ? 1.52 : 2.38,.31,.044);
  turn(m,normal,edge ? EC.nickel : T.carriage,[[-3.68,0],[-3.68,1.29],[-1.88,1.29],[-1.88,0]],24,origin);
  if (edge) return;
  const tangent = normal.clone().cross(axis);
  for (let i=-2; i<=2;i++) {
    const h = i*Math.PI/8;
    const a = axis.clone().multiplyScalar(Math.cos(h)).addScaledVector(tangent,Math.sin(h));
    const p = origin.clone().addScaledVector(a,2.82);
    if (Math.abs(i)===2) {
      block(m,T.mark,p,normal,tangent,.57,.114,.04);
      if (i===-2) block(m,T.mark,p,normal,axis,.57,.114,.04);
    } else turn(m,normal,T.mark,[[-.012,.11],[.021,.11],[.021,0]],10,p);
  }
  turn(m,normal,cap,[[-6.43,.62],[-6.43,1.64],[-6.08,2.33],[-5.61,2.33],[-5.52,2.19],[-5.52,1.28],[-3.63,1.28]],24,origin);
  for (let j=0;j<12;j++) {
    const a = j*Math.PI/6;
    const n = u.clone().multiplyScalar(Math.sin(a)).addScaledVector(v,Math.cos(a));
    block(m,cap,origin.clone().addScaledVector(normal,-5.88).addScaledVector(n,2.35),normal,n,.74,.6,.71);
  }
}

const U = X.clone().projectOnPlane(C).normalize(), V = C.clone().cross(U);
const around = (a: number) => U.clone().multiplyScalar(Math.cos(a)).addScaledVector(V,Math.sin(a));

// The AI uses a foot-to-foot magnetic track. Each corner has three silver
// discs alternating with three apertures in the bowl. The larger lobe faces
// the gap between edges. There is no centre-pointing magnet at the pin.
function corner(m: Mold) {
  turn(m,C,T.wheel,[[28.97,.95],[29.23,3.77],[29.64,4.12],[30.18,4.14],[30.43,3.82],
    [30.43,1.28],[31.15,1.28],[31.15,0]],40);
  for (let j=0;j<24;j++) {
    const d=around(j*Math.PI/12);
    block(m,T.wheel,C.clone().multiplyScalar(29.89).addScaledVector(d,4.29),C,d,.73,.56,.93);
  }
  // Project a triangulated planar outline onto the cupped surface, so
  // that each aperture has both a thickness and a chamfered reveal.
  const contour = (r: number) => Array.from({length:72},(_,j) => {
    const a = j*Math.PI/36;
    return new Vector2(Math.cos(a),Math.sin(a)).multiplyScalar(r+.63*Math.cos(3*a)+.096*Math.cos(6*a));
  });
  const bores = Array.from({length:6},(_,j) => {
    const a=j*Math.PI/3, dist = j%2 ? 3.74 : 4.62;
    const d = new Vector2(Math.cos(a),Math.sin(a));
    return circle(new Vector2(),j%2 ? 1.12 : .83,20).map(p =>
      p.addScaledVector(d,dist+(j%2 ? 0 : .36*p.dot(d))));
  });
  const h = (r2:number,t:number) => 13.32+1.49*t-(.053+.009*t)*r2;
  const place = (p: Vector2,t:number) => U.clone().multiplyScalar(p.x).addScaledVector(V,p.y).addScaledVector(C,h(p.lengthSq(),t));
  const segments = [contour(5.93),circle(new Vector2(),1.46,24),...bores];
  const soup = ShapeUtils.triangulateShape(segments[0],segments.slice(1));
  for (const side of [0,1]) {
    const ids = segments.flat().map(p=>{
      const n = U.clone().multiplyScalar(p.x).addScaledVector(V,p.y).multiplyScalar(.106+side*.018).add(C).normalize();
      return m.vertex(place(p,side),n.multiplyScalar(side?1:-1),T.skin,.72);
    });
    for (const [a,b,c] of soup) m.triangle(ids[a],ids[b],ids[c]);
  }
  const rim = [[5.93,0],[6.06,.055],[6.17,.21],[6.17,.78],[6.06,.94],[5.93,1]];
  loft(m,T.skin,rim.map(([r,t])=>contour(r).map(p=>place(p,t))),.75);
  bores.forEach((points,i) => {
    const center = points.reduce((sum,p)=>sum.add(p),new Vector2()).multiplyScalar(1/points.length);
    const rings = [[1,1],[.89,.86],[.89,.14],[1,0]].map(([scale,t]) =>
      points.map(p=>place(p.clone().sub(center).multiplyScalar(scale).add(center),t)));
    loft(m,T.skin,rings,.5);
    if (i%2) {
      const o=place(center,0);
      const n=around(i*Math.PI/3).multiplyScalar(-.396).sub(C).normalize();
      turn(m,n,T.pole,[[-1.03,0],[-1.03,.97],[.035,.97],[.107,.88],[.107,0]],28,o,.78);
      turn(m,n,T.disk,[[-1.29,0],[-1.29,.96],[-1.09,.96],[-1.03,.88]],24,o);
    }
  });
  turn(m,C,T.skin,[[12.71,.62],[12.59,.74],[12.59,.99],[12.73,1.22],[13.27,1.49],
    [14.69,1.51],[15.22,1.86],[16,1.94],[22.45,1.94],[22.98,2.02],[23.58,2.65],
    [23.97,3.71],[24.25,3.88],[24.39,0]],48);
  turn(m,C,T.screw,[[12.73,0],[12.73,.56],[13.46,.56]],20);
}

function edge(m: Mold) {
  // Opposing pins are let into the underside of the rounded saddle.
  // The blade turns up around the sensors and down at the end of each rail.
  const stations = [[14.25,1.27,1.64],[14.64,2.54,3.68],[14.91,3.99,5.36],[15.12,4.84,7.13],
    [15.32,5.19,7.41],[15.56,5.29,7.53],[16.01,5.28,7.55],[16.29,5.11,7.35],
    [16.48,4.67,6.47],[16.65,4.35,5.77],[17.09,4.15,5.35],[18.22,4.12,5.12],
    [20.53,4.22,5.12],[21.27,4.63,5.42],[21.96,5.51,5.87],[22.46,6.42,6.58]];
  const pos=(h:number,x:number,y:number) => E.clone()
    .multiplyScalar(h+.213*(Math.hypot(.89,x)-.89)-.018*y*y).addScaledVector(B,x).addScaledVector(Y,y);
  loft(m,T.skin,stations.map(([h,w,l])=>Array.from({length:56},(_,j)=> {
    const a=j*Math.PI/28;
    return pos(h,w*Math.cos(a),l*Math.sin(a));
  })),.68);
  turn(m,E,T.skin,[[14.26,1.66],[13.84,1.36],[13.81,.98],[13.94,.79],[14.91,.79],[14.91,0]],32);
  for (const s of [-1,1]) {
    const d = E.clone().negate().addScaledVector(Y,s*.18).normalize();
    const point = pos(14.56,0,s*3.98);
    turn(m,d,T.skin,[[-1.31,1.91],[.03,1.86],[.24,1.68],[.24,1.34],[.11,1.2],[-.61,1.2]],32,point);
    turn(m,d,T.pole,[[-1.01,0],[-1.01,1.18],[.09,1.18],[.16,1.11],[.16,0]],28,point);
    const out = B.clone().multiplyScalar(s).sub(E).normalize();
    for (const y of [-1.79,1.79]) {
      turn(m,out,T.skin,[[-1.73,1.16],[-.12,1.13],[0,1.01],[0,.8],[-.21,.65],
        [-1.35,.65],[-1.35,0]],24,pos(14.67,s*4.09,y),.51);
    }
  }
}

export const tornado: HardwareMold = {
  palette: {
    ...boardPalette,
    [EC.pcb]:[0x928367,'plastic'],[EC.cell]:[0xc18b4e,'metal'],[EC.lens]:[0xf9fbff,'clear'],
    [EC.red]:[0xf8514f,'clear'],[EC.orange]:[0xfe934d,'clear'],[EC.white]:[0xfffcfa,'clear'],
    [EC.yellow]:[0xffde47,'clear'],[EC.green]:[0x3cdf6e,'clear'],[EC.blue]:[0x418aff,'clear'],
    [T.skin]:[0xf4f2e9,'plastic'],[T.star]:[0xe2e0dc,'plastic'],
    [T.lever]:[0xf7f7f2,'plastic'],[T.mark]:[0x756f65,'ink'],[T.ramp]:[0xc6cdd0,'plastic'],
    [T.spring]:[0xc4c3b9,'metal'],[T.washer]:[0xb1b4c5,'metal'],[T.blue]:[0x3fbafa,'plastic'],
    [T.green]:[0x8ad953,'plastic'],[T.yellow]:[0xffe04f,'plastic'],[T.orange]:[0xff953c,'plastic'],
    [T.pink]:[0xed78c3,'plastic'],[T.ink]:[0x443732,'ink'],[T.wheel]:[0xad1721,'plastic'],
    [T.bolt]:[0xcbd1d0,'metal'],[T.seal]:[0xf2c630,'plastic'],[T.fixed]:[0xd82724,'plastic'],
    [T.inset]:[0xb01b23,'plastic'],[T.pole]:[0xb9b7b2,'metal'],[T.disk]:[0xe8e5de,'plastic'],
    [T.knob]:[0xe22223,'plastic'],[T.knob+1]:[0xe22223,'plastic'],[T.knob+2]:[0xe22223,'plastic'],
    [T.slot]:[0x86161a,'ink'],[T.slot+1]:[0x86161a,'ink'],[T.slot+2]:[0x86161a,'ink'],
    [T.carriage]:[0xb6b6b0,'metal'],[T.collar]:[0xb5b9bc,'metal'],
    [T.screw]:[0xaaa8a6,'metal'],[T.lip]:[0xdadbd6,'plastic'],
  },
  bodySurface:T.skin,padSurface:T.skin,edgeRelief:22.1,
  core(m) { smartCore(m,'xmd'); },
  chargingSeat(m) { contactSeats(m,5.95,T.seal,EC.gold); },
  padGrooves:{surface:T.skin,seat},
  center,cornerFoot:corner,edgeFoot:edge,pad,
  pose(kind,{travel,tension,magnet},spread,gap,move,moveCoil) {
    if (kind==='corner') {
      const angle=(magnet-3)*Math.PI/8;
      move(T.wheel,0,-angle/2,C);
      axes.forEach((axis,w) => {
        const n = axis.clone().negate();
        const pivot = new Vector3(seat,seat,seat).setComponent(w,0);
        move(T.knob+w,0,angle,n,pivot);
        move(T.slot+w,0,angle,n,pivot);
      });
      move(T.carriage,(4-camLevel(magnet,5))*.21,0,C);
    } else if (kind==='center') {
      const sep = Math.max(0,(spread-.19)/.81);
      const d = .081*camLevel(travel,5), t = .098*camLevel(tension,5);
      const lower = 2.62*sep+.12*gap+d+t, upper = 8.21*sep+.45*gap+d;
      move(T.washer,lower);
      moveCoil(T.spring,lower,upper);
      move(T.collar,upper);
      for (const id of [T.star,T.blue,T.green,T.yellow,T.orange,T.pink,T.ink])
        move(id,10.93*sep+.56*gap+d,tooth*(tension-1));
      for (const id of [T.lever,T.lip])
        move(id,14.18*sep+.74*gap+d,tooth*(tension-travel));
      move(T.bolt,17.52*sep+.88*gap+d);
    }
  },
};

// Zephyr retains the star and charging hardware. The uncoloured moving
// moulds expose the numbers through the hinged handle and the clear cap.
const clearInjection = [0xebf1f6, 'clear'] as const;
export const zephyr: HardwareMold = {
  ...tornado,
  palette: {
    ...tornado.palette,
    [T.skin]: clearInjection, [T.star]: clearInjection, [T.lever]: clearInjection,
    [T.lip]: clearInjection, [T.ramp]: clearInjection, [T.disk]: clearInjection,
    [T.wheel]: clearInjection, [T.fixed]: clearInjection, [T.seal]: clearInjection,
    [T.inset]: clearInjection, [T.knob]: clearInjection, [T.knob+1]: clearInjection, [T.knob+2]: clearInjection,
    [T.slot]: [0x898d93, 'clear'], [T.slot+1]: [0x898d93, 'clear'], [T.slot+2]: [0x898d93, 'clear'],
    [T.ink]: [0x3e3432, 'ink'], [T.pink]: [0xfa96bc, 'plastic'],
    [EC.pcb]: [0xc18253, 'plastic'], [EC.lens]: [0xe8eef4, 'clear'],
  },
};
