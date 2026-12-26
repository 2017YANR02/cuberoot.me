'use client';

import Link from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import PageHeading from '@/components/PageHeading';
import { useT } from '@/hooks/useT';
import { ESQ_DEFAULTS, MCC_DEFAULTS } from '@/lib/mcc';
import { POCKET_COSTS } from '@/lib/pocket-cost';
import '@/components/report-page.css';

const n2 = (n: number) => String(Math.round(n * 100) / 100);

export default function MccAboutPage() {
  const t = useT();
  const p = MCC_DEFAULTS;
  const e = ESQ_DEFAULTS;
  const c = POCKET_COSTS;

  const mccRows = [
    { move: "R R' L L'", expr: 'w', val: n2(p.wristMult), zh: '手腕转', en: 'Wrist turn' },
    { move: 'R2 L2', expr: 'h × w', val: n2(p.double * p.wristMult), zh: '手腕 180°', en: 'Wrist half turn' },
    { move: "U U'", expr: '1', val: '1', zh: '食指拨（本手）', en: 'Index flick' },
    { move: "U U'", expr: 'p ~ 1.15p', val: `${n2(p.pushMult)} ~ ${n2(1.15 * p.pushMult)}`, zh: '另一手推', en: 'Pushed by other hand' },
    { move: 'U2', expr: 'h', val: n2(p.double), zh: '双指 180°', en: 'Two-finger half turn' },
    { move: "D D'", expr: 'r', val: n2(p.ringMult), zh: '无名指拨', en: 'Ring-finger flick' },
    { move: "D D'", expr: 'r × p', val: n2(p.ringMult * p.pushMult), zh: '无名指推', en: 'Ring-finger push' },
    { move: 'D2', expr: 'h × r', val: n2(p.double * p.ringMult), zh: '无名指 180°', en: 'Ring-finger half turn' },
    { move: "F F' B B'", expr: '1 ~ r', val: `1 ~ ${n2(p.ringMult)}`, zh: '食指 / 无名指拨', en: 'Index / ring flick' },
    { move: 'F2 B2', expr: 'h ~ h × r', val: `${n2(p.double)} ~ ${n2(p.double * p.ringMult)}`, zh: '180°', en: 'Half turn' },
    { move: "M'", expr: '1', val: '1', zh: '食指拨', en: 'Index flick' },
    { move: 'M', expr: 'p', val: n2(p.pushMult), zh: '拇指推', en: 'Thumb push' },
    { move: 'M2', expr: 'h', val: n2(p.double), zh: '180°', en: 'Half turn' },
    { move: "S S' E E'", expr: 's ~ s × p', val: `${n2(p.sesliceMult)} ~ ${n2(p.sesliceMult * p.pushMult)}`, zh: '中层拨 / 推', en: 'Slice flick / push' },
    { move: 'S2 E2', expr: 's × h', val: n2(p.sesliceMult * p.double), zh: '中层 180°', en: 'Slice half turn' },
    { move: "x x' x2", expr: '0', val: '0', zh: '只改握持，不计时', en: 'Free (shifts grip only)' },
    { move: "y y' z z'", expr: 'rot', val: n2(p.rotation), zh: '转体', en: 'Rotation' },
    { move: 'y2 z2', expr: 'rot × h', val: n2(p.rotation * p.double), zh: '转体 180°', en: '180° rotation' },
  ];

  const pocketRows = [
    { move: "R R'", cost: String(c.R), zh: '拇指自然拨，握位平移', en: 'Natural thumb flick, grip shifts' },
    { move: 'R2', cost: String(c.R2), zh: '半转', en: 'Half turn' },
    { move: "U'", cost: String(c.U3), zh: '食指拨，不换手', en: 'Index flick, no regrip' },
    { move: 'U', cost: `${c.U} ~ ${c.regrip + c.U}`, zh: '需拇指在前；握位不对先换手', en: 'Needs thumb-on-front; regrip if not' },
    { move: 'U2', cost: String(c.U2), zh: '半转', en: 'Half turn' },
    { move: "F'", cost: String(c.F3), zh: 'F 层较慢', en: 'F face is slower' },
    { move: 'F', cost: `${c.F} ~ ${c.regrip + c.F}`, zh: '强制拇指到底；握位不对先换手', en: 'Forces thumb-to-bottom; regrip if not' },
    { move: 'F2', cost: String(c.F2), zh: '二阶最碍手的一步', en: 'Most expensive move on 2x2' },
  ];

  return (
    <main className="report-page">
      <header className="report-header">
        <PageHeading backHref="/scramble/mcc">{t('MCC 计分说明', 'MCC Scoring Guide')}</PageHeading>
        <p>
          {t(
            '用量化分数评估一条公式的手速潜力：三阶支持 MCC 执行模拟与增强 SQTM，二阶采用 WCA 官方 TNoodle 的握位代价模型。数值越低越顺手。',
            'Score how fast an algorithm can be executed: 3x3 supports MCC execution simulation and Enhanced SQTM; 2x2 uses WCA TNoodle\'s thumb-grip cost model. Lower is faster.',
          )}
        </p>
        <div className="report-links">
          <Link href="/scramble/mcc">{t('返回 MCC', 'Back to MCC')} →</Link>
        </div>
      </header>

      <h2>{t('三种模型怎么选', 'Which model to use')}</h2>
      <div className="report-table-scroll" data-table-scroll>
        <table className="report-table report-models">
          <thead>
            <tr>
              <th scope="col">{t('模型', 'Model')}</th>
              <th scope="col">{t('适用', 'Puzzle')}</th>
              <th scope="col">{t('原理', 'How it scores')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" style={{ whiteSpace: 'nowrap' }}>MCC</th>
              <td style={{ whiteSpace: 'nowrap' }}>{t('三阶', '3x3')}</td>
              <td>
                {t(
                  '模拟最优手法下的每步耗时，加上换手、同指复用等待、失稳和前步阻挡，减去顺手连招折扣。单位约等于 1 次食指拨 U。',
                  'Simulates optimal fingertricks: sums per-move cost plus regrips, overwork wait, instability and blocks, minus trigger discounts. One unit is roughly one index U flick.',
                )}
              </td>
            </tr>
            <tr>
              <th scope="row" style={{ whiteSpace: 'nowrap' }}>{t('增强 SQTM', 'Enhanced SQTM')}</th>
              <td style={{ whiteSpace: 'nowrap' }}>{t('三阶', '3x3')}</td>
              <td>
                {t(
                  '纯粹的加权步数：按「手腕 / 手指」和「90° / 180°」分为四档直接求和，不含换手与复用等情境代价。',
                  'Pure weighted move count: splits moves into four buckets (wrist vs flick, quarter vs half) and sums them with no regrip or fatigue model.',
                )}
              </td>
            </tr>
            <tr>
              <th scope="row" style={{ whiteSpace: 'nowrap' }}>{t('二阶转动代价', '2x2 turn cost')}</th>
              <td style={{ whiteSpace: 'nowrap' }}>{t('二阶', '2x2')}</td>
              <td>
                {t(
                  'WCA 官方打乱程序（TNoodle）的模型：固定 DBL 角，只用 U R F 三面，跟踪右手拇指握位并累加每步耗时与换手惩罚。',
                  'TNoodle\'s official model: fixes the DBL corner (U R F moves only), tracks right-hand thumb grip, and sums per-move cost plus regrip penalties.',
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>{t('理解分数的边界', 'What the score does and does not mean')}</h2>
      <ul className="report-limits">
        <li>
          {t(
            'MCC 给的是「最优手法下的速度潜力」，不反映个人熟练度或临场卡顿风险。',
            'MCC estimates speed potential under optimal fingertricks, not how well you know an alg or how likely you are to lock up.',
          )}
        </li>
        <li>
          {t(
            '三阶宽层须写小写（如 r），不识别 Rw；二阶仅支持 U R F 三面，其余步会标为未知。',
            '3x3 wide turns must be lowercase (r, not Rw); 2x2 only accepts U R F moves and flags anything else as unknown.',
          )}
        </li>
      </ul>

      <details className="report-details">
        <MoreToggle as="summary">{t('三阶 MCC：默认动作代价与附加项', '3x3 MCC: default move costs and penalties')}</MoreToggle>
        <div className="report-detail-body">
          <p>
            {t(
              '计算式：MCC = Σ 动作代价 + Σ 换手 + Σ 复用等待 + Σ 失稳与阻挡 − Σ 连招折扣。在 MCC 页点击「权重参数」可调整滑杆参数。',
              'Formula: MCC = sum(move cost) + sum(regrips) + sum(overwork) + sum(destabilize / block) - sum(trigger discounts). Adjust weights under Weights on the MCC page.',
            )}
          </p>
          <div className="report-table-scroll">
            <table className="report-table">
              <thead>
                <tr>
                  <th scope="col">{t('动作', 'Move')}</th>
                  <th scope="col">{t('手法', 'Fingertrick')}</th>
                  <th scope="col">{t('表达式', 'Formula')}</th>
                  <th scope="col" className="report-number">{t('默认分值', 'Default')}</th>
                </tr>
              </thead>
              <tbody>
                {mccRows.map((r, i) => (
                  <tr key={`${r.move}-${i}`}>
                    <th scope="row" style={{ whiteSpace: 'nowrap' }}><code>{r.move}</code></th>
                    <td>{t(r.zh, r.en)}</td>
                    <td style={{ whiteSpace: 'nowrap' }}><code>{r.expr}</code></td>
                    <td className="report-number">{r.val}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul>
            <li>
              <strong>{t('换手：', 'Regrip: ')}</strong>
              {t(
                `当前握持无法做出下一步时插入换手，计入空闲手等待（最多 2）加软换手惩罚 ${n2(p.addRegrip)}；起手非中立握持同样计 ${n2(1 + p.addRegrip)}。`,
                `Inserted when no hand position can execute the next move: idle-hand wait (up to 2) plus soft-regrip penalty ${n2(p.addRegrip)}; non-neutral starts cost ${n2(1 + p.addRegrip)}.`,
              )}
            </li>
            <li>
              <strong>{t('复用等待：', 'Overwork wait: ')}</strong>
              {t(
                `同一根手指刚用过又要换位时，补齐至 ${n2(p.overWorkMult)}。`,
                `When the same finger must immediately reposition, waits out the remainder of ${n2(p.overWorkMult)}.`,
              )}
            </li>
            <li>
              <strong>{t('失稳与阻挡：', 'Destabilize & block: ')}</strong>
              {t(
                `不稳握持下做 U / B / D / S / E 每次 +${n2(p.destabilize)}；前步手指压在目标层上 +${n2(p.moveblock)}（半挡 +${n2(p.moveblock * 0.5)}）。`,
                `U / B / D / S / E from a shaky grip adds ${n2(p.destabilize)}; a finger blocking the next layer adds ${n2(p.moveblock)} (half-block ${n2(p.moveblock * 0.5)}).`,
              )}
            </li>
            <li>
              <strong>{t('固定调整：', 'Fixed adjustments: ')}</strong>
              {t(
                "R / L 块握切换 +0.65，上下握持切换 +2.25；相邻 U 与 D 同拨合并为「较慢一步 + 0.5」；R U' R / R' U R 类连招减 0.5，D 对应形态减 0.3。",
                "R/L-block grip switch +0.65, up/down grip switch +2.25; simultaneous U+D merges into slower move + 0.5; back-and-forth triggers like R U' R get -0.5 (-0.3 for D).",
              )}
            </li>
          </ul>
          <p>
            {t(
              '程序会从 5 种起手握持开始模拟，每当卡住就在该处分支尝试左右手 3×3 共 9 种新握持，最终取总耗时最低的一条并四舍五入到 0.1。',
              'The simulator tries five starting grips, branches across all 3x3 new hand positions whenever a regrip is needed, and takes the cheapest branch rounded to 0.1.',
            )}
          </p>
        </div>
      </details>

      <details className="report-details">
        <MoreToggle as="summary">{t('三阶增强 SQTM：四档默认分值', '3x3 Enhanced SQTM: default buckets')}</MoreToggle>
        <div className="report-detail-body">
          <div className="report-table-scroll">
            <table className="report-table">
              <thead>
                <tr>
                  <th scope="col">{t('动作范围', 'Moves')}</th>
                  <th scope="col">{t('档位', 'Bucket')}</th>
                  <th scope="col" className="report-number">{t('默认分值', 'Default')}</th>
                </tr>
              </thead>
              <tbody>
                <tr><td><code>R L r l</code></td><td>{t('手腕 90°', 'Wrist quarter')}</td><td className="report-number">{n2(e.wristQuarter)}</td></tr>
                <tr><td><code>R2 L2 r2 l2</code></td><td>{t('手腕 180°', 'Wrist half')}</td><td className="report-number">{n2(e.wristHalf)}</td></tr>
                <tr><td>{t('其余 90°（U F D B M S E x y z）', 'All other quarter turns')}</td><td>{t('手指 90°', 'Flick quarter')}</td><td className="report-number">{n2(e.flickQuarter)}</td></tr>
                <tr><td>{t('其余 180°', 'All other half turns')}</td><td>{t('手指 180°', 'Flick half')}</td><td className="report-number">{n2(e.flickHalf)}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </details>

      <details className="report-details">
        <MoreToggle as="summary">{t('二阶转动代价：TNoodle 握位表', '2x2 turn cost: TNoodle grip table')}</MoreToggle>
        <div className="report-detail-body">
          <div className="report-table-scroll">
            <table className="report-table">
              <thead>
                <tr>
                  <th scope="col">{t('动作', 'Move')}</th>
                  <th scope="col" className="report-number">{t('代价', 'Cost')}</th>
                  <th scope="col">{t('说明', 'Notes')}</th>
                </tr>
              </thead>
              <tbody>
                {pocketRows.map((r) => (
                  <tr key={r.move}>
                    <th scope="row" style={{ whiteSpace: 'nowrap' }}><code>{r.move}</code></th>
                    <td className="report-number">{r.cost}</td>
                    <td>{t(r.zh, r.en)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            {t(
              `换手惩罚为 ${c.regrip}；从拇指在底不换手强做 U 记 ${c.Ulow}。`,
              `Regrip penalty is ${c.regrip}; forcing U from thumb-on-bottom without regripping costs ${c.Ulow}.`,
            )}
          </p>
        </div>
      </details>

      <p className="report-note">
        {t('三阶算法移植自 ', '3x3 model ported from ')}
        <a href="https://github.com/trangium/trangium.github.io" target="_blank" rel="noreferrer">trangium/MovecountCoefficient</a>
        {t('（MIT），二阶模型移植自 ', ' (MIT); 2x2 model ported from ')}
        <a href="https://github.com/thewca/tnoodle" target="_blank" rel="noreferrer">TNoodle</a>
        {t('。', '.')}
      </p>
    </main>
  );
}
