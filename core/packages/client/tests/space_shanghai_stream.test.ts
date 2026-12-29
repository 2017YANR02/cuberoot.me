import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { ShanghaiStream, streamedCity } from '@/app/[lang]/space/space-shanghai-stream';

function fixture(base = new Map<string, THREE.Object3D>()) {
  const far = new THREE.BoxGeometry();
  const mesh = new THREE.Mesh(far);
  const close = new THREE.BoxGeometry(1,1,1,3,3,3);
  const build = vi.fn(async () => new Map<string,THREE.BufferGeometry>([['panel',close]]));
  const stream = new ShanghaiStream([{id:'hotel',site:'regent',indoor:true,ids:['panel'],build}],
    base.set('panel',mesh),new AbortController().signal,vi.fn(),false);
  const camera = new THREE.PerspectiveCamera(45,1,.1,5000);
  function move(z:number) {
    camera.position.z=z;
    camera.lookAt(0,0,0);
    stream.update(camera,null);
  }
  return {far,close,mesh,build,stream,move,camera};
}

describe('Shanghai district streaming',()=>{
  it('mixes resident and streamed walk meshes without admitting empty, nested or missing sites', async () => {
    const yard = new THREE.Group(), wrapper = new THREE.Group(), empty = new THREE.Group();
    yard.userData.spacePudongSite = 'shipyard1862';
    wrapper.userData.spaceId = 'shipyard/submesh';
    wrapper.add(new THREE.Mesh(new THREE.BoxGeometry()));
    yard.add(wrapper);
    empty.userData.spaceBundSite = 'empty';
    empty.userData.spaceId = 'empty';
    yard.userData.spaceId = 'yard';
    empty.add(yard);
    const f = fixture(new Map([['yard', yard], ['empty', empty]]));
    expect(await f.stream.prepareWalk(new Set(['shipyard1862']))).toBe(true);
    expect(f.build).not.toHaveBeenCalled();
    expect(await f.stream.prepareWalk(new Set(['shipyard1862','regent']))).toBe(true);
    expect(f.mesh.geometry).toBe(f.close);
    expect(await f.stream.prepareWalk(new Set(['shipyard1862','empty']))).toBe(false);
    expect(await f.stream.prepareWalk(new Set(['missing']))).toBe(false);
    f.stream.dispose();
  });

  it('loads once, leaves detail in place near the boundary and pins a walk until exit', async ()=>{
    const f=fixture();
    f.move(500);
    expect(f.build).not.toHaveBeenCalled();
    f.move(29);
    await vi.waitFor(()=>expect(f.mesh.geometry).toBe(f.close));
    f.move(42);
    expect(f.mesh.geometry).toBe(f.close);
    expect(await f.stream.prepareWalk(new Set(['regent']))).toBe(true);
    f.move(800);
    expect(f.mesh.geometry).toBe(f.close);
    f.stream.releaseWalk();
    f.move(800);
    expect(f.mesh.geometry).toBe(f.far);
    expect(f.build).toHaveBeenCalledOnce();
    f.stream.dispose();
  });

  it('keeps skipped districts out of a camera flight and rejects incomplete collision meshes',async()=>{
    const f=fixture();
    f.stream.update(f.camera,{to:new THREE.Vector3(0,0,800),target:new THREE.Vector3()});
    expect(f.build).not.toHaveBeenCalled();
    f.build.mockResolvedValue(new Map());
    const warn=vi.spyOn(console,'warn').mockImplementation(()=>{});
    try {
      expect(await f.stream.prepareWalk(new Set(['regent']))).toBe(false);
      expect(f.mesh.geometry).toBe(f.far);
    } finally { warn.mockRestore(); f.stream.dispose(); }
  });

  it('ignores a local package after a newer Blender export',async()=>{
    const fetch=vi.fn().mockResolvedValueOnce(Response.json({version:1,source:'a'.repeat(64),
      base:{format:'glb.gz',bytes:32,decoded:128,sha256:'b'.repeat(64)},tiles:[]}))
      .mockResolvedValueOnce(Response.json({sha256:'c'.repeat(64)}));
    vi.stubGlobal('fetch',fetch);
    try {
      expect(await streamedCity(new AbortController().signal)).toBeUndefined();
      expect(fetch).toHaveBeenCalledTimes(2);
    } finally { vi.unstubAllGlobals(); }
  });
});
