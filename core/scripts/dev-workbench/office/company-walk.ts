import type { Member } from './contract.ts';
import type { Point } from './navigation.ts';
import { drawCoffee406 } from './coffee-plan.ts';
import type { OfficeGame, Field } from './arcade.ts';
import { companyCafe, companyDesks, companyEntry, companyNav } from './company-geometry.ts';
import { drawCompanyPlan, drawCompanyStaff, planTags } from './company-plan.ts';
import { fetchImage } from './local.ts';
import { createFoley } from './foley.ts';
import { drawVisitor } from './people.ts';
import { drawRestPose } from './lounge-paint.ts';
import { circle } from './drawing.ts';
import type { createCompanyWorld } from './company-world.ts';

export type Seats = (Member | undefined)[];
export type Mode = 'plan' | 'world';
export type Camera = {
  coffee?: boolean;
  overview?: boolean;
  position: Point;
  eye: number;
  yaw: number;
  pitch: number;
  stride: number;
  walking: boolean;
};
export type CompanyHUD = {
  near: number;
  target: number;
  walking: boolean;
  sound: boolean;
  atCafe?: boolean;
  drinking?: boolean;
  overview?: boolean;
  loading?: number;
  failed: boolean;
  compact: boolean;
  impact: number;
};
type World = Awaited<ReturnType<typeof createCompanyWorld>>;
type Controls = {
  game: OfficeGame;
  cafe: () => void;
  stage: HTMLDivElement;
  project: string;
  update: (state: CompanyHUD) => void;
  inspect: (index: number) => void;
  ask: (member: Member) => void;
};
const startYaw = Math.atan2(-1.94, 2.56),
  startPitch = -0.226;
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const toward = (p: Point, q: Point) => Math.atan2(q.x - p.x, p.y - q.y);
const keys = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowLeft',
  'ArrowRight',
  'ArrowDown',
  'ShiftLeft',
  'ShiftRight',
]);
const frame = { x: -26.83, y: -1, w: 5.9, h: 6 };
const center = { x: frame.x + frame.w / 2, y: frame.y + frame.h / 2 };

function planHit(p: Point) {
  return companyDesks.findIndex(
    ({ seat, top }) =>
      distance(seat, p) < 0.298 || (p.x >= top.x && p.x <= top.x + top.w && p.y >= top.y && p.y <= top.y + top.h)
  );
}

export function createCompanyWalker({ stage, project, update, inspect, ask, game, cafe }: Controls) {
  const controller = new AbortController();
  const { signal } = controller;
  const audio = createFoley(signal);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const base = stage.querySelector<HTMLCanvasElement>('.company-base')!;
  const staff = stage.querySelector<HTMLCanvasElement>('.company-staff')!;
  const scene = stage.querySelector<HTMLCanvasElement>('.company-scene')!;
  const map = stage.querySelector<HTMLCanvasElement>('.company-radar')!;
  const tags = Array.from(stage.querySelectorAll<HTMLButtonElement>('.company-tag'));
  const label = stage.querySelector<HTMLButtonElement>('.cafe-label')!;
  const pressed = new Set<string>();
  const pose: Camera = {
    position: { ...companyEntry },
    eye: 1.52,
    yaw: startYaw,
    pitch: startPitch,
    stride: 0,
    walking: false,
  };
  let seats: Seats = [],
    mode: Mode = 'plan',
    frozen = false,
    near = -1;
  let world: World | undefined,
    loading: number | undefined,
    failed = false;
  let raf = 0,
    timer = 0,
    then = 0,
    gait = 0,
    width = 0,
    height = 0,
    scale = 1,
    ratio = 1;
  let surface = '',
    target = -1,
    route: Point[] = [],
    expected: string | undefined;
  let impact = -1,
    impactUntil = 0;
  let lastSip = -1;
  let drag: { id: number; x: number; y: number; yaw: number; pitch: number; moved: boolean } | undefined;
  let last: CompanyHUD | undefined;
  // One decoded thumbnail per seat is shared by the plan and its 3D display.
  const screens: (HTMLImageElement | undefined)[] = Array(8);
  const fetches = companyDesks.map(() => ({ key: '', request: undefined as AbortController | undefined }));
  function syncPhotos() {
    for (const [i, slot] of fetches.entries()) {
      const m = seats[i],
        photo = m?.screen;
      const key = m && photo ? [m.id, photo.ordinal, photo.version, photo.path].join('/') : '';
      if (slot.key === key) continue;
      slot.key = key;
      slot.request?.abort();
      screens[i] = undefined;
      if (!m || !photo) continue;
      slot.request = new AbortController();
      const abort = slot.request.signal;
      void fetchImage(project, m.id, photo.ordinal, abort, true)
        .then(async (blob) => {
          if (abort.aborted) return;
          const src = URL.createObjectURL(blob);
          try {
            const image = new Image();
            image.src = src;
            await image.decode();
            if (!abort.aborted && image.naturalWidth) {
              screens[i] = image;
              world?.update(seats, screens);
              wake();
            }
          } finally {
            URL.revokeObjectURL(src);
          }
        })
        .catch(() => {
          /* Removed files fall back to the agent status. */
        });
    }
  }
  function notify(drinking = game.drinking >= 0) {
    const state: CompanyHUD = {
      atCafe: besideCafe(),
      drinking,
      overview: pose.overview,
      near,
      target,
      walking: route.length > 0,
      sound: audio.enabled,
      loading,
      failed,
      compact: !!world?.compact,
      impact,
    };
    if (!last || (Object.keys(state) as (keyof CompanyHUD)[]).some((k) => state[k] !== last![k])) {
      last = state;
      update(state);
    }
  }
  function wake() {
    if (raf || document.hidden || signal.aborted) return;
    clearTimeout(timer);
    raf = requestAnimationFrame(tick);
  }
  function rememberNear() {
    let d = 0.247;
    near = -1;
    for (const desk of companyDesks) {
      const gap = distance(pose.position, desk.visit);
      if (gap < d) {
        d = gap;
        near = desk.index;
      }
    }
  }
  function besideCafe() {
    return !pose.overview && pose.position.y >= 4.04 && distance(pose.position, companyCafe.visit) < 0.53;
  }
  function serve() {
    pose.position = { ...companyCafe.visit };
    near = -1;
    pose.coffee = true;
    pose.eye = 1.45;
    pose.yaw = 0;
    pose.pitch = -Math.atan2(0.28, 0.76);
    release();
    cafe();
  }
  function coffee() {
    if (frozen) return;
    release();
    pose.overview = false;
    if (besideCafe()) {
      serve();
      return;
    }
    const way = companyNav.path(pose.position, companyCafe.visit);
    if (!way?.length) return;
    then = performance.now();
    route = way;
    target = -2;
    notify();
    wake();
  }
  function release() {
    game.stopDrinking();
    pressed.clear();
    route = [];
    target = -1;
    expected = undefined;
    drag = undefined;
    pose.walking = false;
    pose.stride = 0;
    gait = 0;
    notify();
    wake();
  }
  function useCup() {
    if (game.drinking >= 0) release();
    else coffee();
  }
  function overview() {
    release();
    pose.coffee = false;
    pose.overview = !pose.overview;
    notify();
    wake();
  }
  function reset() {
    pose.overview = false;
    pose.coffee = false;
    pose.position = { ...companyEntry };
    pose.eye = 1.52;
    pose.yaw = startYaw;
    pose.pitch = startPitch;
    near = -1;
    release();
  }
  function face(index: number) {
    const desk = companyDesks[index];
    pose.yaw = toward(pose.position, desk.screen);
    pose.eye = index === 6 ? 1.66 : 1.75;
    pose.pitch = -Math.atan2(pose.eye - desk.screenHeight - 0.05, distance(pose.position, desk.screen));
  }
  function approach(index: number, instant = false) {
    if (!companyDesks[index] || (!instant && frozen)) return;
    release();
    pose.overview = false;
    pose.coffee = false;
    const desk = companyDesks[index];
    if (instant || distance(pose.position, desk.visit) < 0.045) {
      pose.position = { ...desk.visit };
      near = index;
      face(index);
      notify();
      wake();
      if (!instant) inspect(index);
      return;
    }
    const way = companyNav.path(pose.position, desk.visit);
    if (!way?.length) return;
    then = performance.now();
    route = way;
    target = index;
    expected = seats[index]?.id;
    notify();
    wake();
  }
  function tap(id?: string) {
    if (frozen || near < 0 || !seats[near] || (id && seats[near]?.id !== id) || impact >= 0) return;
    release();
    impact = near;
    impactUntil = performance.now() + 570;
    audio.play('bonk', 0);
    notify();
    wake();
  }
  function toggleSound() {
    audio.toggle();
    notify();
  }
  function key(e: KeyboardEvent) {
    if (
      frozen ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.isComposing ||
      e.defaultPrevented ||
      (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]'))
    )
      return;
    const k = e.code;
    if (keys.has(k)) {
      if (!k.startsWith('Shift')) {
        e.preventDefault();
        game.stopDrinking();
        route = [];
        target = -1;
        expected = undefined;
        drag = undefined;
      }
      if (!pressed.size && !route.length) then = performance.now();
      pressed.add(k);
      wake();
      return;
    }
    if (e.repeat) return;
    if (k === 'Escape') release();
    else if (k === 'KeyV') toggleSound();
    else if (k === 'KeyB' && mode === 'world') overview();
    else if (k === 'KeyC' || k === 'Digit0') reset();
    else if (k === 'KeyE' && besideCafe()) useCup();
    else if (k === 'KeyE' && near >= 0) approach(near);
    else if (k === 'KeyF') tap();
    else return;
    e.preventDefault();
  }
  function walk(dt: number) {
    const has = (a: string, b: string) => Number(pressed.has(a) || pressed.has(b));
    const x = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft');
    const z = has('KeyS', 'ArrowDown') - has('KeyW', 'ArrowUp');
    const running = !!has('ShiftLeft', 'ShiftRight');
    const before = pose.position;
    let remaining = (running ? 3.55 : route.length ? 2.3 : 1.79) * dt * (game.boosting ? 1.3 : 1);
    if (!x && !z && route.length && reduced.matches) remaining = Infinity;
    if (x || z) {
      pose.overview = false;
      const theta = mode === 'world' ? pose.yaw : 0;
      const unit = remaining / Math.hypot(x, z);
      pose.position = companyNav.move(before, {
        x: (x * Math.cos(theta) - z * Math.sin(theta)) * unit,
        y: (z * Math.cos(theta) + x * Math.sin(theta)) * unit,
      });
    } else
      while (route.length && remaining > 0) {
        const gap = distance(pose.position, route[0]);
        if (gap <= remaining) {
          pose.position = route.shift()!;
          remaining -= gap;
        } else {
          const f = remaining / gap;
          pose.position = {
            x: pose.position.x + (route[0].x - pose.position.x) * f,
            y: pose.position.y + (route[0].y - pose.position.y) * f,
          };
          remaining = 0;
        }
      }
    const travelled = distance(pose.position, before);
    pose.walking = travelled > 0.0001;
    if (pose.walking) {
      pose.coffee = false;
      pose.eye += (1.52 - pose.eye) * Math.min(dt * 7, 1);
      rememberNear();
      if (mode === 'plan') pose.yaw = toward(before, pose.position);
      else if (route.length) {
        const look = target < 0 ? route[0] : companyDesks[target].screen;
        pose.yaw += turn(pose.yaw, toward(pose.position, look)) * Math.min(1, dt * 7);
        pose.pitch += (startPitch - pose.pitch) * Math.min(1, dt * 5);
      }
      if (!gait || gait + travelled >= 0.49)
        audio.step(pose.position, 0, running, pose.position.y > 3.4 ? 'tile' : 'rug');
      gait = (gait + travelled) % 0.49;
      if (!reduced.matches) pose.stride += (travelled * Math.PI) / 0.49;
    } else {
      pose.stride = 0;
      gait = 0;
    }
    if (!route.length && target === -2) {
      serve();
      return;
    }
    if (!route.length && target >= 0) {
      const i = target,
        matched = expected === seats[i]?.id;
      target = -1;
      expected = undefined;
      pose.walking = false;
      pose.stride = 0;
      rememberNear();
      if (near === i && matched) {
        face(i);
        inspect(i);
      }
    }
  }
  function plane(canvas: HTMLCanvasElement) {
    const c = canvas.getContext('2d')!;
    const k = scale * ratio;
    c.resetTransform();
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(k, 0, 0, k, canvas.width / 2 - center.x * k, canvas.height / 2 - center.y * k);
    return c;
  }
  function furniture() {
    const styles = companyDesks.map(({ index: i }) => seats[i]?.badge?.desk ?? i);
    const key = [...styles, dark.matches, width, height, ratio].join('/');
    if (surface === key || !width || !height) return;
    surface = key;
    const c = plane(base);
    drawCompanyPlan(c, dark.matches, styles);
    drawCoffee406(c, dark.matches, 0, -1);
    label.style.left = width / 2 + (-23.25 - center.x) * scale + 'px';
    label.style.top = height / 2 + (4.255 - center.y) * scale + 'px';
    if (mode === 'world' && world && !failed) world.refreshTags();
    else
      for (const [i, tag] of tags.entries()) {
        tag.hidden = false;
        tag.style.left = width / 2 + (planTags[i].x - center.x) * scale + 'px';
        tag.style.top = height / 2 + (planTags[i].y - center.y) * scale + 'px';
        tag.style.maxWidth = scale * 1.15 + 'px';
      }
    stage.style.setProperty('--metre', scale + 'px');
  }
  function paintPlan(time: number, sip: number) {
    furniture();
    const c = plane(staff);
    drawCompanyStaff(c, dark.matches, seats, time, screens, game);
    // One small step brings the visitor within arm's reach of the bar.
    // The pose's pickup point (0, 42) lands exactly on the 406 saucer.
    const step = sip < 0 ? 0 : reduced.matches ? 1 : Math.min(1, sip / 0.26, (4.6 - sip) / 0.15);
    const reach = step * step * (3 - 2 * step);
    const held = step === 1;
    drawCoffee406(c, dark.matches, time, game.brewing, held);
    c.save();
    if (route.length) {
      c.beginPath();
      c.moveTo(pose.position.x, pose.position.y);
      for (const pt of route) c.lineTo(pt.x, pt.y);
      c.lineCap = 'round';
      c.setLineDash([0.038, 0.068]);
      c.lineDashOffset = -time * 0.35;
      c.lineWidth = 0.047;
      c.strokeStyle = '#5c3519aa';
      c.stroke();
      c.lineWidth = 0.025;
      c.strokeStyle = '#ffdd88';
      c.stroke();
      c.setLineDash([]);
      const end = route.at(-1)!;
      circle(c, end.x, end.y, 0.057, '#fb853b', '#fffce8', 0.019);
    }
    const size = 0.0078 + 0.0022 * reach;
    const atBar = companyCafe.counter.y + 0.25 + 0.12 * (42 / 44) + 42 * size;
    c.translate(pose.position.x, pose.position.y + (atBar - pose.position.y) * reach);
    c.scale(size, size);
    circle(c, 0, 0, 26, '#ffce7f65', '#fff8e9', 3);
    circle(c, 0, 0, 26, 'transparent', '#e46b23', 1.6);
    if (held) {
      // Turn towards the corridor to drink, then face the saucer to set it down.
      const pivot = reduced.matches ? 1 : Math.max(0, Math.min(1, (sip - 0.76) / 0.66, (4.35 - sip) / 0.68));
      c.rotate(Math.PI * (1 - pivot * pivot * (3 - 2 * pivot)));
      drawRestPose(c, 'sip', sip, dark.matches, reduced.matches, game.read().recipe);
    } else drawVisitor(c, pose.yaw, pose.stride + reach * Math.PI, time);
    c.restore();
  }
  function radar() {
    const c = map.getContext('2d')!;
    c.resetTransform();
    c.clearRect(0, 0, map.width, map.height);
    c.drawImage(base, 0, 0, map.width, map.height);
    const k = map.width / frame.w;
    c.setTransform(k, 0, 0, k, -frame.x * k, -frame.y * k);
    for (const { index, seat } of companyDesks) {
      if (!seats[index]) continue;
      const fill =
        seats[index]?.state === 'active' ? '#198d56' : seats[index]?.state === 'waiting' ? '#dc7930' : '#5d6c77';
      circle(c, seat.x, seat.y, 0.158, fill, '#fffbf2', 0.032);
      c.font = 'bold .23px system-ui';
      c.fillStyle = 'white';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(index + 1), seat.x, seat.y);
    }
    const { x, y } = pose.position;
    const a = pose.yaw - Math.PI / 2;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, 1.45, a - 0.7, a + 0.7);
    c.closePath();
    c.fillStyle = '#ffab4680';
    c.fill();
    c.strokeStyle = '#d2581999';
    c.lineWidth = 0.03;
    c.stroke();
    circle(c, x, y, 0.142, '#f47230', '#fffaf0', 0.05);
  }
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    ratio = Math.min(2, devicePixelRatio || 1);
    scale = Math.min(width / frame.w, height / frame.h);
    for (const canvas of [base, staff]) {
      canvas.width = Math.round(ratio * width);
      canvas.height = Math.round(ratio * height);
    }
    surface = '';
    furniture();
    wake();
  }
  function pointer(e: PointerEvent) {
    const rect = stage.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }
  function down(e: PointerEvent) {
    if (frozen || e.button !== 0 || !e.isPrimary || e.target !== stage) return;
    const { x, y } = pointer(e);
    stage.setPointerCapture(e.pointerId);
    drag = { x, y, id: e.pointerId, yaw: pose.yaw, pitch: pose.pitch, moved: false };
  }
  function move(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    const p = pointer(e);
    if (distance(p, drag) < 4 && !drag.moved) return;
    drag.moved = true;
    if (mode === 'world') {
      game.stopDrinking();
      route = [];
      target = -1;
      expected = undefined;
      pose.overview = false;
      pose.coffee = false;
      pose.yaw = drag.yaw - ((p.x - drag.x) * 3) / Math.max(400, width);
      pose.pitch = Math.min(1.04, Math.max(-1.27, drag.pitch + ((p.y - drag.y) * 2.1) / Math.max(320, height)));
      wake();
    }
  }
  function point(p: Point, shift: boolean) {
    const bar = companyCafe.counter;
    if (p.x >= bar.x && p.x <= bar.x + bar.w && p.y >= bar.y && p.y <= bar.y + bar.h) return coffee();
    const i = planHit(p);
    if (i >= 0) {
      const member = seats[i];
      if (shift && member) ask(member);
      else approach(i);
    } else {
      release();
      pose.overview = false;
      then = performance.now();
      route = companyNav.path(pose.position, p) ?? [];
      notify();
      wake();
    }
  }
  function up(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return;
    const moving = drag.moved;
    drag = undefined;
    if (moving || e.type === 'pointercancel' || frozen) return;
    const p = pointer(e);
    if (mode === 'plan')
      point({ x: center.x + (p.x - width / 2) / scale, y: center.y + (p.y - height / 2) / scale }, e.shiftKey);
    else {
      const hit = world?.hit(p);
      if (hit === 'coffee') coffee();
      else if (typeof hit === 'number') {
        const member = seats[hit];
        if (member && e.shiftKey) ask(member);
        else approach(hit);
      } else if (hit) point(hit, e.shiftKey);
    }
  }
  function error() {
    if (signal.aborted) return;
    loading = undefined;
    failed = true;
    notify();
  }
  async function prepare() {
    if (world || loading !== undefined || failed) return;
    loading = 0;
    notify();
    try {
      const { createCompanyWorld } = await import('./company-world.ts');
      if (signal.aborted) return;
      const next = await createCompanyWorld(scene, signal, (percent) => {
        if (signal.aborted) return;
        loading = percent;
        notify();
      });
      if (signal.aborted) {
        next.dispose();
        return;
      }
      world = next;
      loading = undefined;
      world.update(seats, screens);
      notify();
      wake();
    } catch (err) {
      if (!signal.aborted) console.warn('406', err);
      error();
    }
  }
  function tick(now: number) {
    raf = 0;
    if (document.hidden || signal.aborted || !width || !height) return;
    // Low frame rates must not turn a four-second coffee trip into a minute.
    // Auto-walk consumes complete validated path segments, including corners.
    const dt = Math.min(route.length ? 0.3 : 0.11, Math.max(0, (now - then) / 1000));
    then = now;
    if (!frozen) walk(dt);
    if (impact >= 0 && now > impactUntil) impact = -1;
    const time = reduced.matches ? 0 : now / 1000;
    const sip = pose.coffee && !pose.overview ? game.drinking : -1;
    notify(sip >= 0);
    if (lastSip < 2.3 && sip >= 2.3 && sip < 3.1 && !frozen) audio.play('sip', 0);
    lastSip = sip;
    if (mode === 'world' && world && !failed) {
      furniture();
      try {
        world.render(pose, width, height, time, dark.matches, tags, target, impact, game, sip, reduced.matches);
        radar();
      } catch (err) {
        console.warn('406', err);
        error();
      }
    } else paintPlan(time, sip);
    if (raf || document.hidden) return;
    if (sip >= 0 || game.animating) {
      wake();
      return;
    }
    if (frozen) return;
    if (pressed.size || route.length || impact >= 0) wake();
    else if (!reduced.matches && seats.some((m) => m?.state === 'active')) timer = window.setTimeout(wake, 80);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  window.addEventListener('keydown', key, { signal });
  window.addEventListener(
    'keyup',
    (e) => {
      pressed.delete(e.code);
      wake();
    },
    { signal }
  );
  window.addEventListener('blur', release, { signal });
  document.addEventListener('visibilitychange', release, { signal });
  stage.addEventListener('pointerdown', down, { signal });
  stage.addEventListener('pointermove', move, { signal });
  stage.addEventListener('pointerup', up, { signal });
  stage.addEventListener('pointercancel', up, { signal });
  scene.addEventListener('webglcontextlost', error, { signal });
  dark.addEventListener('change', wake, { signal });
  reduced.addEventListener('change', wake, { signal });
  map.addEventListener(
    'click',
    (e) => {
      if (frozen) return;
      const r = map.getBoundingClientRect();
      point(
        {
          x: frame.x + ((e.clientX - r.left) / r.width) * frame.w,
          y: frame.y + ((e.clientY - r.top) / r.height) * frame.h,
        },
        e.shiftKey
      );
    },
    { signal }
  );
  function field(): Field {
    if (mode === 'world' && world && !failed) return world.field(pose, tags);
    const screen = (p: Point) => ({
      x: width / 2 + (p.x - center.x) * scale,
      y: height / 2 + (p.y - center.y) * scale,
    });
    const player = pose.position;
    const targets = companyDesks.flatMap(({ index, seat }) => {
      const member = seats[index];
      if (!member) return [];
      return [
        {
          member,
          point: screen(seat),
          radius: 0.38 * scale,
          label: screen(planTags[index]),
          direction: { x: seat.x - player.x, y: seat.y - player.y },
        },
      ];
    });
    return {
      origin: screen(player),
      feet: { ...player },
      targets,
      first: false,
      scale: scale * 0.0085,
      cafe: screen(companyCafe.center),
    };
  }
  game.attach(
    {
      stage,
      audio,
      cafe: coffee,
      project: field,
      occupied: () => seats.some(Boolean),
      wake,
      overview: () => {
        release();
        if (mode === 'world' && !pose.overview) overview();
      },
      rotate: (dx, dy) => {
        if (mode !== 'world') return;
        game.stopDrinking();
        pose.overview = false;
        pose.coffee = false;
        pose.yaw -= (dx * 3) / Math.max(400, width);
        pose.pitch = Math.min(1.04, Math.max(-1.27, pose.pitch + (dy * 2.1) / Math.max(320, height)));
        wake();
      },
    },
    signal
  );
  resize();
  return {
    approach,
    tap,
    toggleSound,
    reset,
    overview,
    coffee,
    useCup,
    set(next: Mode, members: Seats, blocked: boolean) {
      if ((target >= 0 && members[target]?.id !== expected) || (blocked && !frozen)) release();
      if (mode !== next) {
        mode = next;
        pose.overview = mode === 'world' && distance(pose.position, companyEntry) < 0.01 && !route.length;
        drag = undefined;
        surface = '';
        for (const tag of tags) tag.hidden = mode === 'world';
        world?.refreshTags();
        if (mode === 'world') void prepare();
      }
      if (frozen !== blocked) game.block(blocked);
      frozen = blocked;
      seats = members;
      syncPhotos();
      if (!failed) world?.update(seats, screens);
      wake();
    },
    destroy() {
      controller.abort();
      observer.disconnect();
      for (const slot of fetches) slot.request?.abort();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      world?.dispose();
    },
  };
}
