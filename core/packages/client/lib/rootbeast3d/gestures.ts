import { b2Angle } from './b2';
import { ease, group, pulse, star, TAU, tube } from './kit';
import type { Rig } from './rig';

export function gestures(id: string, r: Rig): ((t: number) => void) | undefined {
  const { actor, body, left, right, backLeft, backRight, tail } = r;
  const feet = [left, right, backLeft, backRight];
  switch (id) {
    case 'idle':
      return t => {
        const glance = pulse(.08, .23, .45, t) - pulse(.48, .65, .91, t);
        r.lookX = .85 * glance + .6 * (1 - pulse(0, .18, 1, t));
        body.position.y += .047;
        left.rotation.y = b2Angle;
        right.rotation.y = b2Angle;
        r.blush = .83 * pulse(.45, .65, .92, t);
        r.smile += .36 * r.blush;
        r.lookY = .43 * pulse(.17, .29, .44, t);
        // Turn around the vertical axis. Any nod stays on the local X axis
        // so corresponding tiles remain level throughout the turn.
        const yaw = .154 * (pulse(.14, .29, .5, t) - pulse(.54, .7, .96, t));
        body.rotation.set(body.rotation.x, yaw, 0, 'YXZ');
        // The single legible B2 mark perches on the right of the crown.
        tail.position.x = .38;
        tail.rotation.y += .33 * Math.sin(TAU * 2 * t);
        r.lids = Math.max(r.lids, pulse(.38, .396, .414, t));
      };
    case 'hello': {
      const twinkle = star(r.stage, 0xffc549, -1.41, 1.79, .2, .132);
      return t => {
        const hi = pulse(.02, .28, .98, t), wave = Math.sin(3 * TAU * t);
        body.position.x += .09 * hi;
        body.rotation.z = -.12 * hi;
        body.rotation.y = .23 * hi;
        left.position.set(-.46 - (.54 + .1 * wave) * hi, .139 + (.94 + .15 * wave) * hi, .764 + .143 * hi);
        left.rotation.set(-1.15 * hi, .2, hi * (.58 + .51 * wave));
        r.wink = pulse(.25, .35, .5, t);
        r.open = hi * .5;
        r.blush = hi;
        twinkle.scale.setScalar(pulse(.1, .32, .72, t));
        twinkle.rotation.y = TAU * t;
      };
    }
    case 'walk':
      return t => {
        const step = TAU * 2 * t;
        feet.forEach((foot, i) => {
          const beat = step + (i === 1 || i === 2 ? Math.PI : 0);
          foot.position.y += Math.max(0, Math.sin(beat)) * .178;
          foot.position.z -= .206 * Math.cos(beat);
          foot.rotation.x = -.38 * Math.sin(beat);
        });
        actor.rotation.y -= .56 * pulse(0, .34, 1, t);
        body.rotation.y = .49 * pulse(.38, .63, .96, t);
        r.lookX = .89 * pulse(.3, .55, .95, t);
        body.rotation.z = Math.sin(step) * .079;
        body.position.y += Math.abs(Math.sin(step)) * .077;
        tail.rotation.x += Math.sin(step - .65) * .22;
      };
    case 'double-jump':
      r.span = 4.56;
      return t => {
        const flight = ease(.16, .6, t), flip = TAU * flight;
        const hop = Math.max(0, 1 - ((t - .38) / .22) ** 2);
        const cheer = pulse(.62, .77, .99, t);
        actor.rotation.y -= hop * .47;
        actor.rotation.x = flip;
        actor.position.set(0, .93 * (1 - Math.cos(flip)) + 1.05 * hop, -.93 * Math.sin(flip));
        body.position.y -= .16 * (pulse(.02, .127, .19, t) + pulse(.55, .613, .68, t));
        tail.rotation.x -= hop * 1.15;
        for (const [i, foot] of feet.entries()) {
          foot.position.y += hop * .25 + (i < 2 ? .5 * cheer : 0);
          foot.position.z += (i < 2 ? 1 : -1) * (.18 * hop + .17 * cheer);
          foot.rotation.x = -hop - cheer;
        }
        r.lids = pulse(.29, .41, .58, t);
        r.open = .8 * (cheer + hop);
        r.blush = cheer;
      };
    case 'drag':
      r.span = 4.04;
      return t => {
        const hang = pulse(.01, .28, .97, t);
        tail.rotation.z += hang * .45;
        actor.position.y = .43 * hang;
        actor.rotation.z = -.21 * hang + .11 * Math.sin(TAU * 2 * t);
        body.rotation.x -= .21 * hang;
        body.rotation.y += .37 * Math.sin(TAU * t);
        r.lookY = hang;
        r.brow = -hang;
        r.open = hang;
        feet.forEach((foot, i) => {
          const kick = Math.sin(TAU * 3 * t + i * 2);
          foot.position.y += .11 * kick * hang;
          foot.position.z += .15 * Math.cos(TAU * 3 * t + i * 2) * hang;
          foot.rotation.x = hang * (.91 + kick * .6);
        });
      };
    case 'annoyed':
      return t => {
        const anger = pulse(0, .25, .96, t);
        r.smile -= 1.71 * anger;
        r.brow = anger;
        r.lookX = -.87 * anger;
        body.rotation.y -= anger * (.3 + .19 * Math.sin(TAU * t * 3));
        tail.rotation.z += .37 * Math.sin(TAU * t * 4) * anger;
        left.position.y += Math.max(0, Math.sin(TAU * t * 4)) * anger * .21;
        body.position.y -= .11 * anger;
      };
    case 'yawning':
    case 'dozing':
    case 'sleeping':
    case 'waking':
    case 'stretch': {
      const sleep = id === 'sleeping';
      const dreams = group(r.stage, -1.18, 1.32, .47);
      if (sleep) {
        for (const n of [0, 1, 2]) {
          const z = group(dreams, -.191 * n, .194 * n);
          z.scale.setScalar(.75 + .24 * n);
          for (const s of [-1, 1]) tube(z, 0x9aaff1, [[-.07, s * .08, 0], [.07, s * .08, 0]], .019);
          tube(z, 0x9aaff1, [[-.07, -.08, 0], [.07, .08, 0]], .019);
        }
      }
      return t => {
        const tired = sleep ? 1 : id === 'waking' ? 1 - pulse(.05, .57, 1, t)
          : id === 'dozing' ? pulse(.02, .29, .36, t) + pulse(.37, .73, .8, t) : 0;
        const reach = id === 'stretch' || id === 'waking' ? pulse(.02, .52, .97, t) : 0;
        const yawn = id === 'yawning' ? pulse(.09, .48, .87, t) : 0;
        r.lids = Math.max(r.lids, Math.min(1, tired * 1.6 + yawn * 1.6 + .82 * reach));
        r.open = yawn;
        r.smile = .48 - .36 * tired;
        body.rotation.x += .29 * reach - .32 * yawn + (sleep ? .074 : .18) * tired;
        body.position.y -= .178 * tired;
        body.position.z += reach * .15;
        tail.rotation.z -= .67 * tired;
        tail.rotation.x += .36 * reach;
        for (const [i, foot] of feet.entries()) {
          foot.position.z += (i < 2 ? .38 : -.23) * reach - .12 * tired;
          foot.position.x += (i % 2 ? 1 : -1) * (.11 * reach - .12 * tired);
          if (i < 2) foot.rotation.x -= reach * .37;
        }
        left.position.lerp({ x: -.22, y: .88, z: 1.02 }, yawn);
        dreams.position.y = 1.32 + .103 * Math.sin(TAU * t);
      };
    }
    case 'dance':
      return t => {
        const beat = TAU * t * 2, sway = Math.sin(beat);
        actor.rotation.y += .62 * sway;
        actor.position.x = .22 * sway;
        actor.position.y = .17 * Math.abs(sway);
        body.rotation.z = .24 * Math.sin(beat + .46);
        tail.rotation.x += .37 * Math.cos(beat);
        for (const [i, foot] of feet.entries()) {
          const side = i % 2 ? 1 : -1;
          const lift = Math.max(0, side * sway);
          foot.position.x += side * lift * .32;
          foot.position.y += lift * (i < 2 ? .53 : .12);
          foot.position.z += side * .19 * Math.sin(beat + .91);
          foot.rotation.z = side * lift * .7;
        }
        r.open = .51 * Math.abs(sway);
        r.lookX = Math.sin(beat + .62);
        r.blush = .92;
      };
  }
}
