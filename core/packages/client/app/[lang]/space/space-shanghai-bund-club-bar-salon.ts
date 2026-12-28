import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { votive } from './space-shanghai-bund-club-bar-counter';
import type { Vec3 } from './space-state';
import type { Finish, Woodwork } from './space-shanghai-bund-club-bar-kit';

// Sloping upholstered backs run round into the arms, all the way down to
// the seat rail. Two different profiles are used for table and counter seats.
function chair(k: Woodwork, x: number, d: number, yaw: number, tall: boolean,
  leather: Finish = k.m.grey) {
  const { m, line, disc, strip } = k;
  const y = tall ? .786:.448, w = tall ? .242:.318, depth = tall ? .236:.296;
  const r = tall ? .169:.204;
  k.place(x,0,d,yaw,()=>{
    disc(m.wenge,0,y-.111,0,w,.065,depth,.97,10);
    disc(leather,0,y-.045,.009,w,.105,depth,.93,12);
    for (const s of both) {
      for (const f of both) {
        line(m.wenge,[s*(r+.03),.001,f*(r+.031)],[s*r,y-.103,f*r],.039,.042);
      }
      if (tall) {
        line(m.walnut,[s*(r+.019),.279,-.182],[s*(r+.019),.279,.182],.029);
        line(s<0 ? m.walnut:m.gold,[-.192,.278,.189*s],[.192,.278,.189*s],.031);
      }
    }
    const point = (t: number, inset: number, height: number, trim = 0): Vec3 => {
      const a = (t-.5)*(tall ? 3.97:4.69), top = Math.pow(Math.max(0,Math.cos(a)),2.62);
      const u = (w+.049-inset)*Math.sin(a);
      const v = .014-(depth+.028-inset)*Math.cos(a)-height*top*.058;
      return [u,y-.111+height*((tall ? .232:.309)+.193*top)-trim,v];
    };
    const n = tall ? 12:14;
    strip(leather,n,(t,h)=>point(t,.059,h ? 1:0));
    strip(leather,n,(t,h)=>point(1-t,0,h ? 1:0));
    strip(leather,n,(t,h)=>point(t,h ? 0:.059,1));
    for (const i of [0,1]) {
      strip(leather,1,(t,h)=>point(i,.059*(i ? 1-t:t),h ? 1:0));
    }
    // Brass nail heads along the crest rail, facing out.
    const count = tall ? 16:21;
    for (let j=0;j<count;++j) {
      const start = (j+.314)/count;
      strip(m.gold,1,(t,h)=>point(start+(.22-.22*t)/count,-.004,1,h ? .018:.033));
    }
  });
}

function occasional(k: Woodwork, x: number, z: number, table = false) {
  const { m, turn, disc } = k;
  const y = table ? .639:.499, r = table ? .449:.417;
  turn(m.wenge,x,0,z,[[.302,0],[.24,.05],[.068,.116],[.044,y-.144],[.181,y-.071]],1,8);
  disc(m.gold,x,.069,z,.189,.015,.189,.92,9);
  disc(m.walnut,x,y-.041,z,r,.067,r*.904,1.024,14);
  disc(m.maple,x,y-.067,z,r,.014,r*.915,1,14);
  votive(k,x,y-.006,z);
}

function settee(k: Woodwork, x: number, z: number, a: number) {
  const { m, box, line, strip, place } = k;
  place(x,0,z,a,()=>{
    box(m.wenge,0,.153,0,1.99,.196,.719);
    k.add(m.ochre,new THREE.CylinderGeometry(.086,.088,1.921,9).rotateZ(pi/2),0,.319,.345);
    box(m.ochre,0,.346,-.012,1.884,.22,.736);
    const back = (t: number,y: number): Vec3 => {
      const a = (t-.5)*3.794;
      const curl = Math.pow(Math.max(0,-Math.cos(a)),.59);
      return [1.003*Math.sin(a),y-.093*curl,-.054-.391*Math.cos(a)+.387*curl];
    };
    strip(m.ochre,22,(t,h)=>back(t,h ? .918:.316));
    strip(m.ochre,22,(t,h)=>{
      const [u,v,d] = back(1-t,h ? .918:.24);
      return [u*1.093,v,d-.134];
    });
    strip(m.ochre,22,(t,h)=>{
      const [u,v,d] = back(t,.918);
      return [u*(h ? 1.093:1),v,d-(h ? .134:0)];
    });
    for (const s of both) {
      place(.956*s,0,.004,.065*s,()=>{
        k.add(m.ochre,new THREE.CylinderGeometry(.126,.119,.846,9).rotateX(pi/2),0,.689,.017);
        box(m.ochre,0,.446,.01,.218,.431,.79);
      });
      const mat = s>0 ? m.cabernet:m.walnut;
      k.add(mat,new THREE.BoxGeometry(.422,.4,.131).rotateX(-.207).rotateZ(.138*s),s*.624,.648,-.199);
      for (const t of both) line(m.wenge,[s*.876,0,t*.308],[s*.831,.147,t*.308],.058);
    }
    for (let i=-3;i<=3;++i) {
      const [u,y,d] = back(.5+i*.068,.751);
      k.add(m.walnut,new THREE.OctahedronGeometry(.019),u,y,d+.013);
    }
  });
}

// The low footed bowl, pleated fans, tied leaves and sprays of orchids come
// from the long centre table in the early photographs of the restored room.
export function arrangement(k: Woodwork, x: number, y: number, z: number) {
  const { m, add, line, strip } = k;
  k.place(x,y,z,0,()=>{
    k.turn(m.bronze,0,0,0,[[.149,0],[.143,.039],[.22,.081],[.269,.17],[.231,.209]],1,11);
    k.disc(m.leaf,0,.192,0,.239,.037,.239,.793,10);
    for (let i=0;i<15;++i) {
      const a=2.4*i, u=Math.cos(a), v=Math.sin(a), t=.11+.007*i;
      const h = 1.103+.24*Math.sin(a*5);
      line(m.leaf,[.046*u,.194,.046*v],[t*u,h,t*v],.027,.02);
      if (i%2===0) {
        strip(m.olive,5,(s,high)=>[
          .073*u+u*s*.29+(high ? -.041:.041)*v,
          .21+s*.296+.083*Math.sin(pi*s),.072*v+v*s*.29+(high ? .041:-.041)*u]);
      }
      for (let j=0; j<4; ++j) {
        const h0=.329+.15*Math.sin(i)+j*.184, q=.214+.022*Math.sin(i*2.1+j);
        const color = j<1 ? m.shell:m.petal;
        line(m.leaf,[t*.5*u,h0-.062,t*.5*v],[q*u,h0,v*q],.011);
        add(color,new THREE.OctahedronGeometry(.077).scale(1.41,.913,1.04).rotateY(a),u*q,h0,v*q);
        add(m.washed,new THREE.OctahedronGeometry(.057),u*q+.034,h0+.043,v*q+.017);
      }
    }
    k.disc(m.gold,0,.526,0,.131,.033,.131,1,11);
  });
}

function featureTable(k: Woodwork) {
  const { m, box } = k;
  k.place(29.168,0,6.252,0,()=>{
    box(m.wenge,0,.802,0,1.58,.145,1.488);
    box(m.maple,0,.886,0,1.621,.046,1.534);
    box(m.walnut,0,.917,0,1.596,.032,1.51);
    for (const s of both) for (const a of both) {
      k.turn(m.wenge,s*.687,0,a*.623,[[.054,0],[.078,.042],[.043,.508],[.077,.624],[.082,.751]],1,7);
    }
    arrangement(k,0,.933,0);
    for (let i=-2;i<=2;++i) {
      box(m.shell,i*.24,.948,.542,.209,.028,.287);
      box(i<0 ? m.wenge:m.cabernet,i*.24,.966,.54,.213,.012,.293);
      box(m.gold,i*.24,.974,.525,.093,.005,.042);
    }
  });
}

export function salon(k: Woodwork) {
  // Group the stools into pairs and keep the chamfered centre unoccupied.
  for (const x of [10.324,12.712,14.76,16.942,18.734,20.61,
    26.241,28.29,30.24,32.968,35.183,37.706]) {
    for (const s of both) chair(k,x+s*.384,3.266,pi+.118*s,true);
  }
  for (const [i,x] of [10.732,14.458,21.372,25.423,32.063,35.491,38.923].entries()) {
    const d = i===2||i===3 ? 5.962:6.264;
    occasional(k,x,d,true);
    for (let j=0;j<4;++j) {
      const t = j*pi/2+i*.157;
      chair(k,x+.842*Math.sin(t),d+.796*Math.cos(t),pi-t,false,i%3===1 ? k.m.ochre:k.m.grey);
    }
  }
  featureTable(k);
  settee(k,1.974,3.45,-pi/2);
  settee(k,3.943,-1.574,0);
  settee(k,3.682,7.335,pi);
  for (const [x,d,a] of [[3.339,3.453,pi/2],[3.965,-.328,pi],[3.698,6.173,0]]) {
    occasional(k,x,d);
    for (const s of both) {
      chair(k,x+s*.523*Math.cos(a)+.747*Math.sin(a),
        d+s*.523*Math.sin(a)-.747*Math.cos(a),a+.36*s,false,k.m.cabernet);
    }
  }
}
