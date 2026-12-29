'use client';

import { useContext, useEffect, useState } from 'react';
import type { ReviewAttempt } from '@cuberoot/shared/timing-review';
import { ChevronRight, Film } from '@app-foundation/icons/lucide';
import { useT } from '@/hooks/useT';
import MoreToggle from '@/components/MoreToggle';
import { tr } from '@/i18n/tr';
import { ReviewContext, states, type ResolvedAttempt, type ReviewMarker } from './context';
import { newEntry } from './review';
import Editor from './Editor';
import { SharedReports } from './PublicReports';
import { AttemptMedia } from './PhotoSharing';
import './review.css';

export default function InlineAttemptReview({
  attempt,
  marker,
  reportPath,
  close,
  onDirtyChange,
  onZoomChange,
}: {
  attempt: ReviewAttempt;
  marker?: ReviewMarker;
  reportPath: string;
  close: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onZoomChange: (zoomed: boolean) => void;
}) {
  const t = useT();
  const review = useContext(ReviewContext);
  const [visited, setVisited] = useState(false);
  const [retry, setRetry] = useState(0);
  const [resolved, setResolved] = useState<ResolvedAttempt | null>(() =>
    review && !review.canEdit && marker?.counted
      ? { kind: 'details', row: marker.counted }
      : null,
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!review) return;
    if (!review.canEdit) {
      setResolved(marker?.counted ? { kind: 'details', row: marker.counted } : null);
      setFailed(false);
      return;
    }
    const controller = new AbortController();
    setFailed(false);
    review.resolveAttempt(attempt, controller.signal).then(next => {
      if (!controller.signal.aborted) setResolved(next);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [review, attempt.compId, attempt.eventId, attempt.round, attempt.attempt, attempt.date, attempt.value, marker?.counted, retry]);

  if (!review) return null;

  if (failed) {
    return (
      <section className="trv trv-inline trv-inline-empty" aria-label={t('数帧', 'Frame count')}>
        <small role="alert">{t('数帧记录读取失败', 'Could not load frame count.')}</small>
        <button type="button" className="btn-secondary" onClick={() => setRetry(n => n + 1)}>
          {t('重试', 'Retry')}
        </button>
      </section>
    );
  }

  if (!resolved) {
    return (
      <section className="trv trv-inline" aria-label={t('数帧', 'Frame count')}>
        <div className="trv-bar">
          <strong>{t('数帧', 'Frame count')}</strong>
          <small role="status">{t('正在读取数帧记录…', 'Loading frame count…')}</small>
        </div>
      </section>
    );
  }

  if (resolved.kind === 'new') return (
    <button type="button" className="att-action" onClick={() => review.startFrameCount(newEntry(attempt), close)}>
      <Film size={19} aria-hidden />
      <span>{t('开始数帧', 'Count frames')}</span>
      <ChevronRight size={16} aria-hidden />
    </button>
  );

  const { state } = resolved.row;
  const status = state === 'published' ? t('用户举报', 'User report') : tr(states[state]);
  return (
    <details name="attempt-actions" onToggle={e => { if (e.currentTarget.open) setVisited(true); }}>
      <MoreToggle as="summary" className="att-action">
        <Film size={19} aria-hidden />
        <span>{t('数帧', 'Frame count')}</span>
        <small>{status}</small>
      </MoreToggle>
      {visited && (resolved.kind === 'editor' ? (
        <Editor
          inline
          imageCache={review.images}
          person={review.person}
          competition={review.competitionFor(attempt.compId)}
          initial={resolved.row}
          close={close}
          update={(r, deleted) => { review.update(r, deleted); close(); }}
          count={() => review.startFrameCount(resolved.row, close)}
          onDirtyChange={onDirtyChange}
          onZoomChange={onZoomChange}
        />
      ) : (
        <section className="trv trv-inline" aria-label={t('数帧', 'Frame count')}>
          <SharedReports initial={resolved.row} path={reportPath} />
          <AttemptMedia person={review.person} row={resolved.row} />
          {review.canEdit && (
            <div className="trv-bar">
              <button type="button" className="btn-secondary" onClick={() => review.startFrameCount(newEntry(attempt), close)}>
                {t('新增我的数帧记录', 'Add my own frame count')}
              </button>
            </div>
          )}
        </section>
      ))}
    </details>
  );
}
