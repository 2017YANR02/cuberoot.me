import * as THREE from 'three';
import type { BundJourney } from './space-bund-journey';
import type { TravelKit } from './space-bund-traveller';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { bands, bins, projectGlass, type Edge } from './space-shanghai-glass-rays';
import { edges, skylineShader } from './space-shanghai-reflections';
import { isShanghaiWalkway, shanghaiRoadWidth } from './space-shanghai-streets';
import { puddleGLSL } from './space-weather-conditions';

const span = 64; // metres across the local road mask
type Terrain = NonNullable<BundJourney['terrain']>;

// Coverage channels: R = carriageway, G = paint, B = water.
// Anchor the texels to world metres so the road moves continuously between
// redraws, even at walking speed or in reverse.
function streetMask() {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false;
  map.name = 'Motorcycle mirror road coverage';
  const path = (points: [number, number][]) => {
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
  };
  const stroke = (road: ShanghaiRoad, width: number) => {
    ctx.beginPath();
    path(road.points);
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const scale = canvas.width / span;
  let water: Terrain['polygons'] = [], roads: ShanghaiRoad[] = [];
  return {
    map,
    select(terrain: Terrain, x: number, z: number) {
      const nearby = ([u,v]: [number,number]) => Math.abs(x-u)<240 && Math.abs(z-v)<240;
      water = terrain.polygons.filter(p => p.kind==='water' && p.points.some(nearby));
      roads = terrain.roads.filter(r => r.points.some(nearby) && !isShanghaiWalkway(r));
    },
    draw(x: number, z: number) {
      ctx.setTransform(scale, 0, 0, scale, scale*(span/2-x), scale*(span/2-z));
      ctx.clearRect(x-span/2, z-span/2, span, span);
      ctx.fillStyle = '#0000ff';
      for (const p of water) {
        ctx.beginPath();
        path(p.points);
        for (const ring of p.holes ?? []) path(ring);
        ctx.fill('evenodd');
      }
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.strokeStyle = '#ffff00';
      for (const r of roads) stroke(r, shanghaiRoadWidth(r));
      ctx.strokeStyle = '#ff0000';
      for (const r of roads) stroke(r, Math.max(.1, shanghaiRoadWidth(r)-.31));
      ctx.strokeStyle = '#ffff00';
      ctx.setLineDash([3, 6]);
      for (const r of roads) if ((r.lanes ?? 1) > 1) stroke(r, .16);
      ctx.setLineDash([]);
      map.needsUpdate = true;
    },
  };
}

// Bind the sky and precipitation uniforms once. SpaceWeather keeps these
// references when the time or weather changes, even with motion paused.
function mirrorWeather(root: THREE.Group) {
  let mirrorRain: THREE.IUniform<number> = {value:0};
  let mirrorNight: THREE.IUniform<number> = {value:-1};
  const weather = root.parent?.children.find(o => o.name==='space-weather');
  weather?.traverse(o => {
    if (!(o instanceof THREE.Mesh && o.material instanceof THREE.ShaderMaterial)) return;
    const {uRain,uUrbanGlow} = o.material.uniforms;
    if (uRain) mirrorRain = uRain;
    if (uUrbanGlow) mirrorNight = uUrbanGlow;
  });
  return { mirrorRain, mirrorNight };
}

// The original PMREM already carries the moving clouds, sky colour and sun.
// Fill in the missing lower hemisphere and intersect the same Shanghai wall
// bands used by the architectural glass. No second scene render or vehicles.
const reflection = /* glsl */ `
  vec3 mirrorRay = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
  pdPoint = cameraPosition - vViewPosition * mat3(viewMatrix);
  float down = -dot(mirrorRay, mirrorUp);
  float run = dot(pdPoint-mirrorBase,mirrorUp)/max(.012,down);
  vec2 hit = pdPoint.xz + mirrorRay.xz*run;
  vec2 maskUv = (hit-mirrorCentre)/${span}. + .5;
  vec3 road = texture2D(pdGround,maskUv).rgb;
  float detail = 1. - smoothstep(.37,.49,max(abs(maskUv.x-.5),abs(maskUv.y-.5)));
  vec3 haze = vec3(.35,.48,.57);
  #ifdef USE_FOG
    haze = fogColor;
  #endif
  float night = mirrorNight>=0. ? mirrorNight : 1.-smoothstep(.045,.32,haze.g);
  // Match the .6 x 1.2 m paving and orientation of shanghaiStreetMaterial.
  // Integrate the joints out before they become subpixel lines at a lean.
  vec2 tile = mat2(.992,-.126,.126,.992)*hit/vec2(.6,1.2);
  vec2 footprint = max(fwidth(tile),vec2(.001));
  vec2 edge = min(fract(tile),1.-fract(tile));
  vec2 joint = 1.-smoothstep(vec2(.006),.006+footprint,edge);
  float resolved = 1.-smoothstep(.12,.53,max(footprint.x,footprint.y));
  float paving = .26*(1.+resolved*(.10*(pdNoise(floor(tile))-.5)-.22*max(joint.x,joint.y)));
  vec3 stone = mix(haze,vec3(haze.g),.63);
  // Haze alone underexposes the asphalt to black after tone mapping.
  // Carry the street's indirect illumination through the paving and paint.
  vec3 pavement = (stone + night*vec3(.16,.125,.093))*paving;
  vec3 asphalt = haze*.061 + night*vec3(.018,.016,.013);
  vec3 ground = mix(pavement,asphalt,mix(.72,road.r,detail));
  float grain = pdNoise(floor(hit*3.))-.5;
  ground *= 1. + grain*.12*(1.-smoothstep(.07,.24,length(fwidth(hit))));
  ground += (stone*.58 + night*vec3(.14,.115,.083))*road.g*detail;
  ground = mix(ground,haze*.25,smoothstep(14.,110.,run)*.62);
  ground = mix(ground,outgoingLight*.67,road.b*detail);
  float pixel = max(.0001,length(fwidth(mirrorRay)));
  float horizon = smoothstep(-pixel,.008+pixel,down);
  float visibleStreet = horizon*(1.-road.b*detail);
  vec3 image = mix(outgoingLight,ground,horizon);
  vec2 rel = pdPoint.xz-pdAnchor.xy;
  float len = max(length(mirrorRay.xz),.001);
  vec2 dir = mirrorRay.xz/len;
  float rise = mirrorRay.y/len;
  // A single trial distance for nearby walls causes a jump each time the
  // probe moves. Reproject the closest band using its own measured depth.
  float angle = atan(dir.y,dir.x)*.159154943+${.5/bins};
  float nearWall = texture2D(pdCity,vec2(angle,pdAnchor.z)).x;
  if (nearWall<=0.) nearWall = 44.;
  for (int i=${bands-1};i>=0;i--) {
    float row = float(i);
    float depth = i==3 ? 1270. : i==2 ? 507. : i==1 ? 225. : nearWall;
    vec4 wall = pdBand(rel,dir,rise,depth,row,pixel);
    vec3 daylight = mix(haze,stone,smoothstep(.27,.66,wall.x))*max(.04,wall.x*.61-.057);
    vec3 face = mix(daylight,vec3(.013,.018,.029)+vec3(.73,.47,.24)*wall.y,night);
    image = mix(image,mix(haze,face,wall.z),wall.a);
    visibleStreet *= 1.-wall.a;
  }
  if (mirrorRain>0.) {
    // Mirror the lens across the road plane. Reuse the nearest facade for
    // the wet reflection, clipped to the unobstructed street in this lens.
    float pool = smoothstep(.30,.70,weatherPuddle(hit,visibleStreet));
    float wet = .28+.72*sqrt(mirrorRain);
    vec3 bounce = reflect(mirrorRay,mirrorUp);
    pdPoint -= 2.*mirrorUp*dot(pdPoint-mirrorBase,mirrorUp);
    float span = max(.001,length(bounce.xz));
    vec4 wall = pdBand(pdPoint.xz-pdAnchor.xy,bounce.xz/span,bounce.y/span,nearWall,0.,pixel*2.75);
    vec3 glint = mix(haze*wall.x*.42,vec3(.018,.023,.03)+vec3(.73,.47,.24)*wall.y,night);
    vec3 reflection = mix(haze*.42,glint,wall.a);
    image = mix(image,reflection,visibleStreet*wet*mix(.055,.29,pool));
  }
  // Keep the edge bevel silvered and preserve the PBR sky at a distance.
  float facing = smoothstep(.36,.84,dot(normalize(vViewPosition),normal));
  float closeUp = 1.-smoothstep(1.2,2.5,length(vViewPosition));
  outgoingLight = mix(outgoingLight,image*vec3(.84,.93,.98),facing*closeUp);
`;

export function motorcycleLenses(k: TravelKit, head: THREE.Group) {
  const glass = k.paint(0xd9ebfa,.095,.98,0);
  for (const side of [-1,1]) {
    const shell = k.box(head,k.graphite,[side*.397,.341,-.081],[.181,.103,.048],.024);
    shell.rotation.set(-.116,-side*.196,side*.137,'YXZ');
    const lens = k.box(head,glass,[0,0,0],[.16,.085,.012],.005);
    lens.rotation.copy(shell.rotation);
    lens.position.copy(shell.position);
    lens.translateZ(.021);
    // The two lenses stay in one TravelKit material batch. A spherical
    // normal field survives the bake, which discards the parts' UVs.
    const {normal,position} = lens.geometry.attributes;
    const n = new THREE.Vector3();
    for (let j=0;j<normal.count;j++) {
      n.fromBufferAttribute(normal,j);
      if (n.z<=0) continue;
      n.set(n.x+position.getX(j)/.42,n.y+position.getY(j)/.42,n.z).normalize();
      normal.setXYZ(j,n.x,n.y,n.z);
    }
  }
  return glass;
}

export function motorcycleMirrors(k: TravelKit, head: THREE.Group) {
  const glass = motorcycleLenses(k, head);
  const skyline = new THREE.DataTexture(null,bins,bands,THREE.RGBAFormat,THREE.FloatType);
  skyline.name = 'Motorcycle mirror building profiles';
  skyline.wrapS = THREE.RepeatWrapping;
  const streets = streetMask();
  const anchor = new THREE.Vector4(0,0,.5/bands,1/bands);
  const centre = new THREE.Vector2();
  const base = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);
  const active = {value:0};
  glass.customProgramCacheKey = () => 'motorcycle-convex-glass-v2';
  glass.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,mirrorWeather(k.root),{
      pdCity:{value:skyline},pdAnchor:{value:anchor},pdGround:{value:streets?.map ?? null},
      mirrorCentre:{value:centre},mirrorBase:{value:base},mirrorUp:{value:up},mirrorActive:active,
    });
    shader.fragmentShader = `
      uniform vec3 mirrorBase,mirrorUp;
      uniform vec2 mirrorCentre;
      uniform float mirrorActive,mirrorNight,mirrorRain;
      vec3 pdPoint;
      float pdNoise(vec2 p) {
        vec3 v=fract(p.xyx*vec3(.11,.19,.145));
        v+=dot(v,31.17+v.yzx);
        return fract(v.z*(v.x+v.y));
      }
      ${skylineShader}
      ${puddleGLSL}
    ` + shader.fragmentShader.replace('#include <opaque_fragment>',`
      if (mirrorActive>.5) { ${reflection} }
      #include <opaque_fragment>
    `);
  };
  let terrain: Terrain | undefined;
  let walls: Edge[] = [];
  const district = new THREE.Vector2();
  return {
    update(ride: BundJourney, firstPerson: boolean) {
      if (!firstPerson || !ride.terrain || !streets) { active.value = 0; return; }
      active.value = 1;
      base.copy(ride.base);
      const {x,z} = base, pitch = ride.rotation.x, yaw = ride.rotation.y;
      up.set(Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch));
      const reset = terrain !== ride.terrain;
      terrain = ride.terrain;
      // Only crossing a district boundary scans the city data. Short moves
      // and steering use the cached local plan and two independent textures.
      if (reset || (district.x-x)**2+(district.y-z)**2 > 96**2) {
        district.set(x,z);
        streets.select(terrain,x,z);
        walls = edges(terrain.polygons.filter(p => {
          if (p.kind !== 'building') return false;
          const [u,v] = p.points[0];
          const range = Math.min(1800,380+(p.height ?? 0)*9);
          return (u-x)**2+(v-z)**2 < range**2;
        }));
      }
      if (reset || (centre.x-x)**2+(centre.y-z)**2 > 12**2) {
        centre.set(Math.round(x),Math.round(z));
        streets.draw(centre.x,centre.y);
      }
      if (reset || (anchor.x-x)**2+(anchor.y-z)**2 > 1.5**2) {
        anchor.x = x; anchor.y = z;
        skyline.image.data = projectGlass({walls,centres:[[x,z]]},1);
        skyline.needsUpdate = true;
      }
    },
    dispose() {
      streets?.map.dispose();
      skyline.dispose();
    },
  };
}
