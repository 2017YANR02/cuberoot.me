import * as THREE from 'three';

// The original landmark batches predate district streaming. From West Bund
// their full silhouettes are still visible on the horizon, while a mullion,
// handrail or interior occupies a fraction of a pixel. Use authored names,
// shared by Blender and the preview, to keep the skins and crown profiles.
function trimLimit(parent:string,part:string) {
  if (parent==='Shanghai Tower') {
    if (/low iron skin|occupied glazing|obstruction lights|silver gold edge/i.test(part)) return 0;
    return 3270;
  }
  if (parent==='Jin Mao Tower') {
    return /fins|rods|returns|aprons|lobby|^Jin Mao base /i.test(part)?3150:0;
  }
  if (parent==='Shanghai World Financial Center') {
    return /Aluminium grid|Recessed reveals|Brushed stainless|lobby/i.test(part)?3240:0;
  }
  if (/^Tomson Riviera relation\//.test(parent)) {
    return /Terraces|Canvas|Folded corners|Channels|Balustrades|Soffit lights|Service screens/i.test(part)?3240:0;
  }
  if (parent==='Tomson Riviera podium and garden' || parent==='Former British Consulate') return 3340;
  return 0;
}

// Streamed Pudong groups carry their site key on the owning group. Keep the
// authored tower envelope together when a camera is on the opposite bank so a
// facade does not collapse to a bare OSM block before its crown is resolved.
function pudongTowerSite(site:string) {
  return /(?:swfc|tower|jinmao|grand|citigroup|mirae|aurora|finance|standardChartered|marineTower|huaneng|worldFinance|merchantsTower|infoTower|sseTower|cdbTower|insuranceTower|hangSeng|regentPudong)/i.test(site);
}

// A few thin rails spread over a whole block have a large bounding box.
// Measure the far mesh once. Counting both faces, including hidden ones,
// and using the largest world scale keeps the projected coverage conservative.
function coverageLimit(mesh:THREE.Mesh,diameter:number,a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3) {
  const {attributes:{position},index}=mesh.geometry;
  if (!position) return Infinity;
  const length=index?.count ?? position.count;
  const scale=mesh.matrixWorld.getMaxScaleOnAxis()**2;
  const cutoff=32000/scale;
  // The exported city has tightly packed Float32 positions. Avoid nine
  // virtual attribute reads per triangle while measuring distant detail.
  // Interleaved and quantized inputs still need Three's accessor conversion.
  const xyz = position instanceof THREE.BufferAttribute && position.itemSize===3 &&
    !position.normalized && position.array instanceof Float32Array ? position.array : null;
  const ids=index?.array;
  let area=0;
  for (let i=0;i+2<length;i+=3) {
    if (xyz) {
      a.fromArray(xyz,(ids?ids[i]:i)*3);
      b.fromArray(xyz,(ids?ids[i+1]:i+1)*3);
      c.fromArray(xyz,(ids?ids[i+2]:i+2)*3);
    } else {
      a.fromBufferAttribute(position,index?index.getX(i):i);
      b.fromBufferAttribute(position,index?index.getX(i+1):i+1);
      c.fromBufferAttribute(position,index?index.getX(i+2):i+2);
    }
    area+=.5*b.sub(a).cross(c.sub(a)).length();
    if (area>=cutoff) return Infinity;
  }
  // Roughly 12 x 12 pixels summed over all triangles at 1080p, 47°.
  return Math.max(4000,Math.sqrt(area*scale)*103+diameter*.5);
}

// A long, low quay occupies very little vertical space near the horizon,
// but the same surface can cover the screen in an aerial view. Retain
// its projected depth as the camera rises. Never trim terrain or bridges
// spanning multiple neighbourhoods, or touch the dynamic traffic batches.
export function skylineDetail(root:THREE.Group) {
  const objects:{center:THREE.Vector3; range:number; size:number; near:boolean; mesh:THREE.Mesh}[]=[];
  const size=new THREE.Vector3(),box=new THREE.Box3();
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  root.updateWorldMatrix(true,true);
  root.traverse(mesh=>{
    if (!(mesh instanceof THREE.Mesh) || mesh instanceof THREE.InstancedMesh ||
        mesh instanceof THREE.SkinnedMesh || !mesh.parent || !mesh.layers.isEnabled(0) || mesh.type==='Reflector') return;
    const parent=mesh.parent.name.replaceAll('_',' ');
    const part=mesh.name.replaceAll('_',' ');
    const site=String(mesh.userData.spacePudongSite ?? mesh.parent.userData.spacePudongSite ?? '');
    const towerSite=pudongTowerSite(site);
    const trim=trimLimit(parent,part) || (towerSite ? 3420 : 0);
    if (!trim && !mesh.userData.spaceId && !mesh.parent.userData.spaceId && !towerSite) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
    if (box.isEmpty()) return;
    const extent=box.getSize(size).length();
    if (!trim && extent>=840) return;
    // Ignore low-detail clutter below roughly four pixels at 1080p.
    const heightLimit=box.max.y>=100 && extent>=100 ? Infinity :
      Math.max(3250,Math.min(extent,Math.max(box.max.y,size.y))*260,extent*10);
    const range=trim || (heightLimit<=4000 ? heightLimit :
      Math.min(heightLimit,coverageLimit(mesh,extent,a,b,c)));
    if (!Number.isFinite(range)) return;
    objects.push({center:box.getCenter(new THREE.Vector3()),range,size:trim?0:extent,near:true,mesh});
  });
  const eye=new THREE.Vector3(Infinity,0,0);
  let scale=0, previousDetail=1;
  return (camera:THREE.PerspectiveCamera, detail=1)=>{
    const lens=Math.max(1,camera.projectionMatrix.elements[5]*.44);
    if(scale===lens && previousDetail===detail && eye.distanceToSquared(camera.position)<4)return;
    eye.copy(camera.position);scale=lens;previousDetail=detail;
    for (const item of objects) {
      const distance2=eye.distanceToSquared(item.center);
      const factor=scale*(item.near?1.13:1);
      const d=item.range*factor;
      const depth=item.size*Math.abs(eye.y)*260*factor;
      // Preserve full-resolution hysteresis through a gesture. The separate
      // moving cutoff only applies to measured geometry, not named landmarks.
      item.near=distance2<=d*d || distance2<depth;
      const layers=item.mesh.layers;
      const visible=item.near && (detail===1 || !item.size ||
        distance2<=d*d*detail*detail || distance2<depth*detail);
      if (visible===layers.isEnabled(0)) continue;
      // Streaming and light changes can manage visibility independently.
      if (visible) layers.enable(0); else layers.disable(0);
    }
  };
}
