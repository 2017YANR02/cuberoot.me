'use client';

import { useReducer } from 'react';
import { tr } from '@/i18n/tr';

/** Include the revision in the fetching effect so retry preserves the current filters. */
export function useWcaRetry() {
  return useReducer((revision: number) => revision + 1, 0);
}

export function WcaLoadError({ message, onRetry, className = 'wse-state wse-state-error' }: {
  message?: string | null;
  onRetry: () => void;
  className?: string;
}) {
  return (
    <div role="alert" className={`load-retry ${className}`}>
      <span>{message || tr({ zh: '数据加载失败，请重试。', en: 'Could not load data.' })}</span>
      <button type="button" className="btn-primary" onClick={onRetry}>
        {tr({ zh: '重试', en: 'Retry' })}
      </button>
    </div>
  );
}
