import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RIVER_COLORS, type RiverColor, type Weather } from './space-state';
import { directSun, weatherProfile } from './space-weather-conditions';
import { RiverRain } from './space-shanghai-rain';
import { RiverGrid } from './space-shanghai-river-grid';
import { HuangpuWakes } from './space-shanghai-wakes';
import { swimSwell, waveFragment, waveVertex } from './space-shanghai-wave-shader';
import type { Swim } from './space-swim';
import { VesselWake } from './space-vessel-wake';

const middaySun = new THREE.Color(0xffead4);

export class HuangpuSurface {
  readonly mesh: Reflector & {material: THREE.ShaderMaterial};
  readonly vesselWake: VesselWake;
  private readonly wakes: HuangpuWakes;
  private readonly reflectedVP=new THREE.Matrix4();
  private rain?: RiverRain;
  private grid?: RiverGrid;
  private rainClock=0;
  private readonly strokes=Array.from({length:4},()=>new THREE.Vector4(0,0,0,0));
  private lastStroke=-1;
  private swimClock=0;

  constructor(geometry:THREE.BufferGeometry,normals:THREE.Texture,night:THREE.IUniform<number>,private narrow:boolean) {
    const size=narrow ? 512 : 1024;
    const mesh=this.mesh=new Reflector(geometry,{
      textureWidth:size,textureHeight:size,multisample:0,
      shader:{name:'HuangpuWater',vertexShader:waveVertex,fragmentShader:waveFragment,
        uniforms:{
          ...THREE.UniformsLib.fog,...THREE.UniformsLib.lights,
          textureMatrix:{value:null}, tDiffuse:{value:null}, color:{value:null},
          waterColor:{value:new THREE.Color(RIVER_COLORS.huangpu.color)},
          sunDirection:{value:new THREE.Vector3(-.5,.55,.5).normalize()},
          sunColor:{value:middaySun},eye:{value:new THREE.Vector3()},
          time:{value:0},wind:{value:0},rain:{value:0},cloud:{value:0},riverTint:{value:0},drops:{value:null},
        }},
    }) as Reflector & {material:THREE.ShaderMaterial};
    // Refresh the mip chain only when Reflector renders a new projection.
    // The movement cache reuses it on intervening frames.
    const reflection=mesh.getRenderTarget().texture;
    reflection.generateMipmaps=true;
    reflection.minFilter=THREE.LinearMipmapLinearFilter;
    mesh.material.lights=true;
    mesh.material.fog=true;
    mesh.receiveShadow=true;
    // Reflector clones its settings. Bind the live objects after construction,
    // including the otherwise detached day/night and vessel uniforms.
    this.wakes=new HuangpuWakes(narrow);
    this.vesselWake=new VesselWake(mesh.material,narrow);
    Object.assign(mesh.material.uniforms,this.wakes.uniforms,{
      normalSampler:{value:normals}, riverNight:night, reflectedVP:{value:this.reflectedVP},
      swimming:{value:false}, swimClearance:{value:0}, strokes:{value:this.strokes},
    });
  }

  captureProjection() {
    const camera=this.mesh.camera;
    this.reflectedVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  }

  level(x:number,z:number) {
    const u=this.mesh.material.uniforms;
    return this.mesh.position.y+swimSwell(x,z,u.time.value,u.wind.value);
  }

  swim(motion:Swim|undefined,forward:THREE.Vector3) {
    this.mesh.material.uniforms.swimming.value=!!motion;
    this.mesh.material.uniforms.swimClearance.value=motion ? -motion.depth : 0;
    if (!motion) {
      this.lastStroke=-1;
      this.swimClock=0;
      for (const ring of this.strokes) ring.w=0;
      return;
    }
    for (const ring of this.strokes) ring.z+=motion.elapsed-this.swimClock;
    this.swimClock=motion.elapsed;
    if (this.lastStroke===motion.strokes) return;
    this.lastStroke=motion.strokes;
    const [x,,z]=motion.feet;
    if (!motion.strokes) this.strokes[0].set(x,z,0,.12*motion.impact);
    else for (const s of [-1,1]) {
      const i=motion.strokes%2*2+(s>0?1:0);
      this.strokes[i].set(x+.46*forward.x-s*.31*forward.z,z+.46*forward.z+s*.31*forward.x,0,.049*motion.effort);
    }
  }

  weather(weather:Weather,sunDirection:THREE.Vector3,riverColor:RiverColor) {
    const {uniforms:u}=this.mesh.material;
    const {cloud,wind,rain,sunlight}=weatherProfile(weather);
    u.wind.value=Math.min(1,Math.sqrt(wind/22));
    u.rain.value=rain;
    u.cloud.value=cloud;
    u.riverTint.value=Number(riverColor!=='huangpu');
    const naturalStorm=riverColor==='huangpu' && ['typhoon','thunderstorm','downpour'].includes(weather);
    u.waterColor.value.setHex(naturalStorm ? 0x364740 : RIVER_COLORS[riverColor].color);
    u.sunDirection.value.copy(sunDirection);
    // Match the city's directional light, including the last minutes before
    // sunset. The sky and window lights already arrive in the reflector.
    const sun=directSun(Math.asin(THREE.MathUtils.clamp(sunDirection.y,-1,1)));
    u.sunColor.value.setHex(0xffb66e).lerp(middaySun,sun).multiplyScalar(sunlight*sun);
  }

  update(boats:THREE.InstancedMesh|undefined,camera:THREE.PerspectiveCamera,elapsed:number,dt:number) {
    if (camera.position.y<46) this.grid ??= new RiverGrid(this.mesh.geometry,this.narrow);
    this.grid?.update(this.mesh,camera.position);
    this.mesh.material.uniforms.time.value=elapsed;
    if (boats) this.wakes.update(boats,camera,dt);
  }

  // Only upload a patch when the camera can see the rain hitting the water.
  // The clock is shared by all passes, including a paused high-res still.
  prepareRain() {
    const u=this.mesh.material.uniforms;
    if (!u.rain.value) return;
    const dt=THREE.MathUtils.clamp(u.time.value-this.rainClock,0,.1);
    this.rainClock=u.time.value;
    this.rain ??= new RiverRain(this.narrow ? 88 : 128);
    this.rain.update(dt,u.rain.value);
    u.drops.value=this.rain.texture;
  }

  dispose() {
    this.grid?.dispose(this.mesh.geometry);
    this.rain?.dispose();
    this.wakes.dispose();
    this.mesh.dispose();
  }
}
