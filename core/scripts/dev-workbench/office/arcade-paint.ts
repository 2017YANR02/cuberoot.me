import { drawGun, muzzle } from './arcade-weapons.ts';
import { box, circle, light, line, type Pen } from './drawing.ts';
import type { Snapshot } from './arcade.ts';
import type { Point } from './navigation.ts';
import { tr } from './local.ts';

const tau = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const tween = (p: Point, q: Point, t: number) => ({ x: mix(p.x, q.x, t), y: mix(p.y, q.y, t) });
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const brass = '#ffb43c',
  cyan = '#55f9ff',
  ink = '#142232',
  snow = '#fffdf1';
function trace(c: Pen, a: Point, b: Point, color: string, width: number) {
  line(c, a.x, a.y, b.x, b.y, color, width);
}
function caption(c: Pen, p: Point, s: string, color: string, n: number) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(-0.09);
  c.font = 'italic 900 ' + n + 'px system-ui';
  c.lineJoin = 'round';
  c.textAlign = 'center';
  c.lineWidth = 5;
  c.strokeStyle = ink;
  c.strokeText(s, 0, 2);
  c.fillStyle = color;
  c.fillText(s, 0, 0);
  c.restore();
}
function ring(c: Pen, p: Point, r: number, tint: string, spin: number) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(spin);
  c.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    for (const [width, col] of [
      [5, ink],
      [2.4, tint],
    ] as const) {
      c.beginPath();
      c.arc(0, 0, r, 0.21, 1.28);
      c.lineWidth = width;
      c.strokeStyle = col;
      c.stroke();
    }
  }
  c.restore();
}
function muzzleFor(s: Snapshot, w: number, h: number) {
  const { gun, field, aim } = s;
  const scale = Math.min(1, w / 920, h / 670);
  const start = { x: w * 0.73 - 102 * scale, y: h - 237 * scale };
  const barrel = gun ? muzzle[gun] : { x: 0, y: 0 };
  const angle = Math.atan2(aim.y - field.origin.y, aim.x - field.origin.x);
  const k = Math.max(0.65, Math.min(field.scale, 1.5));
  const position = field.first
    ? { x: start.x + barrel.x * scale, y: start.y + barrel.y * scale }
    : { x: field.origin.x + 54 * k * Math.cos(angle), y: field.origin.y + 54 * k * Math.sin(angle) };
  return { position, angle, k, scale, start };
}
export function paintArcade(c: Pen, w: number, h: number, s: Snapshot) {
  c.save();
  const { now, field, down, reduce, aim, pointed, gun } = s;
  const pulse = reduce ? 0 : Math.sin(now * 0.007);
  const tint = gun === 'laser' ? cyan : brass;
  for (const t of field.targets) {
    const p = t.point;
    if (t.member.id === s.gift) {
      c.save();
      c.translate(p.x + t.radius * 0.68, p.y - 18 - pulse * 3);
      circle(c, 0, 0, 16, '#2b211ee6', '#ffde91', 1.6);
      circle(c, 7, 0, 4, 'transparent', snow, 2);
      box(c, -8, -3, 15, 10, snow, 4);
      box(c, -7, -4, 13, 3, '#cf8441', 1);
      for (let i = -3; i < 5; i += 4) line(c, i, -6, i + pulse, -10, snow, 1.6);
      c.restore();
    }
    const hit = down.get(t.member.id);
    if (!hit) continue;
    const age = (now - hit.at) / 1000;
    if (age > 2 && age < 3.9) {
      const pct = clamp((age - 2) / 1.85);
      const center = { x: p.x, y: p.y + Math.min(40, t.radius * 0.8) };
      c.beginPath();
      c.arc(center.x, center.y, 11, -Math.PI / 2, -Math.PI / 2 + tau * pct);
      c.lineWidth = 3;
      c.strokeStyle = '#ffcf6d';
      circle(c, center.x, center.y, 10.5, ink);
      c.beginPath();
      c.arc(center.x, center.y, 11, -Math.PI / 2, -Math.PI / 2 + tau * pct);
      c.stroke();
      c.textAlign = 'center';
      c.font = 'bold 12px ui-monospace';
      c.fillStyle = snow;
      c.fillText(String(Math.ceil(4.5 - age)), center.x, center.y + 4);
    }
    if (field.cafe && !reduce && age > 3.2 && age < 4.33) {
      const f = clamp((age - 3.2) / 1.08);
      const flight = (t: number) => {
        const a = tween(field.cafe!, p, t);
        a.y -= Math.sin(t * Math.PI) * Math.min(110, h * 0.17);
        return a;
      };
      for (let k = 0; k < 13; k++) {
        const q = flight(Math.max(0, f - k * 0.013));
        circle(c, q.x, q.y, 4.8 - k * 0.34, k > 4 ? '#ffa83293' : '#fff1b2');
      }
      const q = flight(f);
      light(c, q.x, q.y, 22, 22, '#ffdd4899');
      line(c, q.x - 6, q.y, q.x + 6, q.y, snow, 4);
      line(c, q.x, q.y - 6, q.x, q.y + 6, snow, 4);
    }
  }
  if (!gun) {
    c.restore();
    return;
  }
  const { position, angle, k, scale, start } = muzzleFor(s, w, h);
  const recoil = reduce ? 0 : s.kick;
  if (!field.first) {
    c.save();
    c.translate(field.origin.x, field.origin.y);
    c.rotate(angle);
    c.scale(k, k);
    c.translate(14, 0);
    drawGun(c, gun, 'top', now / 1000, recoil, s.loading);
    c.restore();
    if (s.blink) ring(c, field.origin, k * 31, '#83ffc3', now * 0.0008);
  }
  if (pointed && !down.has(pointed.member.id))
    ring(c, pointed.point, Math.max(21, Math.min(62, pointed.radius * 0.79)) + 2 * pulse, tint, 0.33 + now * 0.0008);
  for (const b of s.bolts) {
    const f = (now - b.at) / 1420;
    const q = tween(b.from, b.to, clamp((f - 0.31) / 0.69));
    const red = '#ff537c';
    ring(c, b.to, 15 + 11 * (1 - f), red, now * 0.002);
    if (f < 0.31) {
      c.setLineDash([6, 7]);
      trace(c, b.from, b.to, '#ff395bcc', 2);
      c.setLineDash([]);
      light(c, b.from.x, b.from.y, 40, 40, '#ff3a67cb');
      caption(c, { x: b.from.x, y: b.from.y - 23 }, '!', snow, 31);
    } else {
      const a = tween(b.from, b.to, clamp((f - 0.41) / 0.69));
      trace(c, a, q, '#ec004fc4', 9);
      trace(c, a, q, '#ffccdf', 3);
      light(c, q.x, q.y, 26, 26, '#ff2355e8');
      circle(c, q.x, q.y, 6, snow, red, 2);
    }
  }
  for (const shot of s.shots) {
    const p = shot.to;
    const until = now - shot.until;
    const laser = shot.gun === 'laser';
    const start = field.first
      ? position
      : tween(shot.from, p, Math.min(0.8, (47 * k) / Math.max(1, Math.hypot(p.x - shot.from.x, p.y - shot.from.y))));
    if (laser && until < 270) {
      c.save();
      c.globalAlpha = clamp(1 - until / 270);
      trace(c, start, p, '#5127fb74', 19);
      trace(c, start, p, '#00f9ffb3', 10);
      trace(c, start, p, snow, 3);
      if (!reduce)
        for (let j = 1; j < 12; j++) {
          const q = tween(start, p, j / 12);
          q.y += Math.sin(now * 0.05 + j * 2) * 5;
          circle(c, q.x, q.y, 2.2, cyan);
        }
      c.restore();
    }
    if (!laser && until < 120) {
      c.save();
      c.globalAlpha = clamp(1 - until / 120);
      const f = clamp((now - shot.at) / Math.max(1, shot.until - shot.at));
      const a = tween(start, p, f),
        back = tween(start, a, 0.86);
      trace(c, start, a, '#ffcb5c80', 3);
      trace(c, a, back, '#ef932f', 6);
      trace(c, a, back, '#fff8b0', 3);
      light(c, a.x, a.y, 21, 21, '#ffc443b0');
      circle(c, a.x, a.y, 3.2, snow);
      c.restore();
    }
    if (!reduce && !laser && now - shot.at < 530) {
      const f = (now - shot.at) / 530;
      c.save();
      c.globalAlpha = 1 - f * f;
      c.translate(start.x + (field.first ? 128 : 0) + 62 * f, start.y + (field.first ? 50 : 0) - 100 * f + 181 * f * f);
      c.rotate(f * 13);
      box(c, -6, -3, 12, 6, '#d8883a', 1, ink, 1);
      line(c, -5, -1, 5, -1, '#ffef9b', 1.8);
      c.restore();
    }
    if (until < 0) continue;
    const u = clamp(until / 510);
    const colour = laser ? cyan : '#ffcf63';
    if (!reduce && until < 510) {
      c.save();
      c.globalAlpha = 1 - u;
      light(c, p.x, p.y, 50, 50, laser ? '#39feffb8' : '#ffb123ca');
      circle(c, p.x, p.y, 5 + 40 * u, 'transparent', colour, 3 * (1 - u));
      for (let i = 0; i < (shot.victim ? 19 : 7); i++) {
        const angle = i * 2.3999 + shot.at;
        const x = Math.sin(angle),
          y = Math.cos(angle),
          d = 10 + Math.sqrt(u) * (25 + 20 * (i % 3));
        line(
          c,
          p.x + x * d,
          p.y + y * d + 34 * u * u,
          p.x + x * (d + 12 * (1 - u)),
          p.y + y * (d + 12 * (1 - u)) + 34 * u * u,
          i % 3 ? colour : snow,
          3
        );
      }
      c.restore();
    }
    if (shot.victim) {
      const score = shot.correct ? 100 + Math.min(9, shot.combo - 1) * 25 : 0;
      c.save();
      c.globalAlpha = clamp((850 - until) / 260);
      const msg = shot.correct
        ? (shot.combo > 1 ? '×' + shot.combo + '  ' : '') + '+' + score
        : tr({ zh: '认错啦', en: 'Wrong desk' });
      caption(
        c,
        { x: p.x, y: Math.max(40, p.y - 28 - 27 * (reduce ? 1 : u)) },
        msg,
        shot.correct ? colour : '#ff9a91',
        20
      );
      c.restore();
    }
  }
  if (field.first) {
    c.save();
    c.translate(start.x, start.y);
    c.scale(scale, scale);
    drawGun(c, gun, 'fps', now / 1000, recoil, s.loading);
    c.restore();
  }
  if (recoil > 0.38) {
    light(c, position.x, position.y, 50 * recoil, 50 * recoil, gun === 'pistol' ? '#ff9d40da' : '#33ffffcf');
    circle(c, position.x, position.y, 7 * recoil, snow);
    for (let i = 0; i < 7; i++)
      line(
        c,
        position.x,
        position.y,
        position.x + Math.cos(i * 0.898) * 22 * recoil,
        position.y + Math.sin(i * 0.898) * 22 * recoil,
        tint,
        3
      );
  }
  if (s.damaged < 370) {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.58);
    g.addColorStop(0.48, '#ff163c00');
    g.addColorStop(1, '#ff163cb3');
    c.globalAlpha = 1 - s.damaged / 370;
    box(c, 0, 0, w, h, g);
    c.globalAlpha = 1;
  }
  c.translate(aim.x, aim.y);
  circle(c, 0, 0, 2.2, snow, ink, 1);
  for (let j = 0; j < 4; j++) {
    c.rotate(Math.PI / 2);
    const inset = 6 + recoil * 6;
    line(c, inset, 0, inset + 7, 0, ink, 4);
    line(c, inset, 0, inset + 7, 0, pointed ? tint : snow, 2);
  }
  c.restore();
}
