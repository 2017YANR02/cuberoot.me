'use client';

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type RefObject } from 'react';
import SettingsDialog from '@/components/SettingsDialog';
import { useT } from '@/hooks/useT';
import './platform-editor-leave.css';

type Edit = {
  busy?: boolean;
  dirty?: boolean;
  save?: () => boolean | Promise<boolean | undefined>;
  discard?: () => void;
  local?: boolean;
};
type Destination = () => void;
type Editor = {
  edits: Set<RefObject<Edit>>;
  childDialogs: Set<RefObject<HTMLDialogElement | null>>;
  intercept: (next: Destination) => boolean;
};
export const PlatformEditorContext = createContext<Editor | null>(null);

// Only reuse an editor snapshot on a failed refresh of the same keyed route.
// A missing course, revoked access or a session error must hide its content.
export function canKeepEditorOnRefresh(reason: unknown) {
  if (reason && typeof reason === 'object' && 'status' in reason && typeof reason.status === 'number') {
    return reason.status >= 500 && reason.status < 600;
  }
  return reason instanceof TypeError || (reason instanceof Error &&
    /^(?:API error 5\d\d|Failed to fetch|Load failed|NetworkError|Network request failed|offline|network error|timeout)\b/i.test(reason.message));
}

// A lesson and each of its quizzes have separate submissions. Register the
// current version of each form without rerendering the rest of the editor.
export function useEditorChanges(edit: Edit) {
  const editor = useContext(PlatformEditorContext);
  const latest = useRef(edit);
  useLayoutEffect(() => { latest.current = edit; });
  useLayoutEffect(() => {
    if (!editor) return;
    editor.edits.add(latest);
    return () => { editor.edits.delete(latest); };
  }, [editor]);
}

export function useEditorLeave() {
  const editor = useContext(PlatformEditorContext);
  return (next: Destination) => {
    if (!editor?.intercept(next)) next();
  };
}

type Pending = { next: Destination; blocked: boolean; canSave: boolean; local: boolean };
type Traversal = Event & { navigationType?: string; hashChange?: boolean; destination?: { key: string; sameDocument: boolean } };
type BrowserNavigation = EventTarget & { traverseTo(key: string): { finished?: Promise<unknown> } | undefined };

export function useEditorGuard(dialog?: RefObject<HTMLDialogElement | null>) {
  const t = useT();
  const parent = useContext(PlatformEditorContext);
  const [pending, setPending] = useState<Pending>();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [writeStep, setWriteStep] = useState(0);
  const resumeAfterCommit = useRef<() => void>(undefined);
  const running = useRef(false);
  const alive = useRef(false);
  const bypass = useRef(false);
  const edits = useRef(new Set<RefObject<Edit>>()).current;
  const childDialogs = useRef(new Set<RefObject<HTMLDialogElement | null>>()).current;
  const intercept = useCallback((next: Destination) => {
    if (bypass.current) return false;
    if (running.current) return true;
    const changes = [...edits].map(edit => edit.current).filter(edit => edit.dirty || edit.busy);
    if (!changes.length) return false;
    setFailed(false);
    setPending({ next, blocked: changes.some(edit => edit.busy), canSave: changes.every(edit => !!edit.save),
      local: changes.every(edit => !!edit.local) });
    return true;
  }, [edits]);
  const editor = useMemo(() => ({ edits, childDialogs, intercept }), [edits, childDialogs, intercept]);

  useLayoutEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      resumeAfterCommit.current?.();
      resumeAfterCommit.current = undefined;
    };
  }, []);
  useLayoutEffect(() => {
    resumeAfterCommit.current?.();
    resumeAfterCommit.current = undefined;
  }, [writeStep]);

  useLayoutEffect(() => {
    if (!parent || !dialog) return;
    parent.childDialogs.add(dialog);
    return () => { parent.childDialogs.delete(dialog); };
  }, [parent, dialog]);

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!bypass.current && [...edits].some(edit => edit.current.dirty || edit.current.busy)) event.preventDefault();
    };
    // Only handle cancelable same-document Back/Forward. External navigation
    // and closing a tab use the browser's own beforeunload confirmation.
    const navigation = (window as Window & { navigation?: BrowserNavigation }).navigation;
    let replay: { key: string } | undefined;
    const traverse = (event: Traversal) => {
      const target = event.destination;
      if (!event.cancelable || event.defaultPrevented || event.hashChange || event.navigationType !== 'traverse' || !target?.sameDocument) return;
      if (replay?.key === target.key) { replay = undefined; return; }
      if ([...childDialogs].some(child => child.current?.open)) return;
      if (dialog?.current?.open) {
        // Back dismisses the topmost course dialog before leaving the video editor.
        event.preventDefault();
        dialog.current.dispatchEvent(new Event('cancel', { cancelable: true }));
        return;
      }
      if (intercept(() => {
        // The browser can dispatch the replay asynchronously, after the click stack has unwound.
        const attempt = { key: target.key };
        replay = attempt;
        const clear = () => { if (replay === attempt) replay = undefined; };
        try {
          const finished = navigation?.traverseTo(target.key)?.finished;
          if (finished) void finished.then(clear, clear);
          else clear();
        }
        catch (error) { clear(); throw error; }
      })) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    navigation?.addEventListener('navigate', traverse);
    return () => {
      window.removeEventListener('beforeunload', warn);
      navigation?.removeEventListener('navigate', traverse);
    };
  }, [edits, intercept, childDialogs, dialog]);

  async function proceed(save: boolean) {
    if (!pending || running.current || pending.blocked) return;
    const changes = [...edits].filter(item => item.current.dirty);
    if ([...edits].some(item => item.current.busy)) { setFailed(true); return; }
    running.current = true;
    try {
      if (save) setSaving(true);
      for (const form of changes) {
        // A resolved write releases the shared request lock before React has
        // committed its new busy prop to the next quiz. Read it after commit.
        if (save && alive.current && form.current.busy) {
          await new Promise<void>(resume => {
            resumeAfterCommit.current = resume;
            setWriteStep(step => step + 1);
          });
        }
        if (!alive.current || !edits.has(form) || form.current.busy) throw new Error();
        if (save) {
          if (!await form.current.save?.()) throw new Error();
        } else form.current.discard?.();
      }
      if (!alive.current) return;
      setPending(undefined);
      bypass.current = true;
      pending.next();
    } catch {
      if (alive.current) setFailed(true);
    } finally {
      bypass.current = false;
      running.current = false;
      if (alive.current) setSaving(false);
    }
  }
  const prompt = pending && <SettingsDialog heading panelClassName="platform-editor-leave" portalContainer={dialog?.current}
    label={pending.blocked ? t('操作尚未完成', 'Work in progress') : t('保存修改后离开？', 'Save changes before leaving?')}
    dismissDisabled={saving} onClose={() => setPending(undefined)}>
    {close => <>
      <p>{pending.blocked ? t('正在提交或上传，请等待完成，或先暂停视频上传。', 'Wait for the current request to finish or pause the video upload first.')
        : pending.canSave ? pending.local ? t('草稿将保留在此设备上。', 'The draft will stay on this device.')
          : t('保存为草稿，不会发布给学员。', 'Save a draft without publishing it to learners.')
        : t('当前内容还不能保存。离开会丢失未保存的修改。', 'This draft cannot be saved yet. Leaving will discard unsaved changes.')}</p>
      {failed && <p role="alert">{t('未能完成保存，请继续编辑并检查内容。', 'Could not finish saving. Continue editing to check your changes.')}</p>}
      <div>
        {!pending.blocked && pending.canSave && <button type="button" className="btn-primary" disabled={saving} onClick={() => void proceed(true)}>
          {saving ? t('正在保存…', 'Saving…') : t('保存并离开', 'Save and leave')}
        </button>}
        <button type="button" className="btn-secondary" disabled={saving} onClick={close}>{t('继续编辑', 'Keep editing')}</button>
        {!pending.blocked && <button type="button" className="platform-editor-discard" disabled={saving} onClick={() => void proceed(false)}>
          {t('放弃修改', 'Discard changes')}
        </button>}
      </div>
    </>}
  </SettingsDialog>;
  return { editor, prompt };
}

// Limit interception to links inside a dedicated instructor editor. Replay
// the original AppLink so the locale, return trail and host bridge still apply.
export function PlatformEditorRoute({ children, ...props }: ComponentProps<'div'>) {
  const { editor, prompt } = useEditorGuard();
  return <PlatformEditorContext value={editor}>
    <div {...props} onClickCapture={event => {
      if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]');
      // The editor's soft language switch and table-of-contents links keep the form mounted.
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')
        || link.classList.contains('platform-editor-language') || !event.currentTarget.contains(link)) return;
      const target = link.href;
      if (target.includes('#') && target.split('#')[0] === location.href.split('#')[0]) return;
      if (editor.intercept(() => { if (link.href === target) link.click(); })) {
        event.preventDefault();
        event.stopPropagation();
      }
    }}>{children}</div>
    {prompt}
  </PlatformEditorContext>;
}
