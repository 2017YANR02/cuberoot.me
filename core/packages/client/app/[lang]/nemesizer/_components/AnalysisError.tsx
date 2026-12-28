import { tr } from '@/i18n/tr';

export function AnalysisError({ onRetry, notFound }: { onRetry: () => void; notFound?: boolean }) {
  return (
    <p role="alert" className="nemesizer-h2h-error">
      {notFound
        ? tr({ zh: '没找到这位选手，请检查 WCA ID。', en: 'Person not found. Check the WCA ID.' })
        : tr({ zh: '加载失败，请检查网络后重试。', en: 'Could not load data. Check your connection and try again.' })}
      {' '}<button type="button" className="btn-secondary" onClick={onRetry}>{tr({ zh: '重试', en: 'Retry' })}</button>
    </p>
  );
}
