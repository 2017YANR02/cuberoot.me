import { drawBrand } from './brand';
import { arc } from './partGeometry';
import { blend, disk, label, type C, type Page } from './press';

// The box and the collector card carry the same red waves and five offset
// outlines. Only the box has the circular edition seal over the artwork.
export function vinFour({ c, w, side, choice }: Page, card = false) {
  const gold = blend(c, ['#ffd88b', '#fffee1', '#9ebaf3', '#ffdb8b', '#dce7ff'], 0, 56, w, 810);
  c.fillStyle = blend(c, ['#140f10', '#292429', '#373132', '#181719'], 0, 32, 0, 1000);
  c.fillRect(0, 0, w, 1000);
  for (const bottom of [false, true]) {
    c.save();
    if (bottom) { c.translate(w, 1000); c.rotate(Math.PI); }
    for (let i = 0; i < 16; i++) {
      c.strokeStyle = ['#d836318c', '#90202890', '#fe464463', '#490b0e'][i % 4];
      c.lineWidth = [12, 21, 4, 2, 7][i % 5];
      c.beginPath();
      c.moveTo(-70, 318 - i * 12);
      c.bezierCurveTo(w * .36, 49 - 13 * i, w * .627, 27 + 9 * i, w + 71, 126 - 7 * i);
      c.stroke();
    }
    c.restore();
  }
  if (side !== 'front') {
    drawBrand(c, choice, w / 2 - 142, 416, 284, 167, '#fff');
    return;
  }
  c.save(); c.transform(1, 0, -.32, 1, 33, 0);
  label(c, 'VIN CUBE', 214, 117, 57, 315, gold, 800);
  c.restore();
  c.save(); c.translate(w * .48, 429);
  for (let i = 4; i >= 0; i--) {
    c.save(); c.translate(i * 7, i * 36); c.rotate(-.348 + i * .224);
    c.fillStyle = '#292729'; c.strokeStyle = gold; c.lineWidth = 3.5;
    c.beginPath(); c.rect(-277, -277, 554, 554); c.fill(); c.stroke();
    if (!i) {
      // The drawing has a continuous fine foil contour around the keyed cuts.
      c.lineWidth = 2.4;
      for (let j = 0; j < 4; j++) {
        c.rotate(arc / 4);
        c.beginPath();
        c.moveTo(-283, -129);
        c.lineTo(-165, -129);
        c.quadraticCurveTo(-129, -129, -129, -171);
        c.lineTo(-129, -277); c.stroke();
        c.beginPath(); c.moveTo(-151, -136);
        c.quadraticCurveTo(-126, -113, -85, -129);
        c.lineTo(-46, -129); c.quadraticCurveTo(-9, -129, 0, -96);
        c.quadraticCurveTo(9, -129, 46, -129); c.lineTo(86, -129);
        c.quadraticCurveTo(127, -113, 151, -136); c.stroke();
        c.beginPath(); c.moveTo(0, -277); c.lineTo(0, -77);
        c.quadraticCurveTo(-70, -77, -77, 0); c.stroke();
      }
      drawBrand(c, choice, 25, -97, 90, 61, '#fff');
    }
    c.restore();
  }
  c.restore();
  if (!card) seal(c, w - 206, 240, choice.edition.id);
  c.beginPath(); c.roundRect(w - 321, 866, 272, 64, 29); c.strokeStyle = gold; c.lineWidth = 3; c.stroke();
  label(c, 'VIN4  V2', w - 186, 898, 43, 206, gold);
}

function seal(c: C, x: number, y: number, id: string) {
  const apex = id === 'apex', surge = id === 'surge';
  const silver = blend(c, ['#b3c4f7', '#eef7f9', '#abc8f8', '#e7e3ec', '#bcbadc'], x - 131, y - 88, x + 120, y + 156);
  const rim = apex ? '#bc1524' : '#222437';
  const face = surge ? silver : rim;
  disk(c, x, y, 176, surge ? silver : rim);
  disk(c, x, y, 141, surge ? rim : silver);
  label(c, id.toUpperCase(), x, y - 14, 68, 236, face, 900);
  label(c, apex ? '旗舰版' : surge ? '进阶版' : '标准版', x, y + 54, 28, 135, face);
  c.save(); c.translate(x, y); c.rotate(-1.34);
  const letters = 'VIN4 V2 ' + id.toUpperCase();
  for (let i = 0; i < 2; i++) {
    c.save();
    for (const letter of letters) {
      label(c, letter, 0, -158, 22, 23, surge ? rim : silver);
      c.rotate(2.82 / letters.length);
    }
    c.restore(); c.rotate(Math.PI);
  }
  c.restore();
}
