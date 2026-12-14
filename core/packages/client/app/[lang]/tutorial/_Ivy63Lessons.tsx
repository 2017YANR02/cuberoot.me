import Link from '@/components/AppLink';
import MoreToggle from '@/components/MoreToggle';
import { ScramblePreview2D } from '@/components/ScramblePreview2D';
import { T, tr } from '@/i18n/tr';
import { ivyVideoUrl } from './_ivy3y-data';
import { IVY_63_EXAMPLES, IVY_ALTERNATIVES, practiceLink } from './_ivy63-data';

function Route({ solve, alg }: { solve: number; alg?: string }) {
  const example = IVY_63_EXAMPLES[solve - 1];
  const moves = alg ?? example.alg;
  return <Link href={practiceLink(example.setup, moves)} prefetch={false}><code>{moves}</code></Link>;
}

export function ReadAhead() {
  return <section id="ivy63-inspect">
    <h3><T zh="第一手之前，先看哪里？" en="What do you inspect before the first turn?" /></h3>
    <p><T
      zh="先拿第 2 例试一遍。用本站配色，白顶绿前，从复原态做下面的打乱。观察时先别转，试着在脑中拼好黄底。"
      en="Try solve 2 with white up and green front. Apply this scramble to a solved cube. Now plan a yellow base without turning."
    /></p>
    <code className="ivy-3y-alg">{IVY_63_EXAMPLES[1].setup}</code>
    <div className="ivy-3y-case-layout">
      <div className="ivy-3y-case-diagram" role="img" aria-label={tr({ zh: '第 2 例打乱，底色中心在后面', en: 'Solve 2 with the yellow center at the back' })}>
        <ScramblePreview2D event="ivy" scramble={IVY_63_EXAMPLES[1].setup} size={128} />
      </div>
      <div className="ivy-3y-case-copy">
        <h4><T zh="先找两片角贴纸，再找中心" en="Find both corner stickers and the center" /></h4>
        <p><T zh="展开图最下方是底面，最右边是后面。右前下角的黄色已经朝下。左后下角的黄色朝后，正好和黄色中心连在一起。做 B'，这一对就会一起到底。" en="The bottom square is the base and the far-right square is the back. Yellow already faces down on the front-right corner. At the back, the other yellow sticker touches the yellow center. B' brings both down." /></p>
        <p><T zh="先别急着做 B'。左上角转动时碰不到后面这对黄色。可以先转 L 改变收尾，再用同一手 B' 做底。" en="Before committing to B', notice that L cannot touch that yellow pair. You can change the finish with L and still place the pair with B'." /></p>
      </div>
    </div>
    <h4><T zh="做底后，按顺序读两片顶色和三个中心" en="After the opening, read two top stickers and three centers" /></h4>
    <p><T zh="下面的斜线左边记朝向，右边记去向。字母表示面的位置。U 上、F 前、R 右、B 后、L 左、D 下。公式中的字母才表示转角。" en="Before the slash, record directions. After it, record destinations. Here U, F, R, B, L and D mean up, front, right, back, left and down. In an algorithm the letters denote corner turns." /></p>
    <ol className="ivy-3y-steps">
      <li><strong><T zh="左角、右角。" en="Left corner, then right. " /></strong><T zh="与底色相对的颜色就是顶色。看左前上角的顶色朝上、前还是左，再看右后上角的顶色朝上、后还是右。比如 LB 表示左角的白色朝左，右角的白色朝后。" en="The top color is opposite the base. Read its direction on the front-left corner (U, F or L), then the back-right corner (U, B or R). For LB the two white stickers face left and back." /></li>
      <li><strong><T zh="上、前、右三个中心。" en="Top, front and right centers. " /></strong><T zh="问每个中心最后该去哪一面。前、右两面的下角贴纸已经定色，另外两侧取各自的对面色。例如红色归右、蓝色归后、绿色归前，依次看到红蓝绿就记 RBF。换底色时按新持握重新定色。" en="Where does each center belong? The lower corner stickers give the front and right colors. Their opposites give back and left. In the site grip, red, blue and green belong to right, back and front, so read RBF. Reassign the colors when changing your grip." /></li>
    </ol>
    <h4><T zh="把第 2 例的两种开局都算完" en="Compare both openings for solve 2" /></h4>
    <p><T zh="B' 只动后、下、左三个中心和左后下角，五个观察位置都不变。L 会把左上角的白色从前转到左，红色中心从左到上，蓝色中心从上到前，右面中心保持绿色。" en="B' moves the back, bottom and left centers and one lower corner. None of the five readings change. L turns the left white sticker from front to left, brings red up from the left and moves blue from top to front. Green stays on the right." /></p>
    <div className="ivy-3y-recognition ivy-63-comparison">
      <div>
        <h4><T zh="直接 B' 后读 FB / BLF" en="B' alone gives FB / BLF" /></h4>
        <div className="ivy-3y-case-diagram" role="img" aria-label="FB / BLF">
          <ScramblePreview2D event="ivy" scramble={IVY_63_EXAMPLES[1].setup + " B'"} size={128} />
        </div>
        <p><T zh="做底 1 步，保底收尾 8 步，合计 9 步。" en="One opening turn plus eight to finish gives nine." /></p>
        <Route solve={2} alg={IVY_ALTERNATIVES.direct2} />
      </div>
      <div>
        <h4><T zh="先 L 再 B' 后读 LB / RBF" en="L followed by B' gives LB / RBF" /></h4>
        <div className="ivy-3y-case-diagram" role="img" aria-label="LB / RBF">
          <ScramblePreview2D event="ivy" scramble={IVY_63_EXAMPLES[1].setup + " L B'"} size={128} />
        </div>
        <p><T zh="做底 2 步，保底收尾 4 步，合计 6 步。" en="Two opening turns plus four to finish gives six." /></p>
        <Route solve={2} />
      </div>
    </div>
    <p className="ivy-3y-note"><T zh="两条公式都可以点开，从同一打乱开始练。刚学时先实际做底，读完再查。熟练后只在脑中移动这几片颜色，预判完再动手。" en="Select either sequence to practise from the same scramble. At first, build the base before reading the stickers. Later, track the colors mentally and plan the finish before turning." /></p>
  </section>;
}

export function CompareMethods() {
  return <section id="ivy63-vs-3y">
    <h3><T zh="和 3Y 法有什么区别？" en="How does this compare with 3Y?" /></h3>
    <p><T zh="两种思路都可以在观察时预判全程。区别在于比较路线时先固定什么。" en="Both can plan the entire solve during inspection. They give you different starting points for comparing routes." /></p>
    <div className="ivy-3y-methods ivy-63-methods">
      <div className="ivy-3y-method">
        <strong className="ivy-3y-method-name">3Y</strong>
        <div><p><T zh="按蛋小泽的公开教学，1Y 先做两三面，2Y 做一面后看连色和成对的角贴纸。3Y 把这些选择放在一起，尝试换底、提前组连色、消步，再选自己看得清、拧得顺的整条路线。" en="In 蛋小泽's lessons, 1Y builds two or three faces. 2Y builds one and reads blocks and paired stickers. 3Y compares complete routes, trying a new base, early blocks and cancellations to find a line you can predict and execute smoothly." /></p>
          <Link href="/tutorial?puzzle=ivy#ivy-examples" prefetch={false}><T zh="看 3Y 的同打乱对比" en="See the 3Y route comparisons" /></Link>
        </div>
      </div>
      <div className="ivy-3y-method">
        <strong className="ivy-3y-method-name">63</strong>
        <div><p><T zh="这五次复盘都能用同一条规则解释。选定底面后，最多两手做底。随后只交替转两个上角，把角和中心一起解决。先找这样的短收尾，再考虑开局要不要垫一手。两步做底是五例中的现象，换个打乱可能需要更多步。" en="In all five reconstructions, the chosen base is complete within two turns. Only the two upper axes alternate from there. Look for a short joint corner and center finish, then decide whether to add a setup turn. Other scrambles may need longer openings." /></p></div>
      </div>
    </div>
    <h4><T zh="同一打乱，保留底面还是改保前面？" en="Same scramble. Keep the bottom or keep the front?" /></h4>
    <p><T zh="第 1 例的第一手都是 L'。这时前面和底面都已完成，第二手才是分岔点。" en="Both routes for solve 1 start with L'. Front and bottom are now complete. The choice comes on the second turn." /></p>
    <div className="ivy-3y-case-layout">
      <div className="ivy-3y-case-diagram" role="img" aria-label={tr({ zh: '第 1 例第一手后，前面和底面已好', en: 'Front and bottom after the first turn of solve 1' })}>
        <ScramblePreview2D event="ivy" scramble={IVY_63_EXAMPLES[0].setup + " L'"} size={128} />
      </div>
      <div className="ivy-3y-case-copy">
        <h4><T zh="按复盘保底，6 步" en="Replay with the base fixed, 6 turns" /></h4>
        <Route solve={1} />
        <p><T zh="接 R' 完成右面，余下三心换。全程只用 L、R 两个轴。" en="R' completes the right face and leaves a three-center cycle. Only L and R are used throughout." /></p>
        <h4><T zh="按 3Y 思路另选前面，4 步" en="A 3Y-style alternative keeping the front, 4 turns" /></h4>
        <Route solve={1} alg={IVY_ALTERNATIVES.keepFront1} />
        <p><T zh="接 B' 暂时拆底，让后面中心到下面，左面中心到后面。R' 让上面和右面一起好，最后 B 补回底面。" en="B' breaks the base, sending the back center down and the left center to the back. R' completes top and right together, then B restores the base." /></p>
      </div>
    </div>
    <p><T zh="第 4 例也可以比较。第一手 R' 后，接 B' 做底共 6 步，接 L 做前面共 5 步。" en="Try solve 4 too. After R', choose B' for the base and six turns total, or L for the front and five total." /></p>
    <p><Route solve={4} />{' / '}<Route solve={4} alg={IVY_ALTERNATIVES.keepFront4} /></p>
    <p className="ivy-3y-note"><T zh="另选前面的解法是本站按 3Y 的规划思路构造的。3Y 也可以选同一条双轴收尾。仅凭手序无法判定选手心里用了哪套分类，步数更少也未必用时更短。" en="CubeRoot constructed the front-preserving alternatives to illustrate 3Y planning. A 3Y solver could also choose the same two-axis finish. Moves alone cannot identify the solver's mental classification, and fewer turns may take longer." />{' '}
      <a href={ivyVideoUrl('method', 211)} target="_blank" rel="noreferrer"><T zh="蛋小泽讲解 3Y 全预判" en="Original explanation of 3Y planning" /></a>
    </p>
  </section>;
}

export function RecognitionDrills() {
  return <section id="ivy63-drills">
    <h3><T zh="挡住答案，先自己判断" en="Try these before revealing the answers" /></h3>
    <p><T zh="先读两角三心，报出起手，再完整拧一遍。下面两题是本站练习，配色与动画一致。" en="Read the two corners and three centers, predict the first turn and execute. These two CubeRoot drills use the replay colors." /></p>
    <div className="ivy-3y-recognition ivy-63-comparison">
      <div>
        <h4><T zh="一、能套用第 2 例的四步吗？" en="1. Does solve 2's four-turn finish work?" /></h4>
        <div className="ivy-3y-case-diagram" role="img" aria-label={tr({ zh: '第一题打乱', en: 'First drill' })}>
          <ScramblePreview2D event="ivy" scramble="L' R" size={128} />
        </div>
        <details className="ivy-3y-details">
          <MoreToggle as="summary"><T zh="看第 1 题答案" en="Reveal answer 1" /></MoreToggle>
          <p><T zh="顶面和白色中心的位置都与第 2 例做底后相同。再看前面中心，它是橙色，应该去左面。读作 LB / RLB，第 2 例是 LB / RBF。这次只需两步。" en="The top face and white center match solve 2 after its opening. But the front center is orange and belongs on the left. Read LB / RLB. Solve 2 was LB / RBF. This finish takes just two turns." /></p>
          <Link href={practiceLink("L' R", "R' L")} prefetch={false}><code>R' L</code></Link>
        </details>
      </div>
      <div>
        <h4><T zh="二、先做底，能接哪条熟悉的收尾？" en="2. Which finish follows the opening?" /></h4>
        <div className="ivy-3y-case-diagram" role="img" aria-label={tr({ zh: '第二题打乱', en: 'Second drill' })}>
          <ScramblePreview2D event="ivy" scramble="R' L R L' D'" size={128} />
        </div>
        <details className="ivy-3y-details">
          <MoreToggle as="summary"><T zh="看第 2 题答案" en="Reveal answer 2" /></MoreToggle>
          <p><T zh="右面黄色中心挨着右前下角的黄色，D 一起送下。此时读 UU / BFR，前、右、下三面已好，和第 1 例第二步后相同。接上 → 后 → 左的三心换。" en="The yellow center and corner sticker on the right go down together with D. Read UU / BFR. Front, right and bottom are complete, just like solve 1 after two turns. Cycle top → back → left." /></p>
          <Link href={practiceLink("R' L R L' D'", "D L R' L' R")} prefetch={false}><code>D L R' L' R</code></Link>
        </details>
      </div>
    </div>
  </section>;
}
