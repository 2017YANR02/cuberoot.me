// Bake only the diffuse sky occlusion and local fixture spill on outdoor
// surfaces. Direct sun shadows, glass and reflections stay view-dependent.
// The bake consumes the very same geometry as the .blend increment.
import { fixtureLight } from './xuhui-lights.mjs';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const client=fileURLToPath(new URL('../../../core/packages/client/',import.meta.url));
const require=createRequire(resolve(client,'package.json'));
const sharp=require('sharp');
const {outputFiles}=require('esbuild').buildSync({
  stdin:{resolveDir:client,contents:`
    export {FontLoader} from 'three/addons/loaders/FontLoader.js';
    export {lujiazuiSites} from './app/[lang]/space/space-shanghai-lujiazui';
    export {groundField} from './app/[lang]/space/space-xuhui-field';
    export {local} from './app/[lang]/space/space-xuhui-survey';
    export {parkGrade,insidePark} from './app/[lang]/space/space-xuhui-land';
    export {siteMaterial} from './app/[lang]/space/space-shanghai-site-material';
  `},bundle:true,platform:'node',write:false,format:'esm'
});
const {FontLoader,lujiazuiSites,groundField,local,parkGrade,insidePark,siteMaterial}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const path=name=>resolve(client,'public/assets/space/shanghai-v1',name);
const font=new FontLoader().parse(JSON.parse(readFileSync(path('sign-font.json'))));
const {polygons,roads}=JSON.parse(readFileSync(path('huangpu.json')));
const sites=lujiazuiSites(polygons,roads).filter(s=>s.district==='xuhui');
const lamps=new Map();

// texel origin and extent must match the projected coordinates in the
// Xuhui ground shader. Store the receiving elevation to reject upper decks.
const {ox,oz,width,height,half}=groundField;
const k=4,W=width*k,H=height*k,N=W*H;
const floor=new Float32Array(N),hard=new Float32Array(N),soft=new Float32Array(N);
const lights=new Float32Array(N),v=new Float32Array(9);
for(let z=0;z<H;z++)for(let x=0;x<W;x++){
  const u=(x+.5)/k-ox,w=(z+.5)/k-oz;
  floor[x+z*W]=insidePark(u,w)?parkGrade(u,w):-.34;
}
hard.fill(-1);
soft.fill(-1);
function scratch(a,b,c,y,buffer,emission) {
  const x=Math.round(a),z=Math.round(b);
  if(x<0||z<0||x>=W||z>=H)return;
  const j=x+z*W;
  buffer[j]=Math.max(buffer[j],c);
  if(emission&&c<9&&c>floor[j]-.31)lights[j]=Math.max(lights[j],emission/Math.max(1,.483*(y-floor[j])));
}
function raster(buffer,emission,receives){
  const [x0,y0,z0,x1,y1,z1,x2,y2,z2]=v;
  const minX=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),maxX=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)));
  const minZ=Math.max(0,Math.ceil(Math.min(z0,z1,z2))),maxZ=Math.min(H-1,Math.floor(Math.max(z0,z1,z2)));
  const ax=x1-x0,az=z1-z0,bx=x2-x0,bz=z2-z0,det=ax*bz-bx*az;
  const h=(y0+y1+y2)/3;
  if(!receives&&(Math.abs(det)<.3||emission)) {
    scratch((x0+x1+x2)/3,(z0+z1+z2)/3,h,h,buffer,emission);
    if(emission){
      const n=Math.ceil(Math.max(Math.abs(ax),Math.abs(bx),Math.abs(az),Math.abs(bz)));
      for(let i=0;i<n;i++){
        scratch(x0+ax*i/n,z0+az*i/n,y0+(y1-y0)*i/n,h,buffer,emission);
        scratch(x0+bx*i/n,z0+bz*i/n,y0+(y2-y0)*i/n,h,buffer,emission);
      }
    }
  }
  if(Math.abs(det)<.000016)return;
  for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++){
    const a=((x-x0)*bz-(z-z0)*bx)/det,b=((z-z0)*ax-(x-x0)*az)/det;
    if(a<0||b<0||a+b>1)continue;
    const y=y0+(y1-y0)*a+(y2-y0)*b;
    const j=x+W*z;
    if(receives&&y<floor[j]+.399&&y>floor[j])floor[j]=y;
    buffer[j]=Math.max(buffer[j],y);
    if(emission&&y<9&&y>floor[j]-.31)lights[j]=Math.max(lights[j],emission/Math.max(1,.483*(h-floor[j])));
  }
}
for(const site of sites){
  const group=site.create(siteMaterial,font);
  for(const part of group.children){
    const m=part.material,key=m.userData.spaceShaderKey||'';
    if(key==='xuhui-clear-v1'||key==='xuhui-curtain-v1'||key==='xuhui-spray-v1')continue;
    const plants=/botany-|^petal-|^(stem|mauve|pollen|vervain|sky-petal|coral|apricot)$/.test(m.name);
    const horizontal=/pavers|verge|turf|pool|road|deck/.test(key);
    const lantern=site.key.startsWith('westBundRoad') && m.name==='beacon' ||
      ['westBundRun','westBundAirLane','westBundAirPlaza'].includes(site.key) && m.name==='light';
    const a=part.geometry.attributes.position.array;
    const glow=m.name!=='edge-green'&&m.userData.spaceIllumination>.6?Math.min(4,m.userData.spaceIllumination):0;
    const indices=part.geometry.index?.array;
    const count=indices ? indices.length*3 : a.length;
    for(let i=0;i<count;i+=9) {
      for(let j=0;j<9;j+=3){
        const t=indices ? indices[(i+j)/3]*3 : i+j;
        const [u,w]=local(group.position.x+a[t],group.position.z+a[t+2]);
        v[j]=(u+ox)*k-.5;v[j+1]=a[t+1];v[j+2]=(w+oz)*k-.5;
        if(lantern&&j===0&&v[1]>2.5&&v[1]<10.1) {
          const cell=Math.round(u/2.7)+'/'+Math.round(w/2.7);
          if(!lamps.has(cell))lamps.set(cell,[u,w,v[1]]);
        }
      }
      // A thin, elevated rotor is covered by the live directional shadow.
      // A top-down occlusion bake would treat its blades as solid walls.
      if(site.key==='westBundAirRotor'&&Math.min(v[1],v[4],v[7])>2.82)continue;
      raster(plants?soft:hard,glow,horizontal);
    }
    part.geometry.dispose();
  }
}

// Horizon angle at exponentially increasing offsets, in twelve directions.
// Vegetation transmits skylight. Its contribution is limited independently
// of the stronger occlusion cast by walls, benches and roof parapets.
const rays=[];
for(let i=0;i<12;i++){
  const a=(i+.317)*Math.PI/6;
  const ray=[];
  for(const d of [1,2,4,7,13,23,42,73]){
    const u=Math.round(d*Math.cos(a)),w=Math.round(d*Math.sin(a));
    const r=Math.hypot(u,w)/k;
    ray.push([u+w*W,1/(.168+r),1/(1+r*.236)]);
  }
  rays.push(ray);
}
const opaque=new Float32Array(N);
for(let z=0;z<H;z++)for(let x=0;x<W;x++){
  const j=x+W*z,f=floor[j]+.076;
  if(z<8||z>=H-8||x<8||x>=W-8)continue;
  let sum=0;
  for(const ray of rays){
    let occ=0;
    for(const [step,inverse,weight] of ray){
      const q=j+step,h=hard[q]-f,g=soft[q]-f;
      if(h>0)occ=Math.max(occ,weight*Math.min(.928,h*inverse));
      if(g>0)occ=Math.max(occ,weight*(g>2?.222:.331)*Math.min(1,g*inverse));
    }
    sum+=occ;
  }
  opaque[j]=Math.min(.812,.128*sum);
}
function blur(img,r) {
  let src=img;
  for(const off of [1,W]){
    const out=new Float32Array(N);
    const inner=off===1?W:H,outer=off===1?H:W;
    for(let i=0;i<outer;i++){
      let sum=0,j=off===1?i*W:i;
      for(let k=-r;k<inner;k++,j+=k<=0?0:off){
        if(k+r<inner)sum+=src[j+(k<0?k+r:r)*off];
        if(k-r>0)sum-=src[j-(r+1)*off];
        if(k>=0)out[j]=sum/(2*r+1);
      }
    }
    src=out;
  }
  return src;
}
const fill=blur(opaque,1),spill=blur(blur(lights,4),3),halo=blur(blur(spill,10),9);
const fixtures=fixtureLight({W,H,k,ox,oz},lamps.values());
const pack=Buffer.alloc(N*3);
for(let i=0;i<N;i++){
  const ao=1-.546*opaque[i]-.454*fill[i];
  const warm=Math.min(1,spill[i]*.72+halo[i]*1.18+fixtures[i]);
  // A fixed, fine luminance ladder reduces the transfer size of the
  // diffuse field without introducing colour crosstalk between channels.
  pack[i*3]=255-Math.round(63*(1-ao))*4;
  pack[i*3+1]=Math.round(127*Math.sqrt(warm))*2;
  pack[i*3+2]=Math.round(Math.min(255,Math.max(0,(floor[i]+1)*25.5)));
}
// The tower district tolerates a wider horizontal footprint. Average
// neighbouring texels west of the split, retaining the unfiltered park
// and all 4 samples/m vertically. Never blur across a property boundary.
const cut=half*k, stride=W-cut;
const compressed=Buffer.alloc(stride*H*3);
for(let y=0;y<H;y++){
  const src=3*W*y, dst=3*stride*y;
  for(let x=0;x<cut;x++) for(let c=0;c<3;c++) {
    const i=src+6*x+c;
    compressed[dst+3*x+c]=(pack[i]+pack[i+3]+1)>>1;
  }
  pack.copy(compressed,dst+3*cut,src+6*cut,src+3*W);
}
const output=await sharp(compressed,{raw:{width:stride,height:H,channels:3}})
  .png({compressionLevel:9,adaptiveFiltering:true}).toFile(path('xuhui-light-v1.png'));
console.log('West Bund sky and fixture field, '+output.width+' x '+output.height+', '+output.size+' bytes');
