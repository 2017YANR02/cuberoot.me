import { createHash } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cityMapPath } from '@/app/[lang]/space/space-shanghai-policy';
import { verifiedSurvey } from '@/app/[lang]/space/space-shanghai-survey';
import * as THREE from 'three';
import { ShanghaiStream, streamedCity } from '@/app/[lang]/space/space-shanghai-stream';

describe('Shanghai collision map binding',()=>{
  const data={site:'前滩',height:80}, fresh=JSON.stringify(data), stale=JSON.stringify({...data,height:12});
  const link={collisionBytes:Buffer.byteLength(fresh),collisionSha256:createHash('sha256').update(fresh).digest('hex')};
  const signal=new AbortController().signal;
  const reload=vi.fn<typeof fetch>();
  beforeEach(()=>{vi.stubGlobal('fetch',reload.mockReset());});
  afterEach(()=>{vi.unstubAllGlobals();});

  it('keeps an unbound or malformed map readable without permitting mixed scene versions',async()=>{
    for(const binding of [undefined,{}, {collisionBytes:link.collisionBytes},{collisionSha256:link.collisionSha256},
      {...link,collisionBytes:0},{...link,collisionSha256:'bad'}]) {
      expect(await verifiedSurvey(new Response(fresh),signal,binding)).toEqual({data,matched:false});
    }
    expect(await verifiedSurvey(new Response(fresh),signal,link)).toEqual({data,matched:true});
    expect(reload).not.toHaveBeenCalled();
  });

  it.each([['byte count',fresh+' '],['same-size SHA mismatch',stale]])('reloads once after %s',async(_,body)=>{
    reload.mockResolvedValueOnce(new Response(fresh));
    expect(await verifiedSurvey(new Response(body),signal,link)).toEqual({data,matched:true});
    expect(reload).toHaveBeenCalledExactlyOnceWith(cityMapPath,{signal,cache:'reload'});
  });

  it('rejects an incorrect byte count even with the right digest',async()=>{
    const invalid={...link,collisionBytes:link.collisionBytes+1};
    reload.mockResolvedValueOnce(new Response(fresh));
    expect(await verifiedSurvey(new Response(fresh),signal,invalid)).toEqual({data,matched:false});
    expect(reload).toHaveBeenCalledOnce();
  });

  it('falls back on repeated mismatch, HTTP failure or offline and recovers on a later load',async()=>{
    reload.mockResolvedValueOnce(new Response(stale)).mockResolvedValueOnce(new Response(null,{status:503}))
      .mockRejectedValueOnce(new Error('offline'));
    for(let i=1;i<=3;i++) {
      expect(await verifiedSurvey(new Response(stale),signal,link)).toEqual({data:JSON.parse(stale),matched:false});
      expect(reload).toHaveBeenCalledTimes(i);
    }
    expect(await verifiedSurvey(new Response(fresh),signal,link)).toEqual({data,matched:true});
    expect(reload).toHaveBeenCalledTimes(3);
  });

  it('propagates initial HTTP failure and cancellation without retrying',async()=>{
    await expect(verifiedSurvey(new Response(null,{status:503}),signal,link)).rejects.toThrow('Shanghai map HTTP 503');
    await expect(verifiedSurvey(new Response(stale),AbortSignal.abort(),link)).rejects.toMatchObject({name:'AbortError'});
    expect(reload).not.toHaveBeenCalled();
  });
});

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
  it('keeps the street shadow map when distant facades arrive and refreshes it on a local LOD swap', async () => {
    const { stream, mesh, close, far, camera, move } = fixture();
    const sun = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 100);
    const volume = (x: number) => {
      sun.position.set(x, 0, 10);
      sun.updateMatrixWorld();
      return new THREE.Frustum().setFromProjectionMatrix(
        new THREE.Matrix4().multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse));
    };
    move(10);
    await vi.waitFor(() => expect(mesh.geometry).toBe(close));
    expect(stream.update(camera, null, undefined, volume(200))).toBe(false);
    camera.position.z = 800;
    expect(stream.update(camera, null, undefined, volume(0))).toBe(true);
    expect(mesh.geometry).toBe(far);
    expect(stream.update(camera, null, undefined, volume(0))).toBe(false);
    stream.dispose();
  });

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
