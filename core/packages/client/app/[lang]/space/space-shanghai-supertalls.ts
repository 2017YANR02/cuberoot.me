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
    shader.fragmentShader = 'varying vec2 towerUV; uniform sampler2D towerWindows;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 grid=towerUV/vec2(${panel.toFixed(3)},${floor.toFixed(3)});
      vec2 footprint=max(fwidth(grid),vec2(.0001));
      vec2 edge=min(fract(grid),1.-fract(grid));
      vec2 line=(1.-smoothstep(vec2(.022),vec2(.022)+footprint,edge));
      vec2 resolved=1.-smoothstep(vec2(.18),vec2(.7),footprint);
      line=mix(vec2(.044),line,resolved);
      float frame=max(line.x*${horizontal ? '.38' : '.75'},line.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.6,.59),frame*.8);
      float lit=texture2D(towerWindows,grid/vec2(32.,64.)).r;
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.82,.6)*lit*(1.-frame)*cityNight*.14;');
  };
  m.customProgramCacheKey = () => `${key}-supertall-glass-${floor}-${panel}-${horizontal}`;
  return m;
}

export function createShanghaiSupertalls(material: MaterialFactory, _windows: THREE.Texture) {
  const root = new THREE.Group(); root.name = 'Shanghai supertall reconstructions';
  root.add(jinMao(material), financialCenter(material), shanghaiTower(material)); return root;
}
