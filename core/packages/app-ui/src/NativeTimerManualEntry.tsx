import {
  checkTimerFmcSolvedness,
  createTimerManualEntryDraft,
  timerManualEntryKind,
  timerManualEntryPenalties,
  validateTimerManualEntry,
  type TimerManualEntryDraft,
  type TimerManualEntryValue,
  type TimerFmcSolvedness,
} from '@cuberoot/shared/timer';
import { TimerManualEntryModal, type TimerManualEntryLabels } from '@cuberoot/timer-ui';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import type { InstalledAppListener } from './platform';

type DraftInput = Pick<TimerManualEntryDraft,
  'time' | 'penalty' | 'scramble' | 'comment' | 'fmcSolution' | 'fmcMoveCount' | 'mbldSolved' | 'mbldAttempted'>;
type Field = {
  key: Exclude<keyof DraftInput, 'penalty'>;
  label: string;
  placeholder: string;
  keyboard?: 'number' | 'time';
  multiline?: true;
  maxLength?: number;
};

interface SheetConfig {
  id: string;
  title: string;
  cancel: string;
  save: string;
  dark?: boolean;
  resultFields: Field[];
  notesFields: Field[];
  penalty?: string;
  penalties: readonly DraftInput['penalty'][];
}

interface SheetFeedback {
  canSave: boolean;
  message?: string;
  moveCount?: number;
  scramblePlaceholder?: string;
}

type SheetEvent = { id: string; type: 'dismiss' } | {
  id: string;
  type: 'change' | 'save';
  revision: number;
  input: DraftInput;
};

export interface ManualEntrySheetHost {
  present(config: SheetConfig): Promise<boolean>;
  update(data: SheetFeedback & { id: string; revision: number; saveFailed?: true }): Promise<void>;
  dismiss(id: string): Promise<void>;
  addListener(listener: (event: SheetEvent) => void): Promise<InstalledAppListener>;
}

type Props = Omit<ComponentProps<typeof TimerManualEntryModal>, 'onSubmit'> & {
  host: ManualEntrySheetHost;
  saveError: string;
  dark?: boolean;
  onSubmit(value: TimerManualEntryValue): Promise<boolean>;
};

function isDocumentDark(): boolean {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  const scheme = typeof getComputedStyle === 'function'
    ? getComputedStyle(root).getPropertyValue('--site-color-scheme').trim()
    : '';
  if (scheme === 'dark') return true;
  if (scheme === 'light') return false;
  if (root.dataset.theme === 'dark') return true;
  if (root.dataset.theme === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches === true;
}

function sheetConfig(
  id: string,
  draft: TimerManualEntryDraft,
  labels: TimerManualEntryLabels,
  options: { dark?: boolean; fixedScramble?: boolean; commentMaxLength?: number },
): SheetConfig {
  const kind = timerManualEntryKind(draft.event);
  const time: Field = { key: 'time', label: labels.time, placeholder: labels.timePlaceholder, keyboard: 'time' };
  const resultFields: Field[] = kind === 'fmc' ? [
    { key: 'fmcSolution', label: labels.fmcSolution, placeholder: labels.fmcSolutionPlaceholder, multiline: true },
    { key: 'fmcMoveCount', label: labels.fmcMoveCount, placeholder: labels.fmcMoveCountPlaceholder, keyboard: 'number' },
  ] : kind === 'mbld' ? [
    { key: 'mbldSolved', label: labels.solved, placeholder: labels.solvedPlaceholder, keyboard: 'number' },
    { key: 'mbldAttempted', label: labels.attempted, placeholder: labels.attemptedPlaceholder, keyboard: 'number' },
    { ...time, label: labels.mbldTime, placeholder: labels.mbldTimePlaceholder },
  ] : [time];
  const notesFields: Field[] = [
    ...(!options.fixedScramble
      ? [{ key: 'scramble' as const, label: labels.scramble, placeholder: draft.currentScramble, multiline: true as const }]
      : []),
    {
      key: 'comment',
      label: kind === 'fmc' ? labels.fmcComment : labels.comment,
      placeholder: labels.commentPlaceholder,
      multiline: true,
      ...(options.commentMaxLength !== undefined && options.commentMaxLength > 0
        ? { maxLength: options.commentMaxLength }
        : {}),
    },
  ];
  return {
    id,
    title: labels.title,
    cancel: labels.cancel,
    save: labels.save,
    dark: options.dark ?? isDocumentDark(),
    resultFields,
    notesFields,
    penalty: kind === 'mbld' ? undefined : labels.penalty,
    penalties: timerManualEntryPenalties(kind),
  };
}

function buildDraft(
  base: TimerManualEntryDraft,
  input: Partial<DraftInput>,
  props: Pick<Props, 'event' | 'currentScramble' | 'fixedScramble' | 'commentMaxLength'>,
): TimerManualEntryDraft {
  const rawComment = input.comment ?? base.comment;
  const comment = props.commentMaxLength !== undefined && props.commentMaxLength > 0
    ? rawComment.slice(0, props.commentMaxLength)
    : rawComment;
  return {
    ...base,
    ...input,
    event: props.event,
    currentScramble: props.currentScramble,
    scramble: props.fixedScramble ? '' : (input.scramble ?? base.scramble),
    comment,
  };
}

let nextSheet = 0;

export function NativeTimerManualEntry({ host, saveError, ...props }: Props) {
  const latest = useRef(props);
  latest.current = props;
  const [fallback, setFallback] = useState(false);
  const sheetStateRef = useRef<{
    active: boolean;
    id: string;
    initial: TimerManualEntryDraft;
    latestRevision: number;
    latestInput: Partial<DraftInput>;
    feedbackGeneration: number;
    sync(): void;
  } | null>(null);

  useEffect(() => {
    const id = String(++nextSheet);
    const { currentScramble, dark, event, labels, fixedScramble, commentMaxLength } = latest.current;
    const initial = createTimerManualEntryDraft(event, currentScramble);
    let saving = false;
    let checkTimer: ReturnType<typeof setTimeout> | undefined;
    let verified: { scramble: string; solution: string; status: TimerFmcSolvedness } | undefined;
    const state = {
      active: true,
      id,
      initial,
      latestRevision: 0,
      latestInput: {} as Partial<DraftInput>,
      feedbackGeneration: 0,
      sync: () => undefined as void,
    };

    const evaluateAndSend = (
      mode: 'change' | 'save' | 'sync',
      revision: number,
      input: Partial<DraftInput>,
      scramblePlaceholder?: string,
    ) => {
      const currentProps = latest.current;
      const currentLabels = currentProps.labels;
      clearTimeout(checkTimer);
      const generation = ++state.feedbackGeneration;
      const draft = buildDraft(state.initial, input, currentProps);
      const validation = validateTimerManualEntry(draft);
      const canSave = validation.value !== null;
      const parsed = validation.fmc;
      const moveCount = parsed?.kind === 'parsed' ? parsed.count : undefined;
      const update = (feedback: SheetFeedback & { saveFailed?: true }) => {
        if (state.active && generation === state.feedbackGeneration) {
          void host.update({
            id,
            revision,
            moveCount,
            ...(scramblePlaceholder !== undefined ? { scramblePlaceholder } : {}),
            ...feedback,
          }).catch(() => {});
        }
      };

      const retry = mode === 'save' ? { saveFailed: true as const } : {};
      if (parsed?.kind === 'parsed' && validation.value?.penalty === 'ok') {
        const scramble = draft.scramble.trim() || currentProps.currentScramble;
        const solution = parsed.normalized;
        const report = (status: TimerFmcSolvedness) => {
          const label = status === 'solved' ? currentLabels.fmcSolved
            : status === 'unsolved' ? currentLabels.fmcUnsolved : currentLabels.fmcUnchecked;
          update({ canSave: status === 'solved', message: label(parsed.count), ...retry });
        };
        // An old enabled button must never authorize a different draft or a new scramble.
        if (verified?.scramble !== scramble || verified.solution !== solution) {
          update({ canSave: false, message: currentLabels.fmcChecking(parsed.count), ...retry });
          checkTimer = setTimeout(async () => {
            const status = await checkTimerFmcSolvedness(scramble, parsed).catch(() => 'unchecked' as const);
            if (!state.active || generation !== state.feedbackGeneration) return;
            if (status !== 'unchecked') verified = { scramble, solution, status };
            report(status);
          }, 200);
          return;
        }
        if (mode !== 'save' || verified.status !== 'solved') {
          report(verified.status);
          return;
        }
      }

      if (mode === 'save' && validation.value) {
        if (saving) return;
        saving = true;
        const failed = () => {
          saving = false;
          update({ canSave, message: saveError, saveFailed: true });
        };
        void currentProps.onSubmit(validation.value).then(saved => {
          if (!saved) failed();
        }).catch(failed);
        return;
      }

      if (parsed?.kind === 'invalid') {
        update({ canSave, message: currentLabels.fmcInvalidToken(parsed.token), ...retry });
      } else if (validation.error) {
        const touched = validation.kind === 'time' ? draft.time.length > 0
          : validation.kind === 'fmc' ? draft.fmcSolution.length + draft.fmcMoveCount.length > 0
          : draft.mbldSolved.length + draft.mbldAttempted.length + draft.time.length > 0;
        update({ canSave, message: touched || mode === 'save' ? currentLabels.error(validation.error) : undefined, ...retry });
      } else if (validation.mbld) {
        const result = validation.mbld;
        update({ canSave, message: [
          result.result, currentLabels.mbldPoints(result.points), ...(result.dnf ? [currentLabels.mbldDnf] : []),
        ].join(' ') });
      } else {
        update({ canSave });
      }
    };

    state.sync = () => {
      if (!state.active) return;
      evaluateAndSend('sync', state.latestRevision, state.latestInput, latest.current.currentScramble);
    };
    sheetStateRef.current = state;

    const subscription = host.addListener(message => {
      if (!state.active || message.id !== id) return;
      if (message.type === 'dismiss') {
        latest.current.onClose();
        return;
      }
      const { revision } = message;
      if (revision < state.latestRevision) return;
      state.latestRevision = revision;
      state.latestInput = message.input;
      evaluateAndSend(message.type, revision, message.input);
    });

    void subscription.then(async () => {
      if (state.active && !(await host.present(sheetConfig(id, initial, labels, { dark, fixedScramble, commentMaxLength }))) && state.active) {
        setFallback(true);
      }
    }).catch(() => { if (state.active) setFallback(true); });

    return () => {
      clearTimeout(checkTimer);
      state.active = false;
      if (sheetStateRef.current === state) sheetStateRef.current = null;
      void subscription.then(handle => handle.remove()).catch(() => {});
      void host.dismiss(id).catch(() => {});
    };
  }, [host, saveError, props.event, props.fixedScramble, props.commentMaxLength]);

  useEffect(() => {
    sheetStateRef.current?.sync();
  }, [props.currentScramble]);

  return fallback ? <TimerManualEntryModal {...props} /> : null;
}
