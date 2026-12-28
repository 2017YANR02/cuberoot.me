import * as THREE from 'three';
import type { Plan, Point } from './space-shanghai-block';
import { first, halfArch, landing, midway, pi, rise, upper, upperWall, well, type Frame, type Hall } from './space-shanghai-bund-28-hall-kit';

// Vertical square glazed tiles, clipped against the two inclined stringers.
// The line of the glaze follows the stairs while the bed joints remain level.
function skirt(k: Hall, frame: Frame, run: number, low: number, high: number) {
  const {m}=k;
  const slope=(high-low)/run;
  const level=(x: number)=>low+x*slope;
  const section=(a: number,b: number): Plan => [[0,low+a],[run,high+a],[run,high+b],[0,low+b]];
  frame.relief(m.shade,section(.065,1.092),0,.019);
  frame.relief(m.black,section(-.065,.144),0,.064);
  frame.relief(m.black,section(.131,.171),.023,.057);
  frame.relief(m.green,section(1.043,1.106),.017,.029);
  frame.relief(m.green,section(1.121,1.139),.014,.031);
  frame.relief(m.tileLight,section(1.102,1.123),.019,.019);
  frame.relief(m.tileLight,section(1.133,1.198),.003,.057);
  frame.relief(m.cream,section(1.182,1.217),.026,.049);

  const batches=[[],[]] as number[][];
  function clip(poly: Plan, offset: number, sign: number) {
    const result: Plan=[];
    for (let j=0;j<poly.length;j++) {
      const a=poly[j],b=poly[(j+1)%poly.length];
      const v=(a[1]-level(a[0])-offset)*sign, w=(b[1]-level(b[0])-offset)*sign;
      if (v>=0) result.push(a);
      if (v*w<0) {
        const t=v/(v-w);
        result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      }
    }
    return result;
  }
  const n=Math.round(run/.151), pitch=run/n;
  for (let i=0;i<n;i++) {
    const x=i*pitch+.0015, r=(i+1)*pitch-.0015;
    for (let j=Math.floor(level(x)/.152);j<Math.ceil((level(r)+1.056)/.152);j++) {
      const y=j*.152+.00145, top=y+.1491;
      const tile: Plan=[[x,y],[r,y],[r,top],[x,top]];
      const poly=clip(clip(tile,.163,1),1.054,-1);
      const out=batches[(j*13+i*7+i*j)%5===0?1:0];
      for (let s=1;s<poly.length-1;s++) {
        const [a,b,c]=[poly[0],poly[s],poly[s+1]];
        if (Math.abs((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))<.000001) continue;
        out.push(...a,.026,...b,.026,...c,.026);
      }
    }
  }
  for (const [i,points] of batches.entries()) {
    if (!points.length) continue;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(points.length/3*2),2));
    geo.computeVertexNormals();
    frame.add(i?m.tileLight:m.tile,geo);
  }
  // A restrained lozenge relief on the dark-green border. The pattern
  // is an interpretation of the restored Art Deco line, not a decal.
  for (let j=0;j<n;j++) {
    const x=(j+.5)*pitch;
    const p=(u: number,y: number): Point => [x+u,level(x+u)+1.074+y];
    frame.relief(m.tileLight,[p(-.041,0),p(0,-.017),p(.041,0),p(0,.017)],.047,0);
  }
}

export function stairTiles(k: Hall) {
  const {frame}=k;
  skirt(k,frame(-halfArch,0,first,-pi/2),first-landing,rise,midway);
  skirt(k,frame(halfArch,0,landing,pi/2),first-landing,midway+rise,upper);
  skirt(k,frame(-halfArch,0,landing,-pi/2),landing-well,midway,midway);
  skirt(k,frame(halfArch,0,well,pi/2),landing-well,midway,midway);
  skirt(k,frame(-halfArch,0,well),halfArch*2,midway,midway);
  skirt(k,frame(halfArch,0,-6.655,pi/2),2.595,2*rise,2*rise);
  skirt(k,frame(.133,0,-6.649),halfArch-.133,2*rise,2*rise);
  for (const s of [-1,1]) {
    skirt(k,frame(s*halfArch,upper,s<0?upperWall:first,s*pi/2),upperWall-first,0,0);
  }
}
