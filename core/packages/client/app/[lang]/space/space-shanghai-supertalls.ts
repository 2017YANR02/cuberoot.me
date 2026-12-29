import { gridFilter } from './space-shanghai-grid-filter';
import { financialCenter } from './space-shanghai-swfc';
import { shanghaiTower } from './space-shanghai-tower';
import * as THREE from 'three';
import type { MaterialFactory } from './space-shanghai-geometry';
import { jinMao } from './space-shanghai-jinmao';

export function glazing(material: MaterialFactory, windows: THREE.Texture, color: number, floor: number, panel: number, horizontal = false) {
  const m = material(color, .38, .3, .001);
  const compile = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.uniforms.towerWindows = { value: windows };
    shader.vertexShader = 'varying vec2 towerUV;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntowerUV=uv;');
    shader.fragmentShader = gridFilter + /* glsl */ `
      varying vec2 towerUV;
      uniform sampler2D towerWindows;
      // A small, deterministic hash keeps the night pattern stable while the
      // camera moves. It breaks the former wall of equally warm panes without
      // introducing a second texture or per-instance uniforms.
      float towerHash(vec2 p) {
        p = fract(p * vec2(.1031, .11369));
        p += dot(p, p.yx + 33.33);
        return fract((p.x + p.y) * p.x);
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 grid=towerUV/vec2(${panel.toFixed(3)},${floor.toFixed(3)});
      vec2 line=vec2(gridLine(grid.x,.044),gridLine(grid.y,.044));
      float frame=max(line.x*${horizontal ? '.38' : '.75'},line.y);
      float footprint=max(fwidth(grid.x),fwidth(grid.y));
      float resolved=1.-smoothstep(.18,.7,footprint);
      // Keep the spandrel darker than the glass, with a soft AA transition
      // when the facade is far enough away for several floors per pixel.
      float spandrel=gridCoverage(grid.y-.86,.065,fwidth(grid.y))*resolved;
      float crownBand=1.-smoothstep(${Math.max(0, floor - 1.15).toFixed(3)},${Math.max(.01, floor).toFixed(3)},grid.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.6,.59),frame*.8);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.29,.32),spandrel*.34);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.76,.76),crownBand*.06*resolved);
      float lit=texture2D(towerWindows,grid/vec2(32.,64.)).r;
      vec2 cell=floor(grid);
      float paneHash=towerHash(cell+vec2(${(panel * .37).toFixed(3)},${(floor * .19).toFixed(3)}));
      float floorHash=towerHash(vec2(cell.y*.23+${(panel * .11).toFixed(3)},${(floor * .07).toFixed(3)}));
      float paneOn=mix(.54,1.,smoothstep(.19,.83,paneHash));
      float floorOn=mix(.72,1.12,smoothstep(.26,.78,floorHash));
      float sharp=mix(.42,1.,resolved);
      float warm=towerHash(cell+vec2(7.31,19.17));
      vec3 lampColor=mix(vec3(1.,.58,.28),vec3(.62,.79,1.),smoothstep(.58,.84,warm));
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // Pane-level occupancy follows the authored texture, then receives a
      // stable floor and temperature variation. Recesses and mullions stay
      // dark, while unresolved distant panes converge toward their mean.
      float towerLight=lit*paneOn*floorOn*sharp*(1.-frame)*(1.-spandrel*.55);
      totalEmissiveRadiance+=lampColor*towerLight*cityNight*(.105+.06*resolved);
    `);
  };
  m.customProgramCacheKey = () => `${key}-supertall-glass-${floor}-${panel}-${horizontal}`;
  return m;
}

// Procedural towers use the common curtain and tower materials. Add a subtle
// shared variation here so their night panes match exported landmark assets.
function detailProceduralGlazing(material: THREE.Material) {
  const id = String(material.userData.spaceShaderKey ?? '');
  if (!/^pudong-glass-(?:swfc|foyer|grand|lantern|apartment|room|guestbay|tower-inner)-v1$/.test(id) || material.userData.supertallNightDetail) return;
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.vertexShader = 'varying vec2 supertallDetailUV;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsupertallDetailUV=uv;');
    shader.fragmentShader = `varying vec2 supertallDetailUV;
      float supertallHash(vec2 p) {
        p=fract(p*vec2(.1031,.11369)); p+=dot(p,p.yx+33.33);
        return fract((p.x+p.y)*p.x);
      }
    ` + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 supertallCell=floor(supertallDetailUV*vec2(64.,128.));
      float supertallPixel=max(fwidth(supertallDetailUV.x*64.),fwidth(supertallDetailUV.y*128.));
      float supertallSharp=1.-smoothstep(.16,.7,supertallPixel);
      float supertallBand=1.-smoothstep(.018,.018+fwidth(supertallDetailUV.y*80.),abs(fract(supertallDetailUV.y*80.)-.5));
      float supertallPane=supertallHash(supertallCell+vec2(11.3,19.7));
      float supertallFloor=supertallHash(vec2(supertallCell.y*.17,7.31));
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.72,supertallBand*.16*supertallSharp);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float supertallOn=mix(.48,1.,smoothstep(.19,.83,supertallPane));
      supertallOn*=mix(.72,1.12,smoothstep(.25,.79,supertallFloor));
      supertallOn*=mix(.42,1.,supertallSharp)*(1.-supertallBand*.72);
      float supertallWarm=supertallHash(supertallCell+vec2(7.31,19.17));
      vec3 supertallLamp=mix(vec3(1.,.58,.28),vec3(.62,.79,1.),smoothstep(.58,.84,supertallWarm));
      totalEmissiveRadiance+=supertallLamp*supertallOn*cityNight*.018;
    `);
  };
  material.customProgramCacheKey = () => `${key}-supertall-night-v2`;
  material.userData.supertallNightDetail = true;
}

export function createShanghaiSupertalls(material: MaterialFactory, _windows: THREE.Texture) {
  const root = new THREE.Group(); root.name = 'Shanghai supertall reconstructions';
  root.add(jinMao(material), financialCenter(material), shanghaiTower(material));
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    for (const value of Array.isArray(object.material) ? object.material : [object.material]) detailProceduralGlazing(value);
  });
  return root;
}
