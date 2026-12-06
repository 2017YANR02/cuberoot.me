'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { teacherProfileUpdateKey } from '@/lib/teacher-profile-updates';

export function TeacherProfileUpdates({ id, updatedAt }: { id: string; updatedAt?: string }) {
  const router = useRouter();
  const requested = useRef('');
  useEffect(() => {
    const key = teacherProfileUpdateKey(id);
    const refresh = (revision: string | null) => {
      if (!revision || key + revision === requested.current || (updatedAt && Date.parse(revision) <= Date.parse(updatedAt))) return;
      requested.current = key + revision;
      router.refresh();
    };
    const onStorage = (event: StorageEvent) => { if (event.key === key) refresh(event.newValue); };
    window.addEventListener('storage', onStorage);
    // Returning via client navigation may reuse a previously visited page.
    try { if (updatedAt) refresh(localStorage.getItem(key)); } catch { /* storage unavailable */ }
    return () => window.removeEventListener('storage', onStorage);
  }, [id, router, updatedAt]);
  return null;
}
