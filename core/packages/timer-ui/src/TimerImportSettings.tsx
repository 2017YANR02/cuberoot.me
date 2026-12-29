'use client';
import './timer-data-settings.css';
import { toLocalIsoDate } from '@cuberoot/shared/iso-date';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MAX_TIMER_BACKUP_BYTES, eventInfo, TIMER_EVENT_PICKER_GROUPS, summarizeTimerDatabase, type TimerDatabase, type EventId } from '@cuberoot/shared/timer';
import { planTimerImport, previewTimerMigration, type TimerImportSession, type TimerImportPlan } from '@cuberoot/shared/timer/import-timer';
import { parseCstimerExport } from '@cuberoot/shared/timer/import-cstimer';
import { CheckCircle2, CirclePlay, FileUp, X } from 'lucide-react';
import MoreToggle from './MoreToggle';
import { TimerPuzzlePicker } from './TimerPuzzlePicker';
import type { TimerRecoveryAction } from './timer-storage';

// Official app icons from cstimer.net/cstimer512x512.png and dctimer.cn (logo.png, logo2.png).
const importIcons = {
  csTimer: new URL('./assets/cstimer.png', import.meta.url).href,
  dcAndroid: new URL('./assets/dctimer-android.png', import.meta.url).href,
  dcIos: new URL('./assets/dctimer-ios.png', import.meta.url).href,
};

// Only the website ships the videos. Installed apps stream them on demand.
const importGuides = {
  csTimer: { file: 'cstimer-v2.mp4', seconds: 16 },
  dcAndroid: { file: 'dctimer-android-v1.mp4', seconds: 22 },
  dcIos: { file: 'dctimer-ios-v1.mp4', seconds: 24 },
} as const;

function ImportGuide({ source, title, language, web }: {
  source: keyof typeof importGuides;
  title: string;
  language: 'zh' | 'en';
  web?: boolean;
}) {
  const tr = (text: { en: string; zh: string }) => text[language];
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const { file, seconds } = importGuides[source];
  const src = `${web ? '' : 'https://cuberoot.me'}/videos/timer-import/${file}`;
  const label = tr({ zh: `${title} 导入教程`, en: `${title} import tutorial (Chinese captions)` });

  return <>
    <div className="migration-guide-heading">
      <strong>{title}</strong>
      <button type="button" aria-haspopup="dialog" aria-label={label} onClick={() => {
        setFailed(false);
        dialog.current?.showModal();
        setOpen(true);
      }}>
        <CirclePlay size={16} aria-hidden />
        {tr({ zh: `看教程 ${seconds} 秒`, en: `Watch ${seconds}s` })}
      </button>
    </div>
    <dialog className="migration-guide" ref={dialog} aria-label={label}
      onClose={() => setOpen(false)} onKeyDown={e => e.stopPropagation()}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div className="migration-guide-heading">
        <strong>{label}</strong>
        <button type="button" aria-label={tr({ zh: '关闭教程', en: 'Close tutorial' })}
          onClick={() => dialog.current?.close()}><X size={20} aria-hidden /></button>
      </div>
      {open && (failed
        ? <p role="alert">{tr({ zh: '视频加载失败，请检查网络后重试，或按页面上的文字步骤操作。', en: 'Video unavailable. Check your connection or follow the written steps.' })}</p>
        : <video data-source={source} src={src} controls playsInline muted autoPlay aria-label={label} onError={() => setFailed(true)} />)}
    </dialog>
  </>;
}

export function timerUndoCopy(action: TimerRecoveryAction, language: 'en' | 'zh') {
  const tr = <T,>(text: { en: T; zh: T }) => text[language];
  if (action === 'restore') return {
    label: tr({ en: 'Undo restore', zh: '撤销上次恢复' }),
    message: tr({ en: 'Go back to the data saved just before the restore? Any solves or edits made since then will be lost.', zh: '回到恢复备份前的状态？之后新增的成绩和修改都会丢失。' }),
  };
  if (action === 'import') return {
    label: tr({ en: 'Undo last import', zh: '撤销上次导入' }),
    message: tr({ en: 'Go back to the data saved just before the last import? Any solves or edits made since then will be lost.', zh: '回到上次导入前的状态？之后新增的成绩和修改都会丢失。' }),
  };
  return {
    label: tr({ en: 'Restore previous data', zh: '恢复之前的数据' }),
    message: tr({ en: 'Go back to the data saved before your last import or restore? Any solves or edits made since then will be lost.', zh: '回到上次导入或恢复备份前的状态？之后新增的成绩和修改都会丢失。' }),
  };
}

export interface TimerImportSettingsProps {
  language: 'en' | 'zh';
  disabled?: boolean;
  database?: TimerDatabase;
  incoming?: File | null;
  web?: boolean;
  onIncomingRead?(): void;
  importBackup(text: string, canCommit: () => boolean): Promise<boolean>;
  importSessions(sessions: TimerImportPlan['sessions'], canCommit: () => boolean): Promise<TimerDatabase>;
  onViewGroup(id: string, event: EventId): Promise<void>;
}

export function TimerImportSettings({ language, database, web, disabled = false, importBackup, importSessions, incoming, onIncomingRead, onViewGroup }: TimerImportSettingsProps) {
  const tr = <T,>(text: { en: T; zh: T }) => text[language];
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const [persistent, setPersistent] = useState<boolean>();
  useEffect(() => {
    if (!web || !navigator.storage?.persisted) return;
    void navigator.storage.persisted().then(setPersistent).catch(() => {});
  }, [web, database?.activeSessionId]);
  const [busy, setBusy] = useState(false);
  const [sessions, setSessions] = useState<TimerImportSession[]>([]);
  const [source, setSource] = useState('');
  const [targets, setTargets] = useState<Record<string, EventId>>({});
  const [receipt, setResult] = useState<{ text: string; group: { id: string; event?: EventId } }>();
  const [message, setMessage] = useState('');
  const [includeEmpty, setIncludeEmpty] = useState(false);
  const populated = useMemo(() => sessions.filter(session => session.solves.length > 0), [sessions]);
  const emptyCount = sessions.length - populated.length;
  const selected = includeEmpty ? sessions : populated;
  const plan = useMemo(() => planTimerImport(selected, targets), [selected,targets]);
  const preview = useMemo(() => previewTimerMigration(plan, sessions.length ? database : undefined), [plan,database,sessions]);
  const skipped = sessions.reduce((sum, item) => sum + (item.skipped ?? 0), 0);
  const date = (ts: number) => toLocalIsoDate(new Date(ts));
  const blocked = disabled || busy;
  const count = database ? summarizeTimerDatabase(database).solveCount : 0;

  const run = async (operation: () => Promise<void>) => {
    if (pending.current || disabled) return;
    pending.current = true; setBusy(true); setMessage('');
    try { await operation(); }
    catch { setMessage(tr({ en: 'Could not import. Check the backup format and available storage.', zh: '导入失败，请检查备份格式和剩余空间。' })); }
    finally { pending.current = false; setBusy(false); }
  };
  const read = async (file: File | null) => {
    setResult(undefined); setSessions([]); setTargets({}); setIncludeEmpty(false);
    if (!file) throw new Error('Missing file');
    if (file.size > MAX_TIMER_BACKUP_BYTES) {
      setMessage(tr({ en: 'Choose a file up to 128 MiB.', zh: '请选择不超过 128 MiB 的文件。' }));
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!alive.current) return;
    // Android's Downloads provider can expose an empty file for a valid database.
    // The same file opened through the device's storage root retains its bytes.
    if (!bytes.byteLength) {
      setMessage(/\.(db|sqlite3?)$/i.test(file.name) ? tr({
        zh: '只读到 0 字节。请重新选择数据库。安卓可在文件选择器左上角菜单中点手机名称，再进入保存文件的文件夹，如 Download 或 Documents。',
        en: 'The database returned 0 bytes. Select it again. On Android, open the file picker menu, tap your phone\'s name and browse to the folder you used, such as Download or Documents.',
      }) : tr({ zh: '没有读到文件内容，请检查文件或重新导出。', en: 'No file contents were read. Check the file or export it again.' }));
      return;
    }
    const sqlite = new TextDecoder().decode(bytes.subarray(0,16)) === 'SQLite format 3\0';
    if (sqlite) {
      const { parseDctimerExport } = await import('@cuberoot/shared/timer/import-dctimer');
      if (!alive.current) return;
      const parsed = await parseDctimerExport(bytes);
      if (!parsed.length) throw new Error('Invalid DCTimer file');
      setSource('DCTimer'); showGroups(parsed); return;
    }
    const text = new TextDecoder().decode(bytes);
    const parsed = parseCstimerExport(text);
    if (parsed.length) { setSource('csTimer'); showGroups(parsed); return; }
    if (await importBackup(text, () => alive.current)) setMessage(tr({ en: 'Backup restored', zh: '已恢复备份' }));
  };
  useEffect(() => {
    if (incoming === undefined || blocked || pending.current) return;
    input.current?.parentElement?.scrollIntoView?.({ block:'nearest' });
    void run(() => read(incoming)).finally(() => { if (alive.current) onIncomingRead?.(); });
  }, [incoming, blocked]);

  const showGroups = (groups: TimerImportSession[]) => {
    setIncludeEmpty(groups.every(group => !group.solves.length));
    setSessions(groups);
  };

  const commit = async () => {
    if (!preview.sessions.length || plan.unresolvedSessionIds.length) return;
    const saved = await importSessions(preview.sessions, () => alive.current);
    if (web && navigator.storage?.persisted) void navigator.storage.persisted().then(setPersistent).catch(() => {});
    // Appended groups retain source order. Use the committed ID even when names collide.
    const first = preview.sessions.findIndex(item => item.solves.length > 0);
    const group = saved.sessions[saved.sessions.length - preview.sessions.length + Math.max(0, first)];
    setResult({
      group: { id: group.id, event: first >= 0 ? group.event : undefined },
      text: tr({
        zh: `已从 ${source} 导入 ${preview.added} 条成绩，新增 ${preview.sessions.length} 个分组。`,
        en: `Imported from ${source}. New solves: ${preview.added}. New sessions: ${preview.sessions.length}.`,
      }),
    });
    setSessions([]);
  };
  // An undo or restore removes the just-created group and its success screen.
  const result = receipt && database?.sessions.some(item => item.id === receipt.group.id) ? receipt : undefined;
  const target = result?.group;
  const targetEvent = target?.event;
  const picking = !sessions.length && !result;
  const choose = <button type="button" className={picking ? 'migration-primary' : undefined}
    data-setting-id="settings.data.import-file" disabled={blocked} aria-busy={busy} onClick={() => input.current?.click()}>
    {picking && <FileUp size={17} aria-hidden />}
    {busy ? tr({ en: 'Processing…', zh: '正在处理…' }) : picking ? tr({ en: 'Choose file', zh: '选择文件' })
      : result ? tr({ en: 'Import more', zh: '继续导入' }) : tr({ en: 'Change file', zh: '换个文件' })}
  </button>;
  return <div className="timer-migration migration-flow">
      <input ref={input} hidden type="file" accept=".json,.txt,.db,.sqlite,.sqlite3,text/plain,application/json,application/vnd.sqlite3,application/x-sqlite3,application/octet-stream" onChange={event => {
        const file = event.target.files?.[0]; event.target.value = ''; if (file) void run(() => read(file));
      }} />
    <div className="migration-actions">
      <strong>{result ? tr({ zh: '迁移完成', en: 'Migration complete' }) : sessions.length
        ? tr({ zh: `核对 ${source} 成绩`, en: `Review ${source} solves` })
        : tr({ zh: '迁移历史成绩', en: 'Migrate solves' })}</strong>
      {!result && choose}
    </div>
    {message && <p role="status">{message}</p>}
    {result && <>
      <p className="migration-feedback" role="status"><CheckCircle2 aria-hidden size={20} />{result.text}</p>
      <div className="migration-actions">
        {choose}
        {targetEvent && target && <button type="button" className="migration-primary" disabled={blocked} onClick={async () => {
          setBusy(true);
          try { await onViewGroup(target.id, targetEvent); }
          catch { setMessage(tr({ zh: '成绩已保存，请从分组列表中查看。', en: 'Solves saved. Open the session list to view them.' })); }
          finally { setBusy(false); }
        }}>{tr({ zh: '查看成绩', en: 'View solves' })}</button>}
      </div>
    </>}
    {picking && <>
      <div className="migration-help">
        <img src={importIcons.csTimer} alt="" width={28} height={28} />
        <div><ImportGuide source="csTimer" title="csTimer" language={language} web={web} />
          <p>{tr({ zh: '点左上角的向上箭头，选「导出到文件」，保存 .txt 文件。', en: 'Tap the up arrow at the top left, choose “Export to file” and save the .txt file.' })}</p></div>
        <img src={importIcons.dcAndroid} alt="" width={28} height={28} />
        <div><ImportGuide source="dcAndroid" title={tr({ zh: 'DCTimer 安卓版', en: 'DCTimer on Android' })} language={language} web={web} />
          <p>{tr({ zh: '左上角菜单 → 导入导出数据库 → 导出。将路径中的 DCTimer 改为 Documents，点「确定」。从手机存储的 Documents 文件夹选择 database.db。', en: 'Open the top-left menu → Import/export database → Export. Replace DCTimer in the path with Documents and tap OK. Choose database.db from Documents in phone storage.' })}</p></div>
        <img src={importIcons.dcIos} alt="" width={28} height={28} />
        <div><ImportGuide source="dcIos" title="DCTimer (iPhone / iPad)" language={language} web={web} />
          <p>{tr({ zh: '连接电脑，在访达的「文件」或 iTunes 的「文件共享」里找到 DCTimer²，保存 spdcube.sqlite。', en: 'Connect to a computer. In Finder or iTunes, open your device\'s file sharing and save spdcube.sqlite from DCTimer².' })}</p></div>
      </div>
      <p className="migration-next">{tr({ zh: '选择 csTimer 或 DCTimer 文件，核对后点「确认迁移」，原有成绩会保留。恢复 CubeRoot 备份会替换本机已有的全部成绩。', en: 'Choose a csTimer or DCTimer file, check the preview, then tap “Confirm migration”. These imports keep your existing solves. Restoring a CubeRoot backup replaces all solves on this device.' })}</p>
      <details>
        <MoreToggle as="summary">{tr({zh:'找不到文件？', en:'Can\'t find the file?'})}</MoreToggle>
        <p>{tr({zh:'csTimer 文件通常在「下载」里。安卓点文件选择器左上角菜单，点手机名称，进入导出时指定的文件夹。Mac 上请在访达里点设备名称，再点「文件」。用手机导入时，先把电脑上的文件传到手机。',en:'Check Downloads for csTimer. On Android, open the file picker menu, tap your phone\'s name and browse to the export folder. On Mac, select your device in Finder and open Files. For mobile import, transfer the file to your phone first.'})}</p>
      </details>
    </>}
    {!!sessions.length && <>
      <p className="migration-next">{tr({ en: `Sessions: ${selected.length}. Solves: ${plan.solveCount}.`, zh: `${selected.length} 个分组，${plan.solveCount} 条成绩` })}
        {Number.isFinite(preview.first) && <small>{date(preview.first)}{date(preview.last) !== date(preview.first) && ` – ${date(preview.last)}`}</small>}</p>
      <div className="cstimer-import-list">{selected.map((session,index) => <div className="cstimer-import-row" key={session.sessionId}>
        <span className="cstimer-import-info"><strong>{session.name}</strong>
          {plan.sessions[index].event && <small>{tr({ en:eventInfo(plan.sessions[index].event!).nameEn,zh:eventInfo(plan.sessions[index].event!).nameZh })}</small>}
          <small>{tr({ en: `${preview.groups[index].solves.length} new of ${session.solves.length}`, zh: `共 ${session.solves.length} 条，新增 ${preview.groups[index].solves.length} 条` })}</small>
        </span>
        <div className="cstimer-target-picker" data-setting-id="settings.data.import-session-mapping"><TimerPuzzlePicker selectedEvent={plan.sessions[index].event ?? ''}
          puzzleLabel={tr({ en: 'Choose event', zh: '选择项目' })} dataNoTimer onSelect={id => setTargets(current => ({ ...current, [session.sessionId]: id as EventId }))}
          groups={TIMER_EVENT_PICKER_GROUPS.map(group => ({ id: group.id, label: tr({ en: group.nameEn, zh: group.nameZh }), items: group.items.map(item => ({ id: item.id, label: tr({ en: item.nameEn, zh: item.nameZh }), iconClass: item.iconClass, textLabel: item.textLabel })) }))} /></div>
      </div>)}</div>
      {!!emptyCount && !!populated.length && <label className="migration-empty">
        <input type="checkbox" checked={includeEmpty} disabled={blocked} onChange={e => setIncludeEmpty(e.target.checked)} />
        {tr({ zh: `同时导入 ${emptyCount} 个空分组`, en: `Also import ${emptyCount} empty ${emptyCount === 1 ? 'session' : 'sessions'}` })}
      </label>}
      {!!skipped && <p role="alert">{tr({ en: `${skipped} invalid ${skipped === 1 ? 'record' : 'records'} will be skipped.`, zh: `将跳过 ${skipped} 条无法读取的记录。` })}</p>}
      <p role="status">{!preview.sessions.length && preview.duplicates
        ? tr({ zh: '这些成绩已经导入过了，无需重复迁移。', en: 'These solves are already on this device.' })
        : plan.unresolvedSessionIds.length ? tr({en:'Choose an event for each unrecognized session.',zh:'请选择未识别分组的项目。'}) :
        preview.duplicates ? tr({en:`Skipping ${preview.duplicates} ${preview.duplicates === 1 ? 'duplicate' : 'duplicates'}. Existing solves are kept.`,zh:`将跳过 ${preview.duplicates} 条重复成绩，保留原有成绩。`}) :
        tr({ zh:'会建新分组，原有成绩会保留。', en:'New sessions will be added. Existing solves are kept.' })}</p>
      <div className="migration-actions">
        <button type="button" disabled={blocked} onClick={() => setSessions([])}>{tr({ en: 'Cancel', zh: '取消' })}</button>
        <button type="button" className="migration-primary" data-setting-id="settings.data.import-complete" disabled={blocked || !preview.sessions.length || !!plan.unresolvedSessionIds.length} onClick={() => void run(commit)}>{tr({ en: 'Confirm migration', zh: '确认迁移' })}</button>
      </div>
    </>}
    {!sessions.length && <p>{tr({ en: `Solves on this device: ${count}. Files are read locally.`, zh: `本机已有 ${count} 条成绩。文件只在本机读取。` })}</p>}
    {persistent !== undefined && !sessions.length && <p>{persistent ? tr({zh:'浏览器已允许持久存储。清除网站数据仍会删除成绩。', en:'Persistent storage granted. Clearing site data still deletes solves.'}) :
      tr({zh:'浏览器可能在空间不足时清理数据，请定期导出备份。',en:'Storage may be cleared when space is low. Export backups regularly.'})}</p>}
  </div>;
}

export const TIMER_IMPORT_SETTING_FIELD_IDS = [
  "settings.data.import-file",
  "settings.data.import-session-mapping",
  "settings.data.import-complete"
] as const;
