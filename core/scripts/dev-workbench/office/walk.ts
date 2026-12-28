import { drawVisitor, drawWorker } from './people.ts';
import { drawScreen } from './workstation.ts';
import { drawInterior } from './interior.ts';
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
  occupant,
  hash,
  type Floor,
  type Desk,
} from './layout.ts';
import { createNavigation, type Point } from './navigation.ts';
import { circle } from './drawing.ts';

export type Target = Desk | 'board';
type WalkState = { near?: Target; goal?: Target; zoom: number };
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
  if (x < 440 && y > 570 && Math.abs(x - board.x) < 178 && Math.abs(y - board.y) < 105) return 'board';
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
  inspect: (goal: Target) => void
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const density = Math.min(3, Math.max(2, devicePixelRatio));
  drawInterior(layer(sheet.querySelector('canvas.base')!, width, height, density));
  const staff = layer(sheet.querySelector('canvas.staff')!, width, height, density);
  const visitor = sheet.querySelector<HTMLElement>('.visitor')!;
  const person = layer(visitor.querySelector('canvas')!, 72, 72, density);
  const trail = sheet.querySelector<SVGPolylineElement>('polyline')!;
  const finish = sheet.querySelector<SVGCircleElement>('circle')!;
  const pressed = new Set<string>();
  let floor: Floor = [],
    frozen = false,
    disposed = false;
  let position = { ...entry },
    heading = 0,
    stride = 0;
  let route: Point[] = [],
    target: Target | undefined,
    near: Target | undefined;
  let expected: string | undefined;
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
    update({ near, goal: target, zoom: Math.round(zoom * 100) });
  }
  function transform() {
    const w = width * k,
      h = height * k;
    ox = w <= vw ? (vw - w) / 2 : clamp(ox, vw - w - 12, 12);
    oy = h <= vh ? (vh - h) / 2 : clamp(oy, vh - h - 12, 12);
    sheet.style.transform = 'translate(' + ox + 'px,' + oy + 'px) scale(' + k + ')';
    sheet.style.setProperty('--readable', String(clamp(0.85 / k, 1, 1.52)));
  }
  function follow() {
    const marginX = Math.min(165, vw * 0.25),
      marginY = Math.min(155, vh * 0.28);
    const px = position.x * k + ox,
      py = position.y * k + oy;
    ox += clamp(px, marginX, vw - marginX) - px;
    oy += clamp(py, marginY, vh - marginY) - py;
    transform();
  }
  function magnify(next: number, anchor?: Point) {
    const focus = anchor ?? { x: position.x * k + ox, y: position.y * k + oy };
    next = clamp(next, 1, Math.max(2.6, 1.6 / fit));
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
    k = fit * zoom;
    ox = vw / 2 - position.x * k;
    oy = vh / 2 - position.y * k;
    transform();
    notify();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  function paintStaff(time: number) {
    for (const desk of desks) {
      const m = occupant(floor, desk);
      const seed = m ? hash(m.employeeId ?? m.id) : 0;
      staff.clearRect(desk.x - 39, desk.y - 70, 78, 106);
      if (!m) continue;
      drawScreen(staff, desk, m.state, seed, time);
      staff.save();
      staff.translate(desk.x, desk.y);
      drawWorker(staff, seed, m.state === 'active' && !reduced.matches, time);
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
    visitor.style.transform = 'translate(' + (position.x - 36) + 'px,' + (position.y - 36) + 'px)';
    person.clearRect(0, 0, 72, 72);
    person.save();
    person.translate(36, 36);
    circle(person, 0, 0, 27, '#f89a4020', '#fff9e9ea', 3);
    circle(person, 0, 0, 26.5, 'transparent', '#df6f24', 1.7);
    drawVisitor(person, heading, stride, time);
    person.restore();
  }
  function cancelTravel() {
    pressed.clear();
    firstFrame.clear();
    route = [];
    target = undefined;
    expected = undefined;
    stride = 0;
    drawPath();
    paintSelf(0);
    notify();
  }
  function arrive() {
    const destination = target;
    target = undefined;
    const matches = destination === 'board' || (destination && occupant(floor, destination)?.id === expected);
    expected = undefined;
    if (destination) heading = destination === 'board' ? Math.PI : 0;
    stride = 0;
    paintSelf(0);
    notify();
    if (destination && matches && near === destination) inspect(destination);
  }
  function go(point: Point, goal?: Target) {
    if (frozen) return;
    pressed.clear();
    firstFrame.clear();
    const path = nav.path(position, point);
    if (!path) return;
    target = goal;
    expected = goal && goal !== 'board' ? occupant(floor, goal)?.id : undefined;
    route = path;
    drawPath();
    notify();
    if (!route.length) return arrive();
    wake();
  }
  function approach(goal: Target) {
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
    if (!lastStaff || (!reduced.matches && stamp - lastStaff > 112)) {
      paintStaff(time);
      lastStaff = stamp;
    }
    const before = position;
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
      const speed = (dt * 248) / (Math.hypot(x, y) || 1);
      position = nav.move(position, { x: x * speed, y: y * speed });
    } else if (route.length) {
      // Automatic paths have already been swept against the same obstacles.
      let budget = reduced.matches ? Infinity : dt * 490;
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
    const delta = dist(position, before);
    if (delta > 0.0001) {
      heading = Math.atan2(position.x - before.x, before.y - position.y);
      stride = reduced.matches ? 0 : stride + delta / 6.7;
      const next = interaction(position);
      if (next !== near) {
        near = next;
        notify();
      }
      follow();
      paintSelf(time);
      if (!pressed.size && !route.length) arrive();
    } else if (stride || (target && !route.length)) arrive();
    if (route.length || pressed.size) raf = requestAnimationFrame(tick);
    else if (!reduced.matches && floor.some((r) => r?.members.some((m) => m.state === 'active')))
      timeout = window.setTimeout(() => {
        timeout = 0;
        raf = requestAnimationFrame(tick);
      }, 116);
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
    if (actions[e.code]) {
      e.preventDefault();
      if (route.length) cancelTravel();
      if (!pressed.has(e.code)) {
        pressed.add(e.code);
        firstFrame.add(e.code);
        wake();
      }
    } else if (e.code === 'KeyE' && !e.repeat && near) {
      e.preventDefault();
      cancelTravel();
      inspect(near);
    } else if (e.code === 'Escape') cancelTravel();
    else if (['Equal', 'Minus', 'Digit0'].includes(e.code)) {
      e.preventDefault();
      magnify(e.code === 'Digit0' ? 1 : zoom * (e.code === 'Equal' ? 1.25 : 0.8));
    }
  }
  function up(e: KeyboardEvent) {
    if (pressed.delete(e.code)) wake();
  }
  function pointerDown(e: PointerEvent) {
    if (frozen || e.button !== 0 || !e.isPrimary || (e.target as Element).closest('button')) return;
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, ox, oy, dragging: false };
    container.setPointerCapture(e.pointerId);
  }
  function pointerMove(e: PointerEvent) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y;
    if (Math.hypot(dx, dy) > 5) pointer.dragging = true;
    if (pointer.dragging) {
      ox = pointer.ox + dx;
      oy = pointer.oy + dy;
      transform();
    }
  }
  function pointerEnd(e: PointerEvent) {
    if (!pointer || e.pointerId !== pointer.id) return;
    if (!pointer.dragging && e.type === 'pointerup') {
      const box = container.getBoundingClientRect();
      go({ x: (e.clientX - box.left - ox) / k, y: (e.clientY - box.top - oy) / k });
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
  const abort = new AbortController();
  const options = { signal: abort.signal };
  window.addEventListener('keydown', down, options);
  window.addEventListener('keyup', up, options);
  window.addEventListener('blur', cancelTravel, options);
  document.addEventListener('visibilitychange', visibility, options);
  reduced.addEventListener('change', wake, options);
  container.addEventListener('pointerdown', pointerDown, options);
  container.addEventListener('pointermove', pointerMove, options);
  container.addEventListener('pointerup', pointerEnd, options);
  container.addEventListener('pointercancel', pointerEnd, options);
  container.addEventListener('wheel', wheel, { ...options, passive: false });
  paintSelf(0);
  return {
    approach,
    magnify,
    locate() {
      ox = vw / 2 - position.x * k;
      oy = vh / 2 - position.y * k;
      transform();
    },
    setFloor(next: Floor, reset = false) {
      floor = next;
      if (target && target !== 'board' && occupant(next, target)?.id !== expected) cancelTravel();
      if (reset) {
        position = { ...entry };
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
      if (value) cancelTravel();
      else wake();
    },
    destroy() {
      disposed = true;
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(raf);
      clearTimeout(timeout);
    },
  };
}
