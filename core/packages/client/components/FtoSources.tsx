'use client';

import MoreToggle from '@/components/MoreToggle';
import type { AlgCase, AlgEntry } from '@cuberoot/shared/alg-types';
import { tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import Link from '@/components/AppLink';
import { FtoChecker } from './FtoChecker';
import { ftoShapes } from '@/lib/fto-recognition';
import { FtoRecognition } from './FtoRecognition';
import './fto-sources.css';

export const speedCourse = '/tutorial/fto-beginner?step=speed';
const sheet = 'https://docs.google.com/spreadsheets/d/1fosNtKbazyJh26mVYaycISShVBbeMT4XltyRSFSxMtk/edit?usp=sharing';
const low = 'https://www.lowcubes.com/fto';
const guide = 'https://zwegner.github.io/cubing/fto/';
const families = Object.fromEntries(ftoShapes.map(([letter, number]) => [number, letter]));

export function ftoGroupTitle(set: string, subgroup: string) {
  const family = /^OLP (\w+): (Even|Odd)$/.exec(subgroup);
  if (set === '1l3t' && family) {
    const prefix = families[family[1]];
    return prefix + ' ' + (family[2] === 'Even' ? tr({ zh: '偶', en: 'Even' }) : tr({ zh: '奇', en: 'Odd' }));
  }
  if (set === '1lp') {
    const n = Number(subgroup.split(' ').at(-1));
    return n === 0 ? tr({ zh: '顶层不缺黄色中心块', en: 'All yellow centers on top' })
      : tr({ zh: `顶层缺 ${n} 个黄色中心块`, en: `${n} yellow center${n > 1 ? 's' : ''} missing` });
  }
  if (set === 'lbt') {
    return ({
      Basic: tr({ zh: '优先练习', en: 'Learn first' }),
      Advanced: tr({ zh: '进阶', en: 'Advanced' }),
      Rare: tr({ zh: '少见情况', en: 'Rare cases' }),
      COLBT: tr({ zh: 'COLBT 兼顾顶角朝向', en: 'COLBT with oriented top corners' }),
    } as Record<string, string>)[subgroup] ?? subgroup;
  }
  return subgroup;
}

export function FtoGuide({ set, cases, hrefFor }: {
  set: string; cases?: AlgCase[]; hrefFor: (c: AlgCase) => string;
}) {
  const t = useT();
  const text = ({
    l2c: t('上图看灰面，下图看绿面。先把两面整理成 4-2，再按外侧棱色选收尾式。',
      'Grey is above green. Make a 4-2 split, then match the outer edge colors to choose an insert.'),
    lbt: t('黄顶红前。先选一个红块和一个蓝块搭配目标角。深色区域可忽略，灰色是实色。',
      'Hold yellow up and red in front. Choose a red and a blue triangle for the corner. Ignore dark areas. Grey is a face color.'),
    '1lp': t('只看黄色贴片。先数缺几个黄色中心块，到 6c 时直接进入 TCP。',
      'Count the missing yellow centers. Only yellow matters. At 6c, go straight to TCP.'),
    tcp: t('先看连色的奇偶，再找蓝色中心块和两侧连色。比如“偶右右”对应 Tc+。',
      'Read parity, the blue center, then the matching side. Even, right, right gives Tc+.'),
    '1l3t': t('按顶层形状、中心排列、角块排列读三位名称。共 179 个练习情况，另有一张还原参考图。',
      'Read the top shape, center order and corner order. There are 179 cases plus a solved reference.'),
  } as Record<string, string>)[set];
  return text ? <div className="fto-stage-guide"><span>{text}</span>
    <Link href={speedCourse + '&section=' + set} prefetch={false}>{t('看识别示范', 'See recognition demo')}</Link>
    {cases && (set === '1lp' || set === '1l3t') && <FtoRecognition set={set} cases={cases} hrefFor={hrefFor} />}
  </div> : null;
}

function Source({ source }: { source: string }) {
  const t = useT();
  if (source.startsWith('LowCubes/')) {
    const [, set, name] = source.split('/');
    return <a href={low + '/' + set} target="_blank" rel="noreferrer">LowCubes / Raul Low ({set.toUpperCase()} {name})</a>;
  }
  const [title, page] = source.split('#');
  return <>{title}{page && t(` 第 ${page} 页`, ` p. ${page}`)}</>;
}

function Credits({ entries }: { entries: AlgEntry[] }) {
  const t = useT();
  return <ol className="fto-credits">
    {entries.map(({ alg, ftoSources }) => ftoSources?.length ? <li key={alg}>
      <code>{alg}</code>
      <details>
        <MoreToggle as="summary">{t('原式与出处', 'Originals and credits')} ({ftoSources.length})</MoreToggle>
        {ftoSources.map(({ source, raw, prefix, suffix }, i) => <div key={i} className="fto-original">
          <span><Source source={source} /></span>
          <span>{source.startsWith('LowCubes/') ? 'EIF' : 'CIF'} <code>{raw}</code>
            {prefix && t(`，起手补 ${prefix} (EIF)`, `, add ${prefix} first (EIF)`)}
            {suffix && t(`，收尾补 ${suffix} (EIF)`, `, finish with ${suffix} (EIF)`)}
          </span>
        </div>)}
      </details>
    </li> : null)}
  </ol>;
}

export function FtoSources({ set, item, selectedAlg }: { set?: string; item?: AlgCase; selectedAlg?: string }) {
  const t = useT();
  const details = item?.algs.flat().filter(entry => entry.ftoSources?.length);
  const l3t = set === 'tcp' || set === '1l3t';
  const general = !set;
  return <footer className={'fto-sources' + (item ? ' is-case' : '')}>
    {set && item && !!item.algs[0]?.length && (
      <FtoChecker key={set + '/' + item.name} set={set} item={item} initial={selectedAlg || item.algs[0][0].alg} />
    )}
    <h2>{t('来源与整理说明', 'Sources and editorial notes')}</h2>
    {(general || set === 'l2c') && <p>{t('后二中心取自《FTO后二中心公式》第 1 至 6 页。第 1 页的四式用于收尾，其余用于转换。',
      'L2C uses FTO后二中心公式.pdf, pp. 1–6. The first four inserts finish the centers. The others prepare them.')}</p>}
    {(general || set === 'lbt') && <p>{t(
      '第三角根据选手实战讲解、《FTO-LBT-2026-beta4》和《FTO-COLBT》整理。原表感谢 @2018LIUZ10 和 @2017SUNN02。LBT 表中橙底和第 4 页的情况建议另选组合，未列入练习。LBT-01 至 LBT-03 各略去一条结果相同、步数更多的做法。LBT-70 第二式、CO-11、CO-12 未通过图式校验。蓝前栏先按 CIF 转 Uo\'，对应本站的 Fo\'。',
      "Based on the player's walkthrough, FTO-LBT-2026-beta4 and FTO-COLBT. The sheet credits @2018LIUZ10 and @2017SUNN02. For orange cells and page 4 of LBT, try another pairing. For LBT-01 through LBT-03 we omitted one longer way to reach the same state per case. LBT-70 option 2, CO-11 and CO-12 failed the diagram check. Blue-front columns start with CIF Uo' (EIF Fo').",
    )} <a href={guide + 'lbt-algs.html'} target="_blank" rel="noreferrer">{t('Zach Wegner 的 LBT 分类', 'Zach Wegner’s LBT classification')}</a></p>}
    {(general || set === '1lp') && <p>{t(
      '一步配对取自《一图流速通FTO-1LP-4.0》。6c 是目标状态，省去空公式。',
      'Pairing follows 一图流速通FTO-1LP-4.0. Case 6c is the target and needs no moves.',
    )}</p>}
    {(general || l3t) && <>
      <p>{t("TCP 取自《一图流速通FTO-TCP-5.0》和 Hakuken's TCP。观察法由 @2017SUNN02 提供。PDF 的 Tb+ 重用了 Ts+ 的图，按独立状态重绘。Tb-、Tr0 和 Tl+ 各剔除一条未通过的备选。",
        "TCP uses 一图流速通FTO-TCP-5.0 and Hakuken's TCP, with recognition by @2017SUNN02. The PDF repeats Ts+ for Tb+. We redrew Tb+ from its state and excluded one mismatched option each for Tb-, Tr0 and Tl+.")}
        {' '}<a href="https://docs.google.com/document/d/16KaLlxaUujgYbCgs-QNCbJbA1Tgc23VsbgMrOhl8gig/edit" target="_blank" rel="noreferrer">{t('Edd Dibley 的 TCP 分类', 'Edd Dibley’s TCP reference')}</a></p>
      <p>{t('1L3T 按《FTO-1L3T-命名系统介绍》命名，配图依据 L3T 2.8。公式合并 2.8、2026 beta6.2 与本站旧库，早期版本用来核对。T 组与 TCP 共用。Zc-、Zs+、Jl0 各有一条备选与图不符，已剔除。另略去原表需补起手的旧式和同题多出至少三步的备选，转体不计步。',
        '1L3T uses FTO-1L3T-命名系统介绍 for names and L3T 2.8 for individual diagrams. Methods combine 2.8, 2026 beta6.2 and the existing library. T is shared with TCP. Earlier editions were checked for comparison. One option each for Zc-, Zs+ and Jl0 failed the diagram check. We omitted printed methods needing unmarked setup moves and options at least three moves longer than the shortest, excluding rotations.')}
        {' '}<a href={sheet} target="_blank" rel="noreferrer">{t('beta6.2 引用的公式表', 'Spreadsheet cited in beta6.2')}</a>
        {' / '}<a href={guide + '1l3t.html'} target="_blank" rel="noreferrer">{t('1L3T 分类参考', '1L3T reference')}</a></p>
    </>}
    {(general || l3t || set === 'lbt' || set === 'l2c' || set === '1lp') && <p>{t('记号转换依据《一图流速通FTO-符号体系2.0》。原表以 CIF 起手，本站按 EIF 播放。', 'Notation follows 一图流速通FTO-符号体系2.0. The sheets start in CIF and the player uses EIF.')}
      {' '}<Link href="/alg/fto/notation" prefetch={false}>{t('记号对照', 'Notation guide')}</Link></p>}
    {(general || l3t || ['pf', 'tl', 'lt'].includes(set ?? '')) && <p>{t('本站原公式库来自 ', 'Existing collection by ')}
      <a href={set ? low + '/' + set : low} target="_blank" rel="noreferrer">LowCubes / Raul Low</a></p>}
    {!!details?.length && <Credits entries={details} />}
  </footer>;
}
