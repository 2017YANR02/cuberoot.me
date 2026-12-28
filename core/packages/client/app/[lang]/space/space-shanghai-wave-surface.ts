import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { RIVER_COLORS, type RiverColor, type Weather } from './space-state';
import { rainIntensity, presets } from './space-weather-conditions';
import { RiverRain } from './space-shanghai-rain';
import { RiverGrid } from './space-shanghai-river-grid';
import { HuangpuWakes } from './space-shanghai-wakes';
import { waveFragment, waveVertex } from './space-shanghai-wave-shader';

export class HuangpuSurface {
  readonly mesh: Reflector & {material: THREE.ShaderMaterial};
  private readonly wakes: HuangpuWakes;
  private readonly reflectedVP=new THREE.Matrix4();
  private rain?: RiverRain;
  private grid?: RiverGrid;
  private rainClock=0;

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
          sunColor:{value:new THREE.Color(0xffebca)},eye:{value:new THREE.Vector3()},
          time:{value:0},wind:{value:0},rain:{value:0},cloud:{value:0},riverTint:{value:0},drops:{value:null},
        }},
    }) as Reflector & {material:THREE.ShaderMaterial};
    mesh.material.lights=true;
    mesh.material.fog=true;
    mesh.receiveShadow=true;
    // Reflector clones its settings. Bind the live objects after construction,
    // including the otherwise detached day/night and vessel uniforms.
    this.wakes=new HuangpuWakes(narrow);
    Object.assign(mesh.material.uniforms,this.wakes.uniforms,{
      normalSampler:{value:normals}, riverNight:night, reflectedVP:{value:this.reflectedVP},
    });
  }

  captureProjection() {
    const camera=this.mesh.camera;
    this.reflectedVP.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  }

  weather(weather:Weather,sunDirection:THREE.Vector3,riverColor:RiverColor) {
    const {uniforms:u}=this.mesh.material;
    const [cloud,,,wind]=presets[weather];
    u.wind.value=Math.min(1,Math.sqrt(wind/22));
    u.rain.value=rainIntensity(weather);
    u.cloud.value=cloud;
    u.riverTint.value=Number(riverColor!=='huangpu');
    const naturalStorm=riverColor==='huangpu' && ['typhoon','thunderstorm','downpour'].includes(weather);
    u.waterColor.value.setHex(naturalStorm ? 0x364740 : RIVER_COLORS[riverColor].color);
    u.sunDirection.value.copy(sunDirection);
    u.sunColor.value.setHex(0xffebca).multiplyScalar((1-.94*cloud)*THREE.MathUtils.smoothstep(sunDirection.y,0,.18));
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
