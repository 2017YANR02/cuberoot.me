import { bankKit, bays, landing, relief, signs, type Bank } from './space-bund-taiwan-bank-kit';
import type { Face, Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Jiujiang Road, north pavement, views towards the river and the side door
// https://www.meipian.cn/2wiqhc9g
// The repair record covers the marble stair and header, not the luminaire
// schedule. Use the street photos for the fittings and estimate their sizes
// against the jambs. https://m.thepaper.cn/newsDetail_forward_31964787
function doorLight(b: Bank, wall: Face) {
  const { g, m, box, roundel } = b;
  const y = landing + .83;
  box(wall, 0, y, .009, .234, .097, .034, m.zinc);
  // A folded yoke on the return carries the tilted floodlight clear of the
  // marble surround. The visible back of the housing faces down the street.
  const lamp: Face = (x, v, d = 0) => wall(x, y - .6 * v + .8 * d, .128 - .8 * v - .6 * d);
  box(lamp, 0, 0, 0, .272, .211, .072, m.zinc);
  box(lamp, 0, 0, .038, .258, .198, .014, m.steel);
  box(lamp, 0, 0, .046, .223, .162, .009, m.light);
  for (let i = -3; i <= 3; i++) box(lamp, i * .03, 0, -.04, .013, .153, .019, m.zinc);
  const end: Face = (u, v, d = 0) => wall(d, y + v, .128 - u);
  for (const s of signs) {
    box(wall, s * .144, y, .073, .012, .052, .156, m.zinc);
    box(wall, s * .12, y, .022, .056, .064, .016, m.zinc);
    roundel(end, 0, 0, s * .143, .019, .035, m.steel, 8);
    roundel(end, 0, 0, s * .161, .013, .009, m.zinc, 6);
  }
  // Start inside the tilted housing so the loop stays seated at both ends.
  const cord = [lamp(0, -.014, -.027), wall(-.027, y - .163, .127),
    wall(-.081, y - .226, .073), wall(-.161, y - .233, .047),
    wall(-.211, y - .198, .021), wall(-.222, y - .145, -.009)];
  for (let i = 1; i < cord.length; i++) g.beam(cord[i - 1], cord[i], .014, m.steel, .014, true);
}

// The twelve long inclined lamps are already in entrances(). Their exposed
// triangular cheeks pivot on the 258 mm housings, just above the stone ledge.
function sillBracket({ box, section, roundel, m }: Bank, f: Face) {
  const end: Face = (u, v, d = 0) => f(d, landing + v, -u);
  const cheek: Plan = [[-.215, .012], [-.215, .041], [-.031, .181],
    [.021, .181], [.077, .018], [.077, .012]];
  box(f, 0, landing + .008, .065, .286, .025, .317, m.zinc);
  for (const s of signs) {
    section(end, cheek, s * .139 - .008, .016, m.zinc);
    roundel(end, 0, .155, s * .139, .021, .035, m.steel, 8);
    roundel(end, 0, .155, s * .158, .013, .01, m.zinc, 6);
  }
}

export const taiwanStreet: ShanghaiSite = {
  key: 'taiwanStreet', ways: [], requires: [1196704496],
  build(lots, material, font) {
    const b = bankKit(lots, material, font);
    b.g.group.name = 'Bank of Taiwan Jiujiang Road lighting';
    const entry = relief(b.south, bays[6]);
    // The west return is a block pier. The east return is the last tapered
    // pilaster. Both mounting planes lie outside the full 3.494 m stair.
    doorLight(b, (u, y, d = 0) => entry(-2.3145 + d, y, -.463 - u));
    doorLight(b, (u, y, d = 0) => entry(2.024 - d, y, -.463 + u));
    for (const x of bays.slice(0, -1)) {
      for (const s of signs) sillBracket(b, relief(b.south, x + s * 1.739, -.479));
    }
    return b.group();
  },
};
