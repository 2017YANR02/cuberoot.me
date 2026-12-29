import { useT } from '@/hooks/useT';

export function CompetitionLoadError({ message, retry }: { message: string; retry(): void }) {
  const t = useT();
  return <div role="alert" className="competition-error">
    <p>{message}</p>
    <button type="button" className="competition-secondary" onClick={retry}>{t('重试', 'Retry')}</button>
  </div>;
}
