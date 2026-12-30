import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { guardPlanarReflection } from './space-planar-reflections';
import { clamp, fountain, local, plaza, world3 } from './space-xuhui-survey';

// Both basins and the fountain plaza share one short-range planar probe.
// Fade to their ordinary material near the boundary between courtyards.
// Each pass can update the probe at most once.
export class WestBundWater {
  private active?:THREE.PerspectiveCamera;
  private probe?:Reflector;
  private view=new THREE.PerspectiveCamera();
  private source=new THREE.Vector3();
  private eye=new THREE.Vector3(0,1e6,0);
  private orientation=new THREE.Quaternion();
  private inverse=new THREE.Matrix4();
  private frustum=new THREE.Frustum();
  private deckCentre=new THREE.Vector3(...world3(fountain.x,plaza,fountain.z));
  private lens=0;
  private stamp=-Infinity;
  private mainTime=0;
  private travelling=false;
  private surface='';
  private settled=false;
  private clock={value:0};
  private texture:{value:THREE.Texture|null}={value:null};
  private projection={value:new THREE.Matrix4()};

  constructor(private narrow:boolean) {}
  // The plaza slab is much wider than the wet film. Only its horizontal
  // disk can reflect. Allow for the shader's runoff noise and slab seams.
  private deckVisible(camera:THREE.PerspectiveCamera) {
    this.frustum.setFromProjectionMatrix(this.inverse.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for (const plane of this.frustum.planes) {
      const {x,z}=plane.normal;
      const reach=(fountain.wetRadius+.5)*Math.hypot(x,z);
      if (plane.distanceToPoint(this.deckCentre)<-reach-.05) return false;
    }
    return true;
  }
  update(camera:THREE.PerspectiveCamera,time:number,elapsed:number,travelling:boolean) {
    this.active=camera;
    this.mainTime=time;
    this.travelling=travelling;
    this.clock.value=elapsed;
  }
  bind(material:THREE.MeshStandardMaterial,deck=false) {
    const blend={value:0};
    const compile=material.onBeforeCompile;
    material.onBeforeCompile=(shader,renderer)=>{
      compile.call(material,shader,renderer);
      shader.uniforms.xhMirror=this.texture;
      shader.uniforms.xhProject=this.projection;
      shader.uniforms.xhMix=blend;
      shader.uniforms.xhWaterTime=this.clock;
      shader.vertexShader='uniform mat4 xhProject; varying vec4 xhBounce;\n'+shader.vertexShader
        .replace('#include <project_vertex>',`
          #include <project_vertex>
          xhBounce=xhProject*modelMatrix*vec4(transformed,1.);
        `);
      shader.fragmentShader=`
        uniform sampler2D xhMirror;
        uniform float xhMix, xhWaterTime;
        varying vec4 xhBounce;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        if(xhMix>.002 && xhBounce.w>.01) {
          float jitter=xhNoise(xp.xz*vec2(9.,17.)+vec2(xhWaterTime*.421,-xhWaterTime*.776));
          float fac=pow(1.-clamp(abs(xe.y),0.,1.),2.1);
          vec2 uv=xhBounce.xy/xhBounce.w;
          float edge=1.-smoothstep(.46,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
          vec2 wave=vec2(jitter-.5,xhNoise(xp.xz*vec2(4.,28.)-xhWaterTime*.417)-.5);
          vec3 garden=texture2D(xhMirror,uv+wave*vec2(.0024,.0064)).rgb;
          ${deck?`
          // A thin film follows joints in the rough granite. The reflection
          // breaks up in wind and stays strongest at grazing angles.
          float f=deckFilm*(.169+.552*fac)*edge*xhMix;
          outgoingLight=mix(outgoingLight,garden*vec3(.84,.769,.72),f);
          `:`
          float f=(.42+.49*fac)*edge*xhMix*max(0.,xn.y);
          outgoingLight=mix(outgoingLight*(1.-.34*xhMix),garden*vec3(.717,.781,.824),f);
          `}
        }
        #include <opaque_fragment>
      `);
    };
    const prev=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>prev+(deck?'-deck-v1':'-pool-v1');
    material.onBeforeRender=(renderer,scene,camera,geometry,object,group)=>{
      if(camera!==this.active||!(camera instanceof THREE.PerspectiveCamera)||camera.userData.spaceRearView)return;
      const [u,z]=local(camera.position.x,camera.position.z);
      object.getWorldPosition(this.source);
      const east=!deck&&local(this.source.x,this.source.z)[0]>90;
      const gardenDistance=Math.hypot(u-2,z-48.46);
      const plazaDistance=Math.hypot(u-fountain.x,z-fountain.z);
      const side=deck?'deck':east?'east':'west';
      const near=deck?plazaDistance:east?Math.hypot(u-200,z-26):gardenDistance;
      const distance=Math.hypot(near,camera.position.y);
      const region=east?1:clamp((deck?gardenDistance-plazaDistance:plazaDistance-gardenDistance)/9);
      const limit=this.narrow?39:59;
      blend.value=region*clamp((limit-distance)/14);
      if(!blend.value||camera.position.y<.48||(deck&&!this.deckVisible(camera))){blend.value=0;return;}
      const lens=camera.projectionMatrix.elements[5];
      const shift=this.eye.distanceToSquared(camera.position);
      const turn=Math.abs(this.orientation.dot(camera.quaternion));
      const fresh=this.mainTime-this.stamp;
      // Reproject over small camera moves. A paused frame is refreshed
      // once after a motion, then only to pick up new geometry or weather.
      if(this.probe&&this.surface===side&&Math.abs(lens/this.lens-1)<.22&&shift<9&&turn>.994) {
        if(this.travelling&&fresh<(this.narrow?188:124))return;
        if(!this.travelling&&this.settled&&shift<.0001&&turn>.999999&&Math.abs(lens-this.lens)<.001&&fresh<612)return;
      }
      if(!this.probe){
        this.probe=new Reflector(new THREE.PlaneGeometry(1,1),{
          multisample:0,textureWidth:this.narrow?352:672,textureHeight:this.narrow?280:416,
        });
        this.probe.rotation.x=-Math.PI/2;
        this.texture.value=this.probe.getRenderTarget().texture;
        guardPlanarReflection(this.probe);
      }
      const r=this.probe;
      this.eye.copy(camera.position);this.orientation.copy(camera.quaternion);
      this.stamp=this.mainTime;this.surface=side;this.lens=lens;this.settled=!this.travelling;
      const waterY=deck?plaza+.005:east?-.257:clamp(.066-.0205*u,-.221,.321);
      r.position.set(...world3(deck?fountain.x:east?200:2,waterY,deck?fountain.z:east?26:48.46));
      r.updateMatrixWorld(true);
      this.view.copy(camera,false);
      this.view.far=137;
      this.view.updateProjectionMatrix();
      // Only the active mesh owns these triangles. Exclude it during
      // the reflection so the framebuffer cannot sample its own texture.
      const prior=material.visible;
      this.texture.value=null;
      material.visible=false;
      try {
        r.onBeforeRender(renderer,scene,this.view,geometry,r.material as THREE.Material,group);
      } finally { material.visible=prior; this.texture.value=r.getRenderTarget().texture; }
      this.projection.value.copy((r.material as THREE.ShaderMaterial).uniforms.textureMatrix.value)
        .multiply(this.inverse.copy(r.matrixWorld).invert());
    };
  }
  dispose() {
    this.texture.value=null;
    this.probe?.geometry.dispose();this.probe?.dispose();
    this.probe=undefined;
  }
}
