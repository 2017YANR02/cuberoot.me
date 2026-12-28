import { localFace, type Face, type Plan } from './space-shanghai-block';
import {
  back, bays, bow, crest, deck, floorAt, glazing, head, office, pair, pi, plan, shoulder, soffit, span,
  type CenturyKit,
} from './space-shanghai-century-finance-kit';

// The fins project on the concave elevation only. Along the ends, the
// continuous bright line in the photos is the shallow spandrel cap.
function glassBlock(k: CenturyKit) {
  const { m, band, slab } = k;
  const west = localFace(0, 0, pi / 2), east = localFace(span, 0, -pi / 2);
  const skin = (f: Face, a: number, b: number, cells: number, col: number, front: boolean) => {
    const step = (b-a) / cells;
    const shell = front ? m.sea : m.sky;
    for (let n = 0; n <= cells; n++) {
      const l = a + n*step, r = l + step;
      m.seal.strut(f(l, soffit, .009), f(l, deck, .009), front ? .059 : .047);
      if (n === cells) break;
      band(shell, f, l, r, floorAt(3), office, 0, col+n, 3, 1, 23);
      band(shell, f, l, r, floorAt(27), deck, 0, col+n, 27, 1, 2);
      // On the fitted floor only the outer face is coated. From inside,
      // the clear sheet keeps the neighbouring buildings in view.
      band(m.clear, f, l, r, office, head, -.028);
      band(m.coat, f, l, r, office, head, .036, col+n, 26);
      band(m.seal, f, l, r, head, floorAt(27), 0);
      m.alloy.strut(f(l, office-.07, -.054), f(l, head, -.054), .07);
      m.steel.strut(f(l, office+.91, -.063), f(r, office+.91, -.063), .051);
      m.seal.strut(f(l, office+.14, -.062), f(r, office+.14, -.062), .124, 4, .28);
    }
    // Two glazing bays share a straight outrigged section. The small
    // triangular webs below the leading edge are visible at street level.
    for (let n = 0; n < cells; n += 2) {
      const l = a + n*step, r = Math.min(b, l + step*2);
      for (let floor = 3; floor <= 28; floor++) {
        const y = floorAt(floor);
        band(m.alloy, f, l, r, y-.332, y+.136, .042);
        if (!front) {
          m.steel.strut(f(l, y+.103, .087), f(r, y+.103, .087), .179, 4, .128);
          continue;
        }
        // Folded perimeter fascia, two slats with a clear slot between.
        m.blade.quad(f(l,y+.06,.08), f(l,y+.032,.56), f(r,y+.032,.56), f(r,y+.06,.08));
        m.blade.quad(f(l,y+.026,.65), f(l,y-.012,1.12), f(r,y-.012,1.12), f(r,y+.026,.65));
        m.steel.strut(f(l,y-.055,1.14), f(r,y-.055,1.14), .099, 4, .192);
      }
    }
  };
  skin(glazing, 0, span, bays, 0, true);
  skin(west, 0, bow(0), 14, 40, false);
  skin(east, -bow(span), 0, 12, 54, false);
  for (let i = 0; i <= bays; i++) {
    const x = i*span/bays;
    for (let n = 3; n <= 28; n++) {
      const y = floorAt(n);
      m.blade.quad(glazing(x,y+.074,.014), glazing(x,y-.011,1.185),
        glazing(x,y-.199,1.185), glazing(x,y-.527,.014));
    }
  }
  for (const edge of [west, east]) {
    const v = edge === west ? 1 : -1;
    for (const u of [.56, 2.08, 3.6]) {
      m.alloy.strut(edge(u*v,soffit,.069), edge(u*v,deck,.069), .158);
    }
    for (let n = 4; n <= 28; n++) {
      const y = floorAt(n);
      band(m.vent, edge, Math.min(.61*v,2.01*v), Math.max(.61*v,2.01*v), y+.29, y+3.63, .068);
    }
  }
  slab(m.alloy, plan, floorAt(3), floorAt(3)-soffit);
  slab(m.textile, plan, office, .27);
  slab(m.white, plan, head+.36, .36);
  slab(m.seal, plan, deck+.21, .26);
}

function blade(k: CenturyKit) {
  const { m, box, band, tile } = k;
  const north = localFace(shoulder, back, pi);
  const rear = localFace(span, 0, 0);
  // Exposed returns of the white service blade. The stone at the east end
  // continues down beside the lower glazed pavilion.
  box(m.alabaster, .145, (crest+soffit)/2, back/2, .29, crest-soffit, -back);
  box(m.alabaster, shoulder-.145, (crest+soffit)/2, back/2, .29, crest-soffit, -back);
  box(m.alabaster, (span+shoulder)/2, (crest+soffit)/2, -.14, shoulder-span, crest-soffit, .28);
  for (const x of [-.026, shoulder+.026]) {
    for (let i = 1; i < 5; i++) {
      const z = back*i/5;
      m.alloy.strut([x,soffit,z], [x,crest,z], .038);
    }
    for (let i = 0; i < 58; i++) {
      const y = floorAt(3) + i * 2.06;
      m.alloy.strut([x,y,back], [x,y,0], .051, 4, .044);
    }
  }
  for (const u of [1.4, 2.83, 4.25, 5.67, 7.1]) {
    m.alloy.strut(rear(u,soffit,.019), rear(u,crest,.019), .048);
  }
  for (let i = 3; i < 32; i++) {
    const y = floorAt(i);
    m.alloy.strut(rear(.018,y,.015), rear(shoulder-span,y,.015), .052);
  }
  for (const u of [2.06, shoulder-2.06]) {
    tile(m.alabaster, north, u, (crest+soffit)/2, -.13, 4.12, crest-soffit, .26);
  }
  // Alternating service bays and windows, with the structural core behind
  // the lift bank. The north-west meeting recess gets actual vision glass.
  const left = 4.12, step = (shoulder-2*left)/14;
  for (let i = 0; i < 14; i++) {
    const l = left + i*step, r = l + step;
    const solid = i === 3 || i === 6 || i === 7 || i === 10;
    if (solid) {
      tile(m.alabaster, north, (l+r)/2, (deck+soffit)/2, -.11, step, deck-soffit, .22);
      for (let n = 7; n < 29; n += 2) {
        const y = floorAt(n);
        band(m.vent, north, l+.49, r-.49, y+1.14, y+2.9, .031);
      }
    } else {
      band(m.sky, north, l, r, floorAt(3), office, 0, 67+i*3, 3, 3, 23);
      band(m.clear, north, l, r, office, head, -.057);
      band(m.coat, north, l, r, office, head, .024, 67+i*3, 26, 3);
      band(m.sky, north, l, r, floorAt(27), deck, 0, 67+i*3, 27, 3, 2);
      for (const u of [l+step/3, r-step/3]) {
        m.seal.strut(north(u, soffit, .029), north(u, deck, .029), .095);
      }
    }
    m.alabaster.strut(north(l, soffit, .039), north(l, deck, .039), .303, 4, .232);
  }
  for (let n = 3; n < 30; n++) {
    const y = floorAt(n);
    tile(m.alabaster, north, shoulder/2, y-.18, .029, shoulder-8.08, .99, .215);
    m.steel.strut(north(left,y+.29,.173), north(shoulder-left,y+.29,.173), .094);
  }
  // Elevated parapet forms a real plant trench rather than a solid cap.
  box(m.alabaster, shoulder/2, (deck+crest)/2, back+.162, shoulder-.16, crest-deck, .324);
  box(m.alabaster, span/2, (deck+crest)/2, -.168, span, crest-deck, .336);
  for (let i = 0; i < 5; i++) {
    const x = 13.43 + 9.42*i;
    box(m.vent, x, deck+3.48, .068, 8.34, 4.12, .151);
    box(m.steel, x, deck+1.34, .184, 8.67, .169, .312);
    for (const s of pair) box(m.alloy, x+s*4.207, deck+3.47, .125, .098, 4.14, .215);
    for (let n = 0; n < 15; n++) {
      const y = deck + 1.64 + n*.263;
      m.seal.strut([x-4.128,y,.173], [x+4.128,y,.173], .115, 4, .084);
    }
  }
  for (const z of [-.126, back+.132]) {
    box(m.steel, shoulder/2, crest+.08, z, shoulder+.09, .16, .383);
    box(m.night, shoulder/2, crest-.222, z+(z < -1 ? -.181 : .193), shoulder, .048, .072);
  }
  for (const x of [.118, shoulder-.118]) box(m.steel, x, crest+.08, back/2, .338, .16, -back);
}

function cornice(k: CenturyKit) {
  const { m, box, band } = k;
  const eave: Face = (x,y,v = 0) => glazing(x, y, v+2.89);
  // A thin framed roof stands off the slab. The outer laths continue in
  // front of the dark roof, leaving alternating slits of sky under the rake.
  const base: Plan = [[.16,.45], [span-.16,.45]];
  for (let i = bays; i >= 0; i--) {
    const x = .16 + (span-.32)*i/bays;
    base.push([x, bow(x)-.71]);
  }
  k.slab(m.vent, base, deck+2.08, 1.93);
  for (let i = 0; i <= bays; i++) {
    const l = span*i/bays, r = l + span/bays;
    const z = bow(l);
    m.alloy.strut([l,deck+2.07,.51], [l,deck+2.35,z-.64], .112, 4, .31);
    m.steel.strut([l,deck+2.35,z-.64], eave(l,deck+2.66), .145, 4, .23);
    m.alloy.strut([l,deck-.33,z-.042], eave(l,deck+2.54,-.84), .128);
    if (i === bays) break;
    m.seal.quad([l,deck+2.11,.62], [l,deck+2.4,z-.6],
      [r,deck+2.4,bow(r)-.6], [r,deck+2.11,.62]);
    for (const d of [-2.35, -1.55, -.78, 0]) {
      const y = deck+2.68+.09*d;
      m.alloy.strut(eave(l,y,d), eave(r,y,d), .115, 4, .156);
    }
    band(m.seal, glazing, l, r, deck-.3, deck+.175, .09);
  }
  for (const x of [0, span]) {
    const sign = x === 0 ? -1 : 1;
    for (const amount of [.64, 1.26, 1.85]) {
      m.alloy.strut([x+sign*amount,deck+2.06,1], [x+sign*amount,deck+2.41,bow(x)], .114, 4, .171);
    }
    for (let i = 0; i <= 7; i++) {
      const t = i/7, z = 1+t*(bow(x)-1), y = deck+2.06+.35*t;
      m.steel.strut([x,y,z], [x+sign*1.93,y,z], .14, 4, .219);
    }
  }
  box(m.seal, span/2, deck+2.104, .552, span, .29, .194);
}

export function centuryTower(k: CenturyKit) {
  glassBlock(k);
  blade(k);
  cornice(k);
}
