import { expect, it, vi } from 'vitest';
import { Box3, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three';
import { BundJourney, type BundRoads } from '@/app/[lang]/space/space-bund-journey';
import { Traveller } from '@/app/[lang]/space/space-bund-traveller';
import { DroneView } from '@/app/[lang]/space/space-drone-view';
import { droneRadius } from '@/app/[lang]/space/space-shanghai-flight-meshes';
import { checkedControls, loadControls } from '@/app/[lang]/space/space-travel-settings';
import type { ShanghaiTerrain } from '@/app/[lang]/space/space-shanghai-terrain';

it('keeps explicit POV distinct from a missing camera in an older save', () => {
  expect(checkedControls('motorcycle', {speed:1}).chase).toBeUndefined();
  expect(checkedControls('bike', {chase:false}).chase).toBe(false);
  expect(checkedControls('drone', {chase:true}).chase).toBe(true);
  expect(checkedControls('car', {chase:true}).chase).toBeUndefined();
  vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify({bike:{speed:1.5},drone:{chase:false}})});
  try {
    const saved=loadControls({bike:checkedControls('bike',{chase:true}),drone:checkedControls('drone',{chase:true})});
    expect(saved.bike).toMatchObject({chase:true,speed:1.5});
    expect(saved.drone?.chase).toBe(false);
  } finally { vi.unstubAllGlobals(); }
});

it('keeps spinning propellers within flight clearance and out of indoor walls',()=>{
  const camera=new PerspectiveCamera(58,1.6,.04,500),scene=new Scene(),view=new DroneView();
  camera.position.set(1,3,0);
  const origin=camera.position.clone();
  view.render(camera,scene,undefined,[],1,0,false,()=>{
    const blades=scene.getObjectByName('drone-rotor-sweeps') as InstancedMesh;
    blades.updateWorldMatrix(true,false);
    const position=blades.geometry.getAttribute('position'), instance=new Matrix4(),p=new Vector3();
    let furthest=0;
    for(let i=0;i<blades.count;i++){
      blades.getMatrixAt(i,instance);
      instance.premultiply(blades.matrixWorld);
      for(let j=0;j<position.count;j++){
        p.fromBufferAttribute(position,j).applyMatrix4(instance);
        furthest=Math.max(furthest,p.distanceTo(origin));
      }
    }
    expect(furthest).toBeLessThanOrEqual(droneRadius);
    expect(furthest).toBeGreaterThan(droneRadius*.9);
  });
  const wall={minX:1.17,maxX:1.5,minY:1,maxY:4,minZ:-1,maxZ:1};
  view.render(camera,scene,undefined,[wall],1,50,false,()=>{
    expect(scene.getObjectByName('drone')!.visible).toBe(false);
  });
  expect(camera.position.equals(origin)).toBe(true);
  view.dispose();
});

it('keeps the gimbal level through banking, a photo and the visibility cutoff',()=>{
  const camera=new PerspectiveCamera(50,1.6,.026,500),scene=new Scene(),view=new DroneView();
  camera.position.set(0,4,0);
  camera.rotation.set(-1.25,.3,0,'YXZ');
  const origin=camera.position.clone();
  let fraction=1;
  const terrain={droneFraction:()=>fraction};
  view.render(camera,scene,terrain,undefined,1,0,false,()=>{});
  camera.position.x+=1;
  const body=scene.getObjectByName('drone')!;
  view.render(camera,scene,terrain,undefined,1,50,false,()=>{
    expect(Math.abs(body.rotation.z)).toBeGreaterThan(.01);
    const lens=body.getObjectByName('drone-gimbal')!.getWorldQuaternion(new Quaternion());
    expect(lens.angleTo(camera.quaternion)).toBeLessThan(1e-6);
  });
  const bank=body.rotation.z;
  view.render(camera,scene,terrain,undefined,1,75,false,()=>expect(body.rotation.z).toBeCloseTo(bank,7),true);
  fraction=.35;
  origin.copy(camera.position);
  view.render(camera,scene,terrain,undefined,1,100,false,()=>{
    expect(body.visible).toBe(false);
    expect(camera.position.distanceTo(origin)).toBeGreaterThan(.4);
  });
  expect(camera.position.equals(origin)).toBe(true);
  view.dispose();
});

it('keeps the flight pose through nadir, zoom, a blocked boom and a failed draw', () => {
  const view=new DroneView(), scene=new Scene(), camera=new PerspectiveCamera(54,1.6,.08,6000);
  const origin=new Vector3(23,156,-27);
  camera.position.copy(origin);
  camera.rotation.set(-Math.PI/2+.0005,1.9,0,'YXZ');
  const bearing=camera.quaternion.clone();
  let range=1, now=0;
  const render=(callback:()=>void)=>view.render(camera,scene,{droneFraction:()=>range},undefined,1,now+=16,false,callback);
  for (const fov of [54,15,90]) {
    camera.fov=fov;
    camera.updateProjectionMatrix();
    render(()=>{
      const model=scene.getObjectByName('drone')!;
      expect(model.visible).toBe(true);
      expect(model.position.distanceTo(origin)).toBe(0);
      expect(camera.position.y).toBeGreaterThan(origin.y);
      expect(model.position.clone().project(camera).y).toBeCloseTo(-.33,5);
      expect(model.rotation.y).toBeCloseTo(1.9);
      const bounds=new Box3().setFromObject(model);
      expect(Number.isFinite(bounds.max.x)).toBe(true);
      expect(bounds.getSize(new Vector3()).length()).toBeLessThan(1.3);
    });
    expect(camera.position.equals(origin)).toBe(true);
    expect(camera.quaternion.equals(bearing)).toBe(true);
  }
  range=0;
  render(()=>{
    expect(camera.position.equals(origin)).toBe(true);
    expect(scene.children[0].visible).toBe(false);
  });
  range=1;
  for (let i=0;i<30;i++) render(()=>{});
  expect(()=>render(()=>{throw new Error('draw failed');})).toThrow('draw failed');
  expect(camera.position.equals(origin)).toBe(true);
  expect(scene.children[0].visible).toBe(false);
  view.dispose();
  expect(scene.children).toHaveLength(0);
});

it.each(['bike','motorcycle'] as const)('switches %s camera without steering, braking or crossing a wall', kind => {
  let clearance=1, canopy=1;
  const terrain={vehicleStart:()=>({position:new Vector3(),yaw:0}), floor:()=>0, fits:()=>true,
    cameraFraction:()=>clearance,flightMeshes:{fraction:(_a:Vector3,_b:Vector3,limit:number)=>Math.min(limit,canopy)}} as unknown as ShanghaiTerrain;
  const roads={bund:[{stopAt:()=> 'regent'}]} as unknown as BundRoads;
  const ride=new BundJourney(roads,kind,new Vector3(),terrain,new Vector3(0,0,-1),0);
  const camera=new PerspectiveCamera(69,1.6,.026,900);
  const keys=new Set(['forward']);
  const frame=()=>{
    ride.tick(.016,keys,false);
    camera.position.copy(ride.eye);
    camera.quaternion.copy(ride.gaze);
    return ride.follow(camera,.016,false);
  };
  for (let i=0;i<30;i++) expect(frame()).toBe(false);
  ride.look(.3,-.1);
  const before=ride.snapshot();
  ride.action('camera');
  expect(ride.snapshot()).toEqual({...before,chase:true});
  expect(frame()).toBe(true);
  expect(ride.odometer).toBeGreaterThan(before.distance);
  expect(camera.position.distanceTo(ride.eye)).toBeGreaterThan(2);
  clearance=.05;
  expect(frame()).toBe(false);
  expect(camera.position.equals(ride.eye)).toBe(true);
  expect(ride.snapshot().chase).toBe(true);
  clearance=1;
  expect(frame()).toBe(true);
  canopy=.12;
  expect(frame()).toBe(false);
  canopy=1;
  expect(frame()).toBe(true);
  ride.action('camera');
  expect(frame()).toBe(false);
  expect(ride.snapshot().look).toBeCloseTo(.3);
  if (kind==='bike') {
    const rider=new Traveller('bike');
    const top=(outside:boolean,parked=false)=>{
      rider.ride(ride,.9,.34,outside,false,parked);
      rider.root.updateMatrixWorld();
      const box=new Box3();
      rider.root.traverseVisible(node=>{if (node instanceof Mesh) box.expandByObject(node,true);});
      return box.max.y;
    };
    expect(top(true)).toBeGreaterThan(1.70);
    expect(top(false)).toBeLessThan(1.6);
    expect(top(true,true)).toBeLessThan(1.32);
    rider.dispose();
  }
});
