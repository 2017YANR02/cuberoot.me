'use client';
import { toLocalIsoDateTime } from '@cuberoot/shared/iso-date';
import { TimerSyncControl } from './TimerSync';
import { useTimerConfirm } from './TimerConfirmDialog';
import MoreToggle from './MoreToggle';
import { TimerSettingsSection } from './TimerTimingSettingsSections';
import './timer-data-settings.css';
import { useEffect, useRef, useState } from 'react';
import { normalizeTimerAutoBackupEvery, type TimerLocalBackupEntry, type TimerCloudBackupMeta } from '@cuberoot/shared/timer/backup-client';

export interface TimerBackupSettingsProps {
  language: 'en' | 'zh';
  every: number;
  onEveryChange(value: number): void;
  local: { create(): Promise<void>; list(): Promise<TimerLocalBackupEntry[]>; restore(key: string, canCommit: () => boolean): Promise<void> };
  /** Changes on every authenticated identity/session change. */
  owner: string | null;
  uid?: number;
  login(): void;
  cloud: { meta(): Promise<TimerCloudBackupMeta>; upload(): Promise<Required<Omit<TimerCloudBackupMeta, 'exists'>>>; restore(canCommit: () => boolean): Promise<boolean> };
  disabled?: boolean;
}
export function TimerBackupSettings({ language, every, onEveryChange, local, owner, uid, login, cloud, disabled = false }: TimerBackupSettingsProps) {
  const tr = <T,>(text: { en: T; zh: T }) => text[language];
  const confirmDialog = useTimerConfirm();
  const [everyInput, setEveryInput] = useState(String(every));
  useEffect(() => setEveryInput(String(every)), [every]);
  const commitEvery = () => {
    const next = everyInput.trim() ? normalizeTimerAutoBackupEvery(Number(everyInput)) : every;
    setEveryInput(String(next));
    if (next !== every) onEveryChange(next);
  };
  const [entries, setEntries] = useState<TimerLocalBackupEntry[] | null>(null);
  const [meta, setMeta] = useState<TimerCloudBackupMeta | 'failed' | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; generation.current++; }; }, []);
  const ownerRef = useRef(owner);
  if (ownerRef.current !== owner) { ownerRef.current = owner; generation.current++; }
  const cloudRef = useRef(cloud); cloudRef.current = cloud;
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true; const current = generation.current;
    setMeta(null); setMessage('');
    if (owner) void cloudRef.current.meta().then(value => {
      if (live && current === generation.current) setMeta(typeof value?.exists === 'boolean' ? value : 'failed');
    }).catch(() => {
      if (live && current === generation.current) setMeta('failed');
    });
    return () => { live = false; };
  }, [owner, retry]);
  const pending = useRef(false);
  const run = async (operation: (canCommit: () => boolean) => Promise<string>) => {
    if (pending.current || disabled) return;
    const current = generation.current;
    pending.current = true; setBusy(true); setMessage('');
    try { const result = await operation(() => alive.current && current === generation.current); if (current === generation.current) setMessage(result); }
    catch { if (current === generation.current) setMessage(tr({ en: 'Backup operation failed. Your current data has been kept.', zh: '备份操作失败，已保留当前数据。' })); }
    finally { pending.current = false; setBusy(false); }
  };
  const blocked = busy || disabled;
  const hasBackup = meta && meta !== 'failed' && meta.exists;
  const upload = () => run(async canCommit => {
    if (!meta || meta === 'failed') return '';
    if (meta.exists && !await confirmDialog({
      message: tr({ en: 'Replace your cloud backup with the solves on this device?', zh: '用这台设备上的成绩替换已有的云备份？' }),
      destructive: true,
      confirmLabel: tr({ en: 'Replace', zh: '替换' }),
    })) return '';
    if (!canCommit()) return '';
    try {
      // The upload response already contains the saved counts and timestamp.
      const saved = await cloud.upload();
      if (canCommit()) setMeta({ ...saved, exists: true });
      return tr({ en: 'Backup uploaded.', zh: '已上传到云端。' });
    } catch {
      if (canCommit()) setMeta('failed');
      return tr({ en: 'Could not confirm the upload. Check your cloud backup before trying again.', zh: '无法确认上传结果，请先检查云备份再重试。' });
    }
  });
  return <>
    <TimerSettingsSection title={tr({ en: 'Local backup', zh: '本机备份' })}>
      <label className="settings-row" data-setting-id="settings.data.auto-backup-frequency"><span className="settings-row-label">{tr({ en: 'Back up every N solves', zh: '每完成 N 次自动备份' })}</span><span className="settings-row-control"><input className="settings-row-control-input" type="number" min={0} max={30} step={1} value={everyInput} disabled={blocked} onChange={event => setEveryInput(event.target.value)} onBlur={commitEvery} onKeyDown={event => { if (event.key === 'Enter') commitEvery(); }} /></span></label>
      <div className="modal-actions"><button type="button" className="hint-btn" data-setting-id="settings.data.local-backup-create" disabled={blocked} onClick={() => void run(async () => { await local.create(); if (entries) setEntries(await local.list()); return tr({ en: 'Local backup created', zh: '已写入本机备份' }); })}>{tr({ en: 'Back up now', zh: '立即备份' })}</button>
      <MoreToggle expanded={entries !== null} type="button" className="hint-btn" data-setting-id="settings.data.local-backup-list" disabled={blocked} onClick={() => void run(async () => { setEntries(entries ? null : await local.list()); return ''; })}>{entries ? tr({ en: 'Hide backups', zh: '收起备份' }) : tr({ en: 'View backups', zh: '查看备份' })}</MoreToggle></div>
      {entries && <div className="settings-backup-list">{!entries.length && <p>{tr({ en: 'No local backups yet', zh: '还没有本机备份' })}</p>}{entries.map(entry => <div className="settings-backup-row" key={entry.key}><span>{toLocalIsoDateTime(entry.ts)}&ensp;{(entry.size / 1024).toFixed(1)} KB</span><button type="button" className="hint-btn" data-setting-id="settings.data.local-backup-restore" disabled={blocked} onClick={() => {
        void confirmDialog({
          message: tr({ en: 'Restore this backup and replace all current solves?', zh: '确认用此备份覆盖当前全部成绩？' }),
          destructive: true,
          confirmLabel: tr({ en: 'Restore', zh: '恢复' }),
        }).then(accepted => {
          if (!accepted) return;
          void run(async canCommit => { await local.restore(entry.key, canCommit); setEntries(null); return tr({ en: 'Local backup restored', zh: '已恢复本机备份' }); });
        });
      }}>{tr({ en: 'Restore', zh: '恢复' })}</button></div>)}</div>}
    </TimerSettingsSection>
    <TimerSettingsSection title={tr({ en: 'Cloud backup', zh: '云备份' })}>
      {!owner ? <button type="button" className="hint-btn" data-setting-id="settings.data.cloud-sign-in" onClick={login}>{tr({ en: 'Sign in', zh: '登录' })}</button> : <>
        <TimerSyncControl uid={uid} language={language} />
        <div className="settings-cloud-backup-row">
        <div className="modal-actions">
        {meta === 'failed' ? <button type="button" className="hint-btn" disabled={blocked} onClick={() => setRetry(value => value + 1)}>
          {tr({ en: 'Check cloud backup', zh: '检查云备份' })}
        </button> : <button type="button" className="hint-btn" data-setting-id="settings.data.cloud-upload" disabled={blocked || !meta} onClick={() => void upload()}>
          {hasBackup ? tr({ en: 'Replace cloud backup', zh: '替换云备份' }) : tr({ en: 'Back up to cloud', zh: '备份到云端' })}
        </button>}
        <button type="button" className="hint-btn" data-setting-id="settings.data.cloud-restore" disabled={blocked || (meta !== 'failed' && !hasBackup)} onClick={() => {
          void confirmDialog({
            message: tr({ en: 'Replace all local solves with the cloud backup?', zh: '确认用云备份覆盖当前全部成绩？' }),
            destructive: true,
            confirmLabel: tr({ en: 'Restore', zh: '恢复' }),
          }).then(accepted => {
            if (!accepted) return;
            void run(async canCommit => await cloud.restore(canCommit) ? tr({ en: 'Restored from cloud', zh: '已从云端恢复' }) : tr({ en: 'No cloud backup yet', zh: '云端暂无备份' }));
          });
        }}>{tr({ en: 'Restore', zh: '恢复' })}</button></div>
        <div className="settings-cloud-backup-info">
        <p className="hint">{!meta ? tr({ en: 'Checking cloud backup…', zh: '正在检查云备份…' })
          : meta === 'failed' ? tr({ en: 'Cloud backup details unavailable.', zh: '暂时无法获取云备份信息。' })
          : meta.exists ? tr({ en: `Cloud: ${meta.solveCount ?? 0} ${meta.solveCount === 1 ? 'solve' : 'solves'}`, zh: `云端 ${meta.solveCount ?? 0} 条成绩` })
          : tr({ en: 'No cloud backup yet', zh: '云端暂无备份' })}
        {meta && meta !== 'failed' && !!meta.updatedAt && <span>&ensp;{toLocalIsoDateTime(meta.updatedAt * 1000)}</span>}</p>
        {hasBackup && <p className="hint">{tr({ en: 'Uploading replaces your previous cloud backup.', zh: '上传会替换已有的云备份。' })}</p>}
        <p className="hint">{tr({ en: 'Restore replaces all local sessions. Timer settings are not included.', zh: '恢复会覆盖本地所有分组，计时器设置不在云备份内。' })}</p>
        </div>
        </div>
      </>}
    </TimerSettingsSection>
    {message && <p role="status">{message}</p>}
  </>;
}

export const TIMER_BACKUP_SETTING_FIELD_IDS = [
  "settings.data.auto-backup-frequency",
  "settings.data.local-backup-create",
  "settings.data.local-backup-list",
  "settings.data.local-backup-restore",
  "settings.data.cloud-sign-in",
  "settings.data.cloud-upload",
  "settings.data.cloud-restore"
] as const;
