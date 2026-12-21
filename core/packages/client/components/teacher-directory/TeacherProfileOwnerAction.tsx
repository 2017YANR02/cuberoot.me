'use client';

import { useEffect, useState } from 'react';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useOwnerKey } from '@/lib/auth-store';
import { fetchMyTeacherDirectory } from '@/lib/teacher-directory-api';

export function TeacherProfileOwnerAction({ profileId }: { profileId: number }) {
  const t = useT();
  const ownerKey = useOwnerKey();
  const [verifiedOwner, setVerifiedOwner] = useState('');
  useEffect(() => {
    if (!ownerKey) return;
    const controller = new AbortController();
    void fetchMyTeacherDirectory(controller.signal).then(entries => {
      if (!controller.signal.aborted) setVerifiedOwner(entries.some(entry => entry.id === profileId && entry.ownerKey === ownerKey
        && entry.instructorStatus === 'active') ? ownerKey : '');
    }).catch(() => {});
    return () => controller.abort();
  }, [ownerKey, profileId]);
  return ownerKey && verifiedOwner === ownerKey
    ? <AppLink href="/platform/instructor/profile" className="teacher-profile-edit" prefetch={false}>{t('编辑主页', 'Edit profile')}</AppLink>
    : null;
}
