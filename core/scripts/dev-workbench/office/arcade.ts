import type { Member } from './contract.ts';
import type { createFoley } from './foley.ts';
import type { Point } from './navigation.ts';
import type { Gun } from './arcade-weapons.ts';
import { knockoutDuration } from './knockout.ts';
import { paintArcade } from './arcade-paint.ts';
import { called } from './local.ts';

// A purely local game. No task mutation, cancellation or message API belongs here.
export type Recipe = 'espresso' | 'latte' | 'mocha';
export type Target = { member: Member; point: Point; radius: number; direction: Point; label?: Point };
export type Field = { origin: Point; feet: Point; targets: Target[]; first: boolean; scale: number; cafe?: Point };
type Host = {
  stage: HTMLElement;
  project: () => Field;
  wake: () => void;
  occupied: () => boolean;
  cafe: () => void;
  rotate?: (dx: number, dy: number) => void;
  overview?: () => void;
  audio: ReturnType<typeof createFoley>;
};
export type Hit = { at: number; laser: boolean; dx: number; dy: number };
type Shot = {
  gun: Gun;
  at: number;
  until: number;
  from: Point;
  to: Point;
  victim?: Target;
  combo: number;
  correct: boolean;
};
type Counter = { at: number; from: Point; to: Point; feet: Point; id: string };
type Miss = { member: Member; n: number };
type Score = { score: number; hits: number; best: number; mistakes: Miss[]; defeated: boolean; record: number };
type Match = {
  score: number;
  hits: number;
  streak: number;
  best: number;
  started: number;
  clock: number;
  next: number;
  shields: number;
  bonus: number;
  misses: Map<string, Miss>;
  focus?: Member;
  last?: string;
  rewardUntil: number;
};
export type HUD = {
  gun?: Gun;
  rounds: number;
  reload: boolean;
  streak: number;
  points: number;
  challenge?: { seconds: number; focus?: Member; shield: number; boost: boolean };
  result?: Score;
  boost: number;
  gift?: string;
  recipe: Recipe;
};
export type Snapshot = {
  now: number;
  gun?: Gun;
  aim: Point;
  pointed?: Target;
  shots: Shot[];
  bolts: Counter[];
  streak: number;
  kick: number;
  loading: number;
  damaged: number;
  reduce: boolean;
  blink: boolean;
  field: Field;
  down: Map<string, Hit>;
  gift?: string;
};
export const capacity = 6;
const reloadMs = 880;
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const point = (x: number, y: number) => ({ x, y });
const unit = (p: Point) => Math.hypot(p.x, p.y) || 1;
const duration = knockoutDuration * 1000;

export class OfficeGame {
  readonly down = new Map<string, Hit>();
  private host?: Host;
  private canvas?: HTMLCanvasElement;
  private frozen = false;
  private pointer?: Point;
  private kickAt = -Infinity;
  private nextShot = 0;
  private magazine = capacity;
  private reloadAt = 0;
  private bolts: Counter[] = [];
  private shots: Shot[] = [];
  private battle?: Match;
  private damaged = -Infinity;
  private points = 0;
  private streak = 0;
  private lastHit = -Infinity;
  private result?: Score;
  private weapon?: Gun;
  private anim = 0;
  private timer = 0;
  private lastKey = '';
  private lastDraw = 0;
  private started = -Infinity;
  private sipStarted = -Infinity;
  private boostStarted = -Infinity;
  private resumeOverview = false;
  private gift?: string;
  private listeners = new Set<() => void>();
  private reduce = matchMedia('(prefers-reduced-motion: reduce)');
  private view: HUD = { rounds: capacity, reload: false, streak: 0, points: 0, boost: 0, recipe: 'espresso' };
  private readonly store: string;
  constructor(project: string) {
    this.store = 'office.arcade.' + project;
    const recipe = localStorage.getItem(this.store + '.drink');
    if (recipe === 'mocha' || recipe === 'latte') this.view.recipe = recipe;
  }
  subscribe = (cb: () => void) => {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  };
  read = () => this.view;
  get armed() {
    return !!this.weapon;
  }
  get boosting() {
    return performance.now() - this.boostStarted < 25000;
  }
  get brewing() {
    const elapsed = performance.now() - this.started;
    return elapsed >= 6500 ? -1 : Math.min(1, elapsed / 2650);
  }
  get animating() {
    return this.down.size > 0 || this.drinking >= 0 || (this.brewing >= 0 && this.brewing < 1);
  }
  /** All three views use the same cup. Returning from a dialog must not restart a sip. */
  get drinking() {
    const seconds = (performance.now() - this.sipStarted) / 1000;
    return seconds >= 0 && seconds < 4.6 ? seconds : -1;
  }
  stopDrinking = () => {
    this.sipStarted = -Infinity;
  };
  takeCup = () => {
    if (this.battle) return;
    this.boostStarted = performance.now();
    this.publish(true);
    this.wake();
  };
  drink = () => {
    if (this.battle || this.drinking >= 0 || performance.now() - this.started < 2650) return;
    this.sipStarted = performance.now();
    this.takeCup();
    this.host?.wake();
  };
  get playing() {
    return !!this.battle;
  }
  ko(member?: Member) {
    const hit = member && this.down.get(member.id);
    if (!hit) return;
    const time = (performance.now() - hit.at) / 1000;
    if (time < 0 || time >= knockoutDuration) return;
    return { ...hit, time: this.reduce.matches ? 2.8 : time };
  }
  serve = (kind?: Recipe) => {
    // Switching drinks previews another extraction, not a stack of shield refills.
    const refill = this.battle && !kind && !this.boosting;
    this.resumeOverview = !!this.battle;
    kind ??= this.view.recipe;
    this.started = performance.now();
    this.stopDrinking();
    if (this.battle) this.boostStarted = this.started;
    this.gift = undefined;
    this.view = { ...this.view, recipe: kind };
    localStorage.setItem(this.store + '.drink', kind);
    if (this.battle && refill) {
      this.battle.shields = Math.min(5, this.battle.shields + 2);
      this.battle.bonus = 1;
    }
    this.host?.audio.play('brew', 0);
    this.host?.audio.play('coffee', 0);
    this.publish(true);
    this.wake();
    this.host?.wake();
  };
  deliver = (member: Member) => {
    this.boostStarted = performance.now();
    this.gift = member.id;
    this.publish(true);
    this.wake();
  };
  private publish(force = false) {
    const now = performance.now();
    const remaining = Math.max(0, Math.ceil((this.boostStarted + 25000 - now) / 1000));
    if (!remaining) this.gift = undefined;
    const b = this.battle;
    const seconds = b ? Math.max(0, Math.ceil((45000 - b.clock) / 1000)) : 0;
    const key = [
      this.weapon,
      this.magazine,
      this.reloadAt,
      this.streak,
      this.points,
      !!b,
      seconds,
      b?.focus?.id,
      b?.shields,
      b?.score,
      !!this.result,
      remaining,
      this.gift,
    ].join('/');
    if (!force && this.lastKey === key) return;
    this.lastKey = key;
    this.view = {
      gun: this.weapon,
      rounds: this.magazine,
      reload: !!this.reloadAt,
      streak: this.streak,
      points: b?.score ?? this.points,
      challenge: b ? { seconds, focus: b.focus, shield: b.shields, boost: !!b.bonus } : undefined,
      result: this.result,
      boost: remaining,
      gift: this.gift,
      recipe: this.view.recipe,
    };
    for (const cb of this.listeners) cb();
  }
  attach(host: Host, signal: AbortSignal) {
    this.host = host;
    this.canvas = host.stage.querySelector<HTMLCanvasElement>('.arcade-screen')!;
    this.frozen = false;
    this.pointer = undefined;
    this.lastDraw = performance.now();
    const visibility = () => {
      cancelAnimationFrame(this.anim);
      this.anim = 0;
      this.lastDraw = performance.now();
      if (!document.hidden) this.wake();
    };
    document.addEventListener('visibilitychange', visibility, { signal });
    window.addEventListener('keydown', this.key, { capture: true, signal });
    const screen = this.canvas;
    const location = (e: PointerEvent) => {
      const r = screen.getBoundingClientRect();
      return point(e.clientX - r.left, e.clientY - r.top);
    };
    let drag: { id: number; start: Point; last: Point; moved: boolean } | undefined;
    screen.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        this.pointer = location(e);
        screen.setPointerCapture(e.pointerId);
        drag = { start: this.pointer, last: this.pointer, id: e.pointerId, moved: false };
        this.wake();
        e.preventDefault();
      },
      { signal }
    );
    screen.addEventListener(
      'pointermove',
      (e) => {
        this.pointer = location(e);
        if (drag && drag.id === e.pointerId && host.rotate && (drag.moved || gap(this.pointer, drag.start) > 7)) {
          drag.moved = true;
          host.rotate(this.pointer.x - drag.last.x, this.pointer.y - drag.last.y);
          drag.last = this.pointer;
        }
        this.wake();
      },
      { signal }
    );
    screen.addEventListener(
      'pointerup',
      (e) => {
        if (drag?.id !== e.pointerId) return;
        this.pointer = location(e);
        if (!drag.moved && !e.shiftKey && !e.ctrlKey) this.fire();
        drag = undefined;
      },
      { signal }
    );
    screen.addEventListener(
      'pointercancel',
      () => {
        drag = undefined;
      },
      { signal }
    );
    screen.addEventListener(
      'pointerleave',
      () => {
        if (!drag) this.pointer = undefined;
      },
      { signal }
    );
    signal.addEventListener(
      'abort',
      () => {
        if (this.host !== host) return;
        cancelAnimationFrame(this.anim);
        this.anim = 0;
        clearTimeout(this.timer);
        this.host = undefined;
        this.canvas = undefined;
        this.shots = [];
        this.bolts = [];
        this.battle = undefined;
        this.stopDrinking();
        this.resumeOverview = false;
        this.weapon = undefined;
        this.result = undefined;
        this.publish();
      },
      { once: true }
    );
    this.publish(true);
    this.wake();
  }
  block(value: boolean) {
    this.frozen = value;
    this.lastDraw = performance.now();
    if (value && !this.battle) this.equip(undefined);
    if (!value && this.resumeOverview) {
      this.resumeOverview = false;
      if (this.battle) {
        this.bolts = [];
        this.battle.next = this.battle.clock + 2150;
        this.host?.overview?.();
      }
    }
    this.wake();
  }
  private key = (e: KeyboardEvent) => {
    if (
      this.frozen ||
      e.repeat ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.isComposing ||
      e.defaultPrevented ||
      document.querySelector('dialog[open]') ||
      (e.target instanceof HTMLElement && e.target.closest('input,textarea,select,[contenteditable]'))
    )
      return;
    if (e.code === 'KeyK') this.cafe();
    else if (e.code === 'KeyQ') this.equip(this.weapon === 'pistol' ? 'laser' : 'pistol');
    else if (e.code === 'KeyL') this.equip('laser');
    else if (e.code === 'KeyJ') this.battle ? this.finish() : this.start();
    else if (e.code === 'Escape' && (this.weapon || this.result)) this.holster();
    else if (e.code === 'KeyX' && this.weapon) this.reload();
    else if (e.code === 'Space' && this.weapon) this.fire();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  cafe = () => {
    if (this.frozen) return;
    if (!this.battle) this.equip(undefined);
    this.host?.cafe();
  };
  equip = (gun?: Gun) => {
    if (gun) this.stopDrinking();
    this.weapon = gun;
    this.result = undefined;
    if (gun) {
      this.host?.audio.play('reload', 0.17);
      this.host?.wake();
    } else this.shots = [];
    this.publish(true);
    this.wake();
  };
  holster = () => {
    if (this.battle) return this.finish();
    this.equip(undefined);
  };
  private available(field: Field) {
    return field.targets.filter((t) => !this.down.has(t.member.id));
  }
  start = () => {
    if (!this.host || this.frozen) return;
    if (!this.host.occupied()) {
      this.equip(this.weapon ?? 'pistol');
      return;
    }
    this.host.overview?.();
    this.down.clear();
    this.bolts = [];
    this.shots = [];
    this.magazine = capacity;
    this.reloadAt = 0;
    this.streak = 0;
    this.damaged = -Infinity;
    this.battle = {
      clock: 0,
      started: performance.now(),
      next: 2150,
      shields: this.boosting ? 5 : 3,
      bonus: this.boosting ? 1 : 0,
      score: 0,
      hits: 0,
      streak: 0,
      best: 0,
      misses: new Map(),
      rewardUntil: 0,
    };
    this.equip(this.weapon ?? 'pistol');
  };
  finish = () => {
    const b = this.battle;
    if (!b) return;
    const record = Math.max(Number(localStorage.getItem(this.store) || 0), b.score);
    localStorage.setItem(this.store, String(record));
    this.battle = undefined;
    this.weapon = undefined;
    this.shots = [];
    this.bolts = [];
    this.result = {
      record,
      score: b.score,
      best: b.best,
      hits: b.hits,
      defeated: b.shields === 0,
      mistakes: [...b.misses.values()].sort((a, z) => z.n - a.n).slice(0, 3),
    };
    this.publish(true);
    this.wake();
  };
  reload = () => {
    if (this.weapon !== 'pistol' || this.reloadAt || this.magazine === capacity) return;
    this.reloadAt = performance.now() + reloadMs;
    this.host?.audio.play('reload', 0.07);
    this.wake();
    this.publish();
  };
  private aimed(field: Field, p: Point) {
    let closest: Target | undefined;
    let distance = 1;
    for (const t of field.targets) {
      const body = gap(p, t.point) / Math.max(18, t.radius);
      const tag = t.label
        ? Math.hypot(
            (p.x - t.label.x) / Math.min(73, 28 + Array.from(called(t.member)).length * 7),
            (p.y - t.label.y) / 18
          )
        : Infinity;
      const score = Math.min(body, tag);
      if (score < distance) {
        closest = t;
        distance = score;
      }
    }
    return closest;
  }
  // Look up only a hit on the visible game canvas. The UI opens the usual
  // composer, which still requires an explicit send and checks the recipient.
  contact(x: number, y: number) {
    if (this.frozen || !this.weapon || !this.host || !this.canvas) return;
    const r = this.canvas.getBoundingClientRect();
    return this.aimed(this.host.project(), point(x - r.left, y - r.top))?.member;
  }
  private aimPoint() {
    return this.pointer ?? point(this.host!.stage.clientWidth / 2, this.host!.stage.clientHeight * 0.47);
  }
  private fire() {
    const now = performance.now();
    const gun = this.weapon;
    if (!this.host || !gun || this.frozen || now < this.nextShot) return;
    const laser = gun === 'laser';
    if (!laser && (!this.magazine || this.reloadAt)) return this.reload();
    const field = this.host.project(),
      aim = this.aimPoint();
    const t = this.aimed(field, aim);
    const victim = t && !this.down.has(t.member.id) ? t : undefined;
    this.nextShot = now + (laser ? 370 : 165);
    this.kickAt = now;
    if (!laser && --this.magazine === 0) this.reload();
    const hit = !!victim;
    const b = this.battle;
    const correct = hit && (!b || b.focus?.id === victim.member.id);
    const end = victim?.point ?? aim;
    const ms = laser || this.reduce.matches ? 0 : Math.min(185, 40 + gap(field.origin, end) * 0.145);
    const pan = Math.min(0.67, Math.max(-0.67, end.x / Math.max(1, this.host.stage.clientWidth) - 0.5));
    this.host.audio.play(gun, pan);
    if (correct) {
      this.streak = now - this.lastHit < 3700 ? this.streak + 1 : 1;
      this.lastHit = now;
      if (b) {
        b.score += 100 + Math.min(9, b.streak++) * 25;
        b.hits++;
        b.best = Math.max(b.best, b.streak);
        b.last = victim.member.id;
        b.focus = undefined;
        b.rewardUntil = b.clock + 390;
        if (b.streak % 4 === 0) b.shields = Math.min(5, b.shields + 1);
      } else this.points += 100 + Math.min(this.streak - 1, 9) * 25;
    } else {
      this.streak = 0;
      if (b) {
        b.streak = 0;
        if (victim) {
          const id = victim.member.id;
          b.misses.set(id, { member: victim.member, n: 1 + (b.misses.get(id)?.n ?? 0) });
        }
      }
    }
    if (victim) {
      const v = victim.direction;
      this.down.set(victim.member.id, { laser, at: now + ms, dx: v.x / unit(v), dy: v.y / unit(v) });
      this.bolts = this.bolts.filter((f) => f.id !== victim.member.id);
      this.host.wake();
    }
    this.shots.push({
      at: now,
      until: now + ms,
      from: field.origin,
      to: end,
      victim,
      gun,
      combo: b?.streak ?? this.streak,
      correct,
    });
    this.publish();
    this.wake();
  }
  private advance(now: number, field: Field) {
    const b = this.battle;
    if (!b) return;
    b.clock += Math.max(0, Math.min(150, now - Math.max(b.started, this.lastDraw)));
    if (b.clock >= 45000 || !this.host?.occupied()) {
      this.finish();
      return;
    }
    const available = this.available(field);
    if (b.focus && !available.some((t) => t.member.id === b.focus?.id)) b.focus = undefined;
    if (!b.focus && b.clock > b.rewardUntil) {
      const fresh = available.filter((t) => t.member.id !== b.last);
      const list = fresh.length ? fresh : available;
      b.focus = list[Math.floor(Math.random() * list.length)]?.member;
    }
    if (b.clock >= b.next && available.length) {
      const src = available[Math.floor(Math.random() * available.length)];
      this.bolts.push({ at: b.clock, from: src.point, to: field.origin, feet: field.feet, id: src.member.id });
      b.next = b.clock + Math.max(1060, 2240 - b.clock / 42);
    }
    this.bolts = this.bolts.filter((bolt) => {
      if (b.clock - bolt.at < 1420) return true;
      if (gap(bolt.feet, field.feet) < 0.2) {
        b.shields--;
        this.damaged = now;
        this.host?.audio.play('bonk', -0.25);
        b.streak = this.streak = 0;
      }
      return false;
    });
    if (!b.shields) this.finish();
  }
  private wake = () => {
    if (this.anim || !this.host || document.hidden) return;
    clearTimeout(this.timer);
    this.anim = requestAnimationFrame(this.frame);
  };
  private frame = (now: number) => {
    this.anim = 0;
    if (!this.host || !this.canvas || document.hidden) return;
    if (this.reloadAt && now >= this.reloadAt) {
      this.magazine = capacity;
      this.reloadAt = 0;
    }
    for (const [id, hit] of this.down) {
      if (now >= hit.at + duration) {
        if (!this.frozen && now - hit.at - duration < 100) this.host.audio.play('spawn', 0);
        this.down.delete(id);
        this.host.wake();
      }
    }
    if (!this.battle && now - this.lastHit > 3700) this.streak = 0;
    this.shots = this.shots.filter((f) => now - f.until < 850);
    if (!this.boosting) this.gift = undefined;
    if (this.frozen) {
      this.lastDraw = now;
    } else {
      const field = this.host.project();
      this.advance(now, field);
      const p = this.aimPoint();
      const s = this.canvas;
      const w = this.host.stage.clientWidth,
        h = this.host.stage.clientHeight;
      const ratio = Math.min(2, devicePixelRatio || 1);
      if (w && h) {
        if (s.width !== Math.round(w * ratio) || s.height !== Math.round(h * ratio)) {
          s.width = Math.round(w * ratio);
          s.height = Math.round(h * ratio);
        }
        const c = s.getContext('2d')!;
        c.setTransform(ratio, 0, 0, ratio, 0, 0);
        c.clearRect(0, 0, w, h);
        if (this.weapon || this.down.size || this.gift) {
          const clock = this.battle?.clock ?? 0;
          paintArcade(c, w, h, {
            field,
            gun: this.weapon,
            now,
            aim: p,
            pointed: this.weapon ? this.aimed(field, p) : undefined,
            shots: this.shots,
            bolts: this.bolts.map((b) => ({ ...b, at: now - (clock - b.at) })),
            streak: this.streak,
            kick: Math.max(0, 1 - (now - this.kickAt) / 205),
            loading: this.reloadAt ? Math.max(0, 1 - (this.reloadAt - now) / reloadMs) : -1,
            damaged: now - this.damaged,
            reduce: this.reduce.matches,
            blink: !!this.battle,
            down: this.down,
            gift: this.gift,
          });
        }
      }
    }
    this.lastDraw = now;
    this.publish();
    if ((this.weapon && !this.frozen) || this.down.size || this.reloadAt) this.wake();
    else if (this.boosting) this.timer = window.setTimeout(this.wake, this.gift ? 110 : 480);
  };
}
