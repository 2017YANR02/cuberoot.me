import { Check, LockKeyhole, LockKeyholeOpen, RotateCcw } from '@app-foundation/icons/lucide';
import { useFingerT as useT } from './finger-locale';
import { StepFlyout, type MenuAnchor } from './StepMenu';
import { gripNames } from '../grips/catalog';
import { gripLabel, face } from './labels';
import { holds } from './yubi';
import { boundaryLabel, handName, regripLabel, trick } from './yubi-labels';
import { options, regripBounds, section, type Edit } from './yubi-engine';
import type { Ready } from './useYubi';

export type Anchor = MenuAnchor & { rg?: number };
export function YubiMenu({ anchor, ctl, close }: { anchor: Anchor; ctl: Ready; close(): void }) {
  const t = useT();
  const { index } = anchor;
  const { doc, engine } = ctl;
  const { part, local } = section(doc, index);
  const move = part.route.moves[local];
  const pins = part.request.constraints;
  const locked = pins.some(p => p.pos === local && p.action_id);
  const inserted = pins.find(p => p.pos === local && p.regrip_before)?.regrip_before;
  const manual = pins.some(p => p.pos === local && p.no_regrip_before);
  const optionsHere = options(engine, part.route, local);
  const before = local === 0 ? part.route.initial_holds : part.route.moves[local - 1].holds_after;
  function apply(action: Edit) {
    close();
    anchor.trigger.focus({ preventScroll: true });
    void ctl.edit(index, action);
  }
  const rg = anchor.rg === undefined ? null : doc.route.regrips[anchor.rg];
  if (rg) {
    const { start: offset, end } = regripBounds(doc, rg);
    const count = end - offset;
    const at = rg.after_pos + 1;
    const change = (boundary: number) => apply({ kind: 'move', rg, boundary });
    return <StepFlyout anchor={anchor} close={close}>{({ page, branch }) => <>
      <div>
        <small className="yf-boundary">{regripLabel(rg, t)}</small>
        {rg.initial_setup ? <button data-finger-control data-ft-button onClick={close}>{t('这是起手准备，请调整起手', 'Adjust the starting hold instead', '開始ホールドで変更してください')}</button> : <>
          <button data-finger-control data-ft-button disabled={at <= offset} onClick={() => change(at - 1)}>{t('前移一步', 'Move one step earlier', '1手前へ移動')}</button>
          <button data-finger-control data-ft-button disabled={at >= offset + count} onClick={() => change(at + 1)}>{t('后移一步', 'Move one step later', '1手後へ移動')}</button>
          {branch('boundary', t('移到指定位置', 'Choose destination', '移動先の境界を選ぶ'))}
          <button data-finger-control data-ft-button onClick={() => apply({ kind: 'remove', rg })}>{t('移除换手', 'Remove regrip')}</button>
        </>}
      </div>
      {page === 'boundary' && <div>{Array.from({ length: count + 1 }, (_, i) => <button data-finger-control data-ft-button key={i}
        disabled={at === i + offset} onClick={() => change(i + offset)}>{i + offset === doc.route.moves.length
          ? t('末尾', 'End', '末尾') : boundaryLabel(i + offset, t)}</button>)}</div>}
    </>}</StepFlyout>;
  }
  return <StepFlyout anchor={anchor} close={close}>{({ page, branch, sub }) => <>
    <div>
      {branch('trick', t('更换指法', 'Change finger trick'))}
      {branch('insert', t('在此步前插入换手', 'Insert regrip before move'))}
      {inserted && <button data-finger-control data-ft-button onClick={() => apply({ kind: 'auto' })}>
        {t('取消指定换手', 'Remove required regrip', '持ち替えの挿入指定を解除')} {handName(inserted.hand, t)} → {inserted.to_hold}
      </button>}
      {manual ? <button data-finger-control data-ft-button onClick={() => apply({ kind: 'auto' })}>
        {t('恢复本步自动规划', 'Reset grip edits')}<RotateCcw size={14}/></button> :
        part.route.regrips.filter(r => r.after_pos === local - 1 && !r.initial_setup).map(r =>
          <button data-finger-control data-ft-button key={r.path_index} onClick={() => {
            const full = doc.route.regrips.find(x => x.after_pos === index - 1 && x.hand === r.hand);
            if (full) apply({ kind: 'remove', rg: full });
          }}>{t('移除换手', 'Remove regrip')} {r.hand} → {r.hold_to}</button>)}
      <button data-finger-control data-ft-button onClick={() => apply(locked ? { kind: 'unpin' } : { kind: 'pin', key: move.row.engine_key })}>
        {locked ? t('解锁指法', 'Unpin finger trick') : t('锁定指法', 'Pin finger trick')}
        {locked ? <LockKeyholeOpen size={14}/> : <LockKeyhole size={14}/>}
      </button>
    </div>
    {page === 'trick' && <div>
      {optionsHere.map(row => <button data-finger-control data-ft-button key={row.engine_key} onClick={() => apply({ kind: 'pin', key: row.engine_key })}
        aria-pressed={move.row.engine_key === row.engine_key} title={row.action_id}>
        <b>{trick({ hand: row.hand, row }, t, true)}</b>{trick({ hand: row.hand, row }, t)}
        {row.hand !== 'BOTH' && <span>{row.hold_before} → {row.hold_after}</span>}
        {row.engine_key === move.row.engine_key && <Check size={15}/>}
      </button>)}
    </div>}
    {(page === 'insert' || sub) && <div className="ft-menu-hands">
      {(['R', 'L'] as const).map(side => <div key={side}>{branch(side, handName(side, t))}</div>)}
    </div>}
    {sub && <div>{gripNames.map(grip => <button data-finger-control data-ft-button key={grip}
      disabled={before[sub] === holds[grip]} aria-pressed={move.holds_before[sub] === holds[grip]}
      onClick={() => apply({ kind: 'insert', hand: sub, hold: holds[grip] })}>
      <b>{before[sub]} → {face[grip]}</b>{gripLabel(grip, t)}
      {move.holds_before[sub] === holds[grip] && <Check size={14}/>}
    </button>)}</div>}
  </>}</StepFlyout>;
}
