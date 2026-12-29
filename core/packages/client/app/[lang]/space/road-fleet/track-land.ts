import * as THREE from 'three';
import { trackAtmosphere } from './track-sky';

// Use periodic octaves so both sides of the 360-degree skyline meet at
// the same height and slope, including the view in the rear mirrors.
function relief(t: number, period: number) {
  const x = t * period, i = Math.floor(x), f = x - i;
  const sample = (n: number) => {
    const v = Math.sin(THREE.MathUtils.euclideanModulo(n,period) * 23.145 + 11) * 12539.56;
    return v - Math.floor(v);
  };
  return THREE.MathUtils.lerp(sample(i), sample(i + 1), f*f*(3-2*f));
}

// Both the salt and the lower slopes disappear into this layer of dust.
const dustLight = new THREE.Color(0xd8d5cd);

function ridge(map: THREE.Texture, horizon: boolean) {
  const points: number[] = [], colors: number[] = [], indices: number[] = [], strata: number[] = [];
  const count = horizon ? 864 : 624, levels = horizon ? 5 : 7;
  const peak = levels - (horizon ? 1 : 2);
  const sun = new THREE.Vector3(-44,58,-38).normalize();
  const along = new THREE.Vector3(), rise = new THREE.Vector3(), start = new THREE.Vector3();
  const rock = new THREE.Color();

  // The far crest and a separate line of spurs frame a low pass over
  // the straight. Only the two side fans are fixed in track coordinates.
  function bank(layer: 'crest' | 'spur' | -1 | 1) {
    const crest = layer === 'crest', spur = layer === 'spur';
    const offset = points.length / 3;
    const shade = new THREE.Color(crest ? 0x51627b : spur ? 0x727784 : 0x877a78);
    const lit = new THREE.Color(crest ? 0x8595a3 : spur ? 0xb3a796 : 0xcdb491);
    for (let i = 0; i <= count; i++) {
      const t = horizon && i === count ? 0 : i / count;
      const a = t * Math.PI * 2;
      const p = t + (crest ? 0 : spur ? .371 : layer === 1 ? .122 : .863);
      const reliefScale = .48*relief(p,17) + .27*relief(p,39) + .16*relief(p,90)
        + .065*relief(p,204) + .025*relief(p,419);
      // Offset the two valleys and let eroded shoulders cross the track
      // axis so that the layers never form concentric arcs.
      const axis = Math.sin(a) + (crest ? .094 : -.086)*Math.cos(a) + .19*(relief(p,25)-.5) + .14*(relief(p,45)-.5);
      const pass = THREE.MathUtils.smoothstep(Math.abs(axis),0,.43);
      const ledges = .46*relief(p,57) + .22*relief(p,137) + .18*relief(p,300)
        + .14*Math.abs(2*relief(p,236)-1);
      const toe = crest ? 2030 : spur ? 1610 : 276 + 215*relief(p,13);
      const depth = crest ? 560 : spur ? 385 : 349;
      // Even at full chase-camera lift the cap starts above the 0.8°
      // horizon, clear of the lower hemisphere used by the light probe.
      const summit = crest ? 48 + (19 + 286*pass)*reliefScale + 109*ledges
        : spur ? 8 + (19 + 173*pass)*reliefScale*relief(p,11) + 43*ledges
        : 7 + 163*reliefScale*relief(p,16) + 26*ledges;
      const drift = .013*(relief(p,13)-.5) + .009*(relief(p,37)-.5);
      for (let j = 0; j < levels; j++) {
        const h = j / peak;
        const course = t + (1-h)*drift;
        const channel = p + (1-h)*(.024*relief(p,27)-.014);
        const fold = .68*relief(channel,53) + .32*relief(channel,166) - .5;
        const distance = toe + h*depth - 144*fold*(1-h);
        const y = h>1 ? -1 : -1 + summit * h**1.55 * (1 + 1.65*fold*(1-h));
        if (typeof layer === 'number') points.push(layer*distance,y,3600 - course*19200);
        else points.push(Math.sin(course*2*Math.PI)*distance,y,Math.cos(course*2*Math.PI)*distance);
        // Fold the rock texture at the flanks to avoid a seam astern.
        strata.push(horizon ? 15400*Math.abs((t+.25)%1-.5) : 19200*t,y);
        if (i && j) {
          const k = offset + i * levels + j;
          indices.push(k-levels-1, k-1, k, k-levels-1, k, k-levels);
        }
      }
    }
    // Bake the sunlight from the actual slope instead of painting a
    // vertical streak from each summit all the way down to the lake bed.
    for (let i = 0; i <= count; i++) {
      const prev = i ? i-1 : horizon ? count-1 : 0;
      const next = i < count ? i+1 : horizon ? 1 : count;
      for (let j = 0; j < levels; j++) {
        const k = offset + i*levels + j;
        along.fromArray(points,3*(offset+next*levels+j)).sub(start.fromArray(points,3*(offset+prev*levels+j)));
        rise.fromArray(points,3*(j < peak ? k+1 : k)).sub(start.fromArray(points,3*(j ? k-1 : k)));
        const normal = along.cross(rise);
        normal.y *= crest ? .72 : .39;
        normal.normalize();
        const exposure = Math.max(0,normal.dot(sun) * (normal.y < 0 ? -1 : 1));
        const dust = 1 - THREE.MathUtils.smoothstep(points[3*k+1],0,crest ? 95 : 44);
        rock.copy(shade).lerp(lit,exposure).lerp(dustLight,dust);
        colors.push(rock.r,rock.g,rock.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  if (horizon) {
    bank('crest');
    bank('spur');
    // Duplicate the crest so a hard material boundary meets the actual
    // silhouette without a second mesh, depth overlap or a seam in the fog.
    const apex = points.length / 3;
    points.push(0,2240,0);
    colors.push(1,1,1);
    strata.push(0,0);
    for (let i=0;i<=count;i++) {
      const k = ((i+1)*levels-1)*3;
      points.push(points[k],points[k+1],points[k+2]);
      colors.push(1,1,1);
      strata.push(0,0);
      if (i) indices.push(apex,apex+i,apex+i+1);
    }
    const sky = new Uint8Array(points.length/3);
    sky.fill(1,apex);
    g.setAttribute('cap', new THREE.BufferAttribute(sky,1));
  } else {
    bank(-1);
    bank(1);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(strata,2));
  g.setIndex(indices);
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, map });
  const skyMap = {value:null as THREE.Texture | null};
  m.onBeforeCompile = shader => {
    const strataLight = /* glsl */ `
      vec2 bed = vMapUv;
      float fault = texture2D(map,bed*vec2(.000012,.000036)).r-.5;
      bed += vec2(.49*bed.y + 47.*fault, .07*bed.x + 15.*fault);
      float rock = texture2D(map,bed*vec2(.000054,.000109)).r-.5;
      bed.y += 9.*rock;
      float cut = texture2D(map,bed*vec2(.00014,.00042)).r-.5;
      float sand = texture2D(map,bed*.00067).r-.5;
      float shadow = .21*rock + .165*cut + .16*fault + .13*sand;
      diffuseColor.rgb *= 1.+shadow*smoothstep(2.,41.,vMapUv.y);
    `;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      horizon ? 'if (rimRay.w < .5) {' + strataLight + '}' : strataLight);
    if (!horizon) {
      // Keep the side hills anchored to the course, tapering only the
      // distant tails into dust before they intersect the movable rim.
      shader.uniforms.dustLight = {value:dustLight};
      shader.vertexShader = 'uniform vec3 dustLight;\n' + shader.vertexShader
        .replace('#include <begin_vertex>', /* glsl */ `
          #include <begin_vertex>
          float fade = smoothstep(1050.,1530.,distance(transformed.xz,cameraPosition.xz));
          transformed.y = mix(transformed.y,-1.,fade);
          vColor.rgb = mix(vColor.rgb,dustLight,fade);
          vMapUv.y = transformed.y;
        `);
      return;
    }
    shader.uniforms.lakeSky = skyMap;
    const direction = 'varying vec4 rimRay;\n';
    shader.vertexShader = direction+'attribute float cap;\n'+shader.vertexShader
      .replace('#include <begin_vertex>', /* glsl */ `
        #include <begin_vertex>
        transformed.xz += cameraPosition.xz;
        rimRay = vec4(transformed-cameraPosition,cap);
      `);
    shader.fragmentShader = direction+'uniform sampler2D lakeSky;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>', /* glsl */ `
        if (rimRay.w>.5) outgoingLight = texture2D(lakeSky,equirectUv(normalize(rimRay.xyz))).rgb;
        #include <opaque_fragment>
      `)
      .replace('#include <fog_fragment>', 'if (rimRay.w<.5) {\n#include <fog_fragment>\n}');
  };
  m.customProgramCacheKey = () => horizon ? 'salt-rim' : 'salt-hills';
  const mesh = new THREE.Mesh(g, m);
  mesh.name = horizon ? 'Basin rim' : 'Alluvial fans';
  mesh.frustumCulled = !horizon;
  if (horizon) mesh.onBeforeRender = (_renderer,scene) => {
    skyMap.value = trackAtmosphere(scene) ?? null;
  };
  return mesh;
}

export function terrain(root: THREE.Group, map: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ map, roughness: .97, color: 0xddd7cb });
  m.onBeforeCompile = shader => {
    shader.uniforms.dustLight = {value:dustLight};
    shader.fragmentShader = 'uniform vec3 dustLight;\n' + shader.fragmentShader
      .replace('#include <map_fragment>', /* glsl */ `
        float silt = texture2D(map, vMapUv * vec2(.000035,.000079)).r-.5;
        float crust = texture2D(map, vMapUv * vec2(.00047,.0011)).r-.5;
        float salt = texture2D(map, vMapUv * .007).r-.5;
        float wash = smoothstep(.07,.38,silt+.22*crust);
        diffuseColor.rgb *= (1. + .23*crust + .25*salt) * mix(vec3(1.),vec3(.76,.70,.63),wash);
      `)
      .replace('#include <opaque_fragment>', /* glsl */ `
        float haze = smoothstep(90.,425.,distance(cameraPosition.xz,vMapUv));
        outgoingLight = mix(outgoingLight,dustLight,haze);
        #include <opaque_fragment>
      `);
  };
  m.customProgramCacheKey = () => 'salt-flats';
  // Cut out the straight instead of hiding a coincident surface below it.
  const p: number[] = [], uv: number[] = [], indices: number[] = [];
  function ground(x0: number, x1: number, z0: number, z1: number) {
    const i = p.length / 3;
    for (const x of [x0, x1]) for (const z of [z0, z1]) {
      p.push(x, -.015, z); uv.push(x, z);
    }
    indices.push(i,i+1,i+2, i+2,i+1,i+3);
  }
  ground(-5500,-16,-17600,5600);
  ground(16,5500,-17600,5600);
  ground(-16,16,100,5600);
  ground(-16,16,-17600,-12100);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const salt = new THREE.Mesh(g, m);
  salt.receiveShadow = true;
  salt.name = 'Dry lake bed';
  root.add(salt, ridge(map, false), ridge(map, true));
}
