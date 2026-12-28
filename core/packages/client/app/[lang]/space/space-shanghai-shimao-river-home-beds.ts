import * as THREE from 'three';
import { bedLinen } from './space-bund-regent-interiors-linen';
import { furniture } from './space-bund-regent-interiors-furniture';
import { type Studio, both, ceiling, grille, pi, print, slabTop, switchPlate, trim } from './space-shanghai-shimao-river-home-kit';

function wardrobe(k: Studio, width: number, doors: number) {
  const { m } = k;
  trim(k, m.walnut, 0, 1.321, .279, width, 2.641, .511);
  const leaf = width / doors;
  for (let i = 0; i < doors; i++) {
    const x = leaf * (i + .5) - width / 2;
    trim(k, m.plaster, x, 1.216, .546, leaf - .006, 2.314, .044);
    trim(k, m.silver, x + (i % 2 ? -1 : 1) * (leaf / 2 - .043), 1.091, .584, .008, .276, .024);
  }
  trim(k, m.plaster, 0, 2.526, .284, width + .015, .295, .565);
  grille(k, 0, .565, width - .131, 2.532);
}

function desk(k: Studio, width: number, printAbove = true) {
  const { m, place, rod, disc, turn } = k;
  const { books, teaCup, diningChair } = furniture(k);
  slabTop(k, m.shell, 0, .766, .327, width, .597, .051);
  for (const s of both) {
    trim(k, m.walnut, s * (width / 2 - .088), .359, .314, .079, .716, .496);
    trim(k, m.gold, s * (width / 2 - .088), .024, .314, .081, .041, .5);
  }
  trim(k, m.walnut, 0, .673, .316, width - .266, .088, .545);
  trim(k, m.gold, .092, .68, .596, .086, .016, .018);
  diningChair(.038, .898, pi + .071, m.linen);
  place(-.453,.768,.316,-.116, () => books(0,0,0,2));
  teaCup(.193,.767,.34);
  disc(m.wenge, .463,.78,.183,.081,.026);
  rod(m.gold,[.463,.79,.183],[.463,1.184,.183],.014);
  rod(m.gold,[.463,1.182,.183],[.327,1.221,.321],.016);
  turn(m.aqua, .327,1.097,.321, [[.106,0],[.093,.052],[.056,.108],[.009,.121]],1,12);
  disc(m.glow, .327,1.1,.321,.099,.006);
  if (printAbove) print(k, -.091, 1.682, .007, .781, .819, true);
}

function principal(k: Studio) {
  const { m, place, box, ball, disc } = k;
  const { cushion } = furniture(k);
  place(9.506, 0, 3.107, pi / 2, () => {
    slabTop(k, m.pearl, 0, .012, 1.54, 2.858, 2.789, .011, .264);
    trim(k, m.wenge, 0, .117, 1.153, 1.927, .218, 2.015);
    box(m.grey, 0, .287, 1.164, 2.107, .221, 2.161, .063);
    box(m.silk, 0, .538, 1.122, 2.011, .283, 2.078, .068);
    for (const s of both) {
      box(m.grey, s * .596, .655, .104, 1.183, 1.309, .187, .086);
      box(m.linen, s * .596, .693, .187, 1.069, 1.081, .069, .032);
      const x = s * 1.485;
      trim(k, m.wenge, x,.058,.271,.421,.116,.383);
      box(m.satin, x,.345,.269,.547,.47,.475,.036);
      for (const y of [.227,.451]) trim(k,m.satin,x,y,.515,.513,.218,.021);
      switchPlate(k,x,.822,.005,2);
      // The two irregular glass sconces follow the model apartment photo.
      disc(m.gold,x,1.514,.039,.066,.089);
      for (const [a,b,c] of [[-.036,.009,.063],[.044,.029,.068],[.018,-.041,.059]])
        ball(m.glow,x+a,1.516+b,.115,c,c*1.23,c,8);
      ball(m.wenge,x,.655,.277,.092,.073,.08,10);
      disc(m.gold,x,.726,.277,.046,.018);
    }
    // Take the runner from the sewn quilt itself. Moving the underlying
    // folds can no longer leave a floating straight edge at the sides.
    bedLinen({
      ...k, m: { ...m, duvet: m.grey },
      add(mat, geo, ...args) {
        if (mat === m.grey && geo.index) {
          const pos = geo.attributes.position, indices = geo.index.array;
          const band: number[] = [];
          for (let j = 0; j < indices.length; j += 3) {
            const a = indices[j], b = indices[j+1], c = indices[j+2];
            const z = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c))/3;
            if (z >= 1.472 && z <= 1.966) band.push(a, b, c);
          }
          if (band.length) {
            const cloth = geo.clone().setIndex(band).toNonIndexed();
            const p = cloth.attributes.position, n = cloth.attributes.normal;
            for (let i = 0; i < p.count; i++) {
              const offset = .009 + .0024 * Math.sin(34*p.getX(i) + 12*p.getZ(i));
              p.setXYZ(i, p.getX(i) + offset*n.getX(i), p.getY(i) + offset*n.getY(i),
                p.getZ(i) + offset*n.getZ(i));
            }
            k.add(m.silk, cloth, ...args);
          }
        }
        k.add(mat,geo,...args);
      },
    }, m.linen);
    for (const s of both)
      cushion(m.wenge, .547 * s, .899, .716, .548,.469,.186,-.208,.041 * s,12);
  });
  place(5.23, 0, 2.719, -pi / 2, () => desk(k, 1.685));
  place(8.069, 0, 6.67, pi, () => wardrobe(k, 2.596, 4));
  place(5.222, 0, 4.706, -pi / 2, () => switchPlate(k, 0, 1.132, .018, 2));
}

// Smaller beds use a single continuous quilt with soft, pressed corners.
// The fall is measured from the mattress, so both widths share the cut.
function smallBed(k: Studio, w: number, cooler: boolean) {
  const { m, box, disc, strip } = k;
  const { cushion } = furniture(k);
  const cover = cooler ? m.aqua : m.wenge;
  const half = w / 2, h = .604;
  trim(k, m.wenge, 0, .143, 1.101, w - .09, .258, 1.92);
  box(m.linen, 0,.306,1.104,w+.091,.166,2.113,.039);
  box(m.silk, 0,.482,1.102,w,.232,2.012,.071);
  box(m.linen, 0,.562,.099,w+.238,1.121,.133,.064);
  const blanket = new THREE.PlaneGeometry(1, 1, 20, 15);
  const p = blanket.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = .5 - p.getY(i);
    const a = (half + .391) * u, b = .605 + 1.872 * v;
    const dx = Math.max(0, Math.abs(a) - half), dz = Math.max(0,b - 2.102);
    const d = Math.hypot(dx, dz), r = .09 * Math.tanh(d / .09) / Math.max(d, .0001);
    p.setXYZ(i, a - Math.sign(a) * dx * (1 - r), h + .041 - d * .772 +
      .012 * Math.cos(16 * a + 9 * b) + .015 * Math.sin(19 * b - 4 * a), b - dz * (1 - r));
  }
  blanket.computeVertexNormals();
  k.add(cover, blanket);
  strip(m.silk, 12, (t, back) => [(t-.5) * w, .675+.012*Math.sin(t*19), back ? .646 : .905]);
  for (const s of both) {
    cushion(m.silk, s * w * .237, .814, .334, .49*w, .469, .22, -.316, .042*s, 12);
    cushion(s > 0 ? m.grey : m.pearl, s * w * .231, .781, .524, w*.38, .352,.171,-.253,.123*s, 10);
    const x = s * (half + .413);
    disc(m.wenge, x,.043,.288,.164,.086);
    disc(m.linen, x,.264,.288,.207,.397);
    disc(m.satin, x,.477,.288,.209,.036);
    switchPlate(k, x, .677, .011, 1);
    disc(m.wenge,x,ceiling-.014,.304,.046,.028);
    disc(m.piano,x,1.96,.304,.005,1.384,.005,1,6);
    disc(m.gold,x,1.266,.304,.089,.059,.089,1,12);
    disc(m.glow,x,1.229,.304,.074,.023,.074,1,12);
  }
  print(k,0,1.805,.007,.999,.644,cooler);
}

function rear(k: Studio) {
  const { place, m, disc, ball } = k;
  place(.154, 0, 15.136, -pi/2, () => smallBed(k, 1.659, false));
  place(3.895, 0, 15.022, pi/2, () => wardrobe(k, 2.306, 4));
  place(7.895, 0, 15.678, pi/2, () => smallBed(k, 1.371, true));
  place(6.686, 0, 13.013, 0, () => wardrobe(k, 2.156, 4));
  place(4.046, 0, 15.999, -pi/2, () => desk(k,1.561));
  // The northern loggia stays behind the existing balcony line.
  for (const [x,z,h] of [[.662,18.621,.745],[1.262,18.522,.433]]) {
    disc(m.ochre, x, .125, z, .125, .25, .125, 1.36, 14);
    disc(m.wenge, x,.247,z,.15,.016);
    for (let i=0;i<7;i++) {
      const a = i*2.4, dx = .135*Math.cos(a), dz = .135*Math.sin(a);
      const y = .262 + h * (1-i*.074);
      k.rod(m.leaf,[x,.24,z],[x+dx,y,z+dz],.008,.008,false);
      ball(m.leaf,x+dx,y,z+dz,.06,h*.164,.018,6,.97*Math.sin(a),-.86*Math.cos(a));
    }
  }
  disc(m.wenge, 2.01, .209, 18.48,.117,.413,.117,1.59,12);
  disc(m.shell, 2.01,.437,18.48,.312,.049,.312,1,16);
  furniture(k).teaCup(1.92,.462,18.485);
}

export function bedrooms(k: Studio) {
  principal(k);
  rear(k);
}
