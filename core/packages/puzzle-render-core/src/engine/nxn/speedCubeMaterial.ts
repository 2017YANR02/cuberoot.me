import { Color, DataTexture, FloatType, RGBAFormat, ShaderMaterial, type Matrix4 } from 'three';
import { SIZE, STICKER_OUTLINE_WIDTH, type SpeedOrder } from '../define';
import { BLACK_PAD, BRUSHED, RESIN, speedDimensions, VIOLET_RESIN } from './speedMold';

import { AO } from './aolong';
import { AOF } from './aolongFeet';
import { GES, sideMagnet } from './gan16';
import { CUBE_FILL } from '../../support/cube-colors';

// Only map the stock diagram inks to moulded ABS. User palettes, solver masks
// and individual painted stickers come straight from the normal renderer.
const mouldedInk = (colors: Record<keyof typeof CUBE_FILL, number>) =>
  new Map((Object.keys(colors) as (keyof typeof CUBE_FILL)[]).map(key =>
    [new Color(CUBE_FILL[key]).getHex(), new Color(colors[key])]));
const stock = { L: 0xff7818, R: 0xf62439, U: 0xf8fafc, D: 0xfeed16, B: 0x0756e9, F: 0x04d76f };
export const abs = mouldedInk(stock);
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
  uniform float spread;
  uniform float lidLift;
  #if ORDER == 3
    uniform float uncap;
    uniform float isolated;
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
  centroid varying vec3 vNormal, vEye, vLocal, vLocalN, vPosition;
  centroid varying float vRim;
  centroid varying vec3 vSurface;
  #if ORDER >= 6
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
    #if ORDER == 3
      if (isolated > .5) return 1.;
    #endif
    if (bodyInfo.w < 0.) return 1.;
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
    vec3 p = position;
    bool center = (ORDER % 2 == 1) && bodyInfo.w >= 0. && bodyInfo.x == 0. && bodyInfo.y == 0.;
    // Lift only the lid on the centre. The tension dial stays on its carriage.
    if (surface.x == 2.0 && center) p.z += lidLift;
    #if ORDER == 3
      if (center && surface.x == 2. && uncap > .5) p = vec3(0.);
    #endif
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
    #if ORDER == 3
      if (isolated > .5 || (center && uncap > .5)) opening = 1.;
    #endif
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
    #if ORDER == 3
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
    #ifdef AOLONG
      // Light filtered through adjacent coloured inserts tints the milky
      // carrier. Interpolate the three contributions in moving mould space.
      if (surface.x == 3. || surface.x == 8.) {
        vec3 nearCap = smoothstep(vec3(19.),vec3(27.),position);
        vec3 tint = paintX.rgb*nearCap.x + paintY.rgb*nearCap.y + paintZ.rgb*nearCap.z;
        vPaint = vec4(tint/max(.001,dot(nearCap,vec3(1.))), max(nearCap.x,max(nearCap.y,nearCap.z)));
      }
    #endif
    #if ORDER >= 6
      // All pads have a Z cap. Wings also have X, corners both X and Y.
      vec2 activeCaps = step(vec2(OUTER_MID - .01), bodyInfo.xy);
      vPadX = vec4(paintX.rgb, activeCaps.x);
      vPadY = vec4(paintY.rgb, activeCaps.y);
    #endif
    gl_Position = projectionMatrix * pos;
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 outlineColor;
  uniform float outlineWidth;
  uniform float gloss;
  #if ORDER == 3
    uniform float magnet;
    uniform float spread;
    centroid varying vec4 vBodyView;
    flat varying vec3 vShaft;
  #endif
  centroid varying vec4 vPaint;
  centroid varying vec3 vNormal, vEye, vLocal, vLocalN, vPosition;
  centroid varying float vRim;
  centroid varying vec3 vSurface;
  #if ORDER >= 6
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
    #ifdef CORNER_TURN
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

  #ifdef AOLONG
  // Overlapping scallops are cut into the sliding faces. Keep the arc
  // spacing in mould coordinates as the moving layer passes the camera.
  float scales(vec3 p, vec3 normal) {
    vec3 a = abs(normal);
    vec2 uv = a.x > max(a.y,a.z) ? p.yz : a.y > a.z ? p.xz : p.xy;
    uv /= vec2(2.14,1.19);
    float aa = max(.02, length(fwidth(uv))*.42);
    vec2 q = vec2(fract(uv.x + .5*floor(uv.y))-.5,fract(uv.y)-.12);
    float arc = length(q*vec2(1.,.59)) - .43;
    return (smoothstep(-.065-aa,-.065+aa,arc) - smoothstep(-aa,aa,arc))*.121
      - (smoothstep(-aa,aa,arc) - smoothstep(.055-aa,.055+aa,arc))*.185;
  }
  #endif

  // Local contact shadows inside a single moulding, where the other
  // cubies' occlusion proxies cannot see the seat, neck or retaining lip.
  float seatLight(float id) {
    vec3 p = vLocal;
    if (vBodyView.w == 1.) {
      float radius = length(p.xy);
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
            if (vBodyView.w > 1.5) base *= backing(vLocal,vLocalN);
          }
        }
        if (id == ${GES.clear}.) {
          // The centre wall transmits some colour from the recessed dial.
          base = mix(vec3(.66,.63,.57), vec3(.88,.86,.79), pow(1.-max(0.,dot(v,n)), 2.));
        }
        if (id == ${GES.cavity}.) {
          // Once the stack lifts off, daylight reaches the floor of the cup.
          float open = smoothstep(.1,.74,spread);
          base = mix(vec3(.32,.167,.077),vec3(.85,.805,.682),open);
        }
        if (id == ${GES.travel}. || id == ${GES.tension}. || id == ${GES.ramp}.)
          base = vec3(.83,.804,.693);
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

    float ao = vSurface.y;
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
      vec2 grad = vec2(dFdx(seam),dFdy(seam));
      float width = sqrt(.028*.028 + dot(grad,grad)/12.);
      ao *= 1. - .48 * exp(-.5*seam*seam/(width*width)) * (.028/width);
      #endif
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
    #if ORDER == 3
      if (id == 3. || id == 8. || id == ${GES.clear}.) roughness = .185;
      #ifdef AOLONG
      if (shell) roughness = mix(.27,.066,gloss);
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
      #ifndef AOLONG
      if (vBodyView.w > 1.5) {
        vec3 axis = abs(vLocalN);
        float facingPad = smoothstep(.93,.998,max(axis.x,max(axis.y,axis.z)));
        diffuse *= mix(1., backing(vLocal,vLocalN), facingPad * .32);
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
      diffuse = vec3(.126,.08,.036) * (.42 + .3*sky + .43*light);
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
      diffuse = tint * (.066 + .118*sky*sky + .19*grazing + .094*root + light*reflection);
      diffuse = mix(diffuse, vec3(.027,.025,.022), occluded);
      specular = radiance(r, .034 + footprint) * (.163 + .56*grazing);
      alpha = clamp(.315 + .51*grazing + .65*specular.g + .36*diffuse.g + .36*occluded - .047*root, .19, 1.);
    }
    #endif
    #if ORDER >= 4 || defined(CORNER_TURN)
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
    if (id == ${RESIN}.0 || id == ${VIOLET_RESIN}.0) {
      float facing = clamp(dot(n, v), 0., 1.);
      diffuse = mix(vec3(.012,.055,.28), vec3(.025,.36,.94), facing) * (.4 + sky);
      if (id == ${VIOLET_RESIN}.0) diffuse = mix(vec3(.13,.02,.21), vec3(.58,.17,.82), facing) * (.4 + sky);
      specular = studio * (.12 + .52*grazing) + vec3(.03,.11,.19)*grazing;
    }
    #endif
    vec3 col = (diffuse * (1.-.16*grazing) + specular)*ao;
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

export function speedMaterial(neighbors: Matrix4[], order: SpeedOrder, nearby?: BodyTexture, aolong = false): ShaderMaterial {
  const { half, cut, gap } = speedDimensions[order];
  const pitch = 2 * half / order;
  const mm = pitch / SIZE;
  const outer = (half - cut - gap) / 2;
  const inner = order === 2 ? outer : cut / (order - 2) - gap / 2;
  return new ShaderMaterial({
    name: 'SpeedCube/ABS',
    defines: {
      ...(aolong ? { AOLONG: 1 } : {}),
      ORDER: order, BODY_COUNT: nearby ? 8 : neighbors.length, PITCH: pitch.toFixed(6),
      OUTER_MID: ((half + cut) / 2).toFixed(6),
      INNER_HALF: inner.toFixed(6), OUTER_HALF: outer.toFixed(6),
      AO_RANGE_SQ: ((order === 2 ? 33 : order === 3 ? 25 : 22) ** 2).toFixed(1),
      DEPTH_SCALE: (28 / half).toFixed(6),
    },
    uniforms: {
      ...(order === 3 ? { magnet: { value: 2 }, uncap: { value: 0 }, isolated: { value: 0 } } : {}),
      mm: { value: mm }, gloss: { value: 1 }, spread: { value: 0 }, lidLift: { value: 0 },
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
      gloss: { value: 1 }, spread: { value: 0 },
      outlineColor: { value: new Color() }, outlineWidth: { value: 0 },
    },
    vertexShader: /* glsl */ `
      #ifdef MIRROR_FILM
        attribute vec4 ink;
      #else
        attribute vec3 ink;
      #endif
      attribute vec2 surface;
      attribute float rimDistance;
      uniform float spread;
      centroid varying vec4 vPaint;
      centroid varying vec3 vNormal, vEye, vLocal, vLocalN, vPosition, vSurface;
      centroid varying float vRim;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.);
        vPosition = mat3(modelViewMatrix) * position / ${SIZE.toFixed(1)};
        vLocal = position;
        vLocalN = normal;
        vNormal = normalMatrix * normal;
        vEye = -p.xyz;
        vRim = rimDistance;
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
