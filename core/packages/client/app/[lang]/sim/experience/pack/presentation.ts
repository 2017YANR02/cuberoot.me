import * as T from 'three';
import { block, mesh, plate, plastic, rectangle } from './forms';
import { printSurface } from './partGeometry';

// A gift tray with two independent sockets. All coordinates are measured
// from the outside of the carton, in units of an assembled puzzle.
export function giftTray(base: T.Group, w: number, d: number, h: number) {
  const x = w * .192, z = -d * .188, angle = -.385;
  const top = h - .114, shelf = top - 1.263, depth = d * .621;
  const tray = new T.Group();
  base.add(tray);
  tray.position.z = z;
  const foam = plastic(0x183067, .83);
  const rim = rectangle(w - .082, depth, .041);
  for (const sign of [-1, 1]) {
    const left = sign < 0;
    const side = left ? 1.322 : 1.117;
    const points = rectangle(side, side, left ? .157 : .048).getPoints(6).reverse();
    const hole = new T.Path(points.map(p => p.rotateAround(new T.Vector2(), left ? 0 : angle).add(new T.Vector2(x * sign, 0))));
    hole.closePath();
    rim.holes.push(hole);
  }
  // Rest each item just below the clear film, without scaling the puzzle up
  // to fill the display. The two recesses have different depths.
  block(tray, foam, w - .08, shelf - .022, depth, 0, (shelf + .022) / 2, 0);
  block(tray, foam, 1.048, .162, 1.048, x, shelf + .081, 0, .022).rotation.y = angle;
  plate(tray, foam, rim, top - shelf, (shelf + top) / 2, .009);
  const print = printSurface(1120, 650, c => {
    c.fillStyle = '#416cc0';
    c.fillRect(0, 0, 1120, 650);
    const shade = c.createLinearGradient(43, 146, 1113, 582);
    shade.addColorStop(0, '#18377b'); shade.addColorStop(.46, '#478ee4'); shade.addColorStop(1, '#86c8ff');
    c.fillStyle = shade;
    c.fillRect(0, 0, 1120, 650);
    c.lineWidth = 1.7;
    c.strokeStyle = '#c0ddff78';
    for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) {
      const cx = 126 * i - 64, cy = j * 145 - (i % 2) * 72;
      c.beginPath();
      for (let a = 0; a < 6; a++)
        c.lineTo(cx + 84 * Math.cos(Math.PI * a / 3), cy + 84 * Math.sin(Math.PI * a / 3));
      c.closePath(); c.stroke();
    }
    c.fillStyle = '#daedff';
    for (let j = 0; j < 25; j++) c.fillRect(101, 120 + 17 * j, j % 5 ? 11 : 22, 2);
  });
  const panel = new T.ShapeGeometry(rim, 14);
  const p = panel.getAttribute('position'), uv = panel.getAttribute('uv');
  for (let j = 0; j < p.count; j++) uv.setXY(j, p.getX(j) / w + .5, p.getY(j) / depth + .5);
  panel.rotateX(-Math.PI / 2);
  mesh(tray, panel, print, 0, top + .002, 0).castShadow = false;
  const front = d * .5 - .076;
  const edge = z + depth * .5;
  const accessoryZ = (edge + front) / 2, accessoryDepth = front - edge - .024;
  function support(center: number, width: number, floor: number, level: number) {
    const height = level - floor;
    if (height > .005) block(base, foam, width - .008, height, accessoryDepth,
      center, floor + height / 2, accessoryZ, Math.min(.009, height * .3));
  }
  return { x, z, angle, shelf, puzzleY: shelf + .662, accessoryZ, accessoryDepth, support };
}

export function displayWindow(hole: T.Path, w: number, d: number) {
  // Bevelled ends, with shallow notches above and below the charger.
  const path = [[.089, .144], [.116, .115], [.234, .115], [.259, .137], [.744, .137], [.768, .115], [.886, .115],
    [.912, .146], [.912, .481], [.888, .51], [.767, .51], [.741, .488], [.259, .488], [.238, .51], [.116, .51], [.089, .48]];
  hole.setFromPoints(path.map(([x, y]) => new T.Vector2(w * (x - .5), d * (.5 - y))));
}
