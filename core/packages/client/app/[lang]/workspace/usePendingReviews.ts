'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchAdminDashboard } from '@/lib/admin-dashboard-api';
import { fetchAdminUnreadSubmissions } from '@/lib/alg_api';

export interface PendingReviewCounts {
  forum: number | null;
  forumThreadsAndPosts: number | null;
  forumReports: number | null;
  feedback: number | null;
  submissions: number | null;
  sponsorClaims: number | null;
  total: number | null;
}

const EMPTY_COUNTS: PendingReviewCounts = {
  forum: null,
  forumThreadsAndPosts: null,
  forumReports: null,
  feedback: null,
  submissions: null,
  sponsorClaims: null,
  total: null,
};

export function usePendingReviews(enabled: boolean) {
  const [counts, setCounts] = useState<PendingReviewCounts>(EMPTY_COUNTS);
  const [loading, setLoading] = useState(enabled);
  const [unavailable, setUnavailable] = useState(false);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => {
    setNonce(value => value + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setCounts(EMPTY_COUNTS);
      setLoading(false);
      setUnavailable(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    void Promise.allSettled([
      fetchAdminDashboard(7, controller.signal),
      fetchAdminUnreadSubmissions(),
    ]).then(([dashboardResult, unreadResult]) => {
      if (!active) return;
      const pending = dashboardResult.status === 'fulfilled' ? dashboardResult.value.pending : null;
      const submissions = unreadResult.status === 'fulfilled' ? unreadResult.value : null;
      const forumThreadsAndPosts = pending ? pending.threads + pending.posts : null;
      const forumReports = pending ? pending.reports : null;
      const forum = pending ? pending.threads + pending.posts + pending.reports : null;
      const feedback = pending ? pending.feedback : null;
      const sponsorClaims = pending ? pending.sponsorClaims : null;
      const parts = [forum, feedback, submissions, sponsorClaims].filter((value): value is number => value !== null);
      setCounts({
        forum,
        forumThreadsAndPosts,
        forumReports,
        feedback,
        submissions,
        sponsorClaims,
        total: parts.length > 0 ? parts.reduce((sum, value) => sum + value, 0) : null,
      });
      setUnavailable(pending === null && submissions === null);
      setLoading(false);
    });
    return () => {
      active = false;
      controller.abort();
    };
  }, [enabled, nonce]);

  return { counts, loading, unavailable, reload };
}
