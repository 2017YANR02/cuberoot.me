import * as THREE from 'three';

// The river and its tributaries share a single planar reflection. Their
// combined bounding sphere surrounds the whole city. Test smaller reaches
// before paying for a second city render, without splitting the river draw.
export function riverVisibility(geometry:THREE.BufferGeometry) {
  const p=geometry.getAttribute('position'),index=geometry.index;
  const cells=new Map<number,THREE.Box3>();
  const v=new THREE.Vector3(),matrix=new THREE.Matrix4(),view=new THREE.Frustum();
  // Water is authored on the local XY plane. Expand each cell to contain
  // every corner of its triangles, including those crossing a cell edge.
  for(let i=0;i<(index?.count??p.count);i+=3) {
    v.fromBufferAttribute(p,index?index.getX(i):i);
    const k=Math.floor(v.x/165)+1024*Math.floor(v.y/165);
    let box=cells.get(k);
    if (!box) { box=new THREE.Box3();cells.set(k,box); }
    for(let j=i;j<i+3;j++)box.expandByPoint(v.fromBufferAttribute(p,index?index.getX(j):j));
  }
  const boxes=[...cells.values()];
  return (camera:THREE.Camera,water:THREE.Object3D,eye:THREE.Vector3)=>{
    v.copy(eye).applyMatrix4(matrix.copy(water.matrixWorld).invert());
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(water.matrixWorld);
    view.setFromProjectionMatrix(matrix);
    const reach=Math.max(105,Math.abs(v.z)*72);
    let distant=false;
    for (const box of boxes) {
      if (!view.intersectsBox(box)) continue;
      if (box.distanceToPoint(v)<reach) return 'near';
      distant=true;
    }
    return distant?'distant':'outside';
  };
}
