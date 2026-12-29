'use client';
import { useEffect, useRef, useState } from 'react';
import { useTimerConfirm } from './TimerConfirmDialog';
import { decodeTimerSession, decodeTimerSolve, type TimerDatabase } from '@cuberoot/shared/timer/persistence';
import { isTimerEventId, type Solve } from '@cuberoot/shared/timer/types';
import type { TimerSyncEntry, createTimerBackupClient } from '@cuberoot/shared/timer/backup-client';
import { indexedTimerRows } from './timer-storage';

type Exchange = ReturnType<typeof createTimerBackupClient>['sync'];
type SyncHost = {
  uid?: number;
  exchange: Exchange;
  read(): Promise<TimerDatabase>;
  merge(entries: TimerSyncEntry[], valid: () => boolean): Promise<void>;
};
const enabledKey = 'timer.sync.account';
const changed = 'timer-sync-control';
type Status = 'idle' | 'saving' | 'saved' | 'pending' | 'oversized';
let latest: Status = 'idle';
function publish(status: Status) {
  latest = status;
  window.dispatchEvent(new Event('timer-sync-status'));
}
function enabled(uid?: number) {
  try { return !!uid && localStorage.getItem(enabledKey) === String(uid); }
  catch { return false; }
}

// Only append unknown IDs. The host re-reads its current database at commit time,
// so an offline solve recorded during a network request cannot be overwritten.
export function mergeTimerEntries(db: TimerDatabase, entries: TimerSyncEntry[]) {
  // Bound the ID index by the remote page size, not the local history size.
  const additions = new Map<string, TimerSyncEntry>();
  for (const entry of entries) {
    if (!additions.has(entry.solve.id)) additions.set(entry.solve.id, entry);
  }
  if (!additions.size) return db;
  for (const events of Object.values(db.dataBySession)) {
    for (const list of Object.values(events)) {
      for (const solve of list ?? []) {
        if (additions.delete(solve.id) && !additions.size) return db;
      }
    }
  }

  const data = Object.assign(Object.create(null), db.dataBySession) as TimerDatabase['dataBySession'];
  let sessions = db.sessions;
  const touched = new Set<Solve[]>();
  for (const { session, solve: raw } of additions.values()) {
    const solve = isTimerEventId(raw.event) && decodeTimerSolve(raw, raw.event);
    if (!solve) throw new Error('Invalid timer sync solve');
    if (typeof session.id !== 'string') throw new Error('Invalid timer sync session');
    if (!data[session.id]) {
      const decoded = decodeTimerSession(session);
      if (!decoded) throw new Error('Invalid timer sync session');
      if (sessions === db.sessions) sessions = db.sessions.slice();
      sessions.push(decoded);
      data[decoded.id] = {};
    }
    // Copy only buckets receiving new entries. Existing replay payloads are
    // already validated and can be shared, even for a backdated insertion.
    const previous = db.dataBySession[session.id];
    if (data[session.id] === previous) data[session.id] = { ...previous };
    const events = data[session.id];
    let list = events[solve.event];
    if (!list || !touched.has(list)) {
      list = events[solve.event] = [...(list ?? [])];
      touched.add(list);
    }
    list.push(solve);
  }
  for (const list of touched) list.sort((a, b) => a.ts - b.ts);
  return { ...db, sessions, dataBySession: data };
}

export function useTimerSync(host: SyncHost) {
  const current = useRef(host);
  current.current = host;
  const uid = host.uid;
  useEffect(() => {
    if (!uid) return;
    // A different signed-in user must explicitly opt in on this device.
    try {
      if (localStorage.getItem(enabledKey) && !enabled(uid)) localStorage.removeItem(enabledKey);
    } catch { return; }
    const ledger = indexedTimerRows('cuberoot-sync-' + uid);
    let known: Map<string,string> | undefined;
    let active = true, requested = false;
    let pending: AbortController | undefined;
    let timer = 0;
    const sync = async () => {
      if (!active || !enabled(uid)) return;
      if (pending) { requested = true; return; }
      const controller = pending = new AbortController();
      const valid = () => active && !controller.signal.aborted && current.current.uid === uid && enabled(uid);
      publish('saving');
      try {
        known ??= new Map(await ledger.read());
        if (!valid()) return;
        const db = await current.current.read();
        if (!valid()) return;
        const additions: TimerSyncEntry[] = [];
        for (const session of db.sessions) {
          for (const list of Object.values(db.dataBySession[session.id])) {
            for (const solve of list ?? []) if (!known.has('id:' + solve.id)) additions.push({ session, solve });
          }
        }
        let from = 0, more = true, oversized = false;
        const encoder = new TextEncoder();
        while (valid() && (more || from < additions.length)) {
          const out: TimerSyncEntry[] = [];
          let size = 0;
          while (from < additions.length && out.length < 500) {
            const entry = additions[from];
            const bytes = encoder.encode(JSON.stringify(entry)).length;
            if (bytes > 4 * 1024 * 1024 - 512) {
              oversized = true;
              from++;
              continue;
            }
            size += bytes;
            if (size > 3500000 && out.length) break;
            out.push(entry); from++;
          }
          const cursor = known.get('cursor') ?? '0';
          const page = await current.current.exchange(uid, cursor, out, controller.signal);
          if (!valid()) return;
          if (!/^\d+$/.test(page.cursor) || !Array.isArray(page.entries) || (page.more && page.cursor === cursor)) throw new Error('Bad sync page');
          more = page.more;
          const incoming = page.entries.filter(entry => !known!.has('id:' + entry.solve.id));
          if (incoming.length) await current.current.merge(incoming, valid);
          if (!valid()) return;
          const put: [string,string][] = [['cursor',page.cursor]];
          for (const {solve} of [...page.entries,...out]) put.push(['id:' + solve.id,'1']);
          const revision = crypto.randomUUID();
          await ledger.commit({ expected:known.get('revision') ?? '',revision,put,remove:[] }, valid);
          known.set('revision', revision);
          for (const [key,value] of put) known.set(key,value);
        }
        if (valid()) publish(oversized ? 'oversized' : 'saved');
      } catch {
        known = undefined;
        if (valid()) publish('pending');
      } finally {
        pending = undefined;
        if (active && requested) { requested = false; schedule(); }
      }
    };
    function schedule() {
      window.clearTimeout(timer);
      if (enabled(uid)) timer = window.setTimeout(() => void sync(), 1800);
      else { pending?.abort(); publish('idle'); }
    }
    const resume = () => { if (document.visibilityState === 'visible') schedule(); };
    const preference = (event: StorageEvent) => { if (!event.key || event.key === enabledKey) schedule(); };
    window.addEventListener('storage', preference);
    document.addEventListener('visibilitychange', resume);
    const events = [changed, 'timer-saved', 'online', 'focus', 'pageshow'];
    for (const key of events) window.addEventListener(key,schedule);
    schedule();
    return () => {
      window.removeEventListener('storage', preference);
      document.removeEventListener('visibilitychange', resume);
      active = false;
      pending?.abort();
      window.clearTimeout(timer);
      for (const key of events) window.removeEventListener(key,schedule);
    };
  }, [uid]);
}

export function TimerSyncControl({ uid, language }: { uid?: number; language:'en'|'zh' }) {
  const tr = (text:{en:string;zh:string}) => text[language];
  const confirmDialog = useTimerConfirm();
  const [on,setOn] = useState(enabled(uid));
  const [status,setStatus] = useState(latest);
  useEffect(() => {
    const update = () => { setStatus(latest); setOn(enabled(uid)); };
    update();
    window.addEventListener('timer-sync-status',update);
    return () => window.removeEventListener('timer-sync-status',update);
  }, [uid]);
  if (!uid) return null;
  return <div className="timer-migration">
    <div className="migration-actions">
      <strong>{tr({ zh:'跨设备同步',en:'Sync across devices' })}</strong>
      <button type="button" aria-pressed={on} onClick={() => {
        const apply = () => {
          try {
            if (on) localStorage.removeItem(enabledKey);
            else localStorage.setItem(enabledKey,String(uid));
            setOn(!on);
            window.dispatchEvent(new Event(changed));
          } catch { setStatus('pending'); }
        };
        if (on) { apply(); return; }
        void confirmDialog({
          message: tr({ zh:'将本机全部成绩和备注上传到当前账号，并合入其他设备的新成绩？修改和删除只影响本机。',en:'Upload all local solves and notes to this account and add new solves from other devices? Edits and deletions stay local.' }),
          confirmLabel: tr({ zh:'开启同步', en:'Turn on' }),
        }).then(accepted => { if (accepted) apply(); });
      }}>{on ? tr({zh:'关闭同步',en:'Turn off'}) : tr({zh:'开启同步',en:'Turn on'})}</button>
    </div>
    <p>{tr({ zh:'自动合并新增成绩。修改和删除仅在本机生效。', en:'New solves merge automatically. Edits and deletions stay local.' })}</p>
    {on && <p role="status">{{ idle:tr({zh:'等待同步',en:'Waiting'}),saving:tr({zh:'同步中…',en:'Syncing…'}),saved:tr({zh:'已同步',en:'Synced'}),oversized:tr({zh:'部分单条成绩超过同步大小限制，只保存在本机，请导出备份。',en:'Some individual solves exceed the sync limit and remain on this device. Export a backup.'}),pending:tr({zh:'同步未完成，联网或重新打开时重试。',en:'Sync pending. Reconnect or reopen to retry.'}) }[status]}
      <button className="hint-btn" type="button" onClick={() => window.dispatchEvent(new Event(changed))}>{tr({zh:'立即同步',en:'Sync now'})}</button></p>}
  </div>;
}
