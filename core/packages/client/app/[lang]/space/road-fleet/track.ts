import * as THREE from 'three';
import { aggregate, trackSurface } from './track-surface';
import { terrain } from './track-land';
import { gantry, grandstand, startSignals, Structure, timingHouse, ink, orange, white } from './track-structures';
import { instruments, markers } from './track-markers';

// A reusable four-panel concrete casting, including tie holes, construction
// joints and the weathered band above its flared foot. The road-side face of
// the base is exactly on the collision plane, even at the expansion joints.
function barriers() {
  const w = 1024, h = 128, data = new Uint8ClampedArray(w*h*4);
  let seed = 173;
  for (let x=0;x<w;x++) {
    seed = Math.imul(seed, 1664525) + 1013904223;
    const stain = (seed>>>24)/12;
    const u = x%256;
    for (let y=0;y<h;y++) {
      seed = Math.imul(seed, 1664525) + 1013904223;
      const i = (y*w+x)*4;
      const grain = (seed>>>24)/8 - 16;
      const joint = u<2 ? -108 : u<4 ? 10 : 0;
      const dy = y < 69 ? y-42 : y-88;
      const hole = Math.hypot(Math.min(u,256-u)-32, dy*.48);
      const tie = hole < 1.6 ? -102 : hole < 2.3 ? 21 : 0;
      const albedo = grain+joint+tie-stain*(1-y/h)-Math.max(0,47-y)*1.47;
      const stripe = y>95 && y<114;
      const reflector = (x+y*.35)%1024<104 && y>26 && y<116;
      data[i] = (reflector ? 226 : stripe ? 35 : 193)+albedo;
      data[i+1] = (reflector ? 87 : stripe ? 67 : 192)+albedo;
      data[i+2] = (reflector ? 25 : stripe ? 87 : 184)+albedo;
      data[i+3] = 255;
    }
  }
  const paint = new THREE.DataTexture(new Uint8Array(data.buffer), w, h);
  paint.colorSpace = THREE.SRGBColorSpace;
  paint.wrapS = THREE.RepeatWrapping;
  paint.generateMipmaps = true;
  paint.minFilter = THREE.LinearMipmapLinearFilter;
  paint.magFilter = THREE.LinearFilter;
  paint.anisotropy = 8;
  paint.needsUpdate = true;

  const points: number[] = [], uv: number[] = [], index: number[] = [];
  for (const [x,y,v] of [[0,-.04,0],[0,.17,.11],[.16,.48,.38],[.21,1.12,.94],
    [.25,1.16,.97],[.53,1.16,1],[.63,-.04,0]]) {
    const i = points.length/3;
    points.push(x,y,-50,x,y,50);
    uv.push(0,v,5,v);
    if (i) index.push(i-2,i-1,i, i,i-1,i+1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({map:paint, roughness:.95});
  const wall = new THREE.InstancedMesh(geometry,material,244);
  let n = 0;
  for (const side of [-1,1]) for (let z=50;z>-12100;z-=100) {
    const m = new THREE.Matrix4().makeRotationY(side===1 ? 0 : Math.PI);
    wall.setMatrixAt(n++,m.setPosition(side*16,0,z));
  }
  wall.name = 'Concrete safety walls';
  wall.receiveShadow = true;
  return wall;
}

const moisture = new WeakMap<THREE.Group,{value:number}>();

export function setTrackWet(track: THREE.Group, wet: boolean) {
  const uniform = moisture.get(track);
  if (uniform) uniform.value = wet ? 1 : 0;
}

/** Independent dry-lake proving ground. Metres, Y up, negative Z outbound. */
export function buildTrack(guideX?: number): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Salt flats';
  const map = aggregate();
  const wet = { value:0 };
  moisture.set(root,wet);
  terrain(root, map);
  root.add(trackSurface(map,wet,guideX), barriers());

  const launch = new Structure(), field = new Structure(), finish = new Structure();
  const gate = -32, end = -12000;
  grandstand(launch);
  timingHouse(launch);
  gantry(launch,gate);
  startSignals(root,launch,gate);
  gantry(finish,end);
  instruments(field);
  root.add(markers(field,gate,end));
  // Continued central escape path beyond the finish. Keep the final 100 m
  // entirely clear, including space for a turn-around against either wall.
  for (const side of [-1,1]) {
    for (let i=0;i<8;i++) {
      const x=side*(8+.5+i);
      finish.box(x,.57,-12100.7,1,1.16,1.4,i%2 ? white : orange);
    }
    for (let n=0;n<8;n++) {
      const x=side*(1+n*2);
      launch.box(x,.59,100.5,2,1.19,1,n%2 ? white : ink);
    }
  }
  root.add(launch.mesh('Grandstand and control tower'), field.mesh('Photocells and reflectors'),
    finish.mesh('Finish arch and escape lane'));
  return root;
}
