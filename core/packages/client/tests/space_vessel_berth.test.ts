import { readFileSync } from 'node:fs';
import { BoxGeometry, InstancedMesh, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { fleetFootprint } from '@/app/[lang]/space/road-fleet/footprint';
import { vehicleSize } from '@/app/[lang]/space/space-bund-journey';
import type { ShanghaiData } from '@/app/[lang]/space/space-shanghai';
import { SHANGHAI_BRIDGES, shanghaiRoadElevations } from '@/app/[lang]/space/space-shanghai-bridges';
import cameras from '@/app/[lang]/space/space-shanghai-cameras.json';
import { HuangpuSailing } from '@/app/[lang]/space/space-shanghai-sailing';
import { ShanghaiTerrain, WATER_LEVEL } from '@/app/[lang]/space/space-shanghai-terrain';
import { nearbyVessel, VesselBerth } from '@/app/[lang]/space/space-vessel-berth';
import { registerVesselRoute } from '@/app/[lang]/space/space-vessel-navigation';

const data:ShanghaiData=JSON.parse(readFileSync(new URL('../public/assets/space/shanghai-v1/huangpu.json', import.meta.url),'utf8'));
const terrain=new ShanghaiTerrain(data.roads,shanghaiRoadElevations(data.roads),data.polygons);
registerVesselRoute(terrain,data.river);

describe('Huangpu boarding and transfers',()=>{
  it('orders a stop before leaving a moving vessel and resolves vehicles on the walking bank',()=>{
    const berth=new VesselBerth(terrain,'star',new Vector3().fromArray(cameras.dongchangFerry.camera),0);
    const {nav}=berth;
    const controls={throttle:0,steer:0,brake:false};
    nav.recover();
    nav.setSpeed(nav.maxSpeed);
    for (let i=0;i<15;i++) nav.step(1,controls);
    const underway={x:nav.x,z:nav.z,yaw:nav.yaw};
    const heading=new Vector3(0,0,-1);
    expect(nav.speed).toBeGreaterThan(6);
    expect(berth.landing('car',heading,'tractor')).toBeUndefined();
    expect(berth.landingFailure).toBe('stopping');
    expect(nav.targetSpeed).toBe(0);
    expect(nav.speed).toBeGreaterThan(6);
    expect(berth.landing()).toBeUndefined();
    expect(heading.toArray()).toEqual([0,0,-1]);
    for (let i=0;i<8;i++) nav.step(1,controls);
    expect(nav.speed).toBe(0);
    const checkBank=()=>{
      const gate=berth.landing('walk',heading.clone())!;
      expect(berth.landingFailure).toBeUndefined();
      for (const model of ['u9x','tractor'] as const) {
        const forward=heading.clone();
        const p=berth.landing('car',forward,model)!;
        expect(p.distanceTo(gate)).toBeLessThan(4);
        expect(terrain.waterAt(p.x,p.z)).toBe(false);
        const start=terrain.vehicleStart(p,forward,p.y,fleetFootprint(model));
        expect(start.position).toEqual(p);
        expect(start.yaw).toBeCloseTo(Math.atan2(-forward.x,-forward.z));
      }
    };
    checkBank();
    // A save restored at the pre-braking point used to put the two fleet
    // cars across the river, 458 m from the pedestrian landing.
    nav.resume(underway);
    checkBank();
  });

  it('returns beside a parked car after boarding from its door',()=>{
    for (const place of [cameras.pearlPier,cameras.dongchangFerry,cameras.westBundDockEntry,
      cameras.bundShiliupuPortGangway,cameras.bundShiliupuPortBoard]) {
      const [x,,z]=place.camera;
      const eye=new Vector3(x,terrain.footLevel(x,z,WATER_LEVEL)!+1.65,z);
      const berth=new VesselBerth(terrain,'star',eye,.57);
      const heading=new Vector3(0,0,-1);
      const center=berth.landing('car',heading,'u9x')!;
      const size=fleetFootprint('u9x'),yaw=Math.atan2(-heading.x,-heading.z);
      const step=terrain.dismount(center,yaw,size)!;
      terrain.parked={center,yaw,size};
      try {
        const next=new VesselBerth(terrain,'star',step.clone().add(new Vector3(0,1.65,0)),.57);
        const landing=next.landing('walk',heading)!;
        expect(landing.distanceTo(step)).toBeLessThan(1);
        expect(terrain.atVehicle(landing.x,landing.z,landing.y)).toBe(false);
        const [u,,v]=terrain.walk([landing.x,landing.y,landing.z],heading.x,heading.z);
        expect(Math.hypot(u-landing.x,v-landing.z)).toBeCloseTo(1);
      } finally { terrain.parked=undefined; }
    }
  });

  it('faces inland with room to walk straight ahead at the West Bund Museum',()=>{
    const berth=new VesselBerth(terrain,'star',new Vector3(-3690,WATER_LEVEL,9284.82),0);
    const heading=new Vector3(.99,-.2,-.1);
    const foot=berth.landing('walk',heading)!;
    expect(heading.x).toBeLessThan(-.7);
    expect(terrain.waterAt(foot.x-3*heading.x,foot.z-3*heading.z)).toBe(false);
    const first=terrain.walk([foot.x,foot.y,foot.z],heading.x*2,heading.z*2);
    const [x,,z]=terrain.walk(first,heading.x*2,heading.z*2);
    expect(x).toBeCloseTo(foot.x+heading.x*4);
    expect(z).toBeCloseTo(foot.z+heading.z*4);
    expect(terrain.waterAt(x,z)).toBe(false);
  });

  it('keeps the boarding gate when switching hulls at the pier',()=>{
    for (const place of [cameras.pearlPier,cameras.dongchangFerry,cameras.westBundDockEntry]) {
      const [x,,z]=place.camera;
      const eye=new Vector3(x,terrain.footLevel(x,z,WATER_LEVEL)!+1.65,z);
      const {nav}=new VesselBerth(terrain,'star',eye,0);
      const second=new VesselBerth(terrain,'antonis',new Vector3(nav.x,WATER_LEVEL,nav.z),nav.yaw);
      const foot=second.landing()!;
      expect([foot.x,foot.z]).toEqual([x,z]);
      expect(nearbyVessel(terrain,eye)).toBe('antonis');
    }
  });

  it('returns to a low pier over water only when its ramp connects to the bank',()=>{
    for (const connected of [true,false]) {
      const world=new ShanghaiTerrain([],[],[
        {id:'way/71118583',kind:'water',points:[[22000,0],[22300,0],[22300,2000],[22000,2000]]},
      ]);
      world.addPaving([[21998,997],[22005,997],[22005,1003],[21998,1003]],
        x=>connected ? Math.min(.08,-.73+(x-21998)*.405) : .08);
      const berth=new VesselBerth(world,'star',new Vector3(22004,1.73,1000),0);
      const heading=new Vector3(1,0,0);
      const foot=berth.landing('walk',heading)!;
      if (connected) {
        expect(foot.toArray()).toEqual([22004,.08,1000]);
        const first=world.walk([foot.x,foot.y,foot.z],heading.x*3,heading.z*3);
        const second=world.walk(first,heading.x*3,heading.z*3);
        const [x,,z]=world.walk(second,heading.x*2,heading.z*2);
        expect(x).toBeCloseTo(21996);
        expect(world.waterAt(x,z)).toBe(false);
      } else {
        expect(world.waterAt(foot.x,foot.z)).toBe(false);
      }
    }
  });

  it('lands on the bank under both high bridges and remembers the berthed ship',()=>{
    for (const {x,z} of [SHANGHAI_BRIDGES.nanpu,SHANGHAI_BRIDGES.lupu]) {
      const berth=new VesselBerth(terrain,'antonis',new Vector3(x,1,z),.57);
      const foot=berth.landing()!;
      expect(foot.y).toBeLessThan(4);
      expect(Math.hypot(x-foot.x,z-foot.z)).toBeLessThan(350);
      expect(terrain.waterAt(foot.x,foot.z)).toBe(false);
      const eye=foot.clone().add(new Vector3(0,1.65,0));
      expect(nearbyVessel(terrain,eye)).toBe('antonis');
      expect(nearbyVessel(terrain,eye.setY(48.4))).toBeUndefined();
    }
  });

  it('returns to the Pearl pier gate, then recovers to open water past the permanent ship',()=>{
    const eye=new Vector3().fromArray(cameras.pearlPier.camera);
    expect(nearbyVessel(terrain,eye)).toBe('star');
    const first=new VesselBerth(terrain,'star',eye,0);
    const foot=first.landing()!;
    expect([foot.x,foot.z]).toEqual([eye.x,eye.z]);
    const {nav}=new VesselBerth(terrain,'star',foot.clone().add(new Vector3(0,1.65,0)),first.nav.yaw+Math.PI);
    expect([nav.x,nav.z,nav.yaw]).toEqual([first.nav.x,first.nav.z,first.nav.yaw]);
    nav.recover();
    const {x,z}=nav;
    nav.setSpeed(nav.maxSpeed);
    for (let i=0;i<18;i++) nav.step(1,{throttle:0,steer:0,brake:false});
    expect(nav.blocked).toBe(false);
    expect(Math.hypot(x-nav.x,z-nav.z)).toBeGreaterThan(75);
  });

  it('measures the long gangway from the ship side at Dongchang ferry',()=>{
    const [x,,z]=cameras.dongchangFerry.camera;
    const eye=new Vector3(x,terrain.footLevel(x,z,-.5)!+1.65,z);
    const foot=new VesselBerth(terrain,'antonis',eye,0).landing()!;
    expect([foot.x,foot.z]).toEqual([x,z]);
  });

  it('can leave the concave bank after grounding and reboarding',()=>{
    const berth=new VesselBerth(terrain,'star',new Vector3(582.9,1,3644.2),0);
    const controls={throttle:0,steer:0,brake:false};
    berth.nav.setSpeed(berth.nav.maxSpeed);
    for (let i=0;i<80 && !berth.nav.blocked;i++) berth.nav.step(1,controls);
    expect(berth.nav.blocked).toBe(true);
    const eye=berth.landing()!.add(new Vector3(0,1.65,0));
    const {nav}=new VesselBerth(terrain,'star',eye,.57);
    nav.setSpeed(nav.maxSpeed);
    for (let i=0;i<10;i++) nav.step(1,controls);
    expect(nav.blocked).toBe(false);
    expect(nav.speed).toBeGreaterThan(5);
  });

  it('keeps the entire car on dry ground, including the bumpers across the bank',()=>{
    const origin=new Vector3().fromArray(cameras.bankN03.camera);
    const heading=new Vector3(0,0,-1);
    const landing=new VesselBerth(terrain,'star',origin,.57).landing('car',heading)!;
    const size=vehicleSize.car;
    const {position,yaw}=terrain.vehicleStart(landing,heading,landing.y,size);
    expect(position).toEqual(landing);
    const c=Math.cos(yaw),s=Math.sin(yaw);
    for (const d of [0,2,4]) for (const i of [-1,1]) for (const j of [-1,1]) {
      const side=i*size.width/2,end=j*size.length/2-d;
      expect(terrain.waterAt(position.x+c*side+s*end,position.z-s*side+c*end)).toBe(false);
    }
  });

  it('brakes the loaded ship on a single stop command without a held key',()=>{
    const {x,z}=SHANGHAI_BRIDGES.nanpu;
    const {nav}=new VesselBerth(terrain,'antonis',new Vector3(x,1,z),.57);
    nav.speed=nav.maxSpeed;
    nav.setSpeed(0);
    for (let i=0;i<12;i++) nav.step(1,{throttle:0,steer:0,brake:false});
    expect(nav.speed).toBe(0);
    expect(nav.blocked).toBe(false);
    expect(Math.hypot(nav.x-x,nav.z-z)).toBeLessThan(45);
  });

  it('keeps control on rejected landings and can stop in a narrow channel',()=>{
    const basin=(width:number)=>{
      const x=22000;
      const world=new ShanghaiTerrain([],[],[
        {id:'way/71118583',kind:'water',points:[[x,0],[x+width,0],[x+width,2000],[x,2000]]},
        {id:'walls',kind:'building',points:[[x-50,0],[x+width+50,0],[x+width+50,2000],[x-50,2000]],
          holes:[[[x,0],[x+width,0],[x+width,2000],[x,2000]]]},
      ]);
      return new VesselBerth(world,'star',new Vector3(x+width/2,1,1000),0);
    };
    const wide=basin(1900);
    expect(wide.landing()).toBeUndefined();
    expect(wide.landingFailure).toBe('noShore');
    const narrow=basin(24);
    narrow.nav.setSpeed(3);
    const heading=new Vector3(1,.2,-.1);
    expect(narrow.landing('walk',heading)).toBeUndefined();
    expect(heading.toArray()).toEqual([1,.2,-.1]);
    expect(narrow.landingFailure).toBe('obstructed');
    expect(narrow.nav.targetSpeed).toBe(3);
    narrow.nav.recover();
    expect([narrow.nav.x,narrow.nav.z,narrow.nav.targetSpeed]).toEqual([22012,1000,0]);
  });

  it('retains helm camera ownership during the final cruise frame',()=>{
    const camera=new PerspectiveCamera(),target=new Vector3(1,2,3);
    const boat=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),1);
    const player={kind:'star' as const,x:100,z:0,yaw:1,beam:14,length:49.9,speed:0,throttle:0};
    new HuangpuSailing().update(HuangpuSailing.route(data.river),boat,[],1,camera,target,20,'deck',player);
    expect(camera.position.toArray()).toEqual([0,0,0]);
    expect(target.toArray()).toEqual([1,2,3]);
  });
});
