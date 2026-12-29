import { localFace, type Face } from './space-shanghai-block';
import {
  atriumRoof, axis, box, east, northSite, plaza, portal, rear, west, type Site,
} from './space-shanghai-bund-marina-north-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Huishan B15, PIL Building. The end walls of bundMarinaNorth have six
// lights under the skylight. Continue their mullion lines over the glass,
// between the existing side channels and across the thirteen rafter bays.
const bay = (east.left - west.right) / 6;
const north = rear + .19;

function glazingBars({ m }: Site) {
  const h = atriumRoof;
  for (let i = 1; i < 6; i++) {
    const x = west.right + i * bay;
    // Narrow web below the pane, black pressure gasket and raised cap.
    // Step the ends so the gasket covers the web without sharing its
    // end faces. The cap clears the transverse members by 10 mm.
    box(m.silver, x - .024, x + .024, h - .117, h + .012, north, portal);
    box(m.charcoal, x - .049, x + .049, h + .006, h + .082, north - .018, portal + .018);
    box(m.pale, x - .044, x + .044, h + .078, h + .109, north - .048, portal + .048);
  }
}

// IJAEMR 4(5), p. 167, §4.5.1 documents high-level air outlets in B15.
// https://www.ijaemr.com/uploads/pdf/archivepdf/2020/IJAEMR_385.pdf
// Positions, blade pitch and depth are inferred from the built model's
// upper transom. Leave the central sightline and the corner stays clear.
function outlet({ m }: Site, face: Face, center: number) {
  const a = center - bay / 2 + .031, b = center + bay / 2 - .031;
  const head = atriumRoof - .34, sill = head - 1.06;
  for (const x of [a, b - .055]) {
    box(m.charcoal, x, x + .055, sill, head, -.066, .242, face);
    box(m.silver, x + .008, x + .047, sill + .009, head - .009, .238, .256, face);
  }
  // Both rails seat in the jamb, 2 mm clear of its silver facing.
  const left = a + .049, right = b - .049;
  box(m.silver, left, right, head - .059, head + .014, -.052, .282, face);
  box(m.charcoal, left, right, sill - .026, sill + .052, -.061, .262, face);
  box(m.pale, a + .043, b - .043, sill - .043, sill + .024, .252, .284, face);

  // Folded blades slope towards the basin or the street. The back stays
  // open so the slots still read from the stair, behind the clear veil.
  const blade: Face = (x, y, d = 0) => face(x, y - .44 * (d - .039), d);
  for (let i = 0; i < 8; i++) {
    const y = sill + .159 + i * .116;
    box(m.silver, a + .052, b - .052, y, y + .019, .039, .222, blade, 'rails');
    box(m.pale, a + .051, b - .051, y - .101, y - .066, .216, .234, face, 'rails');
  }
}

// The B15 model has a complete atrium, but the river edge was still only a
// flat placeholder. Keep this addition outside the two building wings so it
// can be read from the north-bank approach without covering the glazing.
// Dimensions are working-scale estimates from the built quay photographs.
function quayWorkings({ m }: Site) {
  const left = west.left - 2.2;
  const right = east.right + 2.2;
  const apron = portal + .18;
  const edge = portal + 2.42;

  // A shallow concrete apron, a raised coping and a dark underside leave a
  // narrow shadow line where the quay meets the water.
  box(m.deck, left, right, plaza - .052, plaza + .012, apron, edge, undefined, 'all');
  box(m.stone, left, right, plaza + .012, plaza + .182, edge - .11, edge + .08, undefined, 'all');
  box(m.soffit, left, right, plaza - .11, plaza - .045, apron + .03, edge - .05, undefined, 'rails');

  // The long steel guard has three rails, interrupted only by the gangway.
  // The end posts are intentionally shared with the return rails.
  const rail = (a: number, b: number) => {
    const spans = Math.max(1, Math.ceil((b - a) / 2.45));
    for (let i = 0; i <= spans; i++) {
      const x = a + (b - a) * i / spans;
      m.nickel.strut([x, plaza + .17, edge + .06], [x, plaza + 1.29, edge + .06], .058, 8);
    }
    for (const y of [plaza + .42, plaza + .82, plaza + 1.29]) {
      m.nickel.strut([a, y, edge + .06], [b, y, edge + .06], y === plaza + 1.29 ? .072 : .034, 8);
    }
  };
  const gangwayLeft = axis - 2.16;
  const gangwayRight = axis + 2.16;
  rail(left, gangwayLeft);
  rail(gangwayRight, right);
  // A removable chain closes the two short returns when the gangway is not
  // in use. Its low sag keeps the opening legible from the water.
  for (const x of [gangwayLeft, gangwayRight]) {
    m.steel.chain([[x, plaza + .31, edge + .06], [x + (x < axis ? -.37 : .37), plaza + .51, edge + .06],
      [x + (x < axis ? -.72 : .72), plaza + .31, edge + .06]], .036, 6);
  }

  // The centre opening is a four metre working gangway over the water. A
  // doubled stringer and two low handrails make the bridge read in silhouette
  // while leaving the river-facing sightline open below it.
  const gangwayEnd = edge + 6.72;
  const deckY = plaza + .03;
  box(m.deck, gangwayLeft, gangwayRight, deckY, deckY + .075, edge + .06, gangwayEnd, undefined, 'all');
  for (const x of [gangwayLeft + .12, gangwayRight - .12]) {
    m.steel.strut([x, deckY - .01, edge + .12], [x, deckY - .01, gangwayEnd - .12], .096, 6);
    m.nickel.strut([x, deckY + .09, edge + .14], [x, deckY + .09, gangwayEnd - .14], .041, 6);
    m.nickel.strut([x, deckY + .09, edge + .14], [x, deckY + .98, edge + .14], .055, 8);
    m.nickel.strut([x, deckY + .09, gangwayEnd - .14], [x, deckY + .98, gangwayEnd - .14], .055, 8);
    m.nickel.strut([x, deckY + .98, edge + .14], [x, deckY + .98, gangwayEnd - .14], .041, 6);
  }
  for (let i = 1; i < 15; i++) {
    const z = edge + .16 + i * (gangwayEnd - edge - .32) / 15;
    box(m.steel, gangwayLeft + .16, gangwayRight - .16, deckY + .078, deckY + .101, z - .019, z + .019,
      undefined, 'rails');
  }

  // Four squat cast bollards and paired cleats anchor the work edge. They
  // remain below the rail so the deck is still usable for a hand truck.
  for (const x of [left + 1.18, left + 11.7, right - 11.7, right - 1.18]) {
    m.steel.strut([x, plaza + .18, edge - .01], [x, plaza + .48, edge - .01], .19, 10);
    m.nickel.strut([x, plaza + .48, edge - .01], [x, plaza + .56, edge - .01], .27, 10, .16);
    for (const side of [-1, 1]) {
      const u = x + side * .18;
      m.steel.strut([u, plaza + .19, edge - .18], [u, plaza + .19, edge + .18], .047, 6);
    }
  }

  // A low service warehouse sits at the east end of the apron. The open
  // roller door and the roof vent break up the otherwise empty quay wall.
  const shedLeft = right + .82;
  const shedRight = right + 8.1;
  const shedFront = portal + .56;
  const shedBack = portal + 4.2;
  const shedLo = plaza + .18;
  const shedHi = plaza + 3.06;
  box(m.stone, shedLeft, shedRight, shedLo, shedHi, shedFront, shedBack, undefined, 'all');
  box(m.soffit, shedLeft - .08, shedRight + .08, shedHi - .045, shedHi + .11, shedFront - .12, shedBack + .12, undefined, 'all');
  box(m.charcoal, shedLeft + .62, shedRight - .62, shedLo + .09, shedLo + 2.34, shedFront - .082, shedFront - .03, undefined, 'rails');
  box(m.steel, shedLeft + .63, shedRight - .63, shedLo + 2.34, shedLo + 2.46, shedFront - .1, shedFront - .018, undefined, 'rails');
  for (const x of [shedLeft + .62, shedRight - .62]) {
    m.nickel.strut([x, shedLo + .06, shedFront - .1], [x, shedHi + .03, shedFront - .1], .058, 8);
    m.steel.strut([x, shedLo + .06, shedBack + .08], [x, shedHi + .03, shedBack + .08], .046, 8);
  }
  for (let i = 1; i < 5; i++) {
    const x = shedLeft + (shedRight - shedLeft) * i / 5;
    box(m.steel, x - .025, x + .025, shedHi - .08, shedHi + .03, shedFront + .12, shedBack - .12, undefined, 'rails');
  }

  // Leave a visible void below the pier with three transverse girders. This
  // is the bridge-under reading seen from a low camera, with no collision
  // surface added to the building interior.
  for (const x of [gangwayLeft + .22, axis, gangwayRight - .22]) {
    m.steel.strut([x, -.02, edge + .18], [x, plaza - .04, edge + .18], .12, 6);
    m.steel.strut([x, -.02, gangwayEnd - .18], [x, plaza - .04, gangwayEnd - .18], .12, 6);
  }
  m.steel.strut([gangwayLeft, .05, edge + .2], [gangwayRight, .05, edge + .2], .11, 6);
  m.steel.strut([gangwayLeft, .05, gangwayEnd - .2], [gangwayRight, .05, gangwayEnd - .2], .11, 6);
}

export const shippingDetail: ShanghaiSite = {
  key: 'northShippingVents',
  // Like bundMarinaNorth, the two wings have no individual building way.
  ways: [],
  build(lots, material, font) {
    const site = northSite(lots, material, font);
    const { g, m } = site;
    g.group.name = 'PIL Building atrium vents and skylight';
    m.silver.material.name = 'PIL vent blades and glazing bars';
    m.pale.material.name = 'PIL folded edges and caps';
    m.charcoal.material.name = 'PIL vent channels and gaskets';
    glazingBars(site);
    for (const face of [localFace(axis, portal, 0), localFace(axis, north, Math.PI)]) {
      for (const offset of [-1.5, 1.5]) outlet(site, face, offset * bay);
    }
    quayWorkings(site);
    return site.complete();
  },
};
