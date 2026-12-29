import * as THREE from 'three';

// Large luminous panels produce continuous reflections in the paint, glass
// and exposed axles. The reflection atlas never requests a remote HDR file.
export function studio(renderer:THREE.WebGLRenderer) {
  const room=new THREE.Scene();
  room.background=new THREE.Color(.046,.055,.072);
  const plane=new THREE.PlaneGeometry();
  const panel=(w:number,h:number,x:number,y:number,z:number,energy:number)=>{
    const lamp=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({color:new THREE.Color(energy,energy,energy)}));
    lamp.scale.set(w,h,1);
    lamp.position.set(x,y,z);
    lamp.lookAt(0,0,0);
    room.add(lamp);
  };
  panel(6,10,-1.5,5,0,3.6);
  panel(1.8,9,5,2.5,0,5.1);
  panel(10,1,5,2,0,2.4);
  panel(8,1.55,-5,1.2,0,4.3);
  panel(8,.92,0,1.7,-5,3.7);
  panel(8,2.5,0,2,5,1.9);
  panel(17,17,0,-3,0,.26);
  const pmrem=new THREE.PMREMGenerator(renderer);
  try {
    return pmrem.fromScene(room,.032,.1,30);
  } finally {
    pmrem.dispose();
    plane.dispose();
    for (const item of room.children) (item as THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>).material.dispose();
  }
}

// Soft contact under the floor pan and four tire patches complements the key.
export function contactShadow(axles:readonly {x:number;z:number;width:number}[]) {
  const sheet=document.createElement('canvas');
  sheet.width=384;
  sheet.height=768;
  const c=sheet.getContext('2d')!;
  c.translate(192,384);
  c.scale(96,96);
  function shade(x:number,z:number,w:number,h:number,strength:number) {
    c.save();
    c.translate(x,z);
    c.scale(w,h);
    const gradient=c.createRadialGradient(0,0,.08,0,0,1);
    gradient.addColorStop(0,'rgba(0,0,0,'+strength+')');
    gradient.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=gradient;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  shade(0,0,1.58,3.12,.36);
  shade(0,0,1.05,2.54,.31);
  for (const {x,z,width} of axles) for (const side of [-1,1]) shade(side*x,z,Math.max(.3,width*.95),Math.max(.4,width*1.1),.78);
  const map=new THREE.CanvasTexture(sheet);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4,8),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;
  return shadow;
}
