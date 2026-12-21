import { useEffect, useState } from 'react';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import type { Position } from './positions';
import s from './Peek.module.css';

export default function Solution({ current }: { current: Position }) {
  const t = useT();
  const [result, setResult] = useState<'idle' | 'loading' | 'failed' | { text: string; href: string }>('idle');
  useEffect(() => {
    if (result !== 'loading') return;
    let live = true;
    const timeout = window.setTimeout(() => setResult('failed'), 10_000);
    void import('./solution').then(m => m.solutionFor(current)).then(match => {
      if (live) setResult(match ?? 'failed');
    }).catch(() => { if (live) setResult('failed'); });
    return () => { live = false; window.clearTimeout(timeout); };
  }, [current, result]);
  if (typeof result !== 'string') return <div className={s.solution} role="status">
    <p className={s.note}>
      <AppLink href={result.href} target="_blank" rel="noopener noreferrer" className={s.copy}>
        {t(`${current.name} 解法`, `${current.name} solution`)}
      </AppLink>{' '}<code>{result.text}</code>
    </p>
    <AppLink className="btn-secondary" target="_blank" rel="noopener noreferrer"
      href={`/cubing-lab/echo?${new URLSearchParams({ alg: result.text })}`}>
      {t(`按这个角度练 ${current.name}`, `Practice ${current.name} from this angle`)}
    </AppLink>
  </div>;
  return <div className={s.solution} aria-live="polite">
    {result === 'failed' && <span>{t('暂时没找到匹配的解法。', 'No matching solution available.')}</span>}
    <button className={`${s.buttonControl} ${s.copy}`} type="button" onClick={() => setResult(result === 'loading' ? 'idle' : 'loading')}>
      {result === 'loading' ? t('正在匹配解法，点此取消', 'Matching a solution. Cancel')
        : result === 'failed' ? t('重试', 'Retry') : t(`查看这个角度的 ${current.name} 解法`, `Show the ${current.name} solution for this angle`)}
    </button>
  </div>;
}
