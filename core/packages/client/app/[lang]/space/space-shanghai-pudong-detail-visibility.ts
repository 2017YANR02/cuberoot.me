import { Material, Mesh, type Object3D, type Scene } from 'three';

type Binding = { mesh: Mesh | null };

function findSource(scene: Scene, id: string): Binding {
  const mesh = scene.getObjectByName(id.slice(id.lastIndexOf('/') + 1));
  if (!(mesh instanceof Mesh) || mesh.userData.spaceId !== id) return { mesh: null };
  const m = mesh.material;
  if (!(m instanceof Material) || m.userData.spaceMaterialId !== id) return { mesh: null };
  const source: Binding = { mesh };
  const release = () => {
    source.mesh = null;
    m.removeEventListener('dispose', release);
  };
  m.addEventListener('dispose', release);
  return source;
}

// ShanghaiStream swaps geometry on the original mesh. Only hide fittings
// for the verified base topology. Keep full bounds for the next cull pass.
export function followPudongDetail(children: readonly Object3D[], id: string, vertices: number, indices: number) {
  const parts = children.filter((part): part is Mesh => part instanceof Mesh);
  const bindings = new WeakMap<Scene, Binding>();
  let reduced = false;
  const sync: Mesh['onBeforeRender'] = (_renderer, scene) => {
    let source = bindings.get(scene);
    if (!source) {
      source = findSource(scene, id);
      bindings.set(scene, source);
    }
    const geometry = source.mesh?.geometry;
    const coarse = geometry?.index?.count === indices && geometry.getAttribute('position')?.count === vertices;
    if (coarse === reduced) return;
    reduced = coarse;
    for (const part of parts) part.geometry.setDrawRange(0, reduced ? 0 : Infinity);
  };
  for (const part of parts) {
    // The shadow pass precedes onBeforeRender and could show stale fittings.
    part.castShadow = false;
    part.onBeforeRender = sync;
  }
}
