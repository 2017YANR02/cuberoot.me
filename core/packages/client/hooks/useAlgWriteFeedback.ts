'use client';

import { useTimerConfirmController } from '@cuberoot/timer-ui/confirm-dialog';
import { tr } from '@/i18n/tr';

export function useAlgWriteFeedback() {
  const { confirm, dialog } = useTimerConfirmController(tr({ zh: 'zh', en: 'en' }));
  const report = (message: string, error?: unknown) => {
    const detail = error instanceof Error ? error.message : '';
    void confirm({ alertOnly: true, title: detail ? message : undefined, message: detail || message });
  };
  const reorderFailed = (error: unknown) => report(tr({ zh: '排序失败', en: 'Reorder failed' }), error);
  return { confirm, dialog, report, reorderFailed };
}
