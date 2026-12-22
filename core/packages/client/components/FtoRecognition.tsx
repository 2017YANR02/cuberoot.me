'use client';

import MoreToggle from '@/components/MoreToggle';
import { useMemo, useState } from 'react';
import type { AlgCase } from '@cuberoot/shared/alg-types';
import { useT } from '@/hooks/useT';
import Link from '@/components/AppLink';
import { recognitionCode, recognitionKey, shapeIndex } from '@/lib/fto-recognition';
import { CaseThumb } from './CaseThumb';

export function FtoRecognition({ set, cases, hrefFor }: {
  set: string;
  cases: AlgCase[];
  hrefFor: (c: AlgCase) => string;
}) {
  const t = useT();
  const [shape, select] = useState('T');
  const choices = useMemo(() => shapeIndex(set, cases), [set, cases]);
  const selected = choices.find(c => c.letter === shape);
  if (choices.length !== 12) return null;
  return <details className="fto-recognition">
    <MoreToggle as="summary">{set === '1lp' ? t('对照 12 种黄色形状', 'Compare all 12 yellow shapes') : t('看图查三位编号', 'Find a case by shape')}</MoreToggle>
    <p>{set === '1lp'
      ? t('按原表编号点图看公式。6c 已经配好，直接进入 TCP。', 'Choose a shape by its sheet number. 6c is already paired and opens TCP.')
      : t('先选黄色形状，再按中心和角的排列找编号。图下的数字对应 1LP 原表。', 'Choose a yellow shape, then match centers and corners. Numbers refer to the 1LP sheet.')}</p>
    <div className="fto-shapes">
      {choices.map(({ letter, number, setup, sticker, items }) => {
        const figure = <>
          <CaseThumb local puzzle="fto" set="1lp" setup={setup} alg="" size={76} sticker={sticker} alt="" />
          <span>{letter} <small>{number}</small></span>
        </>;
        return set === '1lp'
          ? <Link key={letter} href={items.length ? hrefFor(items[0][1]) : '/alg/fto/tcp'} prefetch={false}>{figure}</Link>
          : <button key={letter} type="button" aria-pressed={shape === letter} onClick={() => select(letter)}>{figure}</button>;
      })}
    </div>
    {set === '1l3t' && <>
      <p>{t('中心看 s 已归位、c 顺时针、a 逆时针，或 b 后换、r 右换、l 左换。角看 0 已归位、+ 顺时针、- 逆时针。',
        'Centers use s for solved, c for clockwise, a for anticlockwise, and b, r, l for back, right and left swaps. Corners use 0 for solved, + for clockwise and - for anticlockwise.')}</p>
      {selected && <RecognitionSteps letter={selected.letter} setup={selected.setup} />}
      <div className="fto-shape-matches" aria-live="polite">
        {selected?.items.map(([code, c]) => <Link key={code} href={hrefFor(c)} prefetch={false}>
          {code}<small>{code === 'Os0' ? t('还原图', 'Solved') : t(recognitionCode(code), '')}</small>
        </Link>)}
      </div>
    </>}
  </details>;
}

function RecognitionSteps({ letter, setup }: { letter: string; setup: string }) {
  const t = useT();
  const order = 'QLW'.includes(letter) ? t('左后、顶面', 'back left, then top')
    : letter === 'J' ? t('顶面、右后', 'top, then back right')
    : t('顶面右后、顶面左后', 'top right, then top left');
  const moves = 'OV'.includes(letter)
    ? t('看两个粉色中心。互换就能归位，或只有一个已经归位，记“奇”。其余记“偶”。',
      'Check the two pink centers. If swapping solves them or exactly one is in place, read odd. Otherwise read even.')
    : t(`按${order}的顺序读两个粉色中心。紫蓝、蓝红、红紫记“偶”，其余记“奇”。`,
      `Read the pink centers in order (${order}). Purple–blue, blue–red and red–purple are even. The other orders are odd.`);
  const blue = 'OV'.includes(letter)
    ? t('偶时看蓝色中心。已归位记“无”，在左后记“左”，否则记“右”。奇时把中心已归位的面放前面，记“无”。',
      'If even, read none for blue in front, left for back left, otherwise right. If odd, hold the face with its center solved in front and read none.')
    : 'XY'.includes(letter)
      ? t('先调整顶层，让顶面靠前的中心与前面同色，再按图起手。第二个字固定为“无”。',
        'Align the near center on top with the front color before starting. The second cue is always none.')
      : 'QLWJ'.includes(letter)
        ? t('看蓝色中心。它在顶面记“无”，在左后记“左”，在右后记“右”。',
          'Locate the blue center. Read none on top, left at the back left, or right at the back right.')
        : t('看蓝色中心。顶面左边记“左”，右边记“右”，在前面记“无”。',
          'Find the blue center. Read left or right on top, or none at the front.');
  const corner = 'OQBX'.includes(letter)
    ? t('青色标出的几块全同色记“右”，绿色标出的几块全同色记“左”。',
      'Read right if all cyan marks match, or left if all green marks match.')
    : 'JZ'.includes(letter)
      ? t('看右侧两对青色位置。后面一对连色记“右”，前面一对连色记“左”。',
        'On the right, read right for a match at the back, left for a match at the front.')
      : 'LS'.includes(letter)
        ? t('看左侧两对青色位置。前面一对连色记“右”，后面一对连色记“左”。',
          'On the left, read right for a match at the front, left for a match at the back.')
        : t('看两侧的青色位置，哪边连色就记哪边。', 'Read the side where the two cyan positions match.');
  return <div className="fto-recognition-steps">
    <figure>
      <span role="img" aria-label={t(`${letter} 形的中心和角块观察位置`, `Recognition points for ${letter}`)}
        dangerouslySetInnerHTML={{ __html: recognitionKey(letter, setup) }} />
      <figcaption>{t(`${letter} 形观察点`, `Shape ${letter}`)}</figcaption>
    </figure>
    <ol>
      <li>{moves}</li>
      <li>{blue}</li>
      <li>{corner}{t('都不符合记“无”。', ' Otherwise read none.')}</li>
    </ol>
  </div>;
}
