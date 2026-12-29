import { drawVisitor, drawWorker } from './people.ts';
import { drawScreen } from './workstation.ts';
import { drawCafeMachine } from './coffee-plan.ts';
import { drawRestPose, type RestPose } from './lounge-paint.ts';
import { inLounge, isLoungeAction, loungeCenter, nearbyFurniture, places, type LoungeAction } from './lounge.ts';
import { drawKnockout } from './knockout.ts';
import type { OfficeGame, Field } from './arcade.ts';
import { createFoley } from './foley.ts';
import { drawBonk, bonkDuration, bonkImpact } from './bonk.ts';
import { drawInterior, drawLeaf } from './interior.ts';
import {
  bounds,
  obstacles,
  entry,
  width,
  height,
  desks,
  visit,
  board,
  boardStand,
  coffeeBar,
  doors,
  occupant,
  lookOf,
  type Floor,
  type Desk,
} from './layout.ts';
import { createNavigation, type Point } from './navigation.ts';
import { circle, light } from './drawing.ts';

type Destination = Desk | 'board' | 'coffee';
export type Target = Destination | 'lounge' | LoungeAction;
export type WalkState = {
  near?: Target;
  goal?: Target;
  zoom: number;
  sound: boolean;
  chase?: boolean;
  bonking?: Desk;
  lounge?: boolean;
  resting?: RestPose;
};
const actions: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
};
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const nav = createNavigation(bounds, obstacles, 14);

function interaction(point: Point): Target | undefined {
  const { x, y } = point;
  if (y < 435) return desks.find((d) => Math.abs(x - d.x) < 94 && Math.abs(y - d.y + 4) < 81);
  if (x >= coffeeBar.x - 12 && x <= coffeeBar.x + coffeeBar.w + 12 && y > coffeeBar.y - 58) return 'coffee';
  if (x < 440 && y > 570 && Math.abs(x - board.x) < 178 && Math.abs(y - board.y) < 105) return 'board';
  return nearbyFurniture(point);
}

function layer(el: HTMLCanvasElement, w: number, h: number, dpi: number) {
  el.width = Math.round(w * dpi);
  el.height = Math.round(h * dpi);
  const ctx = el.getContext('2d')!;
  ctx.setTransform(dpi, 0, 0, dpi, 0, 0);
  return ctx;
}

export function createWalker(
  container: HTMLElement,
  sheet: HTMLElement,
  update: (s: WalkState) => void,
  inspect: (goal: Destination) => void,
  game: OfficeGame
) {
  const abort = new AbortController();
  const audio = createFoley(abort.signal);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const night = matchMedia('(prefers-color-scheme: dark)');
  const density = Math.min(3, Math.max(2, devicePixelRatio));
  const base = layer(sheet.querySelector('canvas.base')!, width, height, density);
  let furniture = '';
  let styles: number[] = [];
  const staff = layer(sheet.querySelector('canvas.staff')!, width, height, density);
  const leaves = Array.from(sheet.querySelectorAll<HTMLCanvasElement>('canvas.threshold'), (el, i) => {
    const ctx = layer(el, 112, 112, density);
    const door = doors[i];
    ctx.translate(-el.offsetLeft, -el.offsetTop);
    return { ctx, door, open: false, progress: 0 };
  });
  const visitor = sheet.querySelector<HTMLElement>('.visitor')!;
  const person = layer(visitor.querySelector('canvas')!, 192, 144, density);
  const trail = sheet.querySelector<SVGPolylineElement>('polyline')!;
  const finish = sheet.querySelector<SVGCircleElement>('circle')!;
  const prints = sheet.querySelectorAll<HTMLElement>('.sole');
  let step = 0,
    chase = false;
  const pressed = new Set<string>();
  let floor: Floor = [],
    frozen = false,
    disposed = false;
  let position = { ...entry },
    heading = 0,
    stride = 0;
  let sprint = false,
    gait = 0;
  let bonk: { desk: Desk; id: string; started: number; side: number; hit: boolean } | undefined;
  let route: Point[] = [],
    target: Target | undefined,
    near: Target | undefined;
  let expected: string | undefined;
  let rest: { pose: RestPose; amount: number; seconds: number; leaving: boolean } | undefined;
  let manualView = false;
  let cameraMotion: Animation | undefined;
  let previousView: { zoom: number; ox: number; oy: number; vw: number; vh: number } | undefined;
  const firstFrame = new Set<string>();
  let k = 1,
    zoom = 1,
    fit = 1,
    ox = 0,
    oy = 0,
    vw = 0,
    vh = 0;
  let pointer: { id: number; x: number; y: number; ox: number; oy: number; dragging: boolean } | undefined;
  let raf = 0,
    timeout = 0,
    last = 0,
    lastStaff = 0;
  function notify() {
    update({
      near,
      goal: target,
      zoom: Math.round(zoom * 100),
      sound: audio.enabled,
      chase,
      bonking: bonk?.desk,
      lounge: inLounge(position),
      resting: rest?.pose,
    });
  }
  function pan(x: number) {
    return clamp(((x * k + ox) / Math.max(vw, 1) - 0.5) * 0.95, -0.62, 0.62);
  }
  function swingDoors(dt: number, reset = false, velocityY = 0) {
    let moving = false;
    for (const leaf of leaves) {
      const { ctx, door } = leaf;
      const { x, y, dx, dy, length } = door;
      // A walk along the corridor should not trip the whole row of doors.
      // Open in anticipation of a crossing and hold until clear of the swing.
      const across = Math.abs(position.x - x - (dx * length) / 2);
      const depth = (position.y - y) * dy;
      const approaching = depth < 0 && depth + velocityY * dy * 0.19 >= -22;
      const entering = across < length / 2 + 26 && depth < length + 32 && (depth > -33 || approaching);
      const open = entering || (leaf.open && !reset && across < 104 && depth > -93 && depth < length + 54);
      if (open !== leaf.open && !reset && !reduced.matches) audio.play(open ? 'open' : 'close', pan(x));
      leaf.open = open;
      const end = Number(open);
      if (!reset && leaf.progress === end) continue;
      leaf.progress = reduced.matches || reset ? end : clamp(leaf.progress + dt * (open ? 5.5 : -3.2), 0, 1);
      moving ||= leaf.progress !== end;
      ctx.clearRect(x - (dx < 0 ? 96 : 16), y - (dy < 0 ? 96 : 16), 112, 112);
      const t = leaf.progress;
      drawLeaf(ctx, door, t * t * (3 - 2 * t), night.matches);
    }
    return moving;
  }
  function toggleSound() {
    audio.toggle();
    notify();
  }
  function tapDesk(id?: string) {
    if (frozen || bonk || typeof near !== 'object') return;
    const member = occupant(floor, near);
    if (!member || (id && member.id !== id)) return;
    cancelTravel();
    bonk = { desk: near, id: member.id, started: performance.now(), side: position.x < near.x ? -1 : 1, hit: false };
    notify();
    wake();
  }
  function project(): Field {
    const screen = (p: Point) => ({ x: p.x * k + ox, y: p.y * k + oy });
    return {
      origin: screen(position),
      feet: { x: position.x / 84, y: position.y / 84 },
      first: false,
      scale: k,
      cafe: screen({ x: coffeeBar.x + 34, y: coffeeBar.y + 28 }),
      targets: desks.flatMap((d) => {
        const member = occupant(floor, d);
        const point = screen(d);
        if (!member || point.x < 0 || point.y < 0 || point.x >= vw || point.y >= vh) return [];
        return [
          {
            member,
            point,
            radius: k * 45,
            label: screen({ x: d.x, y: d.y + 50 }),
            direction: { x: d.x - position.x, y: d.y - position.y },
          },
        ];
      }),
    };
  }
  function transform() {
    const w = width * k,
      h = height * k;
    ox = w <= vw ? (vw - w) / 2 : clamp(ox, vw - w - 12, 12);
    oy = h <= vh ? (vh - h) / 2 : clamp(oy, vh - h - 12, 12);
    sheet.style.transform = 'translate(' + ox + 'px,' + oy + 'px) scale(' + k + ')';
    sheet.style.setProperty('--readable', String(clamp(0.85 / k, 1, 1.52)));
  }
  function center() {
    const focus = rest && !rest.leaving ? places[rest.pose].center : position;
    ox = vw / 2 - focus.x * k;
    oy = vh / 2 - focus.y * k;
    transform();
  }
  function animateView(from: string, duration: number) {
    // If someone stands up mid-zoom, reverse from the frame they actually see.
    if (cameraMotion?.playState === 'running') from = getComputedStyle(sheet).transform;
    cameraMotion?.cancel();
    if (!reduced.matches && !game.armed && from !== sheet.style.transform)
      cameraMotion = sheet.animate([{ transform: from }, { transform: sheet.style.transform }], {
        duration,
        easing: 'cubic-bezier(.2,.7,.3,1)',
      });
  }
  function closeUpScale() {
    return Math.min(2.25, (vw - 32) / 212, (vh - 24) / 156);
  }
  function focusRest() {
    if (manualView || chase || reduced.matches || game.armed || previousView) return;
    const next = closeUpScale();
    if (next <= k) return;
    previousView = { zoom, ox, oy, vw, vh };
    const from = sheet.style.transform;
    k = next;
    zoom = k / fit;
    center();
    animateView(from, 440);
  }
  function restoreView() {
    if (!previousView) return;
    const from = sheet.style.transform;
    zoom = previousView.zoom;
    k = zoom * fit;
    if (vw === previousView.vw && vh === previousView.vh) {
      ox = previousView.ox;
      oy = previousView.oy;
      transform();
    } else center();
    previousView = undefined;
    animateView(from, 300);
  }
  function takeCamera() {
    manualView = true;
    previousView = undefined;
    cameraMotion?.cancel();
  }
  function toggleCamera() {
    takeCamera();
    const from = sheet.style.transform;
    chase = !chase;
    zoom = chase ? Math.max(1.75, 1.52 / fit) : 1;
    k = fit * zoom;
    center();
    animateView(from, 235);
    notify();
  }
  function follow() {
    if (chase) return center();
    const marginX = Math.min(165, vw * 0.25),
      marginY = Math.min(155, vh * 0.28);
    const px = position.x * k + ox,
      py = position.y * k + oy;
    ox += clamp(px, marginX, vw - marginX) - px;
    oy += clamp(py, marginY, vh - marginY) - py;
    transform();
  }
  function magnify(next: number, anchor?: Point, automatic = false) {
    if (!automatic) takeCamera();
    chase = false;
    const focus = anchor ?? { x: position.x * k + ox, y: position.y * k + oy };
    next = clamp(next, 1, Math.max(2.6, 2.5 / fit));
    const ratio = (next * fit) / k;
    ox = focus.x - (focus.x - ox) * ratio;
    oy = focus.y - (focus.y - oy) * ratio;
    zoom = next;
    k = next * fit;
    transform();
    notify();
  }
  function resize() {
    vw = container.clientWidth;
    vh = container.clientHeight;
    if (!vw || !vh) return;
    fit = Math.min((vw - (vw > 840 ? 36 : 8)) / width, (vh - 8) / height);
    if (!sheet.style.transform && vw < 490 && fit < 0.36) zoom = 0.65 / fit;
    if (chase) zoom = Math.max(1.75, 1.52 / fit);
    else if (previousView) zoom = Math.max(previousView.zoom, closeUpScale() / fit);
    k = fit * zoom;
    center();
    notify();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  function paintStaff(time: number, single = false) {
    if (!single) {
      staff.save();
      staff.translate(coffeeBar.x, coffeeBar.y);
      staff.clearRect(0, -16, 67, 71);
      drawCafeMachine(staff, night.matches, time, game.brewing, game.drinking >= 0);
      staff.restore();
    }
    const focus = bonk?.desk;
    const seconds = bonk ? (performance.now() - bonk.started) / 1000 : 0;
    if (bonk) {
      const { desk, id } = bonk;
      staff.clearRect(desk.x - 95, desk.y - 85, 190, 155);
      if (
        frozen ||
        document.hidden ||
        occupant(floor, desk)?.id !== id ||
        seconds >= (reduced.matches ? 0.35 : bonkDuration)
      ) {
        bonk = undefined;
        notify();
      } else if (!bonk.hit && (reduced.matches || seconds >= bonkImpact)) {
        bonk.hit = true;
        audio.play('bonk', pan(desk.x));
      }
    }
    for (const desk of desks) {
      if (single && desk !== focus) continue;
      const m = occupant(floor, desk);
      const seed = m ? lookOf(m) : 0;
      // Clear the whole light spill, including the halo above an active monitor.
      staff.clearRect(desk.x - 75, desk.y - 85, 150, 160);
      if (!m) continue;
      drawScreen(staff, desk, m.state, seed, time, night.matches);
      staff.save();
      staff.translate(desk.x, desk.y);
      const hit = game.ko(m);
      if (hit) drawKnockout(staff, seed, hit.time, hit.dx, hit.dy, hit.laser);
      else if (bonk?.desk === desk) drawBonk(staff, seed, reduced.matches ? bonkImpact + 0.03 : seconds, bonk.side);
      else drawWorker(staff, seed, m.state === 'active' && !reduced.matches, time);
      staff.restore();
    }
  }
  function drawPath() {
    if (!route.length) {
      trail.setAttribute('points', '');
      finish.setAttribute('r', '0');
      return;
    }
    const end = route[route.length - 1];
    finish.setAttribute('cx', String(end.x));
    finish.setAttribute('cy', String(end.y));
    finish.setAttribute('r', '6');
    trail.setAttribute('points', [position, ...route].map((p) => p.x + ',' + p.y).join(' '));
  }
  function paintSelf(time: number) {
    const t = rest?.amount ?? 0;
    const weight = t * t * (3 - 2 * t);
    const seat = rest && places[rest.pose];
    const x = seat ? position.x + weight * (seat.center.x - position.x) : position.x;
    let y = seat ? position.y + weight * (seat.center.y - position.y) - Math.sin(Math.PI * weight) * 7 : position.y;
    if (rest?.pose === 'sip') {
      // Lean across the counter to take the cup and put it back on the same saucer.
      const t = reduced.matches ? 2.25 : rest.seconds;
      const lift = clamp(Math.min((t - 0.65) / 0.65, (4.45 - t) / 0.7), 0, 1);
      y += lift * lift * (3 - 2 * lift) * (position.y - y);
    }
    visitor.style.transform = 'translate(' + (x - 36) + 'px,' + (y - 36) + 'px)';
    person.clearRect(0, 0, 192, 144);
    person.save();
    person.translate(96, 72);
    const blend = clamp((weight - 0.33) / 0.42, 0, 1);
    if (blend < 1) {
      person.globalAlpha = 1 - weight;
      if (night.matches) light(person, 0, 0, 36, 36, '#ffb4626e');
      circle(person, 0, 0, 27, '#f89a4020', night.matches ? '#ffda99' : '#fff9e9ea', 3);
      circle(person, 0, 0, 26.5, 'transparent', night.matches ? '#f28031' : '#df6f24', 1.7);
      person.globalAlpha = 1 - blend;
      drawVisitor(person, heading, stride, time);
    }
    if (rest && seat && blend > 0) {
      person.globalAlpha = blend;
      person.rotate(seat.angle);
      drawRestPose(person, rest.pose, rest.seconds, night.matches, reduced.matches, game.read().recipe);
    }
    person.restore();
  }

  function settle(pose: RestPose) {
    if (game.armed) return;
    const { center } = places[pose];
    heading = pose === 'sip' ? Math.PI : Math.atan2(center.x - position.x, position.y - center.y);
    rest = { pose, amount: pose === 'sip' || reduced.matches ? 1 : 0, seconds: 0, leaving: false };
    if (pose !== 'sip' && reduced.matches) audio.play('settle', pan(center.x));
    focusRest();
    paintSelf(0);
    notify();
    wake();
  }
  function standUp(immediate = false) {
    if (!rest) return;
    rest.leaving = true;
    if (rest.pose === 'sip') {
      game.stopDrinking();
      lastStaff = 0;
      immediate = true;
    }
    restoreView();
    if (immediate || reduced.matches) {
      rest = undefined;
      paintSelf(0);
      notify();
    }
    wake();
  }
  function stepRest(dt: number, time: number) {
    if (!rest) return;
    if (rest.pose === 'sip') {
      const seconds = game.drinking;
      if (seconds < 0) return standUp(true);
      if (rest.seconds < 2.4 && seconds >= 2.4) audio.play('sip', pan(position.x));
      rest.seconds = seconds;
    } else if (rest.leaving) {
      rest.amount = Math.max(0, rest.amount - dt / 0.27);
      if (!rest.amount || reduced.matches) return standUp(true);
    } else if (rest.amount < 1) {
      rest.amount = reduced.matches ? 1 : Math.min(1, rest.amount + dt / 0.39);
      if (rest.amount === 1) audio.play('settle', pan(places[rest.pose].center.x));
    } else if (!reduced.matches) {
      const before = rest.seconds;
      rest.seconds += dt;
      if (rest.pose === 'read' && Math.floor((before + 1) / 4) !== Math.floor((rest.seconds + 1) / 4))
        audio.play('page', pan(places.read.center.x));
    }
    paintSelf(time);
  }
  function cancelTravel() {
    pressed.clear();
    firstFrame.clear();
    sprint = false;
    route = [];
    target = undefined;
    expected = undefined;
    gait = stride = 0;
    drawPath();
    paintSelf(0);
    notify();
  }
  function arrive() {
    const destination = target;
    target = undefined;
    const matches = typeof destination === 'string' || (destination && occupant(floor, destination)?.id === expected);
    expected = undefined;
    if (destination) heading = destination === 'coffee' ? Math.PI : destination === 'board' ? Math.PI : 0;
    gait = stride = 0;
    paintSelf(0);
    notify();
    if (isLoungeAction(destination)) {
      if (dist(position, places[destination].stand) < 1) settle(destination);
    } else if (destination && destination !== 'lounge' && matches && near === destination) inspect(destination);
  }
  function go(point: Point, goal?: Target) {
    if (frozen) return;
    pressed.clear();
    firstFrame.clear();
    const path = nav.path(position, point);
    if (!path) return;
    standUp();
    target = goal;
    expected = typeof goal === 'object' ? occupant(floor, goal)?.id : undefined;
    route = path;
    drawPath();
    notify();
    if (!route.length && !rest) return arrive();
    wake();
  }
  function approach(goal: Target) {
    if (frozen) return;
    if (goal === 'lounge') return go(loungeCenter, goal);
    if (isLoungeAction(goal)) {
      if (game.armed) return;
      if (rest?.pose === goal && !rest.leaving) return standUp();
      return go(places[goal].stand, goal);
    }
    // Always collect the cup at the machine, even if E was pressed at the sink.
    if (goal === 'coffee') return go(places.sip.stand, goal);
    if (near === goal) {
      cancelTravel();
      inspect(goal);
      return;
    }
    go(goal === 'board' ? boardStand : visit(goal), goal);
  }
  function tick(stamp: number) {
    raf = 0;
    if (disposed || document.hidden || frozen) return;
    const dt = Math.min(0.055, Math.max(0.004, (stamp - last) / 1000));
    last = stamp;
    const time = reduced.matches ? 0 : stamp / 1000;
    if (game.armed && rest) standUp(true);
    if (game.armed && isLoungeAction(target)) cancelTravel();
    if (!rest && game.drinking >= 0 && dist(position, places.sip.stand) < 1) settle('sip');
    if (!lastStaff || game.animating || (!reduced.matches && stamp - lastStaff > 112)) {
      paintStaff(time);
      lastStaff = stamp;
    } else if (bonk) paintStaff(time, true);
    if (rest) {
      stepRest(dt, time);
      schedule(swingDoors(dt) || !!rest?.leaving || (rest?.amount ?? 1) < 1);
      return;
    }
    const before = position;
    const auto = route.length > 0;
    const fast = sprint || auto;
    const power = game.boosting ? 1.3 : 1;
    if (pressed.size || firstFrame.size) {
      let x = 0,
        y = 0;
      // A quick tap can finish before the next animation frame.
      for (const key of firstFrame)
        if (!pressed.has(key)) {
          x += actions[key][0];
          y += actions[key][1];
        }
      firstFrame.clear();
      for (const key of pressed) {
        x += actions[key][0];
        y += actions[key][1];
      }
      const speed = (dt * (sprint ? 380 : 248) * power) / (Math.hypot(x, y) || 1);
      position = nav.move(position, { x: x * speed, y: y * speed });
    } else if (route.length) {
      // Automatic paths have already been swept against the same obstacles.
      let budget = reduced.matches ? Infinity : dt * 440 * power;
      while (route.length && budget > 0) {
        const to = route[0],
          d = dist(position, to);
        if (d <= budget) {
          position = route.shift()!;
          budget -= d;
        } else {
          position = {
            x: position.x + ((to.x - position.x) * budget) / d,
            y: position.y + ((to.y - position.y) * budget) / d,
          };
          break;
        }
      }
      drawPath();
    }
    const movingDoor = swingDoors(dt, false, (position.y - before.y) / dt);
    const delta = dist(position, before);
    if (delta > 0.0001) {
      heading = Math.atan2(position.x - before.x, before.y - position.y);
      // Each half-cycle ends on a planted foot. Only actual motion counts:
      // pushing into a wall, holding opposing keys or pausing cannot tick a step.
      const previous = gait;
      gait += (delta * Math.PI) / (fast ? 97 : 76);
      if (!previous || Math.floor(gait / Math.PI) !== Math.floor(previous / Math.PI)) {
        audio.step(position, pan(position.x), fast);
        if (!reduced.matches) {
          const footprint = prints[step++ % prints.length];
          const side = step % 2 ? -6 : 6;
          footprint.style.transform =
            'translate(' +
            position.x +
            'px,' +
            position.y +
            'px) rotate(' +
            heading +
            'rad) translate(' +
            side +
            'px,0)';
          footprint.animate([{ opacity: 0.44 }, { opacity: 0 }], { duration: fast ? 690 : 840, easing: 'ease-out' });
        }
      }
      stride = reduced.matches ? 0 : gait + Math.PI / 2;
      const next = interaction(position);
      if (next !== near || inLounge(before) !== inLounge(position)) {
        near = next;
        notify();
      }
      follow();
      paintSelf(time);
      if (!pressed.size && !route.length) arrive();
    } else if (gait || (target && !route.length)) arrive();
    schedule(movingDoor);
  }
  function schedule(moving: boolean) {
    if (raf || disposed || document.hidden || frozen) return;
    if (moving || (!rest && (route.length || pressed.size)) || bonk || game.animating) raf = requestAnimationFrame(tick);
    else if (!reduced.matches && (rest || floor.some((r) => r?.members.some((m) => m.state === 'active'))))
      timeout = window.setTimeout(() => {
        timeout = 0;
        raf = requestAnimationFrame(tick);
      }, rest ? 22 : 116);
  }
  function wake() {
    clearTimeout(timeout);
    if (!raf && !disposed && !frozen && !document.hidden) {
      last = performance.now() - 16;
      raf = requestAnimationFrame(tick);
    }
  }
  function down(e: KeyboardEvent) {
    if (
      frozen ||
      e.defaultPrevented ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.isComposing ||
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLSelectElement ||
      e.target instanceof HTMLTextAreaElement
    )
      return;
    if (e.key === 'Shift') sprint = true;
    if (actions[e.code]) {
      e.preventDefault();
      if (route.length || target) cancelTravel();
      if (rest && !rest.leaving) standUp();
      sprint = e.shiftKey;
      if (!pressed.has(e.code)) {
        pressed.add(e.code);
        firstFrame.add(e.code);
        wake();
      }
    } else if (e.code === 'KeyE' && !e.repeat && (near || rest)) {
      e.preventDefault();
      cancelTravel();
      if (rest) standUp();
      else if (near) approach(near);
    } else if (e.code === 'KeyF' && !e.repeat) tapDesk();
    else if (e.code === 'KeyC' && !e.repeat) toggleCamera();
    else if (e.code === 'KeyV' && !e.repeat) toggleSound();
    else if (e.code === 'Escape') {
      cancelTravel();
      standUp();
    } else if (['Equal', 'Minus', 'Digit0'].includes(e.code)) {
      e.preventDefault();
      magnify(e.code === 'Digit0' ? 1 : zoom * (e.code === 'Equal' ? 1.25 : 0.8));
    }
  }
  function up(e: KeyboardEvent) {
    if (e.key === 'Shift') sprint = false;
    if (pressed.delete(e.code)) wake();
  }
  function pointerDown(e: PointerEvent) {
    if (frozen || e.button !== 0 || !e.isPrimary || (e.target as Element).closest('button,.arcade-screen,.arcade-ui'))
      return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, ox, oy, dragging: false };
    container.setPointerCapture(e.pointerId);
  }
  function pointerMove(e: PointerEvent) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y;
    if (Math.hypot(dx, dy) > 5) pointer.dragging = true;
    if (pointer.dragging) {
      takeCamera();
      if (chase) {
        chase = false;
        notify();
      }
      ox = pointer.ox + dx;
      oy = pointer.oy + dy;
      transform();
    }
  }
  function pointerEnd(e: PointerEvent) {
    if (!pointer || e.pointerId !== pointer.id) return;
    if (!pointer.dragging && e.type === 'pointerup') {
      // During a close-up the animated plan can be between two camera scales.
      const box = sheet.getBoundingClientRect();
      go({ x: ((e.clientX - box.left) * width) / box.width, y: ((e.clientY - box.top) * height) / box.height });
    }
    pointer = undefined;
  }
  function wheel(e: WheelEvent) {
    if (frozen) return;
    e.preventDefault();
    const b = container.getBoundingClientRect();
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    magnify(zoom * Math.exp(-clamp(delta, -130, 130) * (e.ctrlKey ? 0.014 : 0.002)), {
      x: e.clientX - b.left,
      y: e.clientY - b.top,
    });
  }
  function visibility() {
    if (document.hidden) cancelTravel();
    else wake();
  }
  const options = { signal: abort.signal };
  window.addEventListener('keydown', down, options);
  window.addEventListener('keyup', up, options);
  window.addEventListener('blur', cancelTravel, options);
  document.addEventListener('visibilitychange', visibility, options);
  reduced.addEventListener('change', wake, options);
  night.addEventListener(
    'change',
    () => {
      base.clearRect(0, 0, width, height);
      drawInterior(base, night.matches, styles);
      swingDoors(0, true);
      const time = reduced.matches ? 0 : performance.now() / 1000;
      paintStaff(time);
      paintSelf(time);
    },
    options
  );
  container.addEventListener('pointerdown', pointerDown, options);
  container.addEventListener('pointermove', pointerMove, options);
  container.addEventListener('pointerup', pointerEnd, options);
  container.addEventListener('pointercancel', pointerEnd, options);
  container.addEventListener('wheel', wheel, { ...options, passive: false });
  game.attach(
    {
      stage: container,
      audio,
      project,
      occupied: () => desks.some((d) => occupant(floor, d)),
      cafe: () => approach('coffee'),
      wake: () => {
        lastStaff = 0;
        wake();
      },
      overview: () => {
        cancelTravel();
        standUp(true);
        magnify(1, undefined, true);
      },
    },
    abort.signal
  );
  swingDoors(0, true);
  paintSelf(0);
  return {
    approach,
    standUp,
    standAt(desk: Desk) {
      standUp(true);
      position = visit(desk);
      near = desk;
      heading = 0;
      cancelTravel();
      swingDoors(0, true);
      follow();
    },
    tapDesk,
    toggleSound,
    magnify,
    toggleCamera,
    locate: center,
    setFloor(next: Floor, reset = false) {
      floor = next;
      const choices = desks.map((d, i) => occupant(next, d)?.badge?.desk ?? i);
      if (choices.join(',') !== furniture) {
        styles = choices;
        furniture = styles.join(',');
        base.clearRect(0, 0, width, height);
        drawInterior(base, night.matches, styles);
      }
      if (typeof target === 'object' && occupant(next, target)?.id !== expected) cancelTravel();
      if (reset) {
        standUp(true);
        position = { ...entry };
        for (const print of prints) print.getAnimations().forEach((a) => a.cancel());
        swingDoors(0, true);
        near = undefined;
        heading = 0;
        cancelTravel();
        follow();
      }
      paintStaff(reduced.matches ? 0 : performance.now() / 1000);
      wake();
    },
    freeze(value: boolean) {
      frozen = value;
      game.block(value);
      if (value) {
        cancelTravel();
        if (bonk) paintStaff(0, true);
      } else wake();
    },
    destroy() {
      disposed = true;
      cameraMotion?.cancel();
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(timeout);
    },
  };
}
