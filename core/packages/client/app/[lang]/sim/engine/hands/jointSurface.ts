// Sculpt the already skinned surface, including subdivided edge midpoints.
// The MANO corrective shapes describe a relaxed envelope. Under flexion their
// blended skin can span the joint like a chord, rounding off the entire digit.
// Work in the plane of the two *posed* phalanges, with lengths in joint radii.
// The bind frame only selects tissue, so a neighbouring finger cannot pick it up.
export const jointSurface = /* glsl */`
  uniform vec4 jointField[42 * HAND_COUNT];
  uniform vec2 digitCurl[5 * HAND_COUNT];
  uniform float rigPerMm;
  varying vec2 vFlexion;
  varying float vThumbHeight;

  // Wrist coordinates point towards the fingers and thumb on either hand.
  // A broad, shallow cut over the first metacarpal continues across the
  // thumb/palm skinning boundary. Leave the thenar pad on the inside intact.
  float thumbSurface(int hand, vec3 rest, vec3 point, float clearance) {
    vec3 web = (vec3(ridgeFlow.xy, rest.z) - vec3(23., 40., -3.)) / vec3(38., 28., 23.);
    float shoulder = max(0., 1. - dot(web, web));
    float height = -2.5 * shoulder * shoulder;

    int k = hand * 42;
    vec3 d = rest - jointField[k+3].xyz;
    vec3 axis = jointField[k+4].xyz;
    float x = dot(d, axis);
    float radius = length(d - axis*x);
    if (x > -28. && x < 34. && radius < 19.) {
      // Fill out both flanks and the pulp, easing off before the nail bed.
      float back = dot(d, cross(axis, jointField[k+5].xyz));
      float nail = smoothstep(-4., 10., x) * smoothstep(.4, 5., back);
      float shaft = smoothstep(-28., -7., x) * (1. - smoothstep(19., 34., x))
                  * (1. - smoothstep(13., 19., radius));
      // The thumb stays seated while the index rolls onto its nail in F′.
      // Reduce the extra volume locally as those two surfaces approach.
      int j = hand * 20 + 7;
      vec3 tip = digitPoints[j].xyz;
      vec3 distal = digitPoints[j-1].xyz - tip;
      float t = clamp(dot(point - tip, distal) / max(.001, dot(distal, distal)), -.42, 1.);
      float room = length(point - tip - distal*t) / rigPerMm;
      height += 1.35 * shaft * (1. - nail) * smoothstep(10., 19., room);
    }
    return height * clearance;
  }

  float bendSurface(int anchor, int joint, float distal, float flex, vec3 rest, vec3 point,
                    vec3 n, float clearance, inout vec3 delta, inout vec3 tilt) {
    if (flex < .001) return 0.;
    vec4 center = jointField[anchor];
    vec3 local = (rest - center.xyz) / center.w;
    vec3 axis = jointField[anchor+1].xyz;
    float along = dot(local, axis);
    if (abs(along) > 2.1 || dot(local,local) > 6.25) return 0.;

    vec3 pivot = digitPoints[joint].xyz;
    vec3 incoming = normalize(pivot - digitPoints[joint-1].xyz);
    vec3 outgoing = normalize(digitPoints[joint+1].xyz - pivot);
    float bend = length(incoming - outgoing);
    if (bend < .001 || clearance <= 0.) return flex;

    vec3 tangent = normalize(incoming + outgoing);
    vec3 back = (incoming - outgoing) / bend;
    vec3 lateral = jointField[anchor+2].xyz;
    float h = dot(local, cross(axis, lateral));
    float across = dot(local, lateral);
    float radius = center.w * rigPerMm;
    // Fade before the nail bed. The shaft is shared by the two fields.
    float end = mix(1.95, 1.01, distal);
    float zone = (1. - smoothstep(end*.54, end, max(0.,along)))
               * (1. - smoothstep(1.08, 2.04, -along));
    float amount = flex * zone * clearance;

    // The bony head of the preceding phalanx lies just before the hinge.
    // Two nearly straight flanks meet in a short, rounded crest. Tilt the
    // shading normal by the derivative of the same profile.
    float x = dot(point - pivot, tangent) / radius + mix(.20,.09,distal);
    float rounded = sqrt(x*x + .27*.27);
    float ramp = max(0., 1. - .62*(rounded - .27));
    float cap = amount * mix(.324, .244, distal) * smoothstep(-.30,.87,h);
    delta += back * (radius * cap * ramp * ramp);
    tilt += tangent * (dot(n,back) * 1.24 * cap * ramp * x / rounded);

    // On the opposite side a soft pad meets a compressed fold. The line
    // continues partway up the sides and dies out over the extensor surface.
    float palm = 1. - smoothstep(-.56,.32,h);
    float crease = along + mix(.18,.23,distal) - .14*across*across;
    float width = .27;
    float groove = exp(-crease*crease/(width*width));
    float lips = exp(-crease*crease/.29);
    float depth = amount * palm * mix(.19,.15,distal);
    delta += n * (radius * depth * (.35*lips - groove));
    tilt -= tangent * (depth * 2.*crease * (groove/(width*width) - .35*lips/.29));
    return flex;
  }
`;

// fingerPad.w identifies the digit even on its dorsal side. The first
// (thumb) chain has two anchors, all subsequent chains have three.
export const poseJointSurface = /* glsl */`
  vFlexion = vec2(0.);
  vThumbHeight = 0.;
  if (abs(bindHand.w) > .98) {
    int hand = bindHand.w < 0. ? 1 : 0;
    vec3 rest = bindHand.xyz / rigPerMm;
    vec3 point = (modelViewMatrix * vec4(transformed, 1.)).xyz;
    float gap = contactGap((viewToHandRig * vec4(point, 1.)).xyz);
    float clearance = smoothstep(1.5, 15., gap);
    vec3 n = normalize(transformedNormal);
    vThumbHeight = thumbSurface(hand, rest, point, clearance);
    vec3 delta = n * (rigPerMm * vThumbHeight), tilt = vec3(0.);
    if (abs(fingerPad.w) > .75) {
      int digit = int(abs(fingerPad.w) + .5) - 1;
      int k = hand * 42 + digit * 9;
      int j = hand * 20 + digit * 4 + 1;
      vec2 flex = smoothstep(.21, .92, digitCurl[hand * 5 + digit]); // 12 to 53 degrees
      vFlexion.x = bendSurface(k, j, 0., flex.x, rest, point, n, digit == 0 ? .06*clearance : clearance, delta, tilt);
      vFlexion.y = bendSurface(k+3, j+1, 1., flex.y, rest, point, n, clearance, delta, tilt);
    }
    // transpose(normalMatrix) takes view-space offsets back into mesh space.
    transformed += delta * normalMatrix;
    transformedNormal = normalize(n + tilt);
    vNormal = transformedNormal;
  }
`;
