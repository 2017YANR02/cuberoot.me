import * as THREE from 'three';

const flat = Math.PI / 2, bevel = Math.PI / 8;
const foot = .24, sole = .234, chamfer = .006, shoulder = .035, lip = .035, rim = .756;
const edge = foot * Math.cos(bevel), toe = sole * Math.cos(bevel);
// A tapered cone comes to rest past horizontal, touching both the flat
// of the octagonal foot and the rolled lip, even after sliding sideways.
const settle = Math.atan2(edge - lip, rim - shoulder);

function rubberFoot() {
  const section = [[.136,0],[sole,0],[foot,chamfer],[foot,.017],[.238,.019],
    [foot,.021],[foot,shoulder],[.232,.042],[.136,.042],[.136,0]];
  return new THREE.LatheGeometry(section.map(([r,y]) => new THREE.Vector2(r,y)),8,bevel);
}

function sleeve() {
  const orange = 0xff4806, seam = 0xc33205, silver = 0xf4f7f1;
  // One continuous hollow moulding with a socket flange, raised reflective
  // collars and a dark return inside the mouth. No coplanar decal surfaces.
  const rings = [
    [.12,.037,seam],[.179,.037,seam],[.181,.046,orange],[.176,.052,orange],
    [.16,.053,seam],[.158,.057,seam],[.159,.061,orange],[.157,.065,orange],
    [.152,.07,orange],[.151,.076,orange],
    [.117,.254,orange],[.118,.256,silver],[.097,.366,silver],[.095,.368,orange],
    [.073,.483,orange],[.074,.485,silver],[.048,.62,silver],[.046,.622,orange],
    [.031,.704,orange],[.031,.74,orange],[lip,.744,orange],[lip,rim,orange],
    [.032,.76,orange],[.023,.76,orange],[.02,.756,seam],[.02,.712,0x601904],
    [.12,.078,0x390f05],[.12,.037,0x742209],
  ];
  const geometry = new THREE.LatheGeometry(rings.map(([r,y]) => new THREE.Vector2(r,y)),24);
  // Two texels keep the polished tape and satin PVC in the same draw.
  const finish = new THREE.DataTexture(new Uint8Array([0,121,0,255, 0,56,0,255]),2,1);
  finish.needsUpdate = true;
  const colors = new Float32Array(geometry.attributes.position.count * 3);
  const tint = new THREE.Color();
  for (let i=0; i<colors.length/3; i++) {
    const color = rings[i % rings.length][2];
    geometry.attributes.uv.setX(i,color === silver ? .75 : .25);
    tint.setHex(color).multiplyScalar(color === silver ? 1.45 : 1).toArray(colors,3*i);
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  return {geometry,material:new THREE.MeshStandardMaterial({vertexColors:true, roughnessMap:finish})};
}

function shadowPatch() {
  const patch = new THREE.RingGeometry(0,1,16,5).rotateX(-flat);
  const positions = patch.attributes.position, colors: number[] = [];
  for (let i=0; i<positions.count; i++) {
    const r = Math.hypot(positions.getX(i),positions.getZ(i));
    colors.push(0,0,0,.53 * (1 - THREE.MathUtils.smoothstep(r,.27,1)));
  }
  patch.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  return patch;
}

/** Metres, Y up. A positive heading turns the fall from -Z towards +X.
 * Offsets are absolute displacements of the foot from its starting point. */
export function makeConeField(points: readonly {x: number; z: number}[]) {
  const root = new THREE.Group();
  root.name = 'Slalom cones';
  const base = new THREE.InstancedMesh(rubberFoot(),new THREE.MeshStandardMaterial({
    color:0x242729, roughness:.93, flatShading:true,
  }),points.length);
  const {geometry, material} = sleeve();
  const body = new THREE.InstancedMesh(geometry,material,points.length);
  const shade = new THREE.InstancedMesh(shadowPatch(),new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false,
    polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2,
  }),2*points.length);
  base.receiveShadow = body.receiveShadow = body.castShadow = true;
  root.add(base,body,shade);
  const yaw = new THREE.Matrix4(), pose = new THREE.Matrix4(), scale = new THREE.Vector3();
  function update(mesh: THREE.InstancedMesh, index: number) {
    mesh.setMatrixAt(index,pose);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.boundingSphere = null;
  }
  function setPose(index: number, tilt: number, heading: number, dx: number, dz: number) {
    const point = points[index];
    if (!point) return;
    const x = point.x + dx, z = point.z + dz;
    const fall = THREE.MathUtils.clamp(tilt,0,flat);
    const angle = fall + settle * THREE.MathUtils.smoothstep(fall,1,flat);
    const s = Math.sin(angle), c = Math.cos(angle);
    const height = Math.max(toe*s, edge*s-(c > 0 ? chamfer : shoulder)*c);
    yaw.makeRotationY(-heading);
    pose.makeRotationX(-angle).premultiply(yaw).setPosition(x,height,z);
    update(base,index);
    update(body,index);

    // The broad contact under the base contracts as the leading edge rolls
    // onto the road. A second, narrower patch follows the falling sleeve.
    const reach = THREE.MathUtils.smoothstep(fall,.9,flat);
    const contact = (edge*c + shoulder*s) * THREE.MathUtils.smoothstep(fall,0,.65);
    const forward = THREE.MathUtils.lerp(contact,.39,reach);
    const fx = Math.sin(heading), fz = -Math.cos(heading);
    pose.copy(yaw).scale(scale.set(.36-.15*s,1,.36-.24*s))
      .setPosition(x+contact*fx,.002,z+contact*fz);
    update(shade,index*2);
    pose.copy(yaw).scale(scale.set(.12+.07*reach,1,.12+.35*reach))
      .setPosition(x+forward*fx,.002,z+forward*fz);
    update(shade,index*2+1);
  }
  for (let i=0; i<points.length; i++) setPose(i,0,0,0,0);
  return {root,setPose};
}
