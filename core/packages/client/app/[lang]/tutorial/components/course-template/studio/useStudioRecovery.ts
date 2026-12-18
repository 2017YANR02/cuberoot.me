import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { savedDraft, type StudioSnapshot } from './studio-changes';
import { bilingual as t, type StudioCourse } from './studio-model';
import { backupVersion, clearBackup, localVersions, readVersion, versionHistory,
  type ResumeAt, type StudioVersion, type VersionStore, type VersionSummary } from './studio-versions';

export function useStudioRecovery(course: StudioCourse, present: StudioSnapshot, selection: ResumeAt,
  store: VersionStore = localVersions) {
  const initial = useRef(present);
  const [stored, setStored] = useState(present);
  const [failed, setFailed] = useState(false);
  const [versions, setVersions] = useState<VersionSummary[]>([]);
  const [offer, setOffer] = useState(false);
  const pending = useRef<{ row: StudioVersion; snapshot: StudioSnapshot } | undefined>(undefined);
  const active = useRef<{ id: string; time: number } | undefined>(undefined);
  const latest = useRef({ present, selection, stored });
  const revision = useRef(0);

  async function refresh(suggest = false) {
    const rows = await versionHistory(course, store);
    setVersions(rows);
    if (suggest && rows.length) setOffer(true);
  }

  function saveVersion(manual = false) {
    const { present: snapshot, selection } = latest.current;
    const time = Math.max(Date.now(), revision.current + 1);
    revision.current = time;
    if (manual || !active.current || time - active.current.time > 180000) {
      active.current = { id: crypto.randomUUID(), time };
    }
    const row = { id: active.current.id, time, course, manual, selection, title: snapshot.document.title,
      json: JSON.stringify(savedDraft(course, snapshot)) };
    pending.current = { row, snapshot };
    if (manual) active.current = undefined;
    void store.put(row).then(() => {
      clearBackup(row);
      return true;
    }, () => backupVersion(row)).then(ok => {
      if (pending.current?.row !== row) return;
      pending.current = undefined;
      setFailed(!ok);
      if (ok) setStored(snapshot);
    });
    return row;
  }

  function flush() {
    const { present, stored } = latest.current;
    if (present === stored && !pending.current) return true;
    const row = pending.current?.snapshot === present ? pending.current.row : saveVersion();
    return backupVersion(row);
  }

  useEffect(() => { void refresh(true); }, [course, store]);
  useLayoutEffect(() => { latest.current = { present, selection, stored }; }, [present, selection, stored]);
  useEffect(() => {
    if (present === stored && !pending.current) return;
    setOffer(false);
    const timer = window.setTimeout(() => {
      if (pending.current?.snapshot !== present) saveVersion();
    }, 650);
    const warn = (event: BeforeUnloadEvent) => {
      if (!flush()) { event.preventDefault(); event.returnValue = true; }
    };
    const onHide = () => { if (document.hidden) flush(); };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [present, stored]);
  useEffect(() => () => { flush(); }, []);

  return {
    saveVersion, refresh, versions, offer: offer && present === initial.current,
    read: (entry: VersionSummary) => readVersion(entry, store),
    dismiss: () => setOffer(false),
    checkpoint: () => {
      if (present !== stored && pending.current?.snapshot !== present) saveVersion();
      active.current = undefined;
    },
    safeToLeave: flush,
    failed,
    message: failed ? t('自动保存失败，请导出草稿', 'Autosave failed. Export your draft.')
      : present !== stored ? t('正在保存…', 'Saving…')
      : stored !== initial.current ? t('已自动保存到本机', 'Autosaved locally') : undefined,
  };
}
