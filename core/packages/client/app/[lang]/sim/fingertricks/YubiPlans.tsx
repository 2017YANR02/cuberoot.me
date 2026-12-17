import { useRef } from 'react';
import { ArrowDown, ArrowUp, LockKeyhole } from '@app-foundation/icons/lucide';
import BoolToggle from '@/components/BoolToggle';
import { useFingerT as useT } from './finger-locale';
import { regripCode } from './labels';
import { section } from './yubi-engine';
import { gripChange, pauseText, regripLabel, side, trick } from './yubi-labels';
import type { Configure, Ready, Settings } from './useYubi';

export function YubiPlans({ ctl, settings, configure, reveal }: {
  ctl: Ready; settings: Settings; configure: Configure; reveal(): void;
}) {
  const t = useT();
  const drag = useRef<number | null>(null);
  const { doc, active: index, choose, reorder, engine: { lib } } = ctl;
  const { n: segment, part, local } = section(doc, index);
  const first = part.routes[0];
  return <>
    {doc.route.recon && <div className="ft-record-summary">
      <span>{segment + 1} / {doc.parts.length}　{part.comment || part.alg}</span>
    </div>}
    <div className="ft-compare">
      <BoolToggle label={t('突出与首选的差异', 'Highlight differences')} value={settings.diff} onChange={diff => configure({ diff })}/>
      <span>{part.routes.length} {t('套', part.routes.length === 1 ? 'plan' : 'plans', '件')}　{first.massanId ? t('藤原实录', 'Fujiwara’s recordings', 'まっさんの記録')
        : doc.source === 'share' || doc.source === 'file' ? t('按原路径回放', 'Exact replay', '経路を再生')
        : t('模型评分越低越好', 'Lower score is better')}</span>
    </div>
    <div className="ft-results yf-plans" key={segment} aria-busy={ctl.busy}>
      {part.routes.map((route, n) => {
        const active = route === part.route;
        const cells = lib.selectionIntervals(route);
        const diff = cells.map(({ rg, index: i }) => {
          if (route === first) return false;
          if (rg != null) {
            const r = route.regrips[rg];
            return !first.regrips.some(other => r.after_pos === other.after_pos && r.hand === other.hand && r.hold_to === other.hold_to);
          }
          return route.moves[i].action_id !== first.moves[i]?.action_id;
        });
        const changes = diff.filter(Boolean).length;
        const differentStart = route.initial_holds.L !== first.initial_holds.L || route.initial_holds.R !== first.initial_holds.R;
        const comparison = changes ? t(changes + ' 步不同', changes + ' different', changes + '手が異なる')
          : differentStart ? t('起手不同', 'Different start', '開始ホールドが異なる')
          : t('用指相同', 'Same fingers', '同じ指使い');
        const waits = route.moves.filter(m => m.wait > 1e-9).length;
        const score = route.preference_score;
        const equal = !active && !route.massanId && (score != null
          ? Math.abs(score - (part.route.preference_score ?? Infinity)) < 1e-6
          : Math.abs(route.t_end - part.route.t_end) <= (route.d_u_flick ?? 0) * .25);
        return <article key={route.id} data-chosen={active || undefined} draggable={part.routes.length > 1}
          onDragStart={e => { drag.current = n; e.dataTransfer.setData('text/plain', route.alg); }}
          onDragEnd={() => { drag.current = null; }} onDragOver={e => { if (drag.current != null) e.preventDefault(); }}
          onDrop={e => { if (drag.current != null) { e.preventDefault(); reorder(drag.current, n); drag.current = null; } }}>
          <button data-finger-control data-ft-button className="ft-rank" aria-pressed={active} onClick={() => { choose(route, local); reveal(); }}>
            <b>{n + 1}</b>
            <strong>{route.massanId ? t('指法记录', 'Recorded path') : n ? comparison : t('首选', 'Top pick')}</strong>
            <span>{t(route.regrips.length + ' 次换手', route.regrips.length + (route.regrips.length === 1 ? ' regrip' : ' regrips'), '持ち替え ' + route.regrips.length + '回')}</span>
            <span>{t(waits + ' 次停顿', waits + (waits === 1 ? ' pause' : ' pauses'), '停止 ' + waits + '回')}</span>
            {equal && <span>{t('接近同分', 'Nearly equal', 'ほぼ同等')}</span>}
            {!route.massanId && <output>{score == null ? 't ' + route.t_end.toFixed(2) : score.toFixed(3)}</output>}
          </button>
          <div className="ft-steps ft-model-steps">
            {cells.map(({ rg, index: i }, k) => {
              const r = rg === undefined ? null : route.regrips[rg];
              const m = route.moves[i];
              return <button data-finger-control data-ft-button key={k} data-side={r?.hand ?? side(m)}
                title={r ? regripLabel(r, t) : [trick(m, t), gripChange(m), pauseText(m, t), m.action_id].filter(Boolean).join('\n')}
                data-diff={settings.diff && diff[k] || undefined} data-dim={settings.diff && n > 0 && !diff[k] || undefined}
                aria-current={active && !r && local === i ? 'step' : undefined}
                onClick={() => { choose(route, r ? Math.min(route.moves.length - 1, r.after_pos + 1) : i, rg); reveal(); }}>
                <b data-wait={!r && m.wait > 1e-9 || undefined}>{r ? '↻' : m.input_move || m.move}
                  {!r && part.request.constraints.some(p => p.pos === i) && <LockKeyhole size={10}/>}</b>
                <span>{r ? regripCode(r.hand) : trick(m, t, true)}</span>
              </button>;
            })}
          </div>
          <div className="yf-plan-bottom">
            <span className="ft-start">{t('起手', 'Start')}　L {route.initial_holds.L}　R {route.initial_holds.R}</span>
            {part.routes.length > 1 && <>
              <button data-finger-control data-ft-button disabled={!n} onClick={() => reorder(n, n - 1)} title={t('上移', 'Move up', '上へ')}><ArrowUp size={14}/></button>
              <button data-finger-control data-ft-button disabled={n + 1 === part.routes.length} onClick={() => reorder(n, n + 1)} title={t('下移', 'Move down', '下へ')}><ArrowDown size={14}/></button>
            </>}
          </div>
        </article>;
      })}
    </div>
  </>;
}
