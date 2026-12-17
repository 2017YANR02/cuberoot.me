import { LC } from './layerMold';
import { EC } from './smartCore';
import { F } from './factoryThreeCore';
import { layerContactShader } from './layerContact';
import { arcPadShader, guHongPadShader, yjScaleShader } from './factoryThreeMaterials';
import { surfaceUniforms } from '../speedSurface';
import type { WeiLongGuide } from './weilongGuide';
import type { HardwareMold, HardwareFinish } from './hardwareMold';
import type { MaglevSettings, HardwareModel } from './maglev';
import { Color, Vector3, Vector4, DataTexture, FloatType, RGBAFormat, ShaderMaterial, type Matrix4 } from 'three';
import { FACE, SIZE, STICKER_OUTLINE_WIDTH, type SpeedOrder } from '../define';
import type { FaceOutline } from './faceOutline';
import { BLACK_PAD, BRUSHED, LABEL_BASE, LATCH, RESIN, speedDimensions, VIOLET_RESIN } from './speedMold';

import { AO } from './aolong';
import { AOF } from './aolongFeet';
import { GES, sideMagnet } from './gan16';
import { CUBE_FILL } from '../../support/cube-colors';

// Only map the stock diagram inks to moulded ABS. User palettes, solver masks
// and individual painted stickers come straight from the normal renderer.
export const defaultInk = Array.from({ length: 6 }, (_, face) =>
  new Color(CUBE_FILL[FACE[face as FACE]]).getHex());
const mouldedInk = (colors: Record<keyof typeof CUBE_FILL, number>) =>
  new Map((Object.keys(colors) as (keyof typeof CUBE_FILL)[]).map(key =>
    [new Color(CUBE_FILL[key]).getHex(), new Color(colors[key])]));
const stock = { L: 0xff7818, R: 0xf62439, U: 0xf8fafc, D: 0xfeed16, B: 0x0756e9, F: 0x04d76f };
export const abs = mouldedInk(stock);
export const mirroredAbs = mouldedInk({ ...stock, R: stock.L, L: stock.R });
export function facePigments([U, R, F, D, L, B]: readonly number[]) {
  return mouldedInk({ U, R, F, D, L, B });
}
// Colour match under the studio light using the MAX corner and cap photos.
// Only the three pigments with a clear mismatch need a different albedo.
export const aolongAbs = mouldedInk({ ...stock, U: 0xfffef8, R: 0xff1818, L: 0xff8510, F: 0x01dc45, B: 0x0649ed });
export const gan16Abs = mouldedInk({ ...stock, R: 0xec170c, B: 0x117bff, F: 0x04d42d });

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
  #ifdef MOULD_DECAL
    attribute vec2 printAxes;
    uniform vec3 stampPlacement;
    #ifdef PAIRED_STAMPS
      uniform vec3 reversePlacement;
    #endif
    centroid varying vec3 vStamp;
    #ifdef BLACK_TRACKS
      centroid varying vec3 vEtch;
    #endif
    #ifdef PRINT_SHEET
      centroid varying vec2 vSheet;
    #endif
    vec3 printAxis(float x) {
      return sign(x)*(1. - step(vec3(.5), abs(vec3(1.,2.,3.)-abs(x))));
    }
  #endif
  uniform float spread;
  uniform float lidLift;
  #ifdef WEIGHT_COVER
    uniform float coverSlide;
  #endif
  #ifdef GUIDED
    uniform mat3 guideFrame;
    centroid varying vec3 vGuide;
  #endif
  uniform float isolated;
  uniform vec3 bareRange;
  #if ORDER == 3 || defined(CLEAR_GAN_PLATE)
    uniform float uncap;
    centroid varying vec4 vBodyView;
    flat varying vec3 vShaft;
  #endif
  uniform float mm;
  #if ORDER >= 5
    uniform highp sampler2D nearby;
  #else
    uniform mat4 neighbors[BODY_COUNT];
  #endif
  centroid varying vec4 vPaint;
  #if defined(ANNIVERSARY_251) || defined(ZEPHYR) || defined(GUIDED)
    centroid varying vec3 vAcrossU, vAcrossV;
  #endif
  centroid varying vec3 vNormal, vEye, vLocal, vLocalN, vPosition;
  centroid varying float vRimSample;
  centroid varying vec3 vSurface;
  #if ORDER >= 6 || defined(SPLIT_BODY) || defined(SPLIT_FRAME)
    flat varying vec4 vPadX, vPadY;
  #endif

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
    if (isolated > .5 || bodyInfo.w < 0.) return 1.;
    vec2 nearest = vec2(8.);
    for (int i = 0; i < BODY_COUNT; ++i) {
      #if ORDER >= 5
        vec4 indices = texelFetch(nearby, ivec2(4 + i / 4, int(bodyInfo.w)), 0);
        int j = int(indices[i % 4]);
        mat4 body = mat4(texelFetch(nearby, ivec2(0, j), 0), texelFetch(nearby, ivec2(1, j), 0),
                         texelFetch(nearby, ivec2(2, j), 0), texelFetch(nearby, ivec2(3, j), 0));
      #else
        if (i == int(bodyInfo.w)) continue;
        mat4 body = neighbors[i];
      #endif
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
    if (bareRange.y > 0. && gl_VertexID >= int(bareRange.x) && gl_VertexID < int(bareRange.y)
        && (bareRange.z < .5 || surface.x < 2.5)) {
      gl_Position = vec4(2.,2.,2.,1.);
      return;
    }
    vec3 p = position;
    bool center = (ORDER % 2 == 1) && bodyInfo.w >= 0. && bodyInfo.x == 0. && bodyInfo.y == 0.;
    // Lift only the lid on the centre. The tension dial stays on its carriage.
    bool cover = surface.x == 2. || surface.x == ${LABEL_BASE}. || surface.x == ${LATCH+2}.;
    #ifdef CAP_MAGNET
      cover = cover || surface.x == CAP_MAGNET;
    #endif
    if (cover && center) p.z += lidLift;
    #ifdef WEIGHT_COVER
      if (isolated > .5 && !center && (surface.x == 2. || surface.x == ${LATCH+2}.))
        p.xz += vec2(coverSlide, lidLift);
    #endif
    #if ORDER == 3
      if (center && cover && uncap > .5) p = vec3(0.);
    #endif
    vec4 block = instanceMatrix * vec4(p, 1.);
    vec4 pos = modelViewMatrix * block;
    #ifdef GUIDED
      vGuide = isolated > .5 ? p : guideFrame * block.xyz * mm;
    #endif
    vRimSample = rimDistance;
    #ifdef MOULD_DECAL
      // Project in the solved face's own frame. The UV stays on the
      // sticker when a turn, whole rotation or exploded view moves it.
      vec3 sx = printAxis(printAxes.x), sy = printAxis(printAxes.y);
      vec3 sz = cross(sx, sy);
      vec3 side = surface.x == 0. ? sx : surface.x == 1. ? sy : sz;
      mat3 homeFrame = mat3(sx,sy,sz);
      vec2 panel = (homeFrame * (position - bodyInfo.xyz)).xz * vec2(1.,-1.);
      float angle = stampPlacement.z;
      vec2 localInk = cos(angle)*panel + sin(angle)*vec2(-panel.y,panel.x);
      vStamp = vec3(.5 + localInk * stampPlacement.y,
        bodyInfo.w == stampPlacement.x && side.y > .5 ? 1. : 0.);
      #ifdef PAIRED_STAMPS
        if (bodyInfo.w == reversePlacement.x && side.y < -.5) {
          vec2 lower = panel * vec2(1.,-1.);
          float backAngle = reversePlacement.z;
          vec2 ink = cos(backAngle)*lower + sin(backAngle)*vec2(-lower.y,lower.x);
          vStamp = vec3(.5 + ink * reversePlacement.y, 2.);
        }
      #endif
      #ifdef BLACK_TRACKS
        vec3 pos0 = homeFrame * position;
        vec3 up0 = abs(side.y) > .5 ? vec3(0.,0.,-side.y) : vec3(0.,1.,0.);
        vEtch = vec3(dot(pos0,cross(up0,side)), dot(pos0,up0), side.y);
        // The second yellow imprint belongs to the front-right corner
        // when viewing the underside with the blue face toward the viewer.
        vec3 slot = homeFrame * bodyInfo.xyz;
        if (reversePlacement.x >= 0. && side.y < -.5 && slot.x > 1. && slot.z < -1.)
          vStamp = vec3(.5 + panel*vec2(1.,-1.)/PITCH,3.);
      #endif
      #ifdef PRINT_SHEET
        vec3 point = homeFrame * position;
        vec3 vertical = abs(side.y) > .5 ? vec3(0.,0.,-side.y) : vec3(0.,1.,0.);
        vSheet = .5 + vec2(dot(point,cross(vertical,side)),dot(point,vertical))/(PITCH*3.);
      #endif
    #endif
    vPosition = mat3(modelViewMatrix) * block.xyz / ${SIZE.toFixed(1)};
    vLocal = position;
    vLocalN = normal;
    vec3 cubeN = normalize(mat3(instanceMatrix) * normal);
    vec3 bounds = abs(block.xyz * mm);
    float depth = max(bounds.x,max(bounds.y,bounds.z)) * DEPTH_SCALE;
    float opening = max(smoothstep(0.,.63,spread), smoothstep(27.95,31.2,depth));
    if (isolated > .5) opening = 1.;
    #if ORDER == 3
      if (center && uncap > .5) opening = 1.;
    #endif
    float ao = mix(surface.y,1.,.78*opening)*occlusion(block.xyz * mm,cubeN);
    if (surface.x >= 3.) ao *= mix(.41,.98,max(opening,smoothstep(19.,27.,depth)));
    #ifdef WEIPO_CHANNELS
      // At rest the PCB contacts are recessed behind four stacked bores.
      // The full gold finish becomes visible once the corner moves away.
      if (surface.x == ${EC.gold}. && p.y < -6. && p.y > -6.2)
        ao *= mix(.042, 1., max(isolated, smoothstep(.015, .46, spread)));
      if (bodyInfo.w < 0. && surface.x == ${LC.body}. && dot(normal,p) > 18.9)
        ao = max(ao, .84);
      if (surface.x < 2.5 && dot(normal, p) > 25.42) ao = 1.;
    #endif
    #ifdef ANNIVERSARY_251
      // Light transmitted through the coloured cap reaches the clear
      // socket underneath. The small lock still shades its central bore.
      float axial = max(abs(p.x),max(abs(p.y),abs(p.z)));
      float radial = sqrt(max(0.,dot(p,p)-axial*axial));
      if (axial > 18.6 && axial < 19.56 && radial < 4.1) {
        float ring = smoothstep(.84,1.48,radial);
        ao = max(ao, surface.y*(.49+.43*ring));
      }
    #endif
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
    #if ORDER == 3 || defined(CLEAR_GAN_PLATE)
      // Eye ray in millimetre mould axes. Only the direction is used, so
      // the uniform scale of the exploded or isolated pose cancels out.
      vec3 ray = vEye * mat3(modelViewMatrix) * mat3(instanceMatrix);
      float faces = bodyInfo.w < 0. ? 0. : (center ? 1. : (bodyInfo.y == 0. ? 2. : 3.));
      vBodyView = vec4(ray, faces);
      vShaft = vec3(0.);
      if (surface.x >= ${GES.shaftX}. && surface.x <= ${GES.socket}.) {
        vec3 axis = vec3(0.);
        if (surface.x == ${GES.socket}.) {
          // Project back to the axis at the root where adjacent cups meet.
          axis = sign(length(position) < 4. ? position - 2.45*normal : position);
        } else {
          axis[int(surface.x - ${GES.shaftX}.)] = 1.;
        }
        vShaft = normalize(normalMatrix * mat3(instanceMatrix) * axis);
      }
    #endif
    vPaint = surface.x == 0.0 ? paintX : surface.x == 1.0 ? paintY : paintZ;
    #if defined(ANNIVERSARY_251) || defined(ZEPHYR) || defined(GUIDED)
      vAcrossU = surface.x == 0. ? paintY.rgb : surface.x == 1. ? paintZ.rgb : paintX.rgb;
      vAcrossV = surface.x == 0. ? paintZ.rgb : surface.x == 1. ? paintX.rgb : paintY.rgb;
    #endif
    #ifdef CLEAR_GAN_PLATE
      if (surface.x >= ${LATCH}.) vPaint = surface.x == ${LATCH}. ? paintX : surface.x == ${LATCH+1}. ? paintY : paintZ;
    #endif
    #ifdef AOLONG
      // Light filtered through adjacent coloured inserts tints the milky
      // carrier. Interpolate the three contributions in moving mould space.
      if (surface.x == 3. || surface.x == 8.) {
        vec3 nearCap = smoothstep(vec3(19.),vec3(27.),position);
        vec3 tint = paintX.rgb*nearCap.x + paintY.rgb*nearCap.y + paintZ.rgb*nearCap.z;
        vPaint = bareRange.y > 0. ? vec4(0.) : vec4(tint/max(.001,dot(nearCap,vec3(1.))), max(nearCap.x,max(nearCap.y,nearCap.z)));
      }
    #endif
    #ifdef IVORY_CARRIER
      // Carry premultiplied dye coverage in the otherwise unused inner
      // material colour. The cap and body share the cubie's local frame.
      #ifdef WEILONG_WELL
        bool carrier = surface.x == WEILONG_WELL || surface.x == SCALE_SURFACE;
      #else
        bool carrier = surface.x == 3. || surface.x == 8. || surface.x == ${GES.clear}.;
      #endif
      if (carrier && faces > .5) {
        vec3 weight = smoothstep(vec3(16.8), vec3(26.6), position);
        vec3 dye = paintX.rgb*weight.x + paintY.rgb*weight.y + paintZ.rgb*weight.z;
        float sum = dot(weight, vec3(1.));
        // A removed face cannot tint the exposed carrier.
        vPaint = bareRange.y > 0. ? vec4(0.) : vec4(dye, sum) / max(1., sum);
        if (center) vPaint *= .58 * (1. - smoothstep(0., 5., lidLift)) * (1. - uncap);
      }
    #endif
    #if ORDER >= 6 || defined(SPLIT_BODY) || defined(SPLIT_FRAME)
      // All pads have a Z cap. Wings also have X, corners both X and Y.
      vec2 activeCaps = step(vec2(OUTER_MID - .01), bodyInfo.xy);
      vPadX = vec4(paintX.rgb, activeCaps.x);
      vPadY = vec4(paintY.rgb, activeCaps.y);
    #endif
    gl_Position = projectionMatrix * pos;
  }
`;

const fragmentShader = /* glsl */ `
  #ifdef MOULD_DECAL
    uniform sampler2D stampMap;
    uniform vec3 stampTint;
    uniform float stampPatch;
    centroid varying vec3 vStamp;
    #ifdef BLACK_TRACKS
      centroid varying vec3 vEtch;
    #endif
  #endif
  #ifdef PRINT_SHEET
    uniform sampler2D sheet;
    uniform bool showSheet;
    centroid varying vec2 vSheet;
  #endif
  #ifdef GUIDED
    uniform vec3 emitters[8];
    uniform float isolated;
    centroid varying vec3 vGuide;
  #endif
  uniform vec3 outlineColor;
  uniform float outlineWidth;
  uniform float gloss, film;
  uniform vec4 faceCoat;
  #ifdef VELVET_SURFACE
    uniform float velvet;
  #endif
  #ifdef IRIDESCENT_UV
    uniform float iridescence;
  #endif
  uniform vec3 frameColor;
  uniform vec3 baseColor;
  #ifdef PART_COUNT
    uniform vec4 partPaint[PART_COUNT];
    #ifdef WORKSHOP_HUB
      uniform float hubTransmission;
      uniform bool revealMagnets;
    #endif
  #endif
  #if ORDER == 3 || defined(CLEAR_GAN_PLATE)
    uniform float magnet;
    uniform float spread;
    centroid varying vec4 vBodyView;
    flat varying vec3 vShaft;
  #endif
  centroid varying vec4 vPaint;
  #if defined(ANNIVERSARY_251) || defined(ZEPHYR) || defined(GUIDED)
    centroid varying vec3 vAcrossU, vAcrossV;
  #endif
  centroid varying vec3 vNormal, vEye, vLocal, vLocalN, vPosition;
  centroid varying float vRimSample;
  centroid varying vec3 vSurface;
  #if ORDER >= 6 || defined(SPLIT_BODY) || defined(SPLIT_FRAME)
    flat varying vec4 vPadX, vPadY;
  #endif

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
    #ifdef I4_PAD
      if (vBodyView.w > 1.5) q *= 1.65 / 2.8;
    #endif
    bool cylinder = vSurface.z > .5 && a.z < .4;
    #ifdef CORNER_TURN
      vec3 normalUnit = normalize(n);
      vec3 tangent = normalize(cross(normalUnit, abs(normalUnit.y) > .9 ? vec3(1,0,0) : vec3(0,1,0)));
      q = vec2(dot(p,tangent), dot(p,cross(normalUnit,tangent))) / 1.65;
    #endif
    if (cylinder) q = vec2(atan(p.y,p.x)*5.411268, p.z / 1.65);
    vec2 period = vec2(1.,1.7320508);
    vec2 b = mod(q, period) - period*.5;
    vec2 c = mod(q - period*.5, period) - period*.5;
    vec2 u = dot(b,b) < dot(c,c) ? b : c;
    float d = max(abs(u.x), dot(abs(u),vec2(.5,.8660254)));
    float w = clamp(fwidth(d),.014,.25);
    float edge = smoothstep(.40-w,.40+w,d) - smoothstep(.475-w,.475+w,d);
    float relief = (edge * (.16 + .32*u.y) - .04) * (1.-smoothstep(.12,.25,w));
    #ifdef MFG
      // Short interrupted ribs, moulded into the milky G3 runners.
      float gap = smoothstep(.03,.12,abs(u.y)) * smoothstep(.01,.09,abs(abs(u.x)-.57735*abs(u.y)));
      return .58 * relief * gap;
    #elif defined(CORNER_TURN)
      return relief;
    #else
      return relief * (cylinder ? 1. : smoothstep(.83,.99,max(a.x,max(a.y,a.z))));
    #endif
  }

  #if ORDER == 3
  // Light returning through the milky pads is blurred by the textured
  // skin. Displace the buried seat along the refracted ray so it stays
  // behind the contact face when the user rotates a piece.
  float backing(vec3 p, vec3 normal) {
    vec3 a = abs(normal);
    vec3 ray = refract(-normalize(vBodyView.xyz), normalize(normal), .67);
    float path = ${sideMagnet.recess} / max(.62,abs(dot(ray,normalize(normal))));
    vec3 q = p + path * ray;
    vec2 uv = a.x > max(a.y,a.z) ? q.yz : a.y > a.z ? q.xz : q.xy;
    vec2 d = abs(uv - vec2(${sideMagnet.center}));
    float r = length(d);
    float soft = .42 * path + min(.6, .5 * fwidth(r));
    float disk = 1. - smoothstep(${sideMagnet.radius} - soft, ${sideMagnet.radius} + soft, r);
    float collar = 1. - smoothstep(.04, soft + .15, abs(r - 1.71));
    // Broad strengthening webs and the small boss visible through the
    // stock corner. Fade the details before the joint rolls out of plane.
    vec2 web = abs(d - 4.3);
    float rib = 1. - smoothstep(.32, .88, min(web.x,web.y));
    float boss = 1. - smoothstep(.7, 1.25, length(web));
    float plane = smoothstep(.72,.982,max(a.x,max(a.y,a.z)));
    float support = (1.-rib) * (1.-smoothstep(6.,9.,max(d.x,d.y)));
    return 1. - plane * (.43*disk + .081*collar + .142*support + .194*boss);
  }

  #if defined(SCALE_SURFACE) || defined(AOLONG)
  // Overlapping scallops are cut into the sliding faces. Keep the arc
  // spacing in mould coordinates as the moving layer passes the camera.
  float scales(vec3 p, vec3 normal) {
    #ifdef YJ_SCALE
    ${yjScaleShader}
    #else
    vec3 a = abs(normal);
    vec2 uv = a.x > max(a.y,a.z) ? p.yz : a.y > a.z ? p.xz : p.xy;
    uv /= vec2(2.14,1.19);
    float aa = max(.02, length(fwidth(uv))*.42);
    vec2 q = vec2(fract(uv.x + .5*floor(uv.y))-.5,fract(uv.y)-.12);
    float arc = length(q*vec2(1.,.59)) - .43;
    return (smoothstep(-.065-aa,-.065+aa,arc) - smoothstep(-aa,aa,arc))*.121
      - (smoothstep(-aa,aa,arc) - smoothstep(.055-aa,.055+aa,arc))*.185;
    #endif
  }
  #endif

  // Local contact shadows inside a single moulding, where the other
  // cubies' occlusion proxies cannot see the seat, neck or retaining lip.
  float seatLight(float id) {
    vec3 p = vLocal;
    if (vBodyView.w == 1.) {
      float radius = length(p.xy);
      #ifdef WEILONG_WELL
        // Light falls off at the foot of the deep socket. Only the inner
        // wall is in shadow. The outer skirt still receives the studio key.
        float inWell = 1. - smoothstep(23.1,26.65,p.z);
        if (id == WEILONG_WELL) {
          float inside = (1. - smoothstep(8.1,9.85,radius)) * smoothstep(17.7,19.26,p.z);
          return 1. - .67 * inWell * inside;
        }
        if (id == WEILONG_CAP) {
          float key = 1. - smoothstep(1.32,2.18,radius);
          float lip = smoothstep(4.37,4.61,radius);
          return 1. - .36*key - .14*lip;
        }
        if (id == WEILONG_CUP) {
          float lip = 1. - smoothstep(4.72,5.46,radius);
          return 1. - .42*lip*(1.-smoothstep(.22,.48,spread));
        }
        if (id == WEILONG_WHEEL) return 1. - inWell * (.19 + .21 * (1. - smoothstep(6.,7.5,radius)));
      #endif
      if (id == 8.) return 1. - .22 * smoothstep(19.4,21.2,p.z) * (1.-smoothstep(8.,10.9,radius));
      if (id == ${GES.cavity}.) {
        float height = smoothstep(19.,26.7,p.z);
        float bore = 1. - smoothstep(.63,1.02,length(abs(p.xy)-6.194));
        float floorShade = 1. - smoothstep(19.3,22.6,p.z);
        return (.30 + .65*height) * (1. - .53*bore - .23*floorShade);
      }
      if (id == ${GES.clear}.) {
        vec2 xy = p.xy / max(radius, .001);
        float c2 = xy.x*xy.x - xy.y*xy.y;
        float crest = 19.65 + 1.42*c2*c2;
        return .94 - .25*exp(-abs(p.z-crest)*1.2) - .24*smoothstep(24.9,26.4,p.z);
      }
      if (id == ${GES.tension}. || id == ${GES.travel}.) {
        float wall = smoothstep(5.78,7.25,radius) * (1. - smoothstep(23.85,26.8,p.z));
        return .99 - .45*wall - .23*(1.-smoothstep(2.55,3.07,radius));
      }
      return 1.;
    }
    if (vBodyView.w < 1.5) return 1.;
    bool corner = vBodyView.w > 2.5;
    vec3 axis = corner ? vec3(.57735027) : vec3(.70710678,0.,.70710678);
    float h = dot(p,axis);
    float r = length(p - axis*h);
    float shoulder = corner ? 23.9 : 17.73;
    float hub = corner ? 14.25 : 14.5;
    float joint = exp(-abs(h-shoulder)*.78) * (1.-smoothstep(2.,6.6,r));
    float socket = exp(-abs(h-hub)*.86) * (1.-smoothstep(1.94,4.35,r));
    float skirt = smoothstep(24.8,26.45,max(p.x,max(p.y,p.z)));
    return 1. - .35*joint - .32*socket - .19*skirt;
  }
  #endif

  // Dye-sized speckle stays in local plastic coordinates. A pair of
  // rotated value-noise octaves avoids the checker produced by regular
  // crossed sine waves on a face seen straight on.
  float resinSeed(vec2 p) {
    vec3 s = fract(p.xyx * vec3(.1031,.1030,.0973));
    s += dot(s,s.yzx + 33.33);
    return fract((s.x+s.y)*s.z) - .5;
  }
  float resinNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(resinSeed(i),resinSeed(i+vec2(1.,0.)),f.x),
               mix(resinSeed(i+vec2(0.,1.)),resinSeed(i+1.),f.x),f.y);
  }
  #ifdef CORNER_TURN
  // Slice through a volume on a sloping pentagon, triangle or kite.
  // Projecting all of those faces onto one UV plane produces stripes.
  float resinVolume(vec3 p) {
    vec2 layer = vec2(17.1,43.7);
    vec2 uv = p.xy + floor(p.z)*layer;
    return mix(resinNoise(uv),resinNoise(uv+layer),smoothstep(0.,1.,fract(p.z)));
  }
  #endif
  #ifdef BLACK_TRACKS
  // One strip of overlapping broad, rounded scales gives way to a
  // narrower strip of granular ones. The ridges carry a moving normal
  // and retain their original axis on every scrambled piece.
  vec3 reliefCell(vec2 q, float aa, float pebble) {
    q.x += mix(.09,.26,pebble)*sin(3.4*floor(q.y)+1.4);
    vec2 z = 2.*abs(fract(q)-.5);
    float d = mix(pow(dot(z*z,z*z),.25),length(z),.83*pebble+.1);
    float valley = smoothstep(.89-aa,1.+aa,d);
    float crown = 1.-smoothstep(.18,.97,d);
    float h = .4*crown + .6*(1.-smoothstep(.75-aa,.99+aa,d));
    return vec3(h,valley,resinSeed(floor(q)));
  }
  vec3 plateRelief(vec2 p, float pixel) {
    vec2 shape = vec2(resinNoise(.39*p),resinNoise(.41*p.yx+47.));
    vec2 q = p + .48*shape + .27*vec2(resinNoise(.77*p),resinNoise(.82*p.yx+59.));
    q += .045*vec2(resinNoise(3.5*p),resinNoise(3.2*p.yx+19.));
    float lane = mod(q.x + 7.35,14.7) - 7.35;
    float gutter = smoothstep(4.58,6.72,abs(lane)+.43*sin(1.31*p.y)+.47*shape.y);
    vec2 arch = vec2(lane*(.32+.0029*lane*lane+.027*sin(q.y*.29)), .5*q.y+.016*lane*lane);
    vec3 broad = reliefCell(arch+.17,clamp(pixel*.43,.02,.22),0.);
    vec3 pebble = reliefCell(q*vec2(1.39,1.26),clamp(pixel*1.09,.04,.26),1.);
    float micro = 1.-smoothstep(.14,.45,pixel);
    pebble = mix(vec3(.52,.24,0.),pebble,micro);
    return mix(broad,pebble,gutter);
  }
  #endif
  void main() {
    float id = vSurface.x;
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vEye);
    vec3 r = reflect(-v,n);
    bool shell = id < 2.5;
    #ifdef WORKSHOP_HUB
      if (revealMagnets && !shell && id != WORKSHOP_HUB) discard;
    #endif
    float vRim = vRimSample;
    #ifdef PERFORATED_LID
      // Around ports and vents the lid is triangulated between several
      // holes. Interpolating a bevel weight across these long triangles
      // makes a false rectangle. Use the actual rounded cover outline.
      if (shell && vBodyView.w == 1. && vLocal.z > 27.5) {
        vec2 q = abs(vLocal.xy) - (LID_HALF - LID_RADIUS);
        vRim = max(0., LID_RADIUS - length(max(q,0.)) - min(max(q.x,q.y),0.));
      }
    #endif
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
      if (id == 8.) {
        #if ORDER >= 6
          // The mould split crosses triangles. Resolve it in millimetres per
          // fragment so a pad cannot interpolate between two plastic colours.
          vec2 reach = mix(vec2(-100.), vLocal.xy, vec2(vPadX.w, vPadY.w));
          vec2 seam = vec2(reach.x - reach.y, max(reach.x, reach.y) - vLocal.z);
          vec2 aa = max(.5 * fwidth(seam), .001);
          vec2 side = smoothstep(-aa, aa, seam);
          base = mix(vPaint.rgb, mix(vPadY.rgb, vPadX.rgb, side.x), side.y);
        #endif
        base *= 1. + cells(vLocal, vLocalN);
      }
      if (id == 9.) base = vec3(.015);
      #if defined(AOLONG)
        if (id == 3. || id == 8.) {
          base = mix(vec3(.99,.834,.442),vec3(1.,.957,.784),smoothstep(13.,27.,length(vLocal)));
          if (vBodyView.w > 1.5) base *= mix(vec3(1.), .55 + .66*vPaint.rgb, vPaint.a*.59);
          if (id == 8. && vBodyView.w > 1.5) base *= 1. + scales(vLocal,vLocalN);
        }
        if (id == ${AO.gear}.) base = vec3(.975,.297,.031);
        if (id == ${AO.number}.) base = vec3(.495,.118,.006);
        if (id == ${AO.cup}. || id == ${AO.cap}.)
          base = id == ${AO.cup}. ? vec3(.14,.811,.52) : vec3(.286,.934,.683);
        if (id == ${AO.carbon}.) base = vec3(.015,.017,.021);
        if (id == ${AO.lower}. || id == ${AO.upper}. || id == ${AO.gold}. || id == ${AO.steel}. || id == ${AOF.magnet}.) {
          metal = true;
          base = id == ${AO.gold}. ? vec3(.86,.617,.245) : vec3(.389,.402,.431);
          if (id == ${AOF.magnet}.) base *= vec3(.215,.184,.153);
        }
        if (id == ${AOF.corner}. || id == ${AOF.edge}. || id == ${AOF.collar}.) {
          base = vBodyView.w > 2.5 ? vec3(.001,.358,.627) : vec3(.044,.64,.002);
          base *= id == ${AOF.collar}. ? .23 : .78 + .46*pow(max(0.,dot(n,v)),7.);
        }
      #elif ORDER == 3
        if (id == 3. || id == 8.) {
          base = vec3(.797,.794,.687);
          if (id == 8.) {
            base *= 1. + (vBodyView.w == 1. ? 1. : .39)*cells(vLocal,vLocalN);
            #ifdef QIYI
              base = vec3(.887,.88,.841) * (1. + cells(vLocal,vLocalN));
            #elif !defined(I4_PAD)
              if (vBodyView.w > 1.5) base *= backing(vLocal,vLocalN);
            #endif
          }
        }
        if (id == ${GES.clear}.) {
          // The centre wall transmits some colour from the recessed dial.
          base = mix(vec3(.66,.63,.57), vec3(.88,.86,.79), pow(1.-max(0.,dot(v,n)), 2.));
        }
        if (id == ${GES.cavity}.) {
          // Once the stack lifts off, daylight reaches the floor of the cup.
          float open = smoothstep(.1,.74,spread);
          #ifdef KEYED_HEAD
            base = mix(vec3(.49,.448,.35),vec3(.846,.84,.78),open);
          #else
            base = mix(vec3(.32,.167,.077),vec3(.85,.805,.682),open);
          #endif
        }
        if (id == ${GES.travel}. || id == ${GES.tension}. || id == ${GES.ramp}.) {
          #ifdef KEYED_HEAD
            base = vec3(.91,.9,.85);
          #else
            base = vec3(.83,.804,.693);
          #endif
        }
        if (id == ${GES.innerInk}. || id == ${GES.outerInk}.) base = vec3(.097,.076,.05);
        if (id == ${GES.cross}.) {
          // The drive travels with the screw, including the shadowed floor.
          base = length(vLocal.xy) < 1. ? vec3(.037,.033,.026) : vec3(.008);
        }
        if (id == ${GES.clear}. && vSurface.z > .5 && vLocal.z < 19.4)
          base *= 1. + .6*cells(vLocal, vLocalN);
        if (id == ${GES.pole}.) base = vec3(.72,.701,.638);
        if ((vBodyView.w == 0. && id == 4.) || id == ${GES.rodMagnet}.) {
          metal = true;
          base = id == 4. ? vec3(.047,.039,.031) : vec3(.54,.492,.409);
        }
        if (id == ${GES.tabs}. || id == ${GES.edgeRod}. || id == ${GES.edgeTip}.)
          base = vec3(.86,.852,.765);
        if (id == ${GES.rodTip}. || id == ${GES.cornerRod}.)
          base = magnet < 1.5 ? vec3(.235,.711,1.)
            : magnet > 2.5 ? vec3(.231,.887,.51) : vec3(.88,.868,.74);
        if (id == ${GES.lowerRing}. || id == ${GES.upperRing}. || id == ${GES.screw}. || id == ${GES.disc}.) {
          metal = true;
          base = id == ${GES.screw}. ? vec3(.144,.14,.109) : vec3(.38,.41,.45);
          if (id == ${GES.disc}.) base = vec3(.204,.181,.148);
        }
      #endif
      #ifdef CORNER_TURN
        if (id == ${BLACK_PAD}.0) base = vec3(.019,.023,.031) * (1. + 3.2*cells(vLocal, vLocalN));
      #endif
    }

    #ifdef PART_COUNT
      float finish = -1.;
      int part = int(id + .5) - PART_FIRST;
      if (part >= 0 && part < PART_COUNT) {
        vec4 paint = partPaint[part];
        finish = paint.a;
        if (finish >= 0.) {
          base = paint.rgb;
          metal = finish == 1.;
          #ifdef GROOVED_PAD
            if (id == GROOVED_PAD && vBodyView.w > 1.5) {
              vec3 axis = abs(vLocalN);
              vec2 uv = axis.x > max(axis.y,axis.z) ? vLocal.yz : axis.y > axis.z ? vLocal.xz : vLocal.xy;
              vec2 d = uv - PAD_SEAT;
              float outer = max(abs(d.x),abs(d.y));
              float radius = length(d);
              // A fine rectangular texture is interrupted by concentric
              // rings and diagonal channels around the slotted magnet.
              vec2 lattice = abs(fract(d / 1.51 + .5) - .5);
              float grid = min(lattice.x,lattice.y)*1.51;
              float ring = abs(fract((radius-2.97)/1.05+.5)-.5)*1.05;
              float cross = abs(abs(d.x) - abs(d.y)) * .707;
              float grooves = min(mix(ring,grid,smoothstep(4.,6.,radius)),cross);
              float aa = clamp(length(fwidth(uv)),.013,.29);
              float line = 1. - smoothstep(.041-aa*.54,.076+aa*.54,grooves);
              float reveal = smoothstep(.965,.999,max(axis.x,max(axis.y,axis.z)))
                * smoothstep(2.43,2.62,radius) * (1. - smoothstep(10.,14.,outer));
              base *= 1. + (.027 - line*.16)*reveal*(1.-smoothstep(.16,.29,aa));
            }
          #endif
        }
      }
    #endif
    if (id == ${LABEL_BASE}.) base = baseColor;
    #ifdef WEIGHT_COVER
      if (id == ${LATCH+2}.) base = baseColor;
    #endif
    #ifdef GAN_FRAME
      if (vBodyView.w > .5 && (id == 3. || id == 8. || id == ${GES.clear}. || id == ${GES.cavity}.)) {
        float details = id == 8. ? 1. + cells(vLocal,vLocalN) : 1.;
        if (id == ${GES.cavity}.) details *= mix(.58,.96,smoothstep(.27,.92,spread));
        base = frameColor * details;
      }
    #endif
    #ifdef IVORY_CARRIER
      #ifdef WEILONG_WELL
        bool carrier = id == WEILONG_WELL || id == SCALE_SURFACE;
      #else
        bool carrier = id == 3. || id == 8. || id == ${GES.clear}.;
      #endif
      if (carrier && vBodyView.w > .5) {
        float radius = max(vLocal.x, max(vLocal.y,vLocal.z));
        float spill = smoothstep(17.3, 26.8, radius);
        vec3 absorb = max(vec3(0.), vPaint.a - vPaint.rgb);
        base *= 1. - (IVORY_CARRIER * spill) * absorb;
        #ifndef WEILONG_WELL
          // The sliding foot is warmer and glossier than the contact pad.
          base *= mix(vec3(1.,.978,.902),vec3(1.),smoothstep(13.,23.,length(vLocal)));
        #endif
      }
    #endif
    #ifdef BLACK_TRACKS
      // Separate the dark contact moulding from the clear spider, the
      // light magnet sleeves and the two white adjustment wheels.
      if (id == 3. || id == 8. || id == ${GES.clear}. || id == ${GES.cavity}.
          || id == ${GES.edgeRod}. || id == ${GES.pole}.) {
        base = frameColor * (1. + (id == 8. ? 4. * cells(vLocal,vLocalN) : 0.));
      }
    #endif
    #ifdef MATCH_CENTER
      if (vBodyView.w == 1. && id == SPLIT_BODY) base = vPaint.rgb;
    #endif
    #ifdef SPLIT_BODY
      // The two or three plastic halves meet along real diagonals. Colour
      // only the moving housing, leaving the hub and stems in their own resin.
      #ifdef SPLIT_EDGES
        bool splitPiece = vBodyView.w > 1.5 && vBodyView.w < 2.5;
      #else
        bool splitPiece = vBodyView.w > 1.5;
      #endif
      if (splitPiece && (id == SPLIT_BODY || id == SPLIT_PAD)) {
        vec2 e = mix(vec2(-100.), vLocal.xy, vec2(vPadX.w, vPadY.w));
        vec2 sep = vec2(e.x - e.y, max(e.x,e.y) - vLocal.z);
        vec2 fw = max(fwidth(sep)*.5, vec2(.002));
        vec2 t = smoothstep(-fw, fw, sep);
        float seam = min(abs(sep.y), sep.y > 0. ? abs(sep.x) : 100.);
        float width = max(.02, fwidth(seam));
        vec3 ink = mix(vPaint.rgb, mix(vPadY.rgb, vPadX.rgb, t.x), t.y);
        base = ink * (.89 - .41*(1.-smoothstep(0.,.065+width,seam))*.065/(.065+width));
        ${guHongPadShader}
        #ifdef GUHONG_PAD
          r = reflect(-v,n);
        #endif
      }
    #endif
    ${arcPadShader}
    ${layerContactShader}
    float ao = vSurface.y;
    #ifdef SOLAR_WEB
      if (id == ${LC.solarPad}.) {
        vec2 diagonal = vec2(vLocal.x + vLocal.z, vLocal.z - vLocal.x) * .70710678;
        vec2 q = diagonal / vec2(3.69,5.18);
        vec2 lattice = vec2(1.,1.7320508);
        vec2 a = mod(q, lattice) - .5*lattice;
        vec2 b = mod(q + .5*lattice,lattice) - .5*lattice;
        vec2 u = dot(a,a)<dot(b,b) ? abs(a) : abs(b);
        float d = max(u.x, dot(u, vec2(.5,.8660254)));
        float px = clamp(.48*fwidth(d), .003, .17);
        float cut = smoothstep(2.1,2.38,distance(vLocal.xz,vec2(25.26))) * (1.-smoothstep(.065,.17,px));
        float rib = smoothstep(.433-px,.462+px,d);
        float groove = smoothstep(.383-px,.423+px,d) * (1.-rib);
        float h = (.07*rib - .055*groove) * cut;
        vec3 dx = dFdx(vPosition), dy = dFdy(vPosition);
        vec3 uAxis = cross(dy,n), vAxis = cross(n,dx);
        float det = dot(dx,uAxis);
        vec3 bump = (dFdx(h)*uAxis + dFdy(h)*vAxis) * sign(det) / max(1.e-8,abs(det));
        n = normalize(n - .007*bump);
        r = reflect(-v,n);
        base *= 1. + .53*cut;
        ao *= 1. + (.26*rib - .64*groove)*cut;
      }
    #endif
    #ifdef SPLIT_FRAME
      // The black MGC uses the same two/three-piece moulds as the
      // coloured version. Only the exposed ABS has a diagonal joint.
      if (vPadX.w > .5 && (id == ${LC.body}. || id == ${LABEL_BASE}.)) {
        float y = vPadY.w > .5 ? vLocal.y : -100.;
        float hi = max(vLocal.x, y);
        float seam = min(abs(hi - vLocal.z), hi > vLocal.z ? abs(vLocal.x - y) : 100.);
        float aa = max(.012, fwidth(seam) * .5);
        ao *= 1. - .68 * (.083 / (.083 + aa)) * (1. - smoothstep(0., .083 + aa, seam));
      }
    #endif
    #if ORDER == 3
      if (!shell) ao *= seatLight(id);
      // Recessed cover catches are shaded by the four lip openings.
      if (shell && vBodyView.w == 1. && vLocal.z < 25.9)
        ao *= .32 + .22*smoothstep(22.55,24.4,vLocal.z);
    #endif
    if (shell) {
      #ifndef CORNER_TURN
      // The fine parting line between two injections shares one continuous
      // fillet. Filter the groove over the pixel footprint when zooming out.
      vec3 q = id == 0. ? vLocal.xyz : id == 1. ? vLocal.yzx : vLocal.zxy;
      float seam = abs(q.x - max(q.y,q.z)) * .70710678;
      #ifdef SOLAR_WEB
        if (q.x < 28.) seam = 5.;
      #endif
      vec2 grad = vec2(dFdx(seam),dFdy(seam));
      float width = sqrt(.028*.028 + dot(grad,grad)/12.);
      ao *= 1. - .48 * exp(-.5*seam*seam/(width*width)) * (.028/width);
      #endif
      base *= 1. - .165 * smoothstep(.7,.96,min(min(base.x,base.y),base.z));
    }
    #ifdef BLACK_TRACKS
      float pitchPx = length(fwidth(vLocal));
      float bone = step(.5,vEtch.z);
      float sheen = 1.-smoothstep(.32,.88,pitchPx);
      vec3 relief = vec3(.5,0.,0.);
      if (shell) {
        relief = plateRelief(vEtch.xy,pitchPx);
        float height = (.153-.057*bone)*sheen*relief.x;
        vec3 du = PITCH*dFdx(vPosition), dv = PITCH*dFdy(vPosition);
        vec3 u = cross(dv,n), w = cross(n,du);
        float det = dot(du,u);
        vec3 gradient = (dFdx(height)*u + dFdy(height)*w)*sign(det)/max(.000001,abs(det));
        n = normalize(n - gradient * smoothstep(.03,.55,vRim));
        r = reflect(-v,n);
      }
    #endif
    vec3 key = normalize(vec3(-.50,.82,.56));
    vec3 fill = normalize(vec3(.86,.24,.35));
    float sky = dot(n,key)*.5+.5;
    float edge = max(0.,dot(n,fill));
    vec3 irradiance = vec3(.347,.361,.39) + sky*sky*vec3(.84,.825,.80)
      + edge*.305 + .046*max(-n.y,0.);
    irradiance *= clamp(1.012 + vPosition.y*.047 - vPosition.x*.029,.84,1.14);
    float footprint = clamp(.36*length(fwidth(r)),0.,.48);
    float roughness = shell ? faceCoat.y : (metal ? .14 : .31);
    #if ORDER == 3
      if (id == 3. || id == 8. || id == ${GES.clear}.) roughness = .185;
      #ifdef WEILONG_WELL
      // The polished bearing surfaces and moulded lock face pick up a
      // narrower reflection than the recessed well or the textured pads.
      if ((vBodyView.w > 1.5 && id == WEILONG_WELL) || id == WEILONG_CAP
          || id == WEILONG_WHEEL || id == WEILONG_CUP) roughness = .135;
      #endif
      #ifdef AOLONG
      if (shell) roughness *= .91;
      #endif
    #endif
    vec3 studio = radiance(r,roughness + footprint);
    float grazing = pow(1.-clamp(dot(n,v),0.,1.),4.);
    float fresnel = .041 + .43*grazing;
    vec3 diffuse = base * irradiance;
    vec3 specular = studio * fresnel * (shell ? mix(.23,.78,gloss) : .49) * (1.-.9*footprint);
    #ifdef MIRROR_FILM
    if (shell) {
      // Broad highlights span adjacent plates, while the micro-flakes stay
      // fixed to the brushed surface through turns and shape changes.
      vec3 l = normalize(r + .31 * vPosition);
      float h = l.y + .27*l.x;
      float blur = mix(.44, .09, gloss) + footprint;
      float ribbon = smoothstep(-blur, blur, h + .36) - smoothstep(-blur, blur, h + .09);
      float skybox = smoothstep(-blur, .46 + blur, h);
      vec2 uv = id == 0. ? vLocal.yz : id == 1. ? vLocal.zx : vLocal.xy;
      vec2 cell = uv * 4.4;
      vec2 delta = fract(cell) - .5;
      vec3 seed = fract(floor(cell).xyx * vec3(.1031,.1030,.0973));
      seed += dot(seed, seed.yzx + 33.33);
      float flake = fract((seed.x + seed.y) * seed.z);
      float pixel = length(fwidth(cell));
      float sparkle = (1. - smoothstep(.08, .34, length(delta))) * smoothstep(.82, 1., flake)
        * (1. - smoothstep(.42, 1.2, pixel)) * pow(max(0., cos(41.*flake + 7.*h)), 6.);
      float grain = sin(uv.y * 51. + 1.7 * sin(uv.y * 22.)) *
        (1. - smoothstep(.018, .073, fwidth(uv.y)));
      float light = .39 + .43*sky + .135*skybox + gloss*(.45*ribbon - .12);
      diffuse = base * mix(irradiance*.89, vec3(light), .65+.33*gloss) * (1.+.019*grain);
      specular += studio * mix(base, vec3(1.), .13) * mix(.065, .34, gloss) * (1.-footprint)
        + vec3(sparkle * gloss * .83);
    } else if (id == ${BLACK_PAD}.0) {
      specular += studio * .046;
    }
    #endif
    if (metal) {
      diffuse = base * (.31 + .93*sky + .24*n.y);
      specular = base*studio*.47;
      #ifdef YJ_SCALE
        // Brushed screw head below the lip of the dial. Light catches
        // its rolled perimeter and falls off inside the stamped cross.
        if (id == ${F.driver}.) {
          float radius = length(vLocal.xy);
          float bevel = smoothstep(2.55,2.93,radius);
          float floorShade = smoothstep(.18,.8,vLocalN.z);
          float filterWidth = length(fwidth(vLocal.xy));
          vec2 p = floor(vLocal.xy*24.);
          float grain = fract(52.982*fract(dot(p,vec2(.066528,.005821))));
          grain = (grain-.5)*(1.-smoothstep(.029,.21,filterWidth));
          float machining = cos(31.*radius)*(1.-smoothstep(.054,.28,filterWidth));
          vec3 glint = radiance(r, .16+.65*footprint);
          diffuse *= (.32+.067*bevel+.21*grain+.029*machining)*(.47+.53*floorShade);
          specular = glint*(.06+.29*bevel+.08*grain)*base;
        }
      #endif
    }
    float alpha = 1.;
    #if ORDER == 3
    if (shell) {
      // The clear coat rolls over the coloured insert, with more internal
      // return near the rim. Preserve the actual paint and user palette.
      float rim = 1. - smoothstep(.15,1.58,vRim);
      float facing = max(dot(n,v),0.);
      float edgeReturn = rim * (1.-smoothstep(.38,.98,facing));
      diffuse *= .93 + .15*rim*gloss + .19*edgeReturn;
      #ifdef AOLONG
      // A finer, broader reflection on the Nano Skin version.
      specular *= mix(2.35,1.,gloss);
      diffuse = mix(diffuse,base*irradiance,.43);
      #endif
      // Light passing back through the thin colour insert picks up the
      // edge of the milky liner. The change is confined to the bevel.
      float bevel = 1. - smoothstep(.12,.64,vRim);
      diffuse += bevel * (.057 + .062*gloss) * (base + .12);
      #if !defined(AOLONG) && !defined(QIYI)
      if (vBodyView.w > 1.5) {
        vec3 axis = abs(vLocalN);
        float facingPad = smoothstep(.93,.998,max(axis.x,max(axis.y,axis.z)));
        // Recesses show through thin translucent inserts only. Opaque
        // injection-moulded walls and labels cannot reveal a magnet seat.
        #if !defined(SPLIT_BODY) && !defined(I4_PAD)
          diffuse *= mix(1., backing(vLocal,vLocalN), facingPad * .21 * faceCoat.w * (1.-film));
        #endif
      }
      #endif
      specular *= mix(1., .43 + 1.19*rim + .29*edgeReturn, gloss);
      // A broad reflection from above the cube and a narrow strip along
      // the cap bevel. Keep both moving continuously over the UV finish.
      float box = panel(r, normalize(vec3(-.38,.65,.67)),vec2(.69,.24),.16+footprint,-.23);
      float strip = panel(r, normalize(vec3(.16,.96,-.11)),vec2(.81,.04),.058+footprint,.31);
      specular += gloss * (vec3(.059,.063,.071)*box + vec3(.17)*strip)*(.4 + .6*rim);
    } else if (id == 3. || id == 8. || id == ${GES.clear}. || id == ${GES.edgeTip}.
        || id == ${GES.rodTip}. || id == ${GES.cornerRod}.) {
      float wrap = pow(1.-clamp(dot(n,v),0.,1.),2.);
      diffuse = mix(diffuse, base * vec3(.86,.845,.78), .22 + .37*wrap);
      diffuse += base * vec3(.161,.157,.124)*wrap;
      float band = panel(r, normalize(vec3(.45,.83,.32)),vec2(.48,.08),.079+footprint,.24);
      specular = specular * 1.72 + vec3(.145*band);
      if (id == ${GES.edgeTip}. || id == ${GES.rodTip}.) {
        // Small polished bosses stand out from the satin running surfaces.
        specular += .104 * radiance(r, .071 + footprint);
      }
    } else if (id == ${GES.lowerRing}. || id == ${GES.upperRing}. || id == ${GES.screw}.
        || id == ${AO.lower}. || id == ${AO.upper}.) {
      // Machined metal picks up the light along the circular tool path.
      vec2 t = normalize(vLocal.xy + vec2(.0001));
      float phase = clamp(dot(t, vec2(.764,.645)), -1., 1.);
      float streak = pow(abs(phase), 8.);
      float face = abs(vLocalN.z);
      float stripe = .5 + .5*dot(t,vec2(-.851,.525));
      float glint = smoothstep(.75,.88,stripe) * (1.-smoothstep(.88,.98,stripe));
      float ring = smoothstep(2.3,2.6,length(vLocal.xy));
      glint *= ring + .36;
      specular += .24 * (1.-face) * (1.-ring);
      diffuse *= .42 + .34*face + .24*phase + .29*streak;
      specular += base * (face * (.62*streak + .23*pow(abs(1.-phase*phase),12.)) + .71*glint);
    }
    if ((vBodyView.w == 0. && id == 4.) || id == ${GES.rodMagnet}.) {
      // A polished face reflects the light source head on, going almost
      // black when the magnetic cup occludes the source at a glancing angle.
      float alignment = max(0.,dot(n,v));
      float returnLight = smoothstep(.962,.998,alignment);
      specular += vec3(.72,.68,.52) * (.63*returnLight + .23*pow(returnLight,6.));
    }
    #ifdef AOLONG
    if (id == 3. || id == 8.) {
      // The cream polymer scatters light along the feet, with more
      // definition under a magnet and under the upper lip of the cup.
      float inside = 1. - smoothstep(13.,20.,length(vLocal));
      diffuse += vec3(.101,.077,.034)*inside;
      if (vBodyView.w == 1.) {
        float wall = smoothstep(7.6,8.2,length(vLocal.xy))*(1.-smoothstep(21.,26.6,vLocal.z));
        diffuse *= 1. - .18*wall;
      }
    }
    if (id == ${AO.carbon}.) {
      specular += .126 * radiance(r,.088+footprint);
    } else if (id == ${AO.rim}. || id == ${AO.ball}.) {
      // The wall is a thin spherical shell. Approximate refraction at
      // both interfaces, keeping the actual black spider visible behind it.
      const float eta = 1./1.585;
      vec3 transmitted = refract(-v,n,eta);
      float cosT = -dot(n,transmitted);
      float thickness = id == ${AO.ball}. ? .053 : .127;
      vec3 inner = normalize(n + transmitted * (thickness / max(.2,cosT)));
      vec3 ray = refract(transmitted,inner,1./eta);
      vec3 light = radiance(dot(ray,ray) < .01 ? reflect(transmitted,inner) : ray, .07+footprint);
      diffuse = vec3(.466,.259,.052) * (.47 + .36*sky + .52*light);
      specular = radiance(r,.054+footprint)*(.121+.47*grazing);
      alpha = clamp(.29 + thickness + .52*grazing + .69*specular.g,.21,.98);
    } else if (id >= ${AOF.corner}. && id <= ${AOF.collar}.) {
      specular = .094*studio + base*.28*grazing;
      diffuse *= vec3(.75,.92,1.);
    } else if (id == ${AO.gold}. || id == ${AO.steel}. || id == ${AOF.magnet}.) {
      specular += (id == ${AOF.magnet}. ? .061 : .35)*smoothstep(.92,1.,dot(n,v));
    }
    #endif
    if (id == ${GES.polycarbonate}. || id == ${GES.socket}. || (id >= ${GES.shaftX}. && id <= ${GES.shaftZ}.)) {
      // Approximate each turned section by its local cylinder. The chord
      // in the transverse plane gives the normal at the second interface.
      // Flat ribs and end faces use parallel interfaces.
      const float eta = 1. / 1.585;
      vec3 inside = refract(-v, n, eta);
      vec3 chord = inside - vShaft * dot(inside,vShaft);
      vec3 side = n - vShaft * dot(n,vShaft);
      vec3 farSide = side - 2.*chord * dot(chord,side) / max(.0001,dot(chord,chord));
      vec3 back = dot(side,side) > .35 && id != ${GES.polycarbonate}. ? normalize(farSide) : -n;
      vec3 exitRay = refract(inside, -back, 1./eta);
      bool trapped = dot(exitRay,exitRay) < .01;
      vec3 light = radiance(trapped ? reflect(inside,back) : exitRay, .054 + footprint);
      float rim = pow(1.-clamp(dot(inside,back),0.,1.),3.);
      float reflection = trapped ? .44 : .12 + .47*rim;
      float occluded = 0.;
      if (id == ${GES.socket}.) {
        // Trace the ray through the clear cup to the buried magnet. Use
        // the same axial limits and radius as the opaque insert.
        vec3 ray = refract(-normalize(vBodyView.xyz),normalize(vLocalN),eta);
        vec3 axis = sign(vLocal) * .57735027;
        vec3 transverse = ray - axis*dot(ray,axis);
        float t = clamp(-dot(vLocal,transverse)/max(.001,dot(transverse,transverse)),0.,4.5);
        vec3 hit = vLocal + ray*t;
        float z = dot(hit,axis);
        float d = length(hit - axis*z);
        occluded = (1.-smoothstep(1.39,1.67,d))*smoothstep(6.7,6.98,z)*(1.-smoothstep(8.43,8.68,z));
      }
      float root = 1. - smoothstep(5.6,11.,length(vLocal));
      // The thicker junction scatters more light from the ivory shells.
      vec3 tint = mix(vec3(1.,.961,.89), vec3(1.,.81,.62),root);
      #ifdef PEARL
        tint = mix(vec3(1.,.95,.99),vec3(1.,.74,.84),root);
      #endif
      #ifdef AMYTH
        tint = mix(vec3(.94,.8,1.),vec3(1.,.66,.83),root);
      #endif
      diffuse = tint * (.066 + .118*sky*sky + .19*grazing + .094*root + light*reflection);
      diffuse = mix(diffuse, vec3(.027,.025,.022), occluded);
      specular = radiance(r, .034 + footprint) * (.163 + .56*grazing);
      #ifdef AMYTH
        if (id >= ${GES.shaftX}. && id <= ${GES.shaftZ}.) {
          diffuse = vec3(1.,.82,.96)*(.64+.45*sky);
          alpha = .93;
        } else
      #endif
      alpha = clamp(.315 + .51*grazing + .65*specular.g + .36*diffuse.g + .36*occluded - .047*root, .19, 1.);
    }
    #endif
    #if ORDER >= 4 || defined(CORNER_TURN) || defined(CAP_MAGNET)
    // Camera light on a circular brushed finish. Reuse the cap rim field
    // for the disc radius and filter the two lobes below pixel scale.
    #ifdef CAP_MAGNET
    if ((id == CAP_MAGNET || id == CAP_ROTOR) && vRim > 0.) {
    #else
    if (id == ${BRUSHED}.0) {
    #endif
      vec2 dr = vec2(dFdx(vRim), dFdy(vRim));
      float size = max(length(dr), .0001);
      float spoke = dot(dr / size, normalize(key.xy));
      float visible = smoothstep(0., size, vRim) * (1. - smoothstep(.23, .72, size));
      diffuse = vec3(.37,.44,.53) * (.35 + .74*sky + .66*(spoke*spoke - .5)*visible);
      specular = studio * .21;
    }
    #endif
    #if ORDER >= 4 || defined(CORNER_TURN)
    if (id == ${RESIN}.0 || id == ${VIOLET_RESIN}.0) {
      float facing = clamp(dot(n, v), 0., 1.);
      diffuse = mix(vec3(.012,.055,.28), vec3(.025,.36,.94), facing) * (.4 + sky);
      if (id == ${VIOLET_RESIN}.0) diffuse = mix(vec3(.13,.02,.21), vec3(.58,.17,.82), facing) * (.4 + sky);
      specular = studio * (.12 + .52*grazing) + vec3(.03,.11,.19)*grazing;
    }
    #endif
    #ifdef PART_COUNT
    #ifdef WEILONG_WELL
    if (finish == 0. && vBodyView.w > 1.5 && id == WEILONG_WELL) {
      // The thinner running lips pass more light through the ivory resin.
      float rim = 1. - smoothstep(12.7,16.1,length(vLocal));
      diffuse += base * .082*rim;
      specular += studio * (.043 + .014*rim);
    }
    #endif
    #ifdef CLEAR_FACE_PAINT
    if (id < 2.5) finish = 2.;
    #endif
    if (finish == 2.) {
      // Two interfaces of a thin injection-moulded wall. The actual board,
      // poles and shafts are depth-tested in the underlying opaque pass.
      const float eta = 1. / 1.585;
      vec3 through = refract(-v, n, eta);
      float path = 1. / max(.32, -dot(n,through));
      vec3 rear = normalize(n + .095 * through * path);
      vec3 ray = refract(through, rear, 1. / eta);
      float internal = 1. - step(.01, dot(ray,ray));
      vec3 light = radiance(mix(ray, reflect(through,rear), internal), .064 + footprint);
      float dye = 1. - min(base.r,min(base.g,base.b));
      float wall = .22 + .46*dye;
      vec3 tint = pow(max(base, vec3(.001)),vec3(path));
      diffuse = tint * (.16 + .24*sky + .43*light + .19*grazing);
      specular = radiance(r,.038+footprint) * (.134+.5*grazing);
      alpha = clamp(wall*path + .51*grazing + .62*specular.g + .22*internal,.22,.99);
      #ifdef MILKY_GLOBE
        // AoShi V4 regular two/three-track shells diffuse almost all
        // transmitted light. Keep the warm edge tint and the mould seam.
        if (id == ${LC.hub}.) {
          diffuse = mix(base * irradiance, diffuse, .16);
          specular = radiance(r, .22+footprint) * (.042+.105*grazing);
          alpha = clamp(.89 + .085*grazing + .05*(path-1.), .89, .99);
        }
      #endif
      #ifdef ZEPHYR
        // Keep the raised ribs distinct while the numbers remain visible
        // below the two layers of the folded transparent lever.
        if (id >= 170. && id < 200.) {
          float rim = smoothstep(.07,.91,1.-max(0.,dot(n,v)));
          bool carrier = id==170.;
          diffuse = vec3(1.,.934,.922)*(.43+.51*sky+.31*light+.36*rim);
          specular = radiance(r,.034+footprint)*(.046+.51*rim);
          alpha = min(1., (carrier ? .398 : .18)+.38*rim+.16*specular.g);
          ao = mix(ao,1.,carrier ? .54 : .3);
        }
      #endif
      #ifdef CLEAR_BETA
        // The walls around a locating socket are seen mostly at grazing
        // incidence. Reflection builds on the shoulder, leaving the bore open.
        bool rib = id == ${F.rib}.;
        bool carriage = id == ${F.shell}. || id == ${F.shoe}. || id == ${F.trim}.;
        if (rib || carriage) {
          float slope = 1. - max(dot(n,v),0.);
          float edge = smoothstep(.16,.84,slope);
          vec3 throughDye = pow(max(base,vec3(.001)),vec3(.62+.62*path));
          vec3 reflected = radiance(r,.029+footprint);
          diffuse = throughDye * (.66+.37*sky+.4*light+.32*reflected);
          specular = reflected * (.029 + .63*grazing);
          if (rib) {
            specular += vec3(.043)+edge*(.85+.68*reflected);
            diffuse *= .59 + .84 * edge;
          }
          alpha = rib ? .35+.63*edge : min(.91,.46+.19*slope+.38*grazing+.12*specular.g);
          ao = mix(ao,1.,rib ? .76 : .39);
        }
      #endif
      #ifdef GUHONG_PAD
        if (id == ${F.dial}.) {
          float wallRim = smoothstep(.09,.75,grazing);
          diffuse += vec3(.34,.028,.14) * (.48+.52*sky);
          alpha = clamp(.52+.31*wallRim+.18*specular.g,.5,.95);
        }
        if (id == ${F.travel}. || id == ${F.tension}.) {
          // Light returns through the thin rim from the pink insert and
          // the ivory cup. Leave the tooth roots and the bore darker.
          float top = smoothstep(.44, .98, abs(vLocalN.z));
          float thickness = smoothstep(1.03, 1.25, path);
          float rim = smoothstep(.14,.53,1.-abs(vLocalN.z));
          float scatter = smoothstep(.43,.96,sky);
          vec3 bounce = tint * (.055+.32*scatter) + vec3(.106,.018,.059)*sky;
          diffuse += bounce * (.34+.66*top) * (1.-.78*thickness);
          vec3 facet = radiance(r, .091 + footprint);
          specular += (.043 + .077*grazing)*facet;
          specular += (.118*rim+.11*scatter)*max(facet-vec3(.39),vec3(0.));
          alpha = clamp(alpha - .070 * top + .104*thickness, .19, .99);
        }
      #endif
      #ifdef CLEAR_FACE_PAINT
      if (id < 2.5) {
        // NEO transparent caps have a polished bevel over a clear carrier.
        // Add the tinted return from the backing and the narrow, white
        // reflection along the curved lip. Keep dark magnets visible.
        float lip = 1. - smoothstep(.035,.69,vRim);
        vec3 transmitted = tint * (.21 + .39 * irradiance);
        diffuse += transmitted * (1. + .28 * lip);
        specular += (.42 + .24 * studio) * lip * (1. - .69 * footprint);
        alpha = clamp(alpha - .045 * dye + .31 * lip, .21, .98);
      }
      #endif
    } else if (finish == 1.) {
      float onAxis = pow(max(0.,dot(n,v)),30.);
      specular += base * (.21*onAxis + .08*grazing);
    } else if (finish == 3.) {
      specular *= .16;
    } else if (finish == 4.) {
      specular = radiance(r,.52+footprint)*(.008+.04*grazing);
    } else if (finish == 5.) {
      // V11 SE CF, 5PuId_zETZQ at 313 s. A dark moulded shaft with
      // narrow highlights around the six arms and over the root webs.
      float shoulder = pow(1.-clamp(dot(n,v),0.,1.),2.);
      specular += radiance(r,.103 + footprint) * (.064 + .123*shoulder);
      specular += vec3(.11,.12,.13) * shoulder * (.52 + .48*sky);
    } else if (finish == 0.) {
      specular += radiance(r,.136+footprint)*(.021+.078*grazing);
    }
    #ifdef OIL_WELLS
      // An isolated view lifts external occlusion, but the sidewall
      // still shades the floor of every blind bore in the mould.
      if (id == OIL_WELLS && vRim > 0.) {
        float well = smoothstep(.03,.82,vRim);
        diffuse *= 1. - .53*well;
        specular *= 1. - .88*well;
        if (finish == 2.) alpha = min(.94,alpha + .13*well);
      }
    #endif
    #if defined(SCALE_SURFACE) && !defined(ARC_PAD)
      if (id == SCALE_SURFACE && vBodyView.w > SCALE_FACES) {
        float ribs = scales(vLocal,vLocalN);
        diffuse *= 1. + (finish == 2. ? 2.8 : 1.35)*ribs;
        // The dark SE runners reveal the scallops mainly in their highlights.
        if (finish == 0.) specular += vec3(max(ribs,0.)*.93) * (1.-smoothstep(.04,.25,base.g));
        if (finish == 2.) alpha = clamp(alpha + .13 + .6*ribs,.22,.99);
      }
    #endif
    #endif
    #ifdef SMOKED_BALL
    if (id == SMOKED_BALL) {
      // Tiny reflective flecks follow the smoked hub through slice turns.
      vec3 cells3 = vLocal * 3.55;
      vec3 seed = fract(floor(cells3) * vec3(.1617,.1129,.2137));
      seed += dot(seed,seed.zxy+39.13);
      float flake = fract((seed.x+seed.y)*seed.z);
      float size = length(fwidth(cells3));
      float spot = 1. - smoothstep(.19,.36+size*.17,length(fract(cells3)-.5));
      float glitter = spot * smoothstep(.7,1.,flake) * (1.-smoothstep(.35,1.52,size))
        * pow(.5+.5*sin(46.*flake+6.*r.x+3.*r.z),3.);
      specular += vec3(1.,.81,.49) * .71*glitter;
      alpha = min(.99,alpha+.13);
    }
    #endif
    #if defined(CLEAR_GAN_PLATE) || defined(CLEAR_GAN_FRAME)
    // The clear carrier and the coloured cover are different mouldings.
    // Draw metal and printing first, then the case and finally its lens.
    // A fitted adhesive label remains opaque, including when viewed obliquely.
    bool latch = id >= ${LATCH}.;
    bool lens = false;
    bool frame = false;
    #ifdef CLEAR_GAN_PLATE
      lens = (film < .5 && shell) || id == ${LABEL_BASE}.;
    #endif
    #ifdef CLEAR_GAN_FRAME
      frame = id == 3. || id == 8. || id == ${GES.clear}. || id == ${GES.cavity}.;
    #endif
    if (latch) {
      vec3 resin = film > .5 ? baseColor : vPaint.rgb;
      float stripe = abs(dot(vLocalN,normalize(vBodyView.xyz)));
      diffuse = resin * (.84+.42*sky) * (.54+.82*stripe);
      specular = radiance(r,.042+footprint)*(.16+.63*grazing)+vec3(.19)*stripe;
      alpha = min(.94,.52+.38*grazing+.43*specular.g);
      #ifdef LIME_CARRIAGE
        // A second surface below the transparent plate catches the rim
        // light. The moving highlight follows the actual collar and ribs.
        diffuse += (.32+.59*stripe)*sqrt(max(resin,.001));
        specular += (.33+.46*stripe)*(vec3(.72)+.67*resin);
        alpha = .88;
      #endif
    } else if (lens || frame) {
      vec3 dye = lens ? base : frameColor;
      // Refract a view ray into the mould. Where it exits at an edge
      // instead of the flat underside it catches the folded gold lip.
      vec3 localRay = refract(-normalize(vBodyView.xyz),normalize(vLocalN),1./1.57);
      vec3 dx = dFdx(vLocal), dy = dFdy(vLocal);
      vec3 ng = cross(dx, dy);
      vec3 grad = (cross(dy,ng)*dFdx(vRim) + cross(ng,dx)*dFdy(vRim)) / max(dot(ng,ng),1.e-10);
      float tilt = clamp(dot(localRay,grad),-.71,.71);
      float contact = vRim + tilt*1.54;
      float rim = lens ? 1. - smoothstep(.06,.97,contact) : 0.;
      float lip = lens ? 1. - smoothstep(.06,.29+.4*fwidth(contact),abs(contact-.42)) : 0.;
      float eta = 1. / 1.57;
      vec3 incident = refract(-v,n,eta);
      float path = 1. / max(.26,-dot(incident,n));
      vec3 exitN = normalize(n + (rim*.52 - .037)*incident*path);
      vec3 transmitted = refract(incident,exitN,1./eta);
      float trapped = 1. - step(.001,dot(transmitted,transmitted));
      vec3 inner = radiance(mix(transmitted,reflect(incident,exitN),trapped), .088+footprint);
      float grain = frame && id == 8. ? cells(vLocal,vLocalN) : 0.;
      float density = 1. - min(dye.g,min(dye.r,dye.b));
      float polish = lens ? gloss : .78;
      // Dye deepens at the folded sides of the cover and in the honeycomb ribs.
      vec3 tint = pow(max(dye,.001), vec3((.87+.24*rim)*path));
      diffuse = tint * (.28+.39*sky+.26*inner+.58*rim) * (1.+grain);
      specular = radiance(r,.042+footprint+.19*(1.-polish)) * (.026+.054*polish+.38*grazing);
      float wall = lens ? .18+.27*density : .31+.23*density;
      #ifdef SMOKED_BALL
        // The dark sliding block stops short of the outside corner.
        // Use the exit ray at that depth to distinguish the clear mitre
        // from the area seen against the contact block.
        vec3 projected = vLocal + 3.22 * localRay * path;
        float second = max(min(projected.x,projected.y),min(projected.z,max(projected.x,projected.y)));
        float bend = smoothstep(22.4,26.65,second);
        float returnRay = 1.-smoothstep(.0,1.05,abs(second-25.48));
        wall = .15 + .47*bend + .10*lip;
        // Amber resin is thickest at the folded edge. Its total internal
        // reflections are warm even against the polished black carriage.
        tint *= vec3(1.,.89,.71);
        diffuse *= vec3(1.37,1.05,.81);
        specular += tint*(.34*bend + .13*rim)*(.18 + sky + vec3(inner.r));
        diffuse *= .72+.58*rim+.53*bend+.31*inner;
        specular += tint * (.14*returnRay+.29*bend*inner);
        if (vBodyView.w < 1.5) {
          float aperture = smoothstep(4.8,5.3,length(vLocal.xy));
          wall *= .43+.57*aperture;
          // The ring is refracted outward through the clear lid. The
          // image softens as the cap rises away from the keyed sleeve.
          vec2 p = vLocal.xy + 2.54*localRay.xy*path;
          float d = length(p);
          float a = max(.09,fwidth(d));
          float sleeve = 1.-smoothstep(.36,.48+.38*a,abs(d-4.97));
          float bolt = 1.-smoothstep(.7,1.1+.32*a,d);
          float direct = (1.-smoothstep(0.,.14,spread)) * smoothstep(.4,.95,dot(n,v));
          float gold = (sleeve+.82*bolt)*direct;
          diffuse = mix(diffuse,vec3(1.48,.314,.014)*(.84+.35*sky),gold);
          specular += vec3(.38,.085,.009)*gold;
          wall += .58*gold;
        }
      #endif
      #ifdef PEARL
        // The Aqualis outer resin diffuses much more light than the
        // pigment-rich pink carriage that can be seen at every joint.
        if (lens) {
          float joint = max(1.-smoothstep(.4,2.46,vRim), .39*rim);
          wall = .66 - .26*joint;
          diffuse = tint * (.92+.29*sky+.075*inner+.18*rim)
            * mix(vec3(1.15,1.01,1.02),vec3(1.1,.64,.72),joint);
          // Violet at grazing incidence, pink in the centre of the
          // highlight. The unlabelled centre is a fluted pearl-white lid.
          float phase = dot(n,v);
          vec3 mica = mix(vec3(.13,.075,.21),vec3(.13,.028,.057),smoothstep(.42,.9,phase));
          specular += mica * (.45 + .38*cos(12.*phase + 1.4*sky));
          if (vBodyView.w == 1.) {
            vec2 p = vLocal.xy;
            float d = length(p);
            float a = atan(p.y,p.x+.00001);
            float aa = max(.024,fwidth(d));
            float ring = (1.-smoothstep(.12,.19+.56*aa,abs(d-4.36)))
              + (1.-smoothstep(.1,.22+.5*aa,abs(d-7.58)));
            float band = smoothstep(4.23,4.78,d)*(1.-smoothstep(7.14,7.6,d));
            float spoke = .65*pow(max(0.,cos(12.*a)),8.)+.35*cos(12.*a);
            float petal = 1.-smoothstep(.06,.18+.51*aa,abs(d-(1.3+.2*cos(5.*a))));
            diffuse = mix(diffuse,vec3(1.,.97,.996)*(.88+.22*sky),.78) * (1.-.29*band+.24*spoke*band-.38*petal);
            specular += vec3(1.,.87,.89)*(.54*ring+.17*band*spoke);
            wall = .87-.23*band;
          }
        } else {
          diffuse = pow(max(tint,.001),vec3(.66,1.97,1.68))*(1.16+.55*sky+.46*inner);
          specular += vec3(1.,.07,.24)*(.067+.13*grain);
          wall = .67;
        }
      #endif
      #ifdef ANNIVERSARY_251
        // The 251's milky white insert admits more of the internal
        // webs and adjacent colours than the saturated blue/red pieces.
        float clearSide = smoothstep(.45,.72,min(dye.r,min(dye.g,dye.b)));
        float joint = (1.-smoothstep(.5,2.8,vRim));
        vec3 rayHit = vLocal + 4.7*path*localRay;
        vec2 place = id == 0. ? rayHit.yz : id == 1. ? rayHit.zx : rayHit.xy;
        vec2 sideMix = smoothstep(vec2(.34),vec2(1.23),place/PITCH);
        vec3 mixed = max(vec3(0.),vAcrossU*sideMix.x + vAcrossV*sideMix.y);
        // Red, orange and blue bleed through the milky top tile as
        // the oblique ray meets either perpendicular coloured side.
        vec3 bounce = max(vec3(.02), vec3(1.) + mixed - sideMix.x - sideMix.y);
        float backing = 1.-smoothstep(.07,.8,spread);
        wall = mix(.65,.71,clearSide) + .054*joint;
        vec3 overWhite = mix(tint,vec3(1.)*mix(vec3(.98),bounce,.74),clearSide);
        diffuse = overWhite*(1.02+.34*sky+.26*inner+.36*rim);
        diffuse += (.12+.23*backing)*clearSide*sqrt(bounce);
        specular *= .66;
      #endif
      #ifdef AMYTH
        // Small reflective inclusions are embedded through the pale cover.
        // The inner key and its honeycomb mould use a much denser dye.
        float seam = smoothstep(.15,2.19,contact);
        vec3 prism = vec3(.41,.1,.84);
        vec3 lamp = radiance(r,.038+footprint+.14*(1.-polish));
        if (lens) {
          float bend = .5+.5*dot(normalize(vBodyView.xyz),normalize(vLocalN));
          wall = .38 + .118 * seam;
          diffuse = pow(tint,vec3(.96,1.08,.91))*(.78+.43*sky+.21*inner);
          diffuse = mix(diffuse,vec3(.31,.061,.73),.26*(1.-seam));
          specular = lamp*(.054+.49*grazing) + vec3(.026,.009,.044)*(1.+bend);
          if (vBodyView.w == 1.) {
            float d = length(vLocal.xy+1.95*localRay.xy*path);
            float cup = 1.-smoothstep(5.73,6.35,d);
            wall += .13*cup;
            specular += vec3(.17,.11,.21)*(1.-smoothstep(.13,.42,abs(d-5.87)));
          }
        } else {
          float rib = smoothstep(.012,.16,grain);
          diffuse = vec3(.97,.32,1.02)*pow(tint,vec3(.94,.73,1.45))*(.53+.37*sky+.44*inner);
          specular = lamp*(.014+.41*grazing) + prism*(.011+.32*rib);
          wall = .727+.124*rib;
          ao = mix(ao,1.,.25);
        }
      #endif
      #ifdef LIME_CARRIAGE
        // Light scattered in the fluorescent carrier travels through a
        // separate dyed cover. The near-clear top transmits more of it
        // than the deep blue and violet sides do.
        float fade = 1.-smoothstep(.09,.72,spread);
        vec3 lime = pow(max(frameColor,.001),vec3(.89,.48,1.17));
        float band = smoothstep(.015,.144,grain);
        vec3 lamp = radiance(r,.047+footprint+.15*(1.-polish));
        if (lens) {
          float clearPlate = 1.-smoothstep(.13,.59,density);
          float joint = 1.-smoothstep(.14,1.42,contact);
          float yellow = smoothstep(.37,.61,min(dye.r,dye.g)) * (1.-smoothstep(.09,.62,dye.b));
          float deepBlue = smoothstep(.26,.47,dye.b)*(1.-smoothstep(.01,.054,dye.r))*(1.-smoothstep(.32,.52,dye.g));
          float violet = smoothstep(.27,.54,dye.b) * smoothstep(.051,.101,dye.r) * (1.-smoothstep(.18,.36,dye.g));
          vec3 rich = pow(max(dye,.001),vec3(1.31*path));
          rich *= mix(vec3(1.),vec3(1.83,.155,1.19),violet);
          rich *= mix(vec3(1.),vec3(.68,.355,1.36),deepBlue);
          vec3 bleed = mix(lime,vec3(1.),clearPlate*.38);
          vec3 substrate = mix(rich,bleed,.59*yellow*fade);
          substrate = mix(substrate,bleed,clearPlate*(.095+.31*fade));
          diffuse = substrate * (.94+.23*sky+.36*inner+.38*joint-.214*yellow);
          specular = lamp*(.007+.31*grazing) + sqrt(tint)*(.058*joint+.04*rim);
          wall = mix(.62,.35,clearPlate) + .011*joint - .073*yellow;
          // Refracted footprint of the raised collar and ladder catches,
          // projected at the underside of the tile. The path shortens
          // as the viewer moves toward the normal of each separate face.
          vec3 hit = vLocal + 1.47*localRay*path;
          vec2 st = id == 0. ? hit.yz : id == 1. ? hit.zx : hit.xy;
          vec2 crossRay = id == 0. ? localRay.yz : id == 1. ? localRay.zx : localRay.xy;
          float contrast = (1.-.79*clearPlate) * (.12 + .88*smoothstep(.16,.95,abs(crossRay.x+crossRay.y)));
          if (vBodyView.w > 2.5) {
            float rr = length(st-vec2(24.12));
            float arc = 1.-smoothstep(.143,.23+.55*fwidth(rr),abs(rr-1.65));
            specular += (.14 + .25*(1.-abs(dot(v,n)))) * (sqrt(tint)+vec3(.64)) * arc * contrast;
          } else if (vBodyView.w > 1.5) {
            vec2 slot = (id == 0. ? st.yx : st) - vec2(20.967,0.);
            slot.y = abs(slot.y)-7.51;
            vec2 edge = abs(abs(slot)-vec2(1.74,.98));
            float bar = min(edge.y,min(edge.x,abs(slot.x)));
            float rib = (1.-smoothstep(.065,.16+.49*fwidth(bar),bar))
              * (1.-smoothstep(.94,1.13,max(abs(slot.x)/1.77,abs(slot.y))));
            specular += (vec3(.103)+sqrt(tint)*.32)*rib*(.17+.64*contrast);
          } else {
            float d = length(vLocal.xy+2.42*localRay.xy*path);
            float cup = 1.-smoothstep(5.22,6.45,d);
            wall *= 1.-.29*cup;
          }
        } else {
          diffuse = lime*(.81+.34*sky+.39*inner+.44*band);
          specular = lamp*(.031+.49*grazing)+lime*.18*band;
          wall = .51+.18*band;
        }
        ao = mix(ao,1.,.44);
      #endif
      #ifdef ZEPHYR
        // The nearly colourless white face transmits the edge of the two
        // adjoining tiles. View-dependent paths keep the glints on the rim.
        if (lens) {
          float dyeDensity = smoothstep(.13,.63,density);
          float joint = 1. - smoothstep(.12,1.62,contact);
          float az = abs(dot(normalize(vLocalN),normalize(vBodyView.xyz)));
          vec3 dyeThrough = pow(max(dye,.001),vec3((1.37+.53*joint)*path));
          vec3 glint = radiance(r,.03+.15*(1.-polish)+footprint);
          float arc = 1.-smoothstep(.03,.41,abs(contact-.9));
          wall = mix(.43,.687,dyeDensity) + .058*(1.-az);
          diffuse = dyeThrough * (.76+.37*sky+.14*inner+.16*joint);
          if (vBodyView.w > 1.5) {
            vec3 pos = vLocal + 4.1*path*localRay;
            vec2 both = id==0. ? pos.yz : id==1. ? pos.zx : pos.xy;
            vec2 pickup = smoothstep(vec2(9.6),vec2(26.5),both);
            vec3 adjacent = (vAcrossU*pickup.x+vAcrossV*pickup.y)/max(1.,pickup.x+pickup.y);
            vec3 scatter = mix(vec3(1.,.42,.23), adjacent,.66);
            float tip = max(pickup.x,pickup.y);
            vec3 transmittedSide = mix(vec3(1.,.62,.53),scatter,.76*tip);
            vec3 clearDye = (.21+.53*sky)*vec3(1.,.8,.79)+1.11*transmittedSide;
            diffuse = mix(diffuse, clearDye, (1.-dyeDensity)*(.93+.07*tip));
            diffuse += (.02+.36*tip*tip)*adjacent*dyeDensity*(1.-.43*joint);
            wall += .095*tip;
          } else {
            // The visible numbers are on the moving dial, under the lid.
            float opening = 1.-smoothstep(6.33,7.4,length(vLocal.xy + 2.35*localRay.xy));
            diffuse = mix(diffuse,vec3(1.29,.69,.59), (1.-dyeDensity)*.46);
            wall *= 1.-.56*opening;
          }
          specular = glint*(.012+.44*grazing)+tint*(.33*arc+.095*lip);
          ao = mix(ao,1.,.61);
        }
      #endif
      #if defined(PEARL) || defined(SMOKED_BALL) || defined(ANNIVERSARY_251) || defined(AMYTH)
        // Filter the flecks once more than one resin inclusion falls
        // inside a pixel. They must turn with the plate, not the camera.
        vec3 layer = vLocal*3.21;
        vec3 seed = fract(floor(layer)*vec3(.1031,.1137,.1139));
        seed += dot(seed,seed.zxy+32.39);
        float phase = fract((seed.x+seed.y)*seed.z);
        float sparkle = pow(max(0.,sin(81.*phase+5.*r.y+3.*r.z)),9.)*smoothstep(.64,1.,phase);
        sparkle *= 1.-smoothstep(.55,1.6,length(fwidth(layer)));
        #ifdef ANNIVERSARY_251
          sparkle *= .49;
        #endif
        #ifdef PEARL
          sparkle *= .39;
        #endif
        #ifdef AMYTH
          float facet = smoothstep(.28,.86,fract(phase*31.91));
          sparkle *= lens ? .42+2.72*facet : .34;
        #endif
        specular += sparkle*sqrt(tint)*.49;
        if (lens) wall += sparkle*.24;
      #endif
      specular += sqrt(tint)*(.65*lip+.12*rim);
      #ifdef CLEAR_BETA
        // The green and the pink versions have the same clear outer wall.
        // Saturation comes mostly from the long path through the carriage.
        vec3 darkTint = pow(max(dye,.001), vec3((1.43+.28*rim)*path));
        float broad = pow(max(dot(v,n),0.),4.);
        float glassRim = 1. - smoothstep(.02,.63,abs(contact - .86));
        float trace = smoothstep(.17,.32,glassRim)*(1.-smoothstep(.48,1.,glassRim));
        float skyward = smoothstep(.5,.94,n.y);
        float green = smoothstep(.3,.78,dye.g-dye.r);
        float crown = smoothstep(.92,4.92,contact);
        diffuse = darkTint * (.26+.27*sky+.26*inner+.56*rim) * (1.+.52*green);
        diffuse += darkTint*.56*(1.-crown)*broad;
        if (lens && vBodyView.w < 1.5) {
          // The clear lid lies just above the dial. Its curved skirt
          // catches a soft ring of reflected light around the screw.
          vec2 p = vLocal.xy + 2.26*path*localRay.xy;
          float spindle = 1. - smoothstep(2.92,3.25,length(p));
          float seat = 1. - smoothstep(0.,.12,spread);
          float bore = 1. - smoothstep(5.41,6.18,length(p));
          diffuse *= 1.-.43*seat*bore*(1.-spindle);
          diffuse += seat * (vec3(.6)*spindle + .145*darkTint*(1.-bore));
        }
        specular = radiance(r,.029+footprint+.14*(1.-polish))*(.009+.67*grazing)
          + (.85*lip+.094*rim+.33*trace)*sqrt(tint);
        float glint = abs(dot(normalize(vBodyView.xyz),normalize(vLocalN)));
        float halo = smoothstep(.65,1.,glint)*rim;
        specular += vec3(.76)*lip*lip + (.019-.016*broad+.39*skyward)*sky;
        specular += vec3(.23)*halo*halo + sqrt(tint)*rim*rim*.39;
        wall = lens ? .14+.21*broad*density+.236*skyward : .21+.17*density;
        ao = mix(ao,1.,.7);
      #endif
      alpha = clamp(wall * path + .18*rim + .28*lip
        + .27*trapped + .46*grazing + .42*specular.g + grain, .095, .98);
    }
    #endif
    #ifndef MIRROR_FILM
    if (shell) {
      // Grain travels with the plastic, not the screen. Filter high
      // frequencies in millimetres, especially on the miniature rear view.
      float pixel = length(fwidth(vLocal));
      float grain = 0., broad = 0.;
      if (pixel < .31 && faceCoat.z > .001) {
        #ifdef CORNER_TURN
          vec3 p = vLocal;
          p.xy = mat2(.735,.678,-.678,.735) * p.xy;
          float fine = resinVolume(9.35*p);
          broad = resinVolume(4.13*vLocal.zxy + 1.75);
        #else
          vec2 uvGrain = id == 0. ? vLocal.yz : id == 1. ? vLocal.zx : vLocal.xy;
          vec2 s = mat2(.735,.678,-.678,.735) * uvGrain;
          float fine = resinNoise(9.35*s);
          broad = resinNoise(4.13*uvGrain + 1.75);
        #endif
        broad *= 1.-smoothstep(.095,.31,pixel);
        grain = (fine*(1.-smoothstep(.045,.147,pixel)) + .54*broad) * faceCoat.z;
      }
      diffuse *= 1. + grain;
      specular *= 1. + 2.55*grain;
      float lobe = panel(r, normalize(vec3(.29,.57,.79)),vec2(.51,.072),
                         .028 + 1.1*roughness + footprint,.31);
      float roller = 1.-smoothstep(.05,.67,vRim);
      specular += lobe * (.009 + .13*gloss*gloss) * (1. + .53*roller) * (1.-footprint);
      diffuse *= 1. + .047*roller * (faceCoat.w-.56);
      #ifdef VELVET_SURFACE
        // YuXin VT is a velvet-finish moulded surface. A broad shoulder
        // reflects at grazing angles with much less contrast than a UV
        // strip. Anchor the fine stipple to each insert as the layer turns.
        if (velvet > .5) {
          vec2 local = id == 0. ? vLocal.yz : id == 1. ? vLocal.zx : vLocal.xy;
          float nap = resinNoise(local*6.6 + vec2(12.7, 47.1)) *
                      (1.-smoothstep(.08,.25,pixel));
          float rimLight = pow(1.-clamp(dot(n,v),0.,1.),2.3);
          float scatter = (.17 + .66*rimLight) * (.4 + .33*sky + .15*edge);
          diffuse *= .984 + .064*nap;
          specular = specular * (.57 + .41*nap)
            + (.058 + .025*nap)*scatter*(.83 + .17*base)
            + (.022*rimLight + .006) * studio;
        }
      #endif
      #ifdef BLACK_TRACKS
        vec2 local = mod(vEtch.xy + .5*PITCH, PITCH) - .5*PITCH;
        float a = clamp(.58*pixel,.025,.44);
        float pressed = .124*(relief.x-.5) - .24*relief.y + .17*relief.z;
        diffuse *= 1. + sheen*(pressed*(1.-.53*bone));
        specular *= 1. + sheen*(.62*relief.x-.89*relief.y+.27*relief.z);
        specular += .16*sheen*relief.y*(.14+studio)*gloss;
        // Only the four side centres carry the tapered scratches.
        if (vBodyView.w == 1. && abs(vEtch.z) < .5) {
          vec2 cut = mat2(.82,.572,-.572,.82) * local;
          float strip = clamp(floor(cut.x/1.53+.5), -1.,1.);
          float f = (cut.y + .33*strip)/5.2;
          float width = .31*max(0.,1.-f*f);
          float groove = abs(cut.x-1.53*strip-.63*f*f-.34*f);
          float blade = (1.-smoothstep(width-a,width+a,groove)) * (1.-smoothstep(.76,1.,abs(f)));
          diffuse *= 1.-.91*blade;
          specular *= 1.-.86*blade;
        }
        float edge = 1.-smoothstep(.22-.48*pixel, .29+.48*pixel, vRim);
        diffuse = mix(diffuse, frameColor * irradiance, edge);
        specular = mix(specular, studio*(.038+.14*grazing),edge);
      #endif
      #ifdef IRIDESCENT_UV
        // The clear TG anniversary coating shifts the reflection as a
        // face turns. Keep the ABS colour fixed under the coating. The
        // optical path is a visual fit, not a measured film thickness.
        float cosine = clamp(dot(n,v),0.,1.);
        float slab = sqrt(1. - (1. - cosine*cosine) / (1.47*1.47));
        float optical = (1.274 + .022*roller + .002*broad)*slab;
        vec3 shift = cos(optical*vec3(9.97,11.51,13.52));
        float energy = (1.-smoothstep(.06,.35,footprint))*iridescence;
        vec3 reflected = (studio*.045 + .085*lobe + vec3(.023)) * (.46+roller+.38*grazing);
        specular = max(vec3(0.),specular*(1.+.56*shift*energy) + energy*reflected*(.55+.5*shift));
      #endif
      if (film > .5) {
        float bevel = 1.-smoothstep(.02,.12+pixel*.4,vRim);
        #ifdef BRIGHT_LABELS
          // The bright Warrior adhesive reflects light through its dye.
          // Keep the whites brighter than the adjacent black mould and
          // avoid lifting all three channels equally on coloured stickers.
          vec3 sheetBase = vPaint.rgb;
          float pigment = 1. - min(sheetBase.r,min(sheetBase.g,sheetBase.b));
          vec3 undercoat = sheetBase * (1.06 + .13 * sky + .19 * pigment);
          diffuse = mix(diffuse, undercoat, .65);
          specular *= mix(vec3(.33), .83 + .17*sheetBase, smoothstep(.39,.91,gloss));
        #endif
        diffuse *= .993-.27*bevel;
        specular *= .67 + bevel*.61;
      }
    }
    #endif
    #ifdef PAINT_MARGIN
    if (shell) {
      // Sprayed colour follows the mould. A masked border exposes the
      // substrate with no vinyl edge, extra thickness or adhesive shadow.
      vec2 point = id == 0. ? vLocal.yz : id == 1. ? vLocal.zx : vLocal.xy;
      vec2 q = abs(mod(point + PITCH*.5, PITCH) - PITCH*.5)
        - (PITCH*.5 - PAINT_MARGIN - PAINT_RADIUS);
      float sd = length(max(q,0.)) + min(max(q.x,q.y),0.) - PAINT_RADIUS;
      float aa = max(.035, .58 * fwidth(sd));
      float front = id == 0. ? vLocalN.x : id == 1. ? vLocalN.y : vLocalN.z;
      float paint = (1.-smoothstep(-aa,aa,sd)) * smoothstep(.68,.98,front);
      diffuse = mix(frameColor * irradiance, diffuse, paint);
      specular = mix(.39 * studio * fresnel, specular, paint);
    }
    #endif
    #ifdef CLEAR_BETA
      // Pink locator cups are visible in the dark gap between the
      // two plates, with a narrow reflection on the magnet itself.
      if (id == ${F.clip}. || id == ${F.cornerSeat}. || id == ${F.edgeSeat}.) {
        diffuse = mix(vec3(.65,.012,.053),vec3(1.,.055,.146),max(dot(n,v),0.));
        specular += vec3(.31,.086,.054)*grazing;
        ao = mix(ao,1.,.65);
      }
    #endif
    vec3 col = (diffuse * (1.-.16*grazing) + specular)*ao;
    #ifdef MOULD_DECAL
      // The imprint shares the crown, lighting, lift and cut of its tile.
      // A two-layer or corner logo stays on that piece after scrambling.
      if (shell && vStamp.z > .5) {
        // Keep derivatives continuous across the edge of the print.
        // An early branch here can select the last mip and draw a hairline.
        #ifdef PAIRED_STAMPS
          // The two square masks are side by side in a square atlas.
          // Sample one quadrant only, with its unprinted padding.
          vec2 uv = .5*vStamp.xy + vec2(.5*step(1.5,vStamp.z), .25);
          #ifdef BLACK_TRACKS
            if (vStamp.z > 1.5) uv.y += vStamp.z > 2.5 ? -.25 : .25;
          #endif
          vec4 mark = texture2D(stampMap, uv);
        #else
          vec4 mark = texture2D(stampMap, vStamp.xy);
        #endif
        mark.a *= 1.-smoothstep(.493,.5,max(abs(vStamp.x-.5),abs(vStamp.y-.5)));
        // Faint local print surround, trimmed to a rounded square. The
        // shoulder and the rest of the piece retain the stock coating.
        if (stampPatch > 0.) {
          vec2 q = abs(vStamp.xy-.5) - (.5*stampPatch-.085);
          float d = length(max(q,0.))+min(max(q.x,q.y),0.)-.085;
          float aa = max(.002,.55*fwidth(d));
          float film = 1.-smoothstep(-aa,aa,d);
          float lip = (1.-smoothstep(.002,.009+aa,abs(d)))*min(1.,.012/aa);
          col *= 1.-film*vec3(.012,.017,.049)-.079*lip;
          col += specular*(.23*film+.42*lip)*ao;
        }
        vec3 dye = mark.rgb*stampTint*(.84+.22*sky);
        #ifdef ANNIVERSARY_251
          dye *= .36+.42*sky+.71*studio;
        #endif
        col = mix(col, (dye + .55*specular)*ao, mark.a);
        alpha = mix(alpha,1.,mark.a);
      }
    #endif
    #ifdef PRINT_SHEET
      if (shell && showSheet) {
        // A colour separation, not a picture of an entire cube. Transparent
        // areas show the actual refractive plate and mechanism below them.
        vec4 layer = texture2D(sheet, vSheet);
        float pale = smoothstep(.44,.82,min(base.r,min(base.g,base.b)));
        vec3 foil = .68 + .31*cos(vec3(1.4,3.4,5.5)+7.*r.x+4.*r.y+vSheet.y*4.);
        vec3 pigment = mix(base, foil, pale);
        #ifdef PEARL
          pigment = mix(.53*pigment + .011, vec3(.255,.26,.275), pale);
          pigment.b += base.r * .058;
        #endif
        #ifdef AMYTH
          // White stencil, ruby red, emerald, amber, orange and cobalt foil.
          vec3 lacquer = base.b > .44 ? vec3(.005,.032,.83)
            : base.g > .42 ? (base.r > .51 ? vec3(.95,.64,.055) : vec3(.002,.42,.157))
            : base.g > .065 ? vec3(1.,.24,.009) : vec3(.883,.008,.62);
          pigment = mix(lacquer,vec3(.99,.99,1.),pale);
        #endif
        vec3 ink = mix(vec3(.012),pigment,layer.r);
        float aa = max(.014,fwidth(vRim));
        float lip = 1.-smoothstep(.013,.073+aa*.22,vRim);
        vec3 incidentLight = radiance(r,.071+footprint);
        vec3 reflection = incidentLight/(1.+incidentLight)*(.11+.15*grazing);
        float coverage = min(1., 1.23*layer.a);
        float filmLight = min(.95,.042+.25*grazing+.28*lip+.8*reflection.g);
        alpha = mix(filmLight,1.,coverage);
        col = mix(reflection+vec3(.15+.35*lip),ink*(.82+.3*sky)+reflection,coverage/alpha)*ao;
      }
    #endif
    #ifdef GUIDED
      // The LED seats stay on the hub while the coloured inserts slide
      // across their beams. Work in the moving core frame, in millimetres.
      int lamp = (vGuide.x > 0. ? 4 : 0) + (vGuide.y > 0. ? 2 : 0) + (vGuide.z > 0. ? 1 : 0);
      // Light scatters through the two neighbouring walls of an edge
      // and all four quadrants of the centre. Keep the seats themselves
      // sharply resolved, and blend continuously across the mid-planes.
      vec3 w = smoothstep(vec3(-9.),vec3(9.),vGuide);
      vec3 led = mix(
        mix(mix(emitters[0],emitters[1],w.z),mix(emitters[2],emitters[3],w.z),w.y),
        mix(mix(emitters[4],emitters[5],w.z),mix(emitters[6],emitters[7],w.z),w.y),w.x);
      vec3 q = abs(vGuide);
      float distanceToAxis = length(q - vec3(dot(q,vec3(1./3.))));
      // The apparent source is near the inner corner of each clear tile,
      // just beyond the four notches around the centre. A broader lobe of
      // scattered light reaches the far end of the same moving corner.
      vec3 lens = q - 7.84;
      float near = min(dot(lens.xy,lens.xy),min(dot(lens.yz,lens.yz),dot(lens.zx,lens.zx)));
      float closed = (1.-smoothstep(.08,.91,spread)) * (1.-isolated);
      // The opposite corners never light together in a face prompt. With
      // the lamp or colour cycle on, all eight light pipes also illuminate
      // the inside walls and scatter back through the inserts.
      float flood = closed * step(.0001, dot(emitters[lamp], emitters[7-lamp]));
      float spot = exp(-.34*near) * closed;
      float beam = (.85*exp(-near*.065) + .15*exp(-distanceToAxis*distanceToAxis*.027))*closed;
      if (shell) {
        // Follow the refracted ray to the back lip of the 1.26 mm insert.
        // Its inner line shifts towards the viewer as the layer turns.
        vec3 ray = refract(-normalize(vBodyView.xyz),normalize(vLocalN),1./1.585);
        vec3 travel = id == 0. ? ray.yzx : id == 1. ? ray.zxy : ray;
        vec2 uv = id == 0. ? vLocal.yz : id == 1. ? vLocal.zx : vLocal.xy;
        vec2 rel = uv - PITCH*floor(uv/PITCH + .5);
        vec2 radial = pow(abs(rel)/(.5*PITCH),vec2(6.))*sign(rel);
        float path = 1.26 / max(.45,abs(travel.z));
        float back = vRim - path*dot(travel.xy,radial/max(.04,length(radial)));
        float joint = 28. - max(uv.x,uv.y);
        float blur = clamp(fwidth(vRim)*.64,.055,.46);
        float rim = 1.-smoothstep(.32,1.24+blur,min(back,.76*joint));
        float lip = 1.-smoothstep(.03,.13+blur,abs(min(back,joint)-.81));
        float bevel = 1.-smoothstep(.07,.32+blur,abs(vRim-.34));
        float clear = smoothstep(.53,.76,min(min(base.r,base.g),base.b));
        float peak = max(led.r,max(led.g,led.b));
        float bloom = smoothstep(.02,1.24,beam*peak);
        vec3 dye = pow(max(vec3(.001),base),vec3(.79*path + rim*.72));
        vec3 light = radiance(r,.086+footprint);
        vec3 glint = (.013 + .28*grazing + .22*bevel)*light + lip*(.14+.23*sky)*(.12+.88*dye);
        // Light reaches the lower part through the opposite wall, even
        // with the guides off. The clear face picks up the two adjacent
        // inserts. Sample them along the refracted ray on this cubie.
        float fill = smoothstep(-1.92,1.52,vPosition.y);
        vec3 scatter = mix(dye, sqrt(dye),.11*fill*fill);
        scatter.g += .19*fill*max(0.,dye.b-max(dye.r,dye.g));
        vec3 depth = scatter*(.56+.29*sky*sky+.52*fill) + .018*fill*fill;
        // Light passing through a second coloured wall loses the shorter
        // wavelengths first. Keep the lit side and the unlit rim distinct.
        depth += .33*scatter.g*scatter.r*vec3(.12,1.,.21);
        depth += scatter.b*fill*.16*vec3(.66,.21,.11);
        // View the round seat or latch through the coloured plastic. The
        // apparent depth follows the ray to the insert, not screen space.
        vec2 inside = uv + travel.xy*path*1.56;
        vec2 pickup = smoothstep(vec2(9.),vec2(29.),inside);
        vec3 adjacentTint = (vAcrossU*pickup.x + vAcrossV*pickup.y)/max(1.,pickup.x+pickup.y);
        vec3 carrier = mix(base*vec3(1.15,1.04,.94), .087+1.21*adjacentTint,
                           .75*max(pickup.x,pickup.y));
        carrier += (.06+.47*fill)*vec3(.91,.52,.17);
        float otherWall = max(pickup.x,pickup.y) * (1.-clear);
        depth = mix(depth, depth*(.69 + .42*adjacentTint), .69*otherWall);
        float shadow = 0.;
        if (vBodyView.w > 2.5) {
          vec2 p = inside-21.04;
          float hole = length(p);
          shadow = 1.-smoothstep(.14,.31+blur,abs(hole-1.66));
          glint += shadow*max(0.,p.y-p.x)*.21*scatter;
        } else if (vBodyView.w > 1.5) {
          vec2 tab = abs(inside.x > inside.y ? inside : inside.yx);
          vec2 d = abs(tab-vec2(13.42,0.))-vec2(1.52,2.08);
          shadow = 1.-smoothstep(-blur,blur,max(d.x,d.y));
          shadow *= .36+.51*smoothstep(-.45,0.,max(d.x,d.y));
        }
        col = mix(depth,carrier,clear)*(1.-.45*rim)*(1.-.64*shadow)*ao + glint;
        alpha = clamp(.73 - .24*clear + .16*rim + .12*shadow + .23*grazing + .39*glint.g + .31*bloom,.22,1.);
        // Look through the round lid into the mint retaining cup. The
        // sticker is much clearer here than over the ribs of an edge.
        float seat = 0.;
        if (vBodyView.w < 1.5) {
          float radius = length(inside);
          seat = (1. - smoothstep(4.51, 4.93, radius)) * (1. - smoothstep(.0,.31,spread));
          float band = (1. - smoothstep(.12,.32+blur,abs(radius-4.41))) * (1. - smoothstep(.0,.31,spread));
          vec3 cup = mix(.38*dye+.34*depth + .22*vec3(.12,.66,.22)*dye,
                         vec3(.27,.75,.58),clear);
          vec3 recess = cup * mix(.23,.94,smoothstep(.94,1.31,radius));
          col = mix(col, recess+glint,seat * (.67+.09*clear));
          col *= 1.-.39*band;
          alpha = mix(alpha,.95-.57*clear,seat);
        }
        col *= 1. - .88*bloom*(1. - led/max(.001,peak));
        col += led * (beam * (.65 + .48*base) + 1.93*spot) * (1.-.54*seat);
        float white = min(led.r,min(led.g,led.b))/max(.001,peak);
        // Dyed light pipes carry a coloured cue past the seams. Only an
        // active emitter can tint its quadrant, including during the chase.
        float cue = (closed-flood) * (1.-white) * smoothstep(.01,1.85,peak);
        float spill = cue * (.41 + .59*exp(-.0028*near)) * (1.-.57*seat);
        vec3 tint = led/max(.001,peak);
        col = mix(col, col * (.023 + .977*tint) + led*.56, spill);
        alpha = mix(alpha,1.,.71*spill);
        col += (.09 + .37*white)*spot*peak*peak;
        if (flood > 0.) {
          vec2 uvToAxis = abs(uv);
          float sleeve = smoothstep(3.4,7.1,length(uvToAxis)) * (1.-.71*seat);
          float reach = exp(-.017*near);
          float ribs = .63 + .37*smoothstep(.23,2.7,back);
          vec3 pipe = (.074 + .47*sqrt(dye) + vec3(.002,.038,.102)) * (1.-.52*clear);
          vec3 transmitted = led * pipe * (.17 + .76*reach + 1.74*beam) * (1.-.2*white);
          col *= 1. - flood*(.76-.35*rim)*(1.-led/max(.001,peak));
          col += transmitted * flood * (.05 + .95*sleeve) * ribs * (1.-.69*shadow);
          col += led * flood * (.027+.26*reach) * (1.-.68*seat) * (1.-clear) * (1.-.57*white);
          alpha = mix(alpha,1.,flood*(.29+.14*reach)*(1.-seat));
        }
      } else if (id >= 240. && id < 248.) {
        col += 2.3 * emitters[int(id)-240];
      } else if (finish == 2.) {
        col += led * (.72*beam + .76*spot + .33*exp(-.32*distanceToAxis*distanceToAxis)
          + flood*(.072 + .38*base));
      }
    #endif
    #ifdef WORKSHOP_HUB
      if (id == WORKSHOP_HUB) {
        // Tint stays visible at grazing angles, even with the shield fully clear.
        alpha = mix(1., .045 + .42*grazing + .27*specular.g, hubTransmission);
      }
      if (revealMagnets) {
        col = mix(vec3(.39, .47, .55), col, .54);
        alpha = .15 + .43 * grazing + .16 * specular.g;
      }
    #endif
    vec3 excess = max(col - .73, 0.);
    col = min(col, .73) + .27 * excess / (.27 + excess);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

// A 9x9 has 386 exposed pieces. Its full matrix array would overflow many
// mobile GPUs' uniform limits. Each texture row stores one world pose and
// the eight closest neighbours, shared by every vertex of that moulding.
export class BodyTexture extends DataTexture {
  private readonly rows: Float32Array;
  private readonly distances = new Float32Array(8);

  constructor(count: number) {
    const rows = new Float32Array(24 * count);
    super(rows, 6, count, RGBAFormat, FloatType);
    this.rows = rows;
  }

  refresh(poses: Matrix4[]) {
    const { rows, distances } = this;
    for (let i = 0; i < poses.length; i++) {
      const p = poses[i].elements;
      rows.set(p, i * 24);
      const offset = i * 24 + 16;
      distances.fill(Infinity);
      for (let j = 0; j < poses.length; j++) {
        if (i === j) continue;
        const q = poses[j].elements;
        const d = (p[12] - q[12]) ** 2 + (p[13] - q[13]) ** 2 + (p[14] - q[14]) ** 2;
        if (d >= distances[7]) continue;
        let k = 7;
        while (k > 0 && d < distances[k - 1]) {
          distances[k] = distances[k - 1];
          rows[offset + k] = rows[offset + k - 1];
          k--;
        }
        distances[k] = d;
        rows[offset + k] = j;
      }
    }
    this.needsUpdate = true;
  }
}

const finishes: Record<HardwareFinish, number> = { plastic: 0, metal: 1, clear: 2, ink: 3, rubber: 4, carbon: 5 };

export function updateHardwarePaint(material: ShaderMaterial, hardware: HardwareMold | undefined, settings: MaglevSettings) {
  if (!hardware?.paints) return;
  const colors: Vector4[] = material.uniforms.partPaint.value;
  for (const [index, hex] of Object.entries(hardware.paints(settings))) {
    const paint = colors[Number(index) - Number(material.defines.PART_FIRST)];
    const { r, g, b } = new Color(hex);
    paint.set(r, g, b, paint.w);
  }
}

export function speedMaterial(neighbors: Matrix4[], order: SpeedOrder, nearby?: BodyTexture,
    aolong = false, hardware?: HardwareMold, model?: HardwareModel, guide?: WeiLongGuide,
    dimensions: FaceOutline = speedDimensions[order]): ShaderMaterial {
  const ids = Object.keys(hardware?.palette ?? {}).map(Number);
  const first = Math.min(...ids);
  const paints = Array.from({ length: ids.length ? Math.max(...ids) - first + 1 : 0 }, (_, i) => {
    const entry = hardware?.palette[first + i];
    if (!entry) return new Vector4(0, 0, 0, -1);
    const { r, g, b } = new Color(entry[0]);
    return new Vector4(r, g, b, finishes[entry[1]]);
  });
  const mfg = model === 'mfg-large' || model === 'mfg-compact';
  const { half, cut, gap } = dimensions;
  const pitch = 2 * half / order;
  const mm = pitch / SIZE;
  const outer = (half - cut - gap) / 2;
  const inner = order === 2 ? outer : cut / (order - 2) - gap / 2;
  return new ShaderMaterial({
    name: 'SpeedCube/ABS',
    defines: {
      ...(aolong ? { AOLONG: 1 } : {}),
      ...(guide ? { GUIDED: 1 } : {}),
      ...(model === 'weilong-v11' && hardware?.moyu && hardware.bodySurface ? {
        WEILONG_WELL: hardware.bodySurface.toFixed(1), WEILONG_WHEEL: hardware.moyu.gear.toFixed(1),
        WEILONG_CAP: hardware.moyu.cap.toFixed(1), WEILONG_CUP: hardware.moyu.cup.toFixed(1),
      } : {}),
      ...(model === 'gan17' || model === 'gan16-ui' ? { KEYED_HEAD: 1 } : {}),
      ...(hardware?.capMagnets ? {
        CAP_MAGNET: hardware.capMagnets.lid.toFixed(1), CAP_ROTOR: hardware.capMagnets.carrier.toFixed(1),
      } : {}),
      ...(hardware?.padGrooves ? {
        GROOVED_PAD: hardware.padGrooves.surface.toFixed(1), PAD_SEAT: hardware.padGrooves.seat.toFixed(3),
      } : {}),
      ...(mfg ? { MFG: 1 } : {}),
      ...(aolong && hardware?.padSurface ? {
        SCALE_SURFACE: hardware.padSurface.toFixed(1), SCALE_FACES: model === 'weilong-v11' ? '2.5' : '1.5',
      } : {}),
      ...(mfg || model === 'tornado-v4-ai' ? { QIYI: 1 } : {}),
      ...(paints.length ? { PART_FIRST: first, PART_COUNT: paints.length } : {}),
      ORDER: order, BODY_COUNT: nearby ? 8 : neighbors.length, PITCH: pitch.toFixed(6),
      OUTER_MID: ((half + cut) / 2).toFixed(6),
      INNER_HALF: inner.toFixed(6), OUTER_HALF: outer.toFixed(6),
      AO_RANGE_SQ: ((order === 2 ? 33 : order === 3 ? 25 : 22) ** 2).toFixed(1),
      DEPTH_SCALE: (28 / half).toFixed(6),
    },
    uniforms: {
      ...(paints.length ? { partPaint: { value: paints } } : {}),
      ...(guide ? { guideFrame: { value: guide.frame }, emitters: { value: guide.lights } } : {}),
      isolated: { value: 0 },
      bareRange: { value: new Vector3() },
      ...(order === 3 ? { magnet: { value: 2 }, uncap: { value: 0 } } : {}),
      mm: { value: mm }, ...surfaceUniforms(), spread: { value: 0 }, lidLift: { value: 0 },
      ...(nearby ? { nearby: { value: nearby } } : { neighbors: { value: neighbors } }),
      outlineColor: { value: null },
      outlineWidth: { value: STICKER_OUTLINE_WIDTH * mm },
    },
    vertexShader, fragmentShader,
  });
}

/** Polyhedral puzzles have rigid pivot meshes, sloping cuts and no
 * rectangular neighbour grid. Use their mould normals and joint distances,
 * and share the entire lighting / clear-coat / material pass with NxN. */
export function cornerMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    name: 'SpeedCube/CornerABS',
    defines: { CORNER_TURN: 1, ORDER: 0 },
    uniforms: {
      ...surfaceUniforms(), spread: { value: 0 },
      outlineColor: { value: new Color() }, outlineWidth: { value: 0 },
    },
    vertexShader: /* glsl */ `
      #ifdef MIRROR_FILM
        attribute vec4 ink;
      #else
        attribute vec3 ink;
      #endif
      #ifdef MOULD_DECAL
        attribute vec3 stamp;
        centroid varying vec3 vStamp;
      #endif
      attribute vec2 surface;
      attribute float rimDistance;
      uniform float spread;
      centroid varying vec4 vPaint;
      centroid varying vec3 vNormal, vEye, vLocal, vLocalN, vPosition, vSurface;
      centroid varying float vRimSample;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vPosition = mat3(modelViewMatrix) * position / ${SIZE.toFixed(1)};
        vLocal = position;
        vLocalN = normal;
        vNormal = normalMatrix * normal;
        vEye = -p.xyz;
        vRimSample = rimDistance;
        #ifdef MOULD_DECAL
          vStamp = stamp;
        #endif
        #ifdef MIRROR_FILM
          vPaint = ink;
        #else
          vPaint = vec4(ink, 0.);
        #endif
        float opening = smoothstep(0., .55, spread);
        float ao = mix(surface.y, 1., .72 * opening);
        if (surface.x < 2.5) ao *= mix(.74 + .26*smoothstep(0., 1.3, rimDistance), 1., opening);
        else ao *= mix(.51, .99, opening);
        vSurface = vec3(surface.x, ao, 0.);
        gl_Position = projectionMatrix * p;
      }
    `,
    fragmentShader,
  });
}
