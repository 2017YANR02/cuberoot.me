import * as THREE from 'three';
import { tr } from '@/i18n/tr';
import type { BundJourney } from '../space-bund-journey';
import type { ShanghaiTerrain } from '../space-shanghai-terrain';
import { screen, type CabKit } from './kit';

type Context = CanvasRenderingContext2D;
type Instruments = BundJourney['instruments'];
const width=856, height=484, split=304;
const mapSize=960, pixelsPerMetre=2.5;

function palette() {
  const styles=getComputedStyle(document.documentElement);
  const read=(key:string,fallback:string)=>styles.getPropertyValue('--'+key).trim() || fallback;
  return {
    face:read('card','white'), ink:read('foreground','black'),
    secondary:read('muted-foreground','dimgray'), land:read('muted','whitesmoke'),
    water:read('signal-info','dodgerblue'), green:read('signal-success','seagreen'),
  };
}
type Palette=ReturnType<typeof palette>;

function label(c:Context,text:string,x:number,y:number,size:number,fill:string,weight=500) {
  c.font=weight+' '+size+'px system-ui, sans-serif';
  c.fillStyle=fill;
  c.textAlign='center';
  c.fillText(text,x,y);
}

// Standby artwork for the detached screen. The paint, glass and staggered
// wheel covers use the same metallic finish in both instrument themes.
function standby(c:Context,p:Palette) {
  c.fillStyle=p.face;
  c.fillRect(0,0,width,height);
  label(c,'Cybercab',428,107,54,p.ink,550);
  const gold=c.createLinearGradient(0,150,0,354);
  gold.addColorStop(0,'#906129'); gold.addColorStop(.42,'#ffe2a4');
  gold.addColorStop(.55,'#deb56c'); gold.addColorStop(.88,'#a66e33'); gold.addColorStop(1,'#61391b');
  c.fillStyle=gold;
  c.fill(new Path2D('M106 277 Q113 257 139 252 L296 218 Q397 148 470 148 Q543 147 745 216 L756 259 L743 313 L665 346 L210 350 L110 331 Z'));
  c.fillStyle='#1e252a';
  c.fill(new Path2D('M301 222 Q399 153 468 154 Q535 153 610 185 L540 204 Z M104 319 L734 301 L665 352 L191 354 L105 333 Z'));
  c.fillStyle='#fff5da'; c.fillRect(121,265,46,5);
  c.fillStyle='#c74438'; c.fillRect(712,237,37,6);
  c.strokeStyle='#875a2c'; c.lineWidth=2;
  c.stroke(new Path2D('M302 225 L297 315 L539 312 L545 205'));
  for (const [x,r] of [[231,52],[629,59]]) {
    const y=379-r;
    c.fillStyle='#191b20'; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
    c.fillStyle=gold; c.beginPath(); c.arc(x,y,r*.82,0,Math.PI*2); c.fill();
    c.strokeStyle='#fae0a8'; c.stroke();
    c.beginPath(); c.arc(x,y,r*.18,0,Math.PI*2); c.stroke();
  }
}

// Cache just the river and parks, keyed by the active city data. No remote
// map, full-city raster or second WebGL render is needed for the console.
function shores(terrain:ShanghaiTerrain) {
  const water=new Path2D(), green=new Path2D();
  for (const polygon of terrain.polygons) {
    if (polygon.kind==='building') continue;
    const path=polygon.kind==='water' ? water : green;
    for (const points of [polygon.points,...(polygon.holes ?? [])]) {
      if (points.length<3) continue;
      path.moveTo(...points[0]);
      for (let i=1;i<points.length;i++) path.lineTo(...points[i]);
      path.closePath();
    }
  }
  return {water,green};
}

function roadMap(c:Context,p:Palette,ride:BundJourney,areas:ReturnType<typeof shores>,path:Instruments['path']) {
  const {x,z}=ride.base;
  c.fillStyle=p.land; c.fillRect(0,0,mapSize,mapSize);
  c.save();
  c.translate(mapSize/2,mapSize/2);
  c.scale(pixelsPerMetre,pixelsPerMetre);
  c.translate(-x,-z);
  c.globalAlpha=.28; c.fillStyle=p.green; c.fill(areas.green,'evenodd');
  c.globalAlpha=.48; c.fillStyle=p.water; c.fill(areas.water,'evenodd');
  c.lineCap=c.lineJoin='round';
  c.globalAlpha=.54; c.strokeStyle=p.ink; c.lineWidth=7.1;
  ride.terrain?.drawRoads(c,x,z);
  c.globalAlpha=1; c.strokeStyle=p.face; c.lineWidth=3.9; c.stroke();
  if (path) {
    c.beginPath();
    for (const {p:vertex} of path) c.lineTo(vertex.x,vertex.z);
    c.strokeStyle=p.face; c.lineWidth=10; c.stroke();
    c.strokeStyle=p.water; c.lineWidth=7; c.stroke();
  }
  c.restore();
}

function position(c:Context,p:Palette,yaw:number) {
  c.save();
  c.translate(580,266);
  c.fillStyle=p.water; c.globalAlpha=.16;
  c.beginPath(); c.arc(0,0,68,0,Math.PI*2); c.fill();
  c.globalAlpha=1; c.fillStyle=p.face;
  c.beginPath(); c.arc(0,0,47,0,Math.PI*2); c.fill();
  c.fillStyle=p.water; c.beginPath();
  c.moveTo(0,-35); c.lineTo(28,25); c.lineTo(0,15); c.lineTo(-28,25); c.closePath(); c.fill();
  c.restore();
  c.save(); c.translate(794,61); c.rotate(yaw);
  c.fillStyle=p.face; c.beginPath(); c.arc(0,0,35,0,Math.PI*2); c.fill();
  c.fillStyle=p.ink; c.beginPath(); c.moveTo(0,-26); c.lineTo(10,0); c.lineTo(-10,0); c.fill();
  c.fillStyle=p.secondary; c.beginPath(); c.moveTo(0,26); c.lineTo(-10,0); c.lineTo(10,0); c.fill();
  c.restore();
}

function cluster(c:Context,p:Palette,{gear,speed,metres,path}:Instruments) {
  const x=split/2;
  c.fillStyle=p.face; c.fillRect(0,0,split,height);
  label(c,'Cybercab',x,60,31,p.secondary,600);
  label(c,String(speed),x,203,132,p.ink,550);
  label(c,'km/h',x-32,253,34,p.secondary);
  c.fillStyle=gear==='R' ? p.water : p.ink;
  c.beginPath(); c.roundRect(x+40,212,54,54,13); c.fill();
  label(c,gear,x+67,253,37,p.face,650);
  c.fillStyle=p.land; c.fillRect(45,308,split-90,3);
  label(c,path ? tr({zh:'剩余路程',en:'Remaining'}) : tr({zh:'已行驶',en:'Trip'}),x,366,28,p.secondary);
  label(c,metres>=1000 ? (metres/1000).toFixed(2)+' km' : metres+' m',x,427,46,p.ink,600);
}

function panelGeometry() {
  const w=screen.width, h=screen.height, r=.006;
  const s=new THREE.Shape();
  s.moveTo(r,0); s.lineTo(w-r,0); s.quadraticCurveTo(w,0,w,r);
  s.lineTo(w,h-r); s.quadraticCurveTo(w,h,w-r,h);
  s.lineTo(r,h); s.quadraticCurveTo(0,h,0,h-r);
  s.lineTo(0,r); s.quadraticCurveTo(0,0,r,0);
  const g=new THREE.ShapeGeometry(s,5), uv=g.getAttribute('uv');
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/w,uv.getY(i)/h);
  return g.translate(-w/2,-h/2,0);
}

export function addScreen(k:CabKit):{update(time:number,ride:BundJourney,immediate?:boolean):void} {
  if (typeof document==='undefined') return {update(){}};
  const face=document.createElement('canvas');
  // The live panel spans about 170 CSS pixels. Keep the higher resolution
  // only for the close-up, detachable part in the vehicle inspector.
  const scale=k.ride ? .5 : 1;
  face.width=width*scale; face.height=height*scale;
  const c=face.getContext('2d');
  if (!c) return {update(){}};
  c.scale(scale,scale);
  let p=palette();
  standby(c,p);
  const texture=new THREE.CanvasTexture(face);
  texture.colorSpace=THREE.SRGBColorSpace;
  if (k.ride) { texture.generateMipmaps=false; texture.minFilter=THREE.LinearFilter; }
  const panel=new THREE.Mesh(panelGeometry(),new THREE.MeshBasicMaterial({map:texture,toneMapped:false,fog:false}));
  panel.position.set(screen.x,screen.y,screen.z); panel.rotation.x=screen.tilt;
  k.part('display').add(panel);

  let dirty=true, stamp=-Infinity, lastX=Infinity, lastZ=Infinity, lastYaw=0;
  let terrain:ShanghaiTerrain|undefined, areas:ReturnType<typeof shores>|undefined;
  let map:Context|null=null, mapX=Infinity, mapZ=Infinity, last:Instruments|undefined;
  const theme=()=>{
    p=palette(); dirty=true;
    if (!k.ride || !terrain) { standby(c,p); texture.needsUpdate=true; }
  };
  const scheme=matchMedia('(prefers-color-scheme: dark)');
  const observer=new MutationObserver(theme);
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','lang','data-theme','data-palette','data-palette-scheme']});
  scheme.addEventListener('change',theme);
  texture.addEventListener('dispose',()=>{observer.disconnect();scheme.removeEventListener('change',theme);});

  return {update(time,ride,immediate=false) {
    if (!k.ride || !ride.terrain || time-stamp<100 && !dirty && !immediate) return;
    stamp=time;
    const {x,z}=ride.base, yaw=ride.rotation.y, info=ride.instruments;
    if (terrain!==ride.terrain) {
      terrain=ride.terrain; areas=shores(terrain); dirty=true;
    }
    if (!dirty && lastX===x && lastZ===z && lastYaw===yaw && last && last.path===info.path &&
      last.speed===info.speed && last.gear===info.gear && last.metres===info.metres) return;
    if (!map) {
      const tile=document.createElement('canvas');
      tile.width=tile.height=mapSize;
      map=tile.getContext('2d');
    }
    if (!map || !areas) return;
    // The furthest rotated viewport corner is 154 m from the car. Only
    // redraw terrain when nearing the edge of the 380 m local road cache.
    if (dirty || last?.path!==info.path || Math.hypot(x-mapX,z-mapZ)>26) {
      roadMap(map,p,ride,areas,info.path); mapX=x; mapZ=z;
    }
    c.save(); c.translate(580,266); c.rotate(yaw);
    c.drawImage(map.canvas,(mapX-x)*pixelsPerMetre-mapSize/2,(mapZ-z)*pixelsPerMetre-mapSize/2);
    c.restore();
    position(c,p,yaw); cluster(c,p,info);
    last=info; lastX=x; lastZ=z; lastYaw=yaw; dirty=false; texture.needsUpdate=true;
  }};
}
