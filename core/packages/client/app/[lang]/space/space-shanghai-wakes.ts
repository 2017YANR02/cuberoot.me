import { MathUtils, Matrix4, Vector3, Vector4, type InstancedMesh, type PerspectiveCamera } from 'three';
import { vesselRippleEdges } from './space-vessel-quays';

// Hull coordinates are in metres, +Z at the bow, as in ShanghaiScene.makeBoats.
// Keep one small track per actual hull, including those outside the camera.
// The shader only sees a few nearby tracks, sampled up to 36 m apart.
const slots = 4, knots = 6, reach = 180, step = 3;
const vectors = (n:number) => Array.from({length:n},()=>new Vector4());

// Return the closest surveyed working edge and its unit tangent. The wake
// shader only needs one edge per selected boat, so this stays a small CPU
// query instead of a shoreline texture or a second distance-field pass.
function nearestRippleEdge(x:number,z:number,out:Vector4) {
  let best=Infinity;
  for (const [x0,z0,x1,z1] of vesselRippleEdges) {
    const dx=x1-x0, dz=z1-z0, len2=dx*dx+dz*dz;
    const t=MathUtils.clamp(((x-x0)*dx+(z-z0)*dz)/len2,0,1);
    const px=x0+dx*t, pz=z0+dz*t, d2=(x-px)*(x-px)+(z-pz)*(z-pz);
    if (d2<best) {
      best=d2;
      const len=Math.sqrt(len2);
      out.set(px,pz,dx/len,dz/len);
    }
  }
  return Math.sqrt(best);
}

class Track {
  readonly pose = new Vector4();
  private readonly stern = new Vector4();
  private readonly history = vectors(reach/step+1);
  private gap = 0;
  scale = 0;
  speed = 0;
  travelled = 0;
  age = 0;
  score = Infinity;
  weight = 0;
  readonly shore = new Vector4();
  shoreDistance = Infinity;

  sample(world:Matrix4,dt:number) {
    const m=world.elements;
    const x=m[12], z=m[14], scale=Math.hypot(m[8],m[10]);
    if (!scale) { this.scale=0; return; }
    const hx=m[8]/scale, hz=m[10]/scale;
    const moved=Math.hypot(x-this.pose.x,z-this.pose.y);
    // A boat wraps at the end of the surveyed river. Switching from the
    // flyover to the deck can also relocate the fleet. Never join such jumps.
    const reset=!this.scale || moved>Math.max(2,dt*34) || hx*this.pose.z+hz*this.pose.w<.8;
    this.pose.set(x,z,hx,hz);
    this.scale=scale;
    this.shoreDistance=Infinity;
    this.stern.set(x-24*scale*hx,z-24*scale*hz,hx,hz);
    if (reset) {
      this.speed=this.age=this.travelled=this.gap=0;
      for (const point of this.history) point.copy(this.stern);
      return;
    }
    if (dt<=0) return;
    const v=moved/dt;
    if (v<.25) {
      this.age+=dt;
      if (this.age>=12) this.scale=0;
      return;
    }
    if (this.age>2) {
      // Releasing a stopped boat must not revive its old whitewater.
      this.speed=this.travelled=this.gap=0;
      this.history[0].copy(this.stern);
    }
    this.age=0;
    this.speed=this.speed ? this.speed+(Math.min(v,18)-this.speed)*(1-Math.exp(-dt*2.5)) : Math.min(v,18);
    // Sample by distance, not by frame count. The turning stern sweeps a
    // different line from the bow. Previously emitted wash stays on that line.
    const points=this.history;
    const first=points[0];
    const gap=Math.hypot(first.x-this.stern.x,first.y-this.stern.y);
    this.travelled=Math.min(reach,this.travelled-this.gap+gap);
    this.gap=gap;
    while (this.gap>=step) {
      const point=points.pop()!;
      point.lerpVectors(points[0],this.stern,step/this.gap);
      points.unshift(point);
      this.gap-=step;
    }
  }

  write(path:Vector4[],offset:number) {
    path[offset].copy(this.stern);
    for (let i=1;i<knots;i++) {
      const distance=this.travelled*i/(knots-1);
      if (distance<this.gap) path[offset+i].lerpVectors(this.stern,this.history[0],distance/this.gap);
      else {
        const s=(distance-this.gap)/step, j=Math.floor(s);
        path[offset+i].lerpVectors(this.history[j],this.history[Math.ceil(s)],s-j);
      }
    }
  }
}

export class HuangpuWakes {
  private readonly tracks:Track[]=[];
  private readonly selected:Track[]=[];
  private readonly matrix=new Matrix4();
  private readonly look=new Vector3();
  readonly uniforms={
    wakeCount:{value:0}, wakeWeight:{value:new Float32Array(slots)}, wakePose:{value:vectors(slots)},
    wakeState:{value:vectors(slots)}, wakeTrail:{value:vectors(slots*knots)},
    wakeShore:{value:vectors(slots)}, wakeShoreDistance:{value:new Float32Array(slots)},
  };

  constructor(private narrow:boolean) {}

  update(boats:InstancedMesh,camera:PerspectiveCamera,dt:number) {
    boats.updateWorldMatrix(true,false);
    camera.getWorldDirection(this.look);
    const eye=camera.position, {selected,uniforms}=this;
    const limit=this.narrow ? 1100 : 1750;
    selected.length=0;
    for (let i=0;i<boats.count;i++) {
      const track=this.tracks[i] ??= new Track();
      boats.getMatrixAt(i,this.matrix);
      track.sample(this.matrix.premultiply(boats.matrixWorld),dt);
      if (!track.speed || !track.scale || track.age>=12) continue;
      const dx=track.pose.x-eye.x, dz=track.pose.y-eye.z;
      const ahead=dx*this.look.x+dz*this.look.z-eye.y*this.look.y;
      if (ahead < -245) continue;
      const d2=dx*dx+dz*dz+eye.y*eye.y;
      if (d2>=limit*limit) continue;
      track.weight=(1-MathUtils.smoothstep(Math.sqrt(d2)/limit,.7,1)) *
        MathUtils.smoothstep(track.speed,.55,6.8)*MathUtils.smoothstep(track.travelled,0,3) *
        (1-MathUtils.smoothstep(track.age,4,12));
      if (track.weight<.001) continue;
      track.score=d2-.31*ahead*ahead;
      selected.push(track);
    }
    selected.sort((a,b)=>a.score-b.score);
    const count=uniforms.wakeCount.value=Math.min(selected.length,this.narrow ? 2 : slots);
    for (let i=0;i<count;i++) {
      const t=selected[i];
      // The score never uses the bank. Only query the two or four tracks
      // that actually feed both water shaders.
      t.shoreDistance=nearestRippleEdge(t.pose.x,t.pose.y,t.shore);
      uniforms.wakeWeight.value[i]=t.weight;
      uniforms.wakePose.value[i].copy(t.pose);
      uniforms.wakeState.value[i].set(t.scale,t.speed,t.age,t.travelled);
      uniforms.wakeShore.value[i].copy(t.shore);
      uniforms.wakeShoreDistance.value[i]=t.shoreDistance;
      t.write(uniforms.wakeTrail.value,i*knots);
    }
  }

  dispose() { this.tracks.length=this.selected.length=this.uniforms.wakeCount.value=0; }
}

// Adapt the film's Gaussian pressure crest and independent, world-space
// aeration to a 53 m hull. The long transverse and divergent waves use
// the two stationary phases for deep water gravity waves at speed V.
// https://farside.ph.utexas.edu/teaching/315/Waves/node86.html
// Both stages use the same hull, centreline, Kelvin phases and attenuation.
// Specialise at compile time so the vertex pass never samples foam and the
// fragment pass never calculates unneeded displacements.
const wakeSource = `
  uniform int wakeCount;
  uniform float wakeWeight[${slots}];
  uniform float wakeShoreDistance[${slots}];
  uniform vec4 wakePose[${slots}], wakeState[${slots}], wakeTrail[${slots*knots}], wakeShore[${slots}];

  #ifdef VESSEL_HEIGHT
    #define WAKE_FIELD float
  #else
    #define WAKE_FIELD vec2
  #endif
  WAKE_FIELD wakePhase(float tangent, float k0, float d, float r, vec2 h, vec2 outwards, float px) {
    float k=k0*(1.+tangent*tangent);
    if (k*px>=2.55) return WAKE_FIELD(0.);
    float kx=k0*sqrt(1.+tangent*tangent);
    float amplitude=(1.-smoothstep(.65,2.55,k*px))/max(1.,k*.68);
    float phase=kx*(r*tangent-d);
    #ifdef VESSEL_HEIGHT
      return amplitude*cos(phase);
    #else
      return -sin(phase)*(h+tangent*outwards)*(kx*amplitude);
    #endif
  }

  // Boat masks diverge within a pixel quad. Use the known footprint with
  // the 1024² normal map so both passes sample the same world-space eddies.
  float wakeBreakup(vec2 p, float clock, float px) {
    float lod=log2(max(.001,px)*4.81);
    float eddy=textureLod(normalSampler,(p+vec2(.31,-.44)*clock)*.0047,lod).g;
    return .84+.16*smoothstep(.12,.88,eddy);
  }

  // The surveyed quay returns a packet outside the Kelvin wedge as well.
  // Keep frequency independent of the throttle: multiplying the absolute
  // clock by changing speed would jump the entire pattern on every turn.
  WAKE_FIELD quayReturn(vec2 p, vec2 centre, vec4 shore, float distanceToBank,
                        float clock, float px, out float packet) {
    vec2 tangent=shore.zw;
    vec2 normal=vec2(-tangent.y,tangent.x);
    if (dot(centre-shore.xy,normal)<0.) normal=-normal;
    float bank=dot(p-shore.xy,normal), along=dot(p-centre,tangent);
    float u=along/(14.+.30*distanceToBank);
    packet=exp(-.5*u*u-max(bank,0.)/(20.+.48*distanceToBank))
      *smoothstep(-1.,4.,bank)*(1.-smoothstep(8.,96.,distanceToBank));
    if (packet<.001) return WAKE_FIELD(0.);
    float phase=bank*.66-clock*1.82+along*.04;
    float eddy=textureLod(normalSampler,(p+clock*vec2(.19,-.27))*.0091,
      log2(max(.001,px)*9.32)).r;
    float amplitude=packet*(.82+.18*smoothstep(.16,.86,eddy));
    #ifdef VESSEL_HEIGHT
      return amplitude*sin(phase);
    #else
      return (.66*normal+.04*tangent)*(amplitude*cos(phase));
    #endif
  }

  #ifdef VESSEL_HEIGHT
  float vesselHeight(vec2 position, float timeSeconds) {
    const float footprint=.5; // Near-field mesh spacing in metres
    float result=0.;
  #else
  vec3 vesselWake(vec2 position, float timeSeconds, float footprint) {
    vec3 result=vec3(0.);
    if (footprint>6.) return result;
  #endif
    for (int i=0;i<${slots};i++) {
      if (i>=wakeCount) break;
      vec4 pose=wakePose[i];
      vec2 delta=position-pose.xy;
      if (dot(delta,delta)>247.*247.) continue;
      vec4 state=wakeState[i];
      float scale=state.x, speed=state.y, age=state.z;
      float shoreDistance=wakeShoreDistance[i];
      if (shoreDistance<96.) {
        float packet;
        WAKE_FIELD ripple=quayReturn(position,pose.xy,wakeShore[i],shoreDistance,timeSeconds,footprint,packet);
        float gain=.027*scale*wakeWeight[i]*(1.-smoothstep(1.5,6.,footprint))
          *(1.-smoothstep(160.*160.,247.*247.,dot(delta,delta)));
        #ifdef VESSEL_HEIGHT
          result+=ripple*gain;
        #else
          result.xy+=ripple*gain;
        #endif
      }
      vec2 h=pose.zw;
      float tail=-dot(delta,h)-24.*scale;
      if (tail>0.) {
        // A tangent-corrected centreline through actual stern positions.
        float station=min(tail,state.w);
        float u=station*${knots-1}.0/state.w;
        int j=min(int(u),${knots-2});
        int index=i*${knots}+j;
        vec4 a=wakeTrail[index], b=wakeTrail[index+1];
        float f=u-float(j);
        vec2 centre=mix(a.xy,b.xy,f);
        h=normalize(mix(a.zw,b.zw,f));
        // Beyond the recorded distance the trail is still forming.
        tail=station+dot(centre-position,h);
        delta=position-centre;
      }
      float d=tail+53.*scale;
      float r=abs(dot(delta,vec2(-h.y,h.x)));
      if (d<0. || tail>${reach}. || r>.46*d+12.*scale) continue;
      vec2 side=vec2(-h.y,h.x);
      float lateral=dot(delta,side);
      vec2 outward=side*sign(lateral);
      float strength=wakeWeight[i]*(1.-smoothstep(121.,${reach}.,tail))
        *(1.-smoothstep(state.w-5.,state.w+2.,tail))*(1.-smoothstep(1.5,6.,footprint));
      if (strength<.001) continue;

      // Bow shoulder follows the waterline before opening into the Kelvin
      // wedge. Differentiate A exp(-q²/2) cos(1.53 q) across the crest.
      float beam=scale*(.58+1.95*(1.-exp(-.26*d/scale)));
      float spread=.35355339; // tan(asin(1/3))
      float width=.76*scale+.026*d+.22*age;
      float edge=beam+spread*d+.23*age*speed;
      float q=(r-edge)/width;
      float breakup=wakeBreakup(position,timeSeconds,footprint);
      float envelope=exp(-.5*q*q-.014*d-.55*age)*smoothstep(0.,2.5,d)*breakup;
      float crest=.22*scale*envelope;
      #ifdef VESSEL_HEIGHT
        float field=crest*cos(1.53*q);
      #else
        float slope=-crest*(q*cos(1.53*q)+1.53*sin(1.53*q));
        vec2 field=(outward+h*(spread+.507*exp(-.26*d/scale)))*(slope/width);
      #endif

      // Transverse wavelength = 2 pi V²/g. Keep the phase travelling after
      // the hull stops, and filter short divergent waves by pixel footprint.
      float reach=d+age*speed;
      float ratio=r/max(reach,1.);
      float k0=9.80665/max(speed*speed,4.);
      float root=sqrt(max(0.,1.-8.*ratio*ratio));
      float bands=smoothstep(8.,29.,d)*(1.-smoothstep(.33,.394,ratio))*exp(-.12*age-.006*d)*breakup;
      field+=bands*(.28*wakePhase(2.*ratio/(1.+root),k0,reach,r,h,outward,footprint)
        +.13*smoothstep(.08,.24,ratio)*wakePhase((1.+root)/max(.42,4.*ratio),k0,reach,r,h,outward,footprint));

      #ifdef VESSEL_HEIGHT
      result+=field*strength;
      #else
      // Two propeller streams widen, merge and lose entrained air. Sampling
      // the existing water normals in world metres keeps broken patches in
      // the water through a turn. Explicit mip levels work in divergent flow.
      float behind=max(tail,0.);
      float breadth=1.74*scale+.066*behind+.32*age;
      float lane=(r-2.17*scale)/breadth;
      float wash=exp(-.68*lane*lane-.021*behind-.38*age)*smoothstep(-.8,.75,tail);
      float foam=0.;
      if (envelope+wash>.003) {
        vec2 p=position+timeSeconds*vec2(.31,-.44);
        // One octave stack for large air pockets, one for the torn edges.
        // Let each sampler clamp its own mip, keeping fine bubbles up close.
        float lod=log2(max(.001,footprint)*13.31);
        vec2 waveA=textureLod(normalSampler,p*.013,lod).rg-.5;
        vec2 waveB=textureLod(normalSampler,(p.yx+timeSeconds*.17)*.104,lod+3.).rg-.5;
        vec2 n=waveA+.73*waveB;
        float air=smoothstep(-.095,.13,n.x+n.y);
        float coverage=mix(.12+.88*air,.53,smoothstep(.18,1.7,footprint));
        foam=(envelope+.91*wash)*coverage;
        field+=(wash+.65*envelope)*n*1.05;
      }
      result+=vec3(field,foam)*strength;
      #endif
    }
    #ifndef VESSEL_HEIGHT
    result.z=min(result.z,.72);
    #endif
    return result;
  }
  #undef WAKE_FIELD
`;

export const wakeGLSL = wakeSource;
export const wakeVertexGLSL = `#define VESSEL_HEIGHT
${wakeSource}
#undef VESSEL_HEIGHT`;
