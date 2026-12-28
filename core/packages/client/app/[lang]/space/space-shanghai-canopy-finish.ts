import * as THREE from 'three';

type Random = () => number;
const tau = 2*Math.PI;

// One local atlas for the entire quay. Each card has real gaps so that the
// regular Three depth and shadow passes cut out the very same silhouette.
function foliageAtlas(random: Random) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.lineCap = 'round';
  const stroke = (x: number, y: number, u: number, v: number, width: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.stroke();
  };
  const leaf = (x: number, y: number, a: number, len: number, radius: number, color: string) => {
    ctx.save(); ctx.translate(x,y); ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.bezierCurveTo(.32*len,-radius,.63*len,-radius,len,0);
    ctx.bezierCurveTo(.65*len,radius,.19*len,radius,0,0);
    ctx.fillStyle = color; ctx.fill();
    stroke(0,0,.86*len,0,1,'rgba(184,212,136,.39)');
    ctx.restore();
  };
  // Leaf pairs get lighter towards each twig's tip. The varying lengths
  // make the last leaf of each spray project beyond its neighbours.
  const palette = ['#345f39','#497e41','#579249','#6c9e4f','#83b45c','#a4c66a'];
  stroke(129,248,121,42,3.6,'#736340');
  for (let j=0; j<13; j++) {
    const side = j%2 ? 1 : -1;
    const x=128-j*.46, y=223-j*13.4;
    const dx=side*(53+44*Math.sin(j*.27))*(.75+random()*.25);
    const dy=-24-random()*Math.min(53,y-55);
    stroke(x,y,x+dx,y+dy,2.2,'#698041');
    for (let k=0; k<11; k++) {
      const t=.09+k*.09;
      const angle=Math.atan2(dy,dx)+(k%2 ? .77 : -.77)+random()*.35;
      const size=20+14*random();
      leaf(x+t*dx,y+t*dy,angle,size,size*(.254+random()*.138),
        palette[Math.floor(t*2.3+random()*3.55)]);
    }
  }
  // Grass clumps and both flower colours share the lower three cells.
  for (let cell=1; cell<4; cell++) {
    ctx.save(); ctx.translate((cell%2)*256,Math.floor(cell/2)*256);
    const flower = cell>1;
    for (let j=0; j<(flower?18:52); j++) {
      const dx=(random()-.5)*212;
      const y=flower ? 132+random()*78 : 9+Math.abs(dx)*.92+random()*69;
      const root=128+(random()-.5)*75;
      ctx.fillStyle=palette[Math.floor(random()*5)];
      ctx.beginPath(); ctx.moveTo(root,249);
      ctx.quadraticCurveTo(root+dx*.29,y-17,128+dx,y);
      ctx.quadraticCurveTo(root+dx*.29+11,y-8,root+6,249);
      ctx.fill();
    }
    if (flower) for (let j=0; j<9; j++) {
      const x=38+random()*180, y=32+random()*82;
      stroke(128+(x-128)*.47,245,x,y,2.5,'#779448');
      for (let i=0; i<10; i++) {
        const s=i%2 ? 1 : -1;
        const u=x+random()*7*s, v=y+i*3.35;
        leaf(u,v,-1.56+s*.91,8+random()*7,6,
          cell===2 ? (i%3?'#b694e6':'#e4deff') : (i%3?'#fff7de':'#ffdc86'));
      }
    }
    ctx.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

const leafParts = ['Evergreen','Outer branches','New shoots','Sun tips'];
const lowerParts = ['Sedges','Rushes','Lavender spikes','Ivory flowers'];
const noop = () => {};

// Derive the sprays from the CURRENT Blender triangles, never from a second
// planting plan. Only the high-detail tile owns this batch. No per-frame work.
export function finishCanopy(root: THREE.Object3D, night = { value: 0 }): () => void {
  const parts = new Map<string, THREE.Mesh>();
  for (const obj of root.children) {
    if (!(obj instanceof THREE.Mesh)) continue;
    const name = String(obj.userData.spaceName ?? obj.name).replace(/^East bank canopy \/ /,'');
    if (leafParts.includes(name) || lowerParts.includes(name)) parts.set(name,obj);
  }
  if (parts.size !== leafParts.length+lowerParts.length || typeof document==='undefined') return noop;
  let seed = 71118583;
  const random = () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const atlas = foliageAtlas(random);
  if (!atlas) return noop;

  const positions: number[] = [], normals: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = [];
  const axis = new THREE.Vector3(), tangent = new THREE.Vector3(), v = new THREE.Vector3();
  const normal = new THREE.Vector3(), centre = new THREE.Vector3();
  // Build a sparse overhead height field from the original foliage. A spray
  // under two metres of leaves sees less sky, even on the unshadowed pass.
  const overhead = new Map<number,number>();
  const column = (x: number,z: number) => Math.floor(x*1.6)*1e6+Math.floor(z*1.6);
  for (const name of leafParts) {
    const p = parts.get(name)!.geometry.getAttribute('position');
    for (let i=0; i<p.count; i++) {
      const y = p.getY(i);
      if (y<2) continue;
      const key = column(p.getX(i),p.getZ(i));
      if (y>(overhead.get(key) ?? 0)) overhead.set(key,y);
    }
  }
  function spray(cell: number, size: number, tone: number, angle: number, slope: number) {
    const foliage = cell===0;
    axis.set(Math.cos(angle)*Math.sin(slope),Math.cos(slope),Math.sin(angle)*Math.sin(slope));
    tangent.set(-Math.sin(angle),0,Math.cos(angle));
    if (foliage) tangent.applyAxisAngle(axis,(random()-.5)*2.57);
    normal.crossVectors(tangent,axis).normalize();
    const w = size*(foliage ? .47 : .39), base = positions.length/3;
    const s = (cell%2)*.5, t = 1-Math.floor(cell/2)*.5, mirror = random()<.5;
    const cover = Math.max(0,(overhead.get(column(centre.x,centre.z)) ?? 0)-centre.y);
    const sky = centre.y>2 ? Math.exp(-cover*.78) : .62;
    const warm = foliage ? .68+.35*sky+.14*Math.sin(centre.z*.39) : 1;
    if (foliage) tone *= .56+.57*sky;
    for (let k=0; k<4; k++) {
      const tip=k>1, right=k%2===1;
      v.copy(centre).addScaledVector(tangent,right?w:-w).addScaledVector(axis,(tip?1:0)*size-(foliage ? .62*size : 0));
      positions.push(v.x,v.y,v.z);
      normals.push(normal.x,normal.y,normal.z);
      const gain = tone*(tip ? 1.14 : .59);
      colors.push(gain*warm,gain,gain*(1.39-.39*warm));
      uv.push(s+(mirror===right ? .006 : .494),t-(tip ? .006 : .494));
    }
    indices.push(base,base+1,base+2,base+2,base+1,base+3);
  }

  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), face = new THREE.Vector3();
  for (const name of leafParts) {
    const geo = parts.get(name)!.geometry, p = geo.getAttribute('position'), index = geo.index;
    const count = index?.count ?? p.count;
    for (let i=0; i<count; i+=3) {
      a.fromBufferAttribute(p,index?index.getX(i):i);
      b.fromBufferAttribute(p,index?index.getX(i+1):i+1);
      c.fromBufferAttribute(p,index?index.getX(i+2):i+2);
      b.sub(a); c.sub(a); face.crossVectors(b,c);
      // Ignore thin folded sprigs, stalks and their reversed triangles.
      // The closed lobes are the large faces, both on trees and shrubs.
      if (face.lengthSq()<.08*.08) continue;
      const tree = a.y>2;
      if (tree && random()<.25) continue;
      const s = .15+random()*.46;
      centre.copy(a).addScaledVector(b,s).addScaledVector(c,(1-s)*(.16+.68*random()));
      const angle = Math.atan2(face.z,face.x)+(random()-.5)*1.74;
      const slope = .31+random()*.8+Math.max(0,-face.normalize().y)*.88;
      const tone = (.68+random()*.63)*(name==='Evergreen' ? .87 : 1);
      spray(0,tree ? .56+random()*.31 : .36+random()*.21,tone,angle,slope);
    }
  }
  if (!indices.length) { atlas.dispose(); return noop; }

  // Sample one shared root per clump, irrespective of indexing or the order
  // the glTF exporter chose for its triangles. The blossom colour stays local.
  const clumps = new Set<number>();
  const bedTop = parts.get('Sedges')!.geometry;
  if (!bedTop.boundingBox) bedTop.computeBoundingBox();
  const floor = bedTop.boundingBox!.min.y;
  for (const name of lowerParts) {
    const p = parts.get(name)!.geometry.getAttribute('position');
    const cell = name==='Lavender spikes' ? 2 : name==='Ivory flowers' ? 3 : 1;
    for (let i=0; i<p.count; i++) {
      centre.fromBufferAttribute(p,i);
      if (cell===1 && centre.y>floor+.003) continue;
      const key = Math.floor(centre.x*5)*1e6 + Math.floor(centre.z*5)*4+cell;
      if (clumps.has(key)) continue;
      clumps.add(key);
      const size = cell===1 ? .36+random()*.20 : centre.y-floor+.14;
      centre.y=floor;
      const theta = random()*tau;
      for (let j=0; j<2; j++) spray(cell,size,.96+random()*.26,theta+j*Math.PI/2,.08+random()*.16);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  const material = new THREE.MeshLambertMaterial({
    map:atlas, vertexColors:true, alphaTest:.37, side:THREE.DoubleSide,
  });
  // Broad leaves transmit a fraction of the daylight on their shaded sides.
  // The city night uniform fades that contribution without emissive green at night.
  material.onBeforeCompile = shader => {
    shader.uniforms.canopyNight = night;
    shader.fragmentShader = 'uniform float canopyNight;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * (.21 * (1. - canopyNight));');
  };
  material.customProgramCacheKey = () => 'east-bank-leaves-v1';
  const detail = new THREE.Mesh(geometry,material);
  detail.name = 'Binjiang Avenue | Fine foliage';
  detail.castShadow = detail.receiveShadow = true;
  const previous = new Map<THREE.Mesh,boolean>();
  for (const mesh of parts.values()) {
    previous.set(mesh,mesh.visible);
    mesh.visible=false;
  }
  root.add(detail);
  return () => {
    detail.removeFromParent();
    for (const [mesh,visible] of previous) mesh.visible=visible;
    geometry.dispose();
    material.dispose();
    atlas.dispose();
  };
}
