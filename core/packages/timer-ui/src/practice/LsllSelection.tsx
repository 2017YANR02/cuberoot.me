'use client';
import { useEffect, useMemo, useState } from 'react';
import { lastLsll, lastSelection } from './lsll/resume';
import Link, { useTrainingRouter, useTrainingSearchParams } from './PracticeHost';
import { tr } from './messages';
import { ChevronDown } from 'lucide-react';
import { FaceletsCube } from '../FaceletsCube';
import { keyToString, LISTED_CATEGORIES } from './lsll/model';
import { listedZblsCases, zblsLibRefs, zbllLibRefs, zbllShortLabel, zbllRoundKeys, zblsCardFacelets, zbllCardFacelets } from './lsll/class3';
import { firstLooks, selection, pairScope } from './lsll/chain';
import { LSLL_ROUNDS, lsllRoundScope, lsllScopeParam, parseLsllScope } from './lsll/trainer-set';
import './lsll-selection.css';

const starts = firstLooks();
const ends = zbllRoundKeys();
const firstCases = listedZblsCases().filter(c => starts.includes(c.id)).map(c => ({
  id: c.id, group: c.family, eo: c.eoBad, name: zblsLibRefs(c.id)?.[0]?.name ?? c.code,
}));
const lastCases = ends.map(id => {
  const ref = zbllLibRefs(keyToString(id))?.[0];
  return { id, name: zbllShortLabel(ref) ?? 'Skip', group: !ref ? 'Skip' : ref.set === 'pll' ? 'PLL' : ref.subgroup.split('/')[0] };
}).sort((a,b) => a.name.localeCompare(b.name, 'en', {numeric:true}));
const families = LISTED_CATEGORIES.map(c => ({ value: c.slug, name: c.letter }))
  .sort((a,b) => a.name.localeCompare(b.name, 'en'));
const finishes = [...new Set(lastCases.map(c => c.group))].sort((a,b) => {
  const order = ['T','U','L','Pi','H','S','AS','PLL','Skip'];
  return order.indexOf(a) - order.indexOf(b);
}).map(value => ({ value, name: value }));

function Choose({ first, selected, change, initialEO }: {
  first?: boolean; selected: number[]; change: (ids: number[]) => void; initialEO?: number;
}) {
  const all = first ? starts : ends;
  const items = first ? firstCases : lastCases;
  const groups = first ? families : finishes;
  const [group, setGroup] = useState(() => (selected.length < all.length && items.find(c => selected.includes(c.id))?.group) || groups[0].value);
  const [eo, setEO] = useState(initialEO ?? -1);
  const active = new Set(selected);
  const visible = items.filter(c => c.group === group && (!first || eo < 0 || ('eo' in c && c.eo === eo)));
  const checked = visible.every(c => active.has(c.id));
  function toggle(ids: number[], remove: boolean) {
    for (const id of ids) { if (remove) active.delete(id); else active.add(id); }
    change(all.filter(id => active.has(id)));
  }
  const label = first ? 'ZBLS' : 'ZBLL';
  return <section aria-label={label}>
    <header><strong>{label}</strong><span>{selected.length} / {all.length}</span>
      <button onClick={() => change(all)}>{tr({zh:'全选', en:'All'})}</button>
      <button onClick={() => change([])}>{tr({zh:'清空', en:'Clear'})}</button>
    </header>
    <div className="lsll-pick-filters">
      <label><select aria-label={label} value={group} onChange={e => { setGroup(e.target.value); setEO(-1); }}>
        {groups.map(g => <option key={g.value} value={g.value}>{g.name} ({items.filter(c => c.group === g.value && active.has(c.id)).length})</option>)}
      </select><ChevronDown size={14} aria-hidden /></label>
      {first && <label><select aria-label={tr({zh:'翻棱数', en:'Flipped edges'})} value={eo} onChange={e => setEO(Number(e.target.value))}>
        <option value={-1}>{tr({zh:'全部 EO', en:'All EO'})}</option>
        {[...new Set(firstCases.filter(c => c.group === group).map(c => c.eo))].sort().map(n =>
          <option key={n} value={n}>{tr({zh: `翻${n}棱`, en: `${n} flipped`})}</option>)}
      </select><ChevronDown size={14} aria-hidden /></label>}
      <button disabled={!visible.length} onClick={() => toggle(visible.map(c => c.id), checked)}>{checked
        ? tr({zh:'取消本组',en:'Deselect group'}) : tr({zh:'选中本组',en:'Select group'})}</button>
    </div>
    <div className="lsll-pick-grid">{visible.map(c =>
      <button key={c.id} aria-label={c.name} aria-pressed={active.has(c.id)} onClick={() => toggle([c.id], active.has(c.id))}>
        <FaceletsCube fd={first ? zblsCardFacelets(c.id) : zbllCardFacelets(c.id)} size={68} view={first ? 'iso' : 'plan'} alt={c.name} />
        <span>{c.name}</span>
      </button>)}</div>
  </section>;
}

export default function LsllSelection({ group, installed }: { group?: string; installed?: boolean }) {
  const params = useTrainingSearchParams();
  const router = useTrainingRouter();
  const resume = params?.get('resume') === '1';
  const [saved, setSaved] = useState('');
  useEffect(() => {
    if (resume && installed) router.replace(lastLsll());
    else setSaved(lastSelection());
  }, [resume, installed, router]);
  if (resume) return null;
  const eo = Number(params?.get('eo') ?? -1);
  const scope = group ? lsllScopeParam(group, eo) : params?.get('scope') || saved;
  const mode = params?.get('mode') || 'recap';
  return <Picker key={scope} scope={scope} mode={mode} draw={params?.get('draw') ?? ''} />;
}

function Picker({ scope, mode, draw }: { scope: string; mode: string; draw: string }) {
  const current = useMemo(() => selection(scope), [scope]);
  const parsed = parseLsllScope(scope);
  const rounds = /^zbls(-r\d+)?$/.test(scope);
  const [round, chooseRound] = useState(parsed.round);
  const [z, setZ] = useState(current?.z || []);
  const [l, setL] = useState(current?.l || ends);
  const count = rounds ? starts.length : z.length * l.length;
  const unchanged = current && current.z.length === z.length && current.l.length === l.length
    && current.z.every(id => z.includes(id)) && current.l.every(id => l.includes(id));
  const target = rounds ? lsllRoundScope(round) : !count ? null : unchanged ? scope : pairScope(z, l);
  const batch = target && !rounds ? selection(target) : null;
  const query = new URLSearchParams({ scope: target || '', mode });
  if (mode === 'memo' && draw) query.set('draw', draw);
  const action = mode === 'memo' ? tr({zh:'开始记忆',en:'Start recall'}) : tr({zh:'开始训练',en:'Start training'});
  return <div className="lsll-pick" data-no-timer>
    <header>
      <strong>ZBLS → ZBLL</strong>
      {rounds ? <label><select aria-label={tr({zh:'选择训练轮次', en:'Choose training round'})} value={round}
        onChange={e => chooseRound(Number(e.target.value))}>
        {Array.from({length:LSLL_ROUNDS}, (_,i) => <option key={i} value={i+1}>
          {tr({zh:`第 ${i+1} / ${LSLL_ROUNDS} 轮`,en:`Round ${i+1}/${LSLL_ROUNDS}`})}</option>)}
      </select><ChevronDown size={14} aria-hidden /></label> : <span>{z.length} × {l.length} = {count.toLocaleString()}</span>}
      {target ? <Link className="lsll-pick-start" href={'/alg/3x3/lsll/run?' + query}>{action}</Link>
        : <button className="lsll-pick-start" disabled>{action}</button>}
    </header>
    {rounds ? <p>{tr({zh:'每轮 302 题，每个 ZBLS 练一次。下一轮换一组 ZBLL，494 轮覆盖全部组合。',
      en:'Each round covers all 302 ZBLS cases once. The endings change each round to cover all combinations in 494 rounds.'})}</p> : <>
      <p>{!count ? tr({zh:'两步各选至少一种情况。',en:'Choose at least one case for each step.'}) :
        batch && batch.batches > 1 ? tr({zh:`第 ${batch.batch} / ${batch.batches} 组，每组 ${Math.max(z.length,l.length)} 题`,
          en:`Batch ${batch.batch}/${batch.batches}, ${Math.max(z.length,l.length)} cases per batch`}) :
          tr({zh:'一次打乱，连续完成两步。',en:'Solve both steps from one scramble.'})}</p>
      <div className="lsll-pick-columns">
        <Choose first selected={z} change={setZ} initialEO={parsed.eoBad ?? -1} />
        <Choose selected={l} change={setL} />
      </div>
    </>}
  </div>;
}
