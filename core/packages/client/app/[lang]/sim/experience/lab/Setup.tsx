import BoolToggle from '@/components/BoolToggle';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { localized } from '@/lib/wca-hardware/events';
import { tuningLabels } from '../../factoryLabels';
import { BRANDS } from '../../../cube-history/_data/labels';
import type { FactoryChoice, StopKey } from '../../factorySelection';
import type { Retail, Tuning } from './choices';
import styles from './Lab.module.css';

type Props = {
  name: string;
  choice: FactoryChoice;
  change: (patch: Tuning) => void;
  onApply?: (choice: FactoryChoice) => void;
};

export function SampleName({ name }: Pick<Props, 'name'>) {
  return <strong className={name === 'A' ? styles.a : styles.b}>{name}</strong>;
}

function title({ product }: Retail) {
  const brand = BRANDS[product.brand] ? tr(BRANDS[product.brand]) : product.brand;
  const name = tr(localized(product.name));
  return name.toLowerCase().startsWith(brand.toLowerCase()) ? name : brand + ' ' + name;
}

export function EditionPicker({ name, choice, options, choose }: Pick<Props, 'name' | 'choice'> & {
  options: Retail[]; choose: (selection: Retail) => void;
}) {
  const t = useT();
  const family = options.filter(item => item.product.id === choice.product.id);
  const models = [...new Map(options.map(item => [item.product.id, item])).values()];
  return <>
    <select data-hardware-control value={choice.product.id} aria-label={name + ' ' + t('型号', 'model')}
      onChange={e => choose(options.find(item => item.product.id === e.target.value)!)}>
      {models.map(item => <option key={item.product.id} value={item.product.id}>{title(item)}</option>)}
    </select>
    {family.length > 1 ? <select data-hardware-control value={choice.edition.id} aria-label={name + ' ' + t('版本', 'edition')}
      onChange={e => choose(family.find(item => item.edition.id === e.target.value)!)}>
      {family.map(({ edition }) => <option key={edition.id} value={edition.id}>{tr(localized(edition.name))}</option>)}
    </select> : <small>{tr(localized(choice.edition.name))}</small>}
  </>;
}

export default function Setup({ name, choice, change, onApply }: Props) {
  const t = useT();
  const hw = choice.hardware;
  const { controls: c, id } = hw;
  const turns = hw.screwTurns ?? 0;
  const { model } = choice.legacy ?? {};
  const { nuts, springs, tension, travel, rods, cap, carriers, magnetic, removable } = tuningLabels(t, choice);
  const edge = t('棱脚斥力棒', 'Edge rods');
  const apply = t('应用到模拟器', 'Apply to simulator');
  function stops(key: StopKey, label: string, value: number, count?: number, labels?: string[]) {
    if (!count || count < 2) return null;
    return <label>{label}
      <select data-hardware-control value={value} aria-label={name + ' ' + label} onChange={e => change({ [key]: Number(e.target.value) })}>
        {Array.from({ length: count }, (_, i) => <option key={i} value={i + 1}>{labels?.[i] ?? i + 1}</option>)}
      </select>
    </label>;
  }
  return <div className={styles.setup} role="group" aria-label={name + ' ' + t('调校', 'tuning')}>
    <div className={styles.setupHeader}>
      <SampleName name={name} />
      {hw.mm != null && <span>{hw.mm} mm</span>}
      {hw.grams != null && <span>{hw.grams} g</span>}
      {hw.magnets != null && <span>{hw.magnets} {t('颗磁铁', 'magnets')}</span>}
      {onApply && <button data-hardware-control type="button" className={styles.apply} onClick={() => onApply(choice)}
        aria-label={apply + ' ' + name}>{apply}</button>}
    </div>
    <div className={styles.knobs}>
      {stops('travel', t('轴距', 'Travel'), hw.travel, c.travel, travel)}
      {stops('tension', nuts ? t('弹力螺母', 'Elasticity nut') : springs ? t('弹簧组', 'Spring set')
        : t('弹力', 'Tension'), hw.tension, c.tension, tension)}
      {stops('magnet', id === 'clock-estar' ? t('磁铁数 中齿 / 边齿', 'Magnets, center / edge')
        : rods ? t('角轴磁力', 'Corner magnets') : c.edge ? t('角磁', 'Corner magnets') : t('磁力', 'Magnets'), hw.magnet, c.magnet, magnetic)}
      {stops('edgeMagnet', rods ? t('棱轴磁力', 'Edge to core') : t('棱磁', 'Edge magnets'), hw.edge, c.edge, rods)}
      {stops('capMagnet', cap, hw.cap, c.cap, carriers)}
      {c.screw && <label className={styles.screw}>
        {t('螺丝松紧', 'Screw tension')}
        <input data-hardware-control type="range" min={-8} max={8} value={Math.round(turns * 8)}
          aria-label={name + ' ' + t('螺丝松紧', 'Screw tension')} onChange={e => change({ screw: e.target.valueAsNumber })}/>
        <span>{turns > 0 ? '+' : ''}{turns}{t(' 圈', ' turns')}</span>
      </label>}
      {removable && <BoolToggle label={edge} ariaLabel={name + ' ' + edge}
        value={!!choice.legacy?.repulsion} onChange={repulsion => change({ repulsion })}/>}
      {model === 'super-aolong-ai' && hw.edition === '19th' && <label>
        {t('弹力结构', 'Suspension')}
        <select data-hardware-control value={choice.legacy?.spring ? 'spring' : 'maglev'} aria-label={name + ' ' + t('弹力结构', 'Suspension')}
          onChange={e => change({ spring: e.target.value === 'spring' })}>
          <option value="maglev">{t('磁悬浮', 'MagLev')}</option>
          <option value="spring">{t('弹簧', 'Spring')}</option>
        </select>
      </label>}
    </div>
  </div>;
}
