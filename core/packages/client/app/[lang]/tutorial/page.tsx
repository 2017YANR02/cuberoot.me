'use client';

import { MIRROR_CROSS_HREF, SITE_DIRECTORY_TEXTS } from '@cuberoot/shared/site-directory';
import MoreToggle from '@/components/MoreToggle';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import BackHome from '@/components/BackHome';
import AlgCard from '@/components/AlgCard';
import { VisualCube } from '@/components/VisualCube';
import { renderFtoEifSvg } from '@/lib/fto-eif-image';
import AlgPuzzlePicker from '@/components/AlgPuzzlePicker';
import { useIsAdmin } from '@/lib/auth-store';
import dynamic from 'next/dynamic';
import Link from '@/components/AppLink';
import { T, tr } from '@/i18n/tr';
import { ArrowRight, Check, Play } from '@app-foundation/icons/lucide';
import { MIRROR_DEFAULT_COLOR, layerThickness } from '@/components/puzzle-models/mirror/mirrorGeometry';
import { Axis, buildSimpleOptions } from '@cuberoot/visualcube';
import { FM_FIXED_COLOR, FM_IGNORED } from '@cuberoot/puzzle-render-core/engine/nxn/stickering';
import { resolveStageMaskFn, stageStickerColors } from '@cuberoot/puzzle-render-core/engine/nxn/vcStageMask';
import { useParams } from 'next/navigation';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { lazy, Suspense, useState } from 'react';
import { ContentSkeleton } from '@/components/ContentSkeleton';
import { useHashHighlight } from '@/hooks/useHashHighlight';
import '../alg/alg.css';
import './tutorial.css';

const AlgPlayer = dynamic(() => import('@/components/AlgPlayer/AlgPlayer'));
// Load just the selected lesson without next/dynamic's stale script preloads in dev.
const Ivy3YGuide = lazy(() => import('./_Ivy3YGuide'));
const Ivy63Guide = lazy(() => import('./_Ivy63Guide'));

const FOUR_CENTER_SETUP = "D' B' D B L' R' L R";
// Highlight only the top edge sticker on the front face (F2).
const PREDICT_COVER_FACELETS = 'd'.repeat(18) + 'dgddddddd' + 'd'.repeat(27);
// White down, green front. Keep the solved bottom layer and all six centers.
const LBL_COVER_FACELETS = [
  'ddddydddd', // U
  'ddddodooo', // R
  'ddddgdggg', // F
  'wwwwwwwww', // D
  'ddddrdrrr', // L
  'ddddbdbbb', // B
].join('');
// The Yau lesson's three-edge checkpoint, reoriented with white in front and the gap up.
const YAU_COVER_FACELETS = [
  'dddddgoddbbddddd', // U
  'ddddbbodbroddddd', // R
  'ddddwwwwwwwwdwwd', // F
  'drrddogddrgddddd', // D
  'dddddrggdrbgdddd', // L
  'dddddyyddyyddddd', // B
].join('');
const YAU_COVER_COLORS = buildSimpleOptions({ pzl: 4, fc: YAU_COVER_FACELETS }).stickerColors
  ?.map((color, index) => YAU_COVER_FACELETS[index] === 'd' ? FM_FIXED_COLOR[FM_IGNORED]! : color);
const FOUR_CENTER_MOVES = ["R'", "L'", 'R', 'L', "B'", "D'", 'B', 'D'] as const;

function FourCenterGuide() {
  const [step, setStep] = useState<number | null>(null);
  const alg = step === null ? FOUR_CENTER_MOVES.join(' ') : FOUR_CENTER_MOVES[step];
  const setup = step === null
    ? FOUR_CENTER_SETUP
    : [FOUR_CENTER_SETUP, ...FOUR_CENTER_MOVES.slice(0, step)].join(' ');

  return (
    <section className="tutorial-four-center">
      <h2><T zh="四心法" en="Four-center method" /></h2>
      <div className="tutorial-four-center-progress" aria-hidden="true">
        <strong>4</strong><ArrowRight /><strong>3</strong><ArrowRight /><Check />
      </div>

      <div className="tutorial-four-center-player">
        <AlgPlayer
          puzzle="ivy"
          set=""
          setup={setup}
          alg={alg}
          autoPlay
          loop
          controlMode="replay"
          moveDurationMs={700}
          fillPane
        />
      </div>

      <div className="tutorial-four-center-actions">
        <button
          type="button"
          className={`tutorial-four-center-play${step === null ? ' is-active' : ''}`}
          aria-pressed={step === null}
          aria-label={tr({ zh: '连续播放全部八步', en: 'Play all eight moves' })}
          title={tr({ zh: '连续播放全部八步', en: 'Play all eight moves' })}
          onClick={() => setStep(null)}
        >
          <Play size={17} fill="currentColor" aria-hidden="true" />
          <span>1–8</span>
        </button>

        <div className="tutorial-four-center-sequence">
          {[FOUR_CENTER_MOVES.slice(0, 4), FOUR_CENTER_MOVES.slice(4)].map((cycle, cycleIndex) => (
            <div className="tutorial-four-center-cycle" key={cycleIndex}>
              {cycle.map((move, index) => {
                const moveIndex = cycleIndex * 4 + index;
                return (
                  <button
                    type="button"
                    className={`tutorial-four-center-step${step === moveIndex ? ' is-active' : ''}`}
                    aria-pressed={step === moveIndex}
                    aria-label={tr({
                      zh: `第 ${moveIndex + 1} 步：${move}`,
                      en: `Step ${moveIndex + 1}: ${move}`,
                    })}
                    title={tr({
                      zh: `第 ${moveIndex + 1} 步：${move}`,
                      en: `Step ${moveIndex + 1}: ${move}`,
                    })}
                    onClick={() => setStep(moveIndex)}
                    key={`${move}-${moveIndex}`}
                  >
                    <span>{moveIndex + 1}</span>
                    <code>{move}</code>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Resolve cross-lesson fragments after the selected article has mounted.
function IvyLesson({ method }: { method: '3y' | '63' }) {
  useHashHighlight({ block: 'start' });
  return method === '63' ? <Ivy63Guide /> : <Ivy3YGuide />;
}

function IvyTutorial() {
  const [method, setMethod] = useQueryState('method',
    parseAsStringEnum<'3y' | '63'>(['3y', '63']).withDefault('3y').withOptions({ history: 'push' }));
  const [showBasics, setShowBasics] = useState(false);
  return (
    <>
      <div className="tutorial-ivy-method">
        <LiquidGlassChips<'3y' | '63'>
          ariaLabel={tr({ zh: '枫叶解法', en: 'Ivy Cube method' })}
          value={method}
          onChange={value => void setMethod(value)}
          items={[
            { value: '3y', label: tr({ zh: '3Y 法', en: '3Y method' }) },
            { value: '63', label: tr({ zh: '63 法', en: '63 method' }) },
          ]}
        />
      </div>
      <Suspense fallback={<ContentSkeleton />}>
        <IvyLesson key={method} method={method} />
      </Suspense>
      <details className="tutorial-article tutorial-basics" onToggle={event => setShowBasics(event.currentTarget.open)}>
        <MoreToggle as="summary"><T zh="入门复原与其他方法" en="Beginner solving and other methods" /></MoreToggle>
        {showBasics && <div className="tutorial-basics-content">
      <p className="tutorial-lead">
        <T
          zh="枫叶魔方只有四个可转角和六个中心。每次转角都会改变一个外角，并循环它周围的三个中心；入门解法就是先复原四个外角，再处理六个中心。"
          en="The Ivy Cube has four turning corners and six centers. Each turn changes one outer corner and cycles its three neighboring centers. The beginner method solves the four outer corners first, then the six centers."
        />
      </p>

      <section>
        <h2><T zh="1. 记号" en="1. Notation" /></h2>
        <p>
          <T
            zh="R、L、D、B 表示四个可转角，字母后面的撇号表示反向转动。拖动魔方可换视角，也可以直接手拧。"
            en="R, L, D, and B name the four turning corners. A prime mark means the inverse turn. Drag to change the view or turn the puzzle directly."
          />
        </p>
        <div className="tutorial-demo">
          <AlgPlayer
            puzzle="ivy"
            set=""
            alg="R L D B"
            startSolved
            interactionMode="turn"
            size={300}
          />
        </div>
      </section>

      <section>
        <h2><T zh="2. 复原四个外角" en="2. Solve the four outer corners" /></h2>
        <ol>
          <li><T zh="找两个带有同一种颜色的外角，把这个共同色转到同一面。" en="Find two outer corners that share a color and twist them so that color faces the same side." /></li>
          <li><T zh="把这一面转到底面，再转动另外两个外角，让它们的共同色朝上。" en="Put that face on the bottom, then twist the other two outer corners so their shared color faces up." /></li>
          <li><T zh="在这套 R / L / D / B 记号中，四个外角的位置固定，只需调整方向；完成后先不要再单独转角，后面的四步公式会自动保护角块。" en="With this R / L / D / B move set, the four outer corners have fixed positions, so only their orientation matters. Once solved, avoid isolated corner turns; the four-move sequences below preserve them." /></li>
        </ol>
      </section>

      <section>
        <h2><T zh="3. 复原两个相对面的中心" en="3. Solve two opposite centers" /></h2>
        <p>
          <T
            zh="先找底面颜色的中心。把它放进下面公式所循环的三个位置之一，用顺换或逆换送到底面；底面完成后放在下面保护，再用同样方法复原顶面中心。"
            en="Find the bottom-color center and place it in one of the three positions cycled by the sequence below. Use the forward or reverse cycle to send it to the bottom. Keep the solved face down, then solve the opposite center the same way."
          />
        </p>
      </section>

      <section>
        <h2><T zh="4. 完成侧面中心" en="4. Finish the side centers" /></h2>
        <p>
          <T
            zh="下面的四步会循环三个中心，同时让两个参与转动的角回到原方向。反方向就使用它的逆公式。先转动整个魔方，把要循环的三个中心放到动画所示位置。"
            en="The four moves below cycle three centers while returning both turning corners to their original orientation. Use the inverse for the other direction. Reorient the whole puzzle first so the three target centers match the animated positions."
          />
        </p>
        <div className="tutorial-alg-row">
          <div className="tutorial-demo">
            <AlgPlayer puzzle="ivy" set="" alg="R' L' R L" startSolved size={300} />
          </div>
          <div className="tutorial-alg-copy">
            <p><T zh="三心顺换" en="Three-center cycle" /></p>
            <code>R&apos; L&apos; R L</code>
            <p><T zh="反方向" en="Reverse direction" /></p>
            <code>L&apos; R&apos; L R</code>
            <Link
              href="/sim?puzzle=ivy&alg=R%27%20L%27%20R%20L&anchor=start"
              prefetch={false}
              className="tutorial-sim-link"
            >
              <T zh="在完整模拟器中打开" en="Open in the full simulator" /> <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
        <p className="tutorial-note">
          <T
            zh="若三个待换中心位于彼此相邻的三个面，可用 R L' R' L。它同样只循环三个中心，不会破坏已经复原的外角；仍需对齐持握并确认循环方向。"
            en="If the three displaced centers lie on three mutually adjacent faces, use R L' R' L. It cycles only those centers without disturbing the solved corners; match the holding orientation and cycle direction."
          />
        </p>
        <div className="tutorial-demo">
          <AlgPlayer puzzle="ivy" set="" alg="R L' R' L" startSolved size={300} />
        </div>
      </section>

      <FourCenterGuide />

      <section>
        <h2><T zh="进阶：邻心法" en="Advanced: neighboring-center method" /></h2>
        <p>
          <T
            zh="邻心法是另一套公开的提速思路：观察时先规划约四步的第一阶段，再按中心是否已经连色、能否直接插入来判断后半程。它与本页介绍的 3Y 系列、63 法分别有自己的来源。"
            en="The neighboring-center method is a separate public speedsolving approach: plan an approximately four-move first phase during inspection, then classify the remainder by connected colors and direct insertions. It has its own source, distinct from the 3Y series and the 63 method."
          />
        </p>
        <p className="tutorial-note">
          <T zh="公开视频给出的六类后半程情况：" en="The public video lists six second-phase cases:" />
        </p>
        <ol>
          <li><T zh="单角翻：6/36，约 7 步。" en="Single-corner twist: 6/36, about 7 moves." /></li>
          <li><T zh="有连色且能直接插入：12/36，约 3 步。" en="Connected colors with a direct insertion: 12/36, about 3 moves." /></li>
          <li><T zh="有连色但不能直接插入：6/36，约 4 步。" en="Connected colors without a direct insertion: 6/36, about 4 moves." /></li>
          <li><T zh="无连色但能直接插入：6/36，约 6 步。" en="No connected colors, but a direct insertion is available: 6/36, about 6 moves." /></li>
          <li><T zh="无连色且不能直接插入：3/36，约 7 步。" en="No connected colors and no direct insertion: 3/36, about 7 moves." /></li>
          <li><T zh="跳步：3/36，0 步。" en="Skip: 3/36, 0 moves." /></li>
        </ol>
        <p className="tutorial-note">
          <T
            zh="作者给出的估算含 AUF 后约为 9.08 步。练习时先只做识别：完成第一阶段后，立即报出“有连/无连”和“能插/不能插”，再开始转动；熟练后才追求全程无转体。"
            en="The author estimates about 9.08 moves including AUF. Begin by drilling recognition only: after the first phase, call out “connected/not connected” and “direct/not direct” before turning. Add rotationless execution only after recognition is reliable."
          />
        </p>
      </section>

      <footer className="tutorial-sources">
        <span><T zh="调查来源" en="Research sources" /></span>
        <a href="https://ramkrishna-js.github.io/learn-cube/puzzles/ivy-cube/" target="_blank" rel="noreferrer">Learn Cube</a>
        <a href="https://1hrbld.tw/maple-cube-tutorial/" target="_blank" rel="noreferrer"><T zh="一小时学盲解" en="1hrBLD" /></a>
        <a href="https://cube.pinpincuber.com/%E5%A5%87%E8%97%9D%E9%AD%94%E6%96%B9%E6%A0%BC%E6%A5%93%E8%91%89%E8%A7%A3%E6%B3%95%E6%95%99%E5%AD%B8/" target="_blank" rel="noreferrer"><T zh="中心结构图解" en="Center patterns" /></a>
        <a href="https://www.bilibili.com/video/BV1iwbrzPEi6/" target="_blank" rel="noreferrer"><T zh="四心换识别" en="Four-center recognition" /></a>
        <a href="https://www.bilibili.com/video/BV1oFy7BHEtR/" target="_blank" rel="noreferrer"><T zh="邻心法公开视频" en="Neighboring-center video" /></a>
      </footer>
        </div>}
      </details>
    </>
  );
}

const AVAILABLE_TUTORIAL_PUZZLES = ['2x2', '3x3', '4x4', 'fto', 'ivy', 'mirror'] as const;

function TutorialHeader({ puzzle }: { puzzle?: string }) {
  const isZh = useParams()?.lang === 'zh';
  const isAdmin = useIsAdmin();
  return (
    <header className="alg-cat-header alg-cat-header--puzzle tutorial-catalog-header">
      <div className="alg-puzzle-back-row"><BackHome /></div>
      <h1 className="alg-cat-title"><T zh="教程" en="Tutorials" /></h1>
      {puzzle && <AlgPuzzlePicker
        current={puzzle}
        isZh={isZh}
        includeTutorialPuzzles
        allowedIds={AVAILABLE_TUTORIAL_PUZZLES}
        groupLabel={tr({ zh: '教程项目', en: 'Tutorial puzzles' })}
        linkFor={(id) => ({ href: `/tutorial?puzzle=${id}` })}
      />}
      {isAdmin && (
        <Link href="/tutorial-legacy" prefetch={false} className="alg-back">
          <T zh="旧版教程" en="Legacy tutorials" /> <ArrowRight size={14} aria-hidden="true" />
        </Link>
      )}
    </header>
  );
}

function MirrorCrossCover() {
  // Draw the solved top face using the simulator's actual cut positions.
  const widths = layerThickness(3, 0);
  const depths = layerThickness(3, 2);
  return (
    <svg width="112" height="112" viewBox="0 0 3 3" aria-hidden="true">
      {depths.map((height, row) => widths.map((width, col) => (
        <rect key={row * 3 + col} x={widths.slice(0, col).reduce((a, b) => a + b, 0)}
          y={depths.slice(0, row).reduce((a, b) => a + b, 0)}
          width={width} height={height} rx={0.07} stroke="var(--background)" strokeWidth={0.045}
          fill={row === 1 || col === 1 ? MIRROR_DEFAULT_COLOR : FM_FIXED_COLOR[FM_IGNORED]} />
      )))}
    </svg>
  );
}

function TutorialContent() {
  const [puzzle] = useQueryState('puzzle', parseAsStringEnum([...AVAILABLE_TUTORIAL_PUZZLES]).withDefault('3x3'));
  return (
    <>
      <TutorialHeader puzzle={puzzle} />
      {puzzle === 'mirror' && <section>
        <h2><T zh="镜面魔方教程" en="Mirror Cube tutorials" /></h2>
        <div className="tutorial-methods">
          <AlgCard href={MIRROR_CROSS_HREF}
            prefetch={false} thumb={<MirrorCrossCover />}
            title={<T zh="镜面训练" en="Mirror Cube Practice" />}
            sub={<T zh="找十字、第一层角块和第二层棱块" en="Find the cross, first-layer corners and middle edges." />} />
        </div>
      </section>}
      {puzzle === 'ivy' ? <IvyTutorial /> : null}
      {puzzle === '2x2' && <div className="tutorial-methods">
        <AlgCard href="/tutorial/2x2-lbl" prefetch={false}
          thumb={<VisualCube setup="z2 y'" view="iso" puzzleSize={2} size={112} local
            alt={tr({ zh: '六面复原的二阶魔方', en: 'Solved 2×2 cube' })} />}
          title={<T zh="层先法" en="Layer by Layer" />}
          sub={<T zh="从底层到顶层，分步学会六面复原" en="Learn to solve the cube, one layer at a time" />} />
        <AlgCard href="/tutorial/2x2-fl" prefetch={false}
          thumb={<VisualCube view="f2l" puzzleSize={2} size={112} local
            alt={tr({ zh: '第一层复原、顶层淡化的二阶魔方', en: '2×2 cube with the first layer solved and the top layer muted' })} />}
          title={<T zh="第一层" en="First Layer" />}
          sub={<T zh="先拼角对，再用一条公式复原第一层" en="Build a corner pair, then solve the first layer with one algorithm" />} />
        <AlgCard href="/tutorial/2x2-eg" prefetch={false}
          thumb={<VisualCube algorithm="R U R' U R U2 R'" view="pll" puzzleSize={2} size={112} local scheme="ygrwbo"
            alt={tr({ zh: '右鱼盘面', en: 'Sune case' })} />}
          title={<T zh="EG 法" en="EG Method" />}
          sub={<T zh="先拼一面，再识别 CLL、EG-1 或 EG-2" en="Build one face, then recognize CLL, EG-1 or EG-2" />} />
      </div>}
      {puzzle === '3x3' && <div className="tutorial-methods">
        <AlgCard href="/tutorial/lbl" prefetch={false}
          thumb={<VisualCube view="iso" faceletColors={LBL_COVER_FACELETS} size={112} local
            alt={tr({ zh: '三阶魔方底层已复原，上两层仅中心块保留原色', en: '3×3 cube with the bottom layer solved and only the centers in color on the upper two layers' })} />}
          title={<T zh="层先法" en="LBL" />}
          sub={<T zh="从小花到六面复原" en="From daisy to solved cube" />} />
        <AlgCard href="/tutorial/3x3-cross" prefetch={false}
          thumb={<VisualCube view="iso" faceletColors={['ddddydddd', 'ddddoddod', 'ddddgddgd', 'dwdwwwdwd', 'ddddrddrd', 'ddddbddbd'].join('')}
            viewportRotations={[[Axis.Y, 32], [Axis.X, 27]]} size={112} local
            alt={tr({ zh: '白色底十字', en: 'White cross on the bottom' })} />}
          title={<T zh="进阶十字" en="Advanced Cross" />}
          sub={<T zh="用更短、更顺手的解法，在观察时想完整个十字" en="Plan a short, smooth cross during inspection" />} />
        <AlgCard href="/dev/solvers/xcross-ranking" prefetch={false}
          thumb={<VisualCube view="iso" faceletColors={['ddddwdddd', 'dddrrdrrd', 'dddgggggg', 'yyyyyydyd', 'ddddoodoo', 'ddddbddbd'].join('')}
            viewportRotations={[[Axis.Y, 32], [Axis.X, 32]]} size={112} local
            alt={tr({ zh: '底十字和前面两组角棱对', en: 'A cross and both front pairs' })} />}
          title={<T zh="十字课堂" en="Cross Lab" />}
          sub={<T zh="从十字练到 XCross 和 XXCross，试试自己的打乱" en="Learn Cross, XCross and XXCross with your own scramble" />} />
        <AlgCard href="/tutorial/f2l" prefetch={false}
          thumb={<VisualCube setup="z2 y' R U R'" view="iso"
            stickerColors={stageStickerColors(3, resolveStageMaskFn(3, 'F2LPair', "z2 y'"))} size={112} local
            alt={tr({ zh: 'F2L 三步基态 A+，顶层角棱对等待放入右前槽', en: 'F2L case A+ with a pair on top ready for the front-right slot' })} />}
          title={<T zh="F2L" en="F2L" />}
          sub={<T zh="从四种三步基态开始" en="Start with four three-move cases" />} />
        <AlgCard href="/f2l-orientation" prefetch={false}
          thumb={<VisualCube view="iso" faceletColors={['dddddrddd', 'dgddgdddd', 'ddddrdddd', 'ddddddddd', 'ddddbdddd', 'ddddodddd'].join('')}
            size={112} local alt={tr({ zh: '顶层红绿棱的红格与红色中心', en: 'The red top sticker and the red front center' })} />}
          title={<T zh="F2L 色向" en="F2L Orientation" />}
          sub={<T zh="跟着一条棱，学会判断色向和预判转体" en="Follow an edge and predict how rotations change its orientation" />} />
        <AlgCard href="/f2l-lookahead" prefetch={false}
          thumb={<VisualCube setup="z2 R U R' L' U2 L" view="iso"
            stickerColors={stageStickerColors(3, resolveStageMaskFn(3, 'F2L', 'z2'))} size={112} local
            alt={tr({ zh: '十字上方需要追踪的两组角棱', en: 'Two pairs to track above a solved cross' })} />}
          title={<T zh="F2L 预判与控制" en="F2L Lookahead & Control" />}
          sub={<T zh="用自己的打乱练追踪、控标态和 XCross 取舍" en="Track pairs, set up the next case and compare XCross plans" />} />
        <AlgCard href="/speed-training" prefetch={false}
          thumb={<VisualCube setup="z2 R U' R'" view="iso"
            stickerColors={stageStickerColors(3, resolveStageMaskFn(3, 'F2LPair', 'z2'))} size={112} local
            alt={tr({ zh: '十字完成后寻找下一对', en: 'Find the next pair after the cross' })} />}
          title={<T zh="魔方提速课" en="Speedcubing Class" />}
          sub={<T zh="看图选路线，动手练十字、半槽、F2L 和 OLL" en="Plan and practise crosses, half slots, F2L and OLL" />} />
        <AlgCard href="/predict" prefetch={false}
          thumb={<VisualCube view="iso" faceletColors={PREDICT_COVER_FACELETS} size={112} local
            alt={tr({ zh: '正面上方的绿色目标贴纸', en: 'Green target sticker at the top of the front face' })} />}
          title={<T {...SITE_DIRECTORY_TEXTS.predict} />}
          sub={<T zh="在脑中做完公式，找出贴纸的落点" en="Follow the moves in your head and find where the sticker lands" />} />
      </div>}
      {puzzle === 'fto' && <div className="tutorial-methods">
        <AlgCard href="/tutorial/fto-beginner" prefetch={false}
          thumb={<div aria-hidden="true" style={{ width: 112 }} dangerouslySetInnerHTML={{ __html: renderFtoEifSvg('') }} />}
          title={<T zh="FTO 入门" en="FTO for beginners" />}
          sub={<T zh="从第一块白棱到顶层收尾，跟着六步 Ben 法复原" en="Follow six Bencisco stages from the first white edge to the last triangles" />} />
        <AlgCard href="/tutorial/fto-beginner?step=speed" prefetch={false}
          thumb={<div aria-hidden="true" style={{ width: 112 }} dangerouslySetInnerHTML={{ __html: renderFtoEifSvg("R U' R' U") }} />}
          title={<T zh="FTO 进阶识别与选式" en="FTO recognition and algorithms" />}
          sub={<T zh="同一局面练第三角四选一，再学两步和一步收尾" en="Compare four pairs in one LBT position, then learn two-look and one-look finishes" />} />
      </div>}
      {puzzle === '4x4' && <div className="tutorial-methods">
        <AlgCard href="/tutorial/4x4-84" prefetch={false}
          thumb={<VisualCube view="iso" puzzleSize={4} scheme="ygrwbo" mask="center" size={112} local
            alt={tr({ zh: '中心已拼好的四阶魔方', en: '4×4 cube with solved centers' })} />}
          title={<T zh="八四法" en="8–4 Method" />}
          sub={<T zh="先拼完六个中心，再配前八棱和后四棱" en="Solve all centers, then pair eight edges and the last four" />} />
        <AlgCard href="/tutorial/4x4-beginner" prefetch={false}
          thumb={<VisualCube setup="" stickerColors={YAU_COVER_COLORS} viewportRotations={[[Axis.Y, 62], [Axis.X, -19]]}
            view="iso" puzzleSize={4} size={112} local
            alt={tr({ zh: '四阶魔方', en: '4×4 cube' })} />}
          title={<T zh="Yau 入门" en="Beginner Yau Method" />}
          sub={<T zh="提早完成底十字，后八棱用 3–2–3" en="Build the bottom cross early, then pair the remaining edges with 3–2–3" />} />
      </div>}
    </>
  );
}

export default function TutorialPage() {
  return (
    <main className="alg-root">
      <Suspense fallback={<><TutorialHeader /><ContentSkeleton variant="cards" rows={2} columns={2} /></>}>
        <TutorialContent />
      </Suspense>
    </main>
  );
}
