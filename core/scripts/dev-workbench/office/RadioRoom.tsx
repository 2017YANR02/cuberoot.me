import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  AlarmClockCheck,
  Archive,
  Check,
  FileDiff,
  ListVideo,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import { Modal } from './Panels.tsx';
import { RoomHistory, ChannelSummary } from './ChannelSummary.tsx';
import { RadioSetupForm } from './RadioSetupForm.tsx';
import { RadioComposer } from './RadioComposer.tsx';
import { RadioReplay } from './RadioReplay.tsx';
import { RadioReview } from './RadioReview.tsx';
import {
  dayShifts,
  radioActive,
  type RadioAction,
  type RadioSnapshot,
  type RadioSetup,
  type RadioMessage,
  type RadioPost,
  type WorkFile,
} from './radio-model.ts';
import { explain, issues, request, tr } from './local.ts';
import './radio-room.css';

type Playlist = { ids: string[]; speed: number };
export function Channel({
  project,
  paused,
  close,
  onAir,
}: {
  project: string;
  paused: boolean;
  close: () => void;
  onAir?: string;
}) {
  const [data, show] = useState<RadioSnapshot>();
  const [edit, setEdit] = useState<'blank' | 'again'>();
  const [busy, lock] = useState(false);
  const [closing, askToClose] = useState(false);
  const [quote, setQuote] = useState<RadioMessage>();
  const [problem, warn] = useState('');
  const [archive, saved] = useState('');
  const [code, inspect] = useState(false);
  const [playing, queue] = useState<Playlist>();
  const [saveDay, confirmDay] = useState<string[]>();
  const requestId = useRef(0);
  const [subscription, renew] = useState(0);
  const pending = useRef(false);
  const room = data?.room;
  const setup = !!data && (!room || !!edit);
  const active = data?.rooms.find((r) => radioActive(r.status));
  const review = room && !setup;
  const shifts = dayShifts(data?.rooms ?? [], room);
  const total = shifts.reduce((n, s) => n + s.count, 0);
  const rank = shifts.findIndex((s) => s.id === room?.id);
  const form: RadioSetup | undefined =
    room && edit === 'again'
      ? {
          roles: room.seats.map(({ name, role }) => ({ name, role })),
          topic: room.topic,
          source: 'brief',
          language: room.language,
          budget: room.budget,
        }
      : undefined;
  const apply = useCallback((snapshot: RadioSnapshot) => {
    show((old) =>
      old?.room && old.room.id === snapshot.room?.id && old.room.revision > snapshot.room.revision ? old : snapshot
    );
  }, []);
  const load = useCallback(
    async (id?: string, playlist?: Playlist) => {
      const ticket = ++requestId.current;
      try {
        const result = await request<RadioSnapshot>(project, id ? 'radio/' + id : 'radio');
        if (requestId.current !== ticket) return;
        apply(result);
        queue(playlist);
        confirmDay(undefined);
        inspect(false);
        setEdit(undefined);
        warn('');
        setQuote(undefined);
        askToClose(false);
        saved('');
      } catch (e) {
        if (requestId.current === ticket) {
          queue(undefined);
          warn(explain(e));
        }
      } finally {
        // A manual refresh invalidates the previous watch even when the
        // current room and status did not change or loading failed.
        if (requestId.current === ticket) renew((x) => x + 1);
      }
    },
    [apply, project]
  );
  useEffect(() => {
    void load();
    return () => {
      requestId.current++;
    };
  }, [load]);
  // Another Dev window can start a shift or finish a review. Refresh the
  // history without redirecting an open replay or replacing a work brief.
  useEffect(() => {
    if (!room || radioActive(room.status)) return;
    const controller = new AbortController();
    const id = room.id;
    const ticket = requestId.current;
    async function updateHistory() {
      try {
        const next = await request<RadioSnapshot>(
          project,
          'radio/' + id,
          undefined,
          AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])
        );
        if (ticket === requestId.current && !controller.signal.aborted && !pending.current && next.room?.id === id)
          apply(next);
      } catch {
        // The current replay remains usable offline. A manual reload reports errors.
      }
    }
    if (onAir !== active?.id) void updateHistory();
    window.addEventListener('focus', updateHistory);
    return () => {
      controller.abort();
      window.removeEventListener('focus', updateHistory);
    };
  }, [room?.id, room?.status, onAir, project, apply]);
  // Wait for a revision on the existing same-origin endpoint. A stale tab
  // cannot redirect the composer or replay into a different shift.
  useEffect(() => {
    if (!room || !radioActive(room.status)) return;
    const c = new AbortController(),
      ticket = requestId.current,
      id = room.id;
    let timer: number;
    let revision = room.revision;
    async function watch() {
      if (c.signal.aborted || ticket !== requestId.current) return;
      let backoff = 100;
      try {
        const next = await request<RadioSnapshot>(
          project,
          'radio/' + id + '/' + revision,
          undefined,
          AbortSignal.any([c.signal, AbortSignal.timeout(13000)])
        );
        if (c.signal.aborted || ticket !== requestId.current || next.room?.id !== id) return;
        apply(next);
        revision = next.room.revision;
        warn((old) => (old === issues.offline ? '' : old));
        if (!radioActive(next.room.status)) return;
      } catch {
        if (c.signal.aborted || ticket !== requestId.current) return;
        warn(issues.offline);
        backoff = 1500;
      }
      timer = window.setTimeout(watch, backoff);
    }
    void watch();
    return () => {
      c.abort();
      window.clearTimeout(timer);
    };
  }, [room?.id, room?.status, project, apply, subscription]);
  async function act(body: RadioAction) {
    if (pending.current) throw Error('codex_busy');
    pending.current = true;
    lock(true);
    const ticket = requestId.current;
    try {
      const result = await request<RadioSnapshot>(project, 'radio', body);
      if (ticket !== requestId.current) return;
      apply(result);
      warn('');
      askToClose(false);
      if (body.type === 'start') {
        setQuote(undefined);
        setEdit(undefined);
        saved('');
      }
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  const start = useRef<{ payload: string; id: string } | undefined>(undefined);
  function launch(next: RadioSetup, files?: WorkFile[]) {
    if (pending.current) return;
    const payload = JSON.stringify([next, files]);
    if (start.current?.payload !== payload) start.current = { payload, id: crypto.randomUUID() };
    void act({ type: 'start', id: start.current.id, setup: next, files }).then(
      () => {
        start.current = undefined;
      },
      (e) => warn(explain(e))
    );
  }
  async function exportRoom(playlist?: string[]) {
    if (!room || busy || pending.current) return;
    pending.current = true;
    lock(true);
    try {
      const result = await request<{ path: string }>(project, 'radio', { type: 'export', id: room.id, playlist });
      saved(result.path);
      confirmDay(undefined);
    } catch (e) {
      warn(explain(e));
    } finally {
      pending.current = false;
      lock(false);
    }
  }
  async function send(post: RadioPost, nonce: string) {
    if (!room) throw Error('missing');
    await act({ type: 'post', id: room.id, post, nonce });
  }
  const reuse = tr({ zh: '复用排班', en: 'Reuse crew' });
  const title = tr({ zh: '实时协作', en: 'Live channel' });
  const saveCopy = tr({ zh: '保存离线回放', en: 'Save offline replay' });
  const compare = code ? tr({ zh: '回到讨论', en: 'Discussion' }) : tr({ zh: '查看代码', en: 'View code' });
  const playLabel = playing
    ? tr({ zh: '停止连播', en: 'Stop playlist' })
    : tr({ zh: '连播 ' + shifts.length + ' 班', en: 'Play ' + shifts.length + ' shifts' });
  const dayLabel = tr({ zh: '保存这 ' + shifts.length + ' 班', en: 'Save ' + shifts.length + ' shifts' });
  const resetPlay = () => {
    queue(undefined);
    confirmDay(undefined);
  };
  const advance = (speed: number) => {
    if (!playing || !room) return;
    const next = playing.ids[playing.ids.indexOf(room.id) + 1];
    if (next) void load(next, { ...playing, speed });
    else queue(undefined);
  };
  return (
    <Modal
      title={title}
      icon={<Radio size={21} />}
      kind="radio-shell"
      close={close}
      busy={busy}
      action={
        data && (
          <>
            {room && setup && (
              <button
                className="radio-action"
                onClick={() => {
                  setEdit(undefined);
                  warn('');
                }}
                disabled={busy}
              >
                <ArrowLeft size={16} />
                {tr({ zh: '返回', en: 'Back' })}
              </button>
            )}
            {data.rooms.length > 0 && (
              <RoomHistory
                rooms={data.rooms}
                current={review ? room.id : undefined}
                pick={(id) => void load(id)}
                disabled={busy}
              />
            )}
            {review && !!room.edits?.length && (
              <button
                type="button"
                className="radio-action"
                aria-pressed={code}
                title={compare}
                aria-label={compare}
                disabled={busy}
                onClick={() => {
                  resetPlay();
                  inspect(!code);
                }}
              >
                <FileDiff size={16} />
                <span>{compare}</span>
              </button>
            )}
            {review && room.endedAt && (
              <button
                type="button"
                className="radio-action"
                aria-label={saveCopy}
                title={saveCopy}
                disabled={busy}
                onClick={() => void exportRoom()}
              >
                <Archive size={16} />
                <span>{tr({ zh: '离线保存', en: 'Save' })}</span>
              </button>
            )}
            {active && active.id !== room?.id && (
              <button className="action primary" disabled={busy} onClick={() => void load(active.id)}>
                {tr({ zh: '回到实况', en: 'Live' })}
              </button>
            )}
            {review && !active && (
              <>
                <button
                  className="radio-action"
                  aria-label={reuse}
                  title={reuse}
                  onClick={() => {
                    resetPlay();
                    setEdit('again');
                    inspect(false);
                    warn('');
                    saved('');
                  }}
                  disabled={busy}
                >
                  <RotateCcw size={16} />
                  <span>{reuse}</span>
                </button>
                <button
                  className="action primary"
                  aria-label={tr({ zh: '新建频道', en: 'New channel' })}
                  onClick={() => {
                    resetPlay();
                    setEdit('blank');
                    inspect(false);
                    warn('');
                    saved('');
                  }}
                  disabled={busy}
                >
                  <Plus size={17} />
                  <span>{tr({ zh: '新建频道', en: 'New shift' })}</span>
                </button>
              </>
            )}
            {review && active?.id === room.id && room.status !== 'closing' && (
              <button type="button" className="action secondary" disabled={busy} onClick={() => askToClose(!closing)}>
                <AlarmClockCheck size={17} />
                {tr({ zh: '下班', en: 'Clock out' })}
              </button>
            )}
          </>
        )
      }
    >
      {problem && (
        <div className="radio-note warning" role="alert">
          <span>{problem}</span>
          <button className="plain" disabled={busy} onClick={() => void load(room?.id)}>
            <RefreshCw size={14} />
            {tr({ zh: '重新读取', en: 'Reload' })}
          </button>
        </div>
      )}
      {!data && !problem && (
        <div className="radio-wait">{tr({ zh: '正在读取会议记录', en: 'Opening channel history' })}</div>
      )}
      {archive && (
        <div role="status" className="radio-note">
          <Check size={16} />
          <span>
            {tr({ zh: '离线回放已保存', en: 'Replay saved' })} <code>{archive}</code>
          </span>
          <button className="plain" onClick={() => saved('')} aria-label={tr({ zh: '知道了', en: 'Dismiss' })}>
            <X size={16} />
          </button>
        </div>
      )}
      {review && (
        <>
          {closing && room.status !== 'closing' && (
            <div className="radio-note">
              <span>
                {tr({
                  zh: '停止本场发言，请成员交接后下班。其他工位的任务继续运行。',
                  en: 'Close the floor and collect handovers. Other desks keep working.',
                })}
              </span>
              <button className="plain" onClick={() => askToClose(false)}>
                {tr({ zh: '取消', en: 'Cancel' })}
              </button>
              <button
                className="action primary"
                disabled={busy}
                onClick={() => void act({ type: 'stop', id: room.id }).catch((e) => warn(explain(e)))}
              >
                {tr({ zh: '收班交接', en: 'End shift' })}
              </button>
            </div>
          )}
          {saveDay && (
            <div className="radio-note">
              <span>
                {tr({
                  zh: '离线保存当天同类的 ' + saveDay.length + ' 场会议，包括单发消息和交接摘要，不含代码对比。',
                  en:
                    'Save ' +
                    saveDay.length +
                    ' shifts of the same type on this day. This includes direct messages and reports, excluding code comparisons.',
                })}
              </span>
              <button type="button" className="plain" onClick={() => confirmDay(undefined)} disabled={busy}>
                {tr({ zh: '取消', en: 'Cancel' })}
              </button>
              <button type="button" className="action primary" disabled={busy} onClick={() => void exportRoom(saveDay)}>
                {tr({ zh: '保存到本机', en: 'Save locally' })}
              </button>
            </div>
          )}
          <ChannelSummary
            room={room}
            key={'brief-' + room.id}
            tools={
              !code &&
              shifts.length > 1 && (
                <div className="radio-day">
                  <small>
                    {tr({
                      zh: '第 ' + (rank + 1) + ' / ' + shifts.length + ' 班　共 ' + total + ' 条互发消息',
                      en: 'Shift ' + (rank + 1) + ' / ' + shifts.length + '　' + total + ' staff messages',
                    })}
                  </small>
                  <button
                    type="button"
                    className="radio-action"
                    disabled={busy}
                    aria-pressed={!!playing}
                    aria-label={playLabel}
                    title={playLabel}
                    onClick={() =>
                      playing ? queue(undefined) : void load(shifts[0].id, { ids: shifts.map((s) => s.id), speed: 8 })
                    }
                  >
                    {playing ? <Square size={14} /> : <ListVideo size={17} />}
                    <span>{playLabel}</span>
                  </button>
                  <button
                    type="button"
                    className="radio-action"
                    disabled={busy}
                    aria-label={dayLabel}
                    title={dayLabel}
                    onClick={() => {
                      queue(undefined);
                      saved('');
                      confirmDay(shifts.map((s) => s.id));
                    }}
                  >
                    <Archive size={15} />
                    <span>{dayLabel}</span>
                  </button>
                </div>
              )
            }
          />
          {room.error && (
            <div className="radio-note warning" role="status">
              {issues[room.error] || issues.unavailable}
            </div>
          )}
          {code && (
            <RadioReview
              key={'review-' + room.id}
              project={project}
              room={room}
              close={() => inspect(false)}
              busy={busy}
              review={(selection) => act({ type: 'review', id: room.id, revision: room.revision, selection })}
            />
          )}
          <RadioReplay
            key={room.id + !!playing}
            sequence={playing ? { speed: playing.speed, advance } : undefined}
            room={room}
            onReply={busy ? undefined : setQuote}
            composer={
              room.status === 'live' ? (
                <RadioComposer room={room} quote={quote} clearQuote={setQuote} send={send} />
              ) : undefined
            }
          />
        </>
      )}
      {setup && (
        <RadioSetupForm
          seed={form}
          paused={paused || !!active}
          officeSource={data.officeSource}
          busy={busy}
          start={launch}
        />
      )}
    </Modal>
  );
}
