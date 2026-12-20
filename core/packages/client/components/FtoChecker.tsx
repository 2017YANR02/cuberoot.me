'use client';

import { useEffect, useRef, useState } from 'react';
import type { AlgCase } from '@cuberoot/shared/alg-types';
import { primaryCaseName } from '@cuberoot/shared/recon/alg-case-display';
import { useT } from '@/hooks/useT';
import { validateStoredAlgCase } from '@/lib/alg_validation';
import { strict, toEif } from '@/lib/fto-cif';
import { ftoResultDiagram } from '@/lib/fto-check-diagram';
import { CaseThumb } from './CaseThumb';

type Result = { pass: boolean; msg: string; eif?: string };
type Props = { set: string; item: AlgCase; initial: string };

export function FtoChecker(props: Props) {
  const t = useT();
  const panel = useRef<HTMLDetailsElement>(null);
  // The case data can arrive after the browser has tried to find the fragment.
  useEffect(() => {
    const show = () => {
      if (window.location.hash !== '#fto-check' || !panel.current) return;
      panel.current.open = true;
      panel.current.scrollIntoView({ block: 'start' });
    };
    show();
    window.addEventListener('hashchange', show);
    return () => window.removeEventListener('hashchange', show);
  }, []);
  return <details id="fto-check" ref={panel} className="fto-checker">
    <summary>{t('用这张图校验公式', 'Check an algorithm against this diagram')}</summary>
    <CheckForm key={props.initial} {...props} />
  </details>;
}

function CheckForm({ set, item, initial }: Props) {
  const t = useT();
  const [raw, setRaw] = useState(initial);
  const [format, setFormat] = useState('EIF');
  const [result, setResult] = useState<Result>();
  const group = item.sticker.kind === 'raw' && item.sticker.attrs.group;

  async function check() {
    let eif: string;
    try {
      eif = format === 'CIF' ? toEif(raw) : strict(raw);
      if (!eif) throw Error();
    } catch {
      setResult({ pass: false, msg: t('记号无法识别，请检查拿法、括号和撇号。', 'Check the notation, brackets and primes.') });
      return;
    }
    const { ok } = await validateStoredAlgCase(item.setup, eif, item.sticker, 'fto', set);
    const msg = !ok ? t('未通过。请核对起手方向、目标块和收尾调整。', 'Does not match. Check the starting grip, selected pieces and final alignment.')
      : set === 'l2c' && group === '4-2' ? t('通过。两个中心都已完成。', 'Passed. Both centers are complete.')
      : set === 'l2c' ? t('通过。两面都达到可收尾的 4-2。', 'Passed. Both faces have a 4-2 split ready to finish.')
      : set === 'lbt' && group === 'colbt' ? t('通过。第三角归位，三个顶角都已定向。', 'Passed. The triple is in place and all top corners are oriented.')
      : set === 'lbt' ? t('通过。选定的第三角归位，已完成的部分保留。', 'Passed. The selected triple is in place and the solved pieces are preserved.')
      : set === '1lp' ? t('通过。黄色配对完成，可以进入 TCP。', 'Passed. Yellow pairs are ready for TCP.')
      : set === 'pf' ? t('通过。可以接顶层公式 TL。', 'Passed. Ready for Top Layer.')
      : set === 'tl' ? t('通过。可以接最后三角公式 LT。', 'Passed. Ready for Last Triangles.')
      : t('通过。八个面分别同色。', 'Passed. All eight faces are solid colors.');
    setResult({ pass: ok, msg, eif });
  }

  const eif = result?.eif;
  const label = primaryCaseName('fto', set, item);
  return (
    <form onSubmit={event => { event.preventDefault(); void check(); }}>
      <div className="fto-check-figures">
        <figure>
          <CaseThumb local puzzle="fto" set={set} sticker={item.sticker} setup={item.setup} alg={initial} size={104} />
          <figcaption>{label} {t('起手图', 'Start')}</figcaption>
        </figure>
        {eif && <figure>
          <CaseThumb local puzzle="fto" set={set} {...ftoResultDiagram(set, item, eif, result.pass)} alg=""
            alt={t('按输入的公式执行后的状态', 'State after the entered algorithm')} size={104} />
          <figcaption>{set === 'lbt' ? t('结果示例', 'Example result') : t('执行后', 'After')}</figcaption>
        </figure>}
      </div>
      <div className="fto-check-input">
        <label>{t('输入完整公式，包含起手和收尾调整。', 'Enter a full algorithm, including setup and final adjustments.')}
          <textarea value={raw} rows={2} maxLength={512} spellCheck={false} autoCapitalize="off" autoCorrect="off"
            onChange={e => { setResult(undefined); setRaw(e.target.value); }} />
        </label>
        <div className="fto-check-actions">
          <select aria-label={t('公式记号', 'Notation')} value={format} onChange={e => { setFormat(e.target.value); setResult(undefined); }}>
            <option value="EIF">{t('EIF 网站记号', 'EIF website notation')}</option>
            <option value="CIF">{t('CIF 原表记号', 'CIF sheet notation')}</option>
          </select>
          <button type="submit" className="btn-primary" disabled={!raw.trim()}>{t('校验', 'Check')}</button>
        </div>
        <output aria-live="polite" data-passed={result?.pass}>{result?.msg}
          {eif && format === 'CIF' && <> EIF <code>{eif}</code></>}
        </output>
      </div>
    </form>
  );
}
