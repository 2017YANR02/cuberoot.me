/**
 * Tactile Web Audio synthesizer for Daily Cube turns, face-alignment chimes,
 * and solved prism chord. Pure synthesis, zero external audio assets.
 */
import type { FaceChar } from './daily-cube-engine';

const SOUND_PREF_KEY = 'cuberoot:daily-cube:sound';

const FACE_PITCH: Record<FaceChar, number> = {
  U: 1.08,
  D: 0.92,
  R: 1.02,
  L: 0.96,
  F: 1.05,
  B: 0.89,
};

class DailyCubeSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const stored = window.localStorage.getItem(SOUND_PREF_KEY);
        if (stored === '0') this.enabled = false;
      } catch { /* ignore storage restrictions */ }
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(SOUND_PREF_KEY, on ? '1' : '0');
      } catch { /* ignore */ }
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Crisp magnetic speedcube detent snap. */
  playTurn(face: FaceChar, doubleTurn = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitch = FACE_PITCH[face] * (0.97 + Math.random() * 0.06);

    const strike = (offset: number, gainScale: number) => {
      // Filtered noise transient (plastic slide + magnet latch)
      const len = Math.floor(ctx.sampleRate * 0.048);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 4.2);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1650 * pitch, now + offset);
      filter.Q.setValueAtTime(2.6, now + offset);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.22 * gainScale, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.045);

      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start(now + offset);

      // Magnetic housing body thump
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340 * pitch, now + offset);
      osc.frequency.exponentialRampToValueAtTime(140 * pitch, now + offset + 0.036);

      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.11 * gainScale, now + offset);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.04);

      osc.connect(oscGain).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.044);
    };

    strike(0, 1);
    if (doubleTurn) strike(0.062, 0.85);
  }

  /** Subtle warm chime when a full face aligns. */
  playFaceChime(solvedFaces: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = notes[Math.min(notes.length - 1, Math.max(0, solvedFaces - 1))];
    const now = ctx.currentTime + 0.05;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  /** Warm ascending harmonic arpeggio when the cube is solved. */
  playVictory(optimal: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const chord = optimal
      ? [523.25, 659.25, 783.99, 987.77, 1174.66] // Cmaj9 sparkle
      : [440.0, 554.37, 659.25, 880.0];           // A major triad
    const now = ctx.currentTime + 0.04;

    chord.forEach((freq, idx) => {
      const start = now + idx * 0.072;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      const overtone = ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.085, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.65);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.018, start);
      overGain.gain.exponentialRampToValueAtTime(0.0005, start + 0.32);

      osc.connect(gain).connect(ctx.destination);
      overtone.connect(overGain).connect(ctx.destination);
      osc.start(start);
      overtone.start(start);
      osc.stop(start + 0.68);
      overtone.stop(start + 0.36);
    });
  }

  playUndo(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.045);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }
}

export const dailyCubeSound = new DailyCubeSoundEngine();
