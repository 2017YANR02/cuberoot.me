'use client';

import {
  TIMER_PRINT_DOCUMENT_COPY,
  timerEventPickerName,
  type EventId,
  type Solve,
} from '@cuberoot/shared/timer';
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactPortal,
} from 'react';
import { createPortal } from 'react-dom';

import type { TimerPrintDocument as TimerPrintDocumentComponent } from './TimerPrintDocument';

export interface TimerPrintControllerHandle {
  print(): void;
}

export interface TimerPrintControllerProps {
  /** Resolve the displayed time when print is requested so running ticks need not re-render callers. */
  currentResult: string | (() => string);
  currentScramble: string;
  /** Resolve localized metadata when print is requested, then freeze it. */
  currentScrambleSource?: string | (() => string);
  event: EventId;
  language: 'en' | 'zh';
  onError?: () => void;
  sessionName?: string;
  solves: readonly Solve[];
  transport: (title: string) => Promise<void> | void;
}

interface TimerPrintSnapshot extends Omit<TimerPrintControllerProps, 'currentResult' | 'currentScrambleSource'> {
  Document: typeof TimerPrintDocumentComponent;
  currentResult: string;
  currentScrambleSource?: string;
  generatedAt: number;
  solves: Solve[];
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/**
 * Shared print lifecycle for Web, Android and iOS. The expensive report only
 * exists after a user request; it is frozen, portaled to body, allowed to lay
 * out, then handed to the host's thin print transport.
 */
export const TimerPrintController = forwardRef<
  TimerPrintControllerHandle,
  TimerPrintControllerProps
>(function TimerPrintController(props, ref): ReactPortal | null {
  const latestRef = useRef(props);
  const mountedRef = useRef(false);
  const printingRef = useRef(false);
  const [snapshot, setSnapshot] = useState<TimerPrintSnapshot | null>(null);
  useLayoutEffect(() => { latestRef.current = props; });
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      printingRef.current = false;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    print() {
      if (printingRef.current) return;
      const latest = latestRef.current;
      const result = latest.currentResult;
      const currentResult = typeof result === 'function' ? result() : result;
      const source = latest.currentScrambleSource;
      const currentScrambleSource = typeof source === 'function' ? source() : source;
      const generatedAt = Date.now();
      const solves = latest.solves.map((solve) => ({ ...solve }));
      printingRef.current = true;
      void import('./TimerPrintDocument').then(({ TimerPrintDocument }) => {
        if (!mountedRef.current) return;
        setSnapshot({
          ...latest,
          Document: TimerPrintDocument,
          currentResult,
          currentScrambleSource,
          generatedAt,
          solves,
        });
      }).catch(() => {
        printingRef.current = false;
        if (!mountedRef.current) return;
        latest.onError?.();
      });
    },
  }), []);

  useEffect(() => {
    if (!snapshot) return;
    let cancelled = false;
    const body = document.body;

    const run = async () => {
      body.classList.add('timer-printing');
      await nextAnimationFrame();
      await nextAnimationFrame();
      await document.fonts?.ready;
      await nextAnimationFrame();
      if (cancelled) return;

      const copy = TIMER_PRINT_DOCUMENT_COPY[snapshot.language];
      const title = `${copy.timer} ${timerEventPickerName(snapshot.event, snapshot.language)}`;
      await snapshot.transport(title);
    };

    void run()
      .catch(() => snapshot.onError?.())
      .finally(() => {
        body.classList.remove('timer-printing');
        printingRef.current = false;
        if (!cancelled) setSnapshot(null);
      });

    return () => {
      cancelled = true;
      body.classList.remove('timer-printing');
      printingRef.current = false;
    };
  }, [snapshot]);

  if (!snapshot || typeof document === 'undefined') return null;
  const PrintDocument = snapshot.Document;
  return createPortal(
    <div className="timer-print-portal">
      <PrintDocument
        currentResult={snapshot.currentResult}
        currentScramble={snapshot.currentScramble}
        currentScrambleSource={snapshot.currentScrambleSource}
        event={snapshot.event}
        generatedAt={snapshot.generatedAt}
        language={snapshot.language}
        sessionName={snapshot.sessionName}
        solves={snapshot.solves}
      />
    </div>,
    document.body,
  );
});
