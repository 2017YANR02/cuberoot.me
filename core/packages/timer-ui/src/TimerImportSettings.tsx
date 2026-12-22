'use client';
import './timer-data-settings.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MAX_TIMER_BACKUP_BYTES, eventInfo, TIMER_EVENT_PICKER_GROUPS, summarizeTimerDatabase, type TimerDatabase, type EventId } from '@cuberoot/shared/timer';
import { planTimerImport, previewTimerMigration, type TimerImportSession, type TimerImportPlan } from '@cuberoot/shared/timer/import-timer';
import { parseCstimerExport } from '@cuberoot/shared/timer/import-cstimer';
import MoreToggle from './MoreToggle';
import { TimerPuzzlePicker } from './TimerPuzzlePicker';

export interface TimerImportSettingsProps {
  language: 'en' | 'zh';
  disabled?: boolean;
  database?: TimerDatabase;
  incoming?: File | null;
  web?: boolean;
  onIncomingRead?(): void;
  importBackup(text: string, canCommit: () => boolean): Promise<boolean>;
  importSessions(sessions: TimerImportPlan['sessions'], canCommit: () => boolean): Promise<void>;
}

export function TimerImportSettings({ language, database, web, disabled = false, importBackup, importSessions, incoming, onIncomingRead }: TimerImportSettingsProps) {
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
  const [message, setMessage] = useState('');
  const plan = useMemo(() => planTimerImport(sessions, targets), [sessions,targets]);
  const preview = useMemo(() => previewTimerMigration(plan, sessions.length ? database : undefined), [plan,database,sessions]);
  const skipped = sessions.reduce((sum, item) => sum + (item.skipped ?? 0), 0);
  const date = (ts: number) => new Date(ts).toLocaleDateString(language);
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
    setSessions([]); setTargets({});
    if (!file || !file.size) throw new Error('Missing file');
    if (file.size > MAX_TIMER_BACKUP_BYTES) {
      setMessage(tr({ en: 'Choose a file up to 128 MiB.', zh: '请选择不超过 128 MiB 的文件。' }));
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!alive.current) return;
    const sqlite = new TextDecoder().decode(bytes.subarray(0,16)) === 'SQLite format 3\0';
    if (sqlite) {
      const { parseDctimerExport } = await import('@cuberoot/shared/timer/import-dctimer');
      if (!alive.current) return;
      const parsed = await parseDctimerExport(bytes);
      if (!parsed.length) throw new Error('Invalid DCTimer file');
      setSource('DCTimer'); setSessions(parsed); return;
    }
    const text = new TextDecoder().decode(bytes);
    const parsed = parseCstimerExport(text);
    if (parsed.length) { setSource('csTimer'); setSessions(parsed); return; }
    if (await importBackup(text, () => alive.current)) setMessage(tr({ en: 'Backup restored', zh: '已恢复备份' }));
  };
  useEffect(() => {
    if (incoming === undefined || blocked || pending.current) return;
    input.current?.parentElement?.scrollIntoView?.({ block:'nearest' });
    void run(() => read(incoming)).finally(() => { if (alive.current) onIncomingRead?.(); });
  }, [incoming, blocked]);

  const commit = async () => {
    if (!preview.sessions.length || plan.unresolvedSessionIds.length) return;
    await importSessions(preview.sessions, () => alive.current);
    if (web && navigator.storage?.persisted) void navigator.storage.persisted().then(setPersistent).catch(() => {});
    setSessions([]);
    setMessage(tr({ en: `Added ${preview.sessions.length} groups and ${preview.added} solves. Your original groups are unchanged.`, zh: `已新增 ${preview.sessions.length} 个分组、${preview.added} 条成绩，原有分组已保留。` }));
  };
  return <div className="timer-migration">
    <div className="migration-actions">
      <strong>{tr({ en: 'Migrate solves', zh: '迁移历史成绩' })}</strong>
      <input ref={input} hidden type="file" accept=".json,.txt,.db,.sqlite,.sqlite3,text/plain,application/json,application/vnd.sqlite3,application/x-sqlite3,application/octet-stream" onChange={event => {
        const file = event.target.files?.[0]; event.target.value = ''; if (file) void run(() => read(file));
      }} />
      <button type="button" className="migration-primary" data-setting-id="settings.data.import-file" disabled={blocked} aria-busy={busy} onClick={() => input.current?.click()}>
        {busy ? tr({ en: 'Processing…', zh: '正在处理…' }) : tr({ en: 'Choose file', zh: '选择文件' })}
      </button>
    </div>
    <p>{tr({ en: `${count} solves on this device. Files are read locally.`, zh: `本机已有 ${count} 条成绩，所选文件在本机读取。` })}</p>
    {persistent !== undefined && <p>{persistent ? tr({zh:'浏览器已允许持久存储。清除网站数据仍会删除成绩。', en:'Persistent storage granted. Clearing site data still deletes solves.'}) :
      tr({zh:'浏览器可能在空间不足时清理数据，请定期导出备份。',en:'Storage may be cleared when space is low. Export backups regularly.'})}</p>}
    {!sessions.length && <div className="migration-help">
      <details>
        <MoreToggle as="summary">csTimer</MoreToggle>
        <p>{tr({ en: 'Export all data to a file in csTimer. Choose the downloaded .txt or .json file here.', zh: '在 csTimer 中将全部数据导出到文件，然后选择下载的 .txt 或 .json 文件。' })}</p>
      </details>
      <details>
        <MoreToggle as="summary">DCTimer</MoreToggle>
        <p>{tr({ en: 'On Android, export the database from the DCTimer menu and select the .db file. On iPhone or iPad, look in Files for DCTimer² and choose spdcube.sqlite.', zh: '安卓在 DCTimer 菜单中导出数据库，选择 .db 文件。iPhone 或 iPad 在「文件」中找到 DCTimer²，选择 spdcube.sqlite。' })}</p>
      </details>
      <details>
        <MoreToggle as="summary">{tr({ en: 'CubeRoot backup', zh: '魔方根备份' })}</MoreToggle>
        <p>{tr({ en: 'Choose a CubeRoot JSON backup. Restoring it replaces all groups after confirmation.', zh: '选择魔方根 JSON 备份，确认恢复后将替换全部分组。' })}</p>
      </details>
    </div>}
    {!!sessions.length && <>
      <strong>{source}　{tr({ en: `${sessions.length} groups, ${plan.solveCount} solves`, zh: `${sessions.length} 个分组，${plan.solveCount} 条成绩` })}</strong>
      {Number.isFinite(preview.first) && <p>{date(preview.first)} – {date(preview.last)}</p>}
      <div className="cstimer-import-list">{sessions.map((session,index) => <div className="cstimer-import-row" key={session.sessionId}>
        <span className="cstimer-import-info"><strong>{session.name}</strong>
          {plan.sessions[index].event && <small>{tr({ en:eventInfo(plan.sessions[index].event!).nameEn,zh:eventInfo(plan.sessions[index].event!).nameZh })}</small>}
          <small>{tr({ en: `${preview.groups[index].solves.length} new of ${session.solves.length}`, zh: `共 ${session.solves.length} 条，新增 ${preview.groups[index].solves.length} 条` })}</small>
        </span>
        <div className="cstimer-target-picker" data-setting-id="settings.data.import-session-mapping"><TimerPuzzlePicker selectedEvent={plan.sessions[index].event ?? ''}
          puzzleLabel={tr({ en: 'Choose event', zh: '选择项目' })} dataNoTimer onSelect={id => setTargets(current => ({ ...current, [session.sessionId]: id as EventId }))}
          groups={TIMER_EVENT_PICKER_GROUPS.map(group => ({ id: group.id, label: tr({ en: group.nameEn, zh: group.nameZh }), items: group.items.map(item => ({ id: item.id, label: tr({ en: item.nameEn, zh: item.nameZh }), iconClass: item.iconClass, textLabel: item.textLabel })) }))} /></div>
      </div>)}</div>
      {!!skipped && <p role="alert">{tr({ en: `${skipped} invalid records will be skipped.`, zh: `将跳过 ${skipped} 条无法读取的记录。` })}</p>}
      <p role="status">{plan.unresolvedSessionIds.length ? tr({en:'Choose an event for each unrecognized group.',zh:'请选择未识别分组的项目。'}) :
        tr({en:`${preview.added} new solves, ${preview.duplicates} duplicates skipped. Existing groups are kept.`,zh:`新增 ${preview.added} 条，跳过重复成绩 ${preview.duplicates} 条，保留原有分组。`})}</p>
      <div className="migration-actions">
        <button type="button" disabled={blocked} onClick={() => setSessions([])}>{tr({ en: 'Cancel', zh: '取消' })}</button>
        <button type="button" className="migration-primary" data-setting-id="settings.data.import-complete" disabled={blocked || !preview.sessions.length || !!plan.unresolvedSessionIds.length} onClick={() => void run(commit)}>{tr({ en: 'Confirm migration', zh: '确认迁移' })}</button>
      </div>
    </>}
    {message && <p role="status">{message}</p>}
  </div>;
}

export const TIMER_IMPORT_SETTING_FIELD_IDS = [
  "settings.data.import-file",
  "settings.data.import-session-mapping",
  "settings.data.import-complete"
] as const;
