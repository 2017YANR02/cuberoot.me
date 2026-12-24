import * as THREE from 'three';

// A present district revision is an assembly contract. Older independent
// Shanghai snapshots still pass through the original per-frontage checks.
export function verifyNorthBund(roots: Map<string, THREE.Object3D>) {
  const sites = [...roots.values()].filter(o => o.userData.spaceNorthBundRevision);
  if (!sites.length) return null;
  const revision = 'north-bund-20261224';
  const materials: Record<string, string[]> = {
    regent: ['regent-clear','regent-stone'],
    regentInteriors: ['regent-bed','regent-calacatta','regent-crystal','regent-floral'],
    broadway: ['broadway-ivory'], panorama: ['panorama-foyer','panorama-lantern'],
    consulate: ['consulate-cupola','consulate-iron'], astor: ['astor-ashlar','astor-cloth'],
    suzhouQuay: ['creek-granite','creek-road'], waibaiduDetails: ['creek-oak','creek-road'],
    heroes: ['heroes-pylon','heroes-gilt','heroes-circle'],
    waitanyuan: ['waitanyuan-arch','waitanyuan-brick','waitanyuan-pane','waitanyuan-tile','waitanyuan-blind'],
  };
  const detail = 'bund-riverside-20261224';
  const riverside = sites.some(o=>o.userData.spaceRiversideDetail || o.userData.spaceBundSite==='creekMouth');
  const detailed = new Set(['regent','regentInteriors','broadway','suzhouQuay','astor','heroes',
    'waibaiduDetails','redHall','receptionHall','creekMouth','unionChurch']);
  if (riverside) {
    materials.regentInteriors.push('regent-panorama','regent-peony','regent-persian');
    materials.broadway.push('broadway-food','broadway-linen','broadway-rattan');
    materials.astor.push('astor-vault','astor-fan','astor-case','astor-prism','astor-parquet');
    materials.suzhouQuay.push('creek-esplanade','creek-grass');
    materials.waibaiduDetails.push('creek-edge','creek-steel','creek-marker');
    materials.redHall=['red-hall-ashlar','red-hall-brick','red-hall-copper','red-hall-sash'];
    materials.receptionHall=['reception-brick','reception-stone','reception-roof','reception-ink','regent-clear'];
    materials.unionChurch=['union-brick','union-stone','union-glass','union-slate'];
    materials.creekMouth=['creek-esplanade','creek-granite','creek-grass'];
  }
  const parts: Record<string, number> = {};
  for (const [key, roles] of Object.entries(materials)) {
    const root = roots.get(key==='waitanyuan' ? 'root/147/8/20' : 'authored/bund/'+key);
    if (root?.userData.spaceBundSite!==key || root?.userData.spaceNorthBundRevision!==revision)
      throw new Error('North Bund site or revision lost: '+key);
    if (root.userData.spaceRiversideDetail !== (riverside && detailed.has(key) ? detail : undefined))
      throw new Error('Riverside revision mismatch: '+key);
    const shaders = new Set<string>();
    const meshes=root.children.filter(o=>o instanceof THREE.Mesh);
    for (const o of meshes) {
      if (!o.userData.spaceId?.startsWith(revision+'/') || !o.geometry.getAttribute('uv') || !o.geometry.getAttribute('normal'))
        throw new Error('North Bund mesh lost its identity, UV or normal: '+o.name);
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) shaders.add(m.userData.spaceShaderKey);
    }
    for (const role of roles) if (!shaders.has('bund-'+role+'-v1')) throw new Error('North Bund material lost: '+role);
    if (key==='creekMouth' && meshes.filter(o=>o.name.startsWith('Creek mouth flood ')).length!==3)
      throw new Error('Suzhou Creek floodgate assembly lost');
    if (key==='receptionHall' && !shaders.has('pudong-glass-bund-reception-v1'))
      throw new Error('Grand Halls reflected skyline lost');
    if (key==='waitanyuan' && (root.userData.spaceFacadeDetail.galleryBays!==5 ||
        !root.userData.spaceFacadeDetail.modeledJoinery || root.userData.groundOpeningWidth>=root.userData.groundBayPitch))
      throw new Error('Former British Consulate gallery or joinery lost');
    parts[key]=meshes.length;
  }
  if (sites.length!==Object.keys(parts).length) throw new Error('Repeated or unknown North Bund site');
  return {revision,parts,...(riverside ? {detail} : {})};
}
