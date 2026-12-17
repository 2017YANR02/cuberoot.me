import type { FactoryChoice } from '../factorySelection';
import { createUnboxAudio } from './unboxAudio';
import { createUnboxScene } from './unboxScene';
import { centerView } from './framing';
import { createRetailScene } from './pack/retailScene';
import { programFor } from './program';
import type { DetailPose } from './inspection';

type Events = {
  position: (seconds: number) => void;
  playing: (play: boolean) => void;
  detail: (part: string) => void;
  page: (page: number) => void;
  finish: () => void;
  fail: (error: unknown) => void;
};

const limit = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function createPlayer(canvas: HTMLCanvasElement, choice: FactoryChoice, events: Events, program = programFor(choice), plainCaps = false) {
  const { duration, layTime, retail, pickStart, pickEnd } = program;
  let frame = 0;
  let time = 0, last = 0, reported = 0;
  let speed = 1;
  let active = false, audible = false, disposed = false;
  let focus = '';
  const pose: DetailPose = { open: 0, flip: 0, page: -1 };
  let transition: { from: number; to: number; key: 'open' | 'flip'; start: number } | undefined;
  let orbit = { ...centerView };
  const audio = createUnboxAudio(choice.edition.id, program.cues);
  const scene = retail ? createRetailScene(canvas, choice, invalidate, retail.spec, retail.plan, plainCaps)
    : createUnboxScene(canvas, choice, invalidate, plainCaps);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function motionMs() {
    if (focus === 'manual') return 820;
    if (retail && focus === 'carton') return 1050;
    const item = retail?.plan.parts.find(p => p.id === focus);
    return item && (item.kind === 'case' || item.kind === 'charger') ? 790 : 470;
  }

  function invalidate() {
    if (!frame && !disposed) frame = requestAnimationFrame(draw);
  }
  function draw(now: number) {
    frame = 0;
    if (transition) {
      const u = limit((now - transition.start) / motionMs(), 0, 1);
      pose[transition.key] = transition.from + (transition.to - transition.from) * u * u * (3 - 2 * u);
      if (u === 1) transition = undefined;
      else invalidate();
    }
    if (active && last) {
      const previous = time;
      // Heavy shader compilation and dropped frames should not jump past a
      // reveal, nor play all missed sounds when a tab becomes visible again.
      time = Math.min(duration, time + limit(now - last, 0, 83) * .001 * speed);
      if (audible) audio.advance(previous, time, speed);
    }
    last = active ? now : 0;
    try { scene.render(time, orbit, focus, pose); }
    catch (error) { pause(); events.fail(error); return; }
    if (!active) return;
    if (now - reported > 62 || time === duration) {
      reported = now;
      events.position(time);
    }
    if (time < duration) invalidate();
    else {
      pause();
      events.finish();
    }
  }
  function pause() {
    if (active) {
      active = false;
      events.playing(false);
      events.position(time);
    }
    last = 0;
    audio.stop();
  }
  function setSound(enabled: boolean) {
    audible = enabled;
    if (!enabled) audio.stop();
    else if (active) audio.resume();
  }
  function center() {
    orbit = { ...centerView };
    invalidate();
  }
  function jump(seconds: number, part = '') {
    pause();
    transition = undefined;
    pose.page = -1;
    events.page(-1);
    pose.open = part === 'stickers' || part === 'film' ? 1 : 0;
    pose.flip = 0;
    time = limit(seconds, 0, duration);
    events.position(time);
    focus = part;
    events.detail(focus);
    center();
  }
  function play(restart = false) {
    if (restart || time === duration) jump(0);
    if (focus) jump(layTime);
    if (audible) audio.resume();
    active = true;
    events.playing(true);
    center();
  }
  function detail(part: string) {
    jump(time, part);
  }
  function adjust(key: 'open' | 'flip' | 'page', to: number, english?: boolean) {
    if (transition && transition.key !== key) pose[transition.key] = transition.to;
    transition = undefined;
    if (english != null) pose.flip = Number(english);
    if (key === 'page' || reduced.matches || pose.page >= 0) {
      pose[key] = to;
    } else {
      transition = { from: pose[key], to, key, start: performance.now() };
    }
    if (audible && key !== 'page') audio.handle(program.soundOf(focus), key, to, transition ? motionMs() / 1000 : 0);
    if (key === 'open') pose.page = -1;
    events.page(pose.page);
    center();
  }

  const pointers = new Map<number, { x: number; y: number }>();
  let travel = 0;
  function gap() {
    const [a, b] = pointers.values();
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
  function turn(dx: number, dy: number) {
    pause();
    orbit.yaw -= dx;
    orbit.pitch = limit(orbit.pitch + dy, -Math.PI, Math.PI / 2);
    invalidate();
  }
  function zoom(scale: number) {
    pause();
    orbit.zoom = limit(orbit.zoom * scale, .68, 2.75);
    invalidate();
  }
  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    if (!pointers.size) travel = 0;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    pause();
  }
  function move(e: PointerEvent) {
    const point = pointers.get(e.pointerId);
    if (!point) return;
    const before = gap();
    const dx = e.clientX - point.x, dy = e.clientY - point.y;
    travel += Math.abs(dx) + Math.abs(dy);
    if (travel < 4) return;
    point.x = e.clientX;
    point.y = e.clientY;
    if (before > 0) zoom(gap() / before);
    else {
      const sensitivity = 4.5 / Math.max(180, Math.min(canvas.clientHeight, canvas.clientWidth));
      turn(dx * sensitivity, dy * sensitivity);
    }
  }
  function up(e: PointerEvent) {
    if (!pointers.delete(e.pointerId)) return;
    if (e.type !== 'pointerup' || pointers.size || travel >= 4) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * 2 - 1;
    const y = 1 - (e.clientY - rect.top) / rect.height * 2;
    if (focus === 'manual' && pose.open === 1 && !transition) {
      const panel = scene.pickPanel(x, y, pose.flip);
      if (panel != null) adjust('page', pose.page === -1 ? panel : -1);
      return;
    }
    if (focus !== 'kit' && (focus || time < pickStart || time > pickEnd)) return;
    const picked = scene.pickAt(x, y);
    if (picked) detail(picked);
  }
  function wheel(e: WheelEvent) {
    e.preventDefault();
    zoom(Math.exp(-limit(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -120, 120) * .0017));
  }
  function key(e: KeyboardEvent) {
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    switch (e.key) {
      case ' ': if (!focus) active ? pause() : play(); break;
      case 'ArrowLeft': turn(-.25, 0); break;
      case 'ArrowRight': turn(.25, 0); break;
      case 'ArrowUp': turn(0, .25); break;
      case 'ArrowDown': turn(0, -.25); break;
      case '+': case '=': zoom(1.13); break;
      case '-': zoom(1 / 1.13); break;
      case 'Home': center(); break;
      default: return;
    }
    e.preventDefault();
    e.stopPropagation();
  }

  const observer = new ResizeObserver(() => {
    scene.resize(canvas.clientWidth, canvas.clientHeight);
    invalidate();
  });
  observer.observe(canvas);
  scene.resize(canvas.clientWidth, canvas.clientHeight);
  const controller = new AbortController();
  const opts = { signal: controller.signal };
  canvas.addEventListener('pointerdown', down, opts);
  canvas.addEventListener('pointermove', move, opts);
  canvas.addEventListener('pointerup', up, opts);
  canvas.addEventListener('lostpointercapture', up, opts);
  canvas.addEventListener('wheel', wheel, { ...opts, passive: false });
  canvas.addEventListener('keydown', key, opts);
  reduced.addEventListener('change', pause, opts);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, opts);
  invalidate();

  function dispose() {
    disposed = true;
    cancelAnimationFrame(frame);
    controller.abort();
    observer.disconnect();
    audio.dispose();
    scene.dispose();
  }

  return {
    pause, play, setSound, jump, center, detail, adjust, dispose,
    preview(next: FactoryChoice | null) { scene.preview(next ?? choice); invalidate(); },
    rate(value: number) { speed = value; },
    start() { if (!reduced.matches && !document.hidden) play(); },
  };
}
