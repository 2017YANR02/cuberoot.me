import { describe, it, expect, vi } from 'vitest';
import { Box3, BoxGeometry, Mesh, PerspectiveCamera, Vector3 } from 'three';
import { ShanghaiTerrain } from '@/app/[lang]/space/space-shanghai-terrain';
import { ShanghaiStream } from '@/app/[lang]/space/space-shanghai-stream';
import { TravelMotion } from '@/app/[lang]/space/space-travel-motion';

const city=()=>new ShanghaiTerrain([],[],[{
  id:'tower',kind:'building',height:60,
  points:[[-18,-14],[18,-14],[18,-14.18],[-18,-14.18]],
}]);

describe('Shanghai continuous flight and sightlines',()=>{
  it('sweeps thin facades, lands on roofs and lets a camera already inside leave',()=>{
    const terrain=city(), from=new Vector3(1,8,0), to=new Vector3(1,8,-90);
    const stop=from.clone().lerp(to,terrain.cameraFraction(from,to));
    expect(stop.z).toBeCloseTo(-13.76);
    const below=new Vector3(0,3,-14.1), high=below.clone().setY(2100);
    expect(high.clone().lerp(below,terrain.cameraFraction(high,below)).y).toBeCloseTo(60.24);
    expect(terrain.cameraFraction(below,to)).toBe(1);
    const motion=new TravelMotion();
    const slide=motion.fly(from,new Vector3(5,2,-18),terrain,1,3000);
    expect(slide.z).toBeGreaterThan(-14);
    expect(slide.y).toBeCloseTo(10);
    expect(slide.x).toBeCloseTo(6);
  });

  it('can prepare the complete collision index before the first movement query',()=>{
    const terrain=city();
    terrain.prepareCollisionIndex();
    expect(terrain.footLevel(0,0,0)).toBe(-.73);
    expect(terrain.cameraFraction(new Vector3(0,4,0),new Vector3(0,4,-90))).toBeLessThan(1);
  });

  it('does not stream detail behind a wall, but admits visible corners and walk pins',async()=>{
    const terrain=city(), eye=new Vector3(0,4,0), sight=terrain.sightlines;
    sight.prepare(eye);
    expect(sight.occluded(new Box3(new Vector3(-4,0,-120),new Vector3(4,16,-114)))).toBe(true);
    expect(sight.occluded(new Box3(new Vector3(-4,0,-120),new Vector3(160,16,-114)))).toBe(false);
    expect(sight.occluded(new Box3(new Vector3(-4,0,-120),new Vector3(4,520,-114)))).toBe(false);
    const mesh=new Mesh(new BoxGeometry(8,16,6));
    mesh.position.set(0,8,-117);mesh.updateMatrixWorld();
    const build=vi.fn(async()=>new Map([['window',new BoxGeometry(8,16,6,2)]]));
    const stream=new ShanghaiStream([{id:'site',ids:['window'],site:'museum',indoor:false,build}],
      new Map([['window',mesh]]),new AbortController().signal,()=>{},false,undefined,undefined,sight);
    const camera=new PerspectiveCamera(60,1,.1,500);
    camera.position.copy(eye);
    stream.update(camera,null);
    expect(build).not.toHaveBeenCalled();
    expect(await stream.prepareWalk(new Set(['museum']))).toBe(true);
    expect(build).toHaveBeenCalledOnce();
    stream.dispose();
  });

  it('integrates the same key press through acceleration and release at 20 and 100 fps',()=>{
    function travel(fps:number) {
      const movement=new TravelMotion(), velocity=new Vector3(0,0,-8);
      let distance=0;
      for(let i=0;i<2*fps;i++) distance-=movement.advance(i<fps?velocity:new Vector3(),1/fps,true).z;
      return distance;
    }
    expect(travel(20)).toBeCloseTo(8,2);
    expect(travel(100)).toBeCloseTo(travel(20),3);
  });
});
