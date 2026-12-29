import { officeDatabase } from './ledger.ts';
import { newRoom, runRadio, type RunningRadio } from './radio-run.ts';
import {
  dayShifts,
  radioActive,
  type RadioAction,
  type RadioRoom,
  type RadioIndex,
  type RadioSnapshot,
  type ReviewSelection,
} from './radio-model.ts';
import { checked, cleanSetup } from './radio-tools.ts';
import type { Revision } from './radio-model.ts';
import { workshop } from './radio-work.ts';

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
export function exchanges(room: RadioRoom) {
  return room.messages.reduce((n, m) => n + Number(m.from !== 'host' && m.to !== 'host'), 0);
}

// Kept outside the ordinary task ledger: opening a channel never enumerates,
// queues or resumes the host's desktop threads.
export function channelStore(directory: string, root: string) {
  const db = officeDatabase(directory, 'channels');
  db.exec(`CREATE TABLE IF NOT EXISTS channels (
   root TEXT NOT NULL,id TEXT NOT NULL,startedAt INTEGER NOT NULL,topic TEXT NOT NULL,
   status TEXT NOT NULL,count INTEGER NOT NULL,data TEXT NOT NULL, owner INTEGER,
   PRIMARY KEY(root,id)
 );
 CREATE UNIQUE INDEX IF NOT EXISTS one_room ON channels(root) WHERE owner IS NOT NULL;
 CREATE TABLE IF NOT EXISTS channel_changes (
   root TEXT NOT NULL,id TEXT NOT NULL,data TEXT NOT NULL,
   PRIMARY KEY(root,id), FOREIGN KEY (root,id) REFERENCES channels(root,id)
 )`);
  // The offline player gets an event ledger, never source or code excerpts.
  const changes = db.prepare('SELECT data FROM channel_changes WHERE root=? AND id=?');
  const stage = db.prepare(
    'INSERT INTO channel_changes(root,id,data) VALUES (?,?,?) ON CONFLICT(root,id) DO UPDATE SET data=excluded.data'
  );
  const load = db.prepare('SELECT data FROM channels WHERE root=? AND id=?');
  const live = db.prepare('SELECT data,owner FROM channels WHERE root=? AND owner IS NOT NULL');
  const groups = db.prepare(
    'SELECT id,startedAt,topic,status,count FROM channels WHERE root=? ORDER BY startedAt DESC'
  );
  const source = db.prepare("SELECT json_extract(data,'$.source') AS source FROM channels WHERE root=? AND id=?");
  const sources = new Map<string, RadioRoom['source']>();
  const mark = db.prepare(
    "UPDATE channels SET data=? WHERE root=? AND id=? AND owner IS NULL AND json_extract(data,'$.revision')=?"
  );
  const start = db.prepare(
    'INSERT INTO channels(root,id,startedAt,topic,status,count,data,owner) VALUES (?,?,?,?,?,?,?,?)'
  );
  const update = db.prepare('UPDATE channels SET status=?,count=?,data=?,owner=? WHERE root=? AND id=? AND owner=?');
  const save = (room: RadioRoom, owner = process.pid) => {
    const result = update.run(
      room.status,
      exchanges(room),
      JSON.stringify(room),
      radioActive(room.status) ? owner : null,
      root,
      room.id,
      owner
    );
    checked(result.changes === 1, 'storage');
  };
  function recover() {
    const row = live.get(root);
    if (!row) return;
    try {
      process.kill(Number(row.owner), 0);
      return;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ESRCH') return;
    }
    const room = JSON.parse(String(row.data)) as RadioRoom;
    // Last observed activity, never an inferred successful clock-out.
    room.status = 'interrupted';
    room.error = 'codex_uncertain';
    room.revision++;
    room.endedAt = Math.max(
      room.startedAt,
      ...room.seats.map((s) => s.startedAt ?? 0),
      ...room.messages.flatMap((m) => [
        m.at,
        ...m.receipts.map((r) => r.repliedAt ?? r.seenAt ?? r.acceptedAt ?? r.sentAt ?? 0),
      ])
    );
    for (const seat of room.seats)
      if (!seat.endedAt) {
        seat.state = 'stopped';
        seat.endedAt = room.endedAt;
      }
    for (const m of room.messages) for (const r of m.receipts) if (!r.acceptedAt) r.error ??= 'codex_uncertain';
    save(room, Number(row.owner));
  }
  recover();
  return {
    list: () =>
      (groups.all(root) as Omit<RadioIndex, 'source'>[]).map((index) => {
        const kind = sources.get(index.id) ?? (source.get(root, index.id)?.source as RadioRoom['source']);
        sources.set(index.id, kind);
        return { ...index, source: kind };
      }),
    read(id: string): RadioRoom | undefined {
      const row = load.get(root, id);
      return row ? JSON.parse(String(row.data)) : undefined;
    },
    create(room: RadioRoom) {
      checked(!load.get(root, room.id), 'duplicate');
      if (radioActive(room.status)) {
        recover();
        checked(!live.get(root), 'codex_busy');
      }
      try {
        start.run(
          root,
          room.id,
          room.startedAt,
          room.topic,
          room.status,
          exchanges(room),
          JSON.stringify(room),
          radioActive(room.status) ? process.pid : null
        );
      } catch {
        throw Error('storage');
      }
    },
    save,
    // The host records an existing decision. This never writes to project files,
    // modifies messages or changes the version of a superseded proposal.
    review(room: RadioRoom, revision: number, selection: ReviewSelection) {
      checked(
        room.endedAt &&
          !radioActive(room.status) &&
          room.source === 'project' &&
          selection &&
          typeof selection.file === 'string'
      );
      checked(room.revision === revision, 'revision');
      const { file, start, outcome } = selection;
      checked(start === undefined || (Number.isSafeInteger(start) && start > 0));
      checked(['applied', 'adapted', 'skipped', 'pending'].includes(outcome));
      const group = room.edits?.filter(
        (e) => e.file === file && e.outcome !== 'replaced' && (start === undefined || e.start === start)
      );
      checked(group?.length && (start === undefined || group.length === 1));
      for (const edit of group) {
        if (outcome === 'pending') delete edit.outcome;
        else edit.outcome = outcome;
      }
      room.revision++;
      checked(mark.run(JSON.stringify(room), root, room.id, revision).changes === 1, 'revision');
    },
    changes(id: string): Revision[] {
      const row = changes.get(root, id);
      return row ? JSON.parse(String(row.data)) : [];
    },
    stage(id: string, rows: Revision[]) {
      stage.run(root, id, JSON.stringify(rows));
    },
    close: () => db.close(),
  };
}

export function openChannel(directory: string, root: string, officeSource: boolean, paused: () => boolean) {
  const store = channelStore(directory, root);
  const waiters = new Set<() => void>();
  let live: RunningRadio | undefined;
  let closed = false;
  function changed() {
    for (const resume of waiters) resume();
  }
  function snapshot(id?: string): RadioSnapshot {
    checked(!closed, 'unavailable');
    const rooms = store.list();
    const selected = id || rooms[0]?.id;
    const room = selected && live?.room.id === selected ? live.room : selected ? store.read(selected) : undefined;
    checked(!id || room, 'missing');
    return { rooms, room, officeSource, paused: paused() };
  }
  function archived(id: string) {
    checked(typeof id === 'string' && uuid.test(id));
    const r = store.read(id);
    checked(r?.endedAt && !radioActive(r.status), 'missing');
    return r;
  }
  function act(action: RadioAction) {
    checked(!closed && action && typeof action.id === 'string' && uuid.test(action.id));
    const { id } = action;
    if (action.type === 'review') {
      store.review(archived(id), action.revision, action.selection);
    } else if (action.type === 'start') {
      checked(!paused(), 'chat_paused');
      checked(!live, 'codex_busy');
      const room = newRoom(id, cleanSetup(action.setup, root, officeSource));
      const work = action.files === undefined ? undefined : workshop(action.files, (rows) => store.stage(id, rows));
      if (work) {
        checked(room.source === 'brief');
        for (const owner of work.owners.values())
          checked(owner === undefined || room.seats.some((s) => s.id === owner));
        room.source = 'project';
        room.sources = [...work.owners].map(([name, owner]) => ({ name, owner }));
      }
      store.create(room);
      live = runRadio(
        room,
        root,
        (next) => {
          store.save(next);
          changed();
        },
        work
      );
      void live.done.then(() => {
        live = undefined;
        changed();
        if (closed) store.close();
      });
    } else {
      checked(live?.room.id === id, 'missing');
      if (action.type === 'stop') live.stop();
      else {
        checked(action.type === 'post' && action.post && typeof action.nonce === 'string' && uuid.test(action.nonce));
        live.post(action.post, action.nonce);
      }
    }
    return snapshot(id);
  }
  return {
    snapshot,
    act,
    recorded(id: string, playlist?: string[]) {
      const room = archived(id);
      if (playlist === undefined) return [room];
      const shifts = dayShifts(store.list(), room);
      checked(
        Array.isArray(playlist) && shifts.length === playlist.length && shifts.every((s, i) => s.id === playlist[i]),
        'revision'
      );
      return shifts.map((s) => (s.id === id ? room : archived(s.id)));
    },
    changes(id: string) {
      checked(uuid.test(id) && store.read(id)?.source === 'project', 'missing');
      return store.changes(id);
    },
    // The client renews the wait after each revision. No polling loop per
    // employee, no tokens in URLs and no extra inbound port.
    async after(id: string, revision: number, signal: AbortSignal) {
      if (
        !signal.aborted &&
        live?.room.id === id &&
        live.room.revision === revision &&
        radioActive(live.room.status) &&
        waiters.size < 24
      ) {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(finish, 8500);
          function finish() {
            clearTimeout(timer);
            signal.removeEventListener('abort', finish);
            waiters.delete(finish);
            resolve();
          }
          waiters.add(finish);
          signal.addEventListener('abort', finish, { once: true });
        });
      }
      return snapshot(id);
    },
    get active() {
      if (!live) return;
      const { room } = live;
      const last = room.messages.at(-1);
      return {
        id: room.id,
        count: exchanges(room),
        seats: room.seats.map((s) => ({
          name: s.name,
          here: !!s.startedAt && !s.endedAt,
          speaking: last?.from === s.id && Date.now() - last.at < 4500,
        })),
      };
    },
    close() {
      closed = true;
      changed();
      if (live) live.stop();
      else store.close();
    },
  };
}
