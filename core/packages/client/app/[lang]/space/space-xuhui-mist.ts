import * as THREE from 'three';
import type { Weather } from './space-state';
import { clamp, fountain, nozzleRing, plaza, world3 } from './space-xuhui-survey';

// The dry plaza is open to pedestrians. The low drifting spray expands from
// the paving, clears at eye level, and yields to rain and winter weather.
// All six rows are one transparent batch with no texture or depth capture.
const vertex = /* glsl */ `
attribute vec4 outlet;
attribute vec2 pulse;
uniform float seconds, breeze, strength;
varying vec2 q;
varying vec3 grain;
varying float opacity;
void main(){
  q=uv*2.-1.;
  float seed=outlet.z;
  float t=seconds*(.354+outlet.w*.118)+pulse.x;
  float age=fract(t);
  float wave=.69+.31*sin(seconds*.79-seed);
  float jet=1.-exp(-age*3.4);
  float r=age*(.58+1.07*pulse.y);
  vec3 point=vec3(outlet.x,.017,outlet.y);
  float a=seed+6.28319*pulse.y+floor(t)*2.4;
  point.xz+=vec2(cos(a),sin(a))*r+vec2(.88,-.31)*age*(.57+1.8*breeze);
  point.y+=wave*(.288+.94*pulse.y)*jet-age*age*.23;
  vec4 v=modelViewMatrix*vec4(point,1.);
  float d=-v.z;
  float size=(.045+1.389*age)*(.654+.63*outlet.w);
  vec3 offset=vec3(q*vec2(size,.057+size*.621),0.);
  float lift=dot(vec3(modelViewMatrix[1].xyz),offset);
  v.xyz+=offset;
  grain=vec3(q*1.2+vec2(a,-age*1.7),age);
  opacity=strength*wave*(.54+.46*pulse.y)*smoothstep(.4,2.7,d)
    *smoothstep(0.,.089,age)*(1.-smoothstep(.41,1.,age))
    *smoothstep(-.025,.092,point.y+lift);
  gl_Position=projectionMatrix*v;
}
`;
const fragment = /* glsl */ `
uniform float daylight;
varying vec2 q;
varying vec3 grain;
varying float opacity;
float rand(vec2 x){
  vec3 p=fract(x.xyx*vec3(.1435,.1181,.1129));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float noise(vec2 x){
  vec2 i=floor(x),f=fract(x);
  f=f*f*(3.-2.*f);
  return mix(mix(rand(i),rand(i+vec2(1.,0.)),f.x),
    mix(rand(i+vec2(0.,1.)),rand(i+1.),f.x),f.y);
}
void main(){
  float fade=max(0.,1.-dot(q,q))*opacity;
  if(fade<.004) discard;
  float curl=noise(grain.xy*2.5);
  float cloud=noise(grain.xy*6.2+vec2(curl,grain.z));
  float wisps=noise(grain.xy*13.4+cloud*1.8);
  float alpha=fade*(.016+.86*curl+.76*cloud+.462*wisps);
  gl_FragColor=vec4(mix(vec3(.151,.11,.083),vec3(1.03,1.08,1.109),daylight),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const center=new THREE.Vector3(...world3(fountain.x,plaza+.046,fountain.z));
function plume(narrow:boolean) {
  const outlets:number[]=[],pulses:number[]=[];
  const samples=narrow?4:7;
  for(let j=0;j<fountain.rows;j++){
    const {nozzles}=nozzleRing(j);
    for(const {x,z,angle} of nozzles) {
      const [px,,pz]=world3(x,plaza,z);
      const a=angle+j*.9361;
      for(let i=0;i<samples;i++){
        outlets.push(px-center.x,pz-center.z,a,.5+.5*Math.sin(67.72*a));
        pulses.push(i/samples+.5*Math.sin(a*113.479),.5+.5*Math.cos(i*12.938+a*114.56));
      }
    }
  }
  const base=new THREE.PlaneGeometry(2,2);
  const g=new THREE.InstancedBufferGeometry();
  g.index=base.index;
  g.setAttribute('position',base.attributes.position);
  g.setAttribute('uv',base.attributes.uv);
  g.setAttribute('outlet',new THREE.InstancedBufferAttribute(new Float32Array(outlets),4));
  g.setAttribute('pulse',new THREE.InstancedBufferAttribute(new Float32Array(pulses),2));
  g.instanceCount=outlets.length/4;
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.58,0),18.6);
  const m=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{seconds:{value:0},breeze:{value:0},strength:{value:0},daylight:{value:1}},
    vertexShader:vertex,fragmentShader:fragment,
  });
  const mesh=new THREE.Mesh(g,m);
  mesh.name='TANK plaza mist';
  mesh.raycast=()=>{};
  mesh.position.copy(center);
  return mesh;
}

export class PlazaMist {
  private mesh?:ReturnType<typeof plume>;
  private enabled=true;
  private night=0;
  constructor(private root:THREE.Group,private narrow:boolean){}
  weather(weather:Weather,night:number) {
    this.night=night;
    this.enabled=['sunny','cloudy','overcast','rainbow'].includes(weather);
  }
  update(eye:THREE.Vector3,seconds:number,breeze:number){
    const range=this.narrow?85:127;
    const distance=eye.distanceToSquared(center);
    if(!this.enabled||distance>range*range){
      if(this.mesh)this.mesh.visible=false;
      return;
    }
    if(!this.mesh){
      this.mesh=plume(this.narrow);
      this.root.add(this.mesh);
    }
    this.mesh.visible=true;
    const u=this.mesh.material.uniforms;
    u.seconds.value=seconds;
    u.breeze.value=breeze;
    u.strength.value=clamp((range-Math.sqrt(distance))/28)*(this.narrow?.178:.103);
    u.daylight.value=1-this.night;
  }
}
