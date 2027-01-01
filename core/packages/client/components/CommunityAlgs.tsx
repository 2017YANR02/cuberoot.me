'use client';

/**
 * Community-submitted algs for one case — ported from
 * packages/client-vite/src/pages/alg/CommunityAlgs.tsx.
 * The parent (AlgCategoryView) groups all submissions by caseName and passes
 * each case its slice. Logged-in users can add; authors + admins edit/delete.
 */
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAlgTextField } from '@/hooks/useAlgTextField';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { Plus, Trash2, Pencil, Check, X, Tags, Pin, Copy, AlertTriangle } from '@app-foundation/icons/lucide';
import { is3x3TopLayerSet, type AlgEntry, type AlgPuzzle, type AlgSticker, type AlgTag } from '@cuberoot/shared/alg';
import { alignCaseEntry, caseAlgIssue, sourceCaseEntry } from '@/lib/alg_case_alignment';
import { duplicateAlgKey, startsWithYRotation } from '@cuberoot/shared/alg-notation';
import PersonLink from '@/components/PersonLink';
import { addSubmission, updateSubmission, deleteSubmission } from '@/lib/alg_api';
import { validateAlgCase, validateStoredAlgCase, setupForCase } from '@/lib/alg_validation';
import { caseViewAlg, displayAlg, type CaseViewAngle } from '@/lib/alg_display';
import { formatAlgNotation, type AlgNotationStyle } from '@/lib/alg-notation-display';
import { hasAdminAccess, useAuthUser, authActions } from '@/lib/auth-store';
import { ownerKey as computeOwnerKey } from '@cuberoot/shared/account';
import { ownerDisplayName } from '@/lib/cuber-name-display';
import { tr } from '@/i18n/tr';
import { useAlgWriteFeedback } from '@/hooks/useAlgWriteFeedback';
import { CompactSelect } from '@/components/CompactSelect';
import AlgTagLabel from '@/components/AlgTagLabel';
import { ALG_TAGS, algTagLabel } from '@/lib/alg_tags';
import { useCopy } from '@/hooks/useCopy';
import { preferredAlgRef } from '@/lib/alg-preferred-algs';

type AlgSubmission = Awaited<ReturnType<typeof addSubmission>>;

function communityTagLabel(tag: AlgTag): string {
  return tag === 'oh' ? tr({ zh: '单手', en: 'One-handed' }) : algTagLabel(tag);
}

function CommunityTagSelect({ tags, onChange }: { tags: readonly AlgTag[]; onChange: (tags: AlgTag[]) => void }) {
  const title = tags.length
    ? tags.map(communityTagLabel).join(', ')
    : tr({ zh: '公式标签', en: 'Algorithm tags' });
  return (
    <CompactSelect
      variant="plain"
      className="alg-tag-select alg-community-tag-select"
      openOnHover
      showArrow={false}
      label={tags.length
        ? <span className="alg-tag-list">{tags.map(tag => <AlgTagLabel key={tag} tag={tag} label={communityTagLabel(tag)} hand={null} />)}</span>
        : <Tags size={13} />}
      ariaLabel={tr({ zh: '公式标签', en: 'Algorithm tags' })}
      title={title}
      selectedValues={tags}
      items={ALG_TAGS.map(tag => ({
        value: tag,
        label: <span className="alg-tag-label">
          <AlgTagLabel tag={tag} label={communityTagLabel(tag)} hand={null} />
          {tag !== 'mainstream' && tag !== 's-style' && <span>{communityTagLabel(tag)}</span>}
        </span>,
      }))}
      onChange={tag => onChange(tags.includes(tag)
        ? tags.filter(value => value !== tag)
        : [...tags, tag])}
    />
  );
}

function CompactCommunityAlgRow({ text, issue, preferred, onPreferredToggle }: {
  text: string;
  issue?: string;
  preferred: boolean;
  onPreferredToggle: () => void;
}) {
  const { copied, copy } = useCopy();
  return (
    <div className={`alg-alg-row${issue ? ' is-invalid' : ''}`} title={issue}>
      {issue && <AlertTriangle size={13} className="alg-alg-invalid-icon" aria-label={issue} />}
      <span className="alg-alg-text">{text}</span>
      <button
        type="button"
        className="alg-alg-copy-btn"
        onClick={onPreferredToggle}
        title={preferred ? tr({ zh: '取消置顶', en: 'Unpin algorithm' }) : tr({ zh: '置顶公式', en: 'Pin algorithm' })} aria-label={preferred ? tr({ zh: '取消置顶', en: 'Unpin algorithm' }) : tr({ zh: '置顶公式', en: 'Pin algorithm' })}
        aria-pressed={preferred}
      >
        <Pin size={14} fill={preferred ? 'currentColor' : 'none'} className="alg-alg-copy-icon" aria-hidden="true" />
      </button>
      <button
        type="button"
        className="alg-alg-copy-btn"
        onClick={() => copy(text)}
        disabled={!!issue}
        title={tr({ zh: '复制', en: 'Copy' })} aria-label={tr({ zh: '复制', en: 'Copy' })}
      >
        {copied ? <CopySuccessIcon size={14} /> : <Copy size={14} className="alg-alg-copy-icon" />}
      </button>
    </div>
  );
}

interface Props {
  puzzle: string;
  setSlug: string;
  caseName: string;
  /** Case sticker + setup — used to validate a submitted alg actually solves the case. */
  sticker: AlgSticker;
  setup: string;
  /** 本 case 的首条公式 —— setup 为空的集合靠它反推 setup(见 `setupForCase`)。 */
  firstAlg?: string;
  /** All standard alternatives in the current case orientation. */
  standardAlgs?: readonly AlgEntry[];
  /** All current submissions for this case (parent already filtered). */
  submissions: AlgSubmission[];
  /** 列表页只展示投稿；新增统一进入 case 详情页。 */
  allowAdd?: boolean;
  allowAdminActions?: boolean;
  /** 列表卡使用与标准公式相同的紧凑行；作者和管理信息只留在详情页。 */
  compact?: boolean;
  /** 投稿备注若只是当前栏的朝向名，详情页栏头已经表达过，不再重复显示。 */
  redundantNote?: string;
  preferredRef?: string;
  onPreferredToggle?: (submission: AlgSubmission, preferred: boolean) => void;
  /** 只改只读公式的显示；编辑框和提交值始终保持标准记号。 */
  notationStyle?: AlgNotationStyle;
  /** 只改只读公式的观察角度；编辑、校验和入库仍使用原始 case。 */
  viewAngle?: CaseViewAngle;
  /** Patch the page-level submissions array. caseName edits cross cases so we
   *  let the parent see the full add/update/delete intent rather than a per-case
   *  "next list". */
  onPatch: (action:
    | { type: 'add'; submission: AlgSubmission }
    | { type: 'update'; submission: AlgSubmission }
    | { type: 'delete'; id: number }
  ) => void;
}

export type PreparedCommunityAlg =
  | { ok: true; alg: string }
  | { ok: false; kind: 'invalid' | 'unavailable' | 'leading-y-rotation' | 'duplicate'; reason: string };

/**
 * 投稿前的强制状态校验。失败或校验器异常都不返回可入库公式,调用方不得继续写 API。
 */
export async function prepareCommunityAlgForSubmission({
  raw,
  puzzle,
  setSlug,
  sticker,
  setup,
  firstAlg,
  existingAlgs = [],
}: Pick<Props, 'puzzle' | 'setSlug' | 'sticker' | 'setup' | 'firstAlg'> & { raw: string; existingAlgs?: readonly string[] }): Promise<PreparedCommunityAlg> {
  const duplicate = (alg: string) => existingAlgs.some(existing => duplicateAlgKey(existing) === duplicateAlgKey(alg));
  if (duplicate(raw)) return { ok: false, kind: 'duplicate', reason: '' };
  const bare = displayAlg(raw);
  if (is3x3TopLayerSet(puzzle, setSlug) && startsWithYRotation(bare)) {
    return { ok: false, kind: 'leading-y-rotation', reason: '' };
  }
  try {
    // 空 setup 的集合(2x2 / 大魔方 parity / skewb)靠 case 的**首条**公式反推 —— 拿投稿者
    // 自己那条反推等于让他自证,永远通过。
    const result = await validateAlgCase(
      setupForCase(puzzle, setup, firstAlg),
      bare,
      sticker,
      puzzle,
      setSlug,
    );
    if (!result.ok) {
      return { ok: false, kind: 'invalid', reason: result.reason ?? '' };
    }
    const completed = result.auf ? `${bare} ${result.auf}` : bare;
    const stored = await validateStoredAlgCase(
      setupForCase(puzzle, setup, firstAlg),
      completed,
      sticker,
      puzzle,
      setSlug,
    );
    if (!stored.ok) {
      return { ok: false, kind: 'invalid', reason: stored.reason ?? '' };
    }
    if (duplicate(completed)) return { ok: false, kind: 'duplicate', reason: '' };
    return { ok: true, alg: completed };
  } catch (error) {
    return {
      ok: false,
      kind: 'unavailable',
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

export default function CommunityAlgs({
  puzzle,
  setSlug,
  caseName,
  sticker,
  setup,
  firstAlg,
  submissions,
  allowAdd = true,
  allowAdminActions = true,
  compact = false,
  redundantNote,
  preferredRef,
  onPreferredToggle,
  standardAlgs = [],
  notationStyle = 'standard',
  viewAngle = 'default',
  onPatch,
}: Props) {
  const { i18n } = useTranslation(); // subscribe to language changes; text via tr()
  const isZh = i18n.language.startsWith('zh');
  const { copiedKey, copy: copySubmission } = useCopy();
  const feedback = useAlgWriteFeedback();
  const user = useAuthUser();
  const login = authActions.login;
  const isAdmin = allowAdminActions && hasAdminAccess(user);
  // 所有权键(与服务端一致):非 WCA 账号也能认出自己提交的公式。
  const myKey = user ? computeOwnerKey(user.uid, user.wcaId) : '';
  const [alignedSubmissions, setAlignedSubmissions] = useState<Map<AlgSubmission, AlgEntry>>(new Map());
  useEffect(() => {
    let cancelled = false;
    const c = { name: caseName, subgroup: '', setup, sticker, algs: [[{ alg: firstAlg ?? '' }]] };
    void Promise.all(submissions.map(async s => [s, await alignCaseEntry(
      puzzle as AlgPuzzle, setSlug, c, { alg: s.alg },
    )] as const)).then(entries => {
      if (!cancelled) setAlignedSubmissions(new Map(entries));
    }).catch(() => { if (!cancelled) setAlignedSubmissions(new Map()); });
    return () => { cancelled = true; };
  }, [submissions, puzzle, setSlug, caseName, setup, sticker, firstAlg]);

  /** 校验 + 补齐收尾 AUF。校验失败或校验器异常时都严格拦截。 */
  const prepareAlg = async (raw: string, excludeId?: number): Promise<string | null> => {
    const prepared = await prepareCommunityAlgForSubmission({
      raw,
      puzzle,
      setSlug,
      sticker,
      setup,
      firstAlg,
      existingAlgs: [
        ...standardAlgs.flatMap(e => [e.alg, caseViewAlg(e.alg, viewAngle)]),
        ...standardAlgs.map(e => sourceCaseEntry(e).alg),
        ...submissions.filter(s => s.id !== excludeId).flatMap(s => [s.alg, alignedSubmissions.get(s)?.alg ?? s.alg, caseViewAlg(alignedSubmissions.get(s)?.alg ?? s.alg, viewAngle)]),
      ],
    });
    if (prepared.ok) return prepared.alg;
    const heading = prepared.kind === 'duplicate'
      ? tr({ zh: '输入了重复的公式：忽略括号后，本情况已有相同公式', en: 'Duplicate algorithm: this case already contains the same algorithm, ignoring parentheses' })
      : prepared.kind === 'leading-y-rotation'
      ? tr({
        zh: '顶层公式不能以 y 转体开头,请改用对应的 U 层转动',
        en: 'Top-layer algs cannot start with a y rotation; use the corresponding U turn',
      })
      : prepared.kind === 'invalid'
        ? tr({ zh: '公式校验未通过,未提交', en: 'Validation failed; not submitted' })
        : tr({ zh: '暂时无法校验公式,未提交', en: 'Could not validate; not submitted' });
    feedback.report(prepared.reason ? `${heading} (${prepared.reason})` : heading);
    return null;
  };

  const [adding, setAdding] = useState(false);
  const [draftAlg, setDraftAlg] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftTags, setDraftTags] = useState<AlgTag[]>([]);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editAlg, setEditAlg] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editTags, setEditTags] = useState<AlgTag[]>([]);
  const [editCaseName, setEditCaseName] = useState('');

  // 公式框只收半角招式 —— 中文输入法开着也一样(全角转半角、汉字直接删)。注释框不管,
  // 那里本来就该能写中文。
  const draftAlgField = useAlgTextField(setDraftAlg);
  const editAlgField = useAlgTextField(setEditAlg);

  const handleSubmit = async () => {
    if (!draftAlg.trim()) return;
    setBusy(true);
    try {
      const alg = await prepareAlg(draftAlg.trim());
      if (alg === null) return;
      const created = await addSubmission(puzzle, setSlug, caseName, alg, draftNotes.trim() || undefined, draftTags);
      onPatch({ type: 'add', submission: created });
      setDraftAlg('');
      setDraftNotes('');
      setDraftTags([]);
      setAdding(false);
    } catch (e) {
      feedback.report(tr({ zh: '提交失败', en: 'Submit failed' }), e);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (id: number) => {
    if (!editAlg.trim()) return;
    setBusy(true);
    try {
      const alg = await prepareAlg(editAlg.trim(), id);
      if (alg === null) return;
      const fields: { alg: string; notes?: string; caseName?: string; tags: AlgTag[] } = {
        alg,
        notes: editNotes.trim() || undefined,
        tags: editTags,
      };
      // Only admins can re-target caseName; ignore for everyone else.
      if (isAdmin && editCaseName.trim() && editCaseName.trim() !== caseName) {
        fields.caseName = editCaseName.trim();
      }
      const updated = await updateSubmission(id, fields);
      onPatch({ type: 'update', submission: updated });
      setEditingId(null);
    } catch (e) {
      feedback.report(tr({ zh: '保存失败', en: 'Save failed' }), e);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!await feedback.confirm({
      message: tr({ zh: '删除这条公式？', en: 'Delete this algorithm?' }),
      confirmLabel: tr({ zh: '删除', en: 'Delete' }),
      destructive: true,
    })) return;
    setBusy(true);
    try {
      await deleteSubmission(id);
      onPatch({ type: 'delete', id });
    } catch (e) {
      feedback.report(tr({ zh: '删除失败', en: 'Delete failed' }), e);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (s: AlgSubmission) => {
    setEditingId(s.id);
    setEditAlg(s.alg);
    setEditNotes(s.notes ?? '');
    setEditTags(s.tags ?? []);
    setEditCaseName(s.caseName);
  };

  if (!allowAdd && submissions.length === 0) return null;

  return (
    <div className={`alg-community${compact ? ' is-compact' : ''}`}>
      {feedback.dialog}
      {submissions.map((s, index) => {
        const keys = new Set([s.alg, alignedSubmissions.get(s)?.alg ?? s.alg].map(duplicateAlgKey));
        const duplicate = standardAlgs.some(e => keys.has(duplicateAlgKey(e.alg)) || keys.has(duplicateAlgKey(sourceCaseEntry(e).alg)))
          || submissions.slice(0, index).some(e => keys.has(duplicateAlgKey(e.alg)) || keys.has(duplicateAlgKey(alignedSubmissions.get(e)?.alg ?? e.alg)));
        const isMine = !!myKey && myKey === s.authorId;
        const canEdit = isMine || isAdmin;
        const editing = editingId === s.id;
        const shownText = formatAlgNotation(caseViewAlg(alignedSubmissions.get(s)?.alg ?? s.alg, viewAngle), notationStyle);
        const alignmentIssue = !alignedSubmissions.has(s)
          ? tr({ zh: '尚未校验', en: 'Not yet validated' })
          : caseAlgIssue(alignedSubmissions.get(s)!)
            ? tr({ zh: '原公式与本图不匹配', en: 'Source algorithm does not match this case' })
            : undefined;
        const duplicateIssue = duplicate
          ? tr({ zh: '重复公式：忽略括号后与已有公式相同', en: 'Duplicate algorithm: identical to an existing algorithm, ignoring parentheses' })
          : undefined;
        const ref = preferredAlgRef({ alg: s.alg });
        if (compact && onPreferredToggle) {
          const preferred = preferredRef === ref;
          return (
            <CompactCommunityAlgRow
              key={s.id}
              text={shownText}
              issue={alignmentIssue ?? duplicateIssue}
              preferred={preferred}
              onPreferredToggle={() => onPreferredToggle(s, preferred)}
            />
          );
        }
        return (
          <div key={s.id} className="alg-community-row">
            {editing ? (
              <div className="alg-community-edit">
                {isAdmin && (
                  <input
                    autoComplete="off"
                    className="alg-community-case-input"
                    value={editCaseName}
                    onChange={e => setEditCaseName(e.target.value)}
                    placeholder={tr({ zh: 'Case 名 (admin)', en: 'Case name (admin)' })}
                    title={tr({ zh: '管理员可改 Case 名,把这条算法转移到别的 case', en: 'Admin: re-target this alg to a different case' })}
                  />
                )}
                <textarea
                  autoComplete="off"
                  className="alg-community-textarea"
                  value={editAlg}
                  {...editAlgField}
                  rows={1}
                />
                <input
                  autoComplete="off"
                  className="alg-community-notes-input"
                  value={editNotes}
                  onChange={e => setEditNotes(e.target.value)}
                  placeholder={tr({ zh: '注释 (可选)', en: 'Notes (optional)' })}
                />
                <CommunityTagSelect tags={editTags} onChange={setEditTags} />
                <button type="button" className="alg-community-edit-btn" disabled={busy} onClick={() => handleSaveEdit(s.id)} title={tr({ zh: '保存', en: 'Save' })} aria-label={tr({ zh: '保存', en: 'Save' })}>
                  <Check size={14} />
                </button>
                <button type="button" className="alg-community-edit-btn" disabled={busy} onClick={() => setEditingId(null)} title={tr({ zh: '取消', en: 'Cancel' })} aria-label={tr({ zh: '取消', en: 'Cancel' })}>
                  <X size={14} />
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="alg-case-select-formula alg-community-alg"
                  aria-label={tr({ zh: `复制公式：${shownText}`, en: `Copy algorithm: ${shownText}` })}
                  onClick={() => { void copySubmission(shownText, String(s.id)); }}
                >
                  <code>{shownText}</code>
                  {copiedKey === String(s.id) && <CopySuccessIcon className="alg-case-copy-check" size={13} />}
                  <span role="status" className="sr-only">{copiedKey === String(s.id) ? tr({ zh: '已复制', en: 'Copied' }) : ''}</span>
                </button>
                <div className="alg-community-meta">
                  {(s.tags ?? []).map(tag => (
                    <AlgTagLabel key={tag} tag={tag} label={communityTagLabel(tag)} hand={null} />
                  ))}
                  {(!alignedSubmissions.has(s) || caseAlgIssue(alignedSubmissions.get(s)!)) && (
                    <span className="alg-community-notes">{alignedSubmissions.has(s)
                      ? tr({ zh: '原公式与本图不匹配', en: 'Source algorithm does not match this case' })
                      : tr({ zh: '尚未校验', en: 'Not yet validated' })}</span>
                  )}
                  {duplicate && <span className="alg-community-notes">{tr({ zh: '重复公式：忽略括号后与已有公式相同', en: 'Duplicate algorithm: identical to an existing algorithm, ignoring parentheses' })}</span>}
                  {s.notes && s.notes.trim() !== redundantNote?.trim() && <span className="alg-community-notes">{s.notes}</span>}
                  {/* authorId 是归属键 ownerKey,没绑 WCA 的账号是合成 `u<uid>`——
                      PersonLink 对非 WCA id 自动降级成纯文本,不出死链。 */}
                  <PersonLink
                    wcaId={s.authorId}
                    className="alg-community-author"
                    title={`${tr({ zh: '投稿者', en: 'Submitted by' })}: ${s.authorName} (${s.authorId})`}
                  >
                    {ownerDisplayName(s.authorId, s.authorName, isZh)}
                  </PersonLink>
                  {canEdit && (
                    <span className="alg-community-actions">
                      <button type="button" className="alg-community-action-btn" disabled={busy} onClick={() => startEdit(s)} title={tr({ zh: '编辑', en: 'Edit' })} aria-label={tr({ zh: '编辑', en: 'Edit' })}>
                        <Pencil size={12} />
                      </button>
                      <button type="button" className="alg-community-action-btn" disabled={busy} onClick={() => handleDelete(s.id)} title={tr({ zh: '删除', en: 'Delete' })} aria-label={tr({ zh: '删除', en: 'Delete' })}>
                        <Trash2 size={12} />
                      </button>
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        );
      })}

      {allowAdd && (user && adding ? (
        <div className="alg-community-add">
          <textarea
            autoComplete="off"
            className="alg-community-textarea"
            value={draftAlg}
            {...draftAlgField}
            placeholder={tr({ zh: '输入公式', en: 'Enter alg' })}
            rows={1}
            autoFocus
          />
          <input
            autoComplete="off"
            className="alg-community-notes-input"
            value={draftNotes}
            onChange={e => setDraftNotes(e.target.value)}
            placeholder={tr({ zh: '注释 (可选)', en: 'Notes (optional)' })}
          />
          <CommunityTagSelect tags={draftTags} onChange={setDraftTags} />
          <button type="button" className="alg-community-add-icon-btn" disabled={busy || !draftAlg.trim()} onClick={handleSubmit} title={tr({ zh: '提交', en: 'Submit' })} aria-label={tr({ zh: '提交', en: 'Submit' })}>
            <Check size={14} />
          </button>
          <button type="button" className="alg-community-add-icon-btn" disabled={busy} onClick={() => { setAdding(false); setDraftAlg(''); setDraftNotes(''); setDraftTags([]); }} title={tr({ zh: '取消', en: 'Cancel' })} aria-label={tr({ zh: '取消', en: 'Cancel' })}>
            <X size={14} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="alg-community-add-btn"
          onClick={user ? () => setAdding(true) : login}
          title={user ? tr({ zh: '添加我的算法', en: 'Add my alg' }) : tr({ zh: '登录后添加自己的算法', en: 'Log in to add your own alg' })}
          aria-label={user ? tr({ zh: '添加我的算法', en: 'Add my alg' }) : tr({ zh: '登录添加算法', en: 'Log in to add alg' })}
        >
          <Plus size={14} />
        </button>
      ))}
    </div>
  );
}
