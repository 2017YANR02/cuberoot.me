'use client';

import { useState } from 'react';
import Link from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import { ScramblePreview2D } from '@/components/ScramblePreview2D';
import { T, tr } from '@/i18n/tr';
import { IVY_63_EXAMPLES, practiceLink } from './_ivy63-data';
import { ivyFinishIndex, printIvyReading } from './_ivy63-recognition';

const faces = {
  U: { zh: '上', en: 'Up' },
  F: { zh: '前', en: 'Front' },
  R: { zh: '右', en: 'Right' },
  B: { zh: '后', en: 'Back' },
  L: { zh: '左', en: 'Left' },
};

const fields = [
  { label: { zh: '左上角朝向', en: 'Left top sticker' }, choices: 'UFL' },
  { label: { zh: '右上角朝向', en: 'Right top sticker' }, choices: 'UBR' },
  { label: { zh: '顶面中心去', en: 'Top center goes to' }, choices: 'UFRBL' },
  { label: { zh: '前面中心去', en: 'Front center goes to' }, choices: 'UFRBL' },
  { label: { zh: '右面中心去', en: 'Right center goes to' }, choices: 'UFRBL' },
];

export default function IvyFinishFinder() {
  const [reading, setReading] = useState(IVY_63_EXAMPLES[1].reading);
  const match = ivyFinishIndex().get(reading)!;
  const label = printIvyReading(reading);
  const preset = IVY_63_EXAMPLES.find(example => example.reading === reading);
  function select(index: number, face: string) {
    const next = [...reading];
    // Keep previously chosen centers. A later field may hold the new target.
    const other = index >= 2 ? next.indexOf(face, index + 1) : -1;
    if (other !== -1) next[other] = next[index];
    next[index] = face;
    setReading(next.join(''));
  }

  return <section id="ivy63-lookup">
    <h3><T zh="查自己的双轴收尾" en="Look up your two-axis finish" /></h3>
    <p><T
      zh="把拼好的面放在下面，两个可转的上角放在左前和右后。先选两片顶色的朝向，再依次选三个中心的目标面。若目标重复，后面的选项会自动调换。用展开图核对后，点公式到模拟器跟练。"
      en="Put the solved face down and the turning upper corners at front left and back right. Choose the two top sticker directions, then the three centers' destinations in order. Later selections swap to prevent duplicates. Check the net and select a solution to practise."
    /></p>
    <label className="ivy-3y-select-label">
      <span><T zh="载入复盘" en="Load a replay" /></span>
      <select data-ivy-select className="ivy-3y-case-select" value={preset?.reading ?? ''} onChange={event => setReading(event.target.value)}>
        <option disabled value="">{tr({ zh: '自选状态', en: 'Custom state' })}</option>
        {IVY_63_EXAMPLES.map(({ reading }, i) => <option key={reading} value={reading}>
          {tr({ zh: `第 ${i + 1} 例`, en: `Solve ${i + 1}` })} {printIvyReading(reading)}
        </option>)}
      </select>
    </label>
    <div className="ivy-3y-case-layout">
      <div className="ivy-3y-case-diagram">
        <div role="img" aria-label={tr({ zh: `做底后展开图 ${label}`, en: `Net after the opening ${label}` })}>
          <ScramblePreview2D event="ivy" scramble={match.setup} size={128} />
        </div>
        <p><T zh="本站配色为白顶、绿前、红右。展开图中间一排从左到右为左、前、右、后。" en="Site colors are white up, green front and red right. The middle row shows left, front, right and back." /></p>
      </div>
      <div className="ivy-3y-case-copy ivy-63-choices">
        {fields.map(({ label, choices }, i) => <label key={label.en} className="ivy-3y-select-label">
          <span>{tr(label)}</span>
          <select data-ivy-select className="ivy-3y-case-select" value={reading[i]} onChange={event => select(i, event.target.value)}>
            {[...choices].filter(face => i < 2 || !reading.slice(2, i).includes(face)).map(face =>
              <option key={face} value={face}>{face} {tr(faces[face as keyof typeof faces])}</option>)}
          </select>
        </label>)}
      </div>
    </div>
    <div aria-live="polite" className="ivy-63-result">
      <h4><code>{label}</code>{' '}{match.depth
        ? tr({ zh: `保底最短 ${match.depth} 步`, en: `${match.depth} ${match.depth === 1 ? 'turn' : 'turns'} with the base fixed` })
        : tr({ zh: '六面已复原', en: 'Already solved' })}</h4>
      {match.depth > 0 && <Link href={practiceLink(match.setup, match.solutions[0])} className="tutorial-sim-link" prefetch={false}>
        <code>{match.solutions[0]}</code>{' '}<T zh="去练习" en="Practise" />
      </Link>}
    </div>
    {match.solutions.length > 1 && <details key={reading} className="ivy-3y-details">
      <MoreToggle as="summary"><T zh="其他等长解" en="Other shortest finishes" /></MoreToggle>
      {match.solutions.slice(1).map(alg => <p key={alg}>
        <Link href={practiceLink(match.setup, alg)} prefetch={false}><code>{alg}</code></Link>
      </p>)}
    </details>}
    <details className="ivy-3y-details">
      <MoreToggle as="summary"><T zh="为什么能查到全部 540 种？" en="Why do these observations cover all 540 cases?" /></MoreToggle>
      <p><T
        zh="每个上角有三种朝向。底面固定后，顶、前、右三个中心分别有 5、4、3 种选择。后、左只剩两种排法，每次转动都让三个中心轮换，保持偶排列，因此两种里只有一种可达。合起来是 3 × 3 × 5 × 4 × 3 = 540 种，含复原态。"
        en="Each upper corner has three orientations. The visible centers have five, four and three choices. The two hidden centers have only one possible order because every turn is an even permutation of centers. This gives 3 × 3 × 5 × 4 × 3 = 540 states including solved."
      /></p>
      <p><T
        zh="本站从复原态出发，只用 L、L'、R、R'，按步数从少到多检查。540 种都能到达，最远 10 步。第一次到达时的路径倒过来就是保底最短解。开放其他转轴后可能更短。这个数字只描述固定底面的练习范围。"
        en="CubeRoot searches outward from solved using L, L', R and R' in increasing move count. All 540 states are reachable within ten turns. Reversing a first path gives a shortest base-preserving finish. Using other axes can save moves."
      /></p>
    </details>
  </section>;
}
