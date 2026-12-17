import * as T from 'three';
import { decal, group } from './pack/forms';
import { printing, type Paper } from './pack/print';

export function manualPanels(english: boolean, limited: boolean) {
  const t = (a: string, b: string) => english ? b : a;
  const titles = [
    t('封面', 'Cover'), t('调校组合', 'Tuning options'), t('磁悬浮双调系统', 'GES Pro+'), t('轴距', 'Center travel'),
    t('弹力', 'Tension'), t('还原教程', 'Solving guide'), t('角磁棒', 'Corner magnets'),
    t('开盖器与调试工具', 'Opener and tuning key'), t('调整顺序', 'Adjusting the dials'), t('更换角磁棒', 'Changing the rods'),
  ];
  const notes = [
    t('GAN16 Maglev 调试说明书', 'GAN16 Maglev user manual'),
    t('6 × 12 × 3，共 216 种组合。先记录初始设置，每次只调整一项。', '6 × 12 × 3 gives 216 settings. Note your starting setup and try one change at a time.'),
    t('同轴的两圈可以分别调整。内圈决定中心块活动距离，外圈调节磁环提供的弹力。', 'Set the two rings separately. The inner dial controls travel. The outer dial changes magnetic tension.'),
    t('内圈共 6 档。数小轴距短，结构偏紧。数大轴距长，中心块可移动的空间增大。', 'The six inner settings control travel. Smaller numbers feel tighter. Higher numbers allow more movement.'),
    t('外圈共 12 档。数小弹力轻，数大弹力强。每调一档，转动同一层比较变化。', 'The outer dial has 12 settings. Higher numbers increase tension. Try the same turn after each click.'),
    t('原册中的还原教程入口目前指向 CubeStation 首页。请保留说明书，细小零件妥善收纳。', 'The printed tutorial link now leads to the CubeStation home page. Keep this guide and store small parts safely.'),
    limited ? t('角磁棒分弱、中、强三档。限定配色与强弱的对应关系未核实，请以随盒标识为准。', 'Three strengths. Refer to the enclosed chart for this edition. Its color mapping is unverified.')
      : t('白棒中磁，出厂已装。另附蓝棒弱磁和绿棒强磁，各 8 根。', 'Medium white rods come installed. There are eight spare blue rods for a weak pull and eight green for a strong pull.'),
    t('四爪对准中心盖四角，按下后提起。调试工具的两侧接口都能转动角磁棒。', 'Seat the four claws around the cap. Press and lift. Both side sockets on the key turn a corner rod.'),
    t('对准内圈孔位，顺时针调轴距。换用另一端，顺时针调外圈弹力。按档操作，六面设成一致。', 'Turn the inner ring clockwise. Reverse the key and adjust the outer ring clockwise. Match the six faces click by click.'),
    t('取出角块，用工具将磁棒转 60° 解锁，再用手取出。对齐直边放入新棒，转 60° 锁定。', 'Remove a corner. Unlock its rod with a 60° turn and lift by hand. Match the flats on the new rod, insert and turn 60° to lock.'),
  ];
  return titles.map((title, index) => ({ title, text: notes[index] }));
}

/** A readable adaptation of the two-sided 5 x 2 leaflet, including the three
 * different key interfaces. The original document is linked beside it. */
function paintPanel({ ctx: c, logo }: Paper, i: number, zh: boolean, limited: boolean) {
  const panel = manualPanels(!zh, limited)[i];
  const blue = '#005998', ink = '#192732', muted = '#586675';
  const t = (a: string, b: string) => zh ? a : b;
  c.fillStyle = '#fffef9';
  c.fillRect(0, 0, 1000, 1000);
  c.strokeStyle = '#d9c8af';
  c.lineWidth = 3;
  c.setLineDash([15, 8]);
  c.strokeRect(1, 1, 998, 998);
  c.setLineDash([]);
  const shade = c.createLinearGradient(0, 0, 1000, 0);
  shade.addColorStop(0, '#282b311a');
  shade.addColorStop(.043, '#282b3100');
  shade.addColorStop(.949, '#282b3100');
  shade.addColorStop(1, '#282b3115');
  c.fillStyle = shade;
  c.fillRect(0, 0, 1000, 1000);
  c.lineCap = 'round';
  const label = (text: string, x: number, y: number, size = 48, color = ink, bold = false) => {
    c.fillStyle = color;
    c.font = (bold ? 'bold ' : '') + size + 'px Arial, "PingFang SC", "Heiti SC", "Microsoft YaHei", sans-serif';
    c.textAlign = x === 500 ? 'center' : 'left';
    c.fillText(text, x, y, x === 500 ? 860 : 984 - x);
  };
  function description() {
    c.font = '44px Arial, "PingFang SC", "Heiti SC", "Microsoft YaHei", sans-serif';
    const words = panel.text.split(zh ? '' : ' ');
    let line = '', y = 725;
    for (const word of words) {
      const s = line + (zh || !line ? '' : ' ') + word;
      if (c.measureText(s).width > 850) {
        label(line, 75, y, 44);
        y += 56;
        line = word;
      } else line = s;
    }
    if (line) label(line, 75, y, 44);
  }
  function disc(x: number, y: number, radius: number, fill: string, stroke = ink) {
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    c.lineWidth = 6;
    c.strokeStyle = stroke;
    c.stroke();
  }
  function stroke(x: number, y: number, u: number, v: number, color = blue, w = 9) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function arrow(x: number, y: number, u: number, v: number) {
    const a = Math.atan2(v - y, u - x);
    stroke(x, y, u, v, '#cf462c', 10);
    for (const d of [-.69, .69]) stroke(u, v, u - 28 * Math.cos(a + d), v - 28 * Math.sin(a + d), '#cf462c', 10);
  }
  function dial(outside: boolean) {
    const fill = '#e1eef7';
    disc(500, 395, 210, outside ? fill : '#ffffff');
    disc(500, 395, 143, outside ? '#ffffff' : fill);
    disc(500, 395, 70, '#45515a');
    for (let k = 0; k < 12; k++) {
      c.save();
      c.translate(500, 395);
      c.rotate(k * Math.PI / 6);
      label(String((14 - k) % 12 + 1), -16, -163, 34, outside ? blue : muted, true);
      label(String((12 - k) % 6 + 1), -12, -91, 29, outside ? muted : blue, true);
      c.restore();
    }
    c.lineWidth = 10;
    c.strokeStyle = '#cf462c';
    c.beginPath();
    c.arc(500, 395, outside ? 234 : 100, -1.3, .48);
    c.stroke();
    arrow(outside ? 715 : 591, outside ? 485 : 430, outside ? 702 : 584, outside ? 518 : 458);
  }
  function rod(x: number, color: string) {
    c.fillStyle = color;
    c.strokeStyle = ink;
    c.lineWidth = 5;
    for (const [w, y, h] of [[39, 305, 210], [82, 225, 105], [62, 480, 71]]) {
      c.beginPath();
      c.roundRect(x - w / 2, y, w, h, 11);
      c.fill();
      c.stroke();
    }
    stroke(x - 27, 231, x + 27, 231, '#9da4ac', 12);
  }

  if (i === 0) {
    logo(374, 114, 252, blue, true);
    label('GANCUBE', 500, 486, 63, blue, true);
    label('GAN16 Maglev', 500, 630, 87, blue, true);
    label(t('调试说明书', 'USER MANUAL'), 500, 733, 78, blue, true);
    label(t('网页版导读', 'Web guide'), 500, 912, 35, muted);
  } else {
    label(panel.title, 75, 119, 63, ink, true);
    switch (i) {
      case 1:
        [t('轴距', 'Travel'), t('弹力', 'Tension'), t('角磁力', 'Corner magnets')].forEach((name, j) => {
          stroke(75, 206 + j * 140, 918, 206 + j * 140, '#c1c8cc', 4);
          label(name, 85, 294 + j * 140, 48);
          label(String([6, 12, 3][j]), 846, 294 + j * 140, 51, blue, true);
        });

        break;
      case 2:
        stroke(425, 221, 425, 568, muted, 32);
        [t('变距粒', 'Travel nut'), t('磁环', 'Rings'), t('弹粒', 'Tension nut')].forEach((name, j) => {
          for (const y of j === 1 ? [346, 427] : [j === 0 ? 242 : 538]) {
            c.beginPath();
            c.ellipse(425, y, 185, 48, 0, 0, Math.PI * 2);
            c.fillStyle = j === 1 ? '#8da8bd' : '#d3e6f5';
            c.fill();
            c.strokeStyle = ink;
            c.lineWidth = 5;
            c.stroke();
          }
          label(name, 663, 260 + j * 144, 44, blue, true);
        });

        break;
      case 3: case 4:
        dial(i === 4);


        break;
      case 5:
        logo(411, 217, 178, blue, true);
        label('CubeStation', 500, 558, 63, blue, true);

        break;
      case 6:
        [t('弱', 'Weak'), t('中', 'Medium'), t('强', 'Strong')].forEach((v, n) => {
          rod(222 + n * 271, limited ? '#eeeef2' : ['#42bbe8', '#ffffff', '#4ecf8d'][n]);
          label(v, 177 + n * 258, 614, 42);
        });


        break;
      case 7:
        for (const s of [-1, 1]) {
          stroke(500, 407, 500 + s * 210, 407, ink, 109);
          stroke(500, 407, 500 + s * 204, 407, '#dce9f3', 88);
          arrow(500 + s * 326, 407, 500 + s * 239, 407);
        }
        disc(500, 407, 121, '#d1e5ed');
        disc(500, 407, 76, '#ffffff');
        label(t('弹力', 'Tension'), 500, 229, 44, blue, true);
        label(t('轴距', 'Travel'), 500, 618, 44, blue, true);

        break;
      case 8:
        dial(false);

        break;
      case 9:
        rod(311, '#dce8f3');
        arrow(416, 380, 561, 380);
        label('60°', 597, 419, 105, blue, true);

    }
    description();
    label(String(i + 1).padStart(2, '0'), 883, 952, 32, muted);
  }
}

export function createFoldout(limited: boolean) {
  const print = printing();
  const sheet = new T.Group();
  const sections = Array.from({ length: 10 }, (_, i) => {
    const leaf = group(sheet, 'panel-' + i);
    decal(leaf, print.ink(1, p => paintPanel(p, i, true, limited), 512), 1, 1, 0, .0006, 0);
    decal(leaf, print.ink(1, p => paintPanel(p, (i + 5) % 10, false, limited), 512), 1, 1, 0, -.0006, 0, 'bottom');
    return leaf;
  });

  function fold(f: number, flip: number) {
    // Open the five accordion folds first, then swing the lower row out.
    const a = Math.PI * (1 - T.MathUtils.smoothstep(f, 0, .7));
    const b = Math.PI * (1 - T.MathUtils.smoothstep(f, .61, 1));
    let x = 0, y = 0;
    for (let i = 0; i < 5; i++) {
      const z = i % 2 ? -a : 0;
      const dx = Math.cos(z), dy = Math.sin(z);
      const top = sections[i], bottom = sections[i + 5];
      top.position.set(x + dx / 2 - 2.5, y + dy / 2, -.5);
      top.rotation.z = z;
      bottom.position.set(x + dx / 2 - 2.5 + dy * Math.sin(b) / 2,
        y + dy / 2 - Math.cos(z) * Math.sin(b) / 2 - .002 * Math.cos(z), Math.cos(b) / 2);
      bottom.rotation.set(b, 0, z, 'ZXY');
      top.visible = i === 0 || f > .0001;
      bottom.visible = f > .0001;
      x += dx;
      y += dy - .009 * (1 - f);
    }
    // Always return to the printed front cover, even after reading the back.
    sheet.rotation.x = Math.PI * flip * T.MathUtils.smoothstep(f, .62, 1);
  }
  function dispose() {
    print.dispose();
    sheet.traverse(m => {
      if (!(m instanceof T.Mesh)) return;
      m.geometry.dispose();
      m.material.map?.dispose();
      m.material.dispose();
    });
  }
  return { sheet, fold, dispose };
}
