'use client';

import { useEffect, useState } from 'react';
import { ChevronRight } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { getSessionToken } from '@/lib/auth-store';
import { fetchNotifications, markNotificationsRead, type SiteNotification } from '@/lib/notifications-api';
import { refreshNotificationsUnread } from '@/lib/notifications-unread';
import './homework-notice.css';

// Mounted only for a learner, within the current account's keyed subtree.
export default function HomeworkNotice() {
  const t = useT();
  const [notice, setNotice] = useState<SiteNotification>();
  useEffect(() => {
    const session = getSessionToken();
    if (!session) return;
    let active = true;
    let pending = false;
    async function refresh() {
      if (pending || document.hidden || session !== getSessionToken()) return;
      pending = true;
      try {
        const items = await fetchNotifications(1, { q: '', kinds: [], unreadOnly: true, homework: true });
        if (!active || session !== getSessionToken()) return;
        setNotice(items.find(item => !item.read && item.kind === 'teaching_message'
          && /^\/training\/[a-z0-9-]+\?start=[a-f0-9-]{36}$/i.test(item.link)));
      } catch { /* Inbox availability must not block learning. */ }
      finally { pending = false; }
    }
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  if (!notice) return null;
  return <div className="school-homework-notice" role="status">
    <AppLink href={notice.link} prefetch={false} onClick={() => {
      void markNotificationsRead([notice.id]).then(refreshNotificationsUnread).catch(() => {});
    }}>
      <strong>{t('新作业', 'New homework')}</strong>
      <span>{notice.title}</span>
      <span>{t('开始练习', 'Start practice')} <ChevronRight size={16} aria-hidden /></span>
    </AppLink>
  </div>;
}
