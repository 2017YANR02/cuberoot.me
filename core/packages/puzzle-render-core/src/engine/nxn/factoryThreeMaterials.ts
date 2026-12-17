import { hasMetaHousing, type FactoryHardware } from '../turnFeel';
import type { HardwarePalette } from './hardwareMold';
import { boardPalette, EC } from './smartCore';
import { F, stations } from './factoryThreeCore';

type Plastics = {
  body?: number;
  clear?: boolean;
  foot?: number;
  stem?: number;
  ball?: number;
  sleeve?: number;
  tension?: number;
  travel?: number;
  knob?: number;
  ink?: number;
  clearDial?: boolean;
  tintedSeat?: boolean;
  insert?: number;
  pin?: number;
  pole?: number;
  bracket?: number;
  key?: number;
  clearFoot?: boolean;
  coloredScale?: boolean;
};

/** Colours sampled visually from the assembly rather than magnet-layout
 * illustrations, whose saturation often marks polarity or field strength.
 * Refer to wca/three/README.md in the local source collection. */
export function factoryPlastics({ id, edition }: FactoryHardware): Plastics {
  switch (id) {
    case '333-tornado-v5':
      return { body: 0xf3f2eb, stem: 0xc7d1dd, ball: 0xd5dce1, sleeve: 0xe3dcda,
        tension: 0xf6f5ee, travel: 0xf4f2ec, knob: 0xbb2636, insert: 0xc7c2bb,
        pin: 0xdbd8d1, pole: 0xc9c7c8, coloredScale: true };
    case '333-m-pro-v3-ai':
      return { body: 0xf3f2ec, foot: 0xe9e8e7, sleeve: 0x9fc9ec, tension: 0xf5f5f5,
        travel: 0xf4f4f6, coloredScale: true, insert: 0xb3c1d6, pole: 0xe3e4e4 };
    case '333-m-pro-v3':
      return { body: 0xf5f4f1, foot: 0xf3efeb, stem: 0xe3e1db, sleeve: 0xebe8e3, pole: 0xaaa6a1,
        tension: 0xf9f5ec, travel: 0xf2eddf, knob: 0xec8243, coloredScale: true };
    case '333-tg-v2':
      // TG's third anniversary cutaway shows a clear shell around mint
      // gears. The two hub scales have yellow ink, unlike the side dials.
      if (edition === '20m-3rd') {
        return { body: 0xd7f0f1, clear: true, foot: 0xb3eeed, stem: 0x62d6d2, ball: 0x36c3c8, sleeve: 0x48cfbe,
          tension: 0x35b6ab, travel: 0x22ad9c, knob: 0x58d7c0, insert: 0x46cab4, key: 0x149f90,
          pin: 0xdde0db, pole: 0xc6dad2, ink: 0x063e3c };
      }
      return { body: 0xf0ead4, foot: 0xeee7cf, stem: 0xadbfda, ball: 0xc3cee6, sleeve: 0xb2c5dd,
        tension: 0xe3e9f7, travel: 0xb3c5df, knob: 0x8ca7d1, insert: 0xa4b6d1,
        pin: 0xaebbcf, pole: 0xa2b4cf, ink: 0x344868 };
    case '333-stellar':
      if (edition === 'core') return { body: 0xf4f0ec, stem: 0xeee8dc };
      // Fall through. The Ultra has the translucent wing saddle.
    case '333-meta3':
      return { body: 0xf6f1ed, foot: 0xf1ecea, stem: 0xd9dbe0, sleeve: 0x6ec46e,
        ball: 0xd6e5da, tension: 0x78b0e6, travel: 0xa5c9ec, insert: 0xe6b45c,
        tintedSeat: true, clearDial: true, bracket: 0x8bcd6b, pole: 0xe2d6b1 };
    case '333-mgc3-beta':
      return { body: 0xf5efeb, foot: 0xf1eeeb, stem: edition === 'aero' ? 0x91202e : 0xf4eeeb, ball: 0xf0ece4, sleeve: 0x63bb4f,
        tension: edition === 'aero' ? 0x7cc7ee : 0xe76947, travel: 0x92b9e2, insert: 0xe2bb6b,
        clearDial: true, tintedSeat: true, bracket: edition === 'aero' ? 0x69c8e7 : 0x7ccf64 };
    case '333-guhong-pro-plus':
      return { body: 0xf5f2e9, foot: 0xf6f3e9, stem: 0xf17b18, ball: 0xf18a2f, sleeve: 0xf47715,
        knob: 0xff449a, tension: 0xff599c, travel: 0xff49b0, clearDial: true,
        insert: 0xb2b4af, key: 0xf77c2f, ink: 0xb63660, pole: 0x656569 };
    case '333-zhanchi-v5': {
      const tint = edition === 'premium' ? 0xdecfea : edition === 'fancy' ? 0xa6e2c3 : 0xf4f2ee;
      return { body: tint, foot: tint, stem: 0x242631, sleeve: 0x3a3b45, ball: 0x515564,
        tension: tint, travel: tint, clearDial: true, knob: 0xbf2a36, ink: 0x3c456c,
        insert: 0xbbbdbd, bracket: tint, pole: 0xaaa9a8 };
    }
    case '333-ms3r':
      return { body: 0xf4efe0, stem: 0xe2e3eb, sleeve: 0xe3e5ed, tension: 0xa342b9, travel: 0x1051d5,
        insert: 0xbdbdcf, ink: 0xe58367, clearDial: true, foot: 0xcd3384, clearFoot: true };
    case '333-longlin':
      return { body: 0xf4f1ed, stem: 0xd8d3c5, tension: 0xede9d8, travel: 0xf3efe1, ink: 0xb2ad9d,
        sleeve: 0xa4acba, insert: 0xbcbabc, pin: 0xb6b9bc, pole: 0xbfc2c8 };
    case '333-waverider-v2':
      return { body: 0xf0efed, foot: 0xf8f4e9, stem: 0x573086, ball: 0x8991ac, sleeve: 0xb8b2be,
        tension: 0x683792, travel: 0x57308b, key: 0x61378c, ink: 0x9e72c2, insert: 0x939296 };
    case '333-vin3': {
      const nova = edition === 'nova';
      const metal = nova ? 0x753c9f : 0xb6b5bd;
      return { body: 0xf0f1ed, foot: 0xf2f2ec, stem: 0xd5dfed, ball: 0xdbe2ec,
        tension: nova ? 0x9c79ca : 0xcacdd5, travel: 0xe1dee9, clearDial: true, insert: metal,
        knob: metal, pole: metal, pin: metal, bracket: nova ? 0x865abc : 0x999ca6 };
    }
    case '333-huanglong-v2':
      return { body: 0xf6f4ed, stem: 0xe8c455, ball: 0xe6b432, sleeve: 0xffc745,
        tension: 0xffbc00, travel: edition === 'vt' ? 0x0761df : 0xf7ebcf, insert: 0xe2d858, key: 0x502816, pole: 0xbfbfc4 };
    case '333-tianma-x3-plus-v4':
      return { body: 0xf8f3e3, foot: 0xf8f3e3, stem: 0x149a96, sleeve: 0x119d9b,
        tension: 0x098f82, travel: 0x1eada4, clearDial: true, insert: 0x11c599,
        key: 0xdad7d1, ink: 0xc4f4d6, pole: 0xc0b7a7, pin: 0xbcb6af };
    default: return {};
  }
}

// QiYi M Pro V3 and Tornado V5 use the same two repeated scales, 1 through 8.
export const factoryScaleColors = [0x3ec8f4, 0x53e153, 0xfff2bb, 0xfad91a, 0xf8c0e9, 0xe747da, 0xfb961b, 0xf5343d];

export function factoryPaint(hw: FactoryHardware): HardwarePalette {
  const p = factoryPlastics(hw);
  const shell = hw.surface?.frame ?? p.body ?? 0xf4f1ef;
  const clear = hw.surface?.frameClear ?? p.clear;
  const clearCore = hw.surface?.coreClear ?? hw.id !== '333-tg-v2';
  const guHong = hw.id === '333-guhong-pro-plus';
  const tornado = hw.id === '333-tornado-v5';
  const longlin = hw.id === '333-longlin';
  const zhanchi = hw.id === '333-zhanchi-v5';
  const beta = hw.id === '333-mgc3-beta';
  const meta = hasMetaHousing(hw);
  const edgeDial = tornado && hw.edition.startsWith('pioneer') ? 0x198954 : p.knob ?? 0x9ca2b2;
  const openCore = !stations(hw) || beta;
  const spindle = typeof hw.surface?.shaft === 'number' ? hw.surface.shaft
    : openCore ? hw.surface?.core ?? p.stem : p.stem;
  const seats = longlin ? 0xca546a : zhanchi ? 0xb82232 : shell;
  const black = hw.id === '333-tornado-v5' && hw.edition === 'pioneer-black';
  const paint: Record<number, HardwarePalette[number]> = {
    ...(hw.smart ? boardPalette : {}),
    [F.shell]: [shell, clear ? 'clear' : 'plastic'],
    [F.shoe]: [p.foot ?? shell, (p.clearFoot ?? clear) ? 'clear' : 'plastic'],
    [F.trim]: [p.bracket ?? shell, clear ? 'clear' : 'plastic'],
    [F.shaft]: [spindle ?? 0xeee9da, (openCore ? hw.surface?.coreClear : tornado || hw.id === '333-m-pro-v3') ? 'clear' : 'plastic'],
    [F.ball]: [hw.surface?.core ?? p.ball ?? 0xd8dee6, clearCore ? 'clear' : 'plastic'],
    [F.socket]: [beta ? shell : p.sleeve ?? 0xd3dbe7, p.tintedSeat ? 'plastic' : 'clear'],
    [F.cornerSeat]: [seats, clear ? 'clear' : 'plastic'],
    [F.edgeSeat]: [longlin ? 0x495caa : seats, clear ? 'clear' : 'plastic'],
    [F.cornerBoss]: [tornado || zhanchi ? 0xc82632 : meta && hw.edition === 'core' ? 0xee563b : p.bracket ?? shell,
      beta || meta ? 'clear' : 'plastic'],
    [F.pole]: [p.pole ?? 0xc6b592, 'metal'], [F.pin]: [p.pin ?? 0xb6b7bd, 'metal'],
    [F.clip]: [p.insert ?? 0xbfa16c, 'metal'], [F.well]: [0x333140, 'rubber'],
    [F.lens]: [0xdbe3e8, 'clear'],
    [F.tension]: [black ? shell : p.tension ?? 0xdddde2, p.clearDial ? 'clear' : 'plastic'],
    [F.travel]: [p.travel ?? 0xf3f1ec, p.clearDial ? 'clear' : 'plastic'],
    [F.tensionInk]: [guHong ? 0xcd396a : p.ink ?? 0x26262b, 'ink'],
    [F.travelInk]: [guHong ? 0x6956ad : p.ink ?? 0x26262b, 'ink'],
    [F.top]: [0xc7c6c7, 'metal'], [F.bottom]: [0xb2b2b5, 'metal'], [F.wire]: [0xc5c5c8, 'metal'],
    [F.driver]: [p.key ?? 0xc7c6c0, 'metal'], [F.key]: [0x3e393d, 'ink'],
    [F.dial]: [p.knob ?? 0x9ca2b2, 'plastic'], [F.label]: [guHong ? 0xbcb9b1 : 0xf5f2ee, 'ink'],
    [F.rod]: [p.pole ?? 0xa58f74, 'metal'], [F.edge]: [edgeDial, 'plastic'],
    [F.edgeLabel]: [0xf4f3f0, 'ink'], [F.slug]: [p.pin ?? 0xadaeb1, 'metal'],
    [F.backEdge]: [edgeDial, 'plastic'], [F.backLabel]: [0xf4f3f0, 'ink'],
    [F.drum]: [p.knob ?? 0xa0a6b1, 'plastic'], [F.counter]: [p.pin ?? 0xbfbfc5, 'metal'],
    [F.traveller]: [p.pin ?? 0xbfbfc5, 'metal'],
    [F.cap]: [p.bracket ?? 0xddcdec, 'plastic'], [F.capInk]: [0xb99b7e, 'metal'],
    [F.contact]: [0xd3a64c, 'metal'], [F.sleeve]: [0x2a2c32, 'rubber'], [F.rotor]: [0xc8c4ce, 'metal'],
  };
  if (black) {
    // The V5 limited edition changes the moving stem and its bridge,
    // leaving the smoky ball and the metal poles visible through it.
    paint[F.shaft] = [shell, 'plastic'];
    paint[F.travel] = [0x28282c, 'plastic'];
    paint[F.rod] = [0xda1826, 'plastic'];
  }
  if (longlin) {
    paint[F.top] = paint[F.bottom] = [0xa19d99, 'metal'];
    paint[F.driver] = [0xf0ecda, 'plastic'];
    paint[F.key] = [0x89877d, 'plastic'];
  }
  if (hw.id === '333-tg-v2') {
    for (let i = 0; i < 3; i++) paint[F.sidePole + i] = [0xc3c8c8, 'metal'];
  }
  if (hw.id === '333-tg-v2' && hw.edition === '20m-3rd') {
    paint[F.driver] = [0x099b82, 'plastic'];
    paint[F.key] = [0x086850, 'plastic'];
    paint[F.shaft] = [0x55d8ca, 'clear'];
    paint[F.socket] = [0x219b95, 'clear'];
    paint[F.cornerBoss] = [0x5fdcc6, 'plastic'];
    paint[F.rod] = paint[F.slug] = [0x93a7a6, 'metal'];
    paint[F.well] = [0x064740, 'ink'];
    paint[F.label] = paint[F.edgeLabel] = paint[F.backLabel] = [0x1b7268, 'ink'];
  }
  if (meta || beta) {
    // Clear locating cups around the side magnets, and the coloured PC
    // centre of both side-wing META3 versions. The core-only cup is plain.
    if (meta) {
      paint[F.lens] = [0x0f87bd, 'clear'];
      paint[F.shaft] = [hw.surface?.core ?? 0xe3e6e7, hw.surface?.coreClear ? 'clear' : 'plastic'];
      paint[F.cornerBoss] = [hw.mechanism === 'repelling' ? 0x68c847 : 0xf86033, 'clear'];
      paint[F.socket] = paint[F.shaft];
      paint[F.sleeve] = [0xc3cbce, 'plastic'];
    }
    const basic = hw.edition === 'wing' || hw.edition === 'magnetic';
    paint[F.cornerSeat] = paint[F.edgeSeat] = [basic ? 0xab65a6 : 0xedab45, 'clear'];
    paint[F.clip] = [basic ? 0xc7bbcb : 0xe4ba72, 'metal'];
    paint[F.pole] = paint[F.rod] = paint[F.pin] = [0xd9d8d3, 'metal'];
    paint[F.drum] = [0x50c848, 'clear'];
    paint[F.traveller] = [hw.edition === 'aero' ? 0xff6c13 : meta ? 0xf24a25 : 0xe28884, 'clear'];
    if (beta && !hw.mechanism.startsWith('maglev')) {
      // Graphite washers are fitted only to the two spring versions.
      paint[F.top] = paint[F.bottom] = [0x37393c, 'carbon'];
    }
    if (hw.controls.screw) {
      paint[F.travel] = [meta ? 0x272632 : 0x63616a, 'plastic'];
      paint[F.tension] = [meta ? 0x0779bf : 0xff452d, 'clear'];
      paint[F.tensionInk] = [meta ? 0x66aadb : 0xf38d74, 'plastic'];
    } else if (beta) {
      paint[F.travel] = [0x67bcec, 'plastic'];
      paint[F.travelInk] = [0x96d5f8, 'plastic'];
      paint[F.tension] = [0x3787be, 'plastic'];
      paint[F.tensionInk] = [0x71b3e3, 'plastic'];
      paint[F.driver] = [0x521529, 'plastic'];
    }
    if (beta && hw.surface?.faceClear) {
      // Anniversary mouldings expose the clear foot and the magenta
      // locating cups through a tinted outer plate. No green spare insert.
      paint[F.cornerSeat] = paint[F.edgeSeat] = [0xff2961, 'clear'];
      paint[F.rib] = [hw.surface?.colors?.[0] ?? shell, 'clear'];
      paint[F.clip] = [0xce3465, 'metal'];
      paint[F.shoe] = paint[F.drum] = paint[F.trim] = [shell, 'clear'];
      paint[F.socket] = paint[F.cornerBoss] = [0xf1eae5, 'clear'];
      paint[F.tension] = [hw.edition === 'lime' ? 0x4ee65f : 0xff999d, 'clear'];
      paint[F.travel] = [0xe2e0d9, 'plastic'];
      paint[F.tensionInk] = [hw.edition === 'lime' ? 0x9be480 : 0xffc4b9, 'plastic'];
      paint[F.key] = [0x77797a,'metal'];
    }
  }
  if (hw.id === '333-vin3') {
    paint[F.shaft] = [hw.surface?.core ?? 0xe5e5dd, 'clear'];
    paint[F.lens] = [0xebebdf, 'clear'];
    if (hw.edition === 'nova') {
      paint[F.top] = [0xb07bda, 'metal'];
      paint[F.bottom] = [0x8f5cb6, 'metal'];
    }
  }
  if (zhanchi) {
    paint[F.dial] = [0x99232d, 'clear'];
    paint[F.edgeSeat] = [shell, 'plastic'];
    paint[F.edge] = paint[F.backEdge] = [0x98262f, 'clear'];
    paint[F.label] = paint[F.edgeLabel] = paint[F.backLabel] = [0xd8d6c9, 'metal'];
    paint[F.well] = [0x1565bb, 'ink'];
  }
  if (hw.id === '333-ms3r') {
    paint[F.cornerSeat] = [0xc32365, 'clear'];
    paint[F.edgeSeat] = [0x0341ab, 'clear'];
    paint[F.cornerBoss] = [0xe54894, 'clear'];
    paint[F.trim] = [0xae1b68, 'clear'];
    // Looking through the purple wheel, the washer is in the shade of
    // both annuli. The exposed blue pointer is part of the outer sleeve.
    paint[F.top] = [0x716780, 'metal'];
    paint[F.travelInk] = [0x739de4, 'plastic'];
    paint[F.lens] = [0xb8c3d4, 'clear'];
    // The blue edge torpedo is a separate component from the violet-red corner.
    paint[F.rotor] = [0x0952ce, 'clear'];
    paint[F.sleeve] = [0x093fa5, 'clear'];
  }
  if (hw.id === '333-tianma-x3-plus-v4') {
    paint[F.cornerSeat] = paint[F.edgeSeat] = [0x026f66, 'plastic'];
    paint[F.lens] = [0x0ac399, 'clear'];
    paint[F.clip] = [0x10c296, 'plastic'];
  }
  if (hw.id === '333-waverider-v2') {
    paint[F.top] = [0x49434c, 'metal'];
    paint[F.bottom] = [0x665566, 'metal'];
    paint[F.wire] = [0xb49e6a, 'metal'];
    paint[F.driver] = [0x5e318a, 'plastic'];
    paint[F.key] = [0x311247, 'plastic'];
    paint[F.rod] = [0xbebbc4, 'metal'];
  }
  if (hw.id === '333-huanglong-v2') {
    paint[F.tension] = [0xfabc00, 'clear'];
    paint[F.tensionInk] = [0xffdf61, 'plastic'];
    paint[F.travelInk] = [hw.edition === 'vt' ? 0x4eacff : 0xfffdf5, 'plastic'];
    paint[F.driver] = [0x693518, 'clear'];
    paint[F.key] = [0x371e16, 'plastic'];
    paint[F.shaft] = [0xffdb82, 'clear'];
    paint[F.cornerBoss] = [0xffd700, 'clear'];
    paint[F.rod] = [0xbdbcc1, 'metal'];
    paint[F.well] = [0x241f11, 'plastic'];
    paint[F.clip] = [0xe2d858, 'plastic'];
  }
  if (guHong || hw.id === '333-zhanchi-v5') {
    paint[F.colors + 1] = [guHong ? 0xe52e85 : p.travel ?? shell, 'clear'];
    paint[F.top] = [0x918980, 'metal'];
    paint[F.bottom] = [0x888384, 'metal'];
  }
  if (guHong) {
    paint[F.driver] = [0xf77c2f, 'plastic'];
    paint[F.key] = [0xb43526, 'plastic'];
    paint[F.dial] = [0xfa237b, 'clear'];
    paint[F.rod] = [0xacafa9, 'metal'];
    paint[F.colors] = [0xff7cc2, 'plastic'];
    paint[F.colors + 8] = [0xff74ad, 'plastic'];
  }
  if (hw.id === '333-m-pro-v3-ai') {
    // The official December cutaway lights the transparent housing blue.
    // The six shaft finishes retain the face colors of the sensor assembly.
    paint[EC.lens] = [hw.surface?.core ?? 0x90bfeb, 'clear'];
    paint[F.socket] = [0xaecde9, 'clear'];
  }
  if (p.coloredScale) {
    paint[F.travelInk] = [black ? 0x202025 : 0xc2c3c0, 'plastic'];
    paint[F.driver] = [black ? 0x343538 : tornado ? 0xe3dbcc : 0xdadce3, 'plastic'];
    paint[F.key] = hw.id === '333-m-pro-v3-ai' ? [0x3e6483, 'plastic'] : [black ? 0x19191d : tornado ? 0x765638 : 0x747477, 'rubber'];
    factoryScaleColors.forEach((color, i) => {
      paint[F.colors + i] = [color, 'plastic'];
    });
  }
  for (let i = 0; i < 4; i++) paint[F.layer + i] = [i % 2 ? 0xc7c6c5 : 0xb4b3c1, 'metal'];
  if (hw.id === '333-huanglong-v2') paint[F.layer] = [0xe3a510, 'clear'];
  return paint;
}

// Surface relief on the contact planes. The real rows on the HuangLong
// are wider and shallower than the small wave pattern on WaveRider V2.
// Apply after the shell colours so the groove follows both mould halves.
export const arcPadShader = /* glsl */ `
  #ifdef ARC_PAD
    if (id == ARC_PAD && vBodyView.w > 1.5) {
      vec3 normalAxis = abs(vLocalN);
      vec2 patchUV = normalAxis.x > max(normalAxis.y,normalAxis.z) ? vLocal.yz
        : normalAxis.y > normalAxis.z ? vLocal.xz : vLocal.xy;
      float distanceFromWall = abs(abs(dot(vLocalN, vLocal)) - 9.33);
      vec2 q = patchUV / ARC_STEP;
      float line = floor(q.y / .536);
      vec2 delta = vec2(fract(q.x + .5*line) - .5, q.y - .536*line + .129);
      float arc = length(delta) - .54;
      // Filter the unwrapped coordinates to avoid bright seams where
      // the next row starts. The normal follows the analytic arc slope.
      vec2 grad = normalize(delta);
      float du = dot(grad,dFdx(q)), dv = dot(grad,dFdy(q));
      float aa = clamp(length(vec2(du,dv)), .002, .24);
      float contact = (1. - smoothstep(.59, 1.14, distanceFromWall))
        * smoothstep(.966,.999,max(normalAxis.x,max(normalAxis.y,normalAxis.z)))
        * (1. - smoothstep(.058,.23,aa));
      float width = .022 + .49*aa;
      float t = arc / width;
      float edge = exp(-t*t) * (.024/width) * contact;
      vec3 dx = dFdx(vPosition), dy = dFdy(vPosition);
      vec3 a = cross(dy,n), b = cross(n,dx);
      float det = dot(dx,a);
      vec3 slope = (du*a + dv*b) * sign(det) / max(abs(det),1.e-6);
      n = normalize(n - .036 * slope * t * edge / width);
      r = reflect(-v,n);
      base *= 1. - .12 * edge;
    }
  #endif
`;

/** GuHong Pro+ contact faces, GuHong drawing 07 and the disassembly at
 * BV184xKzJEsr 03:12. The shallow channels bend across the coloured seam.
 * Evaluate just after the split-body pigment in the fragment shader. */
export const guHongPadShader = /* glsl */ `
  #ifdef GUHONG_PAD
    {
      vec3 axis = abs(vLocalN);
      vec2 plane = axis.x > max(axis.y,axis.z) ? vLocal.yz
        : axis.y > axis.z ? vLocal.zx : vLocal.xy;
      // Three wavy cuts per side. Reverse each half to continue the
      // tangent across the diagonal joint. Both sides cover the magnets.
      float t = max(plane.x, plane.y);
      float u = min(plane.x, plane.y);
      float bend = .39 * sin((u - 14.) * 1.69);
      float x = t - bend;
      float track = x - 20.1 - 1.9 * clamp(floor((x - 20.1)/1.9 + .5), 0., 2.);
      float reach = smoothstep(13.3,14.1,u) * (1. - smoothstep(23.9,24.5,u));
      float fade = 1. - smoothstep(.26,.89,fwidth(track));
      float trench = (1. - smoothstep(.058,.24,abs(track))) * reach;
      // Screen derivatives give both flanks a moving reflection. Measure
      // the normal deflection in mould space so zoom cannot change depth.
      vec3 dx = -dFdx(vEye) * length(dFdx(vLocal))/max(length(dFdx(vEye)),1.e-7);
      vec3 dy = -dFdy(vEye) * length(dFdy(vLocal))/max(length(dFdy(vEye)),1.e-7);
      vec3 a = cross(dy,n), b = cross(n,dx);
      float det = dot(dx,a);
      vec3 slope = a * dFdx(trench) + b * dFdy(trench);
      n = normalize(n + .112 * fade * sign(det) * slope / max(abs(det),1.e-6));
      base *= 1. - .18 * fade * trench;
    }
  #endif
`;

// The Chinese MGC3 Beta plate 08 shows straight 60-degree branches with
// small gaps at the tips. Retain the diagonal orientation of the track
// relative to the two facelets on each side of the magnet.
export const yjScaleShader = /* glsl */ `
  vec3 a = abs(normal);
  vec2 uv = a.x > max(a.y,a.z) ? p.yz : a.y > a.z ? p.xz : p.xy;
  vec2 q = vec2(uv.x - uv.y, uv.x + uv.y)*.70710678;
  vec2 period = vec2(2.64,4.572614);
  vec2 u0 = mod(q,period)-period*.5;
  vec2 u1 = mod(q+period*.5,period)-period*.5;
  vec2 u = dot(u0,u0) < dot(u1,u1) ? u0 : u1;
  vec2 arm = u.y < -.57735027*abs(u.x)
    ? vec2(0.,-1.) : vec2(sign(u.x)*.8660254,.5);
  vec2 delta = u - arm*clamp(dot(arm,u),0.,1.15);
  float distanceToArm = length(delta);
  float aa = clamp(length(fwidth(q))*.36,.018,.23);
  float size = smoothstep(.67,.91,max(a.x,max(a.y,a.z))) * (1.-smoothstep(.09,.23,aa));
  float slope = smoothstep(.151-aa,.232+aa,distanceToArm)
    - smoothstep(.241-aa,.319+aa,distanceToArm);
  return size*slope*(dot(delta,vec2(.19,.93))*.53 - .017);
`;
