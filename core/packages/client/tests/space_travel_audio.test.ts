import { BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, PerspectiveCamera, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { MotorcycleDrive } from '@/app/[lang]/space/space-motorcycle-drive';
import { TravelAudio } from '@/app/[lang]/space/space-travel-audio';
import { TravelAcoustics } from '@/app/[lang]/space/space-travel-acoustics';
import { bridgeRoamZones } from '@/app/[lang]/space/space-shanghai-bridge-roam';
import type { ShanghaiScene } from '@/app/[lang]/space/space-shanghai';
import type { ShanghaiPolygon } from '@/app/[lang]/space/space-shanghai-geometry';
import type { SpaceWeather } from '@/app/[lang]/space/space-weather';
import type { Swim } from '@/app/[lang]/space/space-swim';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

// Record Web Audio targets synchronously. Exercise the real buffer generators,
// voice routing, mode changes and suspension timer without opening a speaker.
function param() {
  return {value:0, cancelScheduledValues() {},
    setValueAtTime(v:number) { this.value=v; },
    setTargetAtTime(v:number) { this.value=v; },
    linearRampToValueAtTime(v:number) { this.value=v; }};
}
function node() {
  return {gain:param(),frequency:param(),Q:param(),pan:param(),playbackRate:param(),delayTime:param(),
    threshold:param(),ratio:param(),knee:param(),attack:param(),release:param(),
    connect:<T>(to:T)=>to,disconnect:vi.fn(),start:vi.fn(),stop:vi.fn()};
}
function fixture() {
  vi.useFakeTimers();
  const ctx = {
    state:'running', currentTime:1, sampleRate:32000,
    createGain:node, createBiquadFilter:node, createStereoPanner:node, createDelay:node,
    createDynamicsCompressor:node, createBufferSource:node,
    createBuffer(_channels:number,length:number,rate:number) {
      const samples = new Float32Array(length);
      return {duration:length/rate,getChannelData:()=>samples};
    },
    async resume() { ctx.state='running'; }, async suspend() { ctx.state='suspended'; }, async close() {},
  };
  vi.stubGlobal('window',globalThis);
  vi.stubGlobal('navigator',{userActivation:{hasBeenActive:true}});
  vi.stubGlobal('AudioContext',class { constructor() { return ctx; } });
  const audio=new TravelAudio(()=>{});
  audio.settings({enabled:true,volume:65});
  audio.enable(true);
  const mix=audio['mix']!;
  for (const key of ['steps','wind','street','leaves','bank','rain','ship','thunder','drive','cycle','rubber',
    'cabin','x5-room','x5-cooler','x5-shoes','moto-idle','moto-road','moto-high'] as const) mix['buffers'].set(key,{duration:10} as AudioBuffer);
  const camera=new PerspectiveCamera();
  camera.position.set(0,1,0);
  const sound={wind:0,day:1,rain:0,wet:false,storm:false,flash:0};
  type Car=NonNullable<ReturnType<ShanghaiScene['soundSources']>['car']>;
  const car={
    position:new Vector3(12,.6,0),direction:new Vector3(-1,0,0),speed:8,cruise:10,visibility:1,kind:'car',
  } satisfies Pick<Car,'position'|'direction'|'speed'|'cruise'|'visibility'|'kind'>;
  const banks:ShanghaiPolygon[]=[{kind:'water',id:'water',points:[[-3,-10],[-3,10],[-30,10],[-30,-10]]}];
  const terrain={polygons:[] as ShanghaiPolygon[]};
  const city={terrain,soundSources:()=>({car,banks})} as unknown as ShanghaiScene;
  function tick(mode:Parameters<TravelAudio['update']>[1],stride=0,dt=.1) {
    ctx.currentTime+=dt;
    audio.update(ctx.currentTime*1000,mode,stride,{sound:{...sound}} as SpaceWeather,camera,city,undefined,null,true);
  }
  return {audio,mix,ctx,camera,car,city,sound,terrain,tick,loops:mix['loops'],shots:mix['shots']};
}

it('pans the short bridge reflection toward the centreline, then removes it above the deck',()=>{
  const {camera,tick,mix,loops,shots,city}=fixture();
  const bridge=bridgeRoamZones.find(b=>b.id==='waibaidu')!;
  camera.position.set(bridge.x+4,1,bridge.z);
  const probe={acoustics:()=>({finish:'deck',covered:true})};
  const place=new TravelAcoustics().sample(camera,city,probe,null,true);
  expect(place.indoor).toBe(false);
  expect(place.shore).toBe(0);
  expect(place.waterPan).toBe(0);
  tick('walk',.7);
  expect(loops.get('bridge')!.pan.pan.value).toBeLessThan(0);
  expect(mix['reflectionDelay'].delayTime.value).toBeLessThan(.05);
  expect([...shots].filter(v=>v.source.buffer===mix['buffers'].get('steps'))).toHaveLength(2);
  camera.rotateY(Math.PI);
  tick('walk');
  expect(loops.get('bridge')!.pan.pan.value).toBeGreaterThan(0);
  camera.position.y=bridge.deck+1.65;
  tick('walk');
  expect(loops.has('bridge')).toBe(false);
  expect(mix['outside'].frequency.value).toBe(18500);
});

it('uses actual road velocity, wall height, weather and listener distance for passing traffic',()=>{
  const {tick,terrain,car,loops,sound}=fixture();
  tick('walk');
  expect(loops.get('bank')!.pan.pan.value).toBeLessThan(0);
  const passing=loops.get('passing')!, close=passing.level.gain.value, approaching=passing.source.playbackRate.value;
  car.direction.negate(); sound.wet=true; sound.rain=.7;
  tick('walk',0,.01);
  expect(passing.source.playbackRate.value).toBeLessThan(approaching);
  expect(passing.level.gain.value).toBeGreaterThan(close);
  expect(loops.get('rain')!.level.gain.value).toBeGreaterThan(0);
  terrain.polygons=[{id:'wall',kind:'building',points:[[4,-1],[5,-1],[5,1],[4,1]],height:8}];
  tick('walk');
  expect(passing.filter.frequency.value).toBe(780);
  expect(passing.level.gain.value).toBeLessThan(close);
  terrain.polygons[0].minHeight=4;
  car.position.x=40;
  tick('walk');
  expect(passing.filter.frequency.value).toBeGreaterThan(780);
  expect(passing.level.gain.value).toBeLessThan(close);
  car.speed=0;
  tick('walk');
  expect(loops.has('passing')).toBe(false);
});

it('measures the passing hull in world space and excludes the sightseeing camera vessel',()=>{
  const {camera,tick,city,loops}=fixture();
  camera.position.set(0,0,0);
  const acoustics=new TravelAcoustics();
  const boats=new InstancedMesh(new BoxGeometry(),new MeshBasicMaterial(),2);
  boats.position.x=20;
  boats.updateMatrixWorld();
  boats.setMatrixAt(0,new Matrix4().makeTranslation(-16,0,0));
  boats.setMatrixAt(1,new Matrix4().makeTranslation(10,0,0));
  const sources=city.soundSources(camera.position);
  city.soundSources=()=>({...sources,boats});
  city.cruising=true;
  city.cruiseView='deck';
  const sample=(time:number)=>acoustics.sample(camera,city,undefined,null,true,time).vessel!;
  expect(sample(1).distance).toBe(30);
  tick('orbit');
  const ferry=loops.get('ferry')!, idle=ferry.source.playbackRate.value;
  expect(ferry.source.buffer).toBe(loops.get('motor')!.source.buffer);
  expect(ferry.exterior).toBe(true);
  boats.setMatrixAt(1,new Matrix4().makeTranslation(11,0,0));
  expect(sample(1.125).speed).toBe(8);
  tick('orbit',0,.125);
  expect(ferry.source.playbackRate.value).toBeGreaterThan(idle);
  city.cruising=false;
  expect(sample(1.25)).toMatchObject({speed:0,distance:4});
  tick('walk');
  expect(loops.has('motor')).toBe(false);
  expect(loops.has('ferry')).toBe(true);
  boats.geometry.dispose(); boats.material.dispose(); boats.dispose();
});

it('transitions between pedalling, coasting, the cab, the chase camera and an immediate stop',()=>{
  const {audio,tick,loops,mix}=fixture();
  const ride={speed:4,powered:true,brake:false,steer:0,pedal:1,moving:true,info:undefined,motor:undefined,fleet:undefined};
  audio.vehicle(ride); tick('bike');
  const pedalling=loops.get('cycle')!.level.gain.value;
  audio.vehicle({...ride,powered:false}); tick('bike');
  expect(loops.has('drive')).toBe(false);
  expect(loops.get('cycle')!.level.gain.value).toBeGreaterThan(pedalling);
  audio.vehicle(ride); tick('car');
  expect(loops.has('cycle')).toBe(false);
  const motor=loops.get('traction')!, slow=motor.source.playbackRate.value;
  expect(mix['outside'].frequency.value).toBe(1320);
  audio.vehicle({...ride,speed:8},new Vector3(6,0,0)); tick('car',0,.01);
  expect(motor.source.playbackRate.value).toBeCloseTo(2*slow);
  expect(motor.pan.pan.value).toBeGreaterThan(0);
  expect(loops.has('cabin')).toBe(false);
  expect(mix['outside'].frequency.value).toBe(18500);
  audio.vehicle({...ride,speed:0}); tick('car',0,.01);
  expect(loops.has('traction')).toBe(false);
  expect(loops.has('rubber')).toBe(false);
});

it.each(['bike','motorcycle'] as const)('does not hit a false bump when switching %s cameras',mode=>{
  const {audio,tick,camera}=fixture();
  const ride={speed:3,powered:true,brake:false,steer:0,pedal:0,moving:true,info:undefined,
    motor:mode==='motorcycle'?new MotorcycleDrive():undefined,fleet:undefined};
  audio.vehicle(ride); tick(mode);
  audio['bump']=2;
  camera.position.z=4;
  audio.vehicle(ride,new Vector3()); tick(mode,0,.1);
  expect(audio['bump']).toBeCloseTo(1.7);
});

it('crossfades the engine through its rev range and releases all three bands on dismount',()=>{
  const {audio,tick,loops}=fixture();
  const motor=new MotorcycleDrive();
  const ride={speed:0,powered:false,brake:false,steer:0,pedal:0,moving:false,info:undefined,motor,fleet:undefined};
  audio.vehicle(ride); tick('motorcycle');
  expect(loops.has('moto-idle')).toBe(true);
  expect(loops.has('moto-high')).toBe(false);
  motor.rpm=3410;
  audio.vehicle({...ride,speed:8}); tick('motorcycle');
  expect(loops.has('moto-road')).toBe(true);
  expect(loops.has('moto-high')).toBe(true);
  expect(loops.has('moto-idle')).toBe(false);
  tick('walk');
  expect([...loops.keys()].some(key=>String(key).startsWith('moto-'))).toBe(false);
});

it('keeps the screw turning while coasting, screens cabin sound, and stops machinery on disembarking',()=>{
  const {audio,tick,loops,mix}=fixture();
  const frame={kind:'star',x:1,z:0,yaw:0,speed:6.17,throttle:1} as const;
  const machinery=()=>[...loops].filter(([key])=>typeof key==='function').map(([,voice])=>voice);
  audio.vessel(frame); tick('ship');
  const screw=machinery()[1], ahead=screw.source.playbackRate.value;
  expect(screw.exterior).toBe(false);
  audio.vessel({...frame,throttle:0,cabin:true}); tick('ship');
  expect(machinery()[1].source.playbackRate.value).toBeCloseTo(ahead*.52,2);
  expect(machinery().every(v=>v.exterior)).toBe(true);
  expect(loops.get('wake')!.exterior).toBe(true);
  expect(mix['outside'].frequency.value).toBe(1320);
  audio.vessel({...frame,speed:0,throttle:0,cabin:true}); tick('ship',0,.01);
  expect(machinery()).toHaveLength(1);
  tick('walk');
  expect(machinery()).toHaveLength(0);
  expect(loops.has('wake')).toBe(false);
});

it('filters exterior air and wakes underwater, then leaves only office audio on entering X5',()=>{
  const {audio,tick,loops,shots,mix,camera,sound,ctx}=fixture();
  const swimmer={impact:.7,strokes:0,speed:1,effort:.7,floating:1,depth:.1} as Swim;
  sound.wind=5;
  audio.swim(swimmer); tick('walk',.8);
  expect(shots.size).toBe(3);
  expect(mix['outside'].frequency.value).toBe(296);
  expect(loops.get('air')!.exterior).toBe(true);
  expect(loops.get('wake')!.exterior).toBe(true);
  swimmer.strokes=1;
  audio.swim(swimmer); audio.swim(swimmer);
  expect(shots.size).toBe(7);
  audio.swim(undefined); tick('walk');
  expect(loops.has('wake')).toBe(false);
  expect(mix['outside'].frequency.value).toBe(18500);
  audio.office(ctx.currentTime*1000,camera,0);
  expect([...loops.keys()].every(key=>String(key).startsWith('x5-'))).toBe(true);
  expect(loops.has('x5-room')).toBe(true);
  tick('walk');
  expect(loops.has('x5-room')).toBe(false);
  tick('orbit');
  expect(loops.size).toBe(0);
});

it('cancels delayed thunder and the echo tail across pause, mute, immediate resume and held horn',()=>{
  const {audio,tick,loops,shots,sound,ctx,mix}=fixture();
  const frame={kind:'antonis',x:0,z:0,yaw:0,speed:0,horn:true} as const;
  sound.storm=true; sound.flash=1;
  audio.vessel(frame); tick('ship');
  const delay=mix['reflectionDelay'];
  const thunder=[...shots].find(shot=>shot.startedAt>ctx.currentTime)!;
  audio.enable(false);
  expect(thunder.source.stop).toHaveBeenCalledOnce();
  expect(delay.disconnect).toHaveBeenCalledOnce();
  expect(loops.size+shots.size).toBe(0);
  vi.advanceTimersByTime(170);
  expect(ctx.state).toBe('suspended');
  audio.enable(true);
  expect(ctx.state).toBe('running');
  sound.flash=0;
  audio.vessel(frame);
  expect(shots.size).toBe(0);
  tick('ship');
  audio.settings({enabled:false,volume:65});
  expect(mix['master'].gain.value).toBe(0);
  expect(loops.size).toBe(0);
  audio.settings({enabled:true,volume:65});
  vi.advanceTimersByTime(200);
  expect(ctx.state).toBe('running');
  tick('ship');
  expect(loops.size).toBeGreaterThan(0);
});
