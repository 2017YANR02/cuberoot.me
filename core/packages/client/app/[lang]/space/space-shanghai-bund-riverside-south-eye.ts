import * as THREE from 'three';
import { deck, mix, street } from './space-shanghai-bund-riverside-south-survey';
import { lowEye } from './space-shanghai-bund-riverside-south-hall';
import { handrail } from './space-shanghai-bund-riverside-south-rail';
import { seat } from './space-shanghai-bund-riverside-south-garden';
import type { Point } from './space-shanghai-block';
import type { Quay } from './space-shanghai-bund-riverside-south-kit';
import type { Vec3 } from './space-state';

const highEye=43.45, lookout=deck+5.22;
export const roofSpans:[number,number][]=[[highEye-11.4,highEye+11.4],[lowEye-29.4,lowEye+29.4]];

// The two sections are deliberately different. In elevation the lookout
// has a steep bell-shaped shoulder. The wide lounge is a shallow swell.
// Both fall in section on the street side of the single-storey terminal.
function wave(q:Quay,tall:boolean) {
  const {m}=q;
  const center=tall?highEye:lowEye, half=tall?11.4:29.4;
  // The broad glass facade turns towards the river with the pedestrian
  // route, clearing its full 5 m width at the foot of both structures.
  const front=tall?15.665:10.269;
  const n=tall?36:32;
  const crest=(x:number,t:number)=>{
    if (tall) {
      const a=Math.abs(x)/.336;
      const f=1/(1+a**2.957),end=1/(1+(1/.336)**2.957);
      return .398+mix(18.247,10.79,t)*(f-end)/(1-end);
    }
    return .393+mix(9.88,4.958,t)*(.71*Math.cos(x*Math.PI/2)**2+.29*(1-x*x));
  };
  const point=(x:number,t:number,offset=0):Vec3=>{
    const u=center+x*half;
    const a=(crest(x+.0001,t)-crest(x-.0001,t))/(.0002*half);
    const d=offset/Math.hypot(1,a);
    return [u-a*d,deck+crest(x,t)+d,mix(front+.55*x*x-(tall?0:2.43*x),street(u)-.067,t)];
  };
  // Indexed loft keeps the normals tangent across each zinc sheet. The
  // standing seams have the specified 300 mm nominal pitch. They are
  // folded flanges, separate from the much deeper load-bearing arches.
  // Spend more of the narrow arch's stations on its rounded crown.
  const xAt=(i:number)=>{
    const x=2*i/n-1;
    return tall?x*(.648+.352*x*x):x;
  };
  function skin(offset:number,inside:boolean) {
    const shape=new THREE.BufferGeometry();
    const pos:number[]=[],uv:number[]=[],index:number[]=[];
    const steps=6;
    for(let j=0;j<=steps;j++) for(let i=0;i<=n;i++) {
      const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;
      pos.push(...point(xAt(i),j/steps,offset));
      uv.push((1+xAt(i))*half,j*(street(center)-front)/steps);
      if (i<n && j<steps) {
        if (inside) index.push(a,b,d,a,d,c);
        else index.push(a,c,d,a,d,b);
      }
    }
    shape.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    shape.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    shape.setIndex(index);
    shape.computeVertexNormals();
    q.g.add(shape,inside?m.slate.material:m.zinc.material);
  }
  skin(0,false);
  skin(-.285,true);
  const locks=Math.round((street(center)-front)/.3);
  for(let i=1;i<locks;i++) {
    const t=i/locks;
    for(let j=0;j<n;j++) {
      const a=xAt(j),b=xAt(j+1);
      m.wave.quad(point(a,t,-.009),point(a,t,.053),point(b,t,.053),point(b,t,-.009));
    }
  }

  const run=(t:number,z:number)=>Array.from({length:n+1},(_,i)=>point(xAt(i),t,z));
  for (const t of [0,1]) {
    for(let i=0;i<n;i++) {
      const a=xAt(i),b=xAt(i+1),l=t?b:a,r=t?a:b;
      m.edge.quad(point(l,t,-.285),point(l,t),point(r,t),point(r,t,-.285));
      const strip=(u:number,h:number):Vec3=>{
        const [x,y,z]=point(u,t,h);
        return [x,y,z+(t?.009:-.009)];
      };
      m.warm.quad(strip(l,-.247),strip(l,-.147),strip(r,-.147),strip(r,-.247));
    }
    m.stainless.chain(run(t,.012),.044);
  }
  for(const x of [-1,1]) {
    const a=point(x,0),b=point(x,1);
    const l=x<0?b:a, r=x<0?a:b;
    m.zinc.quad([l[0],deck,l[2]],l,r,[r[0],deck,r[2]]);
    m.iron.strut(l,r,.053);
  }
  for(let i=0;i<7;i++) {
    const t=.042+i*.154;
    // Open channel arches return into the zinc soffit, with a continuous
    // amber strip in every other rib. Avoid occluded steel in the cavity.
    for(let j=0;j<n;j++) {
      const a=xAt(j),b=xAt(j+1),l=t-.0044,r=t+.0044;
      m.iron.quad(point(a,l,-.469),point(a,l,-.22),point(b,l,-.22),point(b,l,-.469));
      m.iron.quad(point(b,r,-.469),point(b,r,-.22),point(a,r,-.22),point(a,r,-.469));
      const underside=i%2===0?m.amber:m.iron;
      underside.quad(point(a,l,-.469),point(b,l,-.469),point(b,r,-.469),point(a,r,-.469));
    }
  }
  for(let i=3;i<n-1;i+=3) m.iron.strut(point(xAt(i),.034,-.377),point(xAt(i),.978,-.377),.094);

  // Linear pendants hung from the interior arches keep the exhibition
  // floor completely free of posts. They share the quay's baked lighting.
  const widthHalf=tall?1.66:10.71;
  for(const t of [.196,.658]) {
    const ref=point(widthHalf/half,t,-.617);
    const y=tall?12.77:ref[1]-.735;
    const v=point(0,t)[2], a=tall?0:-.054;
    q.box(m.iron,center,y,v,2*widthHalf+.158,.139,.217,a);
    q.box(m.warm,center,y-.077,v,2*widthHalf,.042,.177,a);
    for(const i of [-1,0,1]) {
      const u=i*widthHalf,x=center+u,z=v+u*Math.tan(a);
      const [,,frontZ]=point(u/half,0),[,,backZ]=point(u/half,1);
      const top=point(u/half,(z-frontZ)/(backZ-frontZ),-.207)[1];
      m.stainless.strut([x,y,z],[x,top,z],.041);
      if (!tall || i===0) q.light.lamp([x,deck,z],tall?4.32:7.55,tall?.384:.609);
    }
  }

  // Real door openings on the riverside. The upper opening in the narrow
  // pavilion leads onto the lookout. The street glazing has no false exit.
  for(const rear of [false,true]) {
    const t=rear?.997:.036;
    const opening=rear?0:tall?3:1;
    const border=(i:number,y:number):Vec3=>{
      const [u,,z]=point(xAt(i),t);
      return [u,y,z];
    };
    function pane(i:number,l:number,r:number,y:number) {
      m.glass.quad(border(i,y),border(i,l),border(i+1,r),border(i+1,y));
    }
    for(let i=0;i<=n;i++) {
      const a=point(xAt(i),t), h=a[1]-.239;
      const gap=Math.abs(i-n*.5)<opening;
      if(!gap) m.iron.strut(border(i,deck),border(i,h),.085);
      else {
        m.iron.strut(border(i,deck+2.636),border(i,tall?lookout:h),.081);
        if(tall) m.iron.strut(border(i,lookout+2.63),border(i,h),.081);
      }
      if (i===n) continue;
      const b=point(xAt(i+1),t), k=b[1]-.239;
      if (Math.abs(i+.5-n/2)<opening) {
        m.iron.strut(border(i,deck+2.636),border(i+1,deck+2.636),.133);
        if (tall) {
          pane(i,lookout,lookout,deck+2.636);
          m.iron.strut(border(i,lookout+2.63),border(i+1,lookout+2.63),.114);
          pane(i,h,k,lookout+2.63);
        } else pane(i,h,k,deck+2.636);
      } else pane(i,h,k,deck);
      for (let y=deck+2.78;y<Math.min(h,k);y+=2.772) {
        if (!rear && tall && Math.abs(i+.5-n/2)<opening && y>lookout && y<lookout+2.63) continue;
        m.iron.strut(border(i,y),border(i+1,y),.048);
      }
      if (!rear && !tall && i>=5 && i<13) m.brass.strut(border(i,deck+.815),border(i+1,deck+.815),.036);
    }
    if (tall) {
      const line=point(0,t)[2];
      for(let i=-9;i<=9;i++) {
        const y=deck+crest(i*.011,t)-.792;
        q.box(m.iron,center+i*.139,y,line,.076,.841,.113);
      }
    }
  }
}

function watchTower(q:Quay) {
  const {m}=q, x=highEye, lip=12.34,head=20.36, h=.174;
  const outline:Point[]=[[x-2.81,head],[x-2.81,lip+.527],[x-2.52,lip+.171],
    [x-2.09,lip],[x+2.09,lip],[x+2.52,lip+.171],[x+2.81,lip+.527],[x+2.81,head]];
  q.slab(m.edge,outline,lookout,lookout-.411);
  for (const side of [-1,1]) {
    q.box(m.iron,x+side*2.15,(deck+lookout)/2,17.24,.174,lookout-deck-.15,.212);
    q.box(m.warm,x+side*2.21,lookout-.431,16.48,.083,.037,6.621);
    handrail(q,[x+side*2.81,lookout,lip+.527],[x+side*2.81,lookout,head]);
    handrail(q,[x+side*1.22,lookout,head],[x+side*2.81,lookout,head]);
  }
  for(let i=2;i<=6;i++) {
    const [a,b]=outline[i-1],[c,d]=outline[i];
    m.glass.quad([a,lookout,b],[a,lookout+1.09,b],[c,lookout+1.09,d],[c,lookout,d]);
    m.stainless.strut([a,lookout+1.09,b],[c,lookout+1.09,d],.071);
    m.iron.strut([a,lookout,b],[a,lookout+1.089,b],.045);
  }
  let z=head;
  for(let i=1;i<=30;i++) {
    const y=lookout-i*h,step=i===15?1.58:.313;
    q.box(m.tile,x,y-.072,z+step/2,2.394,.144,step+.006);
    q.box(m.slate,x,y+.067,z+.023,2.365,.177,.041);
    q.box(m.brass,x,y-.024,z+step-.013,2.339,.026,.042);
    for(const sign of [-1,1]) {
      const a=x+sign*1.152;
      m.iron.strut([a,y-.075,z],[a,y-.075-h,z+step],.149);
      m.stainless.strut([a,y+1.019,z],[a,y+1.019-h,z+step],.058,6);
      if(i%3===1) m.iron.strut([a,y,z],[a,y+1.019,z],.041);
    }
    z+=step;
  }
}

export function eyePavilions(q:Quay) {
  wave(q,true);
  wave(q,false);
  watchTower(q);
  const {m}=q;
  // The central exhibition floor is free of posts. The long seating
  // benches and end vents are in the lower parts of the wave.
  for(const side of [-1,1]) {
    for(const v of [14.7,21.84,26.89]) {
      seat(q,lowEye+side*11.86,deck,v,5.86,0,false);
      q.box(m.oak,lowEye+side*16.2,deck+.56,v,.737,1.121,2.896);
      q.box(m.ash,lowEye+side*16.2,deck+1.132,v,.806,.074,2.969);
      q.box(m.warm,lowEye+side*15.824,deck+1.065,v,.044,.042,2.858);
    }
    for (let j=0;j<7;j++) {
      const x=lowEye+side*(18.9+.135*j);
      q.box(m.iron,x,deck+.838,18.96,.048,1.691,16.242);
    }
    seat(q,highEye+side*1.91,deck,19.374,2.13,Math.PI*.5,false);
  }
}
