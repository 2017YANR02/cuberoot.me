import * as THREE from 'three';
import { between, length, localFace, panel, wordmark, type Plan, type Point } from './space-shanghai-block';
import { curve, lawnY, oval, seq, signs, tau, up, type Park } from './space-shanghai-bund-parkland-kit';
import type { Plants } from './space-shanghai-bund-parkland-planting';
import type { Vec3 } from './space-state';

// The silver seed by the Rainbow Bridge contains the lift to the car park.
// Leave a real opening in its southern quadrant. The upper arch and both
// jambs turn in to the smaller lift door, independent of the canopy above.
export function silverSeed(k:Park) {
  const {m,g,batch,post}=k;
  const f=localFace(-12.31,23.17,-.077);
  const rows:[y:number,radius:number,opening:number][]=[
    [.034,2.92,1.949],[.395,3.121,2.055],[.895,3.317,2.145],
    [1.507,3.493,2.177],[2.15,3.59,2.112],[2.606,3.607,1.978],
    [2.994,3.602,1.726],[3.271,3.587,1.432],[3.469,3.566,1.12],
    [3.613,3.545,.715],[3.704,3.531,.392],[3.751,3.521,0],
    [4.115,3.426,0],[4.732,3.218,0],[5.294,2.972,0],[5.867,2.638,0],
    [6.427,2.223,0],[6.914,1.766,0],[7.298,1.292,0],[7.649,.774,0],
    [7.912,.287,0],[8.022,0,0],
  ];
  const n=56;
  const p:number[]=[],norm:number[]=[],uv:number[]=[],ix:number[]=[];
  const edge:Vec3[]=[];
  for(const [i,[y,r,w]] of rows.entries()) {
    const lo=rows[Math.max(0,i-1)],hi=rows[Math.min(i+1,rows.length-1)];
    const start=w>0?Math.asin(w/r):0;
    for(let j=0;j<=n;j++) {
      const t=start+(tau-2*start)*j/n;
      const x=Math.sin(t),z=Math.cos(t);
      const vertex=f(x*r,y,z*r);
      if(j===0)edge.push(vertex);
      const normal=r===0 ? new THREE.Vector3(0,1,0) :
        new THREE.Vector3(x,(lo[1]-hi[1])/(hi[0]-lo[0]),z).normalize().applyAxisAngle(new THREE.Vector3(0,1,0),.077);
      p.push(...vertex);norm.push(...normal.toArray());uv.push(j/n,y/8);
      if(i&&j) {
        const a=i*(n+1)+j,b=a-n-1;
        ix.push(b-1,b,a-1);
        if(r>0)ix.push(b,a,a-1);
      }
    }
  }
  const skin=new THREE.BufferGeometry();
  skin.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  skin.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
  skin.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  skin.setIndex(ix);g.add(skin,m.silver);
  const arch=rows.slice(0,12);
  // The inside of the reveal is one bent metal sheet on either side of
  // the arch. Sharing vertices preserves a continuous reflected highlight.
  for(const j of signs) {
    const xyz:number[]=[],st:number[]=[],tri:number[]=[];
    for(const [i,[y,r,w]] of arch.entries()) {
      const a:Vec3=j===1?edge[i]:f(-w,y,Math.sqrt(r*r-w*w));
      const b=f(j*w*.763,y,1.197);
      xyz.push(...a,...b);st.push(0,y,1,y);
      if(!i)continue;
      const l=2*i;
      if(j===1)tri.push(l-2,l,l+1,l-2,l+1,l-1);
      else tri.push(l-1,l+1,l,l-1,l,l-2);
      const prev=(i:number):Vec3=>[xyz[3*i],xyz[3*i+1],xyz[3*i+2]];
      batch(m.silver).strut(prev(l-2),a,.074,6);
      batch(m.lamp).strut(prev(l-1),b,.036);
      const bx=arch[i-1][2]*.763,cx=w*.763;
      const p=f(0,arch[i-1][0],1.181);
      const q=f(0,y,1.181);
      const u=f(j*bx,arch[i-1][0],1.181),v=f(j*cx,y,1.181);
      const wall=batch(m.dark);
      if(j===1) {
        if(cx)wall.quad(p,u,v,q); else wall.triangle(p,u,q);
      } else if(cx)wall.quad(q,v,u,p); else wall.triangle(q,u,p);
    }
    const reveal=new THREE.BufferGeometry();
    reveal.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    reveal.setAttribute('uv',new THREE.Float32BufferAttribute(st,2));
    reveal.setIndex(tri);reveal.computeVertexNormals();
    g.add(reveal,m.alloy);
  }
  for(const side of signs) {
    panel(g,f,[.64,2.373,.044],[.332*side,1.393,1.213],m.alloy);
    panel(g,f,[.138,2.473,.153],[.731*side,1.432,1.252],m.silver);
    panel(g,f,[.192,.391,.092],[1.127*side,1.36,1.233],m.alloy);
    batch(m.lamp).strut(f(side*1.127,1.293,1.28),f(side*1.127,1.314,1.28),.044,6);
  }
  panel(g,f,[1.618,.19,.162],[0,2.669,1.25],m.silver);
  panel(g,f,[.397,.119,.054],[0,2.856,1.234],m.lamp);
  panel(g,f,[3.91,.063,2.403],[0,.177,2.325],m.slab);
  for(let i=0;i<3;i++)panel(g,f,[1.49,.019,.015],[0,.215,1.377+.06*i],m.dark);
  post(-12.31,.021,23.17,3.07,.144,m.dark,3.05,36);
  k.path([[-12.19,25.63],[-11.58,28.22],[-9.04,32.07]],2.08,.198,m.slab,.052);
  k.light.lamp(f(0,0,3.075),4.112,.63);
}

// The three low horizontal shells at Music Gate conceal air shafts, unlike
// the taller seed. Retain their different diameters and a shadowed vent base.
export function musicGarden(k:Park) {
  const {g,m,batch,slab}=k;
  for(const [x,z,a,h,b,angle] of [
    [336.23,19.6,3.584,3.902,3.034,-.19],
    [348.72,14.71,4.78,4.71,3.883,-.219],
    [358.45,16.61,1.946,1.958,1.638,-.314],
  ]) {
    const profile=new THREE.SplineCurve([[.919,.006],[.991,.235],[.997,.49],[.927,.681],
      [.786,.818],[.562,.917],[.314,.976],[0,1]].map(([x,y])=>new THREE.Vector2(x,y)));
    const geo=new THREE.LatheGeometry(profile.getSpacedPoints(18),48);
    const v=geo.attributes.position;
    // Omit one triangle per segment where the latitude collapses at the pole.
    const idx=Array.from(geo.index!.array);
    const valid:number[]=[];
    for(let i=0;i<idx.length;i+=3) {
      if(idx.slice(i,i+3).filter(j=>v.getY(j)>.99999).length<2)valid.push(idx[i],idx[i+1],idx[i+2]);
    }
    geo.setIndex(valid);
    geo.scale(a,h,b).rotateY(-angle);
    g.add(geo,m.silver,[x,.221,z]);
    slab(oval(x,z,.91*a,.91*b,36,angle),.27,.21,m.dark);
    for(let t=0;t<3;t++)batch(m.alloy).chain(oval(x,z,.916*a,.916*b,36,angle)
      .map(p=>up(p,.136+.037*t)),.016,4,true);
    k.light.shade([x,0,z],a*1.288,b*1.22,angle);
  }
}

// Segmented, upturned dugout and paired polished blades. This records a
// fixed pose of the moving installation at the East Daming Road entrance.
export function dreamBoat(k:Park,plants:Plants) {
  const {g,m,batch}=k;
  const f=localFace(3.15,-76.38,Math.PI+.176);
  const keel=(x:number)=>.64+.053*(x-1.81)**2+.094*Math.max(0,x-3)**2;
  const point=(x:number,a:number):Vec3=>{
    const b=.19+.618*Math.cos(.212*x);
    return f(x,keel(x)+.744*b*(1-Math.cos(a)),b*Math.sin(a));
  };
  plants.bush(1.22,-76.54,3.94,.662,2.3,m.lawn,lawnY,true);
  for(let i=0;i<27;i++) {
    const x=-6.2+12.4*i/27,u=x+12.4/27;
    for(let j=0;j<11;j++) {
      const a=-1.523+3.046*j/11,b=a+3.046/11;
      batch(m.silver).quad(point(x,a),point(u,a),point(u,b),point(x,b));
      if(i===0||i===26) {
        const t=i===0?x:u,p=point(t,a),q=point(t,b);
        const tip=f(t,keel(t)+.235,0);
        if(i)batch(m.alloy).triangle(tip,p,q);else batch(m.alloy).triangle(tip,q,p);
      }
    }
    batch(m.alloy).quad(point(x,1.523),point(u,1.523),point(u,-1.523),point(x,-1.523));
    for(const j of signs)batch(m.white).strut(point(x,1.523*j),point(u,1.523*j),.059);
  }
  // Carry the keel on two saddles buried in the planted mound.
  for(const x of [.254,3.073]) {
    panel(g,f,[.42,.127,1.109],[x,.167,0],m.dark);
    for(const side of signs) {
      batch(m.alloy).strut(f(x,.176,side*.115),point(x,side*.741),.123,6);
      batch(m.dark).strut(point(x,side*.967),point(x,0),.096,6);
    }
  }
  for(let i=0;i<11;i++)for(const side of signs) {
    const x=i*1.062-5.738,p=point(x,1.516*side);
    const a=.332+i*.043;
    const tip=f(x+(side===1?1:-1)*Math.cos(a)*3.27,p[1]+3.27*Math.sin(a),2.238*side);
    const direction=new THREE.Vector3(...tip).sub(new THREE.Vector3(...p)).normalize();
    const mid=new THREE.Vector3(...p).lerp(new THREE.Vector3(...tip),.754);
    batch(m.dark).strut(p,new THREE.Vector3(...p).lerp(mid,.09).toArray(),.133,6);
    batch(m.alloy).strut(p,mid.toArray(),.066,6);
    const blade=new THREE.SphereGeometry(1,7,7).scale(.216,1.141,.054);
    blade.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction));
    g.add(blade,m.white,mid.toArray());
  }
  const sign=localFace(35.16,-89.79,Math.PI-.055);
  wordmark(g,sign,k.font,'北外滩航海公园',[0,1.116,0],10.87,1.331,m.white,
    {weight:0,depth:.152,spacing:.118,curveSegments:2});
  for(let j=-3;j<=3;j++)batch(m.alloy).strut(sign(j*1.56,.076,-.046),sign(j*1.56,.982,-.046),.08);
}

// The 2023 memorial strip passes 26 inset stones on a 77 m walk. The two
// grey granite tones repeat the wave pattern of the terminal gardens.
export function timeLine(k:Park) {
  const {m,batch}=k;
  const center=curve([[26.71,-92.18],[24.5,-81.44],[18.05,-69.16],
    [11.45,-54.72],[8.61,-36.99],[5.67,-26.93],[.91,-12.46]],126);
  const route:Plan=[],led:Plan=[];
  for(const [i,[x,z]] of center.entries()) {
    const t=i/126,u=Math.sin(t*11*Math.PI)*.296+Math.sin(t*18*Math.PI)*.118;
    route.push([x,z]);
    led.push([x+u,z]);
  }
  k.path(route,4.621,.214,m.ink,.102);
  for(let i=1;i<route.length;i++) {
    const edge=(j:number,sign:number):Vec3=>{
      const [x,z]=route[j],d=Math.sin(j*.24)*.51+Math.sin(j*.427)*.155;
      return [x+sign*1.15+d,.225,z];
    };
    batch(m.walk).quad(edge(i-1,1),edge(i-1,-1),edge(i,-1),edge(i,1));
  }
  const strip:Plan=led.slice(3,4);
  let remaining=77;
  for(let i=4;i<led.length&&remaining>0;i++) {
    const d=length(led[i-1],led[i]);
    strip.push(between(led[i-1],led[i],Math.min(1,remaining/d)));
    remaining-=d;
  }
  k.strip(strip,-.057,.057,.239,m.blue);
  for(const i of seq(26)) {
    const j=4+Math.round(i*(strip.length-3)/25);
    const p=route[j],q=route[j+1];
    const angle=Math.atan2(p[0]-q[0],q[1]-p[1]);
    const side=i%2?1:-1;
    const x=p[0]+side*Math.cos(angle)*1.578,z=p[1]+side*Math.sin(angle)*1.578;
    k.box(x,.222,z,.676,.049,.432,m.slab,angle);
    k.box(x,.242,z,.513,.015,.204,m.dark,angle);
    const f=localFace(x,z,angle);
    for(let j=0;j<4;j++)batch(m.alloy).strut(f(-.177,.254,j*.036-.055),f(.179-j*.026,.254,j*.036-.055),.011);
  }
}

export function gardenSkylight(k:Park,x:number,z:number,a:number,turn:number) {
  const {m,batch}=k;
  const f=localFace(x,z,turn);
  const rim:Point[]=[[-a,-a],[a,-a],[a,a],[-a,a]];
  panel(k.g,f,[a*2,.397,a*2],[0,.258,0],m.dark);
  const apex=f(0,.562+a*.572,0);
  for(let i=0;i<4;i++) {
    const [u,v]=rim[i],[s,t]=rim[(i+1)%4];
    const p=f(u,.451,v),q=f(s,.451,t);
    batch(m.glass).triangle(q,p,apex);
    batch(m.pane).triangle(f(s,.418,t),f(u,.418,v),f(0,apex[1]-.057));
    batch(m.dark).strut(p,apex,.047);
    batch(m.alloy).strut(p,q,.05);
    batch(m.lamp).strut(f(u,.317,v),f(s,.317,t),.028);
  }
}
