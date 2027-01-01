import * as THREE from 'three';
import { removeCollinearCaps, wordmark, type Face, type Plan } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { west, type Tailong } from './space-shanghai-pudong-tailong-kit';

type SignKit = Pick<Tailong, 'g' | 'font'> & {
  m: Pick<Tailong['m'], 'white' | 'ink' | 'orange' | 'yellow'>;
};

// The upper swash and tail are separate pieces of the illuminated channel
// sign. Coordinates are fractions of its front elevation, from the top left.
function relief(k: SignKit, f: Face, m: Members, u: number, y: number, d: number,
  w: number, h: number, depth: number, points: Plan, hole?: Plan) {
  const contour = (path:Plan) => path.map(([x,v]) => new THREE.Vector2((x/100-.5)*w,(.5-v/100)*h));
  const shape = new THREE.Shape(contour(points));
  if (hole) shape.holes.push(new THREE.Path(contour(hole)));
  const body = new THREE.ExtrudeGeometry(shape,{ depth, bevelEnabled:false, steps:1 });
  removeCollinearCaps(body);
  const a = f(0,0), b = f(1,0);
  body.rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0]));
  k.g.add(body, m.material, f(u,y,d));
}

// The shared subset has 泰, 银 and 行. Build 隆 here from its three groups
// of strokes, leaving the original typeface and its advances untouched.
function longCharacter(k: SignKit, f: Face, m: Members, u: number, y: number, d: number,
  w: number, h: number, depth: number) {
  const stroke = (p:Plan, hole?:Plan) => relief(k,f,m,u,y,d,w,h,depth,p,hole);
  stroke([[1,4],[29,4],[29,11],[21,37],[27,46],[30,56],[30,66],[28,72],[23,76],
    [14,76],[12,68],[19,68],[22,66],[23,61],[21,51],[14,38],[21,12],[9,12],[9,100],[1,100]]);
  stroke([[30,20],[40,11],[47,0],[55,2],[52,7],[90,7],[90,13],[83,21],[73,28],
    [85,32],[100,35],[97,43],[80,39],[65,33],[50,39],[32,44],[29,37],[43,33],[57,28],
    [45,19],[35,26]], [[52,14],[64,23],[70,20],[79,14]]);
  stroke([[42,43],[88,43],[88,50],[42,50]]);
  stroke([[27,90],[62,90],[62,81],[43,81],[43,74],[62,74],[62,66],[45,66],
    [39,75],[32,71],[38,62],[41,53],[49,54],[47,59],[62,59],[62,52],[70,52],[70,59],
    [93,59],[93,66],[70,66],[70,74],[90,74],[90,81],[70,81],[70,90],[98,90],[98,97],[27,97]]);
}

export function bankName(k: SignKit, f: Face, u: number, y: number, d: number, scale: number, onRoof: boolean) {
  const { m, g, font } = k, ink = onRoof ? m.white : m.ink;
  const h = 3.79 * scale, w = 5.35 * scale, depth = .19 * scale;
  for (const [i, ch] of [...'泰隆银行'].entries()) {
    const center = u + (i - 1.5)*w;
    if (i === 1) longCharacter(k,f,ink,center,y,d,4.76*scale,h,depth);
    else wordmark(g,f,font,ch,[center,y,d],w,h,ink.material,{depth,weight:0,curveSegments:2});
  }
  const x = u-11.69*scale, top = y + 2.19*scale;
  relief(k,f,onRoof ? m.yellow : m.orange,x,top,d,5.87*scale,8.69*scale,depth,
    [[2,69],[.5,60],[3,49],[9,38],[17,28],[28,19],[42,11],[39,5],[43,1],[53,5],[59,6],
      [71,5],[85,5],[94,6],[99,9],[98,13],[92,18],[82,23],[73,27],[71,31],[71,41],
      [66,40],[61,34],[55,35],[43,39],[30,44],[18,51],[11,57]]);
  relief(k,f,m.yellow,x,top,d,5.87*scale,8.69*scale,depth,
    [[9,67],[10,62],[15,70],[22,76],[33,81],[45,83],[34,85],[30,88],[35,94],[43,99],
      [31,95],[21,89],[14,82],[10,76]]);
}

export function signs(k: Tailong) {
  const { m, panel, box } = k;
  // Carry the letters beyond the 0.83 m folded fascia. Both rails are
  // set from the same datum so the fish clears the leading edge.
  const front = .992, back = front-.048;
  for (const y of [61.94,63.68]) panel(m.ink,west,37.27,y,back,26.51,.093,.116);
  for (let i=0;i<8;i++) {
    const z = 24.95 + i*3.57;
    m.ink.strut([-back,61.96,z],[-.026,64.61,z],.089);
    m.ink.strut([-back,61.81,z],[-back,64.52,z],.079);
    m.ink.strut([-back,64.48,z],[-.593,64.48,z],.119);
  }
  for (const z of [25.98,28.04]) {
    m.ink.strut([-back,63.63,z],[-back,67.53,z],.096);
    m.ink.strut([-back,67.48,z],[.72,65.06,z],.087);
  }
  bankName(k,west,39.66,62.76,front,1,true);

  // A small wayfinding blade beside the low wing. Leave both projecting
  // revolving doors free of signage, as in the photograph of the pool.
  const blade:Face = (u,y,out=0) => [42.46-u,y,37.55-out];
  box(m.basalt,42.46,.35,37.68,3.46,.28,.73);
  box(m.stone,42.46,1.32,37.68,3.27,1.774,.236);
  panel(m.bronze,blade,0,.73,.012,3.22,.054,.032);
  bankName(k,blade,.25,1.23,.024,.101,false);
}
