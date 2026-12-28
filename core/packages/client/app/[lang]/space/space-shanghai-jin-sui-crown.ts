import { localFace } from './space-shanghai-block';
import { pi, roof, signs, towerPlan, type Kit } from './space-shanghai-jin-sui-kit';
import type { Vec3 } from './space-state';

// The central cupola is visible above the bowed parapet in the long
// view up Pudong South Road. The unseen plant layout is approximate.
export function roofscape(k: Kit) {
  const {cylinder,slab,m,box} = k;
  slab(m.stone,towerPlan,roof-.385,roof+.015);
  cylinder(m.louver,0,roof+.527,0,7.37,1.04,7.37,32);
  cylinder(m.pearl,0,roof+1.072,0,7.68,.244,7.65,32);
  const n = 24;
  const point = (i: number, j: number, out = 0): Vec3 => {
    const a = i*2*pi/n, b = j*pi/15, r = (7.31+out)*Math.cos(b);
    return [r*Math.cos(a),roof+1.185+(4.44+out)*Math.sin(b),r*Math.sin(a)];
  };
  for (let i=0; i<n; i++) {
    for (let j=0; j<7; j++) {
      m.blue.quad(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),i,j/2,i+1,(j+1)/2);
      m.pearl.strut(point(i,j,.072),point(i,j+1,.072),i%2 ? .116 : .21);
      if (j%2===0) m.steel.strut(point(i,j,.071),point(i+1,j,.071),.163);
    }
  }
  cylinder(m.pearl,0,109.02,0,.865,.197,.955);
  cylinder(m.steel,0,109.565,0,.062,.99,.113,10);
  cylinder(m.exit,0,110.134,0,.077,.152,.092,8);
  for (const s of signs) {
    for (const t of signs) {
      const x = 9.63*s, z = 9.63*t;
      const f = localFace(x,z,-s*t*pi/4);
      box(m.pale,0,roof+.154,0,4.79,.283,2.77,f);
      box(m.louver,0,roof+.869,0,4.19,1.15,2.34,f);
      box(m.pearl,0,roof+1.474,0,4.23,.076,2.38,f);
      for (const side of signs) {
        const [u,,v] = f(.958*side,0);
        cylinder(m.dark,u,roof+1.555,v,.848,.095,.859);
        for (const r of [.31,.57,.82]) k.ring(m.steel,u,roof+1.612,v,r,.036,16);
        cylinder(m.steel,u,roof+1.617,v,.143,.048,.151,8);
        for (let i=0; i<4; i++) {
          const a=i*pi/2+.21;
          m.steel.strut([u,roof+1.623,v],[u+.83*Math.cos(a),roof+1.623,v+.83*Math.sin(a)],.054);
        }
      }
      m.steel.chain([f(0,roof+.73,-1.14),f(0,roof+.73,-2.46),f(0,roof+.224,-2.46),f(0,roof+.224,-6.37)],.233,8);
    }
    for (let i=-2; i<=2; i++) {
      box(m.stone,s*12.97,roof+.121,i*1.369,4.82,.21,1.13);
      box(m.louver,s*12.97,roof+.658,i*1.369,4.56,.884,1.058);
      box(m.pearl,s*12.91,roof+1.14,i*1.369,4.82,.125,1.154);
    }
    for (const t of signs) {
      const axis = localFace(0,0,t>0 ? 0 : pi);
      for (let i=0; i<7; i++) {
        const u = (1.11+i*1.56)*s;
        box(m.dark,u,roof+.233,13.28,.14,.45,.608,axis);
      }
      box(m.steel,s*5.76,roof+.446,13.28,9.63,.143,.239,axis);
    }
  }
}
