import * as THREE from 'three';
import { releaseProxyAfterUpload, releaseShanghaiBuffer, trackShanghaiGeometry, writeWorldPositions } from './space-shanghai-buffer';
import { westBundExposure } from './space-xuhui-exposure';

// A moving view only samples a fraction of a 1024 px planar
// reflection. Thin rails and panes are smaller than a reflected texel there.
// Bake the larger *actual base faces*, including emissive strips, once. Never
// attach the reduced pass to a floor query, selection, photograph or a still.
const batchSize = 60_000;
const maxBytes = 64 * 1024 * 1024;

export function riverSilhouette(nodes: Map<string, THREE.Object3D>, night: THREE.IUniform<number>,
                                 water: THREE.ShaderMaterial, vessels: readonly THREE.InstancedMesh[],
                                 facadeLights: THREE.Group) {
  // Keep the actual tower cladding, bridge lamps and moving boats. Their
  // lighting and animation cannot be represented by a static base colour.
  // Hiding the city must not drop its six lights. The same live meshes
  // would otherwise link new shader variants during the first camera turn.
  const live: THREE.Object3D[] = [...vessels, facadeLights];
  for (const id of ['root/132', 'root/133', 'root/146']) {
    const site = nodes.get(id);
    if (site) live.push(site);
  }
  const retained = new Set<THREE.Object3D>();
  for (const object of live) object.traverse(o => retained.add(o));
  // One texel per source suppresses its coarse faces for the duration of
  // a close-up reflection. No recalculation of the vertex/index buffers.
  const ids = new Map<THREE.Mesh, number>();
  const mask = new Uint8Array(256 * 256);
  let maskedCount = 0;
  const hidden = new THREE.DataTexture(mask, 256, 256, THREE.RedFormat);
  hidden.needsUpdate = true;
  const group = new THREE.Group();
  group.name = 'Huangpu reflected skyline';
  group.matrixAutoUpdate = false;
  group.matrixWorldAutoUpdate = false;
  // RGB is square-root encoded to preserve detail in dark stone. A carries
  // radiance. Share the live sun, weather and sky haze with the main pass.
  const material = new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      sourceMask: { value:hidden }, nearActive: { value:false },
      sunDirection: water.uniforms.sunDirection, sunColor: water.uniforms.sunColor, night },
    side: THREE.DoubleSide, fog: true,
    vertexShader: `
      attribute vec4 finish;
      attribute float sourceIndex;
      uniform highp sampler2D sourceMask;
      uniform bool nearActive;
      varying vec3 radiance;
      uniform vec3 sunDirection, sunColor;
      uniform float night;
      #include <fog_pars_vertex>
      void main() {
        if (nearActive) {
          int id = int(sourceIndex);
          if (texelFetch(sourceMask, ivec2(id & 255, id >> 8), 0).r > .5) {
            gl_Position = vec4(2.,2.,2.,1.);
            radiance = vec3(0.);
            return;
          }
        }
        vec4 mvPosition = viewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * mvPosition;
        float sky = 0.32 + 0.12 * normal.y;
        float daylight = 1.0 - night;
        vec3 direct = sunColor * max(dot(normal, sunDirection), 0.) * .75;
        float emission = 8. * finish.a * finish.a * night;
        radiance = finish.rgb * finish.rgb * (vec3(.046 + sky * daylight + emission) + direct);
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      varying vec3 radiance;
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(radiance,1.);
        #include <fog_fragment>
      }
    `,
  });
  const sourceIds = new Uint16Array(batchSize);
  const vertices = new Float32Array(batchSize * 3), normals = new Int8Array(batchSize * 3);
  const finishes = new Uint8Array(batchSize * 4), indices = new Uint16Array(batchSize * 6);
  let count = 0, n = 0, size = 0;
  const flush = () => {
    if (!n) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(vertices.slice(0, count * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normals.slice(0, count * 3), 3, true));
    g.setAttribute('finish', new THREE.BufferAttribute(finishes.slice(0, count * 4), 4, true));
    g.setAttribute('sourceIndex', new THREE.BufferAttribute(sourceIds.slice(0, count), 1));
    g.setIndex(new THREE.BufferAttribute(indices.slice(0, n), 1));
    g.computeBoundingSphere();
    releaseProxyAfterUpload(g);
    const mesh = new THREE.Mesh(g, material);
    mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false;
    group.add(mesh);
    size += count * 21 + n * 2;
    n = count = 0;
  };
  const dispose = () => {
    const buffers = new Set<ArrayBuffer>();
    for (const o of group.children) if (o instanceof THREE.Mesh) {
      trackShanghaiGeometry(buffers, o.geometry);
      o.geometry.dispose();
    }
    buffers.forEach(releaseShanghaiBuffer);
    ids.clear();
    hidden.dispose();
    group.clear();
    material.dispose();
  };
  const box = new THREE.Box3(), normal = new THREE.Matrix3();
  const v = new THREE.Vector3();
  // Adjacent triangles and the output batches all reuse the same vertices.
  // Transform each vertex once, with full precision until the area cutoff.
  let world = new Float64Array(3 * 65_536);
  const remap = new Uint16Array(65_536);
  const rgb = (x:number) => Math.round(255 * Math.sqrt(THREE.MathUtils.clamp(x, 0, 1)));
  for (const mesh of nodes.values()) {
    if (!(mesh instanceof THREE.Mesh) || !mesh.visible || retained.has(mesh) || mesh instanceof THREE.InstancedMesh ||
        !mesh.layers.isEnabled(0) || !(mesh.material instanceof THREE.MeshStandardMaterial)) continue;
    const g = mesh.geometry, m = mesh.material, matrix = mesh.matrixWorld;
    if (!g.index || !g.attributes.normal || m.alphaTest || m.opacity < .27 || !m.depthTest) continue;
    if (!g.boundingBox) g.computeBoundingBox();
    box.copy(g.boundingBox!).applyMatrix4(matrix);
    if (box.max.y < 1.7 || box.min.y > 800 || box.max.y > 1500) continue;
    if (mesh.name.startsWith('Distant ') || box.max.y < 5) continue;
    const id = ids.size + 1;
    if (id >= mask.length) { dispose(); return; }
    ids.set(mesh, id);
    const ix = g.index.array, p = g.attributes.position, norm = g.attributes.normal;
    const r = rgb(m.color.r), green = rgb(m.color.g), blue = rgb(m.color.b);
    const light = westBundExposure(m.name, Number(m.userData.spaceIllumination) || 0);
    const emission = rgb(light / 8);
    // Use the true projected area in metres after applying site transforms.
    const minArea = light > .22 ? 5 : box.max.y > 60 ? 28 : 68;
    const limit = 4 * minArea * minArea;
    const map = p.count > remap.length ? new Uint16Array(p.count) : remap;
    map.fill(0, 0, p.count);
    normal.getNormalMatrix(matrix);
    if (p.count * 3 > world.length) world = new Float64Array(p.count * 3);
    writeWorldPositions(p, matrix, world);
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
      if (Math.max(world[a + 1], world[b + 1], world[c + 1]) < 1.2) continue;
      const x = world[b] - world[a], y = world[b + 1] - world[a + 1], z = world[b + 2] - world[a + 2];
      const dx = world[c] - world[a], dy = world[c + 1] - world[a + 1], dz = world[c + 2] - world[a + 2];
      const nx = y * dz - z * dy, ny = z * dx - x * dz, nz = x * dy - y * dx;
      if (nx * nx + ny * ny + nz * nz < limit) continue;
      if (count + 3 > batchSize || n + 3 > indices.length) {
        flush();
        if (size > maxBytes) { dispose(); return; }
        map.fill(0, 0, p.count);
      }
      for (let j = i; j < i + 3; j++) {
        const k = ix[j];
        if (!map[k]) {
          const h = count * 3, f = count * 4;
          vertices[h] = world[3 * k];
          vertices[h + 1] = world[3 * k + 1];
          vertices[h + 2] = world[3 * k + 2];
          v.fromBufferAttribute(norm, k).applyNormalMatrix(normal);
          normals[h] = Math.round(v.x * 127);
          normals[h + 1] = Math.round(v.y * 127);
          normals[h + 2] = Math.round(v.z * 127);
          finishes[f] = r; finishes[f+1] = green; finishes[f+2] = blue; finishes[f+3] = emission;
          sourceIds[count] = id;
          map[k] = ++count;
        }
        indices[n++] = map[k] - 1;
      }
    }
  }
  flush();
  if (!size || size > maxBytes) { dispose(); return; }
  return {
    dispose,
    // All reflection batches share one program. Compile a single representative
    // while preparing the city so the first drag needn't compile on demand.
    visitMaterial(visit: (mesh: THREE.Object3D) => void) {
      visit(group.children[0]);
    },
    draw(scene: THREE.Scene, root: THREE.Group, render: () => void,
         near?: readonly THREE.Mesh[], replaced?: ReadonlySet<THREE.Mesh>) {
      // A new Set is built for each mirrored view. Compare the actual baked
      // IDs, independent of sort order. Keep the old mask while it is inactive.
      let active = 0, changed = false;
      if (replaced) for (const mesh of replaced) {
        const id = ids.get(mesh);
        if (id === undefined) continue;
        active++;
        if (!mask[id]) changed = true;
      }
      material.uniforms.nearActive.value = active > 0;
      if (replaced && active && (changed || active !== maskedCount)) {
        mask.fill(0);
        for (const mesh of replaced) {
          const id = ids.get(mesh);
          if (id !== undefined) mask[id] = 255;
        }
        maskedCount = active;
        hidden.needsUpdate = true;
      }
      const visible = root.visible;
      const count = group.children.length;
      try {
        root.visible = false;
        // Borrow already-updated world matrices for this nested draw. Do
        // not reparent live objects, which would change local transforms.
        group.children.push(...live);
        if (near) for (const mesh of near) if (!retained.has(mesh)) group.children.push(mesh);
        scene.add(group);
        render();
      } finally {
        group.children.length = count;
        scene.remove(group);
        root.visible = visible;
      }
    },
  };
}
