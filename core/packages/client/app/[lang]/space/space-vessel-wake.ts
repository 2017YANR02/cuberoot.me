import { MathUtils, Vector4, type ShaderMaterial } from 'three';
import { vesselSpecs, type VesselKind } from './vessels/specs';
import { vesselRippleEdges } from './space-vessel-quays';

/** World metres and Group.rotation.y. Positive speed (m/s) is local -Z.
 * A signed throttle in [-1, 1] drives the screws independently of headway. */
export type VesselWakeState = {
  kind: VesselKind;
  length: number;
  beam: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  throttle: number;
};

const vectors = (size: number) => Array.from({ length: size }, () => new Vector4());

function nearestRippleEdge(x:number,z:number,out:Vector4) {
  let best=Infinity;
  for (const [x0,z0,x1,z1] of vesselRippleEdges) {
    const dx=x1-x0, dz=z1-z0, len2=dx*dx+dz*dz;
    const t=MathUtils.clamp(((x-x0)*dx+(z-z0)*dz)/len2,0,1);
    const px=x0+dx*t, pz=z0+dz*t, d2=(x-px)*(x-px)+(z-pz)*(z-pz);
    if (d2<best) {
      best=d2;
      const length=Math.sqrt(len2);
      out.set(px,pz,dx/length,dz/length);
    }
  }
  return Math.sqrt(best);
}

/** Keep the moving stern in world coordinates. Compress old straight runs
 * first, retaining bends and changes of engine order even at low frame rates.
 * Both shader passes consume the same samples on the surveyed water mesh. */
export class VesselWake {
  private readonly hull = new Vector4(); // half length, half beam, screw offset, cruise speed
  private readonly pose = new Vector4(); // centre, bow direction
  private readonly drive = new Vector4(); // headway, screw thrust, clock, lifetime
  private readonly roll = { value: 0 };
  private readonly bounds = new Vector4();
  private readonly shore = new Vector4();
  private readonly shoreDistance = { value: Infinity };
  private readonly track: Vector4[]; // stern xz, age, signed speed at release
  private readonly flow: Vector4[]; // tangent xz, screw thrust at release, distance along track
  private readonly count = { value: 0 };
  private kind?: VesselKind;

  constructor(private readonly material: ShaderMaterial, narrow: boolean) {
    this.track = vectors(narrow ? 9 : 16);
    this.flow = vectors(this.track.length);
    Object.assign(material.uniforms, {
      pilotHull: { value: this.hull }, pilotPose: { value: this.pose },
      pilotDrive: { value: this.drive }, pilotBounds: { value: this.bounds }, pilotRoll: this.roll,
      pilotTrack: { value: this.track }, pilotFlow: { value: this.flow }, pilotCount: this.count,
      pilotShore: { value: this.shore }, pilotShoreDistance: this.shoreDistance,
    });
  }

  private insert() {
    const { track, flow, count } = this;
    let slot = count.value;
    if (slot === track.length) {
      let best = Infinity;
      // Deviation from the interpolated position at the same time. A small
      // time penalty keeps the tail sampled even on a perfectly straight run.
      for (let i = 1; i < track.length - 1; i++) {
        const a = track[i - 1], b = track[i], c = track[i + 1];
        const t = (b.z - a.z) / Math.max(.001, c.z - a.z);
        const dx = b.x - MathUtils.lerp(a.x, c.x, t), dz = b.y - MathUtils.lerp(a.y, c.y, t);
        const dv = b.w - MathUtils.lerp(a.w, c.w, t);
        const rpm = flow[i].z - MathUtils.lerp(flow[i - 1].z, flow[i + 1].z, t);
        const error = dx * dx + dz * dz + dv * dv + 6 * rpm * rpm + .24 * (b.z - a.z) * (c.z - b.z);
        if (error < best) { best = error; slot = i; }
      }
    } else count.value++;
    for (let i = slot; i > 0; --i) {
      track[i].copy(track[i - 1]);
      flow[i].copy(flow[i - 1]);
    }
  }

  update(dt: number, state: VesselWakeState | null) {
    const { pose, drive, hull, track, flow, count, bounds } = this;
    if (!state && !this.kind) return;
    dt = MathUtils.clamp(Number.isFinite(dt) ? dt : 0, 0, .25);
    if (state) {
      const hx = -Math.sin(state.yaw), hz = -Math.cos(state.yaw);
      if (this.kind && (this.kind !== state.kind || hx * pose.z + hz * pose.w < .75 ||
          Math.hypot(state.x - pose.x, state.z - pose.y) > Math.max(3, dt * 32))) this.reset();
      if (!this.kind) {
        if (Math.abs(state.speed) < .04 && Math.abs(state.throttle) < .004) return;
        this.kind = state.kind;
        const twin = this.kind === 'star';
        hull.set(state.length / 2, state.beam / 2, twin ? 2.75 : 0, vesselSpecs[this.kind].ahead);
        drive.set(state.speed, 0, 0, twin ? 28 : 42);
        this.roll.value = 0;
        // Keep ordinary sightseeing on the original water program. Switch
        // variants only on departure and after the last wake has vanished.
        this.material.defines.PILOT_TRACK = track.length;
        this.material.needsUpdate = true;
      }
      pose.set(state.x, state.z, hx, hz);
      this.shoreDistance.value=nearestRippleEdge(state.x,state.z,this.shore);
    }
    if (dt <= 0 && count.value) return;
    dt = Math.max(0, dt);
    drive.x = state?.speed ?? MathUtils.damp(drive.x, 0, 1.6, dt);
    drive.y = MathUtils.damp(drive.y, MathUtils.clamp(state?.throttle ?? 0, -1, 1), 2.3, dt);
    drive.z += dt;
    // Integrate the instantaneous boil rate. Multiplying elapsed time by
    // current rpm would jump the wave phase at every change of engine order.
    this.roll.value = (this.roll.value + dt * (2.52 + Math.sqrt(Math.abs(drive.y)))) % (2 * Math.PI);
    for (let i = 0; i < count.value; i++) track[i].z += dt;
    // Keep one sample beyond the fading edge so the segment ends smoothly.
    while (count.value > 1 && track[count.value - 2].z > drive.w) count.value--;
    const localWake = Math.abs(drive.x) >= .04 || Math.abs(drive.y) >= .004;
    const engineOnly = !!state && Math.abs(drive.x)<.04 && Math.abs(drive.y)>=.004;
    if (state && (localWake || Math.abs(state.throttle) >= .004)) {
      const x = pose.x - pose.z * hull.x, z = pose.y - pose.w * hull.x;
      // A stationary screw has a local jet but no new path. Create one sample
      // for the prop wash, then let it age out. Refreshing that sample every
      // frame made a stopped vessel leave an immortal wake under a dock.
      const moved = Math.hypot(x - track[0].x, z - track[0].y) > .001;
      const release = !count.value || moved;
      if (release) {
        if (count.value < 2 || track[0].z > .3 || track[1].z >= .19) this.insert();
        track[0].set(x, z, 0, drive.x);
        flow[0].z = drive.y;
      }
    } else if ((!localWake && !engineOnly && count.value < 2) || (!engineOnly && track[0].z >= drive.w)) {
      this.reset();
      return;
    }
    let distance = 0;
    bounds.set(Infinity, Infinity, -Infinity, -Infinity);
    for (let i = 0; i < count.value; ++i) {
      const p = track[i], before = track[Math.max(i - 1, 0)], after = track[Math.min(i + 1, count.value - 1)];
      distance += Math.hypot(before.x - p.x, before.y - p.y);
      const dx = before.x - after.x, dz = before.y - after.y, norm = Math.hypot(dx, dz);
      flow[i].set(norm > .01 ? dx / norm : pose.z, norm > .01 ? dz / norm : pose.w, flow[i].z, distance);
      // As the hull stops, released waves can travel farther than the track.
      const radius = 2 * hull.y + .47 * Math.max(distance, p.z * Math.abs(p.w)) + .24 * p.z + 3;
      bounds.x = Math.min(bounds.x, p.x - radius);
      bounds.y = Math.min(bounds.y, p.y - radius);
      bounds.z = Math.max(bounds.z, p.x + radius);
      bounds.w = Math.max(bounds.w, p.y + radius);
    }
  }

  reset() {
    if (!this.kind) return;
    this.kind = undefined;
    this.count.value = 0;
    this.bounds.set(Infinity,Infinity,-Infinity,-Infinity);
    this.drive.set(0,0,0,0);
    this.shoreDistance.value=Infinity;
    delete this.material.defines.PILOT_TRACK;
    this.material.needsUpdate = true;
  }
}

// Use the river's wakePhase for both stationary branches of the Kelvin wake.
// The near grid samples height, and the optical pass uses its signed gradient.
// No second water plane, additive sprites or separate night palette.
export const vesselWakeGLSL = /* glsl */ `
#ifdef PILOT_TRACK
uniform int pilotCount;
uniform float pilotRoll;
uniform float pilotShoreDistance;
uniform vec4 pilotPose, pilotHull, pilotDrive, pilotBounds, pilotShore;
uniform vec4 pilotTrack[PILOT_TRACK], pilotFlow[PILOT_TRACK];
const float pilotSpread=.35355339;
#ifdef PILOT_HEIGHT
  #define PILOT_FIELD float
#else
  #define PILOT_FIELD vec2
#endif

PILOT_FIELD pilotRidge(float q, float width, float envelope, vec2 axis) {
  #ifdef PILOT_HEIGHT
    return envelope*cos(1.56*q);
  #else
    return -envelope*(q*cos(1.56*q)+1.56*sin(1.56*q))*axis/width;
  #endif
}

void pilotBands(float d, float r, float speed, vec2 h, vec2 side, float px,
                float gain, inout PILOT_FIELD field, inout float froth) {
  float ratio=r/max(1.,d);
  if (ratio>.398 || speed<1.) return;
  float root=sqrt(max(0.,1.-8.*ratio*ratio)), k=9.80665/(speed*speed);
  float window=smoothstep(3.,12.,d)*(1.-smoothstep(.33,.398,ratio));
  float breakup=.86+.14*smoothstep(.14,.88,texture2D(normalSampler,
    (pilotPose.xy+h*d+vec2(.31,-.44)*pilotDrive.z)*.0041).b);
  window*=breakup;
  PILOT_FIELD bands=window*(.23*wakePhase(2.*ratio/(1.+root),k,d,r,h,side,px)
    +.155*smoothstep(.095,.24,ratio)*wakePhase((1.+root)/max(.42,4.*ratio),k,d,r,h,side,px));
  field+=gain*bands;
  #ifndef PILOT_HEIGHT
    // Only the steep outward faces break. Use the filtered slope so
    // unresolved divergent wavelets cannot flicker into white stripes.
    froth=max(froth,.34*gain*smoothstep(.032,.164,-dot(bands,side)));
  #endif
}

#ifdef PILOT_HEIGHT
float pilotHeight(vec2 p) {
  const float px=.5;
#else
vec3 pilotWake(vec2 p, float px) {
  if (px>6.) return vec3(0.);
#endif
  float halfL=pilotHull.x, beam=pilotHull.y, screws=pilotHull.z, cruise=pilotHull.w;
  vec2 bow=pilotPose.zw, across=vec2(-bow.y,bow.x), relative=p-pilotPose.xy;
  float axial=dot(relative,bow), lateral=dot(relative,across), r=abs(lateral);
  float speed=abs(pilotDrive.x), thrust=abs(pilotDrive.y), clock=pilotDrive.z;
  float rpm=sqrt(thrust);
  float power=smoothstep(.12,cruise,speed)*(.84+.31*smoothstep(cruise,cruise*2.,speed));
  float sense=pilotDrive.x<0.?-1.:1.;
  vec2 h=bow*sense, outward=across*sign(lateral);
  bool twin=screws>0.;
  float overhang=sense>0.?(twin?1.52:2.35):(twin?2.03:3.13);
  float d=halfL-axial*sense-overhang, stern=-axial-halfL;
  PILOT_FIELD field=PILOT_FIELD(0.);
  float froth=0., churn=0.;

  // The moving pressure shoulder follows the entry at the waterline. A
  // transom pushing astern starts broad. The outer wave fans off separately.
  if (power>.001 && d>-.9 && d<2.6*halfL && r<beam*1.8+.46*d) {
    // Cubic fits of hullX(kind,z,0) from vessels/hull-lines. The first
    // contact is inboard of the overhang on both ships. Keep this profile
    // analytic so the water program needs no hull geometry or extra texture.
    float entry=sense>0.?(twin?15.6:41.5):(twin?6.:52.7);
    float startBeam=sense>0.?(twin?.13:.185):4.65;
    float rise=(twin?.94:1.)*beam-startBeam;
    float a=sense>0. && !twin?1.3:3.;
    float u=clamp(d/entry,0.,1.);
    float edge=startBeam+rise*u*(a+u*(3.-2.*a+(a-2.)*u));
    float derivative=rise*(a+u*(6.-4.*a+3.*(a-2.)*u))/entry;
    float width=.42+.065*beam+.018*max(d,0.);
    float q=(r-edge-.32*width)/width;
    float start=smoothstep(-.9,.94,d)*power;
    float shoulder=start*exp(-.5*q*q-max(0.,d-entry*.58)/(.24*halfL));
    field+=pilotRidge(q,width,.295*shoulder,outward+h*derivative);
    float release=1.-exp(-max(d,0.)/(beam*.84));
    width=.74+.036*beam+.024*d;
    q=(r-beam*.71*release-pilotSpread*d)/width;
    float gain=start*(1.-smoothstep(1.66*halfL,2.6*halfL,d))*exp(-d/(1.42*halfL));
    float crest=gain*exp(-.5*q*q);
    field+=pilotRidge(q,width,.205*crest,outward+h*(pilotSpread+.845*(1.-release)));
    froth=max(.91*shoulder,.64*crest);
    churn=shoulder+.41*crest;
    pilotBands(d,r,speed,h,outward,px,gain,field,froth);
  }

  // Stern centreline in world metres. Only the small rectangle enclosing
  // this track visits the knots. The nearest segment also handles U-turns.
  if (pilotCount>1 && all(greaterThanEqual(p,pilotBounds.xy)) && all(lessThanEqual(p,pilotBounds.zw))) {
    int knot=0;
    float best=1.e12, fraction=0.;
    for (int i=1; i<PILOT_TRACK; ++i) {
      if (i>=pilotCount) break;
      vec2 a=pilotTrack[i-1].xy, run=pilotTrack[i].xy-a;
      float f=clamp(dot(p-a,run)/max(.00001,dot(run,run)),0.,1.);
      vec2 offset=p-a-f*run;
      float dist2=dot(offset,offset);
      if (dist2<best) { knot=i-1; best=dist2; fraction=f; }
    }
    vec4 sampleAt=mix(pilotTrack[knot],pilotTrack[knot+1],fraction);
    vec4 motion=mix(pilotFlow[knot],pilotFlow[knot+1],fraction);
    vec2 tangent=motion.xy*inversesqrt(max(.0001,dot(motion.xy,motion.xy)));
    vec2 delta=p-sampleAt.xy;
    float age=sampleAt.z, runSpeed=abs(sampleAt.w);
    float distanceAft=motion.w-dot(delta,tangent);
    float pathLength=pilotFlow[pilotCount-1].w;
    float span=smoothstep(.1,.46*beam,pathLength)
      *(1.-smoothstep(pathLength-.68*beam,pathLength+1.25*beam,distanceAft));
    float releaseWidth=1.+min(beam,.84*pilotTrack[0].z);
    span*=smoothstep(-releaseWidth,releaseWidth,distanceAft)*(1.-smoothstep(.57*pilotDrive.w,pilotDrive.w,age));
    float tail=max(0.,distanceAft);
    vec2 normal=vec2(-tangent.y,tangent.x);
    float crossLine=dot(delta,normal), radius=abs(crossLine);
    normal*=sign(crossLine);
    // A released crest continues to move when propulsion is cut. Decay
    // using the release time and speed, independently of the new gear.
    float station=max(tail,age*runSpeed);
    float extent=2.*beam+.47*station+.24*age;
    if (span>.001 && radius<extent) {
      span*=1.-smoothstep(.83*extent,extent,radius);
      float energy=smoothstep(.18,cruise,runSpeed)*span;
      float width=.68+.046*beam+.024*station+.062*age;
      float q=(radius-.67*beam-pilotSpread*station)/width;
      float crest=energy*exp(-.5*q*q-.092*age);
      field+=pilotRidge(q,width,.17*crest,normal+tangent*pilotSpread);
      froth=max(froth,.49*crest);
      pilotBands(station,radius,runSpeed,tangent,normal,px,energy*exp(-.068*age),field,froth);
      #ifndef PILOT_HEIGHT
        // The twin streams meet downstream. The bulk carrier has a single
        // deeper propeller with a wider, slower-decaying aerated core.
        float jetWidth=.22*beam+.047*tail+.26*age;
        float lane=(radius-screws)/jetWidth;
        float load=.77*sqrt(abs(motion.z))+.23*smoothstep(0.,cruise,runSpeed);
        float wash=span*load*exp(-.82*lane*lane-3.12*age/pilotDrive.w);
        float eddy=sin(.72*tail-1.73*clock+crossLine*.56)*exp(-.21*age);
        froth=max(froth,wash*(.88+.12*eddy));
        churn=max(churn,wash*(1.13+.37*eddy));
      #endif
    }
  }

  // Return a subdued, bank-parallel packet when the vessel is working close
  // to a surveyed quay. It shares the pilot clock with the propeller wash,
  // so the reflected pattern remains phase-stable during a turn or stop.
  if (pilotShoreDistance<96.) {
    vec2 tangent=normalize(pilotShore.zw);
    vec2 bankNormal=vec2(-tangent.y,tangent.x);
    if (dot(pilotPose.xy-pilotShore.xy,bankNormal)<0.) bankNormal=-bankNormal;
    vec2 fromBank=p-pilotShore.xy;
    float bank=dot(fromBank,bankNormal);
    float along=dot(fromBank,tangent)-dot(pilotPose.xy-pilotShore.xy,tangent);
    float packet=exp(-.5*pow(along/(16.+.27*pilotShoreDistance),2.))
      *exp(-max(bank,0.)/(22.+.46*pilotShoreDistance))
      *smoothstep(-1.,4.,bank)*(1.-smoothstep(8.,96.,pilotShoreDistance));
    float phase=bank*(.59+.017*speed)-clock*(.27+.017*speed)+along*.036;
    float packetBreakup=.84+.16*smoothstep(.12,.86,texture2D(normalSampler,
      (p+vec2(.17,-.29)*clock)*.0087).r);
    float crest=.0068*min(halfL,40.)*packet*packetBreakup*sin(phase);
    #ifdef PILOT_HEIGHT
      field+=crest;
    #else
      field+=bankNormal*(crest*(.59+.017*speed));
      froth=max(froth,.04*packet*smoothstep(1.,5.8,speed));
    #endif
  }

  // The screws start boiling the water before the hull gathers way.
  // During a crash stop the reversed jets spill out around the quarters.
  if (rpm>.01 && abs(stern)<3.1*beam && r<2.*beam) {
    float direction=pilotDrive.y<0.?-1.:1.;
    float jet=direction*stern;
    float exitRadius=direction<0.?mix(screws,1.07*beam,smoothstep(-.36*beam,.75*beam,jet)):screws;
    float lane=(r-exitRadius)/(.19*beam+.074*max(jet,0.));
    float wash=rpm*exp(-.71*lane*lane)*smoothstep(-.48*beam,0.,jet)
      *(1.-smoothstep(.21*beam,(.51+2.56*rpm/(1.+2.*power))*beam,jet));
    float k=twin?1.81:.94;
    float roll=jet*k-.47*cos(2.*lane)-pilotRoll;
    #ifdef PILOT_HEIGHT
      field+=.082*wash*cos(roll);
    #else
      field+=.082*k*wash*sin(roll)*direction*bow;
      churn=max(churn,1.42*wash);
      froth=max(froth,wash*(.88+.12*cos(roll)));
    #endif
  }
  #ifdef PILOT_HEIGHT
    return field;
  #else
    if (froth+churn>.002) {
      // Sample the river's normal mip chain in world coordinates. Pockets
      // of air stay behind as the wheel turns. Preserve mean coverage far out.
      float lod=log2(max(px,.001)*12.29);
      vec2 uv=p+vec2(.31,-.44)*clock;
      vec2 swell=textureLod(normalSampler,uv*.012,lod).rg-.5;
      vec2 tears=textureLod(normalSampler,(uv.yx+swell*1.73+.24*clock)*.084,lod+2.81).rg-.5;
      vec2 bubbles=textureLod(normalSampler,(uv+tears*.39)*.287,lod+4.58).rg-.5;
      vec2 air=swell+.86*tears+.47*bubbles;
      float patches=smoothstep(-.11,.14,air.x+air.y+.105*froth-.055);
      froth*=mix(.135+.92*patches,.545,smoothstep(.16,1.55,px));
      field+=air*churn;
    }
    return vec3(field,min(froth,.72))*(1.-smoothstep(1.5,6.,px));
  #endif
}
#undef PILOT_FIELD
#endif
`;

export const vesselWakeVertexGLSL = `#define PILOT_HEIGHT
${vesselWakeGLSL}
#undef PILOT_HEIGHT`;
