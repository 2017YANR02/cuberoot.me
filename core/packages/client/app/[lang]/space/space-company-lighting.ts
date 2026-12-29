import { Box3, InstancedMesh, LinearMipmapLinearFilter, Matrix4, Mesh, MeshStandardMaterial, Vector3, type Object3D, type ShaderMaterial } from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { interiorMirrorPlanes } from './space-planar-reflections';
import roomCameras from './space-room-cameras.json';

// Millimetre-scale aggregate in the landing. Fade the chips according to
// their screen footprint before they become isolated sparkling pixels.
const terrazzo = `
  float x5Chip(vec2 point, float width) {
    vec3 key = fract(floor(point).xyx * vec3(.1031, .1030, .0973));
    key += dot(key, key.yzx + 33.33);
    vec3 chip = fract((key.xxy + key.yzz) * key.zyx);
    vec2 delta = fract(point) - (.23 + .54 * chip.xy);
    float d = max(abs(delta.y - .4 * delta.x), abs(delta.x) + .3 * abs(delta.y));
    float mask = 1. - smoothstep(.117 - width, .117 + width, d);
    return (.52 - chip.z) * mask * (1. - smoothstep(.14, .49, width));
  }
`;

/** The tiled landing and the parquet share a single plane. Blur the actual
 * reflected scene across the varnish and preserve the much sharper grout
 * and contact shading from the original material. Only the glassy top coat
 * changes with the viewer. No reflection is drawn onto the carpet or rug. */
export function companyFloorGloss(objects: Object3D[], create: () => Reflector) {
  const bounds = new Box3(), receivers = new Set<MeshStandardMaterial>();
  for (const obj of objects) {
    if (!(obj instanceof Mesh) || !(obj.material instanceof MeshStandardMaterial)) continue;
    const { spaceContact, spaceFinish } = obj.material.userData;
    if (!spaceContact || obj.material.userData.spaceFurnitureAO || (spaceFinish !== 'parquet' && spaceFinish !== 'stone')) continue;
    receivers.add(obj.material);
    bounds.expandByObject(obj);
  }
  if (!receivers.size) return;
  const probe = create();
  probe.userData.x5FloorGloss = true;
  const size = bounds.getSize(new Vector3());
  bounds.getCenter(probe.position);
  probe.position.y = bounds.max.y;
  probe.scale.set(size.x, size.z, 1);
  probe.rotation.x = -Math.PI / 2;
  probe.updateMatrixWorld();
  probe.renderOrder = -1000;
  // Only the pre-pass is needed. The authored floor performs the shading.
  probe.geometry.setDrawRange(0, 0);
  const target = probe.getRenderTarget();
  target.texture.minFilter = LinearMipmapLinearFilter;
  target.texture.generateMipmaps = true;
  const inverse = probe.matrixWorld.clone().invert();
  const transform = new Matrix4();
  const origin = new Vector3(0, -100, 0);
  const render = probe.onBeforeRender;
  probe.onBeforeRender = (...args) => {
    // Never sample the render target while it is being written, even if
    // a piece of trim or a tile lip remains above the clipping plane.
    for (const receiver of receivers) receiver.visible = false;
    try {
      render.apply(probe, args);
      const uniforms = (probe.material as ShaderMaterial).uniforms;
      transform.multiplyMatrices(uniforms.textureMatrix.value, inverse);
      origin.setFromMatrixPosition(args[2].matrixWorld);
    } finally {
      for (const receiver of receivers) receiver.visible = true;
    }
  };
  for (const receiver of receivers) {
    const compile = receiver.onBeforeCompile, key = receiver.customProgramCacheKey();
    const tile = receiver.userData.spaceFinish === 'stone';
    receiver.onBeforeCompile = (shader, renderer) => {
      compile.call(receiver, shader, renderer);
      shader.uniforms.x5Floor = {value: target.texture};
      shader.uniforms.x5Reflect = {value: transform};
      shader.uniforms.x5Eye = {value: origin};
      shader.fragmentShader = `
        uniform sampler2D x5Floor;
        uniform mat4 x5Reflect;
        uniform vec3 x5Eye;
        ${tile ? terrazzo : ''}
      ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 viewX5 = (vec4(vViewPosition, 0.) * viewMatrix).xyz;
        vec3 floorX5 = cameraPosition - viewX5;
        ${tile ? `
          float pixel = max(.00001, length(fwidth(floorX5.xz)) * .45);
          float coarse = x5Chip(floorX5.xz * 30., pixel * 30.);
          float fine = x5Chip(floorX5.xz * 94., pixel * 94.);
          outgoingLight *= 1. + coarse * .44 + fine * .32;
        ` : ''}
        if (abs(floorX5.y) < .002 && distance(x5Eye, cameraPosition) < .001) {
          vec4 lookup = x5Reflect * vec4(floorX5, 1.);
          float nv = saturate(normalize(viewX5).y);
          float fresnel = .04 + .96 * pow(1. - nv, 5.);
          vec3 nFloor = (vec4(normal, 0.) * viewMatrix).xyz;
          vec2 q = lookup.xy / max(.0001, lookup.w) + nFloor.xz * .083;
          float mip = ${tile ? '1.05' : '2.39'} + 1.25 * (1. - nv);
          vec3 reflected = textureLod(x5Floor, q, mip).rgb;
          vec2 border = min(q, 1. - q);
          float fade = smoothstep(0., .045, min(border.x, border.y));
          float weight = fade * min(${tile ? '.42' : '.38'}, fresnel * ${tile ? '1.55' : '2.08'});
          outgoingLight = mix(outgoingLight, min(reflected, vec3(${tile ? '4.' : '2.6'})), weight * ambientOcclusion);
        }
        #include <opaque_fragment>`);
    };
    receiver.customProgramCacheKey = () => key + '-x5-coat-' + tile;
  }
}

// Project a vertical emitter onto the horizontal receiver. Work in the
// emitter-to-eye cross section so a change in viewpoint moves the image,
// including its near and far limits. No texture capture or extra render pass.
const projection = `
  vec3 x5Projection(vec2 delta, vec2 axis, float distanceToEye, float eyeHeight) {
    float along = dot(delta, axis);
    float alongNorm = clamp(along / distanceToEye, 0., 1.);
    float side = abs(dot(delta, vec2(axis.y, -axis.x)));
    return vec3(side, along * eyeHeight / max(.001, distanceToEye - along), alongNorm);
  }`;

const lantern = `
  uniform vec4 x5Lantern;
  uniform vec2 x5Edge;
  vec3 x5Bounce(vec3 p, vec3 light) {
    float h = cameraPosition.y - p.y;
    if (abs(p.y - .75) > .001 || h <= 0.) return light;
    vec2 eye = cameraPosition.xz - x5Lantern.xy;
    float d = max(length(eye), .001);
    vec2 axis = eye / d;
    vec3 hit = x5Projection(p.xz - x5Lantern.xy, axis, d, h);
    float width = .44 * (abs(dot(axis, x5Edge)) + abs(dot(axis, vec2(x5Edge.y, -x5Edge.x)))) * (1. - hit.z);
    float top = x5Lantern.w - p.y;
    float spread = width + .018 + .18 * clamp(hit.y, .0, top);
    float blur = spread * spread / (hit.x * hit.x + spread * spread);
    float a = blur * smoothstep(x5Lantern.z - p.y, .044, hit.y) * (1. - smoothstep(top - .069, top + .14, hit.y))
      * (1. - smoothstep(.34, .95, h/d));
    return light + vec3(1.19, .065, .042) * a * blur;
  }`;

const cooler = `
  uniform vec4 x5StripA, x5StripB;
  float x5StripImage(vec3 p, vec4 source) {
    vec2 eye = cameraPosition.xz - source.xy;
    float d = max(.001, length(eye));
    vec3 hit = x5Projection(p.xz - source.xy, eye/d, d, cameraPosition.y);
    // The varnish scatters the reflected strips with distance from the sill.
    float width = .036 + .103 * min(hit.z * d, 3.);
    float falloff = width * width / (hit.x * hit.x + width * width);
    float lamp = smoothstep(source.z - .26, source.z + .18, hit.y)
      * (1. - smoothstep(source.w - .24, source.w + .47, hit.y));
    return lamp * falloff * falloff * .2 / (width + .065);
  }
  vec3 x5Bounce(vec3 p, vec3 light) {
    if (abs(p.y) > .001 || cameraPosition.y < .001) return light;
    vec2 axis = normalize(x5StripB.xy - x5StripA.xy);
    vec2 front = vec2(-axis.y, axis.x);
    vec2 delta = p.xz - .5 * (x5StripA.xy + x5StripB.xy);
    float d = dot(front, delta), lateral = abs(dot(axis, delta));
    if (d <= 0. || d > 4.5 || lateral > 4.25) return light;
    vec2 eye = cameraPosition.xz - .5 * (x5StripA.xy + x5StripB.xy);
    float mask = smoothstep(.22, .61, dot(front, eye) / max(.001, length(eye)))
      * (1. - smoothstep(2.25, 4.5, d)) * (1. - smoothstep(2.25, 4.25, lateral));
    float sheen = x5StripImage(p, x5StripA) + x5StripImage(p, x5StripB);
    return light + vec3(.17, .32, .54) * sheen * mask;
  }`;

/** Cycles sampled the occluded hemisphere above fixed X5 surfaces. Three
 * already handles indirect light. The large ceiling panels also fill that
 * hemisphere, but RectAreaLight cannot cast shadow maps. Approximate only
 * that missing part. Keep a bounce floor under the darkest contacts. */
export function companyContact(material: MeshStandardMaterial) {
  const tags = material.userData;
  if (!tags.spaceContact || !material.aoMap) return;
  material.aoMap.anisotropy = 4;
  // A fabric fold or cabinet return also receives light reflected by the
  // opposite surface. Keep its indirect fill independent of the floor.
  if (tags.spaceFurnitureAO) material.aoMapIntensity = .62;
  const compile = material.onBeforeCompile;
  const program = material.customProgramCacheKey();
  const fabric = tags.spaceFinish === 'carpet' || Boolean(tags.spaceFurnitureAO);
  const bounce = tags.spaceLantern && tags.spaceLanternEdge ? 'lantern'
    : tags.spaceCoolerA && tags.spaceCoolerB ? 'cooler' : undefined;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      #ifdef USE_AOMAP
        { float x5SkyFraction = saturate(ambientOcclusion);
        reflectedLight.directDiffuse *= ${fabric ? '.10 + .90 * x5SkyFraction * sqrt(x5SkyFraction)' : '.055 + .945 * x5SkyFraction * x5SkyFraction'};
        reflectedLight.directSpecular *= .095 + .905 * x5SkyFraction; }
      #endif
    `);
    if (bounce) {
      if (bounce === 'lantern') {
        shader.uniforms.x5Lantern = { value: tags.spaceLantern };
        shader.uniforms.x5Edge = { value: tags.spaceLanternEdge };
      } else {
        shader.uniforms.x5StripA = { value: tags.spaceCoolerA };
        shader.uniforms.x5StripB = { value: tags.spaceCoolerB };
      }
      shader.fragmentShader = [projection, bounce === 'lantern' ? lantern : cooler, ''].join('\n') +
        shader.fragmentShader.replace('#include <opaque_fragment>', `
          vec3 x5Point = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
          outgoingLight = x5Bounce(x5Point, outgoingLight);
          #include <opaque_fragment>`);
    }
  };
  material.customProgramCacheKey = () => program + '-x5-contact-v2-' + fabric + '-' + bounce;
}

/**
 * The dressing alcove has two perpendicular mirrors. Each sees the back
 * of the other when the room hides all the other reflectors. Put just
 * that pane back into its neighbour's pass. Both directions share one
 * target, hidden in the main camera and inside its own last bounce.
 */
export function companyMirrorCorner(mirrors: Reflector[]) {
  const face = mirrors.find(m => m.userData.spaceId === 'root/x5/reflection/1');
  const edge = mirrors.find(m => m.userData.spaceId === 'root/x5/reflection/2');
  if (!face || !edge || !face.parent || face.parent !== edge.parent) return;
  const pane = new Reflector(edge.geometry, {
    textureWidth: 384, textureHeight: 384, color: 0xb5b7b6, multisample: 0,
  });
  pane.visible = false;
  pane.matrixAutoUpdate = false;
  face.parent.add(pane);
  const projection = new Matrix4(), oblique = new Matrix4();
  const last = pane.onBeforeRender;
  pane.onBeforeRender = (...args) => {
    // The first pass already has an oblique near plane. Start with the
    // original lens before clipping to the second sheet of glass.
    const lens = args[2].projectionMatrix;
    oblique.copy(lens);
    lens.copy(projection);
    try { last.apply(pane, args); }
    finally { lens.copy(oblique); }
  };
  for (const [a, b] of [[face, edge], [edge, face]]) {
    const render = a.onBeforeRender;
    a.onBeforeRender = (...args) => {
      pane.geometry = b.geometry;
      pane.matrix.copy(b.matrix);
      pane.matrixWorld.copy(b.matrixWorld);
      projection.copy(args[2].projectionMatrix);
      pane.visible = b.visible;
      try { render.apply(a, args); }
      finally { pane.visible = false; }
    };
  }
  return () => {
    pane.removeFromParent();
    pane.dispose();
  };
}

/** Tinted double glazing observed behind the shelf. The lowest panel is
 * backed by a dark spandrel. The clear upper lights show bright reflected
 * ceiling panels, with a separate, much darker opening above the transom. */
export function companyWindow(material: ShaderMaterial) {
  material.fragmentShader = material.fragmentShader.replace('void main() {', `
    vec3 x5Glazing(vec3 incoming, vec2 lookup) {
      float y = vMirrorWorld.y;
      float clear = smoothstep(.78, .84, y);
      float top = smoothstep(1.61, 1.88, y) * (1. - smoothstep(2.33, 2.424, y));
      float lamp = smoothstep(1.25, 3.0, dot(incoming, vec3(.2126, .7152, .0722)));
      vec3 eye = cameraPosition - vMirrorWorld;
      vec3 ray = normalize(eye);
      float cosTheta = abs(ray.z);
      float angle = 1. - cosTheta;
      float middle = mix(uPolish * .88, .235, smoothstep(.03, .27, angle));
      float glass = mix(mix(.019, middle, clear), mix(.23, .50, lamp), top);
      float transom = smoothstep(2.33, 2.424, y);
      float weight = mix(mix(glass, .033 + .86 * clear, pow(angle, 4.)), mix(.012, .002, lamp), transom);
      // The faint reflection from the second pane separates most when
      // looking along the sill. Reuse the same mirror, including in motion.
      vec2 drift = vec2(ray.x, -ray.y) * .006 / (1. + length(eye));
      vec3 ghost = texture2D(tDiffuse, lookup + drift).rgb;
      vec2 blur = uTexel * vec2(1.75, 2.1);
      vec3 soft = .25 * (texture2D(tDiffuse, lookup + blur).rgb + texture2D(tDiffuse, lookup - blur).rgb
        + texture2D(tDiffuse, lookup + vec2(blur.x,-blur.y)).rgb + texture2D(tDiffuse, lookup + vec2(-blur.x,blur.y)).rgb);
      vec3 reflected = mix(mix(incoming, ghost, .22), soft, .61 - .44 * top);
      vec3 tint = vec3(.029, .044, .037) * mix(.49, 1., clear) * (1. - .82 * transom);
      return tint + mix(color * .20, reflected * vec3(.97, 1., 1.), weight);
    }
    void main() {`).replace('mix(color * 0.28, base.rgb, uPolish)',
    'x5Glazing(base.rgb, uv)');
}

// Use the installed fittings, including their actual placement in the angled
// gallery. The compact room instances the lenses. In the GLB the downward
// faces of all the lenses are packed in one mesh, in no guaranteed order.
function diffuserCenters(mesh: Mesh, across: number) {
  const centers: Vector3[] = [];
  if (mesh instanceof InstancedMesh) {
    const instance = new Matrix4();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, instance);
      centers.push(new Vector3(0, -.5, 0).applyMatrix4(instance).applyMatrix4(mesh.matrixWorld));
    }
  } else {
    const { position, normal } = mesh.geometry.attributes;
    if (!normal || !position) return centers;
    const lenses: Box3[] = [], point = new Vector3();
    for (let i = 0; i < position.count; i++) {
      if (normal.getY(i) > -.999) continue;
      point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      // Bound the whole lens, including opposite corners. Checking distance
      // to its nearest edge would merge two adjacent square panels.
      const lens = lenses.find(({ min, max }) =>
        Math.max(point.x - min.x, max.x - point.x, point.z - min.z, max.z - point.z) <= across);
      if (lens) lens.expandByPoint(point);
      else lenses.push(new Box3(point.clone(), point.clone()));
    }
    for (const lens of lenses) centers.push(lens.getCenter(new Vector3()));
  }
  return centers;
}

/** The operator can see the square ceiling panels move across the tablet.
 * Intersect the reflected ray with the installed emitters. This avoids a
 * second render of the entire office for a 23 cm piece of glass. */
function tabletHighlights(material: MeshStandardMaterial, panels: Vector3[]) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.x5Panels = { value: panels };
    shader.fragmentShader = `uniform vec3 x5Panels[${panels.length}];\n` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 eyeToGlass = -(vec4(vViewPosition, 0.) * viewMatrix).xyz;
      vec3 glassNormal = (vec4(normal, 0.) * viewMatrix).xyz;
      vec3 reflected = reflect(normalize(eyeToGlass), glassNormal);
      vec3 p = cameraPosition + eyeToGlass;
      float attenuation = smoothstep(.1, .45, reflected.y);
      vec2 slope = reflected.xz / max(.1, reflected.y);
      float panel = 0.;
      float scatter = 0.;
      for (int i = 0; i < ${panels.length}; i++) {
        vec3 offset = x5Panels[i] - p;
        vec2 xy = abs(offset.xz - slope * offset.y) - .3105;
        float edge = length(max(xy, vec2(0.))) + min(max(xy.x, xy.y), 0.);
        float blur = .023 + .5 * fwidth(edge);
        float side = 1. - smoothstep(-.30, .018, edge);
        panel += (1. - smoothstep(-blur, blur, edge)) * (.77 + .6 * side);
        scatter += 1. - smoothstep(-.02, .42, edge);
      }
      float smudge = smoothstep(.008, .048, diffuseColor.g);
      outgoingLight *= vec3(.94, .96, .94);
      outgoingLight += attenuation * vec3(1., .978, .955)
        * (panel * (1.38 - .61 * smudge) + scatter * (.012 + .045 * smudge));
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => key + '-x5-tablet-' + panels.length;
}

/** Satin clearcoat on the two lounge tables. Match the visible pendant
 * positions, with a broad highlight for each frosted lens. A fixed set per
 * table keeps moving shots stable when the camera crosses the lamp rows. */
function varnishHighlights(material: MeshStandardMaterial, bounds: Box3, lights: Vector3[], fridge?: MeshStandardMaterial) {
  const center = bounds.getCenter(new Vector3());
  const ash = material.name.split('.')[0] === 'X5 Lounge black ash';
  const lamps = lights.filter(p => p.distanceToSquared(center) < 40);
  if (!lamps.length) return;
  const strips = fridge && [fridge.userData.spaceCoolerA, fridge.userData.spaceCoolerB];
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.x5Overhead = { value: lamps };
    if (strips) {
      shader.uniforms.x5CoolerL = {value: strips[0]};
      shader.uniforms.x5CoolerR = {value: strips[1]};
    }
    shader.fragmentShader = `
      uniform vec3 x5Overhead[${lamps.length}];
      ${strips ? 'uniform vec4 x5CoolerL, x5CoolerR;' : ''}
    ` +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 woodEye = (vec4(vViewPosition, 0.) * viewMatrix).xyz;
        vec3 woodN = (vec4(normal, 0.) * viewMatrix).xyz;
        vec3 woodV = normalize(woodEye);
        float coat = 0.;
        float alpha2 = ${ash ? 'clamp(pow(roughnessFactor, 4.) * .18, .001, .004)' : 'clamp(pow(roughnessFactor, 4.), .012, .036)'};
        float incidence = saturate(dot(woodN, woodV));
        if (woodN.y > .83 && incidence > .0) {
          for (int i = 0; i < ${lamps.length}; i++) {
            vec3 delta = x5Overhead[i] - cameraPosition + woodEye;
            float span2 = max(dot(delta, delta), .01);
            vec3 L = delta * inversesqrt(span2);
            vec3 H = normalize(L + woodV);
            float nh = saturate(dot(woodN, H));
            float d = 1. - (1. - alpha2) * nh * nh;
            coat += alpha2 * saturate(L.y) * saturate(dot(woodN, L)) / (span2 * d * d);
          }
          float fresnel = .044 + .956 * pow(1. - incidence, 5.);
          // The coffee table has a dark lacquer, the worktable a matte
          // veneer. Keep the sheen bounded at grazing angles and at night.
          float sheen = coat * fresnel * ${ash ? '2.48' : '1.05'};
          outgoingLight += ${ash ? 'vec3(.88,1.,.96)' : 'vec3(1.,.939,.793)'} * sheen / (1. + .67 * sheen);
          ${strips ? `
            // Intersect the reflected eye ray with the dispenser doors.
            // The engraved grain widens the image of the two blue strips.
            vec3 pt = cameraPosition - woodEye;
            vec3 ray = reflect(-woodV, woodN);
            vec2 across = normalize(x5CoolerR.xy - x5CoolerL.xy);
            vec2 outward = vec2(-across.y, across.x);
            float t = dot(pt.xz - x5CoolerL.xy, outward) / max(.02, -dot(ray.xz, outward));
            if (t > 0. && t < 9.) {
              vec3 hit = pt + t * ray;
              float side = dot(hit.xz - .5 * (x5CoolerL.xy + x5CoolerR.xy), across);
              float halfWidth = .5 * distance(x5CoolerL.xy, x5CoolerR.xy);
              float sigma = .06 + .196 * t;
              vec2 offset = (side + vec2(halfWidth, -halfWidth)) / sigma;
              vec2 veil = 1. / (1. + offset * offset);
              float tube = dot(veil, veil) * smoothstep(x5CoolerL.z - sigma, x5CoolerL.z + sigma, hit.y)
                * (1. - smoothstep(x5CoolerL.w - sigma, x5CoolerL.w + 1.55 * sigma, hit.y));
              float signY = (hit.y - x5CoolerL.w - .22) / sigma;
              float header = exp(-signY * signY - side * side / (1.6 * sigma * sigma));
              outgoingLight += (vec3(.48,.81,1.) * tube + vec3(.32,.53,1.) * header)
                * fresnel * 2.35 / sigma * (1. - smoothstep(6.5, 9., t));
            }
          ` : ''}
        }
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => key + '-x5-varnish-' + lamps.length + (strips ? '-chiller' : '') + (ash ? '-ash' : '');
}

function glassHighlights(material: MeshStandardMaterial, lights: Vector3[]) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  const acrylic = /^X5 Vinyl acrylic(?:\.\d+)?$/.test(material.name);
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.x5Pendants = { value: lights };
    shader.fragmentShader = `uniform vec3 x5Pendants[${lights.length}];\n` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 x5View = (vec4(vViewPosition, 0.) * viewMatrix).xyz;
      vec3 x5Normal = (vec4(normal, 0.) * viewMatrix).xyz;
      vec3 x5Ray = reflect(-normalize(x5View), x5Normal);
      float x5Glow = 0.;
      for (int i = 0; i < ${lights.length}; i++) {
        vec3 toLight = x5Pendants[i] - cameraPosition + x5View;
        float t = dot(toLight, x5Ray);
        if (t <= 0. || dot(x5Normal, toLight) <= 0.) continue;
        vec3 miss = toLight - x5Ray * t;
        float blur = .021 + .005 * t;
        float d = length(miss);
        x5Glow += 1. - smoothstep(.053 - blur, .053 + blur, d)
          + .12 * (1. - smoothstep(.04, .19 + blur, d));
      }
      ${acrylic ? `
        // The dust cover is viewed from above as well as edge-on. Keep the
        // grooves readable head-on and let the bevel catch the ceiling lights.
        float grazing = 1. - clamp(abs(dot(normalize(x5View), x5Normal)), 0., 1.);
        float rim = pow(grazing, 5.);
        diffuseColor.a = mix(diffuseColor.a, .74, rim);
        outgoingLight += vec3(.19, .18, .16) * rim;
        outgoingLight += vec3(1., .94, .81) * min(2., x5Glow) * 9.;
      ` : 'outgoingLight += vec3(1., .92, .78) * x5Glow * mix(3.8, .33, diffuseColor.a);'}
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => key + '-x5-spots-' + lights.length + (acrylic ? '-lid' : '');
}

/** The wide booth has two grazing LED strips. Derive height and falloff
 * from the liner in the exported model, so moving the pod moves the light.
 * Use the existing mipmapped linen for both scales of the flecked felt. */
function boothFelt(mesh: Mesh, material: MeshStandardMaterial) {
  const box = new Box3().setFromObject(mesh);
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.x5Lining = { value: new Vector3(box.min.x, box.max.y, box.max.x) };
    shader.fragmentShader = 'uniform vec3 x5Lining;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 felt = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
        float endDistance = min(felt.x - x5Lining.x, x5Lining.z - felt.x);
        float wash = .88 + .18 * exp(-max(0., x5Lining.y - felt.y) * 1.75);
        wash *= .83 + .17 * smoothstep(0., .17, endDistance);
        #ifdef USE_MAP
          float fleck = dot(texture2D(map, .34 * vMapUv.yx).rgb, vec3(.2126,.7152,.0722));
          wash *= clamp(1. + 3.3 * (fleck - .45), .55, 1.36);
        #endif
        outgoingLight *= wash;
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => key + '-x5-booth-felt';
}

/** Only nearby smoked glazing needs a live reflection. Keep the clear
 * booth and the frosted partitions on the cheaper light path. */
export function companyGlazing(objects: Object3D[], makeMirror: () => Reflector) {
  let doors: Mesh | undefined;
  let passage: Mesh | undefined;
  let fridge: MeshStandardMaterial | undefined;
  let tablet: MeshStandardMaterial | undefined;
  const tables = new Map<MeshStandardMaterial, Box3>();
  const panels: Vector3[] = [];
  const lights: Vector3[] = [], glass = new Set<MeshStandardMaterial>();
  for (const object of objects) {
    if (!(object instanceof Mesh) || !(object.material instanceof MeshStandardMaterial)) continue;
    const name = object.material.name.replace(/\.\d+$/, '');
    if (name === 'X5 Pod smoky glass') doors = object;
    if (name === 'X5 Pod silver liner') boothFelt(object, object.material);
    if (name === 'X5 Hall shaded glass') passage = object;
    if (object.material.userData.spaceCoolerA && object.material.userData.spaceCoolerB) fridge = object.material;
    if (name === 'X5 Lounge opal diffuser') lights.push(...diffuserCenters(object, .13));
    if (name === 'X5 406 opal light panel') panels.push(...diffuserCenters(object, .622));
    if (name === 'X5 Tablet glass wear') tablet = object.material;
    if (name === 'X5 Table light oak' || name === 'X5 Lounge black ash') {
      const bounds = tables.get(object.material) ?? new Box3();
      tables.set(object.material, bounds.expandByObject(object));
    }
    if (/^X5 (Rear (opal film|shadow film|smoked glass)|Pod clear glass|Gallery clear glass|Vinyl acrylic)$/.test(name)) glass.add(object.material);
  }
  if (tablet && panels.length) tabletHighlights(tablet, panels);
  if (lights.length) for (const [material, bounds] of tables) varnishHighlights(material, bounds, lights, fridge);
  if (lights.length) for (const material of glass) glassHighlights(material, lights);
  if (doors && !(doors instanceof InstancedMesh)) smokedPane(doors, makeMirror, false);
  if (passage && !(passage instanceof InstancedMesh)) smokedPane(passage, makeMirror, true);
}

function smokedPane(doors: Mesh, makeMirror: () => Reflector, passage: boolean) {
  const aisle = new Vector3().fromArray(roomCameras.company.courtyard[0]);
  const geometry = doors.geometry.clone().applyMatrix4(doors.matrixWorld);
  const planes = interiorMirrorPlanes(geometry, true, 1, aisle);
  geometry.dispose();
  planes.sort((a, b) => a.origin.distanceToSquared(aisle) - b.origin.distanceToSquared(aisle));
  const [front, ...unused] = planes;
  for (const part of unused) part.geometry.dispose();
  if (!front) return;
  const pane = makeMirror();
  pane.geometry.dispose();
  pane.geometry = front.geometry;
  pane.position.copy(front.origin);
  pane.quaternion.copy(front.rotation);
  pane.translateZ(.0006);
  pane.renderOrder = 1;
  pane.userData.x5Glass = true;
  const material = pane.material as ShaderMaterial;
  material.transparent = true;
  material.depthWrite = false;
  material.uniforms.x5Tint = { value: passage ? .12 : .264 };
  material.uniforms.x5Facing = { value: new Vector3(0, 0, 1).applyQuaternion(front.rotation) };
  material.fragmentShader = 'uniform vec3 x5Facing; uniform float x5Tint;\n' + material.fragmentShader.replace(
    'vec4(mix(color * 0.28, base.rgb, uPolish), 1.0)', `vec4(base.rgb * vec3(.94, .98, 1.),
    (x5Tint + .38 * pow(1. - clamp(dot(x5Facing, normalize(cameraPosition - vMirrorWorld)), 0., 1.), 4.))
    * (1. - smoothstep(4.5, 7., length(cameraPosition - vMirrorWorld))))`);
}
