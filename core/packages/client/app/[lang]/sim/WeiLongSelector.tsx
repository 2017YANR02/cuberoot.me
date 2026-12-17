import { WEILONG_VERSIONS, weiLongVersion, type WeiLongId } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { useT } from '@/hooks/useT';

export default function WeiLongSelector({ value, onChange }: {
  value?: WeiLongId;
  onChange: (id: WeiLongId) => void;
}) {
  const t = useT();
  const v = weiLongVersion(value);
  const names: Record<WeiLongId, string> = {
    '20m': t('20 磁球轴磁悬浮魔衣版', '20-magnet MagLev UV'),
    '8m': t('8 磁球轴弹簧魔衣版', '8-magnet spring UV'),
    magnetic: t('磁力版', 'Magnetic'),
    'magnetic-uv': t('磁力魔衣版', 'Magnetic UV'),
    '18th': t('18 周年纪念版', '18th Anniversary'),
    'transparent-blue': t('奇乐 透蓝磁力锋速版', 'QiLe Clear Blue'),
    sapphire: t('SX 蓝曜限定版', 'SX Sapphire Blue'),
    'ferrocore-v2': t('Ferrocore V2 磨砂版', 'Ferrocore V2 Frosted'),
    'ferrocore-v2-uv': t('Ferrocore V2 魔衣版', 'Ferrocore V2 UV'),
    se: t('SE 20 磁磁悬浮魔衣版', 'SE 20-magnet MagLev UV'),
    'se-magnetic': t('SE 磁力版', 'SE Magnetic'),
    'se-cf': t('SE CF 20 磁磁悬浮魔衣版', 'SE CF 20-magnet MagLev UV'),
    'se-cf-magnetic': t('SE CF 磁力版', 'SE CF Magnetic'),
    'se-cf-magnetic-uv': t('SE CF 磁力魔衣版', 'SE CF Magnetic UV'),
    'picube-8m': t('PiCube 8 磁弹簧版', 'PiCube 8-magnet spring'),
    'picube-8m-repel': t('PiCube 8 磁弹簧棱斥版', 'PiCube 8-magnet spring with repulsion'),
    'picube-8m-maglev': t('PiCube 8 磁磁悬浮版', 'PiCube 8-magnet MagLev'),
    'picube-8m-maglev-repel': t('PiCube 8 磁磁悬浮棱斥版', 'PiCube 8-magnet MagLev with repulsion'),
    'picube-20m': t('PiCube 20 磁弹簧棱斥版', 'PiCube 20-magnet spring with repulsion'),
    'picube-20m-maglev': t('PiCube 20 磁磁悬浮棱斥版', 'PiCube 20-magnet MagLev with repulsion'),
    ai: t('威龙 V11 AI', 'WeiLong V11 AI'),
    'ai-18th': t('AI 18 周年纪念版', 'AI 18th Anniversary'),
    'ai-guided': t('AI 指示复原版', 'AI Guided Edition'),
  };
  const groups = [t('常规版', 'Standard'), t('特别版', 'Special editions'), 'SE', 'PiCube', t('智能魔方', 'Smart cubes')];
  const group = (item: typeof v) => item.ai ? 4 : item.picube ? 3 : item.se ? 2
    : item.anniversary || item.color === 'blue' || item.ferrocore ? 1 : 0;
  return <div className="sim-ges-row">
    <label>{t('版本', 'Edition')}
      <select className="sim-puzzle-select" value={v.id}
        onChange={event => onChange(weiLongVersion(event.target.value).id)}>
        {groups.map((label, i) => <optgroup key={label} label={label}>
          {WEILONG_VERSIONS.filter(item => group(item) === i).map(item =>
            <option key={item.id} value={item.id}>{names[item.id]}</option>)}
        </optgroup>)}
      </select>
    </label>
    <small>
      {v.ferrocore && t('螺丝加固轴，', 'Screw-reinforced core, ')}
      {v.carbon && t('碳纤维轴，', 'Carbon fiber shaft, ')}
      {v.core === 0 ? t('无轴磁', 'No core magnets')
        : v.core === 8 ? t('8 磁球轴', '8-magnet ball core') : t('20 磁球轴', '20-magnet ball core')}
      {v.edgeRepulsion && t('，带棱斥', ', repelling edge magnets')}
      {v.spring ? t('，弹簧回弹', ', springs') : t('，磁悬浮回弹', ', MagLev')}
    </small>
  </div>;
}
