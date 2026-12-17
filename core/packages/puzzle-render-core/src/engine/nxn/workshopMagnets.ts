import {
  DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, ShaderMaterial, Vector3,
} from 'three';
import { capacities, circuits, installed, magnetMeshName, type Circuit, type Design } from '../workshop';
import { cornerAxis, edgeAxis } from './smartCore';
import { Mold, Z, turn } from './speedMold';
import { hubRadius, tipSeat } from './workshopMold';

type Piece = { mesh: InstancedMesh; index: number; basis: Matrix4; faces: Vector3 };
type Batch = { mesh: InstancedMesh; kind: string; bindings: { basis: Matrix4; faces: Vector3 }[] };
type Site = { piece: Piece; normal: Vector3; radial: Vector3; plane: number; hub?: boolean };

// Pair sockets in the solved coordinate system once. Keep each half attached to
// its own mould thereafter, including middle-slice turns and overlap frames.
function sockets(batches: Batch[]): Record<Circuit, Site[]> {
  function pieces(kind: string) {
    return batches.filter(b => b.kind === kind).flatMap(({ mesh, bindings }) =>
      bindings.map(({ basis, faces }, index) => ({ mesh, index, basis, faces })));
  }
  const corners = pieces('corner'), edges = pieces('edge'), [hub] = pieces('core');
  const side: Site[] = [], corner: Site[] = [], edge: Site[] = [];
  function spoke(piece: Piece, axis: Vector3, sites: Site[]) {
    sites.push({ piece, normal: axis.clone().negate(), radial: axis, plane: tipSeat },
      { piece: hub, normal: piece.faces.clone().normalize(), radial: piece.faces.clone().normalize(), plane: 0, hub: true });
  }
  // Opposite positions first, so even partly populated sets stay balanced.
  function across(pieces: Piece[]) {
    return pieces.slice(0, pieces.length / 2).flatMap((p, i) => [p, pieces[pieces.length - 1 - i]]);
  }
  for (const p of across(corners)) spoke(p, cornerAxis, corner);
  for (const p of across(edges)) spoke(p, edgeAxis, edge);
  for (let i = 0; i < 3; i++) for (const p of across(corners)) {
    const offset = p.faces.clone().setComponent(i, 0);
    const e = edges.find(v => v.faces.equals(offset))!;
    const direction = p.faces.clone().sub(offset);
    for (const piece of [p, e]) {
      const inv = piece.basis.clone().transpose();
      side.push({
        piece, normal: direction.clone().applyMatrix4(inv).multiplyScalar(piece === p ? -1 : 1),
        radial: offset.clone().applyMatrix4(inv), plane: piece === p ? -(28 / 3 + .31) : 28 / 3 - .34,
      });
    }
  }
  return { side, corner, edge };
}

// A single draw for the entire array. One instance is one magnet, including
// its sleeve, bevelled nickel face and a thin polarity ring. Only the shank
// behind the face stretches to the ball, keeping the exposed metal constant.
function disks() {
  const m = new Mold();
  turn(m, Z, 0, [[-1, 0], [-1, .87], [-.05, .87], [0, .95], [.08, 1], [.16, .95], [.16, .79]], 24);
  turn(m, Z, 1, [[.13, .83], [.2, .83], [.236, .78], [.236, .59]], 24);
  turn(m, Z, 2, [[.16, .62], [.233, .62], [.252, .56], [.252, 0]], 24);
  const geometry = m.build();
  const pole = new InstancedBufferAttribute(new Float32Array(2 * circuits.reduce((n, key) => n + capacities[key], 0)), 2);
  geometry.setAttribute('pole', pole);
  const material = new ShaderMaterial({
    name: 'CubeRoot/Pole',
    uniforms: { reveal: { value: false } },
    vertexShader: `
      attribute vec2 pole, surface;
      varying vec3 vNormal, vEye;
      varying vec2 vMetal;
      void main() {
        vec3 p = position;
        if (p.z < 0.) p.z *= pole.y;
        vec4 eye = modelViewMatrix * instanceMatrix * vec4(p, 1.);
        vNormal = normalMatrix * mat3(instanceMatrix) * normal;
        vMetal = vec2(surface.x, pole.x);
        vEye = -eye.xyz;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      uniform bool reveal;
      varying vec3 vNormal, vEye;
      varying vec2 vMetal;
      void main() {
        vec3 n = normalize(vNormal), r = reflect(-normalize(vEye), n);
        vec3 tint = vMetal.y > 0. ? vec3(.94,.103,.051) : vec3(.018,.27,.97);
        vec3 base = vMetal.x < .5 ? vec3(.043,.075,.094) : vMetal.x < 1.5 ? tint : vec3(.61,.68,.72);
        // Show the polarity of the contact face through the whole sleeve
        // in inspection mode. Other pieces retain their physical position.
        if (reveal) base = vMetal.x < 1.5 ? tint : mix(base, tint, .58);
        float band = pow(max(0., 1.-abs(r.y-.56)), 8.);
        float sky = .47+.37*n.y+.21*n.z;
        vec3 col = base * (sky + .12*r.x) + (.09 + .22*vMetal.x)*band;
        if (reveal) col += .28 * tint;
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new InstancedMesh(geometry, material, pole.count);
  mesh.name = magnetMeshName;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  return { mesh, pole };
}

export class WorkshopMagnets {
  private readonly sites: Record<Circuit, Site[]>;
  private readonly disks = disks();
  readonly mesh = this.disks.mesh;
  private mounts: { piece: Piece; local: Matrix4; sign: number; depth: number }[] = [];
  private readonly transform = new Matrix4();
  private mounted = '';
  private dirty = true;
  constructor(batches: Batch[]) {
    this.sites = sockets(batches);
  }
  configure(d: Design, view?: Circuit) {
    this.mesh.material.uniforms.reveal.value = !!view;
    // Isolation and disassembly can change the visible subset or its pose
    // even if the same magnets are still installed.
    this.dirty = true;
    const layout = [view, d.diameter, ...circuits.map(k => installed(d, k) + d[k].poles + d[k].position)].join('/');
    if (layout === this.mounted) return;
    this.mounted = layout;
    const R = hubRadius(d);
    this.mounts = [];
    for (const key of circuits) {
      if (view && view !== key) continue;
      const bank = d[key], t = bank.position / 100;
      for (const [i, site] of this.sites[key].slice(0, installed(d, key)).entries()) {
        const { normal, radial, plane, piece, hub } = site;
        const offset = hub ? (tipSeat - R - .73) * (.14 + .86 * t) : 0;
        const center = radial.clone().multiplyScalar(hub ? R + offset : key === 'side' ? 17.2 + t * 6.95 : plane);
        if (key === 'side') center.addScaledVector(normal, plane);
        const radius = key === 'side' ? 1.79 : hub ? Math.min(1.67, R * .27) : 1.55;
        const local = new Matrix4().compose(center, new Quaternion().setFromUnitVectors(Z, normal), new Vector3(radius, radius, 1));
        this.mounts.push({ piece, local, sign: bank.poles[i % 2] === 'N' ? 1 : -1, depth: offset + .35 });
      }
    }
  }
  update(moved: boolean) {
    if (!moved && !this.dirty) return;
    let count = 0;
    for (const { piece: { mesh, index }, local, sign, depth } of this.mounts) {
      if (!mesh.visible || index >= mesh.count) continue;
      mesh.getMatrixAt(index, this.transform);
      if (this.dirty) this.disks.pole.setXY(count, sign, depth);
      this.mesh.setMatrixAt(count++, this.transform.multiply(local));
    }
    this.mesh.count = count;
    this.mesh.visible = count > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.dirty) this.disks.pole.needsUpdate = true;
    this.dirty = false;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}
