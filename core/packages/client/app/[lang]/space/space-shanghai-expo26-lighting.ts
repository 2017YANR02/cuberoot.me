import { Mesh, type Material, type Group } from 'three';
import { applyExpoFranceBootstrap, applyExpoFranceLighting } from './space-shanghai-expo-france-lighting';

const district = 'riverfront-20261226/authored/pudong/';
const hall = district+'bankE01/Oriental Sports Center Magnolia Span ';
const plinth = district+'bankAC02/Yaolong 16 basalt courses';
const bound = new WeakSet<Material>();
const survey = 'mat2(.952574,-.304307,.304307,.952574)';
// Box filter a single panel joint, including subpixel coverage. The fade
// before neighbouring joints meet keeps the far arcade free of moiré.
const joint = /* glsl */ `
float magLine(float t,float h) {
  float f=max(fwidth(t),.0001);
  float d=abs(fract(t+.5)-.5);
  float cover=clamp(min(2.*h,h+.5*f-d)/f,0.,1.);
  return cover*(1.-smoothstep(.22,.60,f));
}
`;

type Shader = Parameters<Material['onBeforeCompile']>[0];

function finish(m: Material, part: 'lip' | 'arch' | 'paving' | 'glass', light: (s: Shader)=>void) {
  if (bound.has(m)) return m;
  bound.add(m);
  const compile=m.onBeforeCompile, key=m.customProgramCacheKey();
  // Blender serialises the original finish. Only the live program cache
  // needs a new key for the extra lighting and interpolated normals.
  m.userData.spaceShaderKey ??= key;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    light(shader);
  };
  m.customProgramCacheKey=()=>key+'-expo26-'+part+'-v1';
  m.needsUpdate=true;
  return m;
}

// The flared plates are lofted at seven stations. Interpolate the station
// and its half width in the vertex shader, with the same diagonal as the
// existing triangles. This keeps fine silver strips on the curved surface
// in both the original baked hall and its bootstrap equivalent.
export function magnoliaLipLight(m: Material, skylight=false) {
  return finish(m,'lip',shader=>{
    shader.uniforms.magGlass={value:skylight};
    const sheet='uniform bool magGlass; varying vec4 magSheet;\n';
    shader.vertexShader=sheet+shader.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vec2 magP=${survey}*position.xz;
      float magBay=abs(fract(magP.x*13./210.+.5)-.5)*210./13.;
      float magT=floor((position.y-.21)*7./9.25+.5)/7.;
      magSheet=vec4(magBay,.53+7.45692*pow(clamp(magT,0.,1.),1.78),magT,abs(magP.y));
      float magFace=(${survey}*objectNormal.xz).y*objectNormal.y*magP.y;
      if (!magGlass && magSheet.w>47.49 && magT<=1. && magFace<0.) {
        vec3 magN=vec3(0.,32.*pow(max(0.,magT),1.56),-sign(magP.y)*9.25);
        magN.xz=magN.xz*${survey};
        objectNormal=normalize(magN)*sign(dot(magN,objectNormal));
      }
    `);
    shader.fragmentShader=sheet+joint+shader.fragmentShader.replace('#include <lights_physical_fragment>', `
      float magU=magSheet.x/magSheet.y;
      float magStrip=magLine(magU*4.,.012);
      float magRing=magLine(3.*magSheet.z+.25-.13*magU*magU,.0028);
      if (magGlass) {
        float magVeil=.15+.65*smoothstep(42.,55.,magSheet.w);
        totalEmissiveRadiance+=cityNight*vec3(1.,.973,.85)*magVeil;
      } else if (magSheet.w>47.49 && magSheet.z<=1.0001 && magU<=1.0001) {
        float magSeam=1.-max(.47*magStrip,.95*magRing);
        diffuseColor.rgb*=magSeam;
        float magWash=(.08+.32*pow(magU,2.4))*(1.-.52*magSheet.z);
        vec3 magBounce=mix(vec3(.079,.082,.086),vec3(.003,.016,.067)+magWash*vec3(1.,.95,.81),cityNight);
        totalEmissiveRadiance=(totalEmissiveRadiance+magBounce)*magSeam;
      } else totalEmissiveRadiance*=vec3(.67,.72,.93);
      #include <lights_physical_fragment>
    `);
  });
}

// The paired footlights graze both cheeks of each arch. In the exported
// double-sided batch the west returns on the lake side and east returns on
// the plaza side face inward. Culling their light makes half the arcade dark.
// The wash width and falloff are estimated from Julia Ackermann's WES photos.
// https://www.wes-la.de/en/projects/2940/2011_Oriental_Sports_Center_Shanghai
export function magnoliaArchLight(m: Material) {
  return finish(m,'arch',shader=>{
    // Evaluate the two tangents of the original loft at its stations.
    // Separate the lip, crease and ridge instead of smoothing across a
    // sharp junction. Preserve each triangle's handedness for DoubleSide.
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      if (uv.y<1.4 && abs(uv.x)<.37) {
        vec2 p=${survey}*position.xz;
        float t=clamp(uv.y-.35,0.,1.), s=sign(p.y);
        float d=uv.x>.35 ? sign((${survey}*objectNormal.xz).y) : sign(fract(p.x*13./210.+.5)-.5);
        float w=.53+7.45692*pow(t,1.78), depth=2.1+3.4*t+12.5*pow(t,2.56);
        vec3 span=vec3(-d*w,1.005*t,-s*depth);
        vec3 first=.44*span+vec3(.43*d,0.,0.);
        vec3 across=uv.x<-.35 ? first : (uv.x>.35 ? span-first : span);
        vec3 along=mix(vec3(13.2733*d*pow(t,.78),9.195,32.*s*pow(t,1.56)),
          vec3(0.,10.2,-3.4*s),uv.x<-.35 ? 0. : (uv.x>.35 ? 1. : .44));
        vec3 n=cross(along,across);
        n.xz=n.xz*${survey};
        objectNormal=normalize(n)*sign(dot(n,objectNormal));
      }
    `);
    // The fan material measures the light beam in metres. Here each
    // ten-metre arch occupies v=.35..1.35. Replace its one-sided beam
    // with a two-sided wash while preserving the authored night level.
    shader.fragmentShader=joint+shader.fragmentShader.replace('#include <lights_physical_fragment>', `
      float magD=(canopyUV.y-.30)*.72;
      float magU=canopyUV.x/(.226+.29*magD);
      float magLamp=1.84*exp(-magU*magU-1.73*magD)+.41*exp(-.307*magU*magU-1.03*magD);
      float magGasket=1.-.88*magLine((canopyUV.y-.35)*6.+.08,.0046);
      diffuseColor.rgb*=magGasket;
      totalEmissiveRadiance=diffuseColor.rgb*cityNight*cityIllumination
        +magGasket*vec3(1.,.935,.826)*mix(.041,magLamp,cityNight);
      #include <lights_physical_fragment>
    `);
  });
}

// Bake the falloff of the 26 recessed pairs into the paving program instead
// of adding scene lights. The two dot products undo the survey rotation
// of way/447994710. Both island and apron share the same metre grid.
export function magnoliaPavingLight(m: Material, part: 'slab'|'grate'|'step'|'plinth'='slab') {
  return finish(m,'paving',shader=>{
    shader.uniforms.magPart={value:{slab:0,grate:1,step:2,plinth:3}[part]};
    shader.fragmentShader='uniform int magPart;\n'+shader.fragmentShader.replace('#include <lights_physical_fragment>', `
      if (magPart==3) {
        // The basalt base of Yaolong Road 16 uses the same stone finish.
        // Reduce its cold wall wash without dimming the warm windows.
        totalEmissiveRadiance=mix(diffuse*cityNight*cityIllumination,totalEmissiveRadiance,.24);
      } else if (magPart==2) {
        // Stone treads spill the amber nosing light towards the water.
        float magEdge=.088+.88*exp(-3.44*kerbUV.x);
        totalEmissiveRadiance+=vec3(1.,.46,.116)*magEdge*cityNight;
      } else if (magPart==1) {
        float magFrame=max(kerbJoint(kerbUV.x*2.,.087),kerbJoint(kerbUV.y*2.,.024));
        float magSlot=kerbJoint(kerbUV.y/.041,.245);
        float magSteel=1.-(1.-magFrame)*(.15+.7*magSlot);
        diffuseColor.rgb*=magSteel;
        totalEmissiveRadiance*=magSteel;
      } else {
        vec2 magP=abs(${survey}*kerbP.xz);
        float magBay=abs(fract(magP.x*13./210.+.5)-.5)*210./13.;
        vec2 magFoot=vec2(magBay-1.62,magP.y-46.27);
        float magWash=.67*exp(-dot(magFoot*vec2(.29,.106),magFoot));
        float magHalo=.31*exp(-.012*(magP.y-50.)*(magP.y-50.));
        float magEnd=.22*exp(-.019*(magP.x-96.92)*(magP.x-96.92))*(1.-smoothstep(39.,47.,magP.y));
        float magPool=(magWash+magHalo)*(1.-smoothstep(98.,106.,magP.x))+magEnd;
        float magShore=.097*exp(-.037*(magP.y-64.)*(magP.y-64.));
        totalEmissiveRadiance+=cityNight*vec3(1.,.89,.72)*diffuseColor.rgb*(magPool+magShore)*abs(kerbN.y);
      }
      #include <lights_physical_fragment>
    `);
  });
}

// The pool is a single double-height volume. Match the turquoise spill
// below the stands and the white galleries in Bredt's interior view, while
// retaining the original curtain wall's daylight reflections.
function poolGlass(m: Material) {
  return finish(m,'glass',shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>', `
      float magEnd=step(.8,abs(pdNormal.x));
      vec2 magWindow=pdST*mix(vec2(210./78.,3.4),vec2(3.),magEnd);
      vec2 magEye=${survey}*pdEye.xz;
      float magDepth=3.5/max(.36,abs(dot(pdEye,pdNormal)));
      vec2 magBack=magWindow-vec2(mix(magEye.x,magEye.y,magEnd),pdEye.y)*magDepth;
      float magPier=gridLine(magBack.x/6.,.026);
      float magBeam=gridLine((magBack.y-3.5)/5.4,.029);
      vec2 magBeyond=mix(magWindow,magBack,2.46);
      float magCeiling=exp(-.14*(magBack.y-7.2)*(magBack.y-7.2));
      float magLED=gridLine((magBeyond.x+.73)/3.,.073)*exp(-.86*abs(magBeyond.y-9.));
      float magStand=1.-smoothstep(2.7,4.1,magBeyond.y);
      float magBays=gridLine(magBeyond.x/2.4,.055)*magStand;
      float magTop=1.-.81*smoothstep(9.,16.,magWindow.y);
      float magAquatic=.15+.22*magEnd+.41*magCeiling+.21*magStand;
      vec3 magWash=mix(vec3(.66,.91,.89),vec3(1.,1.,.96),magCeiling);
      vec3 magPool=magTop*magWash*(magAquatic*max(.08,1.-.54*magPier-.39*magBeam-.18*magBays)+1.2*magLED);
      float magBars=max(gridLine(pdST.x,.024),gridLine(magWindow.y/1.2,.027));
      totalEmissiveRadiance+=cityNight*(magPool*(1.-.59*magBars)-pdLight);
      #include <lights_physical_fragment>
    `);
  });
}

function queue(m: Material, id: string, finishes: (()=>void)[]) {
  const key=m.userData.spaceShaderKey ?? m.customProgramCacheKey();
  if (id===hall+'Uplit arch returns' && key==='bund-esplanade-canopy-fan-v1') {
    finishes.push(()=>magnoliaArchLight(m));
  } else if (id===hall+'Pearl aluminium arches' && key==='shanghai-illumination-uniform-v1') {
    finishes.push(()=>magnoliaLipLight(m));
  } else if (id===hall+'Triangular roof lights' && key==='shanghai-illumination-uniform-v1') {
    finishes.push(()=>magnoliaLipLight(m,true));
  } else if (id===hall+'Pool hall glazed screens' && key==='pudong-glass-entrance-v1') {
    finishes.push(()=>poolGlass(m));
  } else if (id===hall+'Island paving' && key==='pudong-finish-promenade-v1') {
    finishes.push(()=>magnoliaPavingLight(m));
  } else if (id===plinth && key==='pudong-finish-ashlar-v1') {
    finishes.push(()=>magnoliaPavingLight(m,'plinth'));
  }
}

export function applyExpo26Lighting(mesh: Mesh, finishes: (()=>void)[]) {
  const m=mesh.material;
  if (Array.isArray(m)) return;
  const id=m.userData.spaceMaterialId;
  if (id===plinth || (typeof id==='string' && id.startsWith(hall))) queue(m,id,finishes);
  else applyExpoFranceLighting(mesh,finishes);
}

export function applyExpo26Bootstrap(parent: Group) {
  applyExpoFranceBootstrap(parent);
  const finishes: (()=>void)[]=[];
  for (const group of parent.children) {
    const site=group.userData.spacePudongSite;
    if (site!=='bankE01' && site!=='bankAC02') continue;
    for (const mesh of group.children) {
      if (!(mesh instanceof Mesh) || Array.isArray(mesh.material)) continue;
      queue(mesh.material,district+site+'/'+mesh.material.name,finishes);
    }
  }
  for (const apply of finishes) apply();
}
