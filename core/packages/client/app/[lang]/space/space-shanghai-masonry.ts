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
