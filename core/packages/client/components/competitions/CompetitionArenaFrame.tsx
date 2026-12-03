import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';
import { ClientLoadStatus } from '@/components/StartupStatus';
import './competition-arena.css';

const motion = { duration: 220, easing: 'cubic-bezier(.22, 1, .36, 1)' };

export function animateArenaMotion(node: HTMLElement, from: Keyframe, to: Keyframe) {
  if (typeof node.animate !== 'function' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  return node.animate([from, to], motion);
}

export function animateArenaPosition(node: HTMLElement, first: DOMRect, resize = false) {
  const last = node.getBoundingClientRect();
  if (!last.width || !last.height) return;
  const x = first.left - last.left;
  const y = first.top - last.top;
  const scale = resize ? first.width / last.width : 1;
  if (!x && !y && scale === 1) return;
  return animateArenaMotion(node,
    { transform: `translate(${x}px, ${y}px) scaleX(${scale})` },
    { transform: 'none' });
}

export function ArenaStageUpper({ children }: { children?: ReactNode }) {
  const upper = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = upper.current;
    const stage = node?.parentElement;
    if (!node || !stage || typeof ResizeObserver === 'undefined') return;
    let previous = node.offsetHeight;
    let animations: Animation[] = [];
    const observer = new ResizeObserver(() => {
      const height = node.offsetHeight;
      const difference = previous - height;
      previous = height;
      if (Math.abs(difference) <= 1) return;
      for (const animation of animations) animation.cancel();
      // Keep the inverse translation inside the space between tracks so an
      // expanding scramble never paints underneath the moving cube.
      const shift = Math.max(-4, Math.min(4, difference));
      animations = Array.from(stage.querySelectorAll<HTMLElement>(
        '.competition-stage-center, .competition-arena-duel-grid, .competition-stage-reading',
      )).flatMap(target => animateArenaMotion(target, { transform: `translateY(${shift}px)` }, { transform: 'none' }) ?? []);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      for (const animation of animations) animation.cancel();
    };
  }, []);
  return <div ref={upper} className="competition-stage-upper">{children}</div>;
}

export function ArenaStage({ duel = false, stage, support, coreRef, children, feedback }: {
  duel?: boolean; stage?: string; support?: ReactNode; coreRef?: Ref<HTMLDivElement>; children: ReactNode; feedback?: ReactNode;
}) {
  return <section className={duel ? 'competition-duel-stage' : 'competition-arena-stage'} data-stage={stage}>
    {support}
    <div ref={coreRef} className="competition-stage-core">{children}</div>
    {feedback}
  </section>;
}

export function ArenaDuelLayout({ smart, report, children }: { smart: boolean; report?: boolean; children: ReactNode }) {
  return <div className="competition-duel-layout" data-smart={smart || undefined} data-ordinary={!smart && !report || undefined}
    data-report={report || undefined} data-arena-content={!report || undefined}>{children}</div>;
}

export function CompetitionArenaFrame({ duel = false, stage, header, children, overlays, running, report, fitViewport }: {
  duel?: boolean; stage?: string; header?: ReactNode; children: ReactNode; overlays?: ReactNode; running?: boolean; report?: boolean; fitViewport?: boolean;
}) {
  const shell = useRef<HTMLDivElement>(null);
  const previous = useRef<DOMRect | null>(null);
  useLayoutEffect(() => {
    const content = shell.current?.querySelector<HTMLElement>('[data-arena-content]');
    if (!content) return;
    if (!report) {
      previous.current = content.getBoundingClientRect();
      return;
    }
    const first = previous.current;
    const last = content.getBoundingClientRect();
    const shift = first ? Math.max(-24, Math.min(24, first.top - last.top)) : 0;
    const animation = animateArenaMotion(content,
      { opacity: 0, transform: `translateY(${shift || 4}px)` },
      { opacity: 1, transform: 'none' });
    return () => animation?.cancel();
  }, [report]);
  return <div className={`competition-arena competition-arena--${duel ? 'duel' : 'ao5'}`}
    data-duel-stage={duel ? stage : undefined} data-running={running || undefined} data-fit-viewport={fitViewport || undefined} data-no-timer>
    <div ref={shell} className="competition-arena-shell">{header ?? <div aria-hidden="true" />}{children}</div>
    {overlays}
  </div>;
}

export function CompetitionArenaLoading({ duel = false }: { duel?: boolean }) {
  return <CompetitionArenaFrame duel={duel}>
    <div className="competition-arena-loading">
      <ClientLoadStatus label={duel ? { zh: '正在打开对战席…', en: 'Opening match…' } : { zh: '正在打开赛场…', en: 'Opening arena…' }} />
    </div>
  </CompetitionArenaFrame>;
}
