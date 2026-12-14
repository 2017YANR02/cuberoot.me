'use client';

import type { ReactNode } from 'react';
import { invertMoveString } from '@cuberoot/shared/alg-notation';
import Link from '@/components/AppLink';
import JsonLd from '@/components/JsonLd';
import MoreToggle from '@/components/MoreToggle';
import { ScramblePreview2D } from '@/components/ScramblePreview2D';
import { T, tr, useLang } from '@/i18n/tr';
import PuzzlePlayback from './components/course-template/PuzzlePlayback';
import { IVY_63_DEMO, IVY_63_EXAMPLES, IVY_63_VIDEOS, IVY_CENTER_CYCLES, IVY_PAIR_FINISHES, practiceLink } from './_ivy63-data';
import IvyFinishFinder from './_IvyFinishFinder';
import { CompareMethods, ReadAhead, RecognitionDrills } from './_Ivy63Lessons';
import { ivyTimestamp } from './_ivy3y-data';
import './ivy-3y.css';
import './ivy-63.css';

function SolveIndex() {
  return <details className="ivy-3y-details">
    <MoreToggle as="summary"><T zh="原片时间、等效打乱与实操" en="Video timestamps, equivalent scrambles and practice" /></MoreToggle>
    <p className="ivy-3y-muted"><T
      zh="时间链接从观察开始。要对照原片，先把复原的魔方按每例标出的顶色和前色摆好，再从左到右做打乱。原片未给出打乱，以下用解法的逆序逆转重建起点。"
      en="Each clip starts during inspection. Hold a solved cube with the indicated top and front colors and apply the scramble from left to right. The video omits the scrambles, so each setup is the inverse of our reconstruction."
    /></p>
    <ol className="ivy-63-index">
      {IVY_63_EXAMPLES.map(({ seconds, setup, alg, grip }) => <li key={seconds}>
        <a href={`${IVY_63_VIDEOS.blind}?t=${seconds}`} target="_blank" rel="noreferrer">
          <T zh="原片" en="Video" /> {ivyTimestamp(seconds)}
        </a>
        <span><T {...grip} /></span>
        <code>{setup}</code>
        <Link href={practiceLink(setup, alg)} prefetch={false}><T zh="模拟器" en="Simulator" /></Link>
      </li>)}
    </ol>
  </details>;
}

function FinishCase({ solve, title, children }: { solve: number; title: string; children: ReactNode }) {
  const { groups } = IVY_63_EXAMPLES[solve - 1];
  const finish = groups[groups.length - 1];
  const checkpoint = invertMoveString(finish);
  return <div>
    <h4>{title}</h4>
    <div className="ivy-3y-case-diagram" role="img" aria-label={title}>
      <ScramblePreview2D event="ivy" scramble={checkpoint} size={132} />
    </div>
    <p>{children}</p>
    <Link className="tutorial-sim-link" href={practiceLink(checkpoint, finish)} prefetch={false}>
      <T zh="单练收尾" en="Drill the finish" /> <code>{finish}</code>
    </Link>
  </div>;
}

function CompareFinishes() {
  return <section id="ivy63-read">
    <h3><T zh="两个顶色都没朝上，怎样看出两步或四步收尾？" en="Neither top sticker faces up. Can you finish in two or four turns?" /></h3>
    <p><T zh="先看顶面。中心挨着哪片同色的角贴纸，就先试哪边。左前角同色试 L 轴，右后角同色试 R 轴。如果两边都不同色，这 16 种短收尾都可以排除。" en="Look at the top face. If its center matches the front-left sticker, try the L axis first. A match on the back right means try R first. No match rules out all 16 cases below." /></p>
    <p><T zh="再用前、右中心确认步数。两步解要让每个角各转一次到位。四步解要让每个角各转两次，所以把刚才两手的方向都反过来，顺序不变，重复两遍。核对不上的情况另查，仍可能有三步解。" en="Check the front and right centers. A two-turn solution orients each corner once. In four turns each axis turns twice, so reverse both directions, keep their order and repeat the pair. If neither matches, look up the case. Three-turn finishes are also possible." /></p>
    <table className="ivy-63-cycles ivy-63-pairs">
      <caption><T zh="先按两片顶色的朝向找行，再按顶面连色找列。格内依次列出两步、四步对应的三个中心去向。" en="Choose the row by corner directions and column by the top match. Each cell gives center destinations for two turns, then four." /></caption>
      <thead><tr>
        <th scope="col"><T zh="两角" en="Pair" /></th>
        <th scope="col"><T zh="左前同色" en="Front left" /></th>
        <th scope="col"><T zh="右后同色" en="Back right" /></th>
      </tr></thead>
      <tbody>{IVY_PAIR_FINISHES.map(({ corners, bySide }) => <tr key={corners}>
        <th scope="row">{corners}</th>
        {bySide.map(rows => <td key={rows[0].alg}>{rows.map(({ reading, setup, alg }) =>
          <Link key={alg} href={practiceLink(setup, alg)} prefetch={false}>
            <strong>{reading.slice(2)}</strong>{' '}<code>{alg}</code>
          </Link>)}</td>)}
      </tr>)}</tbody>
    </table>
    <p><T zh="例如第 2 例读 LB / RBF。右后同色，先看右列。若是 RLB，两步 R' L 就够了。实际是 RBF，所以换方向，做两遍 R L'。点表中任一行的公式可以单练。" en="Solve 2 reads LB / RBF. The back-right match points to the right column. RLB would need only R' L. RBF instead takes two repeats of R L'. Select any algorithm to practise." /></p>
    <h4><T zh="对照第 2、4 例" en="Compare solves 2 and 4" /></h4>
    <p><T
      zh="两例做底后，按本站配色看，前面三片完全一样。顶面中心挨着哪个同色角、白色中心落在哪一侧，可以帮你在这两例之间快速选择。换成陌生打乱，记得核对完整读数。"
      en="After the openings, both front faces look identical in site colors. To tell these two apart, check which corner matches the top center and where the white center is. With a new scramble, verify the full reading."
    /></p>
    <div className="ivy-3y-recognition ivy-63-comparison">
      <FinishCase solve={2} title={tr({ zh: '第 2 例先转右上角', en: 'Solve 2 starts on the right' })}>
        <T zh="顶面中心和右后角同色，白色中心在左面。先 R，再 L'，重复一遍。" en="The top center matches the back-right corner. The white center is on the left. Repeat the pair R L' twice." />
      </FinishCase>
      <FinishCase solve={4} title={tr({ zh: '第 4 例先转左上角', en: 'Solve 4 starts on the left' })}>
        <T zh="顶面中心和左前角同色，白色中心在右面。先 L'，再 R'，重复一遍。" en="The top center matches the front-left corner. The white center is on the right. Repeat the pair L' R' twice." />
      </FinishCase>
    </div>
    <h3><T zh="同样拼好三面，下一手往哪转？" en="Three faces solved. Which turn comes next?" /></h3>
    <p><T
      zh="先看第 1 例。底面已好，两个上角的顶色分别朝前、朝后。做 L' R' 让它们朝上，再看顶面中心。把第 5 例也停在四角对齐的那一步，比较两张展开图。"
      en="In solve 1 the base is complete. The two upper corners have their top stickers facing front and back. Turn L' R' to face them up and check the top center. Compare this with solve 5 at the point where all four corners line up."
    /></p>
    <div className="ivy-3y-recognition ivy-63-comparison">
      <FinishCase solve={1} title={tr({ zh: '第 1、3 例的顶面中心错位', en: 'Solves 1 and 3 have a misplaced top center' })}>
        <T zh="前、右、下三面已好。顶面两角夹着后面的颜色。三个中心按上 → 后 → 左 → 上移动，第三手会暂时拆开前面。" en="Front, right and bottom are complete. The top center belongs at the back. Cycle top → back → left → top. Move 3 of solve 1 temporarily breaks the front face." />
      </FinishCase>
      <FinishCase solve={5} title={tr({ zh: '第 5 例的顶面中心已归位', en: 'Solve 5 has a solved top center' })}>
        <T zh="上、右、下三面已好。看前面中心，它应该去后面。三个中心按前 → 后 → 左 → 前移动，最后一手是 L。" en="Top, right and bottom are complete. The front center belongs at the back. Cycle front → back → left → front. End with L." />
      </FinishCase>
    </div>
    <p className="ivy-3y-note"><T
      zh="练习时，先只看打乱，报出做底后两个上角的顶色朝向和顶面中心的去向。再按动画核对。能提前说对，就把括号里的各段连起来拧，中途不用停下找色。"
      en="Before turning, predict where the two top corner stickers and the top center will be after the opening. Check against the replay. Once you can predict them, join the groups without stopping to look."
    /></p>
  </section>;
}

function CenterCycles() {
  return <section id="ivy63-cycles">
    <h3><T zh="双轴三心换速查" en="Two-axis center cycles" /></h3>
    <p><T
      zh="先对齐四个角。这里 U、R、F、B、L 分别指上、右、前、后、左五个面。沿箭头读中心要去的位置，最后一个回到起点。从哪一个开始读都行。点公式可以单练。"
      en="Align all four corners first. U, R, F, B and L stand for top, right, front, back and left. Follow each center to its destination. The last returns to the first. Start anywhere in the cycle. Select an algorithm to practise it."
    /></p>
    <table className="ivy-63-cycles">
      <thead><tr>
        <th scope="col"><T zh="中心去向" en="Cycle" /></th>
        <th scope="col"><T zh="按箭头转" en="Forward" /></th>
        <th scope="col"><T zh="反方向" en="Reverse" /></th>
      </tr></thead>
      <tbody>{IVY_CENTER_CYCLES.map(({ cycle, alg, inverse }) => <tr key={cycle}>
        <th scope="row">{cycle.split('').join(' → ')}</th>
        <td><Link href={practiceLink(inverse, alg)} prefetch={false}><code>{alg}</code></Link></td>
        <td><Link href={practiceLink(alg, inverse)} prefetch={false}><code>{inverse}</code></Link></td>
      </tr>)}</tbody>
    </table>
    <p><T zh="五个中心只会出现以下四种排列。全对就停，三个错位就查表。遇到另外两种，把要移动的位置依次记作 A、B、C、D、E，按下面的顺序查两次。" en="Only four patterns are possible. Stop if solved. For three misplaced centers use one row. For the other two patterns, label the positions A, B, C, D and E in travel order and use two cycles." /></p>
    <ol className="ivy-3y-steps">
      <li><strong><T zh="五个中心轮换。" en="One five-cycle. " /></strong><T zh="A → B → C → D → E → A，先做 A → B → C，再做 A → D → E。第 2 例做底后，如果先用 L R' 对齐上角，就会遇到 U → L → B → F → R → U。依次用表中第 2 行和第 3 行的反方向公式即可。" en="For A → B → C → D → E → A, do A → B → C, then A → D → E. In solve 2, orienting the upper corners with L R' after the opening leaves U → L → B → F → R → U. Use the reverse of row 2, then the reverse of row 3." /></li>
      <li><strong><T zh="两对中心互换。" en="Two swaps. " /></strong><T zh="A 与 B 互换，C 与 D 互换。先做 A → B → C，再做 A → D → C。两次都从 A 出发，第二次仍以 C 收尾。" en="For A ↔ B and C ↔ D, do A → B → C, then A → D → C. Both cycles start at A and end at C." /></li>
    </ol>
  </section>;
}

export default function Ivy63Guide() {
  useLang();
  const heading = tr({ zh: '63 法怎么预判？从选底到双轴收尾', en: 'Reading the 63 method from opening to finish' });
  const lead = tr({
    zh: '先找容易拼好的底面，预判做底后两片顶色的朝向和三个中心的去向，再决定第一手。张老师的五次蒙眼演示里，有一例多花一步做底，整把反而少拧三步。',
    en: 'Pick an easy base. Predict where two top stickers will point and where three centers belong after the opening. Then decide your first turn. In one of five blindfolded solves, an extra opening turn saves three turns overall.',
  });
  return <article className="tutorial-article ivy-3y-article ivy-63-article">
    <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Article', headline: heading, description: lead,
      citation: Object.values(IVY_63_VIDEOS) }} />
    <header className="ivy-3y-intro">
      <h2>{heading}</h2>
      <p className="tutorial-lead">{lead}</p>
      <p className="ivy-3y-credit"><a href={IVY_63_VIDEOS.blind} target="_blank" rel="noreferrer"><T zh="张老师的 63 法原片" en="Coach Zhang's 63 video" /></a>
        <T zh="展示了观察和执行。下文是 CubeRoot 根据画面复盘、推导并验证的练习法。两角三心的读法与查表由本站设计，作者实际使用的判断顺序、口诀和命名含义尚未核实。" en=" shows inspection and execution. CubeRoot reconstructed the moves and designed the two-corner, three-center reading and lookup below. The creator's actual thought process, cues and meaning of the name remain unconfirmed." />
      </p>
    </header>
    <nav className="ivy-3y-contents" aria-label={tr({ zh: '63 法教程目录', en: '63 guide contents' })}>
      <a href="#ivy63-inspect"><T zh="跟做第 2 例" en="Walk through solve 2" /></a>
      <a href="#ivy63-vs-3y"><T zh="和 3Y 比较" en="Compare with 3Y" /></a>
      <a href="#ivy63-play"><T zh="五例复盘" en="Replays" /></a>
      <a href="#ivy63-read"><T zh="两步和四步速查" en="Two and four turns" /></a>
      <a href="#ivy63-lookup"><T zh="查 540 种收尾" en="Look up 540 cases" /></a>
      <a href="#ivy63-plan"><T zh="换个打乱" en="New scrambles" /></a>
      <a href="#ivy63-cycles"><T zh="三心换速查" en="Cycle chart" /></a>
      <a href="#ivy63-drills"><T zh="自测" en="Quiz" /></a>
      <a href="#ivy63-sources"><T zh="原片与依据" en="Sources" /></a>
    </nav>
    <section>
      <h3><T zh="先认四个转角" en="Identify the four turning corners" /></h3>
      <p><T zh="从镜头方向看，左边是前面，右边是右面。L 转左前上角，R 转右后上角，B 转左后下角，D 转右前下角。正对该角看，顺时针转 120°，带 ' 就反向转。动画按本站配色重现，括号分组便于跟练。" en="From the camera, the face on the left is front. L turns the upper front-left corner, R the upper back-right, B the lower back-left and D the lower front-right. Look straight at that corner and turn 120° clockwise. A ' reverses the turn. Replays use site colors and group moves for practice." /></p>
      <p className="ivy-3y-muted"><T zh="追踪中心时，L 走上 → 前 → 左 → 上，R 走上 → 后 → 右 → 上，B 走后 → 左 → 下 → 后，D 走右 → 下 → 前 → 右。带 ' 就沿箭头反读。" en="Track centers along these paths. L moves top → front → left → top. R moves top → back → right → top. B moves back → left → bottom → back. D moves right → bottom → front → right. Reverse each path for a move with a '." /></p>
    </section>
    <ReadAhead />
    <CompareMethods />
    <section>
      <h3><T zh="五次收尾都用了多少步？" en="How long were the five finishes?" /></h3>
      <p><T zh="从各例开局结束算起，依次是 6、4、6、4、7 步。固定底面，只用 L 和 R 两个轴，五条都达到了各自的最短步数。第 3 例还有另一条六步解 R L' R' L R L'。这只能验证收尾，不能证明整把最短。" en="The finishes take 6, 4, 6, 4 and 7 turns. Each is shortest with the chosen base fixed and only the L and R axes allowed. Solve 3 also admits R L' R' L R L'. This result applies only to the finishes." /></p>
      <p className="ivy-3y-muted"><T zh="点例题标题回到该例的打乱，点任意一步看转法。" en="Select a solve title to load its scramble or a move to watch that turn." /></p>
      <div id="ivy63-play">
        <PuzzlePlayback puzzle="ivy" demo={IVY_63_DEMO} captionMode="steps" showPhaseMarkers />
      </div>
      <SolveIndex />
    </section>
    <CompareFinishes />
    <IvyFinishFinder />
    <section id="ivy63-plan">
      <h3><T zh="换个打乱，怎样自己规划？" en="How do you plan a new scramble?" /></h3>
      <p><T zh="先试两种底色。能认出短收尾，就把开局和收尾连起来做。遇到陌生情况，可以按下面四步自己推完，不用背 540 条公式。" en="Compare two base colors. If you recognize a short finish, link it to the opening. Otherwise use these four steps to finish without memorizing 540 algorithms." /></p>
      <ol className="ivy-3y-steps">
        <li><strong><T zh="找一面做底。" en="Pick a base. " /></strong><T zh="找一对有共同色的角，把它们放在下面。优先选两个角和中心已经同色，或只差一两手的面。观察时连同收尾一起比较，第 2 例多转一次 L，后面就能连续做两遍 R L'。" en="Hold two corners that share a color at the bottom. Look for a face where both stickers and the center already match or can match in one or two turns. Compare finishes too. In solve 2 an extra L sets up two repeats of R L'." /></li>
        <li><strong><T zh="没找到短开局时，先对底角。" en="If no short opening stands out, orient the bottom corners. " /></strong><T zh="分别转 D、B 所在的角，让共同色朝下。中心已在底面就跳过。若在顶面，先用 L 送到前面。把能送中心下去的一手记作 X。中心在前、右、后、左时，X 分别是 D'、D、B'、B。另一个底角正转记作 Y。做 X Y X' Y' 就能送入中心并恢复底角。这里 X' 表示撤销 X。" en="Twist the D and B corners until their shared color faces down. Skip this if the center is already down. From the top, use L to bring it to the front. Call the turn that places it X. For front, right, back or left use D', D, B' or B respectively. Call a clockwise turn of the other bottom corner Y. Do X Y X' Y' to place the center and restore both corners. X' undoes X." />
          {' '}<Link href={practiceLink("B D' B' D", "D' B D B'")} prefetch={false}><T zh="前面送到底面" en="Front to bottom" /> <code>D' B D B'</code></Link>
        </li>
        <li><strong><T zh="对齐两个上角。" en="Use only the upper two axes. " /></strong><T zh="底面拼好后，L 和 R 都碰不到它。找底色的对面色，把两个上角的这个颜色转到顶面。左上角的顶色朝前用 L'，朝左用 L。右上角的顶色朝后用 R'，朝右用 R。已朝上就跳过。" en="L and R preserve the base. Find the color opposite the base on each upper corner. For the left corner, use L' if that sticker faces front or L if it faces left. For the right corner, use R' if it faces back or R if it faces right. Skip a sticker already on top." /></li>
        <li><strong><T zh="追踪中心，合并动作。" en="Trace the centers and combine turns. " /></strong><T zh="每个面的两片角贴纸告诉你该放什么中心。从一个错位中心出发，沿着它该去的面往下找。第 4 例做底后，对齐上角用 L R，三心换用 R' L R' L' R'。中间 R R' 抵消，L L 合成 L'，就得到片中的四步收尾 L' R' L' R'。" en="The corner stickers tell you which center belongs on each face. Follow a misplaced center to its home, then follow the next. After the opening of solve 4, use L R for the corners and R' L R' L' R' for the centers. Cancel R R' and combine L L into L' to get the four-turn finish L' R' L' R'." /></li>
      </ol>
    </section>
    <CenterCycles />
    <RecognitionDrills />
    <section className="ivy-3y-sources" id="ivy63-sources">
      <h3><T zh="原片与复盘依据" en="Sources and reconstruction" /></h3>
      <p><T zh="看第 4 例，观察时底面中心是橙色，要放到底面的黄色中心在右面。执行时白色中心从顶面转到右面，对应 R'，黄色中心随之到了后面。镜头看不清接下来这手，但余下四步都不会碰到底面，因此推断这里用 B' 把黄色送下去。" en="In solve 4 the bottom center is orange during inspection. Yellow belongs there and starts on the right. The white center moves from top to right, identifying R' and sending yellow to the back. The next turn is obscured. Since the final four turns leave the base untouched, we infer B' to bring yellow down." /></p>
      <p><T zh="三段视频均由魔域梦之队导师张老师发布。复盘以观察时露出的侧面和底面、执行中可见的中心轨迹、复原后的配色相互核对。原片第 1 次的白面和蓝面在第 2 步已成面，随后先后拆开，再回到同色。" en="All three videos were published by Coach Zhang of Team MoYu. We matched side and bottom stickers during inspection, visible center paths and final colors. In the first solve, the white and blue faces look complete after two moves. Each breaks up and is restored." /></p>
      <ol>
        <li><a href={IVY_63_VIDEOS.blind} target="_blank" rel="noreferrer"><T zh="枫叶 63 法全盲拧加观察平均 4.4" en="Five blindfolded solves with inspection" /></a>
          <p><T zh="开头字幕区分了 63 法和无转体。五例都能用短开局接双轴收尾来解释，无法据此确定所有 63 法解法都遵循同一顺序。" en="The opening captions distinguish 63 from simply avoiding rotations. A short opening and a two-axis finish explain these five solves. Other 63 solves may follow different paths." /></p></li>
        <li><a href={IVY_63_VIDEOS.overview} target="_blank" rel="noreferrer"><T zh="63 法的早期介绍" en="Early description of the 63 method" /></a></li>
        <li><a href={IVY_63_VIDEOS.speed} target="_blank" rel="noreferrer"><T zh="刘慕阳的十二次速拧展示" en="Twelve speedsolves by Liu Muyang" /></a></li>
      </ol>
    </section>
  </article>;
}
