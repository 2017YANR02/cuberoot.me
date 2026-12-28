import * as THREE from 'three';
import { localFace, planPoint, type Point } from './space-shanghai-block';
import { hall, floor, sides, type Jiushi } from './space-shanghai-bund-jiushi-kit';

function liftHall(k: Jiushi) {
  const { m, rect, box, sign } = k;
  const start = 2.8, end = 17.94, gap = 1.68;
  const up = hall+3.17;
  // The paired banks and the central aisle follow the standard floor plan.
  // The lift doors stop at the sill. The sky lobbies use camera starts.
  for (const d of sides) {
    const f = localFace(d*gap,(start+end)/2,d*Math.PI/2);
    rect(m.orange,f,0,hall+1.615,-.118,end-start,3.23,.236);
    rect(m.silver,f,0,hall+.064,.027,end-start,.128,.076);
    rect(m.lamp,f,0,up-.083,.024,end-start,.052,.059);
    for (let i = -2; i <= 2; i++) {
      const u = i*2.973;
      rect(m.frame,f,u,hall+1.315,.053,1.678,2.63,.133);
      for (const side of sides) {
        rect(m.silver,f,u+side*.352,hall+1.156,.134,.693,2.31,.051);
        rect(m.silver,f,u+side*.776,hall+1.31,.136,.093,2.614,.081);
      }
      rect(m.joint,f,u,hall+2.471,.131,.267,.104,.027);
      rect(m.glow,f,u,hall+2.479,.156,.086,.035,.023);
      rect(m.silver,f,u+1.197,hall+1.182,.027,.143,.357,.054);
      for (const side of sides) rect(side>0 ? m.glow : m.joint,f,u+1.197,hall+1.182+side*.074,.062,.06,.054,.021);
      rect(m.lamp,f,u,up-.02,.662,.15,.035,.139);
    }
  }
  box(m.ceiling,0,up+.093,10.37,3.36,.184,15.16);
  box(m.panel,0,up-1.592,end,3.37,3.19,.157);
  box(m.vent,0,up-.058,10.37,.21,.101,15.074);
  box(m.oak,0,hall+.297,16.76,1.74,.59,.571);
  box(m.turf,0,hall+.678,16.76,1.619,.207,.469);
  sign(m.frame,localFace(0,17.86,Math.PI),'1',[0,hall+1.989,.004],.526,.73,.044);
  for (const d of sides) {
    box(m.white,d*12.19,hall+3.694,2.971,20.99,7.392,.361);
    box(m.orange,d*1.802,hall+1.599,2.65,.241,3.197,.344);
    box(m.silver,d*1.977,hall+1.616,2.691,.125,3.231,.242);
    box(m.silver,d*12.21,hall+.091,2.756,20.405,.18,.089);
    box(m.blue,d*6.56,hall+1.126,2.754,1.038,2.251,.106);
    box(m.silver,d*6.96,hall+1.081,2.675,.066,.674,.067);
    box(m.orange,d*15.543,hall+1.582,2.742,2.634,3.16,.12);
    box(m.frame,d*15.543,hall+1.22,2.663,2.071,2.438,.122);
    box(m.silver,d*15.543,hall+2.668,2.66,2.043,.092,.213);
    // Open lanes at either side of each reader as well as on the axis.
    box(m.frame,d*1.158,hall+.487,1.537,.22,.962,1.518);
    box(m.silver,d*1.158,hall+.877,1.537,.247,.239,1.574);
    box(m.joint,d*1.158,hall+1.006,.986,.129,.025,.256);
    box(m.ice,d*1.158,hall+1.022,.872,.091,.014,.037);
    box(m.clear,d*.983,hall+.628,1.473,.02,.609,.856);
  }
  box(m.white,0,up+2.129,2.973,3.411,4.257,.352);
  box(m.silver,0,up+.045,2.64,4.07,.194,.29);
  box(m.lamp,0,up-.054,2.612,3.245,.022,.135);
}

function counter(k: Jiushi) {
  const { m, slab, drum, box } = k;
  const x = 2.951, z = -5.732;
  function curve(r: number, n = 26) {
    return Array.from({length:n+1},(_,i): Point => {
      const t = Math.PI*(.748 + i*1.501/n);
      return [x+r*Math.cos(t),z+r*Math.sin(t)];
    });
  }
  const ring = (r: number, inner: number) => [...curve(r),...curve(inner).reverse()];
  slab(m.joint,ring(2.012,1.527),hall,hall+.128);
  slab(m.silver,ring(2.093,1.503),hall+.128,hall+.998);
  slab(m.frame,ring(2.146,1.444),hall+.998,hall+1.032);
  slab(m.oak,ring(1.5,1.121),hall+.728,hall+.791);
  for (const h of [.417,.703]) {
    const points = curve(2.097);
    for (let i = 1; i < points.length; i++) {
      const [a,b] = points[i-1], [u,v] = points[i];
      m.frame.quad([a,hall+h,b],[a,hall+h+.017,b],[u,hall+h+.017,v],[u,hall+h,v]);
    }
  }
  for (const d of sides) {
    box(m.frame,x+d*.68,hall+.88,z-1.134,.084,.184,.094);
    box(m.joint,x+d*.68,hall+1.126,z-1.134,.598,.344,.041);
    box(m.shade,x+d*.68,hall+1.137,z-1.108,.561,.289,.009);
  }
  drum(m.frame,x+.08,z+.59,hall,.08,.304);
  drum(m.silver,x+.08,z+.59,hall+.08,.42,.044);
  drum(m.seat,x+.08,z+.59,hall+.476,.116,.318);
  // A small brass vase and stems on the outside lip, below eye level.
  drum(m.gold,x-1.835,z+.15,hall+1.032,.279,.068,.144);
  for (let i=0; i<7; i++) {
    const t=i*2.399, u=x-1.835+.184*Math.cos(t), v=z+.15+.15*Math.sin(t);
    const y=hall+1.435+.072*Math.sin(i*1.72);
    m.turf.strut([x-1.835,hall+1.265,z+.15],[u,y,v],.012);
    drum(i%2===0? m.red : m.orange,u,v,y-.027,.097,.055,.019,7);
  }
}

function hallPlant(k: Jiushi, x: number, z: number, h: number) {
  const { drum, m } = k;
  drum(m.white,x,z,hall,.681,.336,.239);
  drum(m.turf,x,z,hall+.683,.076,.297);
  k.treeAt(x,hall+.712,z,h,.783);
}

function orchids(k: Jiushi, x: number, z: number) {
  const { m, g, drum } = k;
  const profile = [[.183,0],[.248,.468],[.196,.695],[.201,.715],[.179,.715],[.179,.684]];
  const pot = new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)),16);
  g.add(pot,m.white.material,[x,hall,z]);
  drum(m.oak,x,z,hall+.687,.022,.181);
  for (let i=0; i<7; i++) {
    const t = i*2.399;
    const leaf = new THREE.SphereGeometry(1,5,3);
    leaf.scale(.072,.027,.193).rotateX(-.344).translate(0,.05,.181).rotateY(t);
    g.add(leaf,m.turf.material,[x,hall+.717,z]);
  }
  for (let i=0; i<4; i++) {
    const t = 2.399*i, a = x+.167*Math.cos(t), b = z+.167*Math.sin(t);
    const y = hall+1.054+.172*Math.cos(.797+i*1.87);
    m.turf.strut([x,hall+.677,z],[a,y,b],.014);
    for (let j=0; j<5; j++) {
      const petal = new THREE.SphereGeometry(1,5,3);
      petal.scale(.042,.061,.026).translate(0,.048,0).rotateZ(j*Math.PI*.4).rotateY(t);
      g.add(petal,m.red.material,[a,y,b]);
    }
    drum(m.gold,a,b,y-.023,.041,.034,.028,6);
  }
}

export function jiushiLobby(k: Jiushi) {
  const { m, box, drum, radius, point, turn } = k;
  const top = floor(2)-.562;
  for (const x of [-18,-10.8,-3.6,3.6,10.8,18]) {
    const i = 20+Math.asin(x/(radius-3.46))/turn;
    const [,edge] = point(i,-3.46);
    drum(m.white,x,.281,hall,top-hall-.04,.698,.698,24);
    drum(m.silver,x,.281,hall,.105,.723,.723,24);
    drum(m.joint,x,.281,top-.116,.116,.894,.894,24);
    box(m.joint,x,top-.063,(.281+edge)/2,.287,.122,.281-edge);
    for (const z of [-1.241,1.662]) if (z>edge+.36) {
      drum(m.lamp,x+1.059,z,top-.048,.052,.126,.126,10);
      drum(m.frame,x+1.059,z,top-.037,.037,.167,.167,10);
    }
  }
  for (const z of [-.442,1.016]) box(m.joint,0,top-.065,z,36.513,.123,.193);
  for (let i=6; i<=34; i+=2) {
    const [x,z] = point(i,-4.315);
    drum(m.lamp,x,z,top-.043,.045,.091,.091,10);
  }
  liftHall(k);
  counter(k);
  hallPlant(k,-9.125,1.195,2.011);
  hallPlant(k,4.976,1.116,1.658);
  hallPlant(k,9.7,-5.133,2.483);
  orchids(k,-4.751,.622);
  orchids(k,3.053,-.712);

  const bench = localFace(13.2,-3.042,.38);
  k.rect(m.seat,bench,0,hall+.392,0,3.31,.214,.768);
  k.rect(m.seat,bench,0,hall+.674,-.345,3.31,.406,.126);
  for (const u of [-1.283,1.283]) {
    k.rect(m.silver,bench,u,hall+.145,0,.115,.292,.681);
    const [x,z] = planPoint(bench,u,1.118);
    drum(m.silver,x,z,hall,.392,.054,.207);
    drum(m.stone,x,z,hall+.392,.074,.358);
  }
}
