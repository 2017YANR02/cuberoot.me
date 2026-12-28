import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { scaled, type Point, type Plan } from './space-shanghai-block';
import { glassRail } from './space-shanghai-china-pavilion-circulation';
import { signs, type Paint, type Pavilion } from './space-shanghai-china-pavilion-kit';

// The maintenance inventory puts the landscaped surface at +14. The
// planted islands and bridges below follow the roof perimeter, leaving a
// continuous east-west path from the court. Bed outlines are approximate.
export const gardenLevel = 14;
const islands: Plan[] = [
  [[-39,-90],[-29,-99],[1,-110],[1,-54],[-32,-53],[-39,-62]],
  [[7,-112],[26,-122],[45,-122],[45,-54],[7,-54]],
  [[52,-122],[80,-122],[96,-102],[96,-78],[52,-78]],
  [[52,-72],[96,-72],[96,-33],[75,-30],[52,-35]],
  [[103,-63],[128,-63],[136,-52],[136,-29],[157,-28],[169,-13],[103,-13]],
  [[52,-28],[70,-23],[96,-26],[96,10],[52,10]],
  [[106,-6],[178,-6],[192,10],[192,29],[171,34],[138,22],[106,20]],
  [[106,27],[137,29],[160,39],[147,52],[106,76]],
  [[52,24],[95,24],[95,81],[86,90],[52,90]],
];

function tree(k: Pavilion, x: number, y: number, z: number, height: number, seed: number) {
  const {g,m}=k;
  const radius=height*(.289+.052*Math.sin(seed));
  g.add(new CylinderGeometry(.067,.156,.685*height,5,1,true),m.wood,[x,y+.342*height,z]);
  const crown=new IcosahedronGeometry(radius,0).rotateY(seed);
  g.add(crown.clone().scale(1,1.245,.97),seed%4===2?m.sage:m.leaves,[x,y+.706*height,z]);
  g.add(crown.scale(.81,.766,.84),seed%3===0?m.sage:m.leaves,
    [x+.578*radius*Math.cos(seed),y+.592*height,z+.54*radius*Math.sin(seed)]);
}

// Open, welded steel outlines of pavilions, with no imitation tile roof.
function arbour(k: Pavilion, x: number, z: number, y: number, paint: Paint) {
  const {m,g}=k;
  for (const s of signs) {
    for (const t of signs) {
      g.box([.19,3.64,.19],[x+s*4,y+1.82,z+t*2.47],paint);
      g.box([.32,.54,.32],[x+s*4,y+.27,z+t*2.47],m.steel);
    }
    g.box([10.46,.214,.216],[x,y+3.57,z+s*2.47],paint);
    g.box([.21,.195,7.02],[x+s*4,y+3.77,z],paint);
    g.box([5.92,.163,.638],[x,y+.409,z+s*2.37],m.wood);
    for (const t of signs) g.box([.187,.373,.546],[x+t*2.42,y+.174,z+s*2.37],m.steel);
  }
  for (let i=-6;i<=6;i++) g.box([.113,.149,6.43],[x+i*.756,y+3.936,z],paint);
  g.box([7.21,.063,.121],[x,y+3.437,z+2.47],m.lamp);
}

function bridge(k: Pavilion, x: number, z: number, y: number, span: number) {
  const {m,g,box}=k;
  box(x,x+span,y-.06,y+.102,z-1.56,z+1.56,m.wood);
  const n=Math.ceil(span/.355);
  for (let j=1;j<n;j++) {
    const u=x+span*j/n;
    k.floor(u-.013,u+.013,z-1.54,z+1.54,y+.112,m.ink);
  }
  for (const s of signs) {
    g.box([span,.109,.109],[x+span/2,y+.944,z+s*1.51],m.wood);
    for (let j=0;j<=4;j++) g.box([.073,.848,.084],[x+span*j/4,y+.531,z+s*1.51],m.steel);
  }
}

function landscape(k: Pavilion) {
  const {g,m}=k, y=gardenLevel;
  const ground=[m.sage,m.leaves,m.granite,m.sage,m.bronze,m.sage,m.leaves,m.sage,m.sage];
  islands.forEach((outline,i)=>{
    const middle:Point=outline.reduce(([x,z],[u,v])=>[x+u/outline.length,z+v/outline.length],[0,0]);
    const watered=[0,2,4,5,6,8].includes(i);
    const bed=scaled(outline,watered?.736:.919,middle);
    g.extrude({points:outline},y-.034,.074,watered?m.pool:m.granite);
    g.extrude({points:bed},y+.018,.139,m.granite);
    g.extrude({points:scaled(bed,.967,middle)},y+.143,.045,ground[i]);
    const ring=scaled(bed,.732,middle);
    for (let j=0;j<ring.length;j++) {
      const [x,z]=ring[j], [u,v]=ring[(j+1)%ring.length];
      const hue=13*i+j;
      tree(k,x,y+.183,z,4.91+.983*Math.cos(1.731*hue),hue);
      if ((j+i)%2===0) tree(k,x*.713+u*.287,y+.18,z*.713+v*.287,3.66+.964*Math.cos(1.69*hue),hue+51);
      // Lower crowns soften the outline between standard trees. Set
      // foliage back from the bridges and the walking axis.
      const shade=1.193+.236*Math.sin(j+.87*i);
      const under=new IcosahedronGeometry(shade,0).scale(1.794,.763,1.173).rotateY(-Math.atan2(v-z,u-x));
      g.add(under,hue%2===0?m.sage:m.leaves,[x*.859+u*.141,y+.782,z*.859+v*.141]);
      const hedge = Math.hypot(u-x,v-z);
      if (hedge>14 && (i+j)%3!==0) {
        g.beam([x,y+.44,z],[u,y+.44,v],1.153,m.leaves,.548);
        g.box([.163,.635,.163],[x+.78,y+.507,z-.71],m.steel);
        g.box([.182,.144,.182],[x+.78,y+.881,z-.71],m.led);
      }
    }
  });
  arbour(k,74,55,y+.184,m.underside);
  arbour(k,76,-98,y+.184,m.steel);
  bridge(k,49.9,53,y,10.66);
  bridge(k,88.33,-96,y,10.92);
  bridge(k,87.36,-7,y,11.38);
  bridge(k,102.56,8,y,13.94);
  // Orchard rows and the gravel combs of the northern ridge.
  for (let i=0;i<5;i++) {
    const x=16.6+4.87*i;
    g.box([2.99,.533,34.8],[x,y+.439,-85.4],i%2?m.sage:m.leaves);
    g.box([.117,.055,16.9],[57.8+2.33*i,y+.196,-99.6],m.silver);
  }
  for (const z of [-54.9,-49.3,-43.7]) {
    g.box([19.7,.544,2.31],[73,y+.43,z],m.leaves);
  }
}

export function gardens(k: Pavilion, plan: Plan) {
  const {m,g,box}=k, y=gardenLevel;
  landscape(k);
  // Parapets follow the same polygon as the soffit and metal screens.
  plan.forEach(([x,z],i)=>{
    const [u,v]=plan[(i+1)%plan.length];
    if (i===plan.length-2) {
      glassRail(k,[x,y,z],[x,y,19.5]);
      glassRail(k,[u,y,14.5],[u,y,v]);
    } else glassRail(k,[x,y,z],[u,y,v]);
  });
  for (const s of signs) {
    for (let i=0;i<5;i++) {
      const x=-84.83,z=s*(26.9+i*12.18);
      box(x-1.78,x+1.78,-.045,.16,z-4.24,z+4.24,m.granite);
      box(x-1.52,x+1.52,.142,.624,z-4.04,z+4.04,m.leaves);
      tree(k,x,.345,z,6.67+.7*Math.sin(i),i+5*s);
    }
    for (let i=0;i<3;i++) {
      const x=s*(43.93+i*6.06);
      box(x-2.82,x+2.82,-.04,.321,100.11,116.86,m.granite);
      box(x-2.57,x+2.57,.305,.544,100.29,116.68,m.sage);
      for (const t of signs) tree(k,x,.541,108.35+t*4.191,5.85+.721*Math.cos(i+t),i*4+t);
    }
    for (const z of [108.5,118.65,128.8]) {
      const x=s*34.7;
      g.box([.166,5.63,.166],[x,2.807,z],m.steel);
      g.box([1.46,.113,.332],[x-s*.631,5.57,z],m.steel);
      g.box([1.03,.064,.288],[x-s*.774,5.49,z],m.lamp);
    }
  }
}
