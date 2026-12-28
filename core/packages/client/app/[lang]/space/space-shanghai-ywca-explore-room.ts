import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { both, east, type Bakery } from './space-shanghai-ywca-explore-kit';

// The three windows on the east do not lie in the same plane. The
// projecting end pavilion and the two recessed sashes retain their sills.
function reveals(k: Bakery) {
  const { m, box } = k;
  const turn = 1.58935855;
  for (const [x, v, w] of [[17.65763,2.94781,3.36], [17.40588,8.10402,2.46], [17.34203,11.54343,2.46]]) {
    const at = k.frame(x,v,turn);
    box(m.plaster,at(0,.477,.61),[w+.056,.981,.535],turn);
    box(m.walnut,at(0,.948,.721),[w+.139,.067,.456],turn);
    box(m.plaster,at(0,3.667,.595),[w+.139,.398,.692],turn);
    for (const s of both) {
      box(m.plaster,at(s*(w/2+.116),1.94,.614),[.247,3.904,.639],turn);
      box(m.walnut,at(s*(w/2-.023),2.232,.865),[.08,2.534,.048],turn);
      box(m.walnut,at(s*(w*.291),2.221,.295),[.071,2.448,.124],turn);
      // The original narrow stile has only its outdoor face and sides.
      // Close the back of that channel, visible now from the dining room.
      box(m.walnut,at(s*w*.38175,2.213,.267),[.037,2.451,.056],turn);
      for (let j=1; j<7; j++) {
        box(m.walnut,at(s*w*.382, .9475+j*.301, .248), [w*.211,j===3?.065:.03,.061],turn);
      }
    }
    box(m.walnut,at(0,2.864,.839),[w,.076,.044],turn);
  }
  // Lining and seals behind the piers, clear of the original carved
  // stonework and of the retained timber mullions.
  for (const [x,v,w] of [[17.111,1.021,.608],[16.949,5.712,1.984],[16.736,9.811,.717]]) {
    box(m.plaster,[x,1.924,v],[w,3.877,.83],turn);
    box(m.steel,[x-.414,.182,v],[.836,.364,.046],turn);
  }
}

function flooring(k: Bakery) {
  const { m, slab, tile, quad } = k;
  const outline: Plan = [[-4.208,.51],[4.065,.51],[4.38,.218],[17.478,.178],
    [17.191,5.856],[17.076,6.108],[16.974,12.574],[4.047,12.562],[4.026,15.389],[-4.121,15.389]];
  slab(m.terrazzo,outline,-.099,0);
  slab(m.granite,[[-8.079,4.211],[-4.154,4.211],[-4.154,10.645],[-8.079,10.645]],-.06,-.006);
  // Separate grey floor in the window room. The bent grey ribbons and
  // diamond centres recall the warmer terrazzo in the old hall.
  const size = .835;
  tile(m.granite,[10.614,.003,6.274],12.982,12.124);
  for (let i=0; i<15; i++) for (let j=0; j<14; j++) {
    const x=4.757+i*size, v=.843+j*size;
    const mat=(i+j)%2 ? m.slate : m.plaster;
    const flip=(i+j)%2 ? 1:-1;
    for (const s of both) {
      const end=v+.174*flip, mid=v-.174*flip, q=x+.35*s;
      const a=s===1?x:q, b=s===1?q:x, z=s===1?mid:end, u=s===1?end:mid;
      quad(mat,[a,.005,z-.052],[b,.005,u-.052],[b,.005,u+.052],[a,.005,z+.052]);
    }
    if ((i+j)%2===0) tile(m.slate,[x,.005,v-.221],.094,.094,Math.PI/4);
  }
  // Terrazzo keys are two concentric diamonds, with alternate fields
  // of vermilion and green. Four non-overlapping pieces form each band.
  for (let j=0; j<17; j++) for (let i=0; i<9; i++) {
    const x=(i-4)*.803, v=1.411+j*.803;
    const odd=(i+j)%2===1;
    const p=(n:number, r:number):[number,number,number]=>[
      x+Math.cos(n*east)*r,.003,v+Math.sin(n*east)*r];
    for (let h=0;h<4;h++) {
      quad(odd?m.ox:m.malachite,p(h,.402),p(h+1,.402),p(h+1,.326),p(h,.326));
      if (!odd) quad(m.ochre,p(h,.245),p(h+1,.245),p(h+1,.211),p(h,.211));
    }
    tile(odd?m.ochre:m.ox,[x,.003,v],odd?.143:.113,odd?.143:.113,Math.PI/4);
  }
  for (const s of both) {
    tile(m.malachite,[s*3.698,.003,7.835],.097,13.965);
    tile(m.ox,[s*3.797,.003,7.835],.036,14.189);
    tile(m.malachite,[0,.003,7.835+s*6.925],7.292,.115);
    tile(m.ox,[0,.003,7.835+s*7.069],7.523,.047);
  }
  for (const v of [4.682,10.537]) tile(m.brass,[4.098,.007,v],.048,2.522);
}

function passages(k: Bakery) {
  const { m, box, quad, rod } = k;
  // Paired openings link the hall and salon, with the curtains gathered
  // to the sides. All the moving pieces are shown in one visiting state.
  for (const [lo,hi] of [[.34,3.324],[6.04,9.183],[11.891,15.346]]) {
    const v=(lo+hi)*.5, d=hi-lo;
    box(m.plaster,[4.081,1.942,v],[.317,3.926,d]);
    box(m.steel,[4.081,.445,v],[.352,.886,d-.016]);
    for (const h of [.109,.898]) box(m.black,[4.081,h,v],[.373,.037,d+.015]);
    for (let i=0; i<15; i++) for (let j=0; j<4; j++) {
      const z=v+(i-7)*.154, y=.221+.176*j;
      const s=(i+j)%2?1:-1;
      const X=3.902;
      if (s>0) quad(m.silver,[X,y-.05,z-.035],[X,y+.061,z+.018],[X,y+.05,z+.035],[X,y-.061,z-.018]);
      else quad(m.silver,[X,y-.05,z+.035],[X,y-.061,z+.018],[X,y+.05,z-.035],[X,y+.061,z-.018]);
    }
  }
  for (const v of [4.682,10.537]) {
    box(m.plaster,[4.08,3.443,v],[.318,.978,2.728]);
    box(m.walnut,[4.08,2.934,v],[.37,.098,2.75]);
    rod(m.black,[3.826,2.8,v-1.697],[3.826,2.8,v+1.697],.029,true);
    for (const s of both) {
      const z=v+s*1.393;
      box(m.walnut,[4.08,1.439,z],[.346,2.914,.144]);
      box(m.black,[3.89,2.798,z],[.18,.103,.052]);
      for (let j=0;j<18;j++) {
        const fold=(i:number,y:number):[number,number,number]=>[
          3.785+.069*Math.sin(i*1.76+.19*y),y,z+s*(i/18-.5)*(.53-y*.042)];
        quad(m.linen,fold(j,.081),fold(j+1,.081),fold(j+1,2.757),fold(j,2.757));
        if (j%3===0) rod(m.steel,fold(j,2.756),[3.826,2.818,z+s*(j/18-.5)*.412],.014);
      }
    }
  }
}

function atelier(k: Bakery) {
  const { m, box, put, quad, lettering } = k;
  box(m.plaster,[0,1.94,15.3],[8.186,3.943,.167]);
  box(m.steel,[0,.507,15.195],[7.88,1.008,.082]);
  box(m.walnut,[0,1.024,15.148],[7.935,.066,.184]);
  // Tilt back at the top, towards the painted ceiling. Use the existing
  // environment on polished silver, without a separate reflection pass.
  const tilt=-.081;
  const at=(x:number,h:number,depth=0): [number,number,number] =>
    [x,h,15.081-Math.tan(tilt)*(h-2.147)-depth];
  put(new THREE.BoxGeometry(5.952,1.781,.053).rotateX(tilt),m.mirror,at(0,2.147));
  for (const s of both) {
    put(new THREE.BoxGeometry(6.008,.062,.086).rotateX(tilt),m.walnut,at(0,2.147+.909*s));
    put(new THREE.BoxGeometry(.069,1.847,.086).rotateX(tilt),m.walnut,at(s*2.988,2.147));
    for (const x of [1.083,2.086]) {
      put(new THREE.BoxGeometry(.012,1.766,.011).rotateX(tilt),m.steel,at(x*s,2.15,.028));
    }
  }
  lettering(m.enamel,at(0,2.338,.038),'ATELIER PRIMAIRE',2.432,.142,0,tilt);
  // Back of the bake room, viewed through the high pass on the left.
  box(m.plaster,[-8.013,1.927,7.421],[.188,3.87,6.549]);
  for (const v of [4.227,10.571]) box(m.plaster,[-6.038,1.927,v],[4.026,3.89,.145]);
  box(m.linen,[-6.013,3.465,7.415],[3.849,.133,6.371]);
  for (const [low,high] of [[2.63,5.009],[9.971,15.327]]) {
    box(m.plaster,[-4.034,1.946,(low+high)/2],[.155,3.951,high-low]);
    box(m.steel,[-3.925,.401,(low+high)/2],[.089,.796,high-low-.015]);
  }
  for (const [low,high] of [[-.033,1.048],[2.714,3.939]]) {
    box(m.plaster,[-4.035,(low+high)/2,7.49],[.152,high-low,4.969]);
  }
  for (const y of [1.042,2.711]) box(m.black,[-4.019,y,7.49],[.203,.078,5.035]);
  for (let i=0; i<=4; i++) {
    const z=5.013+i*1.238;
    box(m.black,[-4.006,1.868,z],[.135,1.649,.051]);
    if (i===4) continue;
    quad(m.glass,[-4.018,1.053,z],[-4.018,1.053,z+1.235],[-4.018,2.692,z+1.235],[-4.018,2.692,z]);
  }
}

export function room(k: Bakery) {
  const { m, box } = k;
  flooring(k);
  reveals(k);
  passages(k);
  atelier(k);
  box(m.plaster,[10.614,1.94,12.423],[12.934,3.949,.185]);
  box(m.steel,[10.624,.376,12.306],[12.921,.745,.065]);
  box(m.black,[10.624,.773,12.285],[12.957,.039,.11]);
  box(m.plaster,[10.615,3.843,6.267],[12.971,.139,12.348]);
  for (const x of [8.787,13.094]) {
    box(m.plaster,[x,3.648,6.277],[.339,.29,12.29]);
    box(m.plaster,[x,1.801,5.896],[.399,3.616,.415]);
    box(m.steel,[x,.465,5.896],[.445,.932,.45]);
    for (const y of [.051,.938]) box(m.black,[x,y,5.896],[.471,.042,.484]);
  }
  for (const v of [2.621,5.902,9.884]) box(m.plaster,[10.619,3.65,v],[12.866,.301,.299]);
}
