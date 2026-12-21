'use client';

/**
 * /scramble/solver — 统一「求解」路由,按 ?event= 分发到对应求解器:
 *   event=333(或缺省) → 3×3 cubeopt 最优解(_Cube3Solver,全站唯一发 COOP/COEP 的文档,
 *                        需 SharedArrayBuffer)
 *   event=222 → 2×2 最优解(_Cube2Solver = PuzzleOptimalSolver + 画状态画板;打乱走 Rust WASM,
 *               画出来的状态走纯 TS 本地精确表 lib/pocket-facelet)
 *   event=skewb → PuzzleOptimalSolver + 画状态求解(_SkewbSolver,纯 TS 全空间 3,149,280 态精确表)
 *   event=pyram → PuzzleOptimalSolver + 画状态求解(_PyraSolver,纯 TS 核心 933,120 态精确表 + 尖块 DP)
 *   event=sq1 → SQ1 两阶段近最优解(_Sq1Solver,纯 TS,无 worker)
 *   event=clock → 魔表可证最优解(_ClockSolver,纯 TS,前后各一张 Z12^4 表,无 worker)
 *   event=ivy → 枫叶魔方整解最优(_IvySolver,纯 TS,29,160 态全图 BFS,无 worker)
 *   event=133 → 1×3×3 花型整解最优(_FloppySolver,纯 TS,192 态全图 BFS,无 worker)
 *   event=223 → 2×2×3 整解最优(_Cuboid223Solver,纯 TS,241,920 态全图 BFS,无 worker)
 *   event=233 → 2×3×3 多米诺整解最优(_Cuboid233Solver,纯 TS,IDA*+max(角,棱)PDB 单实例最优,无 worker)
 *   event=334 → 3×3×4 求解(_Cuboid334Solver,纯 TS,浅态 IDA* 可证最优 / 深态贪心兜底有效有界,无 worker)
 *   event=335 → 3×3×5 求解(_Cuboid335Solver,纯 TS,两阶段约简近最优 / 浅态可证最优,无 worker)
 *   event=336 → 3×3×6 求解(_Cuboid336Solver,纯 TS,两阶段约简近最优 / 浅态可证最优,无 worker)
 *   event=337 → 3×3×7 求解(_Cuboid337Solver,纯 TS,两阶段约简近最优 / 浅态可证最优,无 worker)
 *   event=8p → 八数码整解最优(_Slide8Solver,纯 TS,181,440 态全图 BFS,无 worker)
 *   event=15p → 数字华容道整解最优(_Slide15Solver,纯 TS,IDA*+Walking-Distance 单实例最优,无 worker)
 *   event=sfl → Super Floppy 整解最优(_SuperFloppySolver,纯 TS,3,041,280 态全图 BFS,无 worker)
 *   event=ufo → UFO 整解最优(_UfoSolver,纯 TS,60,480 态全图 BFS,无 worker)
 *   event=cm2 → Cmetrick Mini 整解最优(_Cm2Solver,纯 TS,165,888 态全图 BFS,无 worker)
 *   event=cm3 → Cmetrick(3×3 球阵)求解(_Cm3Solver,纯 TS,从零构造式约简,有界非最优,无 worker)
 *   event=dmd → 钻石(八面体)整解最优(_DiamondSolver,纯 TS,138,240 态全图 BFS,无 worker)
 *   event=gear → 齿轮魔方整解最优(_GearSolver,纯 TS,41,472 态全图 BFS,无 worker)
 *   event=mpyrso → 大金字塔(随态)近最优(_MpyrSolver,wrap cstimer 两阶段 solver via worker,采样分布)
 *   event=dino → 恐龙魔方(随态)近最优(_DinoSolver,wrap cstimer dino solver via worker,采样分布)
 *   event=crz3a → 疯狂 3×3 近最优(_Crz3aSolver,复用站内 kociemba 两阶段 solver,标准三阶,采样分布)
 *   event=bic → 联体魔方整解最优(_BicSolver,纯 TS,1,108,800 态全图 BFS,异步构建,无 worker)
 *
 * COEP 只在 ?event=333(或缺省 event)时下发,见 next.config.ts headers() 的 has/missing
 * 条件匹配 —— 其余 event 是普通文档,rust-cross worker + 跨域表照常工作。COEP 是文档级的,
 * 软导航不换头,所以**跨 333 边界**的项目切换由 SolveTabs 用原生 <a> 硬导航(整页重载)
 * 触发,文档才会拿到/卸掉 COEP;非 333 之间(222↔pyram↔skewb↔sq1)是同一个无 COEP 文档,
 * 软导航即可。各求解器 next/dynamic 懒载,保持分包(进 222 不拉 cubeopt 大 bundle)。
 *
 * 裸 /scramble/solver = 默认 3×3(向后兼容旧链接)。三阶分布是最优解右侧的独立子标签,
 * ?event=333&tool=distribution 复用 /scramble/stats 的 ScrambleStatsPage(embedded 模式,
 * URL 键加 d 前缀避撞)。非三阶项目没有这排子标签,仍保留页底懒挂载的分布区。
 */

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { SPEC_BY_EVENT } from './_puzzle-specs';
import LazyVisible from '@/components/LazyVisible';
import { ClientLoadStatus } from '@/components/StartupStatus';
import SolveTabs from '../_components/SolveTabs';

const Loading = () => <ClientLoadStatus />;

// 分布区(下半区)懒载:ssr:false + 只在 LazyVisible 滚入视口后才挂,既不进首屏 bundle,
// 也不在首屏跑分布的现场求解。
const ScrambleStatsPage = dynamic(() => import('../stats/ScrambleStats'), { ssr: false, loading: Loading });

function Cube3Loading() {
  const scramble = useSearchParams().get('scramble')?.replace(/_/g, ' ').trim() || undefined;
  return (
    <div className="cubeopt-page">
      <SolveTabs puzzle="3x3" mode="solve" sub="optimal" scramble={scramble} />
      <Loading />
    </div>
  );
}

const Cube3Solver = dynamic(() => import('./_Cube3Solver'), { ssr: false, loading: Cube3Loading });
const Cube2Solver = dynamic(() => import('./_Cube2Solver'), { ssr: false, loading: Loading });
const Sq1Solver = dynamic(() => import('./_Sq1Solver'), { ssr: false, loading: Loading });
const Sq2Solver = dynamic(() => import('./_Sq2Solver'), { ssr: false, loading: Loading });
const Ssq1Solver = dynamic(() => import('./_Ssq1Solver'), { ssr: false, loading: Loading });
const BsqSolver = dynamic(() => import('./_BsqSolver'), { ssr: false, loading: Loading });
const ClockSolver = dynamic(() => import('./_ClockSolver'), { ssr: false, loading: Loading });
const SkewbSolver = dynamic(() => import('./_SkewbSolver'), { ssr: false, loading: Loading });
const PyraSolver = dynamic(() => import('./_PyraSolver'), { ssr: false, loading: Loading });
const IvySolver = dynamic(() => import('./_IvySolver'), { ssr: false, loading: Loading });
const FloppySolver = dynamic(() => import('./_FloppySolver'), { ssr: false, loading: Loading });
const Cuboid223Solver = dynamic(() => import('./_Cuboid223Solver'), { ssr: false, loading: Loading });
const Cuboid233Solver = dynamic(() => import('./_Cuboid233Solver'), { ssr: false, loading: Loading });
const Cuboid334Solver = dynamic(() => import('./_Cuboid334Solver'), { ssr: false, loading: Loading });
const Cuboid335Solver = dynamic(() => import('./_Cuboid335Solver'), { ssr: false, loading: Loading });
const Cuboid336Solver = dynamic(() => import('./_Cuboid336Solver'), { ssr: false, loading: Loading });
const Cuboid337Solver = dynamic(() => import('./_Cuboid337Solver'), { ssr: false, loading: Loading });
const Slide8Solver = dynamic(() => import('./_Slide8Solver'), { ssr: false, loading: Loading });
const Slide15Solver = dynamic(() => import('./_Slide15Solver'), { ssr: false, loading: Loading });
const SuperFloppySolver = dynamic(() => import('./_SuperFloppySolver'), { ssr: false, loading: Loading });
const UfoSolver = dynamic(() => import('./_UfoSolver'), { ssr: false, loading: Loading });
const Cm2Solver = dynamic(() => import('./_Cm2Solver'), { ssr: false, loading: Loading });
const Cm3Solver = dynamic(() => import('./_Cm3Solver'), { ssr: false, loading: Loading });
const HeliSolver = dynamic(() => import('./_HeliSolver'), { ssr: false, loading: Loading });
const HelicvSolver = dynamic(() => import('./_HelicvSolver'), { ssr: false, loading: Loading });
const CticoSolver = dynamic(() => import('./_CticoSolver'), { ssr: false, loading: Loading });
const DiamondSolver = dynamic(() => import('./_DiamondSolver'), { ssr: false, loading: Loading });
const BabyFtoSolver = dynamic(() => import('./_BabyFtoSolver'), { ssr: false, loading: Loading });
const GearSolver = dynamic(() => import('./_GearSolver'), { ssr: false, loading: Loading });
const MpyrSolver = dynamic(() => import('./_MpyrSolver'), { ssr: false, loading: Loading });
const DinoSolver = dynamic(() => import('./_DinoSolver'), { ssr: false, loading: Loading });
const Crz3aSolver = dynamic(() => import('./_Crz3aSolver'), { ssr: false, loading: Loading });
const BicSolver = dynamic(() => import('./_BicSolver'), { ssr: false, loading: Loading });
const Sia123Solver = dynamic(() => import('./_Sia123Solver'), { ssr: false, loading: Loading });
const Sia222Solver = dynamic(() => import('./_Sia222Solver'), { ssr: false, loading: Loading });
const PuzzleOptimalSolver = dynamic(
  () => import('../_components/PuzzleOptimalSolver').then((m) => ({ default: m.PuzzleOptimalSolver })),
  { ssr: false, loading: Loading },
);

function SolverDispatch({ event }: { event: string }) {
  if (event === '222') return <Cube2Solver />;
  if (event === 'sq1') return <Sq1Solver />;
  if (event === 'sq2') return <Sq2Solver />;
  if (event === 'ssq1') return <Ssq1Solver />;
  if (event === 'bsq') return <BsqSolver />;
  if (event === 'clock') return <ClockSolver />;
  if (event === 'skewb') return <SkewbSolver />;
  if (event === 'pyram') return <PyraSolver />;
  if (event === 'ivy') return <IvySolver />;
  if (event === '133') return <FloppySolver />;
  if (event === '223') return <Cuboid223Solver />;
  if (event === '233') return <Cuboid233Solver />;
  if (event === '334') return <Cuboid334Solver />;
  if (event === '335') return <Cuboid335Solver />;
  if (event === '336') return <Cuboid336Solver />;
  if (event === '337') return <Cuboid337Solver />;
  if (event === '8p') return <Slide8Solver />;
  if (event === '15p') return <Slide15Solver />;
  if (event === 'sfl') return <SuperFloppySolver />;
  if (event === 'ufo') return <UfoSolver />;
  if (event === 'cm2') return <Cm2Solver />;
  if (event === 'cm3') return <Cm3Solver />;
  if (event === 'heli') return <HeliSolver />;
  if (event === 'helicv') return <HelicvSolver />;
  if (event === 'ctico') return <CticoSolver />;
  if (event === 'dmd') return <DiamondSolver />;
  if (event === 'baby_fto') return <BabyFtoSolver />;
  if (event === 'gear') return <GearSolver />;
  if (event === 'mpyrso') return <MpyrSolver />;
  if (event === 'dino') return <DinoSolver />;
  if (event === 'crz3a') return <Crz3aSolver />;
  if (event === 'bic') return <BicSolver />;
  if (event === 'sia123') return <Sia123Solver />;
  if (event === 'sia222') return <Sia222Solver />;
  const spec = SPEC_BY_EVENT[event];
  // key={event} 让非 333 之间软切换时干净 remount(换 spec/池,不留旧状态)。
  if (spec) return <PuzzleOptimalSolver key={event} spec={spec} />;
  // 333 或未知 event → 3×3 cubeopt(COEP / SAB)
  return <Cube3Solver />;
}

function SolverPageContent() {
  const searchParams = useSearchParams();
  const event = searchParams.get('event') ?? '333';
  const distributionActive = event === '333' && searchParams.get('tool') === 'distribution';

  if (distributionActive) {
    const carriedScramble = searchParams.get('scramble')?.replace(/_/g, ' ').trim() || undefined;
    return (
      <div className="scramble-dist-embed scramble-dist-tab">
        <SolveTabs puzzle="3x3" mode="solve" sub="distribution" scramble={carriedScramble} />
        <ScrambleStatsPage embedded />
      </div>
    );
  }

  return (
    <>
      <SolverDispatch event={event} />
      {event !== '333' && (
        <LazyVisible className="scramble-dist-embed">
          <ScrambleStatsPage embedded />
        </LazyVisible>
      )}
    </>
  );
}

export default function ScrambleSolverPage() {
  return (
    <Suspense fallback={<Loading />}>
      <SolverPageContent />
    </Suspense>
  );
}
