import { ShaderMaterial, type Matrix4 } from 'three';
import { SIZE, STICKER_OUTLINE_WIDTH, type SpeedOrder } from '../define';
import { BRUSHED, RESIN, speedDimensions } from './speedMold';

// A camera-relative product lighting rig. All inputs, shading and reflections
// here are linear. Let Three do the single conversion to the output colour space.
const vertexShader = /* glsl */ `
  attribute vec2 surface;
  attribute vec4 paintX;
  attribute vec4 paintY;
  attribute vec4 paintZ;
  // xyz: physical centre in the mould's basis, w: compact body index.
  attribute vec4 bodyInfo;
  attribute float rimDistance;
  uniform float spread;
  uniform float mm;
  uniform mat4 neighbors[BODY_COUNT];
  centroid varying vec4 vPaint;
  centroid varying vec3 vNormal, vEye, vLocal, vLocalN, vPosition;
  centroid varying float vRim;
  centroid varying vec3 vSurface;

  float distanceToBody(vec3 p, vec3 home, float radius) {
    vec3 extent = mix(vec3(INNER_HALF), vec3(OUTER_HALF), abs(home));
    vec3 d = mix(abs(p), -p * home, abs(home));
    vec3 q = max(d - (extent - radius),0.);
    vec3 box = abs(p) - extent;
    return max(max(box.x,max(box.y,box.z)), length(q)-radius);
  }

  // Probe the nearby pieces at two distances along the surface normal.
  // Rounded proxies move with the actual layers, including mid-turn and
  // exploded poses. No depth texture, screen-space halo or extra render pass.
  float occlusion(vec3 p, vec3 normalInCube) {
    if (bodyInfo.w < 0.) return 1.;
    vec2 nearest = vec2(8.);
    for (int i = 0; i < BODY_COUNT; ++i) {
      if (i == int(bodyInfo.w)) continue;
      mat4 body = neighbors[i];
      vec3 d = p - body[3].xyz;
      if (dot(d,d) > AO_RANGE_SQ) continue;
      vec3 q = d * mat3(body), n = normalInCube * mat3(body);
      vec3 home = vec3(body[0].w,body[1].w,body[2].w);
      nearest = min(nearest,vec2(distanceToBody(q + 1.4*n,home,body[3].w),
                                  distanceToBody(q + 4.95*n,home,body[3].w)));
    }
    return .18 + .53*clamp(nearest.x/1.79,0.,1.) + .29*clamp(nearest.y/5.41,0.,1.);
  }

  void main() {
    vec3 p = position;
    bool center = ORDER == 3 && bodyInfo.w >= 0. && bodyInfo.x == 0. && bodyInfo.y == 0.;
    // Lift only the lid on the centre. The tension dial stays on its carriage.
    if (surface.x == 2.0 && center) p.z += 12.0 * spread;
    vec4 block = instanceMatrix * vec4(p, 1.);
    vec4 pos = modelViewMatrix * block;
    vRim = rimDistance;
    vPosition = mat3(modelViewMatrix) * block.xyz / ${SIZE.toFixed(1)};
    vLocal = position;
    vLocalN = normal;
    vec3 cubeN = normalize(mat3(instanceMatrix) * normal);
    vec3 bounds = abs(block.xyz * mm);
    float depth = max(bounds.x,max(bounds.y,bounds.z)) * DEPTH_SCALE;
    float opening = max(smoothstep(0.,.63,spread), smoothstep(27.95,31.2,depth));
    float ao = mix(surface.y,1.,.78*opening)*occlusion(block.xyz * mm,cubeN);
    if (surface.x >= 3.) ao *= mix(.41,.98,max(opening,smoothstep(19.,27.,depth)));
    vSurface = vec3(surface.x, ao, center ? 1. : 0.);
    // The clear coat has a shallower radius than the moulded ABS underneath.
    vec3 coat = normal;
    if (surface.x < 2.5) {
      vec3 radial = (position - bodyInfo.xyz) / PITCH;
      int axis = int(surface.x);
      radial[axis] = 0.;
      coat = normalize(normal + .048*smoothstep(.977,1.,normal[axis])*radial);
    }
    vNormal = normalMatrix * mat3(instanceMatrix) * coat;
    vEye = -pos.xyz;
    vPaint = surface.x == 0.0 ? paintX : surface.x == 1.0 ? paintY : paintZ;
    gl_Position = projectionMatrix * pos;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 outlineColor;
  uniform float outlineWidth;
  uniform float gloss;
  centroid varying vec4 vPaint;
  centroid varying vec3 vNormal, vEye, vLocal, vLocalN, vPosition;
  centroid varying float vRim;
  centroid varying vec3 vSurface;

  // Rounded softbox with a feathered skirt and a narrower reflecting strip.
  float panel(vec3 r, vec3 axis, vec2 size, float blur, float angle) {
    vec3 tangent = normalize(vec3(axis.y, -axis.x, 0.));
    float facing = dot(r, axis);
    vec2 p = vec2(dot(r, tangent), dot(r, cross(axis, tangent))) / max(.04, facing);
    float radius = min(size.x,size.y)*.28;
    vec2 d = abs(p*cos(angle) + vec2(p.y,-p.x)*sin(angle)) - size + radius;
    float sd = min(max(d.x,d.y),0.) + length(max(d,0.)) - radius;
    return (1.-smoothstep(-blur,blur,sd))*smoothstep(.03,.45,facing);
  }

  vec3 radiance(vec3 r, float blur) {
    vec3 l = normalize(r + .166*vPosition);
    vec3 light = vec3(.074,.09,.119)*(.65+.35*l.y);
    light += vec3(.86,.93,1.)*.35*pow(1.-abs(l.y),4.);
    light += vec3(.89,.945,1.)*2.95*panel(l,normalize(vec3(-.42,-.77,.29)),vec2(.74,.057),blur,-.38);
    light += vec3(1.,.985,.955)*2.25*panel(l,normalize(vec3(-.70,.83,.28)),vec2(.81,.29),blur*2.2,-.3);
    light += vec3(.89,.964,1.)*4.14*panel(l,normalize(vec3(.68,.34,-.44)),vec2(.955,.07),blur*.85,.21);
    light += vec3(.82,.92,1.)*1.77*panel(l,normalize(vec3(-.94,.19,-.54)),vec2(.55,.83),blur*1.5,-.03);
    light += vec3(.92,.96,1.)*1.12*panel(l,normalize(vec3(-.16,-.81,-.67)),vec2(.74,.14),blur*1.8,0.);
    light += vec3(1.,.9,.76)*2.12*panel(l,normalize(vec3(.83,-.37,.08)),vec2(.76,.032),blur*.64,.31);
    light += vec3(.47)*panel(l,normalize(vec3(.22,.42,1.)),vec2(.46,.17),blur*2.,.55);
    light += vec3(1.85)*panel(l,normalize(vec3(.12,-.40,.92)),vec2(.78,.044),blur*1.25,-.42);
    return light;
  }

  // Hexagonal pockets moulded into the sliding surfaces. Coordinates remain
  // attached to each piece during rotations. Fade features smaller than a pixel.
  float cells(vec3 p, vec3 n) {
    vec3 a = abs(n);
    vec2 q = (a.x > max(a.y, a.z) ? p.yz : a.y > a.z ? p.xz : p.xy) / 1.65;
    bool cylinder = vSurface.z > .5 && a.z < .4;
    if (cylinder) q = vec2(atan(p.y,p.x)*5.411268, p.z / 1.65);
    vec2 period = vec2(1.,1.7320508);
    vec2 b = mod(q, period) - period*.5;
    vec2 c = mod(q - period*.5, period) - period*.5;
    vec2 u = dot(b,b) < dot(c,c) ? b : c;
    float d = max(abs(u.x), dot(abs(u),vec2(.5,.8660254)));
    float w = clamp(fwidth(d),.014,.25);
    float edge = smoothstep(.40-w,.40+w,d) - smoothstep(.475-w,.475+w,d);
    return (edge * (.16 + .32*u.y) - .04) * (1.-smoothstep(.12,.25,w))
      * (cylinder ? 1. : smoothstep(.83,.99,max(a.x,max(a.y,a.z))));
  }

  void main() {
    float id = vSurface.x;
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vEye);
    vec3 r = reflect(-v,n);
    bool shell = id < 2.5;
    bool metal = id > 4.5 && id < 7.5;
    vec3 base = vPaint.rgb;
    if (shell && vPaint.a > .5) {
      float aa = max(.02, fwidth(vRim) * .5);
      base = mix(outlineColor,base,smoothstep(outlineWidth-aa,outlineWidth+aa,vRim));
    }
    if (!shell) {
      base = vec3(.81,.825,.849);
      if (id == 4.) base = vec3(.031,.041,.058);
      if (id == 5.) base = vec3(.49,.53,.61);
      if (id == 6.) base = vec3(.012,.305,.46);
      if (id == 7.) base = vec3(.78,.51,.228);
      if (id == 8.) base *= 1. + cells(vLocal, vLocalN);
      if (id == 9.) base = vec3(.015);
    }

    float ao = vSurface.y;
    if (shell) {
      // The fine parting line between two injections shares one continuous
      // fillet. Filter the groove over the pixel footprint when zooming out.
      vec3 q = id == 0. ? vLocal.xyz : id == 1. ? vLocal.yzx : vLocal.zxy;
      float seam = abs(q.x - max(q.y,q.z)) * .70710678;
      vec2 grad = vec2(dFdx(seam),dFdy(seam));
      float width = sqrt(.028*.028 + dot(grad,grad)/12.);
      ao *= 1. - .48 * exp(-.5*seam*seam/(width*width)) * (.028/width);
      base *= 1. - .165 * smoothstep(.7,.96,min(min(base.x,base.y),base.z));
    }
    vec3 key = normalize(vec3(-.50,.82,.56));
    vec3 fill = normalize(vec3(.86,.24,.35));
    float sky = dot(n,key)*.5+.5;
    float edge = max(0.,dot(n,fill));
    vec3 irradiance = vec3(.347,.361,.39) + sky*sky*vec3(.84,.825,.80)
      + edge*.305 + .046*max(-n.y,0.);
    irradiance *= clamp(1.012 + vPosition.y*.047 - vPosition.x*.029,.84,1.14);
    float footprint = clamp(.36*length(fwidth(r)),0.,.48);
    float roughness = shell ? mix(.39,.078,gloss) : (metal ? .14 : .31);
    vec3 studio = radiance(r,roughness + footprint);
    float grazing = pow(1.-clamp(dot(n,v),0.,1.),4.);
    float fresnel = .041 + .43*grazing;
    vec3 diffuse = base * irradiance;
    vec3 specular = studio * fresnel * (shell ? mix(.23,.78,gloss) : .49) * (1.-.9*footprint);
    if (metal) {
      diffuse = base * (.31 + .93*sky + .24*n.y);
      specular = base*studio*.47;
    }
    #if ORDER == 4
    // Camera light on a circular brushed finish. Reuse the cap rim field
    // for the disc radius and filter the two lobes below pixel scale.
    if (id == ${BRUSHED}.0) {
      vec2 dr = vec2(dFdx(vRim), dFdy(vRim));
      float size = max(length(dr), .0001);
      float spoke = dot(dr / size, normalize(key.xy));
      float visible = smoothstep(0., size, vRim) * (1. - smoothstep(.23, .72, size));
      diffuse = vec3(.37,.44,.53) * (.35 + .74*sky + .66*(spoke*spoke - .5)*visible);
      specular = studio * .21;
    }
    if (id == ${RESIN}.0) {
      float facing = clamp(dot(n, v), 0., 1.);
      diffuse = mix(vec3(.012,.055,.28), vec3(.025,.36,.94), facing) * (.4 + sky);
      specular = studio * (.12 + .52*grazing) + vec3(.03,.11,.19)*grazing;
    }
    #endif
    vec3 col = (diffuse * (1.-.16*grazing) + specular)*ao;
    vec3 excess = max(col - .73, 0.);
    col = min(col, .73) + .27 * excess / (.27 + excess);
    gl_FragColor = vec4(col, 1.);
    #include <colorspace_fragment>
  }
`;

export function speedMaterial(neighbors: Matrix4[], order: SpeedOrder): ShaderMaterial {
  const { half, cut, gap } = speedDimensions[order];
  const pitch = 2 * half / order;
  const mm = pitch / SIZE;
  const outer = (half - cut - gap) / 2;
  const inner = order === 2 ? outer : (order === 3 ? cut : cut / 2) - gap / 2;
  return new ShaderMaterial({
    name: 'SpeedCube/ABS',
    // 56 bodies at most. One mat4 per body also fits the WebGL2 minimum
    // vertex uniform budget, with room left for the camera and model.
    defines: {
      ORDER: order, BODY_COUNT: neighbors.length, PITCH: pitch.toFixed(6),
      INNER_HALF: inner.toFixed(6), OUTER_HALF: outer.toFixed(6),
      AO_RANGE_SQ: ((order === 2 ? 33 : order === 3 ? 25 : 22) ** 2).toFixed(1),
      DEPTH_SCALE: (28 / half).toFixed(6),
    },
    uniforms: {
      mm: { value: mm }, gloss: { value: 1 }, spread: { value: 0 },
      neighbors: { value: neighbors }, outlineColor: { value: null },
      outlineWidth: { value: STICKER_OUTLINE_WIDTH * mm },
    },
    vertexShader, fragmentShader,
  });
}
