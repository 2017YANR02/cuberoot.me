import { tr } from './local.ts';
import { tea } from './layout.ts';
import './tea-mail.css';

/** A quiet, live alternative to the waiting strip. Reading an envelope never
 * acknowledges a request, changes a thread or wakes anyone automatically. */
export function TeaMail({ count, open }: { count: number; open: () => void }) {
  const label = tr({ zh: count + ' 人等你回复，醒来查看', en: 'Wake up to see who needs a reply (' + count + ')' });
  return (
    <button
      type="button"
      className="tea-mail"
      style={{ left: tea.x + 44, top: tea.y + 5 }}
      onClick={open}
      title={label}
      aria-label={label}
    >
      <svg viewBox="0 0 40 37" fill="none" aria-hidden="true">
        <g stroke="var(--bell-ink)" strokeWidth=".85" strokeLinejoin="round">
          {count > 2 && (
            <rect x="4" y="9" width="31" height="21" rx="1.8" fill="var(--bell)" transform="rotate(-12 20 18)" />
          )}
          {count > 1 && (
            <rect x="5" y="6.5" width="30" height="22" rx="1.7" fill="var(--mint)" transform="rotate(10 20 18)" />
          )}
          <g transform="rotate(-5 20 17)">
            <rect x="4.5" y="7.5" width="30" height="21.5" rx="1.8" fill="var(--paper-stock)" />
            <path d="M5 28 18 16 Q19 15 21 16 L34 28" strokeOpacity=".42" />
            <path d="M5 8.5 18 19 Q19.5 20.5 21 19 L34 8.5" fill="var(--cover-stock)" strokeOpacity=".66" />
            <path d="M6 8.6H33" stroke="var(--cover-stock)" />
            <circle cx="19.5" cy="19" r="4.3" fill="var(--seal)" />
            <path
              d="M17.3 18.8 19 20.4 21.8 17.3"
              stroke="var(--cover-stock)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
        </g>
      </svg>
      <b>{count}</b>
    </button>
  );
}
