import * as THREE from 'three';
import type { axles } from './kit';

type Axle = typeof axles[number];
type Profile = [number,number][];

// In an axial section each pair is (distance along the spindle, radius).
// A profile running from inboard to outboard faces the road.
export function revolve(section: Profile, steps=80) {
  const points=section.map(([x,r])=>new THREE.Vector2(r,x));
  return new THREE.LatheGeometry(points,steps).rotateZ(-Math.PI/2);
}

// The same raised marks affect both reflected light and the rubber colour.
// Keep the two axles' markings metric, including when inspecting a loose tire.
function rubber(size?:string) {
  const m=new THREE.MeshStandardMaterial({color:size ? 0x303237 : 0x35363a,roughness:size ? .61 : .81});
  if (typeof document==='undefined') return m;
  const canvas=document.createElement('canvas');
  const w=canvas.width=size ? 2048 : 128, h=canvas.height=size ? 192 : 128;
  const c=canvas.getContext('2d');
  if (!c) return m;
  c.fillStyle=size?'#969696':'#b9b9b9'; c.fillRect(0,0,w,h);
  if (size) {
    c.fillStyle='#fcfcfc';
    for (const v of [17,20,67,70,122,150]) c.fillRect(0,v,w,1.9);
    c.textAlign='center';c.textBaseline='middle';
    for (let i=0;i<8;i++) {
      const label=['RADIAL', 'TUBELESS', size, 'TWI'][i%4];
      c.font=label===size ? 'bold 30px sans-serif' : 'bold 22px sans-serif';
      const x=i*w/8;
      c.fillText(label,x,44,190);
      if (!i) c.fillText(label,w,44,190);
      for (let j=0;j<12;j++) c.fillRect(x+104+4*j,33,1.5,18);
      // Fluting at the bead and short raised wear-location pointers.
      for (let j=0;j<64;j++) c.fillRect(x+j*4,84,1.6,28);
      c.beginPath(); c.moveTo(x,7); c.lineTo(x-7,17); c.lineTo(x+7,17); c.fill();
    }
  } else {
    // Fine transverse sipes follow the tread blocks without extra polygons.
    c.lineJoin='round';
    for (const v of [39,86]) {
      c.beginPath();c.moveTo(0,v);c.lineTo(41,v-6);c.lineTo(57,v+8);
      c.lineTo(78,v-7); c.lineTo(92,v+4); c.lineTo(w,v);
      c.strokeStyle='#d2d2d2';c.lineWidth=6;c.stroke();
      c.strokeStyle='#343434';c.lineWidth=3;c.stroke();
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=THREE.RepeatWrapping;
  map.anisotropy=4;
  m.map=m.bumpMap=map;
  m.bumpScale=size ? .0024 : .0028;
  return m;
}

// Crown sag and rounded shoulders, sampled both by the raised blocks and
// their recessed bed. The bed is continuous under the four drain channels.
const drop=(t:number)=>.0035*t*t+.008*t**8;

function carcass({radius:r,width,rim}:Axle,bead:number) {
  const w=width/2;
  const wall:Profile=[
    [bead-.01,rim], [bead+.005,rim+.007], [bead+.009,rim+.018],
    [w-.003,rim+.035],[w,rim+.058],[w-.001,r-.040],
    [.975*w,r-.028],[.935*w,r-.019],[.866*w,r-.012],
    [.72*w,r-.008-drop(.72)],[.45*w,r-.008-drop(.45)],
  ];
  const liner:Profile=[
    [0,r-.018],[.68*w,r-.021],[.87*w,r-.033],[w-.009,rim+.053],
    [bead-.006,rim+.018],[bead-.016,rim+.008],[bead-.016,rim],[bead-.01,rim],
  ];
  const mirror=([x,y]:[number,number]):[number,number]=>[-x,y];
  const profile:Profile=[...wall.map(mirror),[0,r-.008],...wall.reverse(),
    ...liner.slice(1).reverse(),...liner.map(mirror)];
  const geo=revolve(profile), uv=geo.getAttribute('uv');
  for (let i=0;i<uv.count;i++) {
    const [x,y]=profile[i%profile.length];
    // Mirror the far wall's U so that both inscriptions read from outside.
    const inside=i%profile.length>wall.length*2;
    uv.setXY(i,x<0 ? uv.getX(i) : 1-uv.getX(i),inside ? .07 : (y-rim)/(r-rim));
  }
  return geo;
}

function tread({radius:r,width}:Axle,count:number) {
  const pos:number[]=[],uv:number[]=[],index:number[]=[];
  const pitch=Math.PI*2/count;
  const band=[-.935,-.57,-.18,.18,.57,.935];
  // Variable pitch spreads the block edges. Use a periodic sequence so the
  // last row closes cleanly at 2π. Both shoulders sweep back from the centre.
  function angle(row:number,t:number) {
    const a=row*pitch;
    return a+.009*Math.sin(7*a)+.005*Math.sin(11*a)+pitch*(.94*Math.abs(t)+.22*t*t);
  }
  for (let j=0;j<5;j++) for (let i=0;i<count;i++) {
    const lo=band[j]+(j===0 ? 0 : .033), hi=band[j+1]-(j===4 ? 0 : .033);
    const mid=(lo+hi)/2;
    const row=i+[0,.13,.36,.18,.04][j];
    // One continuous cap with a pitched, chamfered shoulder at each edge.
    function point(t:number,end:boolean,depth:number) {
      const theta=angle(end ? row+1 : row,t)+(end ? -1 : 1)*(depth ? .001 : .0045);
      const rho=r-drop(t)-depth;
      const n=pos.length/3;
      pos.push(t*width/2,rho*Math.cos(theta),rho*Math.sin(theta));
      uv.push((t-lo)/(hi-lo),depth ? .01 : Number(end));
      return n;
    }
    const edge=[lo,mid,hi].map(t=>[point(t,false,0),point(t,true,0)]);
    for (let p=0;p<2;p++) {
      const [a,b]=edge[p],[d,c]=edge[p+1];
      index.push(a,b,d,d,b,c);
    }
    // Separate wall vertices keep the drainage cuts crisp in a close view.
    const wall=[lo,lo,mid,hi,hi,mid].map((t,p)=>{
      const end=p>0 && p<4;
      return [point(t,end,0),point(t,end,.012)];
    });
    for (let p=0;p<wall.length;p++) {
      const [a,b]=wall[p],[d,c]=wall[(p+1)%wall.length];
      index.push(a,b,d,d,b,c);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function tire(axle:Axle,bead:number,front:boolean) {
  const root=new THREE.Group();
  const size=front ? '215/60 R18' : '225/60 R21';
  const wall=new THREE.Mesh(carcass(axle,bead),rubber(size));
  wall.name=size;
  const crown=new THREE.Mesh(tread(axle,front ? 56 : 60),rubber());
  crown.name='Directional tread';
  root.add(wall,crown);
  return root;
}
