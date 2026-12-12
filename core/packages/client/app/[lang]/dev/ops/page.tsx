'use client';

import { useEffect, useState } from 'react';
import { Archive, Copy, Database, Folder, Hammer, Pencil, Plus, Sparkles, Terminal, Trash2, UploadCloud, X } from '@app-foundation/icons/lucide';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import MoreToggle from '@/components/MoreToggle';
import { useContentRefreshKey } from '@/hooks/useContentRefreshKey';
import { useCopy } from '@/hooks/useCopy';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
import { tr, useLang } from '@/i18n/tr';
import { useIsAdmin } from '@/lib/auth-store';
import { createCommand, updateCommand, deleteCommand, listCommands, type OpsCommandInput } from '@/lib/ops-api';
import DevTopbar from '../_shared/DevTopbar';
import './ops.css';

const CATEGORIES = [
  { id: 'db', zh: '数据库', en: 'Database', Icon: Database },
  { id: 'build', zh: '构建', en: 'Build', Icon: Hammer },
  { id: 'deploy', zh: '部署', en: 'Deploy', Icon: UploadCloud },
  { id: 'backup', zh: '备份', en: 'Backup', Icon: Archive },
  { id: 'prompt', zh: 'AI 提示词', en: 'AI prompts', Icon: Sparkles },
] as const;

type Lang = 'zh' | 'en';
type CategoryId = (typeof CATEGORIES)[number]['id'];

interface OpCommand extends Omit<OpsCommandInput, 'id' | 'category'> {
  id: string;
  category: CategoryId;
}

function RunbookIllustration() {
  return (
    <svg className="ops-illustration" viewBox="0 0 224 94" aria-hidden="true" focusable="false">
      <g transform="rotate(-6 112 48)">
        <path className="ops-book-shadow" d="M20 29q42-9 81 2 30-15 78-12l3 55q-44-4-78 12-39-12-81-3Z" />
        <path className="ops-book" d="M19 20q43-8 82 4 32-16 76-13l3 56q-43-4-77 12-40-12-81-4Z" />
        <path d="m101 24 2 55M36 35q23-3 46 3m-46 9q16-2 33 0" />
        <path className="ops-book-command" d="m124 34 7 5-7 8m14-3 11-2" />
        <path className="ops-book-ribbon" d="m156 11 10-1 1 21-5-3-5 5Z" />
      </g>
    </svg>
  );
}

function CodeBlock({ cmd, isPrompt }: { cmd: string; isPrompt: boolean }) {
  const { copied, copy } = useCopy();
  return (
    <div className="ops-code" data-prompt={isPrompt}>
      <div className="ops-code-toolbar">
        {isPrompt ? <Sparkles size={14} aria-hidden="true" /> : <Terminal size={15} aria-hidden="true" />}
        <button type="button" className="ops-code-copy" onClick={() => copy(cmd)}>
          {copied ? <CopySuccessIcon size={14} /> : <Copy size={14} aria-hidden="true" />}
          {copied
            ? tr({ zh: '已复制', en: 'Copied' })
            : tr(isPrompt ? { zh: '复制提示词', en: 'Copy prompt' } : { zh: '复制命令', en: 'Copy command' })}
        </button>
      </div>
      <pre className="ops-code-pre">{isPrompt ? cmd : <code>{cmd}</code>}</pre>
    </div>
  );
}

function OpCard({ op, lang, isAdmin, confirmingDelete, deleting, onEdit, onRequestDelete, onConfirmDelete, onCancelDelete }: {
  op: OpCommand;
  lang: Lang;
  isAdmin: boolean;
  confirmingDelete: boolean;
  deleting: boolean;
  onEdit: () => void;
  onRequestDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
}) {
  const title = lang === 'zh' ? op.title_zh : op.title_en;
  const description = lang === 'zh' ? op.desc_zh : op.desc_en;
  const labels = op.chips.map(chip => chip[lang]).filter(Boolean);
  const isPrompt = op.category === 'prompt';
  const actions = isAdmin && (
    <div className="ops-admin-actions">
      {confirmingDelete ? (
        <>
          <button type="button" className="ops-admin-confirm" onClick={onConfirmDelete} disabled={deleting}>
            {deleting ? tr({ zh: '删除中…', en: 'Deleting…' }) : tr({ zh: '确认删除', en: 'Confirm delete' })}
          </button>
          <button type="button" className="ops-admin-cancel" onClick={onCancelDelete} disabled={deleting}>
            {tr({ zh: '取消', en: 'Cancel' })}
          </button>
        </>
      ) : (
        <>
          <button type="button" className="ops-admin-btn" onClick={onEdit} aria-label={tr({ zh: `编辑 ${title}`, en: `Edit ${title}` })}>
            <Pencil size={15} aria-hidden="true" />
          </button>
          <button type="button" className="ops-admin-btn ops-admin-btn-danger" onClick={onRequestDelete} aria-label={tr({ zh: `删除 ${title}`, en: `Delete ${title}` })}>
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );

  const body = (
    <>
      {description && <p className="ops-card-desc">{description}</p>}
      <CodeBlock cmd={op.cmd} isPrompt={isPrompt} />
      {op.variants?.length > 0 && (
        <details className="ops-variants">
          <MoreToggle as="summary">
            {tr({ zh: `其他用法（${op.variants.length}）`, en: `Other uses (${op.variants.length})` })}
          </MoreToggle>
          <div className="ops-variants-body">
            {op.variants.map((variant, index) => (
              <section className="ops-variant" key={index}>
                <h4>{variant[lang].label}</h4>
                {variant[lang].note && <p>{variant[lang].note}</p>}
                <CodeBlock cmd={variant.cmd} isPrompt={isPrompt} />
              </section>
            ))}
          </div>
        </details>
      )}
    </>
  );
  const metadata = (op.cwd || labels.length > 0) && (
    <span className="ops-card-meta">
      {op.cwd && <span className="ops-card-cwd"><Folder size={14} aria-hidden="true" /><code>{op.cwd}</code></span>}
      {labels.map((label, index) => <span key={index}>{label}</span>)}
    </span>
  );

  if (isPrompt) {
    return (
      <details className="ops-prompt">
        <MoreToggle as="summary" className="ops-prompt-summary">
          <span className="ops-prompt-label">
            <span className="ops-card-title">{title}</span>
            {metadata}
          </span>
        </MoreToggle>
        <div className="ops-prompt-body">
          {actions}
          {body}
        </div>
      </details>
    );
  }

  return (
    <article className="ops-card">
      <header className="ops-card-head">
        <h3 className="ops-card-title">{title}</h3>
        {actions}
      </header>
      {metadata}
      {body}
    </article>
  );
}

export default function OpsPage() {
  const lang = useLang();
  const isAdmin = useIsAdmin();
  const [commands, setCommands] = useState<OpCommand[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editor, setEditor] = useState<{ mode: 'add' | 'edit'; op?: OpCommand } | null>(null);

  const refreshKey = useContentRefreshKey(editor === null);
  const refresh = () => {
    setErr(null);
    listCommands<OpCommand>()
      .then(setCommands)
      .catch((e: Error) => setErr(e.message));
  };
  useEffect(() => { refresh(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [refreshKey]);

  const sections = CATEGORIES.map((category) => ({
    category,
    items: commands?.filter(op => op.category === category.id) ?? [],
  })).filter(({ items }) => items.length > 0);

  return (
    <div className="ops-page">
      <DevTopbar standalone />
      <main className="ops-shell dev-width">
        <header className="ops-hero">
          <div>
            <h1 className="dev-page-title">{tr({ zh: '运维手册', en: 'Operations runbook' })}</h1>
            <p className="ops-hero-sub">{tr({
              zh: '查阅维护命令、执行条件和可复用的 AI 提示词。',
              en: 'Look up maintenance commands, prerequisites, and reusable AI prompts.',
            })}</p>
          </div>
          <RunbookIllustration />
        </header>

        {(sections.length > 1 || isAdmin) && (
          <div className="ops-index">
            {sections.length > 1 && (
              <nav aria-label={tr({ zh: '手册目录', en: 'Runbook contents' })}>
                {sections.map(({ category: { id, Icon, ...label } }) => (
                  <a key={id} href={`#ops-${id}`}><Icon size={16} aria-hidden="true" />{tr(label)}</a>
                ))}
              </nav>
            )}
            {isAdmin && (
              <button type="button" className="ops-admin-new" onClick={() => setEditor({ mode: 'add' })}>
                <Plus size={16} aria-hidden="true" />{tr({ zh: '新建命令', en: 'New command' })}
              </button>
            )}
          </div>
        )}

        {actionErr && <p className="ops-action-error" role="alert">{actionErr}</p>}
        {err && <p className="ops-empty" role="status">{tr({ zh: `加载失败（${err}）`, en: `Could not load commands (${err})` })}</p>}
        {!err && commands === null && (
          <div className="ops-empty"><LoadingIndicator>{tr({ zh: '加载中…', en: 'Loading…' })}</LoadingIndicator></div>
        )}
        {!err && commands?.length === 0 && <p className="ops-empty">{tr({ zh: '手册暂无内容', en: 'The runbook is empty' })}</p>}

        {sections.map(({ category: { id, Icon, ...label }, items }) => (
          <section className="ops-section" id={`ops-${id}`} key={id} aria-labelledby={`ops-${id}-title`}>
            <h2 className="ops-section-title" id={`ops-${id}-title`}>
              <Icon size={20} aria-hidden="true" />{tr(label)}
            </h2>
            <div className={id === 'prompt' ? 'ops-prompt-list' : 'ops-command-list'}>
              {items.map(op => (
                <OpCard
                  key={op.id}
                  op={op}
                  lang={lang}
                  isAdmin={isAdmin}
                  confirmingDelete={confirmDeleteId === op.id}
                  deleting={deletingId === op.id}
                  onEdit={() => { setConfirmDeleteId(null); setActionErr(null); setEditor({ mode: 'edit', op }); }}
                  onRequestDelete={() => { setActionErr(null); setConfirmDeleteId(op.id); }}
                  onCancelDelete={() => setConfirmDeleteId(null)}
                  onConfirmDelete={async () => {
                    setActionErr(null);
                    setDeletingId(op.id);
                    try {
                      await deleteCommand(op.id);
                      setConfirmDeleteId(null);
                      refresh();
                    } catch (e) {
                      setActionErr(tr({
                        zh: `删除失败（${(e as Error).message}）`,
                        en: `Could not delete command (${(e as Error).message})`,
                      }));
                    } finally {
                      setDeletingId(null);
                    }
                  }}
                />
              ))}
            </div>
          </section>
        ))}
      </main>

      {editor && (
        <OpsEditor
          mode={editor.mode}
          initial={editor.op}
          onClose={() => setEditor(null)}
          onSaved={() => { setEditor(null); refresh(); }}
        />
      )}
    </div>
  );
}

// ── Admin editor modal ─────────────────────────────────────────────

function emptyInput(): OpsCommandInput {
  return {
    id: '',
    category: 'db',
    cwd: '',
    chips: [],
    title_zh: '',
    title_en: '',
    desc_zh: '',
    desc_en: '',
    cmd: '',
    variants: [],
  };
}

function toInput(op: OpCommand): OpsCommandInput {
  return {
    category: op.category,
    cwd: op.cwd ?? '',
    chips: op.chips,
    title_zh: op.title_zh,
    title_en: op.title_en,
    desc_zh: op.desc_zh,
    desc_en: op.desc_en,
    cmd: op.cmd,
    variants: op.variants,
  };
}

function OpsEditor({ mode, initial, onClose, onSaved }: {
  mode: 'add' | 'edit';
  initial?: OpCommand;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<OpsCommandInput>(() =>
    mode === 'edit' && initial ? toInput(initial) : emptyInput(),
  );
  const [variantsJson, setVariantsJson] = useState<string>(() =>
    JSON.stringify(form.variants, null, 2),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isEdit = mode === 'edit';
  const { motionRef, close } = useDialogMotion(onClose);
  const backdropProps = useModalDismiss(close, saving);

  const set = <K extends keyof OpsCommandInput>(k: K, v: OpsCommandInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  const onChipChange = (i: number, side: 'zh' | 'en', v: string) =>
    setForm((f) => ({ ...f, chips: f.chips.map((c, j) => j === i ? { ...c, [side]: v } : c) }));
  const onChipAdd = () => setForm((f) => ({ ...f, chips: [...f.chips, { zh: '', en: '' }] }));
  const onChipDel = (i: number) => setForm((f) => ({ ...f, chips: f.chips.filter((_, j) => j !== i) }));

  const onSave = async () => {
    setError(null);
    let variants: OpsCommandInput['variants'];
    try {
      variants = variantsJson.trim() ? JSON.parse(variantsJson) : [];
      if (!Array.isArray(variants)) throw new Error(tr({ zh: '必须是 JSON 数组', en: 'must be a JSON array' }));
    } catch (e) {
      setError(`${tr({ zh: '其他用法格式错误：', en: 'Invalid JSON for other uses: ' })}${(e as Error).message}`);
      return;
    }
    const body: OpsCommandInput = { ...form, variants, chips: form.chips.filter((c) => c.zh || c.en), cwd: form.cwd?.trim() || null };
    if (!isEdit) {
      if (!body.id?.trim()) { setError(tr({ zh: '请填写命令标识。', en: 'Command ID is required.' })); return; }
      if (!/^[a-z0-9][a-z0-9-]*$/.test(body.id)) { setError(tr({ zh: '命令标识只能使用小写字母、数字和连字符。', en: 'Command ID must use lowercase letters, digits, and hyphens.' })); return; }
    }
    setSaving(true);
    try {
      if (isEdit && initial) await updateCommand(initial.id, body);
      else await createCommand(body);
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={motionRef} className="ops-modal-backdrop" {...backdropProps}>
      <div className="ops-modal" role="dialog" aria-modal="true">
        <header className="ops-modal-head">
          <h2>{isEdit ? tr({ zh: '编辑命令', en: 'Edit command' }) : tr({ zh: '新建命令', en: 'New command' })}</h2>
          <button type="button" className="ops-modal-close" onClick={close} disabled={saving} aria-label={tr({ zh: '关闭', en: 'Close' })}><X size={16} /></button>
        </header>
        <div className="ops-modal-body">
          {!isEdit && (
            <label className="ops-field">
              <span>{tr({ zh: '命令标识', en: 'Command ID' })} <em>{tr({ zh: '（小写字母、数字和连字符，创建后不可改）', en: '(lowercase kebab-case, immutable after create)' })}</em></span>
              <input autoComplete="off" className="ops-field-input" value={form.id ?? ''} onChange={(e) => set('id', e.target.value)} placeholder="my-new-command" />
            </label>
          )}
          <div className="ops-field-row">
            <label className="ops-field">
              <span>{tr({ zh: '分类', en: 'Category' })} {isEdit && <em>{tr({ zh: '（改分类需删除后重建）', en: '(delete and recreate to change)' })}</em>}</span>
              <select className="ops-field-select" value={form.category} onChange={(e) => set('category', e.target.value)} disabled={isEdit}>
                {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{tr(c)}</option>)}
              </select>
            </label>
            <label className="ops-field">
              <span>{tr({ zh: '执行目录', en: 'Working directory' })} <em>{tr({ zh: '（可选）', en: '(optional)' })}</em></span>
              <input autoComplete="off" className="ops-field-input" value={form.cwd ?? ''} onChange={(e) => set('cwd', e.target.value)} placeholder="core/" />
            </label>
          </div>
          <div className="ops-field-row">
            <label className="ops-field">
              <span>{tr({ zh: '中文标题', en: 'Chinese title' })}</span>
              <input autoComplete="off" className="ops-field-input" value={form.title_zh} onChange={(e) => set('title_zh', e.target.value)} />
            </label>
            <label className="ops-field">
              <span>{tr({ zh: '英文标题', en: 'English title' })}</span>
              <input autoComplete="off" className="ops-field-input" value={form.title_en} onChange={(e) => set('title_en', e.target.value)} />
            </label>
          </div>
          <div className="ops-field-row">
            <label className="ops-field">
              <span>{tr({ zh: '中文说明', en: 'Chinese description' })}</span>
              <textarea autoComplete="off" className="ops-field-textarea" value={form.desc_zh} onChange={(e) => set('desc_zh', e.target.value)} rows={3} />
            </label>
            <label className="ops-field">
              <span>{tr({ zh: '英文说明', en: 'English description' })}</span>
              <textarea autoComplete="off" className="ops-field-textarea" value={form.desc_en} onChange={(e) => set('desc_en', e.target.value)} rows={3} />
            </label>
          </div>
          <div className="ops-field">
            <span>{tr({ zh: '标签', en: 'Tags' })} <em>{tr({ zh: '（前置条件 / 耗时 / 资源等）', en: '(prerequisites, duration, resources, etc.)' })}</em></span>
            <div className="ops-chip-edit">
              {form.chips.map((c, i) => (
                <div key={i} className="ops-chip-row">
                  <input autoComplete="off" className="ops-field-input ops-chip-row-input" placeholder={tr({ zh: '中文标签', en: 'Chinese label' })} value={c.zh} onChange={(e) => onChipChange(i, 'zh', e.target.value)} />
                  <input autoComplete="off" className="ops-field-input ops-chip-row-input" placeholder={tr({ zh: '英文标签', en: 'English label' })} value={c.en} onChange={(e) => onChipChange(i, 'en', e.target.value)} />
                  <button type="button" className="ops-chip-del" onClick={() => onChipDel(i)} aria-label={tr({ zh: '移除标签', en: 'Remove tag' })}><X size={12} /></button>
                </div>
              ))}
              <button type="button" className="ops-chip-add" onClick={onChipAdd}><Plus size={12} /> {tr({ zh: '添加标签', en: 'Add tag' })}</button>
            </div>
          </div>
          <label className="ops-field">
            <span>{form.category === 'prompt' ? tr({ zh: '提示词正文', en: 'Prompt text' }) : tr({ zh: '命令内容', en: 'Command' })} {form.category !== 'prompt' && <em>{tr({ zh: '（支持多行 shell 命令）', en: '(multi-line shell command supported)' })}</em>}</span>
            <textarea autoComplete="off" className="ops-field-mono ops-field-textarea" value={form.cmd} onChange={(e) => set('cmd', e.target.value)} rows={6} />
          </label>
          <label className="ops-field">
            <span>{tr({ zh: '其他用法（JSON）', en: 'Other uses (JSON)' })} <em>{tr({ zh: '（JSON 数组，留空表示无）', en: '(JSON array, leave empty for none)' })}</em></span>
            <textarea autoComplete="off" className="ops-field-mono ops-field-textarea" value={variantsJson} onChange={(e) => setVariantsJson(e.target.value)} rows={5} spellCheck={false} />
          </label>
          {error && <div className="ops-modal-error" role="alert">{error}</div>}
        </div>
        <footer className="ops-modal-foot">
          <button type="button" className="ops-modal-cancel" onClick={close} disabled={saving}>{tr({ zh: '取消', en: 'Cancel' })}</button>
          <button type="button" className="ops-modal-save" onClick={onSave} disabled={saving}>
            {saving ? tr({ zh: '保存中…', en: 'Saving…' }) : tr({ zh: '保存', en: 'Save' })}
          </button>
        </footer>
      </div>
    </div>
  );
}
