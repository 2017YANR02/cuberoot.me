'use client';

import { useEffect, useState } from 'react';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import styles from './progress.module.css';

interface CompactSnapshot {
  done: number;
  total: number;
  stage: 'passed' | 'failed' | 'build' | 'audit';
  started?: number;
  sampled: number;
  audit: number;
  recent: string[];
}

export default function CompactProgress({ openai = false }: { openai?: boolean }) {
  const id = openai ? 'openai' : 'compact';
  const url = openai ? '/api/local/grh-compact?run=openai' : '/api/local/grh-compact';
  const t = useT(), lang = useLang();
  const [data, setData] = useState<CompactSnapshot>();
  const [delayed, setDelayed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
        if (!res.ok) throw new Error();
        const next: CompactSnapshot = await res.json();
        if (controller.signal.aborted) return;
        setData(next);
        const finished = next.stage === 'passed' || next.stage === 'failed';
        setDelayed(!finished && Date.now() - next.sampled > 20_000);
        if (finished) return;
      } catch {
        if (controller.signal.aborted) return;
        setDelayed(true);
      }
      timer = setTimeout(refresh, 3000);
    }
    void refresh();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [url]);

  const status = delayed ? t('采样中断，等待更新', 'Updates delayed')
    : !data ? t('读取进度中', 'Loading progress')
    : { build: t('正在编译', 'Compiling'), audit: t('正在检查公理', 'Auditing axioms'),
      passed: openai ? t('三条定理编译及公理检查通过', 'Build and axiom checks passed for all three theorems') : t('五条定理核验通过', 'All five theorems verified'), failed: t('核验已停止', 'Verification stopped') }[data.stage];

  return <section id={id} className={styles.progressPanel} aria-labelledby={id + '-title'} data-site-surface="panel">
    <div className={styles.sectionHead}>
      <h2 id={id + '-title'}>{openai ? t('OpenAI · 扩展黎曼猜想', 'OpenAI · Extended Riemann hypothesis') : t('精简版 · 本机核验进度', 'Compact edition · local verification')}</h2>
      <span role="status" className={styles.status} data-tone={delayed ? 'warning' : data?.stage === 'failed' ? 'failed' : 'current'}>{status}</span>
    </div>
    {openai ? <p>
      {t('12 月 12 日 · 核验经典黎曼猜想、狄利克雷广义黎曼猜想和数域扩展黎曼猜想。', 'Dec 12 · Checking RH, Dirichlet GRH and ERH for number fields.')}
      {' '}<a href="https://github.com/openai/math/blob/0a7d702ba/lean/OAI/NumberTheory/ExtendedRiemannHypothesis/FormalConjectures.lean">Lean 4.34.1 · 0a7d702ba</a>
      {' · '}<a href="https://github.com/openai/math/blob/0a7d702ba/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/paper.pdf">{t('论文 PDF', 'Paper PDF')}</a>
    </p> : <p><a href="#live">{t('查看 11 月 23 日的原版核验记录', 'View the November 23 verification of the original proof')}</a></p>}
    {data && <>
      <div className={styles.counter}><strong>{data.done}</strong><span>/ {data.total} {t('个源码模块已编译', 'source modules compiled')}</span>
        <b>{(data.done / data.total).toLocaleString(lang, { style: 'percent', maximumFractionDigits: 1 })}</b></div>
      <progress className={styles.progress} value={data.done} max={data.total} aria-labelledby={id + '-title'} />
      <div className={styles.activity}><h3>{t('最近编译完成', 'Recently compiled')}</h3>
        <ul>{data.recent.map(name => <li key={name}><code>{name}</code></li>)}</ul></div>
      {openai && data.stage === 'passed' && <p>
        {t('三条定理均只依赖 Lean 的三个标准公理。', 'All three theorems use only the three standard Lean axioms.')}
        {' '}<code>propext</code> · <code>Classical.choice</code> · <code>Quot.sound</code>
      </p>}
      <div className={styles.updated}>
        {data.started && <>{t('核验用时', 'Elapsed')} {Math.floor((data.sampled - data.started) / 60000)}m {Math.floor((data.sampled - data.started) / 1000) % 60}s · </>}{t('已输出公理清单的定理', 'Theorem axiom lists reported')} {data.audit} / {openai ? 3 : 5} · {t('采样时间', 'Sampled at')} {new Date(data.sampled).toLocaleTimeString(lang)}</div>
    </>}
  </section>;
}
