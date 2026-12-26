'use client';

import Link from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import PageHeading from '@/components/PageHeading';
import { useT } from '@/hooks/useT';
import '@/components/report-page.css';

export default function BatchSolverAboutPage() {
  const t = useT();
  return (
    <main className="report-page">
      <header className="report-header">
        <PageHeading backHref="/scramble/batch-solver">
          {t('批量求解器使用指南', 'Batch Solver Guide')}
        </PageHeading>
        <p>
          {t(
            '告诉它要解哪些状态、允许用哪些步以及搜多深，它会为每个状态枚举所有解，并按手速（MCC）或步数自动排序。',
            'Describe which states to solve, which moves are allowed, and how deep to search — it enumerates solutions for every case and ranks them by MCC or move count.',
          )}
        </p>
        <div className="report-links">
          <Link href="/scramble/batch-solver">{t('返回批量求解器', 'Back to Batch Solver')} →</Link>
        </div>
      </header>

      <h2>{t('四步上手', 'Quick start')}</h2>
      <ol className="report-steps">
        <li>
          <strong>{t('选择魔方。', 'Pick a puzzle. ')}</strong>
          {t(
            '内置三阶、二阶、四阶、斜转、金字塔、五魔和 FTO；选「自定义」可输入任意固定步集魔方的置换定义。',
            '3x3, 2x2, 4x4, Skewb, Pyraminx, Megaminx and FTO are built in; choose Custom to provide a permutation definition for any fixed-move puzzle.',
          )}
        </li>
        <li>
          <strong>{t('填写要解的状态。', 'Enter the states to solve. ')}</strong>
          {t(
            '支持直接写公式、用方括号列多个分支，或用尖括号通过生成元一次展开整套公式集。',
            'Enter plain moves, list branches in square brackets, or expand a full algset from generators in angle brackets.',
          )}
        </li>
        <li>
          <strong>{t('设置允许的步与搜索深度。', 'Set allowed moves and search depth. ')}</strong>
          {t(
            '每一行代表一轮搜索；留空「允许的步」表示使用全部步。能找到的最长解等于建表深度加搜索深度。',
            'Each row runs one search pass; leaving allowed moves empty uses all moves. The longest findable solution equals prune depth plus search depth.',
          )}
        </li>
        <li>
          <strong>{t('按需展开进阶选项。', 'Adjust optional rules when needed. ')}</strong>
          {t(
            '如果不需要完全复原（例如只解 OLL 或忽略金字塔小尖），展开「目标与对齐」写目标规则；调整排序指标或图示则展开「输出与高级设置」。',
            'If a partial goal counts as solved (such as OLL or ignoring Pyraminx tips), open Goal & alignment; open Output & advanced to change ranking metrics or images.',
          )}
        </li>
      </ol>

      <h2>{t('状态语法', 'State syntax')}</h2>
      <div className="report-table-scroll">
        <table className="report-table">
          <thead>
            <tr>
              <th scope="col">{t('写法', 'Syntax')}</th>
              <th scope="col">{t('含义', 'Meaning')}</th>
              <th scope="col">{t('例子', 'Example')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" style={{ whiteSpace: 'nowrap' }}>{t('裸步', 'Plain moves')}</th>
              <td>{t('直接执行这段序列', 'Apply moves directly')}</td>
              <td><code>{"R U R' U'"}</code></td>
            </tr>
            <tr>
              <th scope="row" style={{ whiteSpace: 'nowrap' }}><code>[A, B]</code></th>
              <td>{t('分叉，每个分支各生成一个状态', 'Branches: one case per entry')}</td>
              <td><code>{"[R U R' U R U2 R', R U2 R' U' R U' R']"}</code></td>
            </tr>
            <tr>
              <th scope="row" style={{ whiteSpace: 'nowrap' }}><code>&lt;A, B, U&gt;</code></th>
              <td>{t('生成元，枚举所有组合并自动去重', 'Generators: all combinations, deduplicated')}</td>
              <td><code>{"<R U R' U R U2 R', U>"}</code>{t('（全部 OCLL）', ' (all OCLL)')}</td>
            </tr>
            <tr>
              <th scope="row" style={{ whiteSpace: 'nowrap' }}>{t('串联组合', 'Chaining')}</th>
              <td>{t('从左到右依次作用', 'Applied left to right')}</td>
              <td>{t('TUL ZBLL 示意', 'TUL ZBLL pattern')} <code>{t('<PLL 生成元> [三条 OLL 公式]', '<PLL generators> [three OLL algorithms]')}</code></td>
            </tr>
            <tr>
              <th scope="row" style={{ whiteSpace: 'nowrap' }}><code>#</code></th>
              <td>{t('写在末尾，只跑部分编号（补漏、续跑）', 'Appended at the end to run a subset of cases')}</td>
              <td><code>#51+</code>, <code>#26,33</code>, <code>#2-21,25-40</code></td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>{t('深度与目标规则', 'Depths and goal rules')}</h2>
      <div className="report-table-scroll">
        <table className="report-table">
          <thead>
            <tr>
              <th scope="col">{t('设置项', 'Setting')}</th>
              <th scope="col">{t('说明', 'How it works')}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{t('建表深度（Prune）', 'Prune depth')}</th>
              <td>
                {t(
                  '先把距目标不超过 n 步的状态和解存入内存；也可写 300k 或 5m 按状态数量自动选深度。步组大时保持较小深度，避免内存占用过高。',
                  'Precomputes every state within n moves of solved (with solutions) in memory; you can also write 300k or 5m to pick depth by state count. Keep it modest for large move groups.',
                )}
              </td>
            </tr>
            <tr>
              <th scope="row">{t('搜索深度（Search）', 'Search depth')}</th>
              <td>
                {t(
                  '从待解状态出发枚举不超过 n 步去撞表。支持相对写法：= 等于建表深度，+ / ++ 为建表加 1 / 加 2，- 同理。',
                  'Searches up to n moves from each scrambled state to meet the table. Relative shorthand works too: = equals prune depth, + / ++ add 1 / 2, and - subtracts.',
                )}
              </td>
            </tr>
            <tr>
              <th scope="row">{t('目标规则', 'Goal rules')}</th>
              <td>
                {t(
                  '留空表示完全复原。{UF UR UB UL} 表示花括号内的块互换等价（忽略排列）；行首写 1: 表示忽略该行块的朝向。例如 OLL 即顶层块排列等价、只看朝向。',
                  'Empty means fully solved. {UF UR UB UL} marks pieces inside braces as interchangeable (ignores permutation); a leading 1: ignores orientation for that line. For example, OLL treats top pieces as interchangeable and checks orientation only.',
                )}
              </td>
            </tr>
            <tr>
              <th scope="row">{t('整层预转 / 后转', 'Pre / Post-adjust')}</th>
              <td>
                {t(
                  '预转是求解前可自由先转的面（通常为 U，即 AUF），多个面需两两可交换（如 PBL 用 U D）且每个步组都要包含它们。后转是目标的对称面：多数情况与预转一致；对角两角用 U2；解 1x2x2 块则留空。',
                  'Pre-adjust lists faces you may turn before solving (usually U, i.e. AUF); multiple faces must commute (e.g. U D for PBL) and be included in every subgroup. Post-adjust is the goal symmetry: usually same as pre-adjust, U2 for opposite U corners, or empty for a 1x2x2 block.',
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <details className="report-details">
        <MoreToggle as="summary">{t('排序指标与 ESQ 权重', 'Ranking metrics and ESQ weights')}</MoreToggle>
        <div className="report-detail-body">
          <p>
            {t(
              'MCC 模拟三阶最优指法下的换手、复用与稳定性代价，数值越低越顺手（非三阶步名会显示 –），算法原理见 ',
              'MCC models regrips, finger overwork and stability for 3x3 execution (lower is faster; non-3x3 move names show "–"). See ',
            )}
            <Link href="/scramble/mcc">{t('MCC 页面', 'the MCC page')}</Link>
            {t('。', '.')}
          </p>
          <p>
            {t(
              'STM 按步数计；SQTM 按 90° 转动计（R2 算 2）；ESQ 按自定义每步权重累加。设置次指标后，数值会追加在解的末尾并用于平手排序。',
              'STM counts moves; SQTM counts quarter turns (R2 counts 2); ESQ sums custom per-move weights. Setting a secondary metric appends it to each solution and breaks ties.',
            )}
          </p>
          <p>
            {t(
              'ESQ 权重每行写「步名或通配: 权重」：R_ 匹配 R / R2 / R\'，_2 匹配全部 180° 转动，__ 匹配全部步，更精确的规则优先。配置「生成 ESQ」还会按权重重新定义搜索深度（例如填 _2: 2 即按 SQTM 深度生成）。',
              'ESQ weights take one "move-or-wildcard: weight" per line: R_ matches R / R2 / R\', _2 matches all half turns, __ matches everything, and more specific rules win. Generation ESQ also redefines search depth (for example, _2: 2 generates by SQTM depth).',
            )}
          </p>
        </div>
      </details>

      <details className="report-details">
        <MoreToggle as="summary">{t('状态排序、导出与补跑失败项', 'Case sorting, export and re-running failures')}</MoreToggle>
        <div className="report-detail-body">
          <p>
            {t(
              '在「目标与对齐」中可添加状态排序规则，控制结果列的展示顺序。「朝向（按位置）」最常用，例如填 UFR UFL UBL UBR 会按顶层角块朝向分组；多条规则依次在平手时生效。',
              'Add case sorting rules under Goal & alignment to control column order. "Orientation at" is the most common — entering UFR UFL UBL UBR groups by corner orientation; extra rows break ties.',
            )}
          </p>
          <p>
            {t(
              '结果区每个状态占一列，鼠标悬停图示可看编号。求解完成后可导出 CSV 到 Excel 或 Google Sheets；若有未解出的状态，点击统计行里的红色失败提示即可复制 # 列表，粘贴到状态末尾单独加深补跑。',
              'Each case appears as one column (hover the image for its number). Export CSV for Excel or Google Sheets when finished; if any cases fail, click the red failed counter to copy a #list and paste it onto the end of States to solve to re-run only those.',
            )}
          </p>
        </div>
      </details>

      <details className="report-details">
        <MoreToggle as="summary">{t('自定义魔方置换定义', 'Custom puzzle definitions')}</MoreToggle>
        <div className="report-detail-body">
          <p>
            {t(
              '每行写「步名: (循环) (循环)…」，循环内按顺序列出块名，+1 / -1 表示扭转；块名中大写字母的个数决定该块的朝向数（如 UFR 为 3 朝向，UF 为 2 朝向）；// 后为注释。展开内置魔方的「置换定义」可查看现成范例。',
              'Write one move per line as "Name: (cycle) (cycle)...", listing piece names in order with +1 / -1 for twists. The count of CAPITAL letters in a piece name sets its orientation count (UFR has 3, UF has 2); // starts a comment. Expand Definition on any built-in puzzle for live examples.',
            )}
          </p>
        </div>
      </details>

      <p className="report-note">
        {t('求解引擎移植自 ', 'Solver engine ported from ')}
        <a href="https://github.com/trangium/trangium.github.io" target="_blank" rel="noreferrer">trangium/BatchSolver</a>
        {t('（MIT），社区讨论见 ', ' (MIT); community thread on ')}
        <a href="https://www.speedsolving.com/threads/the-batch-solver-generate-large-algorithm-sets-automatically.86934/" target="_blank" rel="noreferrer">speedsolving.com</a>
        {t('。', '.')}
      </p>
    </main>
  );
}
