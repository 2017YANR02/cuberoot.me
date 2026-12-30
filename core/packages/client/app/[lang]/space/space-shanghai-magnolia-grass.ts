import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, type Material, type Matrix4, type Mesh,
  MeshStandardMaterial, RepeatWrapping, Vector3, Vector4,
} from 'three';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { MaterialFactory, ShanghaiPolygon } from './space-shanghai-geometry';

// Top surfaces in the sports centre's base mesh. The old material is shared
// with Shanghai's instanced tree crowns, so only re-index the local faces.
function lawnGroups(grass: Mesh, parks: ShanghaiPolygon[]) {
  const g=grass.geometry, p=g.getAttribute('position'), ix=g.getIndex();
  if (!p || !ix || g.groups.length || g.drawRange.start || g.drawRange.count!==Infinity ||
      parks.length!==5 || parks.some(t=>t.holes?.length || t.points.length<4)) return;
  const local:number[]=[], other:number[]=[], counts=parks.map(()=>0);
  for (let k=0;k<ix.count;k+=3) {
    const ids=[ix.getX(k),ix.getX(k+1),ix.getX(k+2)];
    const j=parks.findIndex(t=>ids.every(i=>Math.abs(p.getY(i)+.75)<.001 && t.points.some(([x,z])=>
      Math.abs(p.getX(i)-x)<.001 && Math.abs(p.getZ(i)-z)<.001)));
    if (j>=0) counts[j]++;
    (j>=0 ? local : other).push(...ids);
  }
  // The exported rings include the repeated first point. If a site changes,
  // leave the original index and material in place.
  if (!other.length || counts.some((n,i)=>n!==parks[i].points.length-3)) return;
  return {other,local};
}

const x0=-2624, z0=10644;

// One 2 m grid for 27 roots. RG stores offsets to the trunk at 1/32 m,
// B stores a crown footprint and A provides seeded, filterable grass grain.
// A one-metre contact shadow fits even across a cell corner (1+sqrt(2)<2.6).
function field(cores: Matrix4[]) {
  const data=new Uint8Array(256*128*4);
  let seed=1317174199;
  for (let i=3;i<data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed>>>24;
  }
  for (const core of cores) {
    const x=core.elements[12]-x0,z=core.elements[14]-z0;
    const a=Math.floor(x/2), b=Math.floor(z/2);
    const radius=new Vector3().setFromMatrixScale(core).x*3.6;
    if (a<5 || a>250 || b<5 || b>122) return;
    for (let i=a-5;i<=a+5;i++) for (let j=b-5;j<=b+5;j++) {
      const k=(j*256+i)*4, dx=x-(i*2+1), dz=z-(j*2+1), d=dx*dx+dz*dz;
      if (d<2.6*2.6) {
        if (data[k]) return; // do not assign a cell to two trunks
        data[k]=128+Math.round(dx*32);
        data[k+1]=128+Math.round(dz*32);
      }
      const shade=Math.max(0,1-d/(radius*radius))**2;
      const bounds=Math.max(0,Math.min(1,(100-d)/60));
      data[k+2]=Math.max(data[k+2],Math.round(35*bounds+220*shade));
    }
  }
  const texture=new DataTexture(data,256,128);
  texture.name='Magnolia south | root contacts and grass';
  texture.magFilter=LinearFilter;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

const surface=`
  vec2 pTurf=vMagnoliaTurf;
  vec2 texel=vec2(1./256.,1./128.);
  vec2 cell=clamp(floor(pTurf*.5),vec2(0.),vec2(255.,127.));
  vec2 offsetRG=texelFetch(magnoliaField,ivec2(cell),0).rg;
  vec2 rootDelta=pTurf-cell*2.-1.-(255.*offsetRG-128.)/32.;
  float dRoot=dot(rootDelta,rootDelta);
  vec2 uvTurf=pTurf*texel;
  float bed=texture2D(magnoliaField,clamp(uvTurf*.5,texel,1.-texel)).b;
  float localLawn=pTurf.x>390. ? smoothstep(.0,.133,bed) : 1.;
  float shade=max(0.,(bed-.137)*1.159);
  // Mip-filter three scales in metres. Only the trunk and path distance
  // fields need explicit sub-pixel fading at oblique and aerial views.
  float broad=texture2D(magnoliaField,uvTurf*.33).a-.5;
  float blades=texture2D(magnoliaField,(mat2(26.,8.,-6.,13.)*pTurf)*texel).a-.5;
  float fine=texture2D(magnoliaField,uvTurf*3.6).a-.5;
  float detail=1.-smoothstep(.12,1.1,length(fwidth(pTurf)));
  float turfD2=1e5;
  for (int i=0;i<5;i++) {
    vec4 edge=magnoliaWalk[i];
    vec2 v=pTurf-edge.xy;
    v-=edge.zw*clamp(dot(v,edge.zw)/dot(edge.zw,edge.zw),0.,1.);
    turfD2=min(turfD2,dot(v,v));
  }
  float worn=detail*(1.-smoothstep(.98,1.62+.29*fine,turfD2));
  float contact=detail*(1.-smoothstep(.008,1.+.15*fine,dRoot));
  vec3 grass=vec3(1.08,1.15,.92)+broad*vec3(.47,.28,.12)+.32*fine+.59*blades;
  grass=mix(grass,vec3(1.21,1.04,.82)+.23*fine,worn*.76);
  grass=mix(grass,vec3(.67,.46,.37)+.13*fine,contact*.78);
  grass*=1.-.27*shade-.28*contact-.08*worn;
  diffuseColor.rgb*=mix(vec3(1.),grass,localLawn);
`;

export function finishMagnoliaGrass(grass: Mesh, parks: ShanghaiPolygon[], roads: ShanghaiRoad[],
  cores: Matrix4[], material: MaterialFactory) {
  const old=grass.material;
  if (!(old instanceof MeshStandardMaterial) || old.userData.spaceMaterialId!=='material-23' ||
      old.transparent || !old.depthWrite || cores.length!==27) return;
  const trail=roads.find(r=>r.id===1317174199 && r.kind==='footway' && r.width===2 && !r.bridge);
  const groups=trail && trail.points.length===9 && lawnGroups(grass,parks);
  if (!groups) return;
  const walk=trail.points.slice(-6,-1).map(([x,z],i)=>{
    const [u,v]=trail.points[i+4];
    return new Vector4(x-x0,z-z0,u-x,v-z);
  });
  if (walk.some(v=>v.z*v.z+v.w*v.w<1)) return;
  const texture=field(cores);
  if (!texture) return;
  const turf=material(old.color.getHex(),0,old.roughness,.052);
  turf.name='Magnolia south | grass at grade';
  turf.addEventListener('dispose',()=>texture.dispose());
  const compile=turf.onBeforeCompile, key=turf.customProgramCacheKey();
  turf.customProgramCacheKey=()=>key+'-magnolia-lawn-v1';
  turf.onBeforeCompile=(shader,renderer)=>{
    compile.call(turf,shader,renderer);
    shader.uniforms.magnoliaField={value:texture};
    shader.uniforms.magnoliaWalk={value:walk};
    shader.vertexShader='varying vec2 vMagnoliaTurf;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvMagnoliaTurf=position.xz-vec2('+x0+'.,'+z0+'.);');
    shader.fragmentShader='varying vec2 vMagnoliaTurf; uniform sampler2D magnoliaField; uniform vec4 magnoliaWalk[5];\n'+
      shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+surface)
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.96,localLawn);')
        .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(diffuseColor.rgb*localLawn-diffuse)*cityNight*cityIllumination;');
  };
  const {other,local}=groups, g=grass.geometry;
  g.setIndex([...other,...local]);
  g.addGroup(0,other.length,0);
  g.addGroup(other.length,local.length,1);
  grass.material=[old,turf];
}

// Weak forward scattering on the existing two-sided branch cards only.
// Keep the same alpha test, shared atlas, shadow receiver and night wash.
export function transmitMagnoliaLeaves(leaves: Material) {
  const compile=leaves.onBeforeCompile, key=leaves.customProgramCacheKey();
  leaves.customProgramCacheKey=()=>key+'-magnolia-light-v1';
  leaves.onBeforeCompile=(shader,renderer)=>{
    compile.call(leaves,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      #if NUM_DIR_LIGHTS > 0
        float backLight=max(0.,dot(-normal,directionalLights[0].direction));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.84,1.,.52)*(.035+.24*backLight)*(1.-cityNight);
      #endif
    `);
  };
}
