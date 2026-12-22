'use client';

/**
 * 另解只读查看页 —— /recon/[id]/alt/[altIdx]
 * 左栏 TwistyPlayer 动画 + 右栏只读打乱 + SolutionView(点解法跟随动画)。
 * Ported from packages/client-vite/src/pages/recon/AltViewPage.tsx.
 */
import PageHeading from '@/components/PageHeading';
import { userErrorMessage } from '@/lib/user-error';
import { useEffect, useState, useRef, useMemo } from 'react';
import Link from '@/components/AppLink';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { TriangleAlert } from '@app-foundation/icons/lucide';
import type { ReconSolve } from '@cuberoot/shared';
import { getReconScramble } from '@cuberoot/shared/recon-completion';
import { getRecon } from '@/lib/recon-api';
import { ownerDisplayName } from '@/lib/cuber-name-display';
import { useIsMobile } from '@/hooks/useIsMobile';
import ReconPlayerCanvas from '@/components/recon/ReconPlayerCanvas';
import SolutionView from '@/components/SolutionView';
import { UserContactLink } from '@/components/UserIdLabel';
import { computeAllStats } from '@/lib/recon-stats';
import { formatScrambleForEvent } from '@cuberoot/shared/sq1-notation';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { parseReconId } from '@/lib/recon-seo';
import '../../../recon.css';
import '../../../submit/recon_submit.css';
import '../../recon_detail.css';
import { ContentSkeleton } from '@/components/ContentSkeleton';

export default function ReconAltViewClient() {
  const params = useParams<{ id: string; altIdx: string }>();
  const rawSeg = (Array.isArray(params?.id) ? params.id[0] : params?.id) ?? '';
  const parentId = parseReconId(rawSeg); // strip cosmetic slug suffix → numeric id
  const altIdxStr = (Array.isArray(params?.altIdx) ? params.altIdx[0] : params?.altIdx) ?? '';
  const { t, i18n } = useTranslation();
  const isZh = i18n.language === 'zh';
  useDocumentTitle('替代解', 'Alternative Solution');
  const isMobile = useIsMobile();

  const [parent, setParent] = useState<ReconSolve | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerRef = useRef<any>(null);

  useEffect(() => {
    if (!parentId) return;
    getRecon(Number(parentId))
      .then(p => { setParent(p); setLoading(false); })
      .catch((e: unknown) => { setError(userErrorMessage(e, { zh: '解法加载失败，请重试。', en: 'Could not load alternative solution.' })); setLoading(false); });
  }, [parentId]);

  const idx = altIdxStr ? Number(altIdxStr) : -1;
  const alt = parent?.alternatives?.[idx];
  const scramble = parent ? getReconScramble(parent) : '';
  const displayScramble = parent?.event === 'sq1' ? formatScrambleForEvent('sq1', scramble) : scramble;
  const stats = useMemo(
    () => alt ? computeAllStats(alt.solution, parent?.rawTime ?? 0, parent?.event) : null,
    [alt, parent?.rawTime, parent?.event],
  );

  if (loading) {
    return <div className="recon-page"><ContentSkeleton variant="article" media aspectRatio="16 / 9" /></div>;
  }
  if (error || !parent) {
    return (
      <div className="recon-page">
        <div className="recon-error"><TriangleAlert size={16} /> {error || t('recon.notFound')}</div>
      </div>
    );
  }
  if (!alt) {
    return (
      <div className="recon-page">
        <div className="recon-error">{t('recon.notFound')}</div>
        <Link href={`/recon/${parentId}`} className="recon-btn">{t('recon.cancel')}</Link>
      </div>
    );
  }

  return (
    <div className="recon-page submit-page">
      <div className="submit-header">
        <div className="detail-header">
          <PageHeading backHref={`/recon/${parentId}`}>
            <UserContactLink userId={alt.addedByUserId}>{ownerDisplayName(alt.addedById, alt.addedBy, isZh)}</UserContactLink>
          </PageHeading>
        </div>
      </div>

      <div className="submit-layout">
        {/* 桌面/平板: 左栏动画 */}
        {!isMobile && (
          <div className="submit-player-pane">
            {scramble && parent.event && (
              <ReconPlayerCanvas
                event={parent.event}
                scramble={scramble}
                displayText={alt.solution}
                playerRef={playerRef}
                fillPane
              />
            )}
          </div>
        )}

        {/* 内容栏 */}
        <div className="submit-form-pane">
          <div className="submit-form alt-submit-form">
            <label className="submit-field">
              <span className="submit-label">{t('recon.scramble')}</span>
              <textarea
                rows={1}
                value={displayScramble}
                readOnly
                className="submit-field-textarea submit-input-locked alt-submit-scramble"
              />
            </label>

            {/* 手机端: 动画在打乱与解法之间 */}
            {isMobile && scramble && parent.event && (
              <div className="submit-inline-player">
                <ReconPlayerCanvas
                  event={parent.event}
                  scramble={scramble}
                  displayText={alt.solution}
                  playerRef={playerRef}
                  fillPane
                />
              </div>
            )}

            <div className="submit-field submit-block">
              <span className="submit-label">
                {t('recon.solution')}
                {stats && stats.stm > 0 && (
                  <span className="submit-label-stats"> ({stats.stm} STM)</span>
                )}
              </span>
              <SolutionView autoWaste text={alt.solution} html={alt.solutionHtml} event={parent.event} scramble={scramble} playerRef={playerRef} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
