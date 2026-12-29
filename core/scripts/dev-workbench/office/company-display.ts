import * as THREE from 'three';
import type { Member } from './contract.ts';
import { called, seatCode, states, tr } from './local.ts';
import { deskStyles } from './workstation.ts';
import type { CompanyDesk } from './company-geometry.ts';

function keyboard(parent: THREE.Group, split: boolean, trim: THREE.MeshStandardMaterial) {
  const keys = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0xe5e6df }),
    82
  );
  const transform = new THREE.Matrix4();
  let count = 0;
  for (const s of [-1, 1]) {
    const half = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.009, 0.111), trim);
    const offset = split ? 0.119 : 0.073;
    half.position.set(offset * s, 0.754, -0.375);
    parent.add(half);
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 7; col++) {
        if (row === 4 && (col < 2 || col === 3 || col === 4)) continue;
        const w = row === 4 && col === 2 ? 0.094 : 0.016;
        transform.makeScale(w, 0.004, 0.015);
        transform.setPosition(s * (offset + (col - 3) * 0.0193), 0.76, -0.375 + (row - 2) * 0.0206);
        keys.setMatrixAt(count++, transform);
      }
    }
  }
  keys.count = count;
  parent.add(keys);
}

function clip(c: CanvasRenderingContext2D, text: string, w: number) {
  if (c.measureText(text).width <= w) return text;
  let value = '';
  for (const char of text) {
    if (c.measureText(value + char + '…').width > w) break;
    value += char;
  }
  return value + '…';
}

// CanvasTexture displays only the local roster and server-verified project images.
// Never show the previous occupant's thumbnail while the next one is loading.
export function makeDisplay(d: CompanyDesk) {
  const object = new THREE.Group();
  const monitor = new THREE.Group();
  object.add(monitor);
  monitor.position.set(d.screen.x, d.screenHeight, d.screen.y);
  monitor.rotation.y = d.screenYaw;
  const native = d.index === 0 || d.index === 3;
  const [w, h] = d.index === 0 ? [0.601, 0.336] : d.index === 3 ? [0.684, 0.362] : [0.532, 0.303];
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 406;
  const c = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  );
  panel.position.z = native ? 0.007 : 0.001;
  monitor.add(panel);
  const trim = new THREE.MeshStandardMaterial({ color: 0x344446, roughness: 0.46, metalness: 0.32 });
  if (!native) {
    const shell = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.023, h + 0.028, 0.026),
      new THREE.MeshStandardMaterial({ color: 0x263036, roughness: 0.44 })
    );
    shell.position.set(0, -0.004, -0.014);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.287, 0.046), trim);
    back.position.set(0, -0.177, -0.049);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.216, 0.012, 0.131), trim);
    foot.position.set(0, -0.319, -0.057);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.018, 0.01, 0.028), trim);
    lip.position.set(0, -h / 2 - 0.01, -0.013);
    monitor.add(shell, back, foot, lip);
  }
  if (d.index !== 0 && d.index !== 7) {
    const base = new THREE.Group();
    base.position.set(d.seat.x, 0, d.seat.y);
    base.rotation.y = d.yaw;
    keyboard(base, d.index === 5, trim);
    object.add(base);
  }

  let owner: Member | undefined;
  let key = '',
    image: HTMLImageElement | undefined;
  function paint() {
    const m = owner;
    c.fillStyle = '#102627';
    c.fillRect(0, 0, 720, 406);
    c.fillStyle = '#20423e';
    c.fillRect(0, 0, 720, 64);
    c.fillStyle = '#f2fcf0';
    c.font = '600 28px system-ui';
    c.fillText('406  /  ' + (m?.badge ? seatCode(m.badge.slot) : String(d.index + 1).padStart(2, '0')), 28, 43);
    c.textAlign = 'right';
    c.fillStyle =
      m?.state === 'active'
        ? '#8af4bb'
        : m?.state === 'waiting'
          ? '#ffc166'
          : m?.state === 'failed'
            ? '#ffa694'
            : '#b6cdc8';
    c.fillText(m ? states[m.state] : tr({ zh: '空位', en: 'Vacant' }), 696, 43);
    c.textAlign = 'left';
    if (m) {
      const span = image ? 295 : 660;
      c.font = 'bold 39px system-ui';
      c.fillStyle = '#f3eee1';
      c.fillText(clip(c, called(m), span), 29, 127);
      if (image) {
        const ratio = Math.min(340 / image.naturalWidth, 287 / image.naturalHeight);
        const a = image.naturalWidth * ratio,
          b = image.naturalHeight * ratio;
        c.drawImage(image, 520 - a / 2, 233 - b / 2, a, b);
      }
      c.fillStyle = '#a5e2d2';
      c.font = '25px system-ui';
      const copy = (m.summary || m.name).replace(/\s+/g, ' ');
      let rest = copy;
      for (let i = 0; i < 4 && rest; i++) {
        const text = clip(c, rest, span);
        const more = text !== rest;
        const line = more && i < 3 ? text.slice(0, -1) : text;
        c.fillText(line, 29, 183 + i * 38);
        rest = more ? rest.slice(line.length) : '';
      }
      c.fillStyle = '#f4d691';
      c.font = '23px monospace';
      c.fillText(clip(c, m.recentFiles?.[0]?.split('/').pop() || m.model || '', span), 29, 367);
    }
    texture.needsUpdate = true;
  }
  function update(m: Member | undefined, picture: HTMLImageElement | undefined) {
    const next = JSON.stringify([
      m?.id,
      m?.badge?.revision,
      m?.state,
      m?.roomName,
      m?.name,
      m?.summary,
      m?.model,
      m?.recentFiles?.[0],
      m?.screen,
    ]);
    if (key === next && picture === image) return;
    key = next;
    owner = m;
    image = picture;
    trim.color.set(deskStyles[m?.badge?.desk ?? d.index].trim);
    paint();
  }
  return {
    object,
    update,
    dispose() {
      image = undefined;
      trim.dispose();
    },
  };
}
