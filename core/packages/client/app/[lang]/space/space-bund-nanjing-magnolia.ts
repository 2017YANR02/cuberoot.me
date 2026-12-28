import * as THREE from 'three';
import type { Point } from './space-shanghai-block';

// Drawn in millimetres on the face of the casting. The three plain
// magnolias alternate with ribbed fans. Each petal is a pair of Béziers
// from a common root to the tip, with optional flutes between the curves.
type Petal = [x: number, y: number, a: number, b: number, c: number, d: number,
  e: number, f: number, g: number, h: number, flutes?: number];

export function magnoliaRelief() {
  const xyz: number[] = [], triangles: number[] = [];
  function ridge(points: Point[], width: number) {
    // Two different slopes on either side of the wearing surface catch
    // grazing light. Taper both ends into the patinated ground.
    const n = points.length - 1;
    const rows = points.map(([u,v],i) => {
      const a = points[Math.max(i-1,0)], b = points[Math.min(i+1,n)];
      const dx = b[0]-a[0], dy = b[1]-a[1];
      const k = width*(i===0 || i===n ? .29 : .5)/Math.hypot(dx,dy);
      const top = i===0 || i===n ? -2.1 : width>4 ? -.12 : -.95;
      return [[u+dy*k,v-dx*k,-4],[u,v,top],[u-dy*k,v+dx*k,-4]];
    });
    for (let side=0; side<2; side++) {
      const start = xyz.length/3;
      for (const row of rows) xyz.push(...row[side],...row[side+1]);
      for (let i=0; i<n; i++) {
        const a = start+2*i;
        triangles.push(a,a+2,a+1, a+1,a+2,a+3);
      }
    }
  }
  function flower(u: number, v: number, lobes: Petal[]) {
    for (const [x,y,a,b,c,d,e,f,g,h,flutes=0] of lobes) {
      // Limit the flute count by the width normal to the petal at its
      // midpoint. The faces of neighbouring ridges should stay distinct.
      const dx = 2*(x-u)+c-a+g-e, dy = 2*(y-v)+d-b+h-f;
      const width = .375*Math.abs((e+g-a-c)*dy-(f+h-b-d)*dx)/Math.hypot(dx,dy);
      const count = Math.max(0,Math.min(flutes,Math.floor(width/5.35)-1));
      for (let i=0; i<=count+1; i++) {
        const s = i/(count+1), rim = i===0 || i===count+1;
        const points: Point[] = [];
        const steps = rim ? 8 : 6;
        for (let j=0; j<=steps; j++) {
          const t = rim ? j/steps : .078+.844*j/steps;
          const r = 1-t, l = 3*r*r*t, k = 3*r*t*t;
          points.push([
            r*r*r*u + l*(a+(e-a)*s) + k*(c+(g-c)*s) + t*t*t*x,
            r*r*r*v + l*(b+(f-b)*s) + k*(d+(h-d)*s) + t*t*t*y,
          ]);
        }
        ridge(points,rim ? 4.35 : 3.02);
      }
    }
  }
  // Small flowers next to the Chinese inscription.
  flower(-8,196,[
    [1,276,-50,229,-23,263,28,202,11,245],
    [-104,240,-60,194,-61,257,-31,231,-42,262],
    [57,255,24,209,16,245,26,185,26,227],
    [12,170,-20,176,-8,154,8,196,30,191],
  ]);
  flower(-120,193,[
    [-189,254,-149,209,-194,213,-133,251,-147,271,7],
    [-93,306,-154,251,-119,286,-66,240,-120,266,5],
    [-30,187,-79,225,-59,207,-106,220,-73,244],
  ]);
  flower(-81,277,[
    [20,295,-40,261,-24,304,-41,307,-5,321,3],
  ]);
  // Upper right fan and its downward-facing companion.
  flower(127,164,[
    [49,266,83,207,42,182,67,230,97,253,7],
    [127,256,62,217,84,237,165,210,146,245,6],
    [195,235,145,236,148,211,175,190,161,233,6],
    [232,210,188,224,199,205,185,160,185,210,6],
    [245,141,181,199,217,182,171,177,188,129,4],
    [35,174,70,188,51,150,104,195,55,220,7],
    [133,126,110,140,130,132,164,171,147,139,3],
  ]);
  flower(148,47,[
    [96,139,106,72,100,97,157,95,130,123,5],
    [205,128,151,130,191,110,199,48,199,86,6],
    [244,97,217,140,213,121,193,64,191,97,3],
    [102,9,143,24,123,24,127,51,101,59,3],
  ]);
  flower(250,25,[
    [243,84,215,66,237,71,271,46,269,72],
    [306,26,268,44,290,55,280,-6,301,4],
    [207,58,216,20,217,38,252,55,216,51],
  ]);
  // Open left flower beside the keyway.
  flower(-188,64,[
    [-169,195,-225,131,-226,169,-152,148,-163,160],
    [-257,113,-214,119,-252,151,-199,60,-283,77],
    [-309,75,-224,58,-278,98,-239,14,-293,38],
    [-113,140,-158,96,-196,154,-121,44,-175,122],
    [-261,-17,-256,44,-278,30,-193,-25,-249,-40],
    [-158,46,-192,46,-179,33,-173,72,-153,51],
  ]);
  flower(-237,-62,[
    [-171,-42,-209,-35,-188,-21,-210,-77,-189,-74],
    [-262,-28,-280,-41,-277,-29,-239,-39,-254,-24],
  ]);
  flower(-78,60,[
    [-137,124,-140,64,-99,110,-97,91,-76,108,4],
    [-91,181,-115,143,-47,132,-19,114,-64,163,5],
    [47,164,-62,144,32,174,11,87,-19,151,6],
    [40,101,8,106,21,142,-43,34,15,112,6],
    [57,15,-26,75,7,110,-20,12,-7,62,6],
    [-165,29,-99,72,-141,54,-134,21,-139,23,4],
    [-59,17,-106,31,-62,11,-44,70,-52,25,3],
  ]);
  flower(8,83,[
    [87,107,38,128,84,125,47,79,66,76],
    [65,36,53,95,74,65,20,50,56,63],
    [9,34,-8,63,-4,61,30,74,27,45],
  ]);
  // Middle and lower flowers around the arch of the English ribbon.
  flower(25,-82,[
    [27,19,-25,-63,7,3,72,-39,37,-6],
    [-81,-12,-8,-46,-32,21,-9,-82,-21,-37],
    [-68,-70,-28,-68,-54,-24,-24,-100,-39,-81],
    [92,-19,48,-36,67,-17,60,-79,74,-49],
    [115,-81,64,-81,74,-46,73,-111,86,-84],
    [53,-105,1,-106,36,-112,40,-86,57,-90],
  ]);
  flower(172,-119,[
    [81,15,128,-73,89,-78,105,-55,163,-22,7],
    [164,10,96,-16,158,-45,186,-94,214,-39,6],
    [277,-12,192,-32,236,5,220,-82,229,-22,5],
    [297,-59,205,-101,240,-33,246,-110,252,-68,5],
    [261,-147,221,-111,241,-96,194,-181,235,-115,6],
    [77,-133,135,-62,80,-101,142,-159,112,-117,6],
    [192,-186,153,-150,174,-175,225,-141,193,-171,3],
  ]);
  flower(-99,-107,[
    [-169,8,-151,-92,-185,-56,-120,-6,-128,-4,7],
    [-94,21,-142,-22,-114,3,-37,-33,-88,-42,5],
    [-19,-114,-54,-45,-42,-85,-92,-66,-35,-122,4],
    [-139,-191,-95,-135,-162,-146,-152,-104,-161,-164,3],
  ]);
  flower(-167,-226,[
    [-158,-107,-213,-153,-173,-134,-150,-181,-130,-146],
    [-231,-190,-188,-153,-210,-180,-189,-218,-241,-219],
  ]);
  flower(-275,-120,[
    [-296,-36,-304,-95,-312,-72,-243,-103,-276,-35,3],
    [-259,-62,-262,-88,-252,-85,-229,-62,-246,-76,3],
    [-186,-85,-227,-88,-217,-76,-248,-161,-215,-84,4],
  ]);
  flower(-55,-191,[
    [-141,-119,-83,-163,-121,-112,-106,-198,-142,-161,6],
    [-38,-106,-111,-96,-52,-123,-24,-191,12,-116,6],
    [72,-129,-6,-112,35,-116,9,-139,38,-115,4],
  ]);
  flower(-23,-299,[
    [102,-280,36,-208,81,-214,41,-269,68,-262,6],
    [-88,-254,-39,-260,-79,-239,-80,-312,-65,-283,4],
    [-14,-193,-73,-212,-40,-223,8,-260,-11,-231,5],
  ]);
  flower(90,-248,[
    [142,-207,60,-206,103,-199,140,-255,141,-229],
    [124,-284,117,-260,126,-256,95,-279,100,-280],
    [37,-201,48,-242,57,-242,91,-215,68,-236],
  ]);
  // Sprigs follow the circular border, changing direction around the year.
  for (const mirror of [-1,1]) {
    const rim = (t: number, radius: number): Point => [mirror*radius*Math.cos(t),radius*Math.sin(t)];
    for (let i=0; i<8; i++) {
      const start = 1.17-i*.256;
      const path = (j: number, which: number) => {
        const t = start-j*.038;
        const h = Math.sin(Math.PI*j/8);
        return rim(t,360-15*j/8 + which*(j*2+10*h));
      };
      for (const side of [-1,1]) {
        for (const offset of [-.18,.52,1]) {
          ridge(Array.from({length:9},(_,j)=>path(j,side*offset)),offset===1 ? 4.3 : 3.2);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(triangles);
  const positions = new THREE.Float32BufferAttribute(xyz,3);
  const uv = new THREE.BufferAttribute(new Float32Array(positions.count*2),2);
  for (let i=0; i<positions.count; i++) {
    uv.setXY(i,.5+positions.getX(i)/842,.5+positions.getY(i)/842);
  }
  geometry.setAttribute('position',positions);
  geometry.setAttribute('uv',uv);
  geometry.scale(.001,.001,.001);
  geometry.computeVertexNormals();
  return geometry;
}
