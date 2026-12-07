'use client';
// 阶段菜单内的遮罩清单编辑器(仅管理员可见)。
//
// 标签与显隐用条目覆盖层；分组顺序、组内顺序与跨组归属一次保存完整布局。
import { Tooltip } from '@/components/Tooltip';
import { useMemo, useState, type ReactNode } from 'react';
import { Eye, EyeOff, Menu, Trash2, X } from '@app-foundation/icons/lucide';
import { DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, verticalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import SortableCard from '@/components/SortableCard';
import { useT } from '@/hooks/useT';
import {
  deleteSimMask, saveSimMaskLayout, saveSimMask, PRESET_PREFIX,
  type SimMaskRow, type SimMaskInput,
} from '@/lib/sim-masks-api';
import { maskRowsForOrder, maskDisplayIdentifier, PRESET_GROUP } from './engine/nxn/maskConfig';
import type { StickeringGroup } from './engine/nxn/stickering';
import './sim-mask-admin.css';

/** 英文名 → URL 里能看的 key;重名自动加序号,空名回退时间戳。 */
function presetKey(labelEn: string, labelZh: string, taken: Set<string>): string {
  const base = (labelEn || labelZh).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const stem = base || `m${Date.now().toString(36)}`;
  let key = PRESET_PREFIX + stem;
  for (let n = 2; taken.has(key); n++) key = `${PRESET_PREFIX}${stem}-${n}`;
  return key;
}

export default function SimMaskAdmin({
  order, groups: initialGroups, rows, onReload, onClose, groupLabel, defaultLabel,
  pickedSids, pick, rest, renderPreview, onBusyChange, onStartPicking,
}: {
  /** 阶数(覆盖行按阶存:点选清单绑死阶数,内置条目也按阶各记一份)。 */
  order: number;
  /** 含隐藏项的完整分组(applyMaskConfig 的 includeHidden 版本),顺序即当前显示顺序。 */
  groups: StickeringGroup[];
  rows: SimMaskRow[];
  onReload: () => Promise<void>;
  onClose: () => void;
  onStartPicking: () => void;
  onBusyChange: (busy: boolean) => void;
  renderPreview: (key: string, row: SimMaskInput | SimMaskRow | undefined) => ReactNode;
  groupLabel: (group: string) => string;
  /** 代码里的默认标签(改名输入框的 placeholder,让人看得见默认是什么)。 */
  defaultLabel: (key: string, lang: 'zh' | 'en') => string;
  /** 当前「自定义阶段」点选的贴纸清单 + 画法 —— 存成新遮罩用的就是这三样。 */
  pickedSids: string;
  pick: string;
  rest: string;
}) {
  const t = useT();
  const cfg = useMemo(() => maskRowsForOrder(rows, order), [rows, order]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [groups, setGroups] = useState(initialGroups);
  const [draft, setDraft] = useState<Record<string, SimMaskInput>>({});
  const [deleted, setDeleted] = useState<string[]>([]);
  const [newZh, setNewZh] = useState('');
  const [newEn, setNewEn] = useState('');
  const saveAll = async () => {
    if (busy) return;
    setBusy(true);
    onBusyChange(true);
    setErr(null);
    try {
      for (const row of Object.values(draft)) await saveSimMask(row);
      for (const key of deleted) await deleteSimMask(key);
      if (groups !== initialGroups) await saveSimMaskLayout({ cubeSize: order, groups });
      await onReload();
      onClose();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  };

  const rowOf = (key: string) => draft[key] ?? cfg.get(key);
  const draftOf = (key: string) => {
    const r = rowOf(key);
    return { zh: r?.labelZh ?? '', en: r?.labelEn ?? '' };
  };

  /** 一行的完整 upsert(标签 / 显隐 都走它;custom 行要把 sids 原样带回去,别被覆盖成空)。 */
  const editRow = (key: string, patch: { zh?: string; en?: string; hidden?: boolean }) => {
    const r = rowOf(key);
    const d = draftOf(key);
    const isPreset = key.startsWith(PRESET_PREFIX);
    setDraft((prev) => ({ ...prev, [key]: {
        maskKey: key,
        kind: isPreset ? 'custom' : 'builtin',
        cubeSize: order,
        hidden: patch.hidden ?? r?.hidden ?? false,
        labelZh: patch.zh ?? d.zh,
        labelEn: patch.en ?? d.en,
        sids: r?.sids ?? '',
        pick: r?.pick ?? 'regular',
        rest: r?.rest ?? 'ignored',
    } }));
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (busy || !over || active.id === over.id) return;
    const fromId = String(active.id);
    const toId = String(over.id);
    let next = groups.map((g) => ({ ...g, items: [...g.items] }));
    if (fromId.startsWith('group:')) {
      const from = groups.findIndex((g) => `group:${g.group}` === fromId);
      const to = groups.findIndex((g) => `group:${g.group}` === toId);
      if (from < 0 || to < 0) return;
      next = arrayMove(next, from, to);
    } else {
      const key = fromId.slice(5);
      const from = next.find((g) => g.items.includes(key));
      const targetKey = toId.slice(5);
      const to = next.find((g) => toId.startsWith('group:') ? `group:${g.group}` === toId : g.items.includes(targetKey));
      if (!from || !to) return;
      if (from === to && toId.startsWith('item:')) {
        from.items = arrayMove(from.items, from.items.indexOf(key), from.items.indexOf(targetKey));
      } else {
        from.items.splice(from.items.indexOf(key), 1);
        const at = toId.startsWith('item:') ? to.items.indexOf(targetKey) : to.items.length;
        to.items.splice(at, 0, key);
      }
    }
    setGroups(next);
  };

  const removeRow = (key: string) => {
      if (cfg.has(key)) setDeleted((prev) => [...prev, key]);
      setDraft((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setGroups((prev) => prev.map((g) => ({ ...g, items: g.items.filter((item) => item !== key) })));
  };

  const createPreset = () => {
    if (!pickedSids) return;
    const taken = new Set([...rows.map((r) => r.maskKey), ...Object.keys(draft)]);
    const key = presetKey(newEn, newZh, taken);
    setDraft((prev) => ({ ...prev, [key]: {
        maskKey: key,
        kind: 'custom',
        cubeSize: order,
        hidden: false,
        labelZh: newZh.trim(),
        labelEn: newEn.trim(),
        sids: pickedSids,
        pick,
        rest,
      } }));
      setGroups((prev) => prev.some((g) => g.group === PRESET_GROUP)
        ? prev.map((g) => g.group === PRESET_GROUP ? { ...g, items: [...g.items, key] } : g)
        : [...prev, { group: PRESET_GROUP, items: [key] }]);
      setNewZh('');
      setNewEn('');
  };

  return (
      <div className="sim-mask-admin">
        <div className="sim-mask-admin-head">
          <strong>{t('遮罩清单管理', 'Manage mask list')}</strong>
          <span className="sim-mask-admin-note">
            {t(`${order} 阶;改动对所有人生效`, `Cube size ${order}; changes are live for everyone`)}
          </span>
          <div className="sim-mask-admin-actions">
          <button type="button" className="sim-mask-admin-btn" disabled={busy || (!Object.keys(draft).length && !deleted.length && groups === initialGroups)} onClick={saveAll}>
            {t('保存', 'Save')}
          </button>
          <button type="button" className="sim-mask-admin-x" autoFocus disabled={busy} onClick={onClose} aria-label={t('取消编辑', 'Cancel editing')}>
            <X size={16} />
          </button>
          </div>
        </div>

        <div className="sim-mask-admin-new">
          <span className="sim-mask-admin-new-label">{t('把当前点选存成遮罩', 'Save current pick as a mask')}</span>
          {pickedSids ? (
            <>
              <input
                autoComplete="off"
                className="sim-mask-admin-input"
                value={newZh}
                disabled={busy}
                onChange={(e) => setNewZh(e.target.value)}
                aria-label={t('中文名', 'Chinese name')}
              />
              <input
                autoComplete="off"
                className="sim-mask-admin-input"
                value={newEn}
                disabled={busy}
                onChange={(e) => setNewEn(e.target.value)}
                aria-label={t('英文名', 'English name')}
              />
              <button
                type="button"
                className="sim-mask-admin-btn"
                onClick={createPreset}
                disabled={busy || (!newZh.trim() && !newEn.trim())}
              >
                {t('添加', 'Add')}
              </button>
            </>
          ) : (
            <>
              <button type="button" className="sim-mask-admin-btn" disabled={busy} onClick={onStartPicking}>
                {t('去点选贴纸', 'Pick stickers')}
              </button>
              <span className="sim-mask-admin-hint">
                {t('在魔方上点选贴纸，再打开此处保存。', 'Select stickers on the cube, then reopen this editor to save.')}
              </span>
            </>
          )}
        </div>

        <DndContext sensors={sensors} onDragEnd={onDragEnd}
          collisionDetection={(args) => closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((container) =>
            !String(args.active.id).startsWith('group:') || String(container.id).startsWith('group:')) })}>
        <SortableContext items={groups.map((g) => `group:${g.group}`)} strategy={verticalListSortingStrategy}>
        <div className="sim-mask-admin-list">
          {groups.map((g) => (
            <SortableCard key={g.group} id={`group:${g.group}`} draggable disabled={busy} stretch={false} dragIcon={<Menu size={16} />} className="sim-mask-admin-group" dragLabel={t('拖动调整分组顺序', 'Drag to reorder groups')}>
              <div className="sim-mask-admin-group-title">
                <strong>{groupLabel(g.group)}</strong>
                {g.items.length === 0 && <span>{t('空分组，可移入阶段', 'Empty group; move a stage here')}</span>}
              </div>
              <SortableContext items={g.items.map((key) => `item:${key}`)} strategy={verticalListSortingStrategy}>
              {g.items.map((key) => {
                const r = rowOf(key);
                const d = draftOf(key);
                const hidden = r?.hidden ?? false;
                const identifier = maskDisplayIdentifier(d.en.trim() || defaultLabel(key, 'en'));
                return (
                  <SortableCard key={key} id={`item:${key}`} draggable disabled={busy} stretch={false} dragIcon={<Menu size={16} />} className={`sim-mask-admin-row${hidden ? ' is-hidden' : ''}`} dragLabel={t('拖动调整阶段顺序或分组', 'Drag to reorder or move stage')}>
                    {renderPreview(key, r)}
                    <div className="sim-mask-admin-fields">
                    <code className="sim-mask-admin-key" title={identifier}>{identifier}</code>
                    <label className="sim-mask-admin-field">
                    <span>{t('中文名', 'Chinese name')}</span>
                    <input
                      autoComplete="off"
                      className="sim-mask-admin-input"
                      value={d.zh}
                      disabled={busy}
                      onChange={(e) => editRow(key, { zh: e.target.value })}
                      placeholder={defaultLabel(key, 'zh')}
                      aria-label={t('中文名', 'Chinese name')}
                    />
                    </label>
                    <label className="sim-mask-admin-field">
                    <span>{t('英文名', 'English name')}</span>
                    <input
                      autoComplete="off"
                      className="sim-mask-admin-input"
                      value={d.en}
                      disabled={busy}
                      onChange={(e) => editRow(key, { en: e.target.value })}
                      placeholder={defaultLabel(key, 'en')}
                      aria-label={t('英文名', 'English name')}
                    />
                    </label>
                    </div>
                    <div className="sim-mask-admin-row-actions">
                    <Tooltip content={hidden ? t('取消隐藏', 'Show again') : t('隐藏', 'Hide')}>{tip => <button {...tip}
                      type="button" className="sim-mask-admin-icon" disabled={busy}
                      onClick={() => editRow(key, { hidden: !hidden })}
                      aria-label={hidden ? t('取消隐藏', 'Show again') : t('隐藏', 'Hide')}
                    >
                      {hidden ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>}</Tooltip>
                    {key.startsWith(PRESET_PREFIX) && <Tooltip content={t('删除', 'Delete')}>{tip => <button {...tip}
                      type="button" className="sim-mask-admin-icon" disabled={busy || !r}
                      onClick={() => removeRow(key)}
                      aria-label={t('删除', 'Delete')}
                    >
                      <Trash2 size={14} />
                    </button>}</Tooltip>}
                    </div>
                  </SortableCard>
                );
              })}
              </SortableContext>
            </SortableCard>
          ))}
        </div>
        </SortableContext>
        </DndContext>

        {err && <div className="sim-mask-admin-err">{err}</div>}
      </div>
  );
}
