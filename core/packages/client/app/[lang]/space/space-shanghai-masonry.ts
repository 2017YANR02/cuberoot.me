import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { onFace, panel, type Face } from './space-shanghai-block';

// Course joints on the stone itself, including the returns of arches. Avoid
// hard moiré at distance and keep individual blocks stable during a flight.
export function masonry(m: THREE.Material) {
  const compile = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    const varying = 'varying vec3 stoneXYZ, stoneAxis;\n';
    shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nstoneXYZ=position;stoneAxis=normal;');
    shader.fragmentShader = varying + `
      float courseSeam(float p) {
        float dx=max(.0001,fwidth(p));
        return (1.-smoothstep(.18,.85,dx))*min(.024/dx,clamp(.5+(.012-abs(fract(p+.5)-.5))/dx,0.,1.));
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 courseUV=vec2(dot(stoneXYZ.xz,vec2(-stoneAxis.z,stoneAxis.x))/1.21,stoneXYZ.y/.56);
      float courseDetail=1.-smoothstep(.2,.9,max(fwidth(courseUV.x),fwidth(courseUV.y)));
      float courseShift=courseUV.x+mod(floor(courseUV.y),2.)*.5;
      float courseGrain=fract(sin(dot(floor(vec2(courseShift,courseUV.y)),vec2(7.44,13.31)))*43758.54);
      float courseJoint=max(courseSeam(courseUV.y),.64*courseSeam(courseShift));
      float courseShade=1.-.32*exp(-.85*max(0.,stoneXYZ.y));
      diffuseColor.rgb*=courseShade*(1.+courseDetail*(courseGrain-.5)*.105-.36*courseJoint*(1.-abs(stoneAxis.y)));
    `);
  };
  m.userData.spaceShaderKey = 'pudong-coursed-stone-v1';
  m.customProgramCacheKey = () => 'pudong-coursed-stone-v1';
  return m;
}

// The original quay and light channel are separate merged batches. Stone
// courses follow the museum quayside. The diffuser width is an estimate.
export function quaySurface(wall: THREE.Object3D | undefined, waterLevel: number, lamp: boolean) {
  if (!(wall instanceof THREE.Mesh) || !(wall.material instanceof THREE.MeshStandardMaterial)) return;
  // Use the measured run of each box to scale its existing 0..1 UVs.
  // Projecting city coordinates onto rounded glTF normals splits triangles.
  const g = wall.geometry, p = g.getAttribute('position'), n = g.getAttribute('normal');
  if (!p || !n || !g.getAttribute('uv')) return;
  const run = new Float32Array(p.count), at = (i: number) => g.index?.getX(i) ?? i;
  const span = (a: number, b: number) => (p.getX(a)-p.getX(b))**2+(p.getZ(a)-p.getZ(b))**2;
  for (let i=0; i<(g.index?.count ?? p.count); i+=3) {
    const a=at(i), b=at(i+1), c=at(i+2);
    if (Math.abs(n.getY(a))>.5) continue;
    const length = Math.sqrt(Math.max(span(a,b),span(b,c),span(c,a)));
    // Neither the 750/780 mm end plates nor the horizontal covers emit.
    if (length>1) run[a]=run[b]=run[c]=length;
  }
  g.setAttribute('quayRun',new THREE.BufferAttribute(run,1));
  const m = wall.material, compile = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.quayWaterY = { value: waterLevel };
    shader.uniforms.quayLamp = { value: lamp };
    const varying = 'varying vec4 quayFace;\n';
    shader.vertexShader = 'attribute float quayRun;\n' + varying + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      quayFace=vec4(uv.x*quayRun,position.y,uv.y,quayRun);
    `);
    shader.fragmentShader = varying + `
      uniform float quayWaterY;
      uniform bool quayLamp;
      // Smooth mineral flecks and their analytic slope, fixed to the stone.
      vec3 quayGrain(vec2 p) {
        vec2 i=mod(floor(p),289.);
        vec4 x=i.x+vec4(0.,1.,0.,1.);
        vec4 a=mod((34.*x+1.)*x,289.)+i.y+vec4(0.,0.,1.,1.);
        vec4 h=fract(mod((34.*a+1.)*a,289.)/41.)-.5;
        vec2 f=fract(p), w=f*f*(3.-2.*f), row=mix(h.xz,h.yw,w.x);
        return vec3(mix(row.x,row.y,w.y), 6.*f*(1.-f)*vec2(mix(h.y-h.x,h.w-h.z,w.y),row.y-row.x));
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 quayPixel=max(fwidth(quayFace.xy),vec2(.0002));
      float quayPitch=max(.1,quayFace.w/max(1.,floor(quayFace.w/1.21+.5)));
      float quayRough=0.;
      vec2 quaySlope=vec2(0.);
      float quaySpan=max(quayPixel.x,quayPixel.y);
      float quayEmission=1., quayMetal=0., quayBounce=0.;
      float lampNear=1.-smoothstep(1.,12.,length(vViewPosition));
      if (quayLamp) {
        if (lampNear>0.) {
          // Keep the measured 120 mm section. Only the central diffuser emits.
          float face=step(1.,quayFace.w);
          float z=(quayFace.z-.5)*.12, edge=abs(z);
          float feather=.0015+.5*quayPixel.y;
          float lens=face*(1.-smoothstep(.034-feather,.034+feather,edge));
          float cut=abs(fract(quayFace.x/quayPitch+.5)-.5)*quayPitch;
          float join=min(.012/quayPixel.x,clamp(.5+(.006-cut)/quayPixel.x,0.,1.));
          lens*=1.-join;
          float brush=quayGrain(vec2(quayFace.x*1.7,z*106.)).x*face
            *(1.-smoothstep(.002,.007,quayPixel.y));
          vec3 trim=vec3(.205,.163,.11)*(1.+.13*brush-.19*join);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(trim,vec3(.62,.525,.363),lens),lampNear);
          quayMetal=lampNear*(1.-lens)*.31;
          quayRough=lampNear*(.094-.055*lens-.045*brush);
          // Roll the lens radiance towards the housing. Preserve the original
          // city-night uniform and the full distant strip, including reflections.
          quayEmission=mix(1.,lens*(.67-.17*smoothstep(.002,.035,edge)),lampNear);
          // The brushed rim catches the diffuser. Keep the gasket in shade,
          // with a dimmer return on the underside and the two end plates.
          float rim=face*(1.-smoothstep(.033,.062,edge));
          quayBounce=lampNear*lampNear*(1.-lens)*(.016+.004*face+.023*rim)
            *(1.+.24*brush-.45*join*face);
        }
      } else {
        // Recover the upper edge from the common toe and the original box UV.
        // The slot centre is 170 mm below both the low and the high coping.
        if (lampNear>0. && quayFace.w>1. && quayFace.z>.43) {
          float below=(quayFace.y+.65)*(1.-quayFace.z)/quayFace.z;
          float gap=max(0.,abs(below-.17)-.06);
          quayBounce=.64*lampNear*(1.-smoothstep(.12,.24,gap))/(1.+290.*gap*gap);
        }
        float quayNear=step(1.,quayFace.w)*(1.-smoothstep(.86,.90,quayFace.z))
          *(1.-smoothstep(.025,.075,quaySpan))*(1.-smoothstep(64.,576.,dot(vViewPosition,vViewPosition)));
        if (quayNear>0.) {
          vec2 p=quayFace.xy, pitch=vec2(quayPitch,.46);
          vec2 cell=(p+vec2(0.,.65))/pitch;
          cell.x+=.5*mod(floor(cell.y),2.);
          vec2 d=(fract(cell+.5)-.5)*pitch;
          // Subpixel joint coverage. Derivatives precede staggering and branching.
          vec2 seam=min(.016/quayPixel,clamp(.5+(.008-abs(d))/quayPixel,0.,1.));
          float gap=max(seam.x,seam.y);
          float block=quayGrain(floor(cell)).x;
          float wash=quayGrain(p*vec2(4.8,3.1)).x;
          float damp=1.-smoothstep(.035,.235,p.y-quayWaterY+.094*wash);
          mat2 rot=mat2(.8,-.6,.6,.8);
          vec3 chips=vec3(0.), grit=vec3(0.);
          if (quaySpan<.009) chips=quayGrain(rot*p*62.)*(1.-smoothstep(.003,.009,quaySpan));
          if (quaySpan<.002) grit=quayGrain(p*287.)*(1.-smoothstep(.00065,.002,quaySpan));
          float grain=.15*wash+.21*chips.x+.23*grit.x;
          diffuseColor.rgb*=1.+quayNear*(grain*(1.-.5*gap)+.10*block*(1.-gap)-.25*gap-vec3(.179,.151,.167)*damp);
          vec2 bevel=max(vec2(0.),1.-abs(abs(d)-.008)/.005)*(1.-smoothstep(vec2(.0015),vec2(.006),quayPixel));
          quaySlope=quayNear*(-.18*sign(d)*bevel-(.048*chips.yz*rot+.035*grit.yz)*(1.-.5*gap));
          quayRough=quayNear*(.058-.11*damp+.033*gap-.12*grain);
        }
      }
    `).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+quayRough,0.,1.);
    `).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (dot(quaySlope,quaySlope)>0.) {
        vec3 up=viewMatrix[1].xyz;
        normal=normalize(normal+quaySlope.x*cross(up,normal)+quaySlope.y*up);
      }
    `).replace('#include <lights_physical_fragment>', `
      metalnessFactor+=quayMetal;
      // Local reflected light follows the existing night switch. The lens
      // and the original distant strip keep their measured radiance.
      vec3 warmReturn=quayLamp
        ? mix(totalEmissiveRadiance,vec3(dot(totalEmissiveRadiance,vec3(.2126,.7152,.0722))),.5)
        : totalEmissiveRadiance*vec3(1.,.68,.42);
      totalEmissiveRadiance=totalEmissiveRadiance*quayEmission+warmReturn*quayBounce;
      #include <lights_physical_fragment>
    `);
  };
  m.customProgramCacheKey = () => key+'-quay-pair-v2';
}

type Finishes = { stone: THREE.Material; glass: THREE.Material; frame: THREE.Material; trim: THREE.Material };

// A segmental arch is cut out of a real spandrel. The glazing sits behind
// the reveals. Each mullion terminates on the same circle as the intrados.
export function archedBay(g: CityGeometry, face: Face, m: Finishes,
  width: number, y: number, h: number, inset: number, rise: number, columns: number, rows: number) {
  const r = (width * width / 4 + rise * rise) / (2 * rise), centre = y + h - r;
  const theta = Math.asin(width / (2 * r));
  const crown = (x: number) => centre + Math.sqrt(Math.max(0, r * r - x * x));
  const opening = new THREE.Shape();
  opening.moveTo(-width / 2, y);
  opening.lineTo(-width / 2, y + h - rise);
  opening.absarc(0, centre, r, Math.PI / 2 + theta, Math.PI / 2 - theta, true);
  opening.lineTo(width / 2, y); opening.closePath();
  onFace(g, face, new THREE.ExtrudeGeometry(opening, { depth: .065, bevelEnabled: false, curveSegments: 6 })
    .translate(0, 0, -inset), m.glass);
  const spandrel = new THREE.Shape();
  spandrel.moveTo(-width / 2, y + h + .42);
  spandrel.lineTo(-width / 2, y + h - rise);
  spandrel.absarc(0, centre, r, Math.PI / 2 + theta, Math.PI / 2 - theta, true);
  spandrel.lineTo(width / 2, y + h + .42); spandrel.closePath();
  onFace(g, face, new THREE.ExtrudeGeometry(spandrel, { depth: inset, bevelEnabled: false, curveSegments: 6 })
    .translate(0, 0, -inset), m.stone);
  const surround = new THREE.Shape();
  surround.absarc(0, centre, r, Math.PI / 2 + theta, Math.PI / 2 - theta, true);
  surround.absarc(0, centre, r + .17, Math.PI / 2 - theta, Math.PI / 2 + theta, false);
  surround.closePath();
  onFace(g, face, new THREE.ExtrudeGeometry(surround, { depth: .21, bevelEnabled: false, curveSegments: 6 })
    .translate(0, 0, -.03), m.trim);
  for (const sign of [-1, 1]) {
    const height = h - rise;
    panel(g, face, [.19, height, .23], [sign * (width / 2 + .084), y + height / 2, .066], m.trim);
  }
  panel(g, face, [width + .49, .2, inset + .29], [0, y - .08, .13 - inset / 2], m.trim);
  panel(g, face, [.31, .66, .36], [0, y + h + .04, .17], m.trim);
  for (let k = 0; k <= columns; k++) {
    const x = width * (k / columns - .5), height = crown(x) - y;
    panel(g, face, [.069, height, .13], [x, y + height / 2, .11 - inset], m.frame);
  }
  for (let k = 1; k <= rows; k++) {
    const level = y + k / rows * (h - rise);
    panel(g, face, [width, .077, .145], [0, level, .11 - inset], m.frame);
  }
}

// Brushed metal roof pans, with a fine standing seam and a wider cross
// joint. Filter both patterns using their projected size in the viewport.
export function sheetMetal(m:THREE.Material) {
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey='pudong-roof-trays-v1';
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    const varying='varying vec2 trayPlan;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntrayPlan=position.xz;');
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 tray=vec2(dot(trayPlan,vec2(.953,-.303)),dot(trayPlan,vec2(.303,.953)))/vec2(.687,3.226);
      vec2 trayD=max(vec2(.001),fwidth(tray));
      vec2 trayLine=vec2(.041,.01);
      vec2 trayGap=min(trayLine/trayD,clamp(.5+(.5*trayLine-abs(fract(tray+.5)-.5))/trayD,0.,1.));
      trayGap*=1.-smoothstep(vec2(.28),vec2(.89),trayD);
      float trayGrain=fract(sin(dot(floor(tray),vec2(27.43,13.59)))*7921.10);
      diffuseColor.rgb*=1.-.36*max(trayGap.x,trayGap.y)+.071*(trayGrain-.5)*(1.-smoothstep(.23,.95,trayD.x));
    `);
  };
  m.customProgramCacheKey=()=>'pudong-roof-trays-v1';
  return m;
}
