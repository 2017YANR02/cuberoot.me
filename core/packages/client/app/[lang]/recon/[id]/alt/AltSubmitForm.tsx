'use client';
// Alternative submit/edit form — shares ReconPlayerPane (live preview) and
// ReconSolutionField (AlgInput + ReconAutofill + virtual keyboard) with the
// main recon submit form (ReconSubmitForm) so both stay UI/UX-identical.

import { ClientLoadStatus } from '@/components/StartupStatus';
import { userErrorMessage } from '@/lib/user-error';
import PageHeading from '@/components/PageHeading';
import { useEffect, useState, useRef, useMemo } from 'react';
import { useEntryRouter as useRouter } from '@/hooks/useEntryRouter';

import { useTranslation } from 'react-i18next';
import { TriangleAlert, LogIn } from '@app-foundation/icons/lucide';
import type { ReconSolve } from '@cuberoot/shared';
import { getReconScramble, normalizeReconSolution } from '@cuberoot/shared/recon-completion';
import { getRecon, addAlternative, updateAlternative } from '@/lib/recon-api';
import { revalidateRecon } from '../../revalidate-action';
import { computeAllStats } from '@/lib/recon-stats';
import { formatScrambleForEvent } from '@cuberoot/shared/sq1-notation';
import { useAuthUser, authActions } from '@/lib/auth-store';
import { useIsMobile } from '@/hooks/useIsMobile';
import ReconPlayerPane from '@/components/ReconPlayerPane';
import ReconSolutionField from '@/components/ReconSolutionField';
import { SubmitRequiredBadge } from '../../submit/SubmitRequiredMark';
import { syncReconPlayerCursorFromText } from '@/lib/recon-alg-utils';
import '../../recon.css';
import '../../submit/recon_submit.css';
import '../recon_detail.css';
import { tr } from '@/i18n/tr';

interface Props {
  parentId: string;
  sourceParentId?: number;
  editIdx?: number;
}

export default function AltSubmitForm({ parentId, editIdx, sourceParentId }: Props) {
  const isEditing = editIdx != null;
  const { t, i18n } = useTranslation();
  const detailHref = `${i18n.language === 'zh' ? '/zh' : ''}/recon/${parentId}`;
  const title = isEditing ? t('recon.editAlternative') : t('recon.addAlternative');
  const user = useAuthUser();
  const login = authActions.login;

  if (!user) {
    return (
      <div className="recon-page">
        <div className="recon-page-header"><PageHeading backHref={detailHref}>{title}</PageHeading></div>
        <div style={{ padding: 24, textAlign: 'center' }}>
          <p style={{ marginBottom: 16 }}>{isEditing
            ? tr({ zh: '请先登录再编辑另解。', en: 'Sign in to edit this alternative.' })
            : tr({ zh: '请先登录再添加另解。', en: 'Sign in to add an alternative.' })}</p>
          <button type="button" className="recon-btn" onClick={() => login()}>
            <LogIn size={14} /> {tr({ zh: '登录', en: 'Sign in'
            })}
          </button>
        </div>
      </div>
    );
  }

  // Only mount an editor for the signed-in viewer. A late guest response
  // during hydration must never overwrite a draft or a private solve.
  return <AlternativeEditor key={`${user.uid ?? user.wcaId}:${parentId}:${sourceParentId ?? parentId}:${editIdx ?? 'new'}`}
    parentId={parentId} sourceParentId={sourceParentId} editIdx={editIdx} title={title} detailHref={detailHref} />;
}

function AlternativeEditor({ parentId, editIdx: requestedIdx, sourceParentId, title, detailHref }: Props & { title: string; detailHref: string }) {
  const { t } = useTranslation();
  const [editIdx, setEditIdx] = useState(requestedIdx);
  const isMobile = useIsMobile();
  const isEditing = requestedIdx != null;
  const router = useRouter();
  const [parent, setParent] = useState<ReconSolve | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [solution, setSolution] = useState('');
  const [solutionHtml, setSolutionHtml] = useState('');
  const pending = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerRef = useRef<any>(null);

  useEffect(() => {
    if (!parentId) { setLoading(false); return; }
    let cancelled = false;
    getRecon(Number(parentId))
      .then(p => {
        if (cancelled) return;
        setParent(p);
        if (requestedIdx != null) {
          const options = p.alternatives ?? [];
          const alt = sourceParentId == null ? options[requestedIdx]
            : options.filter(item => item.sourceParentId === sourceParentId)[requestedIdx];
          if (alt) {
            setEditIdx(options.indexOf(alt));
            setSolution(alt.solution);
            setSolutionHtml(alt.solutionHtml ?? '');
          } else setError(tr({ zh: '未找到另解。', en: 'Alternative not found.' }));
        }
        setLoading(false);
      })
      .catch((e: unknown) => { if (!cancelled) { setError(userErrorMessage(e, { zh: '复盘加载失败，请重试。', en: 'Could not load reconstruction.' })); setLoading(false); } });
    return () => { cancelled = true; };
  }, [parentId, requestedIdx, sourceParentId]);

  const redirectId = !isEditing && parent?.canonicalId !== parent?.id ? parent?.canonicalId : null;
  useEffect(() => {
    if (redirectId) router.replace(`${detailHref.startsWith('/zh/') ? '/zh' : ''}/recon/${redirectId}/alt`);
  }, [redirectId, detailHref, router]);

  const scramble = parent ? (editIdx != null && parent.alternatives?.[editIdx]?.scramble) || getReconScramble(parent) : '';
  const displayScramble = parent?.event === 'sq1' ? formatScrambleForEvent('sq1', scramble) : scramble;

  const stats = useMemo(
    () => computeAllStats(solution, parent?.rawTime ?? 0, parent?.event),
    [solution, parent?.rawTime, parent?.event],
  );

  const handleSubmit = async () => {
    const trimmed = normalizeReconSolution(solution).trim();
    if (!trimmed || !parentId || pending.current || redirectId) return;
    pending.current = true;
    setSaveError(null);
    setSubmitting(true);
    try {
      if (isEditing && editIdx != null) {
        const expected = parent?.alternatives?.[editIdx];
        if (!expected || parent?.id !== Number(parentId)) throw new Error(t('recon.notFound'));
        await updateAlternative(Number(parentId), editIdx, trimmed, expected, solutionHtml);
      } else {
        await addAlternative(Number(parentId), trimmed, solutionHtml);
      }
    } catch (e) {
      setSaveError((e as { status?: number } | null)?.status === 409
        ? tr({ zh: '另解已变更。请先复制你的内容，再刷新页面核对。', en: 'This alternative has changed. Copy your draft before refreshing to review it.' })
        : userErrorMessage(e, { zh: '另解保存失败，请重试。', en: 'Could not save the alternative. Please try again.' }));
      pending.current = false;
      setSubmitting(false);
      return;
    }
    // The write already succeeded. A cache refresh failure must not invite a duplicate submission.
    await revalidateRecon(parentId, 'alternative').catch(() => {});
    router.push(detailHref);
    router.refresh();
  };

  if (loading || redirectId) {
    return <ClientLoadStatus />;
  }
  if (error || !parent) {
    return (
      <div className="recon-page">
        <div className="recon-error"><TriangleAlert size={16} /> {error || t('recon.notFound')}</div>
      </div>
    );
  }
  return (
    <div className="recon-page submit-page">
      <div className="submit-header">
        <div className="detail-header">

          <PageHeading backHref={detailHref}>{title}</PageHeading>
        </div>
      </div>

      <div className="submit-layout">
        {!isMobile && (
          <div className="submit-player-pane">
            {scramble && parent.event && (
              <ReconPlayerPane
                event={parent.event}
                scramble={scramble}
                solution={solution}
                playerRef={playerRef}
              />
            )}
          </div>
        )}

        <div className="submit-form-pane">
          <div className="submit-form alt-submit-form">
            <label className="submit-field">
              <span className="submit-label">{t('recon.scramble')}</span>
              <textarea
                rows={1}
                value={displayScramble}
                readOnly
                className="submit-field-textarea submit-input-locked alt-submit-scramble"
                title={tr({ zh: '继承自原 solve,不可编辑', en: 'Inherited from original, read-only'
                })}
              />
            </label>

            {isMobile && scramble && parent.event && (
              <div className="submit-inline-player">
                <ReconPlayerPane
                  event={parent.event}
                  scramble={scramble}
                  solution={solution}
                  playerRef={playerRef}
                />
              </div>
            )}

            <div className="submit-field submit-block">
              <span className="submit-label">
                {t('recon.solution')}
                <SubmitRequiredBadge />
                {stats && stats.stm > 0 && (
                  <span className="submit-label-stats">
                    {' ('}{stats.stm} STM
                    {stats.tps > 0 && `, ${stats.tps} ${parent.event === 'sq1' ? 'SPS' : 'TPS'}`}
                    {')'}
                  </span>
                )}
              </span>
              <ReconSolutionField
                event={parent.event}
                value={solution}
                html={solutionHtml}
                onChange={(text, html) => { setSolution(text); setSolutionHtml(html); }}
                onCaretSync={(textBefore) => syncReconPlayerCursorFromText(playerRef.current, textBefore)}
                scramble={scramble || ''}
                isMobile={isMobile}
                autoFocus
              />
            </div>

            {saveError && <div className="recon-error" role="alert">{saveError}</div>}
            <div className="submit-actions">
              <button
                type="button"
                className="recon-btn"
                onClick={() => router.push(detailHref)}
              >
                {t('recon.cancel')}
              </button>
              <button
                type="button"
                className="recon-btn recon-btn-edit"
                onClick={handleSubmit}
                disabled={submitting || !solution.trim()}
              >
                {submitting ? t('recon.posting') : t('recon.save')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
