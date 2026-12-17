'use client';

import { ArrowUpRight, PackageOpen } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { coats, constructionName } from '@/lib/wca-hardware/appearance';
import { gan16Booklet, gan16Checked, gan16Manual, gan16Profile } from '@/lib/wca-hardware/gan16Profile';
import { retailBox } from '@/lib/wca-hardware/kits';
import { boxContents } from '@/lib/wca-hardware/kits/contents';
import type { BoxSpec } from '@/lib/wca-hardware/kits/types';
import { MaterialColors } from '@/lib/wca-hardware/MaterialColors';
import type { FactoryControls } from '../factorySelection';
import { tuningLabels } from '../factoryLabels';
import styles from './productProfile.module.css';

// GAN's layer diagram counts positioning magnets separately from suspension rings.
const innerMagnets = 28;
const outerMagnets = 48;

function Reference({ href, children }: { href: string; children: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">
    {children}<ArrowUpRight size={13} aria-hidden />
  </a>;
}

type Props = { stock: FactoryControls; inspect: () => void };

export default function ProductProfile(props: Props) {
  const spec = retailBox(props.stock.selected);
  return spec ? <RetailProfile {...props} spec={spec}/> : <Gan16Profile {...props}/>;
}

function Gan16Profile({ stock, inspect }: Props) {
  const t = useT();
  const profile = gan16Profile(stock.selected);
  if (!profile) return null;

  const { edition, hardware, product } = stock.selected;
  const { alignment, magnets, suspensionMagnets: rings } = edition;
  const surface = edition.surface ?? product.surface;
  const { travel, tension, magnet } = hardware.controls;
  const { alignmentMin, weightSource, seller } = profile;
  const components = [
    [t('角块、棱脚与球轴', 'Corners, edge feet and core'), innerMagnets],
    [t('中心块与棱脚', 'Centers and edge feet'), magnets && magnets - innerMagnets - outerMagnets],
    [t('角块与棱块', 'Corners and edges'), outerMagnets],
    [t('悬浮磁环', 'MagLev rings'), rings],
  ] as const;

  return <article className={styles.profile}>
    <p className={styles.intro}>{t(...profile.overview)}</p>
    <dl className={styles.stats}>
      <div>
        <dt>{t('边长', 'Size')}</dt>
        <dd>{edition.mm} <small>mm</small></dd>
      </div>
      <div>
        <dt>{weightSource ? <Reference href={weightSource.url}>{t(...weightSource.name)}</Reference> : t('标称重量', 'Rated weight')}</dt>
        <dd>{edition.grams} <small>g</small></dd>
      </div>
      {alignment && <div>
        <dt><Reference href={alignmentMin ? gan16Booklet + '#page=12' : alignment.source}>
          {alignment.basis === 'manufacturer' ? t('原厂归位角', 'Alignment by GAN') : t('商家标注归位角', 'Retailer alignment')}
        </Reference></dt>
        <dd>{alignmentMin && <>{alignmentMin}°–</>}{alignment.degrees}°</dd>
      </div>}
      {magnets && rings && <div>
        <dt>{t('出厂磁铁总数', 'Magnets as shipped')}</dt>
        <dd>{magnets + rings}</dd>
      </div>}
    </dl>

    <div className={styles.sections}>
      <section>
        <h3>{t('磁铁布局', 'Magnet layout')}</h3>
        <dl className={styles.rows}>
          {components.map(([label, count]) => <div key={label}>
            <dt>{label}</dt>
            <dd>
              <span className={styles.bar} aria-hidden><span style={{ width: `${(count ?? 0) / outerMagnets * 100}%` }} /></span>
              {count}
            </dd>
          </div>)}
        </dl>
        {magnets && rings && <p className={styles.note}>
          {t(`含 ${magnets} 颗定位磁铁和 ${rings} 枚磁环。`, `${magnets} positioning magnets and ${rings} suspension rings.`)}
          {hardware.magnets != null && hardware.magnets !== magnets &&
            t(`当前已拆下棱脚斥力棒，剩余 ${hardware.magnets + rings} 枚。`, ` With the repulsion rods removed, ${hardware.magnets + rings} remain.`)}
        </p>}
      </section>
      <section>
        <h3>{t('随盒配件', 'In the box')}</h3>
        <p>{t(...profile.contents)}</p>
        <div className={styles.packing}>
          <button data-hardware-control type="button" onClick={inspect}><PackageOpen size={16} aria-hidden />
            {t('逐件查看', 'Inspect all items')}
          </button>
          <Reference href={profile.packingSource}>{profile.packingSource === profile.maker
            ? t('官方介绍与包装', 'GAN product page and packaging')
            : t('查看包装资料', 'See package contents')}</Reference>
        </div>
      </section>
      <section>
        <h3>{t('原厂调校', 'Factory adjustments')}</h3>
        {travel && tension && magnet && <p>
          {t(`GES Pro+ 内圈调轴距，共 ${travel} 档。外圈调弹力，共 ${tension} 档。搭配 ${magnet} 种强度的角磁棒，可组合出 ${travel * tension * magnet} 种设置。`,
            `GES Pro+ has ${travel} center travel settings on the inner ring and ${tension} compression settings on the outer ring. With ${magnet} corner magnet strengths, that gives ${travel * tension * magnet} combinations.`)}
        </p>}
        <p className={styles.note}>{t('轴距、弹力和润滑都会影响实际归位角。', 'Travel, compression and lubrication affect the actual alignment angle.')}</p>
      </section>
      <Finish surface={surface}/>
    </div>
    <footer className={styles.sources}>
      <div>
        <span>{seller}{t(' 页面标价 ', ' list price ')}US${profile.usd.toFixed(2)}</span>
        <span>{t('记录于 ', 'Checked ')}<time dateTime={gan16Checked}>{gan16Checked}</time></span>
        <Reference href={profile.listing}>{t('TheCubicle 收录于 ', 'Added to TheCubicle on ') + profile.listed}</Reference>
      </div>
      <div>
        {profile.packingSource !== profile.maker && <Reference href={profile.maker}>{t('官方介绍', 'GAN product page')}</Reference>}
        <Reference href={gan16Manual}>{t('调校说明书', 'Tuning manual')}</Reference>
        <Reference href={gan16Booklet + '#page=3'}>{t('磁路图解', 'Magnet diagrams')}</Reference>
        <AppLink href={stock.archiveHref} prefetch={false} target="_blank" rel="noopener noreferrer">
          {t('魔方发展史', 'Cube history')}<ArrowUpRight size={13} aria-hidden />
        </AppLink>
      </div>
    </footer>
  </article>;
}

function Finish({ surface }: { surface: FactoryControls['selected']['edition']['surface'] }) {
  const t = useT();
  if (!surface) return null;
  return <section>
    <h3>{t('出厂外观', 'Factory finish')}</h3>
    <div className={styles.materials}>
      <span>{tr(constructionName(surface))}</span>
      {surface.coat && <span>{tr(coats[surface.coat])}</span>}
      <MaterialColors surface={surface} />
    </div>
    <p className={styles.note}>{t('色样根据实物图估算。', 'Color samples are estimates from product photos.')}</p>
  </section>;
}

function RetailProfile({ stock, inspect, spec }: Props & { spec: BoxSpec }) {
  const t = useT();
  const { product, edition, hardware } = stock.selected;
  const { contents, basis, packingSource } = boxContents(spec);
  const surface = edition.surface ?? product.surface;
  const c = hardware.controls;
  const settings: [string, number | undefined][] = [
    [t('轴距', 'Travel'), c.travel], [t('弹力', 'Compression'), c.tension], [t('磁力', 'Magnets'), c.magnet],
    [t('棱磁', 'Edge magnets'), c.edge], [tuningLabels(t, stock.selected).cap, c.cap],
  ];
  const alignment = edition.alignment ?? product.alignment;
  const source = edition.source ?? product.sources[0];
  const further = [...new Set([surface?.source, ...spec.sources, ...product.sources.filter(u => u.includes('patents.google.com'))])]
    .filter((u): u is string => !!u && u !== packingSource && u !== source && u !== spec.manual);
  return <article className={styles.profile}>
    <p className={styles.intro}>{t(...product.info)}</p>
    {edition.note && <p className={styles.note}>{t(...edition.note)}</p>}
    <dl className={styles.stats}>
      {edition.mm != null && <div><dt>{t('尺寸', 'Size')}</dt><dd>{edition.mm} <small>mm</small></dd></div>}
      {edition.grams != null && <div><dt>{t('标称重量', 'Rated weight')}</dt><dd>{edition.grams} <small>g</small></dd></div>}
      {edition.magnets != null && <div><dt>{t('定位磁铁', 'Positioning magnets')}</dt><dd>{edition.magnets}</dd></div>}
      {edition.suspensionMagnets != null && <div><dt>{t('悬浮磁环', 'Suspension rings')}</dt><dd>{edition.suspensionMagnets}</dd></div>}
      {alignment && <div>
        <dt><Reference href={alignment.source}>{alignment.basis === 'manufacturer' ? t('原厂归位角', 'Rated alignment')
          : alignment.basis === 'retailer' ? t('商家标注归位角', 'Retailer alignment') : t('评测归位角', 'Reviewed alignment')}</Reference></dt>
        <dd>{alignment.degrees}°</dd>
      </div>}
    </dl>
    <div className={styles.sections}>
      <section>
        <h3>{t('包装与随附件', 'In the box')}</h3>
        <p>{t(...contents)}</p>
        <p className={styles.note}>{t(...basis)}</p>
        {!!spec.mm && <p className={styles.note}>{t('包装尺寸 ', 'Package size ')}{spec.mm.join(' × ')} mm</p>}
        <div className={styles.packing}>
          <button data-hardware-control type="button" onClick={inspect}><PackageOpen size={16} aria-hidden />{t('逐件查看', 'Inspect all items')}</button>
          <Reference href={packingSource}>{t('包装资料', 'Package reference')}</Reference>
        </div>
      </section>
      <section>
        <h3>{t('开箱说明', 'Unboxing notes')}</h3>
        {spec.note && <p>{t(...spec.note)}</p>}
        <p className={styles.note}>{t('未公开的尺寸、摆放和开合路径按实物图估算。', 'Unpublished dimensions, placement and opening motion are estimated from product photos.')}</p>
        {spec.manual && <Reference href={spec.manual}>{t('查看说明书', 'View manual')}</Reference>}
      </section>
      {(c.screw || settings.some(([, n]) => n)) && <section>
        <h3>{t('原厂调校', 'Factory adjustments')}</h3>
        <dl className={styles.rows}>
          {settings.map(([label, n]) => n ? <div key={label}><dt>{label}</dt>
            <dd>{n} {t('档', 'settings')}</dd></div> : null)}
          {c.screw && <div><dt>{t('螺丝', 'Screw')}</dt><dd>{t('连续调节', 'Continuous')}</dd></div>}
        </dl>
      </section>}
      <Finish surface={surface}/>
    </div>
    <footer className={styles.sources}>
      <div>
        {source && <Reference href={source}>{t('型号资料', 'Product reference')}</Reference>}
        <AppLink href={stock.archiveHref} prefetch={false} target="_blank" rel="noopener noreferrer">
          {t('魔方发展史', 'Cube history')}<ArrowUpRight size={13} aria-hidden />
        </AppLink>
        {further.map((url, i) => <Reference href={url} key={url}>{url.includes('patents.google.com')
          ? t('相关专利 ', 'Related patent ') + url.split('/')[4]
          : t('补充资料 ', 'Reference ') + (i + 1)}</Reference>)}
      </div>
    </footer>
  </article>;
}
