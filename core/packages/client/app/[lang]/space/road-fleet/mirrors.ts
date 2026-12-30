import * as THREE from 'three';
import type { BundJourney } from '../space-bund-journey';
import { bands, bins, projectGlass } from '../space-shanghai-glass-rays';
import { edges, skylineShader } from '../space-shanghai-reflections';
import { isShanghaiWalkway, shanghaiRoadWidth } from '../space-shanghai-streets';
import { puddleGLSL } from '../space-weather-conditions';
import type { FleetModel } from './kit';

type Terrain = NonNullable<BundJourney['terrain']>;
type View = 'left' | 'centre' | 'right';
const span = 80, maxTraffic = 4;
const splitAt = -.389, wideCentre = (splitAt-1)/2;
const wideAim = 1.6, wideHalf = .44, widePitch = -.6, wideTilt = .66;
const near = .25;

// As on the motorcycle, anchor the coverage map to world metres. Cache the
// vector paths separately so a new crop does not walk the whole street graph.
function district(terrain: Terrain, x: number, z: number) {
  const water: Path2D[] = [], streets: { line: Path2D; width: number; marked: boolean }[] = [];
  const buildings: Terrain['polygons'] = [];
  const path = (points: [number,number][], line = new Path2D()) => {
    line.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) line.lineTo(...points[i]);
    return line;
  };
  const nearby = ([u,v]: [number,number]) => Math.abs(u-x) < 240 && Math.abs(v-z) < 240;
  for (const area of terrain.polygons) {
    if (area.kind==='building' && area.points.length) {
      const [u,v] = area.points[0];
      if ((u-x)**2+(v-z)**2 < Math.min(1850,410+9*(area.height ?? 0))**2) buildings.push(area);
      continue;
    }
    if (area.kind !== 'water' || !area.points.some(nearby)) continue;
    const ring = path(area.points);
    for (const hole of area.holes ?? []) if (hole.length) path(hole, ring);
    water.push(ring);
  }
  for (const road of terrain.roads) {
    if (isShanghaiWalkway(road) || !road.points.some(nearby)) continue;
    streets.push({ line:path(road.points), width:shanghaiRoadWidth(road), marked:(road.lanes ?? 1)>1 });
  }
  function draw(ctx: CanvasRenderingContext2D, centre: THREE.Vector2) {
    const scale = ctx.canvas.width / span;
    ctx.setTransform(scale,0,0,scale,scale*(span/2-centre.x),scale*(span/2-centre.y));
    ctx.clearRect(centre.x-span/2, centre.y-span/2, span, span);
    // R = traffic surface, G = paint, B = river. Cut streets through the
    // water last so bridge decks stay visible.
    ctx.fillStyle = '#0000ff';
    for (const ring of water) ctx.fill(ring,'evenodd');
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const inset of [0,.32]) {
      ctx.strokeStyle = inset ? '#ff0000' : '#ffff00';
      for (const road of streets) {
        ctx.lineWidth = Math.max(.1,road.width-inset);
        ctx.stroke(road.line);
      }
    }
    ctx.lineWidth = .16;
    ctx.strokeStyle = '#ffff00';
    ctx.setLineDash([3,6]);
    for (const road of streets) if (road.marked) ctx.stroke(road.line);
    ctx.setLineDash([]);
  }
  return { draw, walls:edges(buildings,'vehicle') };
}

// Test a conservative vehicle footprint against the same angular limits as
// the shader. Only the lower, downward-looking 6R pane sees the wide sector.
function aperture(aim: number, half: number, low: number, high: number) {
  const left = Math.tan(aim-half), right = Math.tan(aim+half);
  const leftPad = Math.hypot(1,left), rightPad = Math.hypot(1,right);
  const bottom = Math.tan(low), top = Math.tan(high);
  return ({x,y,z}: THREE.Vector3, radius: number, range: number) =>
    x>=left*z-leftPad*radius && x<=right*z+rightPad*radius &&
    y+1.6>=bottom*(range+radius) && y<=top*(top<0 ? Math.max(0,range-radius) : range+radius);
}

// ShanghaiTraffic packs the new positions after the driving update. Read
// that buffer once at the first visible lens, then choose up to four cars
// per lens. A queue outside one lens must not displace a car inside it.
function followers(root: THREE.Group) {
  let scene: THREE.Object3D = root;
  while (scene.parent) scene = scene.parent;
  const traffic = scene.getObjectByName('Shanghai road traffic');
  const body = traffic?.children.find((m): m is THREE.InstancedMesh => m instanceof THREE.InstancedMesh && !!m.instanceColor);
  const light = traffic?.children.find(m => m instanceof THREE.InstancedMesh && m.material instanceof THREE.ShaderMaterial);
  const night = light instanceof THREE.InstancedMesh ? light.material.uniforms.night : undefined;
  const visibility = body?.geometry.getAttribute('trafficVisibility');
  const nearby: number[] = [];
  function sample(base: THREE.Vector3) {
    nearby.length = 0;
    if (!body?.instanceColor || !visibility) return;
    const m = body.instanceMatrix.array;
    for (let i=0; i<body.count; i++) {
      const j=i*16, x=m[j+12]-base.x, z=m[j+14]-base.z;
      if (x*x+z*z<=72**2 && visibility.getX(i)>=.03) nearby.push(i);
    }
  }
  function lens(mesh: THREE.Mesh, optics: THREE.Vector4, split: boolean, parkingPitch: number) {
    const position = Array.from({length:maxTraffic}, () => new THREE.Vector4());
    const axis = position.map(() => new THREE.Vector4()), paint = position.map(() => new THREE.Color());
    const nearest: number[] = [], distance: number[] = [], count = {value:0};
    const uniforms = { trafficCount:count, trafficPos:{value:position}, trafficAxis:{value:axis},
      trafficPaint:{value:paint}, mirrorNight:night ?? {value:-1} };
    const origin = new THREE.Vector3(), offset = new THREE.Vector3();
    const normal = optics.clone();
    // Preserve the lower ray at the bumper, but include both kerbs on
    // unmarked streets. Expand both axes equally to keep traffic in scale.
    const parked = parkingPitch===normal.y ? normal :
      new THREE.Vector4(normal.x,parkingPitch+.5*normal.w,1.5*normal.z,1.5*normal.w);
    const main = aperture(normal.x,normal.z,normal.y+(split ? splitAt : -1)*normal.w,normal.y+normal.w);
    const parking = parked===normal ? main :
      aperture(parked.x,parked.z,parked.y-parked.w,parked.y+parked.w);
    const wide = split ? aperture(wideAim*optics.x,wideHalf,
      widePitch-wideTilt*(1+wideCentre),widePitch+wideTilt*(splitAt-wideCentre)) : undefined;
    function project(inverse: THREE.Matrix3, backing: boolean) {
      // Keep CPU traffic selection and the shader on the same mirror angle,
      // including empty streets where no traffic buffer exists.
      optics.copy(backing ? parked : normal);
      const visible = backing ? parking : main;
      if (!body?.instanceColor || !visibility) return;
      origin.setFromMatrixPosition(mesh.matrixWorld);
      const m = body.instanceMatrix.array;
      let n = 0;
      for (const i of nearby) {
        const j = i*16;
        const {x,z} = offset.fromArray(m,j+12).sub(origin).applyMatrix3(inverse);
        const d = x*x+z*z;
        if (n===maxTraffic && d>=distance[n-1]) continue;
        // Half-diagonal of the sedan or stretched bus plus the lens offset.
        const radius = 2.5*Math.hypot(m[j+8],m[j+10])+.15;
        const range = Math.sqrt(d);
        if (z+radius<near || (!visible(offset,radius,range) && !wide?.(offset,radius,range))) continue;
        let slot = Math.min(n,maxTraffic-1);
        while (slot>0 && d<distance[slot-1]) {
          distance[slot] = distance[slot-1];
          nearest[slot] = nearest[slot-1];
          slot--;
        }
        distance[slot] = d; nearest[slot] = i;
        n = Math.min(n+1,maxTraffic);
      }
      count.value = n;
      for (let slot=0; slot<n; slot++) {
        const i = nearest[slot], j = i*16;
        position[slot].set(m[j+12],m[j+13],m[j+14],visibility.getX(i));
        const length = Math.max(.001,Math.hypot(m[j+8],m[j+10]));
        axis[slot].set(m[j+8]/length,m[j+10]/length,.94*Math.hypot(m[j],m[j+2]),2.3*length);
        paint[slot].fromBufferAttribute(body.instanceColor,i);
      }
    }
    return { uniforms, project };
  }
  return {sample,lens};
}

const fragment = /* glsl */ `
  varying vec2 lensXY;
  uniform vec4 optics;
  uniform float splitLens,mirrorWet,mirrorNight;
  uniform vec2 planCentre;
  uniform vec3 carPosition;
  uniform mat3 carFrame;
  uniform int trafficCount;
  uniform vec4 trafficPos[${maxTraffic}],trafficAxis[${maxTraffic}];
  uniform vec3 trafficPaint[${maxTraffic}];
  vec3 pdPoint;
  float mirrorDepth;
  float pdNoise(vec2 p) { return fract(sin(dot(p,vec2(71.31,317.17)))*17415.32); }
  ${skylineShader}
  ${puddleGLSL}
  vec3 rearView(vec3 skyFallback, vec3 lensPoint) {
    // +Z is aft. Increasing local X must still move right on the glass.
    // The lower, wide-angle insert starts at the 6R housing's crossbar.
    vec2 angle = optics.xy + lensXY*optics.zw;
    if (splitLens>.5 && lensXY.y<${splitAt}) {
      angle = vec2(${wideAim}*optics.x+${wideHalf}*lensXY.x, ${widePitch}+${wideTilt}*(lensXY.y+${-wideCentre}));
    }
    vec3 ray = carFrame*vec3(sin(angle.x)*cos(angle.y),sin(angle.y),cos(angle.x)*cos(angle.y));
    vec3 haze = vec3(.36,.47,.58);
    #ifdef USE_FOG
      haze = fogColor;
    #endif
    float night = mirrorNight>=0. ? mirrorNight : 1.-smoothstep(.045,.32,haze.g);
    vec3 sky = skyFallback;
    #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
      sky = textureCubeUV(envMap,envMapRotation*ray,.085).rgb * envMapIntensity;
    #endif
    pdPoint = lensPoint;
    vec3 up = carFrame[1];
    float pixel = max(.0001,length(fwidth(ray)));
    float down = -dot(ray,up);
    float run = dot(pdPoint-carPosition,up)/max(down,.007);
    vec2 hit = pdPoint.xz+run*ray.xz, uv = (hit-planCentre)/${span}.;
    vec3 mask = texture2D(pdGround,uv+.5).rgb;
    float detail = 1.-smoothstep(.37,.495,max(abs(uv.x),abs(uv.y)));
    vec3 stone = mix(haze,vec3(haze.g),.6)+night*vec3(.17,.13,.1);
    vec3 ground = mix(stone*.26,haze*.062+night*vec3(.021,.019,.016),mix(.72,mask.r,detail));
    ground += stone*.65*mask.g*detail;
    if (mirrorWet>0.) {
      float pool = weatherPuddle(hit,down);
      ground = mix(ground,haze*.53,mirrorWet*(.06+.22*smoothstep(.3,.67,pool)));
    }
    ground = mix(ground,sky*.65,mask.b*detail);
    ground = mix(ground,haze*.31,.6*smoothstep(18.,105.,run));
    float street = smoothstep(-pixel,pixel+.004,down);
    vec3 image = mix(sky,ground,street);
    mirrorDepth = run*street;
    float len = max(length(ray.xz),.001), rise = ray.y/len;
    vec2 dir = ray.xz/len, rel = pdPoint.xz-pdAnchor.xy;
    float probe = texture2D(pdCity,vec2(atan(dir.y,dir.x)*.159154943+${.5/bins},pdAnchor.z)).r;
    float nearWall = probe<1. ? 50. : probe;
    float wallDistance = 0.;
    for (int i=${bands-1}; i>=0; i--) {
      float depth = i==3 ? 1270. : i==2 ? 507. : i==1 ? 225. : nearWall;
      float wallDepth;
      vec4 wall = pdBand(rel,dir,rise,depth,float(i),pixel,wallDepth);
      if (wallDepth<=0.) continue;
      if (i==0 && wall.a>.5) wallDistance = wallDepth;
      vec3 face = mix(haze*max(.05,.62*wall.r-.06),vec3(.013,.018,.03)+vec3(.8,.53,.28)*wall.g,night);
      image = mix(image,mix(haze,face,wall.b),wall.a);
      mirrorDepth = mix(mirrorDepth,wallDepth/len,wall.a);
    }
    // Project small traffic silhouettes back-to-front. Clip to the street
    // wall and use the signed longitudinal axis to distinguish headlamps.
    for (int i=${maxTraffic-1}; i>=0; i--) {
      if (i>=trafficCount) continue;
      vec2 delta = trafficPos[i].xz-pdPoint.xz;
      vec4 axle = trafficAxis[i];
      // Intersect the two footprint slabs. Clipping the entire car by the
      // distance to its closest corner made a passing bus disappear at once.
      vec2 right = vec2(axle.y,-axle.x);
      vec2 direction = vec2(dot(dir,right),dot(dir,axle.xy));
      vec2 centre = vec2(dot(delta,right),dot(delta,axle.xy))*mix(vec2(-1.),vec2(1.),step(vec2(0.),direction));
      vec2 inv = 1./max(abs(direction),vec2(.00001));
      vec2 entry = (centre-axle.zw)*inv, exitAt = (centre+axle.zw)*inv;
      float t = max(${near},max(entry.x,entry.y));
      if (t>min(exitAt.x,exitAt.y) || (wallDistance>0. && t>wallDistance)) continue;
      float facing = direction.y;
      float width = dot(abs(direction.yx),axle.zw);
      float x = abs(dot(delta,vec2(dir.y,-dir.x)))/width;
      float y = pdPoint.y+t*rise-trafficPos[i].y;
      float edge = max(.02,pixel*t*.62);
      float roof = 1.46-.59*smoothstep(.64,.94,x);
      float alpha = 1.-smoothstep(-edge,edge,max(max(y-roof,.13-y),width*(x-1.)));
      vec3 car = trafficPaint[i]*(haze*.68+.025);
      car = mix(car,haze*.11,smoothstep(.85,.96,y)*(1.-smoothstep(1.3,1.44,y)));
      float lamp = 1.-smoothstep(.035,.09+edge,abs(y-.76)+max(0.,abs(x-.63)-.18));
      car += lamp*(.08+night*3.)*abs(facing)*(facing<0. ? vec3(.78,.9,1.) : vec3(1.,.016,.01));
      image = mix(image,car,alpha*trafficPos[i].w);
      mirrorDepth = mix(mirrorDepth,t/len,alpha*trafficPos[i].w);
    }
    return image*vec3(.87,.95,.99)*(1.-.07*dot(lensXY,lensXY));
  }
`;

function install(model: FleetModel, root: THREE.Group, ctx: CanvasRenderingContext2D) {
  const ground = new THREE.CanvasTexture(ctx.canvas);
  ground.flipY = false;
  const city = new THREE.DataTexture(null,bins,bands,THREE.RGBAFormat,THREE.FloatType);
  city.wrapS = THREE.RepeatWrapping;
  let pixels: ReturnType<typeof projectGlass> | undefined;
  const anchor = new THREE.Vector4(0,0,.5/bands,1/bands);
  const sector = new THREE.Vector2(), centre = new THREE.Vector2(), base = new THREE.Vector3();
  const frame = new THREE.Matrix3(), inverse = new THREE.Matrix3(), rotation = new THREE.Matrix4();
  const wet = {value:0}, traffic = followers(root);
  let backing = false;
  const lenses: {mesh:THREE.Mesh; original:THREE.Material; glass:THREE.Material}[] = [];
  const tractor = model==='tractor';
  let terrain: Terrain | undefined, local: ReturnType<typeof district> | undefined;
  let pending: Terrain | undefined;
  // Wait until at least one optical surface is drawn. Looking out the back
  // or zooming in on the road needs no traffic scan or texture updates.
  function prepare(next: Terrain) {
    traffic.sample(base);
    const {x,z} = base, reset = terrain!==next;
    terrain = next;
    if (!local || reset || (x-sector.x)**2+(z-sector.y)**2>100**2) {
      sector.set(x,z);
      local = district(next,x,z);
    }
    if (reset || (x-centre.x)**2+(z-centre.y)**2>16**2) {
      centre.set(Math.round(x),Math.round(z));
      local.draw(ctx,centre);
      ground.needsUpdate = true;
    }
    if (reset || (x-anchor.x)**2+(z-anchor.y)**2>2.5**2) {
      anchor.x = x; anchor.y = z;
      pixels = projectGlass({walls:local.walls,centres:[[x,z]]},1,pixels);
      city.image.data = pixels;
      city.needsUpdate = true;
    }
  }
  root.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh) || Array.isArray(mesh.material)) return;
    const view: View = mesh.userData.fleetMirror;
    if (view!=='centre' && view!=='left' && view!=='right') return;
    const side = view==='centre' ? 0 : view==='left' ? -1 : 1;
    // Optical aim and half angles in radians. Fit the driving view to the
    // actual lens bounds, independent of how the trim mesh stores its UVs.
    const optics = side ? (tractor ? new THREE.Vector4(.16*side,-.21,.235,.46) : new THREE.Vector4(.205*side,-.072,.34,.165))
      : (tractor ? new THREE.Vector4(0,-.09,.39,.19) : new THREE.Vector4(0,-.036,.46,.12));
    mesh.geometry.computeBoundingBox();
    const {min,max} = mesh.geometry.boundingBox as THREE.Box3;
    const bounds = new THREE.Vector4((min.x+max.x)/2,(min.y+max.y)/2,2/(max.x-min.x),2/(max.y-min.y));
    const glass = new THREE.MeshStandardMaterial({metalness:.98,roughness:.085});
    // Dip only the interior pane to the road just behind the hitch or
    // bumper. The wing mirrors still cover distant traffic and blind spots.
    const parkingPitch = side ? optics.y : tractor ? -.66 : -.35;
    const split = tractor && side!==0, cars = traffic.lens(mesh,optics,split,parkingPitch);
    glass.onBeforeRender = () => {
      if (pending) {
        prepare(pending);
        pending = undefined;
      }
      cars.project(inverse,backing);
    };
    glass.customProgramCacheKey = () => 'fleet-rear-glass-v2';
    glass.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,cars.uniforms,{
        pdCity:{value:city}, pdAnchor:{value:anchor}, pdGround:{value:ground}, planCentre:{value:centre},
        carPosition:{value:base}, carFrame:{value:frame}, mirrorWet:wet, optics:{value:optics},
        splitLens:{value:Number(split)}, lensBounds:{value:bounds},
      });
      shader.vertexShader = 'uniform vec4 lensBounds; varying vec2 lensXY;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nlensXY=(position.xy-lensBounds.xy)*lensBounds.zw;');
      shader.fragmentShader = shader.fragmentShader.replace('void main() {',fragment+'\nvoid main() {')
        // Keep Three's linear/exp2 fog and tone mapping. Add the reflected
        // part of the optical path to the short eye-to-glass segment.
        .replace('#include <fog_fragment>',THREE.ShaderChunk.fog_fragment.replaceAll('vFogDepth','(vFogDepth+mirrorDepth)'))
        .replace('#include <opaque_fragment>',`
          outgoingLight = rearView(outgoingLight,cameraPosition-vViewPosition*mat3(viewMatrix));
          #include <opaque_fragment>
        `);
    };
    lenses.push({mesh,original:mesh.material,glass});
  });
  let showing = false;
  return {
    show(active: boolean) {
      if (active===showing) return;
      showing = active;
      for (const {mesh,original,glass} of lenses) mesh.material = active ? glass : original;
    },
    update(route: BundJourney, next: Terrain) {
      base.copy(route.base);
      frame.setFromMatrix4(rotation.makeRotationFromEuler(route.rotation));
      inverse.copy(frame).transpose();
      wet.value = route.wet;
      backing = route.reversingView;
      pending = next;
    },
    dispose() {
      this.show(false);
      for (const {glass} of lenses) glass.dispose();
      city.dispose(); ground.dispose();
    },
  };
}

export class FleetMirrors {
  private state?: ReturnType<typeof install>;
  constructor(private model: FleetModel, private root: THREE.Group) {}

  update(route: BundJourney, exterior: boolean): void {
    if (exterior || !route.terrain || route.carModel!==this.model || typeof document==='undefined') {
      this.state?.show(false);
      return;
    }
    if (!this.state) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 512;
      const ctx = canvas.getContext('2d',{alpha:false});
      if (!ctx) return;
      this.state = install(this.model,this.root,ctx);
    }
    this.state.show(true);
    this.state.update(route,route.terrain);
  }

  dispose(): void {
    this.state?.dispose();
    this.state = undefined;
  }
}
