import * as THREE from 'three';
import { riverVesselAwning, riverVesselFittings, riverVesselSuperstructure } from './space-shanghai-river-vessels-geometry';

type Scalar = { value: number };

// Glare follows the sky and the viewer. A second, recessed plane gives
// the curtains, light coves and banquettes a little parallax. Filter these
// details back to their average intensity as a bay shrinks below a pixel.
const glassLight=`
  uniform float vesselNight;
  vec3 riverPane(vec2 p, vec2 aa, float zone, float salon, vec3 eye, vec3 n) {
    vec3 reflection=reflect(-eye,n)*mat3(viewMatrix);
    float facing=clamp(dot(eye,n),0.,1.);
    float glancing=pow(1.-facing,3.);
    float sky=smoothstep(-.23,.26,reflection.y);
    vec3 glass=mix(vec3(.019,.047,.061),vec3(.157,.296,.39),sky);
    glass*= (.66+.98*glancing)*(1.-.94*vesselNight);
    if (salon<.5) return glass*.73;
    vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
    vec2 offset=vec2(dot(cross(n,up),eye),dot(up,eye))/max(.42,facing);
    float seed=fract(zone*.6180339+.359);
    vec2 interior=p-offset*vec2(.16,.22);
    float curtain=smoothstep(.019-aa.x,.094+.176*seed+aa.x,min(p.x,1.-p.x));
    float cove=1.-smoothstep(.042-aa.y,.042+aa.y,abs(interior.y-.91));
    vec2 seat=vec2(fract(interior.x*2.36+seed)-.5,interior.y-.12);
    float booth=1.-smoothstep(.052-aa.y,.052+aa.y,length(max(abs(seat)-vec2(.223,.159),0.)));
    float table=(1.-smoothstep(.019-aa.y,.019+aa.y,abs(interior.y-.257)))*step(.139,abs(seat.x));
    float pendant=1.-smoothstep(.037-aa.y,.071+aa.y,
      length((interior-vec2(.328+.28*seed,.731))*vec2(1.6,1.)));
    float edge=1.-.45*smoothstep(.07,.31,abs(interior.y-.623));
    float glow=(.33+.36*seed)*edge*(.36+.64*curtain)*(1.-.67*max(booth,table));
    glow+=1.83*cove+2.76*pendant;
    float resolved=1.-smoothstep(.12,.82,max(aa.x,aa.y));
    glow=mix(.487,glow,resolved);
    vec3 lamp=mix(vec3(1.,.52,.197),vec3(1.,.762,.464),seed);
    return glass+lamp*glow*mix(.035,1.18,vesselNight)*(1.-.73*glancing);
  }
`;

// Keep the shader key and the Blender-authored window geometry. Call this
// from ShanghaiScene.cabinMaterial for both generated and loaded instances.
export function riverVesselCabin(cabin: THREE.MeshStandardMaterial, night: Scalar) {
  const compile=cabin.onBeforeCompile;
  cabin.onBeforeCompile=(shader,renderer)=>{
    compile.call(cabin,shader,renderer);
    shader.uniforms.vesselNight=night;
    shader.vertexShader='varying vec3 vesselBay;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float along=abs(normal.x)>.5 ? position.z : position.x;
      vesselBay=vec3(along/2.8,(position.y-4.5)/2.15,1.-abs(normal.y));`);
    shader.fragmentShader=glassLight+'varying vec3 vesselBay;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec2 pane=vec2(fract(vesselBay.x),vesselBay.y);
      vec2 aa=max(fwidth(vesselBay.xy),vec2(.001));
      vec2 edge=min(pane,1.-pane);
      vec2 mask=smoothstep(vec2(.001)-aa,vec2(.056)+aa,edge);
      float cover=mix(.91,mask.x*mask.y,1.-smoothstep(.18,.66,max(aa.x,aa.y)));
      totalEmissiveRadiance+=riverPane(pane,aa,floor(vesselBay.x)+19.,1.,normalize(vViewPosition),normal)
        *cover*vesselBay.z;`);
  };
  cabin.customProgramCacheKey=()=>'shanghai-lit-boat-cabin';
  return cabin;
}

// Seven-segment repeater driven by the boat's true grid
// heading. The centre of the right-hand dial reads 000 through 359.
const headingReadout=`
  float degreeDisplay(vec2 p, float bearing) {
    vec2 q=p*vec2(6.8,6.65);
    float column=floor(q.x+1.5);
    if (column<0. || column>2. || abs(q.y)>.57) return 0.;
    float degreesRounded=floor(mod(degrees(bearing)+360.5,360.));
    int digit=int(mod(floor(degreesRounded/(column<.5 ? 100. : column<1.5 ? 10. : 1.)),10.));
    const int digits[10]=int[10](63,6,91,79,102,109,125,7,127,111);
    int mask=digits[digit];
    q.x=fract(q.x+.5)-.5;
    int h=q.y>.24 ? 1 : q.y<-.24 ? 8 : 64;
    int v=q.x>0. ? (q.y>0. ? 2 : 4) : (q.y>0. ? 32 : 16);
    float dh=(mask&h)!=0 ? length(vec2(max(abs(q.x)-.215,0.),abs(q.y-sign(q.y)*step(.24,abs(q.y))*.48))) : 1.;
    float dv=(mask&v)!=0 ? length(vec2(abs(q.x)-.278,max(abs(abs(q.y)-.24)-.163,0.))) : 1.;
    return 1.-smoothstep(.038,.067,min(dh,dv));
  }
`;

// Two low-poly workboat silhouettes fill the near-water hierarchy without
// adding another draw call per instance. They use the same finish attribute
// as the authored passenger vessel, so the existing night and glass shader
// keeps their windows coherent with the parent fleet.
function riverWorkboatGeometry(kind: 0 | 1) {
  const positions:number[] = [], colors:number[] = [], finishes:number[] = [], uvs:number[] = [], indices:number[] = [];
  const hullColor = kind===0 ? new THREE.Color(0x35515a) : new THREE.Color(0x5d5044);
  const trimColor = kind===0 ? new THREE.Color(0xd6d7c8) : new THREE.Color(0xb8a17d);
  const glassColor = new THREE.Color(0x20475a);
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:THREE.Color,finish:[number,number,number]) {
    const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2;
    const corners=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
      [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    const faces=[[0,1,2,3],[5,4,7,6],[4,5,1,0],[3,2,6,7],[1,5,6,2],[4,0,3,7]];
    for (const face of faces) {
      const start=positions.length/3;
      for (let j=0;j<4;j++) {
        positions.push(...corners[face[j]]);
        colors.push(color.r,color.g,color.b);
        finishes.push(...finish);
        uvs.push(j===0||j===3 ? 0 : 1,j<2 ? 0 : 1);
      }
      indices.push(start,start+1,start+2,start,start+2,start+3);
    }
  }
  if (kind===0) {
    box(0,.72,-3.4,4.8,1.08,12.8,hullColor,[.72,.28,0]);
    box(0,1.35,-3.4,4.35,.18,12.2,trimColor,[.48,.38,0]);
    box(0,2.02,-1.55,3.12,1.22,5.45,glassColor,[.62,.42,-1]);
    box(0,2.68,-1.55,3.34,.13,5.68,trimColor,[.42,.4,0]);
  } else {
    box(0,.77,-2.5,5.7,1.2,15.6,hullColor,[.86,.35,0]);
    box(0,1.47,-2.5,5.25,.2,14.9,trimColor,[.52,.4,0]);
    box(0,2.08,1.05,2.68,1.32,4.25,glassColor,[.64,.43,-1]);
    box(0,2.8,1.05,2.92,.14,4.45,trimColor,[.45,.42,0]);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('vesselFinish',new THREE.Float32BufferAttribute(finishes,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

// Keep the city's PBR environment, rain, snow, fog and water reflection.
// One vertex finish controls roughness, metalness and local night output.
function vesselPaint(night: Scalar, time: Scalar) {
  const m = new THREE.MeshStandardMaterial({ vertexColors:true, side:THREE.DoubleSide, metalness:1, roughness:1 });
  m.name='Huangpu passenger vessel finishes';
  m.customProgramCacheKey=()=>'shanghai-river-vessels-v2';
  m.onBeforeCompile=shader=>{
    shader.uniforms.vesselNight=night;
    shader.uniforms.vesselTime=time;
    const varyings='varying vec3 boatCoat; varying vec3 boatUV;\n';
    shader.vertexShader='attribute vec3 vesselFinish;\n'+varyings+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      boatCoat=vesselFinish;
      boatUV=vec3(uv,0.);
      if (boatCoat.z < -3.5) boatUV.z=atan(instanceMatrix[2].x,-instanceMatrix[2].z);
      else if (boatCoat.z < -2.5) boatUV.xy=position.xz;
      else if (boatCoat.z < -.5) boatUV.z=abs(normal.x)>.8
        ? floor((position.z+19.41-uv.x*2.52)/2.52+.33)
        : floor((position.x+4.5-uv.x*1.804)/1.804+.1)+14.;`);
    shader.fragmentShader=glassLight+headingReadout+'uniform float vesselTime;\n'+varyings+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (boatCoat.z < -2.5 && boatCoat.z > -3.5) {
        float board=boatUV.x*6.2;
        float aa=max(fwidth(board),.001);
        float seam=1.-smoothstep(.035-aa,.035+aa,abs(fract(board)-.5));
        float shade=.94+.06*cos(floor(board+.5)*7.7);
        diffuseColor.rgb*=mix(shade*(1.-.32*seam),.925,smoothstep(.14,.69,aa));
      } else if (boatCoat.z < -1.5 && boatCoat.z > -2.5 && !gl_FrontFacing) discard;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor*=boatCoat.x;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',
      '#include <metalnessmap_fragment>\nmetalnessFactor*=boatCoat.y;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (boatCoat.z < -3.5) {
        // Heading-up radar sweep and gyro repeater. The bearing is taken
        // from this vessel's existing instance, with north along -Z.
        vec2 v=(boatUV.xy-.5)*vec2(1.76,1.);
        float r=length(v), a=atan(v.x,v.y+.00001);
        float w=max(.001,fwidth(r)), radar=step(-4.5,boatCoat.z);
        float turn=(a+boatUV.z)/6.2831853;
        float outer=1.-smoothstep(.002,.006+w,abs(r-.394));
        float ticks=smoothstep(.87,.998,cos(turn*6.2831853*36.))
          *smoothstep(.334,.368,r)*(1.-smoothstep(.39,.402,r));
        float rings=1.-smoothstep(.01,.032+10.*w,abs(fract(10.*r+.5)-.5));
        float crosshair=1.-smoothstep(.002,.005+w,min(abs(v.x),abs(v.y)));
        float sweep=exp(-14.*fract(vesselTime*.18-a/6.2831853));
        float north=smoothstep(.994,.9999,cos(a+boatUV.z))*smoothstep(.251,.339,r);
        float sectors=(.37*rings+.49*sweep+.47*crosshair)*radar+north*(1.-radar);
        float dial=outer+ticks+sectors*(1.-smoothstep(.356,.39,r));
        if (radar<.5) dial+=degreeDisplay(v,boatUV.z);
        float width=.669+.069*cos(floor(v.y*12.)*4.27+sign(v.x)*2.1);
        float bars=step(.511,abs(v.x))*step(abs(v.x),width)
          *step(.76,fract(12.*v.y))*step(abs(v.y),.35);
        vec3 ink=mix(vec3(.255,.72,.995),vec3(.139,.965,.604),radar);
        totalEmissiveRadiance+=ink*(.042+.81*dial+.327*bars);
      } else if (boatCoat.z < -.5 && boatCoat.z > -2.5) {
        vec2 aa=max(fwidth(boatUV.xy),vec2(.001));
        totalEmissiveRadiance+=riverPane(boatUV.xy,aa,boatUV.z,step(-1.5,boatCoat.z),
          normalize(vViewPosition),normal);
      } else {
        totalEmissiveRadiance+=diffuseColor.rgb*vesselNight*max(boatCoat.z,.106);
      }`);
    // From the stern the continuous rail strip is only 1.4 m away and
    // occupies the full width of the frame. Roll off direct glare and sun
    // glints before city bloom, preserving distant navigation lights.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      float aboard=1.-smoothstep(10.,22.,length(vViewPosition));
      float intensity=luminance(outgoingLight);
      float peak=max(0.,intensity-.45);
      outgoingLight*=1.-aboard*(peak/(.58+peak))*(peak/max(intensity,.001));
      #include <opaque_fragment>`);
  };
  return m;
}

/** The four authored meshes are the sole source of hulls, cabins and
 * transforms. Add fixtures once, after either loader has bound root/149.
 * ShanghaiScene already owns and disposes all children and their materials. */
export function installRiverVessels(boats: THREE.InstancedMesh, night: Scalar, narrow: boolean) {
  const group=new THREE.Group();
  group.name='Huangpu passenger vessel details';
  boats.add(group);
  const time={value:0}, paint=vesselPaint(night,time);
  const capacity=boats.instanceMatrix.count;
  function batch(name: string, geometry: THREE.BufferGeometry) {
    const mesh=new THREE.InstancedMesh(geometry,paint,capacity);
    mesh.name=name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count=0;
    group.add(mesh);
    return mesh;
  }
  const shell=batch('Promenade decks and wheelhouse',riverVesselSuperstructure());
  const shades=['Short sunshade','Split sail canopy','Glazed observation canopy']
    .map((name,k)=>batch(name,riverVesselAwning(k)));
  const close=batch('Life rings, cafe and helm fittings',riverVesselFittings());
  const launch=batch('Near-water utility launches',riverWorkboatGeometry(0));
  const barge=batch('Low cargo workboats',riverWorkboatGeometry(1));
  group.visible=false;

  const meshes=[shell,...shades,close,launch,barge];
  const matrix=new THREE.Matrix4(), detailMatrix=new THREE.Matrix4(), eye=new THREE.Vector3(), inverse=new THREE.Matrix4();
  const launchOffset=new THREE.Matrix4().makeTranslation(7.25,.18,-10.8);
  const bargeOffset=new THREE.Matrix4().makeTranslation(-7.15,.16,-8.5);
  const centre=new THREE.Vector3(), cachedEye=new THREE.Vector3(Infinity,0,0);
  const rangeState=new Uint8Array(capacity);
  let previousRange=0, previousVersion=-1, previousCount=0;
  function update(camera: THREE.PerspectiveCamera, detail=1, elapsed=time.value) {
    time.value=elapsed;
    boats.updateWorldMatrix(true,false);
    camera.getWorldPosition(eye).applyMatrix4(inverse.copy(boats.matrixWorld).invert());
    const lens=THREE.MathUtils.clamp(camera.projectionMatrix.elements[5]*.46,.78,2.5);
    const range=(narrow ? 643 : 954)*lens*(.74+.26*detail);
    if (previousVersion===boats.instanceMatrix.version && previousRange===range &&
        previousCount===boats.count && cachedEye.equals(eye)) return;
    let changed=previousVersion!==boats.instanceMatrix.version || previousCount!==boats.count;
    previousVersion=boats.instanceMatrix.version;
    previousRange=range;
    previousCount=boats.count;
    cachedEye.copy(eye);
    // Hysteresis is per hull, so a paused orbit or a changing lens can
    // switch levels without touching the authored or stationary buffers.
    for (let i=0; i<boats.count; i++) {
      boats.getMatrixAt(i,matrix);
      const distance2=centre.set(0,4,2.5).applyMatrix4(matrix).distanceToSquared(eye);
      const base=range*matrix.getMaxScaleOnAxis();
      const cutoff=base*(rangeState[i] ? 1.12 : 1);
      const closeRange=base*(rangeState[i]===2 ? .448 : .397);
      const level=base===0 || distance2>cutoff*cutoff ? 0 : distance2<closeRange*closeRange ? 2 : 1;
      if (rangeState[i]!==level) changed=true;
      rangeState[i]=level;
    }
    if (!changed) return;
    for (const mesh of meshes) mesh.count=0;
    for (let i=0; i<boats.count; i++) {
      if (!rangeState[i]) continue;
      boats.getMatrixAt(i,matrix);
      shell.setMatrixAt(shell.count++,matrix);
      const shade=shades[i%3];
      shade.setMatrixAt(shade.count++,matrix);
      if (rangeState[i]===2) {
        close.setMatrixAt(close.count++,matrix);
        // Keep the small craft on the parent vessel's surveyed side deck,
        // instead of z-fighting inside its main hull.
        if (i%4===0) launch.setMatrixAt(launch.count++,detailMatrix.copy(matrix).multiply(launchOffset));
        if (i%5===1) barge.setMatrixAt(barge.count++,detailMatrix.copy(matrix).multiply(bargeOffset));
      }
    }
    group.visible=shell.count>0;
    for (const mesh of meshes) {
      mesh.visible=mesh.count>0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
  }
  return { update };
}

