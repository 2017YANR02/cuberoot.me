import { ShapeGeometry } from 'three';
import { hallX, tau, type Du } from './space-shanghai-raffles-two-kit';
import type { Vec3 } from './space-state';

// Interlocked half-discs of lit stone in the photographed reception
// screen. Every arc is modelled. No external image is used as a map.
function backlight(k: Du) {
  const {m,mesh,box}=k;
  const half=1.35,z=7.994;
  box(m.onyx,hallX,1.599,7.963,2.769,2.764,.045);
  for (const side of [-1,1]) {
    box(m.brass,hallX+side*1.382,1.604,7.99,.035,2.81,.072);
    box(m.brass,hallX,1.604+side*1.389,7.986,2.752,.036,.087);
    box(m.marble,hallX+side*1.461,1.603,7.985,.125,3.188,.083);
  }
  // Clip the end motifs to the square inset, including their gold outlines.
  function arc(x:number,y:number,a:number,r:number,s:number) {
    const count=r>.26?13:8;
    const b=s===0?mesh(m.brass):mesh(m.lamp);
    const v=r+(s===0?.012:.013);
    const p=(u:number,d:number):Vec3=>[hallX+x+u*Math.cos(d),1.604+y+u*Math.sin(d),z];
    for(let n=0;n<count;n++) {
      const u=a+Math.PI*n/count,d=a+Math.PI*(n+1)/count;
      const points=[p(v,u),p(v,d),p(r,d),p(r,u)] as const;
      if (points.every(([i,j])=>Math.abs(i-hallX)<half && Math.abs(j-1.604)<half)) b.quad(...points);
    }
  }
  // Facing pairs share a tile and just touch the neighbouring pairs.
  // This keeps the luminescent bands disjoint on their common plane.
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++) {
    const x=i*.898,y=j*.898;
    const horizontal=(i+j)%2===0;
    for(let t=0;t<11;t++){
      const r=.434-t*.0388;
      if(horizontal){
        arc(x-.448,y,-Math.PI/2,r,t);
        arc(x+.448,y,Math.PI/2,r,t);
      } else {
        arc(x,y-.448,0,r,t);
        arc(x,y+.448,Math.PI,r,t);
      }
    }
  }
}

function lettering(k:Du) {
  const {m,mesh,font}=k;
  const inscription='SELECTION BY DU';
  if([...inscription].some(c=>!font.data.glyphs[c]))return;
  const text=new ShapeGeometry(font.generateShapes(inscription,1),2);
  text.computeBoundingBox();
  const {min,max}=text.boundingBox!, index=text.getIndex()!, p=text.getAttribute('position');
  const point=(i:number):Vec3=>[hallX+.713*((p.getX(i)-min.x)/(max.x-min.x)-.5),.421+.062*(p.getY(i)-min.y)/(max.y-min.y),9.553];
  const ink=mesh(m.white);
  for(let j=0;j<index.count;j+=3) {
    const a=point(index.getX(j)),b=point(index.getX(j+1)),c=point(index.getX(j+2));
    const area=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
    if(area>6e-7)ink.triangle(a,b,c);
  }
  text.dispose();
  const curve=(r:number,h:number,n:number)=>Array.from({length:n},(_,i):Vec3=>{
    const a=tau*i/n,d=r+h*Math.cos(4*a);
    return [hallX+Math.cos(a)*d,.697+Math.sin(a)*d,9.556];
  });
  ink.chain(curve(.139,0,24),.009,4,true);
  ink.chain(curve(.079,.026,32),.016,4,true);
}

export function reception(k: Du) {
  const {m,box,disk,line}=k;
  backlight(k);
  box(m.iron,hallX,.084,9.153,1.404,.151,.537);
  box(m.wood,hallX,.574,9.145,1.736,.88,.721);
  box(m.bronze,hallX,.576,9.519,1.447,.904,.049);
  box(m.shadow,hallX,.576,9.544,1.429,.879,.012);
  for(const d of [-1,1]) {
    box(m.marble,hallX+d*.805,.567,9.537,.142,.836,.063);
    box(m.brass,hallX+d*.873,.583,9.184,.031,.864,.774);
  }
  box(m.onyx,hallX,1.036,9.161,1.812,.062,.802);
  lettering(k);
  for(const x of [hallX-.838,hallX+.838])for(const z of [9.371,10.96,12.55]){
    disk(m.bronze,x,3.23,z,.117,.083,10);
    disk(m.warm,x,3.093,z,.058,.191,9);
    for(let j=0;j<10;j++) {
      const a=tau*j/10,u=x+.081*Math.sin(a),v=z+.081*Math.cos(a);
      line(m.crystal,[u,2.967,v],[u,3.197,v],.022);
    }
  }
}
