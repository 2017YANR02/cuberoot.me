import * as THREE from 'three';

// Only the travel scene target is eligible. Water, shadows, photographs and
// native stills keep their own material response, even with a shared camera.
const active = new WeakMap<THREE.Camera, THREE.WebGLRenderTarget>();
const adaptive = new WeakSet<THREE.Camera>();
export function t5TravelTarget(camera: THREE.Camera, target: THREE.WebGLRenderTarget, enabled: boolean, normalBudget=false) {
  if (enabled) active.set(camera, target);
  else active.delete(camera);
  if (enabled && normalBudget) adaptive.add(camera);
  else adaptive.delete(camera);
}

const installed = new WeakSet<THREE.MeshStandardMaterial>();
const attribute = 't5SectionOffset';
// Offset in blade widths, peak mixing, start/end of the falloff in pixels.
// Keep the 1.25x floor unchanged. In the normal adaptive target the exposed
// edge peaks farther from the axis. Concentrate the correction there and
// let low-coverage samples retain their separation.
const floorPhase = new THREE.Vector4(.40,.27,.10,.45);
const adaptivePhase = new THREE.Vector4(.72,.145,.035,.245);
// Minimum mixing and the head-on fade. Once the projected 68 mm separation
// drops below the 41 mm half-width (front ~.80), the two profiles overlap.
// Fade the exposed-edge model out instead of sharpening the combined strip.
const floorLimits = new THREE.Vector3(-.08,.93,.99);
const adaptiveLimits = new THREE.Vector3(-.112,.83,.91);
// A blade narrower than one target pixel can miss most of the MSAA
// samples. Spread its support in screen X only, toward its exposed side.
// The last component compensates the added coverage in linear light.
const noFootprint = new THREE.Vector3();
const bladeFootprint = new THREE.Vector3(.52,-.21,.58);
const revealFootprint = new THREE.Vector3(0,0,-.03);
const minimumMix = -.135;
const brightShare = .29;

// Members.strut uses a square section. Classify both triangles of each
// long face by the short edge, the lower endpoint and the vertical span.
// Fail closed if new topology shares any vertex with a different member.
function mask(geometry: THREE.BufferGeometry, width: number) {
  const p = geometry.getAttribute('position'), index = geometry.index;
  if (!p || !index) return;
  const flags = new Uint8Array(p.count);
  const edge = (a: number, b: number) => (p.getX(a)-p.getX(b))**2 +
    (p.getY(a)-p.getY(b))**2 + (p.getZ(a)-p.getZ(b))**2;
  let n = 0;
  for (let i=0; i<index.count; i+=3) {
    const a=index.getX(i), b=index.getX(i+1), c=index.getX(i+2);
    const lo=Math.min(p.getY(a),p.getY(b),p.getY(c));
    const hi=Math.max(p.getY(a),p.getY(b),p.getY(c));
    const selected = Math.abs(lo-16.8)<.045 && hi-lo>1 && hi<120.02 &&
      Math.abs(Math.min(edge(a,b),edge(b,c),edge(a,c))-width*width)<.000004;
    if (selected) n++;
    for (const j of [a,b,c]) {
      const label=selected ? 1 : 2;
      if (flags[j] && flags[j]!==label) return;
      flags[j]=label;
    }
  }
  if (!n || n%8) return;
  for (let i=0;i<flags.length;i++) if (flags[i]!==1) flags[i]=0;
  // Each endpoint contributes four corners. The enclosing box recovers
  // the axis regardless of index order or duplicated face normals.
  type End={x:number;y:number;z:number;x0:number;x1:number;z0:number;z1:number;v:number[]};
  const ends: End[]=[];
  for (let i=0;i<flags.length;i++) if (flags[i]) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    let end=ends.find(e=>Math.abs(x-e.x)<.24 && Math.abs(z-e.z)<.24 && Math.abs(y-e.y)<.06);
    if (!end) ends.push(end={x,y,z,x0:x,x1:x,z0:z,z1:z,v:[]});
    end.x0=Math.min(x,end.x0); end.x1=Math.max(x,end.x1);
    end.z0=Math.min(z,end.z0); end.z1=Math.max(z,end.z1);
    end.v.push(i);
  }
  if (ends.length*4!==n) return;
  const offset=new Int8Array(2*p.count);
  for(const e of ends){
    const x=(e.x0+e.x1)/2,z=(e.z0+e.z1)/2,r=Math.hypot(x,z);
    if (r<1 || e.v.length<4) return;
    // Both materials reference the blade's true centerline. Project the
    // visible strip in screen space after accounting for foreshortening.
    const d=(width<.1 ? 0 : .068)/r;
    for(const i of e.v) {
      const dx=Math.round((x*(1+d)-p.getX(i))*500),dz=Math.round((z*(1+d)-p.getZ(i))*500);
      if (Math.max(Math.abs(dx),Math.abs(dz))>127 || (!dx && !dz)) return;
      offset[2*i]=dx; offset[2*i+1]=dz;
    }
  }
  return {offset,n};
}

function patch(material: THREE.MeshStandardMaterial, delta: THREE.Vector3, blade: boolean) {
  if (installed.has(material)) return;
  installed.add(material);
  const before=material.onBeforeRender, compile=material.onBeforeCompile;
  const key=material.customProgramCacheKey(), size={value:new THREE.Vector2()};
  const phase={value:floorPhase}, limits={value:floorLimits}, footprint={value:noFootprint};
  material.onBeforeRender=function(renderer,scene,camera,geometry,object,group) {
    before.call(this,renderer,scene,camera,geometry,object,group);
    const target=active.get(camera);
    if(target && target===renderer.getRenderTarget()) {
      size.value.set(target.width,target.height);
      const normalBudget=adaptive.has(camera);
      phase.value=normalBudget ? adaptivePhase : floorPhase;
      limits.value=normalBudget ? adaptiveLimits : floorLimits;
      footprint.value=normalBudget ? (blade ? bladeFootprint : revealFootprint) : noFootprint;
    } else size.value.set(0,0);
  };
  material.onBeforeCompile=(shader, renderer)=>{
    compile.call(material, shader, renderer);
    shader.uniforms.t5Size=size;
    shader.uniforms.t5Phase=phase;
    shader.uniforms.t5Limits=limits;
    shader.uniforms.t5Footprint=footprint;
    shader.uniforms.t5Delta={value:delta};
    shader.vertexShader='attribute vec2 t5SectionOffset; uniform vec2 t5Size; uniform vec4 t5Phase; uniform vec3 t5Limits; uniform vec3 t5Footprint; varying vec2 vT5Pair;\n'+
      shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
        vT5Pair=vec2(0.);
        if (t5Size.y>0. && dot(t5SectionOffset,t5SectionOffset)>.5 && gl_Position.w>0.) {
          // Width across flats in the internal target, including camera zoom.
          float px=.041*t5Size.y*projectionMatrix[1][1]/gl_Position.w;
          vec2 radial=(modelMatrix*vec4(position.x,0.,position.z,0.)).xz;
          vec2 toward=cameraPosition.xz-(modelMatrix*vec4(position,1.)).xz;
          float front=dot(normalize(radial),normalize(toward));
          vec4 dc=projectionMatrix*(modelViewMatrix*vec4(.002*t5SectionOffset.x,0.,.002*t5SectionOffset.y,0.));
          // The reveal hides the inner part. Resolve the exposed side once
          // per vertex. Head-on views fade out before its sign can change.
          float side=sign(radial.x*toward.y-radial.y*toward.x);
          float axisX=.5*t5Size.x*(gl_Position.x/gl_Position.w-(gl_Position.x+dc.x)/(gl_Position.w+dc.w));
          vT5Pair.y=axisX-t5Phase.x*px*side;
          vT5Pair.x=smoothstep(.25,.47,front)*(1.-smoothstep(t5Limits.y,t5Limits.z,front))*
             smoothstep(.92,.98,abs(viewMatrix[1][1]))*
             smoothstep(.26,.48,px)*(1.-smoothstep(.70,1.25,px));
          if(t5Footprint.x>0.) {
            gl_Position.x+=2.*gl_Position.w*(axisX-t5Footprint.y*px*side)*vT5Pair.x*t5Footprint.x/t5Size.x;
          }
        }`);
    shader.fragmentShader='uniform vec3 t5Delta; uniform vec4 t5Phase; uniform vec3 t5Limits; uniform vec3 t5Footprint; varying vec2 vT5Pair;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',
        `#include <color_fragment>
        // Bound the darker reveal before applying the coverage correction.
        float amount=mix(t5Phase.y,t5Limits.x,
          smoothstep(t5Phase.z,t5Phase.w,abs(fract(vT5Pair.y+.5)-.5)));
        float adjust=max(${minimumMix}-amount,t5Footprint.z);
        diffuseColor.rgb+=t5Delta*(vT5Pair.x*amount+vT5Pair.x*adjust);`);
  };
  material.customProgramCacheKey=()=>key+'-t5-paired-phase-v6';
  material.needsUpdate=true;
}

type Slots=Map<string,{mesh:THREE.Mesh;far:THREE.BufferGeometry}>;
export function prepareT5Pairs(slots: Slots, incoming: Map<string,THREE.BufferGeometry>) {
  const find=(name:string,width:number)=>{
    const suffix='/authored/pudong/bankE10/Crystal Plaza T5 '+name;
    const id=Array.from(slots.keys()).find(s=>s.endsWith(suffix));
    if (!id) return;
    const {mesh,far}=slots.get(id)!, geometry=incoming.get(id), material=mesh.material;
    if (!geometry || !far.getAttribute('position') || mesh.userData.spaceId!==id ||
        !(material instanceof THREE.MeshStandardMaterial) || material.transparent ||
        material.userData.spaceMaterialId!==id ||
        material.userData.spaceShaderKey!=='shanghai-illumination-uniform-v1') return;
    const data=mask(geometry,width);
    if (data) return {geometry,far,material,...data};
  };
  const a=find('Anodised fins',.082), b=find('Window reveals',.16);
  if (!a || !b || a.n!==b.n || a.material===b.material) return;
  const base=(m:THREE.MeshStandardMaterial)=>new THREE.Vector3(m.color.r,m.color.g,m.color.b);
  const mean=base(b.material).lerp(base(a.material),brightShare);
  // A later finish change must not permit negative linear reflectance.
  for(const part of [a,b]) {
    if(base(part.material).lerp(mean,minimumMix).toArray().some(v=>v<0)) return;
  }
  for(const {far,geometry,material,offset} of [a,b]) {
    if (!far.hasAttribute(attribute)) {
      const zero=new Int8Array(2*far.getAttribute('position').count);
      far.setAttribute(attribute,new THREE.BufferAttribute(zero,2));
    }
    geometry.setAttribute(attribute,new THREE.BufferAttribute(offset,2));
    patch(material,mean.clone().sub(base(material)),material===a.material);
  }
}
