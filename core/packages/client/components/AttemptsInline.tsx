import '@/components/wca-results/attempts-grid.css';
import { ResultMedia } from '@/components/wca-results/ResultMedia';
import { isAo5Bracketed, trimEmptyAttempts } from '@/lib/wca-ao5-brackets';

import type { Score } from '@/lib/wca-result-media';
export function AttemptsInline({ attempts: raw, best, eventId, source }: { source?: Pick<Score, "wcaId" | "compId" | "round">; attempts: number[]; best: number; eventId: string }) {
  const attempts = trimEmptyAttempts(raw ?? []);
  if (attempts.length === 0) return <span className="wp-text-mute">—</span>;
  const valid = attempts.filter((x) => x > 0);
  const minValid = valid.length > 0 ? Math.min(...valid) : 0;
  return (
    <span className="wp-attempts-flow" style={{ '--att-cols': attempts.length } as React.CSSProperties}>
      {attempts.map((a, i) => {
        if (a === undefined) return null;
        const isBest = a > 0 && a === minValid && a === best;
        const trimmed = isAo5Bracketed(attempts, i);
        return (
          <span key={i} className={`wp-att ${isBest ? 'wp-att-best' : ''} ${trimmed ? 'wp-att-trimmed' : ''}`}>
            <ResultMedia {...source} eventId={eventId} value={a} attempts={attempts} attempt={i + 1} />
          </span>
        );
      })}
    </span>
  );
}
