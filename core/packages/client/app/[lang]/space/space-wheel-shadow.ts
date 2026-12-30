import * as THREE from 'three';

// Put the two dark patches at the actual tyre contacts. Attach after the
// rider meshes are baked so the shadow can stay level when the rider leans.
export function wheelShadow(parent:THREE.Group,wheelbase:number,width=1.34) {
  if (typeof document==='undefined') return;
  const canvas=document.createElement('canvas');
  canvas.width=128;
  canvas.height=256;
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  for(const [y,w,h,weight] of [[128,62,123,.53],[52,28,29,.76],[204,28,29,.76]]) {
    const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,'rgba(0,0,0,'+weight+')');
    gradient.addColorStop(1,'rgba(0,0,0,0)');
    ctx.setTransform(w,0,0,h,64,y);
    ctx.fillStyle=gradient;
    ctx.fillRect(-1,-1,2,2);
  }
  const map=new THREE.CanvasTexture(canvas);
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(width,wheelbase*256/152),new THREE.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }));
  plane.rotation.x=-Math.PI/2;
  plane.position.y=.018;
  const root=new THREE.Group();
  root.add(plane);
  parent.add(root);
  return {root,dispose(){map.dispose();}};
}
