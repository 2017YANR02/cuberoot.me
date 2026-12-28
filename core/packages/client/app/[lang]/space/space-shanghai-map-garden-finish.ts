import * as THREE from 'three';

// Local, cut-out planting in the same vein as branchTexture and packedFoliage.
// Each row has three side elevations and a crown view, so a drone sees a full
// canopy too. The second row contains side/top pairs for red and gold blooms.
const tile = 256;
type Random = () => number;
type Brush = CanvasRenderingContext2D;

function sprig(ctx: Brush, r: Random, top: boolean) {
  // Paint the back stems first and keep the tips brighter than the understorey.
  const greens=['#355934','#557e3f','#699e48','#91b857','#b2c966'];
  for (let j=0;j<18;j++) {
    const angle = top ? j*2.4 : (r()-.5)*2.46;
    const h = top ? 120 : 212;
    const x0 = 128 + (r()-.5)*(top?44:103), y0 = top ? 128+(r()-.5)*39 : 252;
    const x1 = 128+Math.sin(angle)*(63+r()*38);
    const y1 = (top?128:208)-Math.cos(angle)*h*(.44+r()*.45);
    ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1);
    ctx.strokeStyle='#628447'; ctx.lineWidth=2.1; ctx.stroke();
    for(let i=0;i<11;i++){
      const t=(i+1)/12, x=x0+(x1-x0)*t, y=y0+(y1-y0)*t;
      const a=Math.atan2(y1-y0,x1-x0)+(i%2===0?1:-1)*(.47+.84*r());
      const l=12+r()*17, w=(.25+.24*r())*l;
      ctx.save(); ctx.translate(x,y); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(0,0);
      ctx.bezierCurveTo(l*.29,-w,l*.64,-w*.8,l,0);
      ctx.bezierCurveTo(l*.64,w*.61,l*.38,w,0,0);
      const light=Math.floor(Math.min(3,t*1.8+r()*2+(top?.33:0)));
      const blade=ctx.createLinearGradient(0,0,l,w*.36);
      blade.addColorStop(0,greens[Math.max(0,light-1)]);
      blade.addColorStop(1,greens[light+1]);
      ctx.fillStyle=blade; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(l*.86,0);
      ctx.strokeStyle='rgba(243,255,178,.37)'; ctx.lineWidth=.89; ctx.stroke();
      ctx.restore();
    }
  }
}

function flowers(ctx: Brush, r: Random, gold: boolean, top: boolean) {
  const palette=gold?['#bc581a','#f8981e','#ffca30','#ffe678']:['#ac2920','#ed4336','#ff6040','#ff9c74'];
  for (let i=0;i<19;i++){
    const a=i*2.4, d=95*Math.sqrt(1-i/19);
    const x=128+Math.cos(a)*d, y=(top?128:88)+Math.sin(a)*d*(top?1:.58);
    if(!top){
      ctx.beginPath(); ctx.moveTo(x,y); ctx.quadraticCurveTo(x+16*r(),y+38,128+(r()-.5)*120,253);
      ctx.strokeStyle='#689043'; ctx.lineWidth=3; ctx.stroke();
    }
    ctx.save(); ctx.translate(x,y); ctx.rotate(r()-.5);
    ctx.scale(1,top?.93:.51+r()*.38);
    const h=13+12*r(), count=8+Math.floor(r()*4);
    for(let ring=0;ring<2;ring++){
      const size=h*(ring?.64:1);
      for(let j=0;j<count;j++){
        ctx.rotate(Math.PI*2/count);
        ctx.beginPath();ctx.ellipse(size*.57,0,size*(.42+r()*.17),size*.24,.18,0,Math.PI*2);
        ctx.fillStyle=palette[Math.floor(r()*2)+ring+Number(j%4===0)];
        ctx.fill();
      }
    }
    ctx.beginPath(); ctx.arc(0,0,h*.26,0,Math.PI*2); ctx.fillStyle=gold?'#b35314':'#ffb627'; ctx.fill();
    for(let j=0;j<8;j++){
      ctx.rotate(Math.PI*.25); ctx.beginPath(); ctx.arc(h*.19,0,h*.065,0,Math.PI*2);
      ctx.fillStyle='#fff4ae'; ctx.fill();
    }
    ctx.restore();
  }
}

export function gardenTexture(r: Random) {
  const canvas=document.createElement('canvas');
  canvas.width=4*tile; canvas.height=2*tile;
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  for(let i=0;i<8;i++){
    ctx.save(); ctx.translate((i%4)*tile,Math.floor(i/4)*tile);
    ctx.beginPath();ctx.rect(4,4,tile-8,tile-8);ctx.clip();
    if(i<4) sprig(ctx,r,i===3);
    else flowers(ctx,r,i>=6,i%2===1);
    ctx.restore();
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.flipY=false;
  return texture;
}

type Plant = { x:number; y:number; z:number; bloom?:number; gold?:boolean };
const key=(x:number,z:number)=>Math.round(x*1e4)*1e7+Math.round(z*1e4);

// Use only actual planted locations. All three leaf batches have their roots
// on the bed datum, 293 mm above the museum's -0.65 m origin. The hub of each
// corolla shares its root's x/z, independently of GLB indexing or face order.
function readPlanting(meshes: THREE.Mesh[]) {
  const sites=new Map<number,Plant>();
  for (const [batch,mesh] of meshes.entries()) {
    const p=mesh.geometry.getAttribute('position');
    for(let i=0;i<p.count;i++){
      const y=p.getY(i);
      if(batch<3 && Math.abs(y+.357)>.0005) continue;
      const x=p.getX(i), z=p.getZ(i), id=key(x,z);
      if(batch<3) sites.set(id,{x,y,z});
      else {
        const site=sites.get(id);
        if(site){site.bloom=y; site.gold=batch===4;}
      }
    }
  }
  return sites;
}

function foliage(sites: Map<number,Plant>,r: Random) {
  const pos:number[]=[], normals:number[]=[], uv:number[]=[], colors:number[]=[], index:number[]=[];
  // Crossed sprays lean away from their centres. Vertex normals belong to
  // the whole mound, avoiding sharp light changes where the sprays intersect.
  function spray(id:number,p:Plant,a:number,width:number,h:number,top:boolean) {
    const base=pos.length/3, cs=Math.cos(a), sn=Math.sin(a);
    const hue=.86+r()*.26;
    for(let j=0;j<4;j++){
      const u=j%2, v=j>>1, side=(u-.5)*width;
      const out=top ? (v-.5)*width*.94 : (1-v)*width*.12;
      const y=top ? h+out*.16 : (1-v)*h;
      pos.push(p.x+cs*side-sn*out,p.y+y,p.z+sn*side+cs*out);
      normals.push(cs*(u-.5)-sn*.24,1,sn*(u-.5)+cs*.24);
      uv.push((id%4+.009+.982*u)/4,(Math.floor(id/4)+.009+.982*v)/2);
      const value=hue*(top?1.03:v?.54:1.16);
      colors.push(value,value,value);
    }
    index.push(base,base+1,base+2,base+2,base+1,base+3);
  }
  for(const p of sites.values()){
    const phase=r()*Math.PI, w=.73+.32*r(), h=.275+.16*r();
    const green=p.bloom===undefined;
    const height=green?h:Math.min(h,p.bloom!-p.y+.015);
    for(let j=0;j<3;j++) spray(j,p,phase+j*2.094,w,height*(.9+.19*r()),false);
    spray(3,p,phase,w*.85,height*.68,true);
    if(!green){
      const id=p.gold?6:4, spread=.54+.21*r(), head=p.bloom!-p.y+.16;
      for(let j=0;j<2;j++) spray(id,p,phase+j*1.57,spread,head*(.96+.14*r()),false);
      spray(id+1,p,phase+.72,spread*.83,head*.74,true);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}

export function finishGarden(root:THREE.Object3D,night={value:0}):()=>void {
  const skip=()=>{};
  if(typeof document==='undefined') return skip;
  const source: THREE.Mesh[]=[];
  for(const i of [8,9,10,12,13]){
    const mesh=root.children.find(node=>(node.userData.spaceName??node.name)==='city-batch-'+i);
    if(!(mesh instanceof THREE.Mesh)) return skip;
    source.push(mesh);
  }
  const sites=readPlanting(source);
  if(!sites.size || !Array.from(sites.values()).some(p=>p.bloom!==undefined)) return skip;
  let state=51411;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const map=gardenTexture(rand);
  if(!map) return skip;
  const material=new THREE.MeshLambertMaterial({
    side:THREE.DoubleSide,map,vertexColors:true,alphaTest:.32,
  });
  material.onBeforeCompile=(shader)=>{
    shader.uniforms.gardenNight=night;
    shader.fragmentShader='uniform float gardenNight;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal *= faceDirection;')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*mix(.31,.014,gardenNight);`);
  };
  material.customProgramCacheKey=()=> 'map-garden-canopy-v1';
  const canopy=new THREE.Mesh(foliage(sites,rand),material);
  canopy.name='MAP riverside flowers and foliage';
  canopy.receiveShadow=true;
  const visible=source.map(o=>o.visible);
  for(const mesh of source) mesh.visible=false;
  root.add(canopy);
  return ()=>{
    canopy.removeFromParent();
    source.forEach((o,i)=>o.visible=visible[i]);
    canopy.geometry.dispose(); material.dispose(); map.dispose();
  };
}
