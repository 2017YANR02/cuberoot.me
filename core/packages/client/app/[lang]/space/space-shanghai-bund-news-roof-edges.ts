import * as THREE from 'three';
import { between, length, localFace, type Face, type Point } from './space-shanghai-block';
import { sides, steps, type Roof } from './space-shanghai-bund-news-roof-kit';

// A low, see-through guard sits behind the stone frieze. Keep its posts
// clear of the two original lantern plinths and the old front cornice.
function post(k:Roof,x:number,z:number) {
  const {m,drum}=k;
  k.g.box([.133,.019,.14],[x,.0095,z],m.iron);
  drum(m.iron,x,.027,z,.053,.031,.048,12);
  drum(m.brass,x,.046,z,.037,.015,.026,12);
  drum(m.iron,x,.568,z,.022,.999,.022,10);
  drum(m.iron,x,.061,z,.03,.033,.024,10);
  drum(m.brass,x,1.062,z,.024,.029,.029,10);
  drum(m.iron,x,1.087,z,.016,.036,.015,8);
  for(const s of sides)for(const t of sides) {
    drum(m.brass,x+.046*s,.0225,z+.046*t,.008,.009,.008,6);
  }
}
function glass(k:Roof,f:Face,run:number) {
  const {add,box}=k.frame(f),{m}=k;
  // Handrails are round, with low brass ferrules and a clamped top.
  add(m.glass,0,.566,0,new THREE.PlaneGeometry(run-.067,.928));
  box(m.iron,0,.083,.002,run-.038,.042,.052);
  box(m.brass,0,.109,.005,run-.06,.012,.029);
  box(m.iron,0,1.034,.002,run-.056,.017,.021);
  k.beam(m.iron,f(-run/2-.005,1.115),f(run/2+.005,1.115),.057,true);
  for(const s of sides){
    add(m.brass,s*(run*.5-.04),1.115,0,
      new THREE.CylinderGeometry(.031,.031,.037,12).rotateZ(Math.PI/2));
    for(const y of [.293,.914]) {
      box(m.iron,s*(run*.5-.047),y,0,.063,.056,.041);
      add(m.brass,s*(run*.5-.055),y,.022,
        new THREE.CylinderGeometry(.009,.012,.009,8).rotateX(Math.PI/2));
    }
  }
}
export function lookout(k:Roof) {
  const a=4.583,d=1.127,end=3.46;
  const order:Point[]=[[-a,end],[-a,d],[a,d],[a,end]];
  for(let i=1;i<order.length;i++) {
    const p=order[i-1],q=order[i],n=(i===2?8:2);
    const angle=Math.atan2(q[1]-p[1],q[0]-p[0]);
    for(const j of steps(n)){
      const [x,z]=between(p,q,(j+.5)/n);
      post(k,...between(p,q,j/n));
      glass(k,localFace(x,z,angle),length(p,q)/n);
    }
  }
  post(k,a,end);
  for(const s of sides) {
    k.g.add(new THREE.SphereGeometry(.032,12,6),k.m.iron,[s*a,1.115,d]);
    k.g.add(new THREE.SphereGeometry(.031,12,6),k.m.brass,[s*a,1.115,end]);
    // Narrow, inset trench at the low end of the terrace. Both covers
    // are entirely inside the footprint of the old stone roof paver.
    const x=s*2.243;
    k.g.box([4.467,.006,.088],[x,.002,d+.228],k.m.iron);
    for(const j of steps(4)) {
      const z=d+.19+.024*j;
      k.g.box([4.431,.009,.01],[x,.006,z],k.m.bronze);
    }
    for(const j of steps(11)) {
      k.g.box([.013,.007,.081],[x+(j-5)*.425,.006,d+.227],k.m.bronze);
    }
  }
}
