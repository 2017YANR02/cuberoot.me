import { useEffect, useState } from 'react';
import { ArrowUpToLine, Check, DoorOpen, Pencil, Pin, PinOff, Search } from 'lucide-react';
import type { Office, OfficeAction, ThreadOption } from './contract.ts';
import { clockTime, explain, request, tr } from './local.ts';
import { Modal } from './Panels.tsx';

export function Rooms({
  data,
  act,
  close,
  show,
}: {
  data: Office;
  act: (a: OfficeAction) => Promise<void>;
  close: () => void;
  show: () => void;
}) {
  const [options, setOptions] = useState<ThreadOption[]>([]);
  const [query, search] = useState('');
  const [edit, rename] = useState<{ id: string; name: string }>();
  const [error, warn] = useState('');
  const [busy, saving] = useState(false);
  const [loaded, ready] = useState(false);
  const { pins, employees, project } = data;
  useEffect(() => {
    let disposed = false;
    request<ThreadOption[]>(project.id, 'threads').then(
      (rows) => {
        if (!disposed) {
          setOptions(rows);
          ready(true);
        }
      },
      (e) => {
        if (!disposed) warn(explain(e));
      }
    );
    return () => {
      disposed = true;
    };
  }, [project.id]);
  const items = new Map(options.map((o) => [o.id, o]));
  for (const e of employees)
    if (e.threadId) items.set(e.threadId, { id: e.threadId, name: e.name, updatedAt: e.createdAt });
  const rooms = pins.map((p, i) => ({ ...p, slot: i, source: items.get(p.id) }));
  const hidden = new Set(pins.map((p) => p.id));
  const q = query.trim().toLowerCase();
  const list = [
    ...rooms,
    ...[...items.values()]
      .filter((t) => !hidden.has(t.id))
      .map((source) => ({ source, id: source.id, slot: -1, name: '' })),
  ].filter((row) => !q || [row.name, row.source?.name].join(' ').toLowerCase().includes(q));
  async function save(id: string, name: string | null, first = false) {
    if (busy) return;
    saving(true);
    warn('');
    try {
      await act({ action: 'pin', id, name, first });
      rename(undefined);
    } catch (e) {
      warn(explain(e));
    } finally {
      saving(false);
    }
  }
  return (
    <Modal
      close={close}
      title={tr({ zh: '管理工作室', en: 'Manage rooms' })}
      icon={<DoorOpen size={20} />}
      busy={busy}
      kind="rooms"
      action={
        <button disabled={busy} className="plain" onClick={show}>
          {tr({ zh: '返回首层', en: 'First floor' })}
        </button>
      }
    >
      <div className="rooms-head">
        <p className="sub">
          {tr({
            zh: '按固定顺序安排房间。修改门牌仅在本机生效，取消固定会保留原会话。',
            en: 'Pinned rooms come first. Door signs stay local. Unpinning keeps the conversation intact.',
          })}
        </p>
        <label className="query">
          <Search size={16} />
          <input
            type="search"
            data-initial-focus
            value={query}
            placeholder={tr({ zh: '搜索该项目的 Codex 会话', en: 'Search Codex threads in this project' })}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {error && (
          <p className="issue" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="panel-scroll rooms-list">
        {list.map(({ id, slot, source, name }) => (
          <div className="room-row" key={id}>
            <div className="room-main">
              <b>{name || source?.name || tr({ zh: '会话已不可用', en: 'Thread unavailable' })}</b>
              {name && <span className="sub">{source?.name}</span>}
              {slot < 0 && source && <time>{clockTime(source.updatedAt)}</time>}
            </div>
            {edit?.id === id ? (
              <form
                className="rename"
                onSubmit={(e) => {
                  e.preventDefault();
                  void save(id, edit.name);
                }}
              >
                <input
                  autoFocus
                  autoComplete="off"
                  maxLength={32}
                  placeholder={tr({ zh: '留空使用原名', en: 'Use original title' })}
                  value={edit.name}
                  onChange={(e) => rename({ id, name: e.target.value })}
                />
                <button className="plain" disabled={busy} type="submit">
                  <Check size={16} />
                  {tr({ zh: '保存', en: 'Save' })}
                </button>
                <button className="plain" disabled={busy} type="button" onClick={() => rename(undefined)}>
                  {tr({ zh: '取消', en: 'Cancel' })}
                </button>
              </form>
            ) : (
              <div className="room-actions">
                {slot >= 0 && source && (
                  <>
                    <button
                      disabled={busy}
                      className="round"
                      title={tr({ zh: '改门牌', en: 'Edit door sign' })}
                      onClick={() => rename({ id, name })}
                    >
                      <Pencil size={15} />
                    </button>
                    {slot > 0 && (
                      <button
                        disabled={busy}
                        className="round"
                        title={tr({ zh: '移到第一间', en: 'Move to front' })}
                        onClick={() => void save(id, name, true)}
                      >
                        <ArrowUpToLine size={15} />
                      </button>
                    )}
                  </>
                )}
                {slot < 0 ? (
                  <button className="action secondary" onClick={() => void save(id, '')} disabled={busy}>
                    <Pin size={14} />
                    {tr({ zh: '固定', en: 'Pin' })}
                  </button>
                ) : (
                  <button
                    disabled={busy}
                    title={tr({ zh: '取消固定', en: 'Unpin' })}
                    className="round"
                    onClick={() => void save(id, null)}
                  >
                    <PinOff size={15} />
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {loaded && !list.length && (
          <div className="empty-message">{tr({ zh: '没有找到会话', en: 'No conversations found' })}</div>
        )}
      </div>
    </Modal>
  );
}
