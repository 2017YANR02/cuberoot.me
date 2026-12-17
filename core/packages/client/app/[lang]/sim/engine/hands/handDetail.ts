// Distances in the material are millimetres. Derive normals from the surface
// gradient in view space. Normalising the screen derivatives first, as in the
// default bump shader, makes fine relief disappear when the camera moves in.
export const microSurface = /* glsl */`
  uniform vec2 pixelSize;
  float hashSkin(vec3 p) {
    p = fract(p * vec3(.1031, .11369, .13787));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }
  float tissue(vec3 p) {
    vec3 a = floor(p);
    vec3 w = fract(p);
    w = w*w*(3. - 2.*w);
    vec3 i = vec3(1.,0.,0.);
    return mix(mix(mix(hashSkin(a), hashSkin(a+i), w.x),
                   mix(hashSkin(a+i.yxz), hashSkin(a+i.xxy), w.x), w.y),
               mix(mix(hashSkin(a+i.yzx), hashSkin(a+i.xyx), w.x),
                   mix(hashSkin(a+i.yxx), hashSkin(a+1.), w.x), w.y), w.z) - .5;
  }
  float bell(float x) { return exp(-x*x); }
  vec3 embossed(vec3 n, vec3 pos, float height, float strength, vec2 ridgeSlope) {
    vec3 sx = dFdx(pos), sy = dFdy(pos);
    vec3 u = cross(sy, n), v = cross(n, sx);
    float det = dot(sx, u);
    vec2 slope = strength * vec2(dFdx(height), dFdy(height)) + ridgeSlope;
    vec3 g = slope.x * u + slope.y * v;
    // Bound the slope at silhouettes and at degenerate skin triangles.
    return normalize(n - g * sign(det) / max(max(abs(det), length(g)*1.12), 1.e-9));
  }
`;

// Each anchor has three vec4s (centre/radius, axis/span, lateral/seed).
// The coordinates never use the UV chart or the current pose. In particular,
// the folds continue across atlas seams and stay put during a regrip.
export const skinField = /* glsl */`
  uniform vec4 jointField[42 * HAND_COUNT];
  uniform float rigPerMm;
  varying vec2 vFlexion;
  varying float vThumbHeight;

  // trough, broader indentation and asymmetrical shoulders. Widen and
  // attenuate unresolved features together to avoid sparkling during turns.
  vec3 furrow(float d, float r, float px) {
    float w = sqrt(r*r + .24*px*px);
    float t = d/w;
    float cut = bell(t);
    float rim = bell((t - 1.88)*.79) + .53*bell((t + 1.94)*.91);
    return vec3(-.66*cut - .34*bell(t*.49) + .29*rim, cut, rim) * (r/w);
  }

  vec3 jointRelief(vec3 p, float px, float ripple, float fine) {
    float best = 3.24;
    int k = 0;
    int start = vRestPosition.w < 0. ? 42 : 0;
    for (int j = 0; j < 42; j += 3) {
      int i = start + j;
      vec4 b = jointField[i];
      vec3 d = p - b.xyz;
      float x = dot(d, jointField[i+1].xyz);
      float metric = (dot(d,d) + 1.6*x*x) / (b.w*b.w);
      if (metric < best) { best = metric; k = i; }
    }
    if (best >= 3.24) return vec3(0.);
    vec4 anchor = jointField[k], axis = jointField[k+1], side = jointField[k+2];
    vec3 delta = p - anchor.xyz;
    float span = axis.w;
    float seed = side.w;
    float x = dot(delta, axis.xyz);
    float t = dot(delta, side.xyz) / anchor.w;
    float h = dot(delta, cross(axis.xyz, side.xyz)) / anchor.w;
    float middle = smoothstep(.62, .69, span / anchor.w);
    float knuckle = smoothstep(.75, .85, span / anchor.w);
    float flex = mix(vFlexion.y, vFlexion.x, middle) * (1. - knuckle);
    float dorsal = smoothstep(-.30, .51, h);
    float m = 1. - smoothstep(.53, 1.16, abs(t));
    float fade = (1. - smoothstep(1.85, 3.24, best)) * (1. - smoothstep(.76, 1.35, abs(x)/span));
    float u = t + .17*seed;
    float fleck = tissue(p*.87 + seed*5.);
    float a = x + .61*ripple + .16*fine + .082*sin(11.*u + seed);
    float arc = span * (.19*t*t + .115*seed*t);
    float cut = a - arc;
    float split = mix(0., .25*span, middle);
    // The palmar side closes into a deeper fold and a shorter sister line.
    vec3 palm = furrow(cut + split - knuckle*span*.53, .19, px);
    palm += .60 * middle * furrow(cut - split + .31*t, .13, px);
    palm += .31 * smoothstep(-.35,.72,u) * furrow(cut + split + .46 + .63*t,.085,px);
    // A softer depression beneath the hairline folds remains legible at
    // normal viewing distance. Align it with the compressed side of the joint.
    float bendLine = a + anchor.w*(mix(.23,.18,middle) - .14*t*t) - .19*seed*t;
    float sideFold = 1. - smoothstep(-.41,.37,h + .10*seed*t + .15*fleck);
    vec3 pinch = furrow(bendLine, .54, px) * (.87 + .45*fleck)
               + furrow(bendLine + .15*sin(4.*u), .17, px) * .83;
    pinch += .43*furrow(bendLine - 1.08 + .48*u,.18,px)*bell(1.47*u-.31);

    // Short overlapping scallops over the extensor tendon. The smaller
    // branches break, fork and merge at different points across each finger.
    vec3 back = furrow(cut + span*.155, .142, px) * (.78 + .49*ripple);
    back += furrow(a + .62*arc - span*(.27+.067*seed) + .12*sin(6.*t), .128, px)
      * (.44 + .48*smoothstep(-.5,.5,u));
    back += furrow(cut - .28*arc + span*(.52 + .19*u), .105, px) * .68 * bell(1.48*u);
    back += furrow(a + .7*arc - span*(.61 - .13*t), .09, px) * .61 * bell(1.75*t-.6*seed);
    back += furrow(cut + .24 + 1.24*u + .21*sin(5.*u), .068, px) * .52 * bell(1.9*u);
    back += furrow(cut - .74 + .82*t + .26*seed, .076, px) * .43 * bell(1.85*u+1.);
    back += furrow(cut + .11*span - .96*t, .063, px) * .37 * bell(2.*u-1.);
    // Broader tissue bunching sits underneath the narrow folds. Fine
    // wrinkles interrupt the lips, particularly on the stretched knuckles.
    float zone = bell(x/(.69*span)) * (1. - .75*knuckle);
    back.x += zone * (.59*ripple + .32*fine - .36*bell((a-.57*span)/.76));
    back += furrow(cut + .83*span + t*.29, .085,px)*.5*bell(t*2.+.71*seed);
    back += furrow(cut - .16*span - t*2.6 - .22*fleck,.068,px)*.31*bell(2.3*u-.9);
    back += furrow(cut + .47*span - t*1.85 + .32*fleck,.072,px)*.39*bell(2.*t+.33);
    back += furrow(a + .42*arc - .82*span + .27*fleck,.065,px)*.32*bell(t*1.9);
    back *= .92 + .57*fleck;
    // The dorsal surface stretches over the head. Leave short cross-lines
    // near the shoulders instead of drawing a dark band around the finger.
    back += .59 * flex * furrow(cut + .18*span, .30, px) * bell(1.15*t);
    vec3 lines = mix(1.11 * palm, back * (1. - .54*knuckle), dorsal);
    lines *= (.36 + .64*m) * (.93 + .33*fine);
    lines += 1.26*flex * sideFold * pinch;
    return lines * fade * (k == start ? .58 : 1.);
  }

  // A loop, arch or whorl on each fingertip. A pair of opposite winding
  // phase defects adds one ridge between two points without a visible seam.
  float ridgeAngle(vec2 v) { return atan(v.y, v.x + 1.e-6); }
  float fingertipPhase(vec2 coord, float seed, float grain) {
    float tilt = sin(seed*7.31);
    vec2 p = coord + vec2(.31*tilt, .39*sin(seed*3.7));
    p.y += tilt*.23*p.x + .13*sin(p.x*.86 + seed);
    p.x += .16*sin(p.y*.97) + .055*grain;
    float pitch = .44 + .037*cos(seed*12.4);
    float arc = .34 + .66*smoothstep(-.75,.88,tilt);
    // Open the core on the proximal side. Ridges straighten as they leave
    // the pad. A double whorl instead curves back around its own centre.
    float tail = min(0.,p.x);
    vec2 core = vec2(.8*(p.x - arc*tail),p.y + .024*tilt*tail*tail);
    float whorl = step(.55, cos(seed*2.37));
    float phase = 6.2831853 * (sqrt(dot(core,core)+.046) / pitch
      + .10*sin(p.y + seed) + .036*grain);
    phase += whorl * ridgeAngle(core);
    phase += ridgeAngle(p-vec2(2.45,1.9*tilt)) - ridgeAngle(p-vec2(-2.77,2.06*tilt));
    phase += ridgeAngle(p-vec2(-1.,-3.76)) - ridgeAngle(p-vec2(3.,-2.75));
    return phase;
  }

  // The other phalanges carry shallow slanting arcs. The palm sweeps around
  // the thumb pad and fans out under the finger bases, with fine disruptions
  // at creases. All coordinates travel with the unposed skin.
  vec3 ridgePhases(vec3 p, float px) {
    vec3 phase = vec3(0.);
    if (px > .19 || max(vPad.z, max(vFlow.z, vFlow.w)) < .01) return phase;
    float warp = tissue(.54*p + 7.) + .30*tissue(1.68*p);
    if (vPad.z > .01) phase.x = fingertipPhase(vPad.xy, vPad.w, warp);
    if (vFlow.z > .01) {
      float x = vPad.x, y = vPad.y;
      float slant = .24*sin(3.8*vPad.w) + .18*sin(.12*x + vPad.w);
      float bend = x + slant*y + .022*y*y + .24*sin(.46*y + .15*x);
      phase.y = 6.2831853 * (bend + .12*warp) / (.49 + .026*cos(vPad.w*2.7));
    }
    if (vFlow.w > .01) {
      vec2 palm = vFlow.xy;
      float arc = length((palm - vec2(26., 54.))*vec2(.87, 1.));
      float sweep = .86*palm.x - .48*palm.y + .003*palm.y*palm.y;
      float roots = smoothstep(53., 95., palm.x);
      float wave = sin(.29*palm.y - .09*palm.x);
      float bend = mix(arc, sweep + 51., .22 + .48*roots) + roots*1.03*wave;
      phase.z = 6.2831853 * (bend + .16*warp + .45*tissue(.18*p)) / .51;
    }
    return phase;
  }

  // Filter the continuous phase *before* sampling a periodic wave. Its
  // screen-space slope includes foreshortening, local compression and zoom.
  // Use the analytic cosine derivative to avoid 2x2 blocks from differencing
  // a high-frequency height, or taking a derivative of the footprint itself.
  vec2 ridgeGradient(vec3 p, float px, float trough) {
    vec3 phase = ridgePhases(p, px);
    vec3 dx = dFdx(phase), dy = dFdy(phase);
    vec3 rate = sqrt(dx*dx + dy*dy);
    vec3 band = 1. - smoothstep(vec3(.61), vec3(1.78), rate);
    vec3 masks = smoothstep(vec3(.03), vec3(.94), vec3(vPad.z, vFlow.zw));
    float fade = (1. - smoothstep(.085,.18,px)) * (1. - .83*trough);
    vec3 relief = vec3(.0085, .0053, .0048) * masks * band * fade;
    vec3 gradient = -sin(phase) * relief;
    return vec2(dot(gradient, dx), dot(gradient, dy));
  }

  // Independent bands for intersecting fine lines, pores and epidermal grain.
  // Derivatives are evaluated outside the detail branches.
  vec4 skinRelief(vec3 p, float px) {
    float ripple = tissue(.64*p);
    float fine = tissue(p*2.53 + 14.) * (1. - smoothstep(.17, .54, px));
    vec3 folds = jointRelief(p, px, ripple, fine);
    #ifdef HAND_INSPECTION
      // Extend the baked transverse and thenar lines into sub-millimetre
      // relief. Wrist-space coordinates stay fixed through poses and UV seams.
      if (vFlow.w > .01 && px < .68) {
        float u = (vFlow.x - 52.2) / 45.5;
        float t = vFlow.y / 42.;
        float fade = vFlow.w * (1. - smoothstep(.67, 1., abs(t))) *
          (1. - smoothstep(.69, .99, abs(u))) * (1. - smoothstep(.30, .68, px));
        float warp = .42 * ripple + .19 * fine + .82 * tissue(p * .29);
        float top = 45.5 * (u - .56 + .10*t + .28*t*t) + warp;
        float center = 45.5 * (u - .03 - .21*t - .19*t*t) + warp;
        float thumb = 42. * (t - .11 - .78*(u+.22)*(u+.22)) - warp;
        float volume = .73 + .54 * tissue(.13*p);
        vec3 palm = furrow(top, .42, px) * smoothstep(-.63, .37, -t)
          + furrow(center, .35, px) * smoothstep(-.85, -.03, t)
          + furrow(thumb, .39, px) * (1. - smoothstep(.09, .38, u));
        palm *= volume;
        // Secondary broken branches and oblique crossing lines.
        palm += .41 * furrow(center - 2.5 + 7.*t + .5*warp, .14, px) * smoothstep(-.75,.2,t);
        palm += .37 * furrow(thumb + 2. - 4.*u + .42*warp, .13, px);
        palm += .35 * furrow(top + 1.8 - 4.*t + .3*warp, .16, px) * (1. - smoothstep(-.4,.3,t));
        vec2 grainUV = vec2(u + .57*t, t - .39*u) + .006 * warp;
        float strand = tissue(vec3(grainUV * vec2(4.4, 31.), 43.));
        float crossCut = tissue(vec3((grainUV.yx + .35 * grainUV) * vec2(5., 22.), 12.));
        float fineCut = (bell(12.*strand) + .79 * bell(15.*crossCut))
          * smoothstep(-.29, .21, tissue(.34*p)) * (1. - smoothstep(.12,.37,px));
        palm += vec3(-.27, .38, 0.) * fineCut;
        folds += .78 * fade * palm;
      }
    #endif
    float height = 0.;
    float grain = 0.;
    if (px < .76) {
      float visible = 1. - smoothstep(.13, .76, px);
      // Rotate the two layers independently to break up the lattice.
      vec3 q = mat3(.80,.60,0., -.48,.64,.60, .36,-.48,.80)*p + .51*ripple + .12*fine;
      float web = tissue(q * vec3(1.8,.76,1.03));
      float crossLine = tissue((q.zxy + .71*q.xyz) * vec3(1.12, .61, 1.76) + 26.);
      float lines = bell(14.*web) + .66*bell(17.*crossLine);
      grain = visible * (fine*.54 + .44*web - .25*lines);
      height = visible * (.027*fine + .019*web - .013*lines);
      if (px < .26) {
        float high = 1. - smoothstep(.045, .26, px);
        float cells = tissue(p*6.7 + 52.);
        float pores = smoothstep(.19, .42, cells);
        float silk = tissue(p*16.5) * (1. - smoothstep(.025, .12, px));
        grain += high * (.42*cells - .7*pores + .28*silk);
        height += high * (.010*cells - .018*pores + .006*silk);
      }
    }
    float friction = clamp(vPad.z + vFlow.z + vFlow.w, 0., 1.);
    height *= 1. - .48*friction;
    grain *= 1. - .34*friction;
    return vec4(.188*folds.x + height, folds.yz, grain);
  }
`;

export const skinNormals = /* glsl */`
  #ifndef USE_BUMPMAP
    // Studio supplies a tangent-space normal map instead of a baked height map.
    #include <normal_fragment_maps>
  #endif
  #if defined(USE_BUMPMAP) || HAND_COUNT == 2
    vec3 rest = vRestPosition.xyz / rigPerMm;
    vec3 point = -vViewPosition / rigPerMm;
    float restArea = length(cross(dFdx(rest), dFdy(rest)));
    float area = length(cross(dFdx(point), dFdy(point)));
    float compression = clamp(1. - area / max(restArea, 1.e-8), -.65, .65);
    float px = dot(pixelSize, vec2(vViewPosition.z, 1.));
    vec4 sculpt = vec4(0.);
    bool onHand = abs(vRestPosition.w) > .98;
    if (onHand) sculpt = skinRelief(rest, px);
    float tension = 1. + .58*compression;
    float trough = min(1., sculpt.y * tension);
    float shoulder = sculpt.z;
    bool applyRelief = onHand;
    float reliefHeight = sculpt.x;
    #ifdef USE_BUMPMAP
      applyRelief = true; // Baked height covers all exposed skin.
      float base = texture2D(bumpMap, vBumpMapUv).x - .5;
      reliefHeight += .21*bumpScale*base;
    #endif
    // Keep derivatives outside the hand mask. Preserve the authored normal
    // and roughness elsewhere on a Studio character.
    vec2 thumbSlope = vec2(dFdx(vThumbHeight), dFdy(vThumbHeight));
    vec3 detailNormal = embossed(normal, point, reliefHeight, tension,
      ridgeGradient(rest, px, trough) + thumbSlope);
    if (applyRelief) {
      // Palmar skin retains a lighter, slightly warmer value at darker tones.
      float palmar = smoothstep(.0, 1., vPad.z + vFlow.z + vFlow.w);
      diffuseColor.rgb *= 1. + vec3(.88,.75,.68)*palmar*max(0., 1. - diffuse.r);
      #ifdef HAND_INSPECTION
        float flush = smoothstep(.01, 1., vPad.z) * padWarmth
          * (.89 + .11*sin(vPad.w*3.7) + .19*tissue(rest*.37));
        diffuseColor.rgb *= 1. + vec3(.15, -.52, -.32) * flush;
        roughnessFactor -= .09 * flush + .046 * palmar;
      #endif
      diffuseColor.rgb *= 1. - .236*trough + .052*shoulder + .091*sculpt.w;
      roughnessFactor = clamp(roughnessFactor + .107*trough - .037*shoulder - .107*sculpt.w, .4, .82);
      normal = detailNormal;
    }
  #endif
`;

// Physical coordinates along and across the plate + normalised outline.
// Width varies along the nail. Using the grid column for striations would
// pinch every line at the cuticle and fan them out again at the tip.
export const nailNormals = /* glsl */`
  vec2 p = vNail.xy;
  float q = vNail.z, w = vNail.w;
  float px = dot(pixelSize, vec2(vViewPosition.z, 1.));
  float cloud = tissue(vec3(p*.9, 11.3));
  float crossNail = p.y + .067*cloud + .037*sin(p.x*.81 + .31*p.y);
  float broad = tissue(vec3(crossNail*3., p.x*.19, 23.7));
  float strands = tissue(vec3(crossNail*9.6,p.x*.31,1.8)) * (1. - smoothstep(.045,.22,px));
  float fibres = tissue(vec3(crossNail*27.,p.x*1.1,8.1)) * (1. - smoothstep(.014,.07,px));
  float quartz = tissue(vec3(p*13., 64.3)) * (1. - smoothstep(.04,.17,px));
  // The softer tissue wraps around the rigid plate. A continuous curved
  // outline keeps the visible white edge independent of the contact grid.
  float outline = pow(pow(abs(q-.059)/.895, 2.85) + pow(abs(w)/.817, 2.59), .366);
  float skin = (1. - outline) + .017*cloud + .004*quartz;
  // Outside the rounded fold the underlying finger takes over. This also
  // trims the corners of the rectangular contact grid at grazing angles.
  float bed = q - .018*cloud + .19*w*w;
  float edge = .086 * px;
  float cuticle = 1. - smoothstep(-.018-edge, .033+edge, skin);
  float fold = bell((skin-.009)/(.024+edge));
  float stria = .103*broad + .069*strands + .046*fibres;
  // A translucent crescent under the nail, and a thin ivory free edge with
  // a vascular transition on the attached side. Paint covers the nail bed.
  float lune = (1. - smoothstep(-.584, -.51, q+.55*w*w + .016*cloud)) * smoothstep(-.87, -.69, q);
  float white = smoothstep(.739-.031*strands, .809, bed);
  float band = bell((bed-.717)/.044);
  vec3 under = diffuseColor.rgb * (1. + stria + .045*cloud + .027*quartz);
  under *= mix(vec3(1.), skinTint, .42);
  under *= 1. - vec3(.022,.105,.086)*band;
  under = mix(under, vec3(.881,.694,.626), .47*lune);
  under = mix(under, vec3(.893,.758,.645)*(1.+.06*quartz), .79*white);
  diffuseColor.rgb = mix(diffuseColor.rgb, under, naturalNail);
  diffuseColor.rgb = mix(diffuseColor.rgb, skinTint*vec3(.637,.316,.221)*(1. + .11*cloud + .12*quartz), cuticle);
  diffuseColor.rgb *= 1. - .30*fold;
  float grain = (.018*broad + .008*strands + .0022*fibres + .0016*quartz)*mix(.35,1.,naturalNail);
  float flesh = tissue(vec3(p*2.8,7.7));
  float height = grain - .059*fold + .069*bell((skin+.037)/(.043+edge))
    + cuticle*(.026*flesh + .009*quartz);
  normal = embossed(normal, -vViewPosition / rigPerMm, height, 1., vec2(0.));
  if (outline > mix(1.065, 1.019, smoothstep(.62,.91,q))) discard;
  roughnessFactor = clamp(roughnessFactor + .29*cuticle + stria*.78 + .027*cloud, .2, .63);
`;

export const nailReflection = /* glsl */`
  reflectedLight.directSpecular *= 1. - .76 * cuticle;
  vec3 reflected = reflect(-eye, normal);
  #ifdef HAND_INSPECTION
    reflected = transpose(lightRotation) * reflected;
  #endif
  float windowLight = dot(reflected, normalize(vec3(-.44,.77,.54)));
  float stripe = dot(reflected, normalize(vec3(.82,.11,.52)));
  float beam = smoothstep(.81,.97,windowLight) * bell((stripe-.016)*8.);
  #ifdef HAND_INSPECTION
    if (clay) beam = 0.;
  #endif
  reflectedLight.directSpecular += (1.-cuticle) *
    (vec3(1.,.992,.96)*.54*beam + vec3(.81,.907,1.)*.155*pow(rim, 2.4));
`;
