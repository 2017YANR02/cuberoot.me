import { createLiveTurnVoice, type TurnVoice } from '@cuberoot/puzzle-render-core/engine/nxn/turn-voice';
import { useCallback, useEffect, useRef } from 'react';
import { speedCubeTurnSamples, turnSampleRate } from '@cuberoot/puzzle-render-core/engine/nxn/turn-grain';

// One output for all mounted views, including multi-cube sessions. Never queue
// stale turns while the browser is waiting for a user gesture.
let context: AudioContext | undefined;
let users = 0;
let lastHit = -Infinity;
const banks: AudioBuffer[][] = [[], []];

function unlock() {
  if (document.hidden || context?.state === 'running') return;
  try {
    context ??= new AudioContext({ latencyHint: 'interactive' });
    if (context.state !== 'running') void context.resume().catch(() => {});
  } catch { /* Audio is optional on embedded hosts. */ }
}

function useTurnOutput(enabled: boolean) {
  const active = useRef(false);
  useEffect(() => {
    if (!enabled || typeof AudioContext === 'undefined') return;
    active.current = true;
    const events = ['pointerdown', 'keydown', 'touchend'] as const;
    if (++users === 1) {
      for (const event of events) window.addEventListener(event, unlock, true);
      if (navigator.userActivation?.hasBeenActive) unlock();
    }
    return () => {
      active.current = false;
      if (--users) return;
      for (const event of events) window.removeEventListener(event, unlock, true);
      void context?.close().catch(() => {});
      context = undefined;
      lastHit = -Infinity;
      banks.forEach(bank => { bank.length = 0; });
    };
  }, [enabled]);

  return active;
}

// Each visible cube owns its motion state, even when several share an output.
export function useTurnVoice(enabled: boolean) {
  const active = useTurnOutput(enabled);
  const voice = useRef<TurnVoice | null>(null);
  useEffect(() => () => {
    voice.current?.disconnect();
    voice.current = null;
  }, [enabled]);
  return useCallback(() => {
    if (!active.current || document.hidden || context?.state !== 'running') {
      voice.current?.reset();
      return;
    }
    try { return voice.current ??= createLiveTurnVoice(context); }
    catch { /* A host without Web Audio must still render the cube. */ }
  }, [active]);
}

// Static sticker diagrams have no animated layer to follow.
export function useCubeTurnSound(enabled: boolean) {
  const active = useTurnOutput(enabled);
  return useCallback((move?: string) => {
    if (!active.current || !move || !/^(?:\d+)?[URFDLBMESurfdlb]/.test(move) || document.hidden) return;
    unlock();
    const ctx = context;
    if (!ctx || ctx.state !== 'running') return;
    const gap = ctx.currentTime - lastHit;
    if (gap < .025) return;
    lastHit = ctx.currentTime;
    try {
      const fast = gap < .27;
      const bank = banks[Number(fast)];
      if (bank.length < 5) {
        const samples = speedCubeTurnSamples(fast);
        const buffer = ctx.createBuffer(1, samples.length, turnSampleRate);
        buffer.getChannelData(0).set(samples);
        bank.push(buffer);
      }
      const source = ctx.createBufferSource();
      source.buffer = bank[Math.floor(Math.random() * bank.length)];
      source.playbackRate.value = .96 + Math.random() * .08;
      source.connect(ctx.destination);
      source.start();
    } catch { /* A missing output device must not interrupt a solve. */ }
  }, []);
}
