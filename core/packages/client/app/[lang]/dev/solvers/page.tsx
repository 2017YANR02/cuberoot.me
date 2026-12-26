'use client';

import { wrapIdentifier } from '../_shared/wrapIdentifier';
import { showcaseScramble, showcaseSolution } from '@/lib/solver-showcase';
import DevTopbar from '../_shared/DevTopbar';
/**
 * /dev/solvers — 求解器舰队看板 (矩阵版).
 * 行 = 求解器, 列 = 回填 / 吞吐 / 内存 / 表 / 浏览器; 点单元格或列头弹窗看全文 (信息零丢失).
 * 进度 (覆盖率) + 快照日期: 实时 fetch /stats/scramble/distribution.json 自动维护
 *   (管道每次被手动跑时重发布该文件 → 看板自动刷新, 无定时调度). fetch 失败回退到 curated 常量.
 * 吞吐 / 内存 / 浏览器端: curated 常量 (不在 distribution.json 里, 且为稳定特征).
 */
import { ChevronRight } from '@app-foundation/icons/lucide';
import { useEffect, useState, type ReactNode } from 'react';
import Link from '@/components/AppLink';
import { useTranslation } from 'react-i18next';
import { Cpu, Database, Gauge, HardDrive, Globe, Layers, Boxes, CircleCheck, CircleDashed, CircleDot, X } from '@app-foundation/icons/lucide';
import { statsUrl } from '@/lib/stats-base';
import { fetchPuzzleDistribution } from '@/lib/puzzle-distribution';
import { tr } from '@/i18n/tr';
import { useDialogMotion, useModalDismiss } from '@/hooks/useModalDismiss';
// 纯 TS 非 WCA 求解器舰队数据 (CI 守卫 tests/dev-solvers-fleet-sync.test.ts 锁
// NONWCA_TS 的 event 集 == CSTIMER_SOLVABLE_IDS). 数据核实自各 solver 头注 + NONWCA_PUZZLE_LOOP.md §1/§2.
import { NONWCA_TS, NATIVE_TS, NONWCA_TS_PLANNED, TS_TIER_LABEL, TS_QUALITY } from './_fleet';
import dynamic from 'next/dynamic';
import { VisualCube } from '@/components/VisualCube';
import LazyVisible from '@/components/LazyVisible';
import NativeQuickStart from './_NativeQuickStart';
import './solvers.css';

const AlgPlayer = dynamic(() => import('@/components/AlgPlayer'), { ssr: false });

const SOLVER_PREVIEW_SIZE = 208;

function SolverPreview() {
  const [play, setPlay] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 721px) and (prefers-reduced-motion: no-preference)');
    const sync = () => setPlay(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return <div className="solv-preview" style={{ width: play ? SOLVER_PREVIEW_SIZE : 84 }} aria-hidden="true" inert>
    {play ? <LazyVisible rootMargin="0px" minHeight={SOLVER_PREVIEW_SIZE} unmountWhenHidden>
      <AlgPlayer puzzle="3x3" set="" setup={showcaseScramble} alg={showcaseSolution} autoPlay loop
        size={SOLVER_PREVIEW_SIZE} moveDurationMs={700} controlMode="none" hideResetView />
    </LazyVisible> : <VisualCube view="iso" size={84} local alt="" />}
  </div>;
}

const BROWSER_TS = [...NONWCA_TS, ...NATIVE_TS].sort((a, b) => a.tier.localeCompare(b.tier));

// fetch 失败时的回退 (last-known 2026-05-30).
const FB_SNAPSHOT = '2026-05-30';
const FB_TARGET = 1_289_663;

type Status = 'complete' | 'partial' | 'seed';

interface NativeSolver {
  key: string;
  stages: number;
  fbRows: number; // 回退行数 (fetch 失败时用)
  rate: number | null; // tasks/sec, native, 16 核 (curated, 2026-05-30 实测; f2leo 系 2026-05-31); null = 未实测 (统计回填未接)
  tier: 'huge' | 'mid' | 'small';
  puzzle?: string; // 非 3x3 独立 puzzle (整魔方, 非 3x3 子阶段); 统计走 puzzle_distribution.json 新管线
  event?: string; // 非 3x3 puzzle 对应的 WCA event id (语料过滤用)
  zhWhy: string; enWhy: string;
}

// 原生分析器 (solver/target/release/*_analyzer.exe). rate 实测 (pair 2026-06-03 暖表稳态, 余 2026-05-30).
const NATIVE: NativeSolver[] = [
  { key: 'std', stages: 5, fbRows: 1_289_663, rate: 115, tier: 'huge', zhWhy: '61.38 GiB DeepSeven 加强 XXXCross / XXXXCross，并投影替代旧对角表。18 线程、1,000 条三轮样本中位耗时 2.08→0.88 秒（约快 2.36 倍），93,000 个距离值一致。倍数不含首次载入与热身。', enWhy: 'The 61.38 GiB DeepSeven table strengthens XXXCross / XXXXCross and projects exact distances for the old diagonal table. With 18 threads, the median of three 1,000-input rounds fell from 2.08 to 0.88 seconds (about 2.36×); all 93,000 distances matched. The ratio excludes initial loading and warmup.' },
  { key: 'half_xcross', stages: 4, fbRows: 0, rate: null, tier: 'huge', zhWhy: '十字加若干完整槽，再加另一槽的角或棱。逐层搜索给出四个半档的最短步数。', enWhy: 'Cross plus full slots and a corner or edge in another slot. Iterative deepening finds the shortest solution for each half stage.' },
  { key: 'daisy', stages: 1, fbRows: 1_323_255, rate: 45_000, tier: 'small', zhWhy: 'edge4 仅 190,080 态,24 个合法花瓣排列做多源 BFS;上帝之数 7,精确距离直查零搜索', enWhy: 'only 190,080 edge4 states, multi-source BFS from all 24 petal permutations; God\'s number 7, exact lookup with zero search' },
  { key: 'first_layer', stages: 2, fbRows: 0, rate: 250, tier: 'small', zhWhy: '底面 44,906,400 态全图精确 BFS,上帝之数 10；底层 258.66 亿有标号态走 IDA* + 可采纳 max-PDB,逐态严格最优,直径目前只证明 11..20', enWhy: 'First Face uses an exact full BFS over 44,906,400 states (God\'s number 10); First Layer spans 25.866 billion labelled states and uses IDA* with an admissible max-PDB, proving every queried optimum while its diameter remains bounded only to 11..20' },
  { key: 'eo', stages: 5, fbRows: 1_240_119, rate: 0.9, tier: 'huge', zhWhy: 'xxxxcross 全枚举 ~13M 节点每条, 唯一长极', enWhy: 'xxxxcross full enumeration ~13M nodes/case — the long pole' },
  { key: 'pseudo', stages: 4, fbRows: 1_289_663, rate: 390, tier: 'huge', zhWhy: '槽解耦 + 强剪枝, 最快', enWhy: 'slot-decoupled + strong pruning, fastest' },
  { key: 'pseudo_pair', stages: 4, fbRows: 1_289_663, rate: 47, tier: 'huge', zhWhy: '角槽棱槽耦合，搜索较重。4 张新联合表已建成并验解，但 1,000 条样本对照没有提速，默认保持原表集。', enWhy: 'Coupled corner and edge slots make search heavier. Four new joint tables passed correctness checks but did not improve the 1,000-input benchmark; the default keeps the original tables.' },
  { key: 'pair', stages: 4, fbRows: 1_293_570, rate: 200, tier: 'huge', zhWhy: '原生首阶段默认使用 52.2 MiB 联合表直查；1,000 条、三轮暖缓存中位耗时 0.41→0.38 秒。后续阶段保留原搜索；此分析器仍按需加入统计补缺。', enWhy: 'The native first stage now uses a 52.2 MiB exact joint table. The median of three warm 1,000-input rounds changed from 0.41 to 0.38 seconds. Later stages retain their original search; this analyzer remains opt-in for statistics backfill.' },
  { key: 'f2leo', stages: 4, fbRows: 252, rate: 31, tier: 'huge', zhWhy: 'Cross+自由棱 EO 默认查询 101.5 MiB 紧排精确表；后续阶段保留联合大表剪枝与 EO 校验。1,000 条对照距离一致，短样本耗时差异不足以证明稳定提速。', enWhy: 'Cross plus free-edge EO now uses a 101.5 MiB compact exact table. Later stages retain joint-table pruning and EO checks. Distances match on 1,000 inputs; the short timing difference does not establish a stable speedup.' },
  { key: 'pseudo_f2leo', stages: 4, fbRows: 252, rate: 81, tier: 'huge', zhWhy: '默认启用组合共享搜索深度，并复用 101.5 MiB 紧排表直查伪 Cross+EO。新增表的 1,000 条、三轮暖缓存对照：中位耗时 1.78→1.59 秒（下降 10.7%），74,400 个距离全部一致。', enWhy: 'Shared search depth across combinations is enabled, with the same 101.5 MiB compact table serving exact pseudo Cross+EO queries. Adding the table changed the median of three warm 1,000-input rounds from 1.78 to 1.59 seconds (10.7% less time); all 74,400 distances matched.' },
  { key: '333', stages: 1, fbRows: 240, rate: null, tier: 'huge', zhWhy: '日常三阶最优统计使用 Egg Solver，按物理总内存选档：至少 128 GiB 用 64G（h11/base10），64–不足 128 GiB 用 32G（h10/base10）。复用已有表、单进程常驻；本页未把独立研究基准当作日常统计吞吐。', enWhy: 'Daily optimal 3×3 statistics use Egg Solver, selected by physical RAM: 64G (h11/base10) at 128 GiB or above, and 32G (h10/base10) from 64 to below 128 GiB. Existing tables remain resident in one process; separate research benchmarks are not reported as daily throughput.' },
  { key: '222', stages: 1, fbRows: 1_297_444, rate: 1_250_000, tier: 'small', zhWhy: '2x2x2 块 (1 角 + 3 棱) 全空间仅 253,440 态, 精确距离表直查零搜索', enWhy: '2x2x2 block (corner + 3 edges) — 253,440 states total, exact distance table lookup, zero search' },
  { key: '123', stages: 2, fbRows: 1_297_444, rate: 600_000, tier: 'small', zhWhy: '桥式左桥: 1x2x2 方块 (1角+2棱, 前/后双微表) + 1x2x3 (2角+3棱, 5,322,240 态全表), 精确距离表直查零搜索', enWhy: 'Roux first block: 1x2x2 square (corner + 2 edges, front/back micro-tables) + 1x2x3 (2 corners + 3 edges, 5,322,240-state full table) — exact lookups, zero search' },
  { key: '223', stages: 1, fbRows: 1_297_444, rate: 19_000, tier: 'small', zhWhy: '彼得鲁斯法 2x2x3 (2角+5棱) 全空间 ~1.5G 态放不下全表, IDA* + max(1x2x3 全表, 角2+DB/DF 表) 可采纳下界', enWhy: 'Petrus 2x2x3 (2 corners + 5 edges) — 1.5G states, too big for a full table; IDA* with admissible h = max(1x2x3 full table, corners+DB/DF table)' },
  { key: 'eoline', stages: 2, fbRows: 1_297_444, rate: 350_000, tier: 'small', zhWhy: 'EO (2,048 态) + EOLine (294,912 态) 全空间微表, 零外部表, 精确距离直查零搜索', enWhy: 'EO (2,048 states) + EOLine (294,912 states) full-space micro-tables, zero external tables — exact lookups, zero search' },
  { key: 'dr', stages: 1, fbRows: 1_297_444, rate: 12_000, tier: 'small', zhWhy: 'DR (Kociemba phase-1) 全空间 ~2.2G 态, IDA* + max(eo×slice, co×slice) 双 ~1M 精确表, 全现场建零外部表', enWhy: 'DR (Kociemba phase 1) — ~2.2G states; IDA* with admissible h = max(eo×slice, co×slice), two ~1M exact tables built in RAM, zero external tables' },
  { key: 'htr', stages: 1, fbRows: 0, rate: null, tier: 'small', zhWhy: 'DR→HTR 条件式阶段: 输入须处于该视角 DR 态, 非 DR 出哨兵;2,822,400 坐标精确查表。统计页已接 29,400 个等权陪集的完整分布,最大最优步数 13;真题回填未接,吞吐未实测', enWhy: 'conditional DR→HTR stage: input must already be in DR for the view, non-DR yields a sentinel; exact lookup over 2,822,400 coordinates. The stats page includes the complete 29,400-coset distribution with maximum 13; competition backfill is not connected and throughput has not been measured' },
  { key: 'htr2', stages: 1, fbRows: 0, rate: null, tier: 'small', zhWhy: 'HTR→solved 收尾阶段 (G3→G4): 输入须处于 HTR 态, 非 HTR 出哨兵;全空间 663,552 态精确表查表即最优;统计口径待定未接回填, 吞吐未实测', enWhy: 'HTR→solved finish stage (G3→G4): input must already be in HTR, non-HTR yields a sentinel; 663,552-state exact table — lookups are optimal; stats wiring pending, throughput not yet measured' },
  { key: 'fr', stages: 1, fbRows: 0, rate: null, tier: 'small', zhWhy: 'HTR→FR (Floppy 还原) 条件式阶段: 输入须处于 HTR 态, 非 HTR 出哨兵;FR 坐标 = G3 中 H=⟨L2,R2,F2,B2⟩ 的右陪集索引, 全空间仅 3,456 陪集精确表查表即最优, God 数实测 11;原生只作链式求解器内核 (无独立分析器 bin), 统计未接回填, 吞吐未实测', enWhy: 'conditional HTR→FR (Floppy Reduction) stage: input must already be in HTR, non-HTR yields a sentinel; FR coord = right-coset index of H=⟨L2,R2,F2,B2⟩ within G3 — a 3,456-coset exact table, lookups are optimal, measured God\'s number 11; native side is the chain-solver core only (no standalone analyzer bin), stats wiring pending, throughput not yet measured' },
  { key: 'pocket', stages: 1, fbRows: 0, rate: null, tier: 'small', puzzle: '2x2x2', event: '222', zhWhy: '非 3x3 独立 puzzle: 2x2x2 整魔方全空间 3,674,160 态 (7!·3^6, 固定 DBL 角消整体朝向) 精确距离表查表即最优, God 数实测 11 HTM;统计走 puzzle_distribution.json 新管线, 已灌注, 吞吐未实测', enWhy: 'standalone non-3x3 puzzle: the whole 2x2x2 — full-space 3,674,160-state (7!·3^6, DBL corner fixed to kill whole-cube rotation) exact distance table, lookups are optimal, measured God\'s number 11 HTM; stats go through the new puzzle_distribution.json pipeline, poured, throughput not yet measured' },
  { key: 'pyraminx', stages: 1, fbRows: 0, rate: null, tier: 'small', puzzle: 'Pyraminx', event: 'pyram', zhWhy: '非 3x3 独立 puzzle: Pyraminx 核心 933,120 态 (6 棱偶置换 360 × 翻转 32 × 4 轴心 3^4) 精确距离表查表即最优, 总步数 = 核心最优 + 错位顶点数 (75,582,720 含顶点全空间验证), God 数实测 核心 11 / 含顶点 15;统计走 puzzle_distribution.json 新管线 (event pyram), 已灌注, 吞吐未实测', enWhy: 'standalone non-3x3 puzzle: the Pyraminx core — 933,120 states (even edge perm 360 × flips 32 × axial 3^4) exact distance table, lookups are optimal; total HTM = core optimum + misplaced tips (verified across all 75,582,720 tip-inclusive states), measured God\'s number 11 core / 15 with tips; stats go through the puzzle_distribution.json pipeline (event pyram), poured, throughput not yet measured' },
  { key: 'skewb', stages: 1, fbRows: 0, rate: null, tier: 'small', puzzle: 'Skewb', event: 'skewb', zhWhy: '非 3x3 独立 puzzle: Skewb (斜转) 整魔方全空间 3,149,280 态 (中心偶置换 360 × 双轨道角置换 12×3 × 扭转 3^5, 角 3 天然不动不扭作全局参照, 无需消整体朝向) 精确距离表查表即最优, God 数实测 11 (分布对公开数据逐项锁);统计走 puzzle_distribution.json 新管线 (event skewb), 已灌注, 吞吐未实测', enWhy: 'standalone non-3x3 puzzle: the whole Skewb — full-space 3,149,280-state (center even perms 360 × two-orbit corner perms 12×3 × twists 3^5; corner 3 never moves nor twists — a free global reference, no orientation reduction needed) exact distance table, lookups are optimal, measured God\'s number 11 (distribution locked term-by-term against published data); stats go through the puzzle_distribution.json pipeline (event skewb), poured, throughput not yet measured' },
  { key: '123x2', stages: 1, fbRows: 0, rate: 220, tier: 'mid', zhWhy: 'F2B 默认增加 1.52 GiB 对称联合表，取各子目标下界的最大值。1,000 条、三轮暖缓存中位耗时 0.42→0.15 秒（约 2.8 倍），18,600 个距离全部一致。', enWhy: 'F2B now adds a 1.52 GiB symmetry-reduced joint table and takes the maximum of its subgoal bounds. The median of three warm 1,000-input rounds changed from 0.42 to 0.15 seconds (about 2.8× faster), with all 18,600 distances matching.' },
  { key: 'sq1', stages: 1, fbRows: 0, rate: null, tier: 'huge', puzzle: 'Square-1', event: 'sq1', zhWhy: '非 3x3 独立 puzzle: Square-1 整解, 双精确口径。WCA 12c4 最优 (Sq1WcaSolver, IDA* phase-1 + 限方形子群 phase-2 收尾, 13G jsq_full 精确 phase-2 距离查表 O(1); WCA 上帝之数 D_WCA ∈ [26,27]) + slash 最优 (Sq1Solver, twist 口径只数 /, 5 张全空间投影剪枝表零盘 ~43MB 现场建, God 数 13 = Masonjones)。统计走 puzzle_distribution.json 新管线 (event sq1): WCA 12c4 全 125,605 真题已灌; slash 最优全部可证最优 (0 残留): 95.7% 由 W=2s/2s+1 免搜索证明 t=s, 余 4.3% 歧义态 (W=2s-1) 精确判定 — 最深 s=12-13 怪物由 sq1_slash_mitm 双向 BFS + decide_t (半径 ⌊s/2⌋≤6) 完备兜底, 管道自动调用', enWhy: 'standalone non-3x3 puzzle: Square-1 whole solve, two exact metrics. WCA 12c4 optimal (Sq1WcaSolver, IDA* phase-1 + square-subgroup phase-2 finish, 13G jsq_full exact phase-2 distance table O(1); WCA God\'s number D_WCA ∈ [26,27]) + slash-optimal (Sq1Solver, twist metric counting only slashes, 5 full-space projection prune tables zero-disk ~43MB built in RAM, God\'s number 13 = Masonjones). Stats go through the puzzle_distribution.json pipeline (event sq1): WCA 12c4 fully poured for all 125,605 scrambles; slash-optimal is now provably optimal with zero residual: 95.7% proven t=s via W=2s/2s+1 (no search), the remaining 4.3% ambiguous (W=2s-1) decided exactly — the deepest s=12-13 monsters cracked by sq1_slash_mitm bidirectional BFS + decide_t (radius ⌊s/2⌋≤6), auto-invoked by the pipeline' },
];

interface BrowserSolver { key: string; zhEngine: string; enEngine: string; zhLatency: string; enLatency: string; }

// 浏览器端 WASM (gen 页现算). 定性, 非精确遥测.
const BROWSER: BrowserSolver[] = [
  { key: 'std cross-step', zhEngine: '纯十字的 pt_cross (gz 50KB) 与引擎同源并行加载，安装客户端随包携带；XCross+ 的 pt_cross_C4E0 (52.2MiB) 优先读缓存，否则下载 (gz 20MB) 与现场生成竞速，完整校验后取先就绪者；mt_* 现场生成', enEngine: 'cross-only loads pt_cross (50KB gz) alongside the same-origin engine; installed clients bundle it. XCross+ uses cached pt_cross_C4E0 (52.2MiB), or races download (20MB gz) against generation and takes the first verified table; mt_* generated in-WASM', zhLatency: 'Cross 秒出;深阶段按需严格最优搜索', enLatency: 'Cross is instant; deep stages use on-demand exact search' },
  { key: 'Daisy', zhEngine: 'DaisySolverWasm (零下载,mt_edge4 + 190,080 态距离表现场建)', enEngine: 'DaisySolverWasm (zero download; mt_edge4 + 190,080-state distance table built in-WASM)', zhLatency: '全 6 花瓣色即时', enLatency: 'all 6 petal colours instant' },
  { key: 'First Layer', zhEngine: 'FirstLayerSolverWasm (下载预构建 opt_first_layer: gzip 26.3MiB / 解压 54.7MiB,移动表与 4-bit PDB 一次装载)', enEngine: 'FirstLayerSolverWasm (loads prebuilt opt_first_layer: 26.3MiB gzip / 54.7MiB raw, containing move tables and 4-bit PDBs)', zhLatency: '客户端零 BFS；装载后底面直查,底层严格最优搜索', enLatency: 'zero client-side BFS; after load, First Face is a lookup and First Layer an exact search' },
  { key: 'pair', zhEngine: 'VariantSolverWasm；XCross 表复用缓存/下载与生成竞速，其余表下载', enEngine: 'VariantSolverWasm; XCross shares the cache/download-generation race, other tables downloaded', zhLatency: '全 4 阶段 ~0.04s', enLatency: 'all 4 stages ~0.04s' },
  { key: 'eo', zhEngine: 'VariantSolverWasm；XCross 表复用缓存/下载与生成竞速，其余表下载', enEngine: 'VariantSolverWasm; XCross shares the cache/download-generation race, other tables downloaded', zhLatency: '深阶段 数十秒', enLatency: 'deep stages tens of seconds' },
  { key: 'pseudo', zhEngine: 'VariantSolverWasm；XCross 表复用缓存/下载与生成竞速，其余表下载', enEngine: 'VariantSolverWasm; XCross shares the cache/download-generation race, other tables downloaded', zhLatency: '~5s', enLatency: '~5s' },
  { key: 'pseudo_pair', zhEngine: 'VariantSolverWasm；XCross 表复用缓存/下载与生成竞速，其余表下载', enEngine: 'VariantSolverWasm; XCross shares the cache/download-generation race, other tables downloaded', zhLatency: '深阶段 数十秒', enLatency: 'deep stages tens of seconds' },
  { key: 'f2leo / pseudo_f2leo', zhEngine: 'pt_cross (gz 50KB) 与引擎同源并行加载，安装客户端随包携带；mt_* 现场生成', enEngine: 'pt_cross (50KB gz) loads alongside the same-origin engine; installed clients bundle it; mt_* generated in-WASM', zhLatency: '取决于首次加载与现场建表', enLatency: 'depends on initial loading and table generation' },
  { key: '333 整解最优 (h48)', zhEngine: 'WASM (/scramble/solver):本地 Opt1–9 表用户自备,云端 Rust Opt8 托管 7.8GB 表', enEngine: 'WASM (/scramble/solver): user-supplied Opt1–9 tables locally; Rust Opt8 with a hosted 7.8GB table in cloud mode', zhLatency: '云端 Rust Opt8 用 4 线程;本地默认桌面 opt3 243M / 手机 opt1 30M;整解 God 数最优', enLatency: 'cloud Rust Opt8 uses 4 threads; local defaults are opt3 243M on desktop / opt1 30M on mobile; whole-cube God\'s-number optimal' },
  { key: '2x2x2 block', zhEngine: 'Block222SolverWasm (零下载, ~0.7MB 现场生成)', enEngine: 'Block222SolverWasm (zero download, ~0.7MB generated in-WASM)', zhLatency: '全 6 视角即时', enLatency: 'all 6 views instant' },
  { key: '1x2x3 / 2x2x3', zhEngine: 'Roux223SolverWasm (零下载, ~0.8MB 现场生成)', enEngine: 'Roux223SolverWasm (zero download, ~0.8MB generated in-WASM)', zhLatency: '方块/2x2x2 即时; 1x2x3 与 2x2x3 首算建表 ~秒级', enLatency: 'square/2x2x2 instant; 1x2x3 & 2x2x3 build tables on first solve (~seconds)' },
  { key: '1x2x3 ×2', zhEngine: 'Roux223SolverWasm 轻档 (免 2.68G 大表)', enEngine: 'Roux223SolverWasm light tier (no 2.68G table)', zhLatency: '单格 毫秒~秒级; 解法枚举 数秒~数十秒', enLatency: 'per-cell ms–seconds; solution enumeration seconds to tens of seconds' },
  { key: 'EO / EOLine / DR', zhEngine: 'EoDrSolverWasm (零表下载, 微表现场建)', enEngine: 'EoDrSolverWasm (zero downloads, micro-tables built in-browser)', zhLatency: 'EO/EOLine 即时; DR 首算建表 ~1s 后毫秒级', enLatency: 'EO/EOLine instant; DR builds tables on first solve (~1s), then ms' },
  { key: 'HTR (DR→HTR)', zhEngine: 'HtrSolverWasm (零表下载, 全空间精确表现场建)', enEngine: 'HtrSolverWasm (zero downloads, exact full-space table built in-browser)', zhLatency: '首算建表 ~335ms 后即时; 非 DR 出哨兵', enLatency: 'first solve builds the table (~335ms), then instant; non-DR yields a sentinel' },
  { key: 'HTR finish (HTR→solved)', zhEngine: 'HtrPhase2SolverWasm (零表下载, 全空间精确表现场建)', enEngine: 'HtrPhase2SolverWasm (zero downloads, exact full-space table built in-browser)', zhLatency: '首算建表后即时; 非 HTR 出哨兵', enLatency: 'first solve builds the table, then instant; non-HTR yields a sentinel' },
  { key: 'FR (HTR→FR)', zhEngine: 'FrSolverWasm (零表下载, 3,456 陪集距离表现场建)', enEngine: 'FrSolverWasm (zero downloads, 3,456-coset distance table built in-browser)', zhLatency: '首算建表 ~10s 后即时; 非 HTR 出哨兵', enLatency: 'first solve builds tables (~10s), then instant; non-HTR yields a sentinel' },
  { key: '2x2x2', zhEngine: 'PocketSolverWasm (零表下载, 3.6MB 距离表现场建, 免 132MB 移动表)', enEngine: 'PocketSolverWasm (zero downloads, 3.6MB distance table built in-wasm, no 132MB move table)', zhLatency: '首算惰性建表后即时; /scramble/solver?event=222 在线出最优解', enLatency: 'lazy first-solve build, then instant; serves optimal solutions on /scramble/solver?event=222' },
  { key: 'Pyraminx', zhEngine: 'PyraminxSolverWasm (零表下载, 0.9MB 核心距离表现场建, 免 29.9MB 移动表)', enEngine: 'PyraminxSolverWasm (zero downloads, 0.9MB core distance table built in-wasm, no 29.9MB move table)', zhLatency: '首算惰性建表 ~0.6s 后即时; /scramble/solver?event=pyram 在线出最优解', enLatency: 'lazy first-solve build (~0.6s), then instant; serves optimal solutions on /scramble/solver?event=pyram' },
  { key: 'Skewb', zhEngine: 'SkewbSolverWasm (零表下载, 3.0MB 距离表现场建, 转移件级现算免 ~100.8MB 联合移动表)', enEngine: 'SkewbSolverWasm (zero downloads, 3.0MB distance table built in-wasm, piecewise transitions — no ~100.8MB joint move table)', zhLatency: '首算惰性建表 ~3.3s 后即时; /scramble/solver?event=skewb 在线出最优解', enLatency: 'lazy first-solve build (~3.3s), then instant; serves optimal solutions on /scramble/solver?event=skewb' },
];

// native key → 浏览器条目 key (一个浏览器引擎可覆盖多个 native 阶段;全条目均被至少一行命中,无遗漏)。
const BROWSER_BY_KEY: Record<string, string> = {
  std: 'std cross-step', daisy: 'Daisy', first_layer: 'First Layer', eo: 'eo', pseudo: 'pseudo', pseudo_pair: 'pseudo_pair', pair: 'pair',
  f2leo: 'f2leo / pseudo_f2leo', pseudo_f2leo: 'f2leo / pseudo_f2leo',
  '333': '333 整解最优 (h48)', '222': '2x2x2 block', '123': '1x2x3 / 2x2x3', '223': '1x2x3 / 2x2x3',
  eoline: 'EO / EOLine / DR', dr: 'EO / EOLine / DR', htr: 'HTR (DR→HTR)', htr2: 'HTR finish (HTR→solved)',
  fr: 'FR (HTR→FR)', pocket: '2x2x2', pyraminx: 'Pyraminx', skewb: 'Skewb', '123x2': '1x2x3 ×2',
};
const BROWSER_MAP: Record<string, BrowserSolver> = Object.fromEntries(BROWSER.map((b) => [b.key, b]));

// 每个原生分析器 mmap 的磁盘表；eo high-memory 的 plan 项已在 Mac 本机核对真实文件字节。
// 源码核实自 solver/ (std_analyzer.rs / eo_cross_solver.rs / pseudo_analyzer.rs /
// pseudo_pair_solver.rs / pair_solver.rs / f2leo_solver.rs / pseudo_f2leo_solver.rs),
// 口径 = 128 GiB 主机日常 full 模式，资源满足时 std 自动选 Deep 投影档。
// cnt>1 = 同规格一组; cond = 对角剪枝表, 仅全模式载, 设 *_NO_DIAG 可跳过 (各省 ~10GB).
interface Tbl { n: string; b: number; cnt?: number; cond?: boolean }
interface TablePlan { profile: string; move: Tbl[]; prune: Tbl[]; note: { zh: string; en: string }; replacesBase?: boolean; generated?: boolean; activeOn128GiB?: boolean }
interface SolverTbls { move: Tbl[]; prune: Tbl[]; builtZh?: string; builtEn?: string; plan?: TablePlan; benchmarkTables?: Tbl[] }

const STD_MOVE_TABLES: Tbl[] = [{ n: 'mt_edge2', b: 38028 }, { n: 'mt_edge', b: 1740 }, { n: 'mt_corn', b: 1740 }, { n: 'mt_edge4', b: 18247692 }, { n: 'mt_edge6', b: 3065610252 }, { n: 'mt_corn2', b: 36300 }];
const STD_BASE_PRUNE: Tbl[] = [{ n: 'pt_cross', b: 139408 }, { n: 'pt_cross_C4E0', b: 54743056 }, { n: 'pt_cross_C4C5E0E1', b: 10729635856 }, { n: 'pt_cross_C4C6E0E2', b: 10729635856 }];

const HALF_MOVE_TABLES = STD_MOVE_TABLES.filter(table => table.n !== 'mt_edge2');
const HALF_BASE_PRUNE = STD_BASE_PRUNE.filter(table => table.n !== 'pt_cross');
const DEEP_SEVEN = { n: 'pt_cross_C4C6E0E1E2', b: 65910624256 };

const TABLES: Record<string, SolverTbls> = {
  half_xcross: {
    move: HALF_MOVE_TABLES,
    prune: [...HALF_BASE_PRUNE.filter(table => table.n !== 'pt_cross_C4C6E0E2'), DEEP_SEVEN],
    builtZh: '四档共享 8.70 MiB 角、棱投影。半槽十字和半槽 XC 用单槽表，半槽 XXC 和半槽 XXXC 加用标准多槽剪枝。128 GiB Mac 在资源充足时选 Deep 档，表与投影共 74.31 GiB。',
    builtEn: 'All four stages share 8.70 MiB of corner and edge projections. The first two use the single-slot table. The last two also use standard multi-slot pruning. On a 128 GiB Mac with sufficient memory, the Deep tables and projections total 74.31 GiB.',
    plan: {
      profile: 'Base 22.92 GiB', generated: true, replacesBase: true,
      move: HALF_MOVE_TABLES, prune: HALF_BASE_PRUNE,
      note: {
        zh: '64 GiB Mac 使用相邻和对角双槽表，总计含投影 22.92 GiB。128 GiB Mac 缺少 Deep 表或启动余量不足时也选择这一档。如果基础档也缺启动内存，四档仍可共用 78.31 MiB 小表求最短解。',
        en: 'A 64 GiB Mac uses adjacent and diagonal pair tables, totaling 22.92 GiB with projections. A 128 GiB Mac also selects this tier when the Deep table or its startup headroom is unavailable. If the base tier also lacks headroom, all four stages use 78.31 MiB of shared small tables and projections.',
      },
    },
  },
  daisy: {
    move: [{ n: 'mt_edge4', b: 18247692 }],
    prune: [],
    builtZh: '不落盘剪枝:24 个合法花瓣排列做多源 BFS,现场建 190,080 字节精确距离表;全空间上帝之数 7,查长度 O(1)',
    builtEn: 'no on-disk prune: multi-source BFS from all 24 valid petal permutations builds a 190,080-byte exact distance table in RAM; full-space God\'s number 7, O(1) lookups',
  },
  first_layer: {
    move: [{ n: 'mt_edge4', b: 18247692 }],
    prune: [],
    builtZh: 'native 统计端现场建角4/棱4移动表与 u8 PDB（稳定工作集实测约 107MiB,建表峰值约 258MiB）；浏览器改拉 opt_first_layer（gzip 26.3MiB / 解压 54.7MiB,4-bit PDB）,不在客户端跑 BFS。底面 O(1) 直查,底层严格最优 IDA*；底面 God 数 10,底层直径只报已证 11..20',
    builtEn: 'the native stats analyzer builds corner-4/edge-4 moves and u8 PDBs in RAM (measured ~107MiB steady / ~258MiB build peak); the browser instead loads opt_first_layer (26.3MiB gzip / 54.7MiB raw, 4-bit PDBs) and runs no client-side BFS. First Face is O(1); First Layer uses exact IDA*. Face God\'s number 10; Layer diameter is reported only as the proven 11..20 interval',
  },
  std: {
    move: STD_MOVE_TABLES,
    prune: [...STD_BASE_PRUNE.filter(table => table.n !== 'pt_cross_C4C6E0E2'), DEEP_SEVEN],
    builtZh: 'DeepSeven 已覆盖全部 128,755,722,240 个规范化状态，最远 13 步。投影后省去约 9.99 GiB 旧对角表，当前文件合计 74.30 GiB；RSS 预算 78.30 GiB，启动需 80.80 GiB 可回收内存。1.52 GiB Middle 叠加后未提速，标准阶段不启用。',
    builtEn: 'DeepSeven covers all 128,755,722,240 canonical states, with maximum distance 13. Projection removes the 9.99 GiB old diagonal table: loaded files total 74.30 GiB, the RSS budget is 78.30 GiB, and startup requires 80.80 GiB reclaimable memory. Adding the 1.52 GiB Middle table was slower, so standard stages leave it off.',
    benchmarkTables: [{ n: 'pt_C4C5C6C7E0E1E2E3', b: 1636022656 }],
    plan: {
      profile: 'Base 22.91 GiB', generated: true, replacesBase: true,
      move: STD_MOVE_TABLES, prune: STD_BASE_PRUNE,
      note: {
        zh: '日常统计在物理内存至少 128 GiB、Deep 表已存在且启动内存充足时自动选上方 Deep 档；其余条件使用这组原表，结果仍然精确。显式模式优先；两档不同时加载，也不自动建表。',
        en: 'Daily statistics select the Deep tier above when physical RAM is at least 128 GiB, the table exists, and startup memory is sufficient. Otherwise this original table set retains exact results. Explicit modes take precedence; the two tiers are alternatives, and no table is generated automatically.',
      },
    },
  },
  eo: {
    move: [{ n: 'mt_edge4', b: 18247692 }, { n: 'mt_corn', b: 1740 }, { n: 'mt_edge', b: 1740 }, { n: 'mt_edge6', b: 3065610252 }, { n: 'mt_corn2', b: 36300 }, { n: 'mt_ep4', b: 855372 }, { n: 'mt_eo12_alt', b: 147468 }],
    prune: [{ n: 'pt_ep4eo12', b: 12165136 }, { n: 'pt_cross_C4E0', b: 54743056 },
      { n: 'pt_cross_C4E0E1', b: 1313832976 }, { n: 'pt_cross_C4E0E2', b: 1313832976 }, { n: 'pt_cross_C4E0E3', b: 1313832976 },
      { n: 'pt_cross_C4C5E0', b: 1313832976 }, { n: 'pt_cross_C4C6E0', b: 1313832976 }, { n: 'pt_cross_C4C7E0', b: 1313832976 },
      { n: 'pt_cross_C4C5C6', b: 1313832976 }, { n: 'pt_cross_C4C5E0E1', b: 10729635856 },
      { n: 'pt_cross_C4C6E0E2', b: 10729635856, cond: true }],
    builtZh: '原生 Cross+EO 直接查询已有 pt_ep4eo12 的完整精确距离，不再搜索；24,330,240 态，最远 10 步。后续阶段保持严格最优搜索；浏览器仍使用独立的小表搜索路径。',
    builtEn: 'Native Cross+EO reads exact distances directly from the existing complete pt_ep4eo12 table: 24,330,240 states, maximum distance 10. Later stages retain exact search; the browser keeps its separate small-table search path.',
    plan: {
      profile: 'high-memory (auto ≥56 GiB)', activeOn128GiB: true,
      move: [{ n: 'mt_ep5_high_memory', b: 6842892 }],
      prune: [
        { n: 'pt_eo_xcross_slot0_high_memory', b: 2335703056 },
        { n: 'pt_eo_xcross_slot1_high_memory', b: 2335703056 },
        { n: 'pt_eo_xcross_slot2_high_memory', b: 2335703056 },
        { n: 'pt_eo_xcross_slot3_high_memory', b: 2335703056 },
      ],
      note: {
        zh: '5 个文件合计 9,349,655,116 字节，2026-10-04 重建后与原表逐字节一致。M5 Pro / 64 GiB / 18 线程的 EO 100 条固定样例，三轮暖缓存中位数 10.36→9.57 秒，样例进程峰值 RSS 35.86 GiB；这不是全语料稳态吞吐或私有内存。表文件仅在本机，未随仓库或网站发布。总物理内存达到 56 GiB 时自动选择；识别失败时回落默认档。',
        en: 'The five files total 9,349,655,116 bytes; regeneration on 2026-10-04 matched the originals byte-for-byte. On M5 Pro / 64 GiB / 18 threads, the fixed 100-input EO fixture improved from 10.36 to 9.57 seconds by the median of three warm-cache runs, with a fixture-process peak RSS of 35.86 GiB. This is neither full-corpus steady-state throughput nor private memory. Files remain local and are not shipped with the repository or website. Auto-selection starts at 56 GiB physical memory; detection failure falls back to the default tier.',
      },
    },
  },
  pseudo: {
    move: [{ n: 'mt_edge2', b: 38028 }, { n: 'mt_edge4', b: 18247692 }, { n: 'mt_corn', b: 1740 }, { n: 'mt_edge', b: 1740 }, { n: 'mt_corn2', b: 36300 }, { n: 'mt_edge3', b: 760332 }, { n: 'mt_corn3', b: 653196 }],
    prune: [{ n: 'pt_pscross', b: 139408 },
      { n: 'pt_pscross_C4E0', b: 54743056 }, { n: 'pt_pscross_C4E1', b: 54743056 }, { n: 'pt_pscross_C4E2', b: 54743056 }, { n: 'pt_pscross_C4E3', b: 54743056 },
      { n: 'pt_pscross_E0E1', b: 50181136 }, { n: 'pt_pscross_E0E2', b: 50181136 },
      { n: 'pt_pscross_C4C5', b: 47900176 }, { n: 'pt_pscross_C4C6', b: 47900176 },
      { n: 'pt_pscross_E0E1E2', b: 1003622416 }, { n: 'pt_pscross_C4C5C6', b: 862202896 }],
  },
  pseudo_pair: {
    move: [{ n: 'mt_edge', b: 1740 }, { n: 'mt_corn', b: 1740 }, { n: 'mt_edge4', b: 18247692 }, { n: 'mt_edge2', b: 38028 }, { n: 'mt_edge3', b: 760332 }, { n: 'mt_corn2', b: 36300 }, { n: 'mt_corn3', b: 653196 }],
    prune: [{ n: 'pt_pscross_C4‥C7', b: 2280976, cnt: 4 },
      { n: 'pt_pscross_ins_C4‥C7_diff0‥3', b: 2280976, cnt: 16 },
      { n: 'pt_pspair_C4‥C7_E0‥E3', b: 304, cnt: 16 },
      { n: 'pt_pscross_C4E0‥C4E3', b: 54743056, cnt: 4 },
      { n: 'pt_pscross_E0E1', b: 50181136 }, { n: 'pt_pscross_E0E2', b: 50181136 },
      { n: 'pt_pscross_C4C5', b: 47900176 }, { n: 'pt_pscross_C4C6', b: 47900176 },
      { n: 'pt_pscross_E0E1E2', b: 1003622416 }, { n: 'pt_pscross_C4C5C6', b: 862202896 }],
    benchmarkTables: [{ n: 'pt_pscross_pair_C4E0‥C4E3', b: 54743056, cnt: 4 }],
  },
  pair: {
    move: [{ n: 'mt_edge4', b: 18247692 }, { n: 'mt_corn', b: 1740 }, { n: 'mt_edge', b: 1740 }, { n: 'mt_edge6', b: 3065610252 }, { n: 'mt_corn2', b: 36300 }],
    prune: [{ n: 'pt_cross_pair_C4E0', b: 54743056 }, { n: 'pt_cross_ins_C4', b: 2280976 }, { n: 'pt_pair_C4E0', b: 304 }, { n: 'pt_cross_C4E0', b: 54743056 },
      { n: 'pt_cross_C4C5E0E1', b: 10729635856 }, { n: 'pt_cross_C4C6E0E2', b: 10729635856, cond: true }],
  },
  f2leo: {
    move: [{ n: 'mt_edge2', b: 38028 }, { n: 'mt_edge', b: 1740 }, { n: 'mt_corn', b: 1740 }, { n: 'mt_edge4', b: 18247692 }, { n: 'mt_edge6', b: 3065610252 }, { n: 'mt_corn2', b: 36300 }],
    prune: [{ n: 'pt_cross_eo_E0E1E2E3', b: 106444816 }, { n: 'pt_cross', b: 139408 }, { n: 'pt_cross_C4E0', b: 54743056 }, { n: 'pt_cross_C4C5E0E1', b: 10729635856 }, { n: 'pt_cross_C4C6E0E2', b: 10729635856 }],
    builtZh: 'Cross+EO 直查紧排表：212,889,600 态，最远 9 步。XCross 及后续阶段仍使用原有联合剪枝表与自由 F2L 棱 EO 校验。',
    builtEn: 'Cross+EO directly queries the compact table: 212,889,600 states, maximum distance 9. XCross and later stages retain their original joint bounds and free-edge EO checks.'
},
  pseudo_f2leo: {
    move: [{ n: 'mt_edge2', b: 38028 }, { n: 'mt_edge4', b: 18247692 }, { n: 'mt_corn', b: 1740 }, { n: 'mt_edge', b: 1740 }, { n: 'mt_corn2', b: 36300 }, { n: 'mt_edge3', b: 760332 }, { n: 'mt_corn3', b: 653196 }],
    prune: [{ n: 'pt_cross_eo_E0E1E2E3', b: 106444816 }, { n: 'pt_pscross_C4E0‥C4E3', b: 54743056, cnt: 4 },
      { n: 'pt_pscross_E0E1', b: 50181136 }, { n: 'pt_pscross_E0E2', b: 50181136 },
      { n: 'pt_pscross_C4C5', b: 47900176 }, { n: 'pt_pscross_C4C6', b: 47900176 },
      { n: 'pt_pscross_E0E1E2', b: 1003622416 }, { n: 'pt_pscross_C4C5C6', b: 862202896 }],
    builtZh: '伪 Cross+EO 经四次身份重标记查询共用紧排表。后续启发式 = max(每对 C4E, 角组 corner2/3, 棱组 edge2/3) + 自由棱 EO 校验；组合共享递增深度。',
    builtEn: 'Pseudo Cross+EO uses four piece relabelings to query the shared compact table. Later stages use max(per-pair C4E, corner2/3 group, edge2/3 group), with free-edge EO checks and shared increasing search depths.'
},
  '333': {
    // Daily selection and exact byte counts: solver/333opt/stats-engine.mts.
    move: [],
    prune: [{ n: 'Egg h11/base10 64G', b: 62261825536 }],
    benchmarkTables: [{ n: 'Opt9', b: 15565455360 }, { n: 'Opt10 v2', b: 31130911744 }, { n: 'nxopt22', b: 7809269764 }],
    plan: {
      profile: 'Egg 32G 64–<128 GiB RAM', generated: true, replacesBase: true,
      move: [],
      prune: [{ n: 'Egg h10/base10 32G', b: 31130914816 }],
      note: {
        zh: '物理总内存为 64–不足 128 GiB 时选用，替代 64G 档，不同时加载。低于 64 GiB 不自动启动；档位不随当前空闲内存降低。',
        en: 'Selected for 64 to below 128 GiB physical RAM, replacing the 64G tier; the two are never loaded together. Below 64 GiB there is no automatic start. Available memory does not change the selected tier.',
      },
    },
    builtZh: '128 GiB 主机日常统计选 Egg 64G，实际单表 62,261,825,536 字节（58.0 GiB）。沿用已验收的 F_NOCACHE 装载程序与资源监控，RSS 上限 64 GiB、启动需 67 GiB 可回收内存；不自动建表。网站浏览器/云端求解器另行选档。',
    builtEn: 'Daily statistics on a 128 GiB host use Egg 64G: one 62,261,825,536-byte table (58.0 GiB). The accepted F_NOCACHE loader and resource monitoring set a 64 GiB RSS limit and require 67 GiB reclaimable memory at startup; no automatic generation. Browser/cloud solvers select their tiers separately.',
  },
  '222': {
    move: [{ n: 'mt_edge3', b: 760332 }, { n: 'mt_corn', b: 1740 }],
    prune: [],
    builtZh: '不落盘剪枝:全空间精确距离表 (253,440 态, ~248KB) 构造时内存现场 BFS;查长度 O(1) 直查无搜索',
    builtEn: 'no on-disk prune: exact full-space distance table (253,440 states, ~248KB) BFS-built in RAM at startup; length queries are O(1) lookups, zero search'
  },
  '123': {
    move: [{ n: 'mt_corn2', b: 36300 }, { n: 'mt_edge3', b: 760332 }, { n: 'mt_corn', b: 1740 }, { n: 'mt_edge2', b: 38028 }],
    prune: [],
    builtZh: '不落盘剪枝:1x2x3 全空间精确距离表 (5,322,240 态, ~5MB) 与 FB 方块前/后双微表 (各 12,672 态) 构造时内存现场 BFS;查长度 O(1) 直查无搜索',
    builtEn: 'no on-disk prune: exact full-space 1x2x3 distance table (5,322,240 states, ~5MB) + front/back FB-square micro-tables (12,672 states each) BFS-built in RAM at startup; length queries are O(1) lookups, zero search'
  },
  '223': {
    move: [{ n: 'mt_corn2', b: 36300 }, { n: 'mt_edge3', b: 760332 }, { n: 'mt_edge2', b: 38028 }],
    prune: [],
    builtZh: '不落盘剪枝:内存现场 BFS 出 1x2x3 全表 (5,322,240 态) 与角2+DB/DF 表 (266,112 态) 作可采纳下界, IDA* 取两者 max;h=0 即块成',
    builtEn: 'no on-disk prune: 1x2x3 full table (5,322,240 states) + corners+DB/DF table (266,112 states) BFS-built in RAM as admissible bounds; IDA* prunes on their max; h=0 means the block is done'
  },
  eoline: {
    move: [],
    prune: [],
    builtZh: '零盘表:eo12/线棱微 move 表与全空间精确距离表 (2,048 + 294,912 态) 全部现场从内置运动学构建;查长度 O(1) 直查无搜索',
    builtEn: 'no disk tables at all: eo12/line micro move tables + exact full-space distance tables (2,048 + 294,912 states) built in RAM from built-in kinematics; O(1) lookups, zero search',
  },
  dr: {
    move: [],
    prune: [],
    builtZh: '零盘表:eo/co/slice 微 move 表与两张 ~1M 态精确距离表全部现场构建;IDA* 取两者 max, h=0 即达 DR',
    builtEn: 'no disk tables at all: eo/co/slice micro move tables + two ~1M-state exact distance tables built in RAM; IDA* prunes on their max; h=0 means DR reached',
  },
  htr: {
    move: [],
    prune: [],
    builtZh: '无在线盘表:2,822,400 坐标 = 角置换 40,320 × 棱位置组合 70,距离数组 2,822,400 字节,现场 BFS 改用固定 FIFO。离线统计压为 29,400 个等权陪集,每个对应 663,552 物理态;导出的本地证据表不由在线分析器加载。条件子目标最大最优步数 13。',
    builtEn: 'no online disk tables: 2,822,400 coordinates = 40,320 corner permutations × 70 edge combinations, with a 2,822,400-byte distance array and fixed-FIFO BFS. Offline statistics use 29,400 equal-weight cosets of 663,552 physical states each; online analyzers do not load the local evidence export. Conditional subgoal maximum: 13.',
  },
  htr2: {
    move: [],
    prune: [],
    builtZh: '零盘表:HTR→solved (G3→G4) 全空间精确距离表 (663,552 态 = 角 HTR 子群 Hc 96 × 棱 6,912, ~648KB) 首查惰性内存 BFS;查长度 O(1), 枚举首达即最优, HTR→solved God 数实测 15;非 HTR 输入出哨兵',
    builtEn: 'no disk tables at all: exact full-space HTR→solved (G3→G4) distance table (663,552 states = HTR corner subgroup Hc 96 × 6,912 edges, ~648KB) lazily BFS-built in RAM on first query; O(1) length lookups, first hit in enumeration is optimal — measured HTR→solved God\'s number 15; non-HTR inputs yield a sentinel',
  },
  fr: {
    move: [],
    prune: [],
    builtZh: '无在线盘表:固定 UD 的 FR 目标子群 H=⟨L2,R2,F2,B2⟩ 有 192 态;G3 中 3,456 个陪集现场 BFS,距离数组 3,456 字节。在线任意状态查表仍构建 663,552 项映射;离线分布导出只建小陪集表,不构建该大映射。条件子目标最大最优步数 11。',
    builtEn: 'no online disk tables: fixed-UD FR target H=⟨L2,R2,F2,B2⟩ has 192 states. BFS covers 3,456 cosets in G3 with a 3,456-byte distance array. Online arbitrary-state lookup still builds a 663,552-entry map; offline distribution export builds only the small coset table. Conditional subgoal maximum: 11.',
  },
  pocket: {
    move: [],
    prune: [],
    builtZh: '零盘表:独立 2x2x2 全空间精确距离表 (3,674,160 态 = 7!·3^6, 固定 DBL 角消整体朝向, ~3.6MB) + 联合移动表 (~132MB) 启动时内存现场 BFS (亚秒级);查长度 O(1) 直查无搜索, God 数实测 11 HTM;全 18 记号经 24 旋转归一 (2x2x2 无中心, D/L/B = 对面 + 整体旋转)',
    builtEn: 'no disk tables at all: standalone 2x2x2 — exact full-space distance table (3,674,160 states = 7!·3^6, DBL corner fixed to kill whole-cube rotation, ~3.6MB) + joint move table (~132MB) BFS-built in RAM at startup (sub-second); O(1) length lookups, zero search — measured God\'s number 11 HTM; all 18 move tokens normalized through 24 rotations (no centers: D/L/B = opposite face + rotation)',
  },
  pyraminx: {
    move: [],
    prune: [],
    builtZh: '零盘表:Pyraminx 核心全空间精确距离表 (933,120 态 = 6 棱偶置换 360 × 翻转 32 × 4 轴心 3^4, ~0.9MB) 内存现场 BFS;native 分析器走 full 路线另建 ~29.9MB 移动表 (启动 ~1s), 浏览器走 lean 路线只建距离表;查长度 O(1) 直查无搜索, 总步数 = 核心最优 + 错位顶点数 (75,582,720 含顶点全空间验证加法公式), God 数实测 核心 11 / 含顶点 15;吃全 WCA pyram 记号含小写顶点 u/l/r/b',
    builtEn: 'no disk tables at all: exact full-space Pyraminx core distance table (933,120 states = even edge perm 360 × flips 32 × axial 3^4, ~0.9MB) BFS-built in RAM; the native analyzer takes the full route with an extra ~29.9MB move table (~1s at startup), the browser takes the lean distance-only route; O(1) length lookups, zero search — total HTM = core optimum + misplaced tips (additivity verified across all 75,582,720 tip-inclusive states), measured God\'s number 11 core / 15 with tips; accepts full WCA pyram notation incl. lowercase tips u/l/r/b',
  },
  skewb: {
    move: [],
    prune: [],
    builtZh: '零盘表:Skewb 整魔方全空间精确距离表 (3,149,280 态 = 中心偶置换 360 × 双轨道角置换 12×3 × 扭转 3^5, 角 3 天然不动不扭作全局参照, ~3.0MB) 内存现场 BFS (~1.2s);native 与浏览器同走 lean 路线, 转移件级现算, 不建 ~100.8MB 联合移动表;查长度 O(1) 直查无搜索, God 数实测 11 (分布对公开数据逐项锁);吃全 WCA skewb 记号 U/L/R/B 及撇号 (角转)',
    builtEn: 'no disk tables at all: exact full-space Skewb distance table (3,149,280 states = center even perms 360 × two-orbit corner perms 12×3 × twists 3^5; corner 3 never moves nor twists — a free global reference, ~3.0MB) BFS-built in RAM (~1.2s); native and browser share the same lean route — piecewise transitions computed on the fly, no ~100.8MB joint move table; O(1) length lookups, zero search — measured God\'s number 11 (distribution locked term-by-term against published data); accepts the full WCA skewb notation U/L/R/B with primes (vertex turns)',
  },
  sq1: {
    move: [],
    prune: [{ n: 'sq1_wca_jsqfull', b: 13005619200 }, { n: 'sq1_wca_cornp', b: 296593920 }, { n: 'sq1_wca_edgep', b: 296593920 }],
    builtZh: 'SQ1 双口径多表源。WCA 12c4 最优 (Sq1WcaSolver) 用磁盘表:jsq_full ~13GB 精确 phase-2 距离查表 (补 shape 位 full_idx, O(1) 查使 phase-2 免搜索) + 角/棱置换投影各 ~283MB;WCA God 数 [26,27]。slash 最优 (Sq1Solver) 是零盘表:5 张全空间投影剪枝表 (comb / c4 / e4 / c4b / e4b, h-max 9) ~43MB 内存现场建;slash God 数 13。最深歧义态 (s=12-13) 由 sq1_slash_mitm 双向 BFS 兜底:节点 = 自由转旋转类 (规范键 mod 144), 边 = 一刀, decide_t 只判 ≤s-1 可行性 → 半径 ⌊s/2⌋≤6 完备无 OOM。三者共享 SQ1 状态/索引基建',
    builtEn: 'SQ1 two metrics, multiple table sources. WCA 12c4 optimal (Sq1WcaSolver) uses disk tables: jsq_full ~13GB exact phase-2 distance lookup (shape bits packed into full_idx, O(1) lookups make phase-2 search-free) + corner/edge permutation projections ~283MB each; WCA God\'s number [26,27]. slash-optimal (Sq1Solver) is zero-disk: 5 full-space projection prune tables (comb / c4 / e4 / c4b / e4b, h-max 9) ~43MB built in RAM; slash God\'s number 13. The deepest ambiguous states (s=12-13) are settled by sq1_slash_mitm bidirectional BFS: node = free-turn rotation class (canonical key mod 144), edge = one slash, decide_t only tests ≤s-1 feasibility → radius ⌊s/2⌋≤6, complete and OOM-free. All three share the SQ1 state/index infrastructure',
  },
  '123x2': {
    move: [{ n: 'mt_corn2', b: 36300 }, { n: 'mt_edge3', b: 760332 }, { n: 'mt_edge4', b: 18247692 }],
    prune: [{ n: 'pt_C4C5C6C7E0E3E11', b: 1341204496 }, { n: 'pt_C4C5C6C7E0E1E2E3', b: 1636022656 }],
    builtZh: '保留现场 BFS 的 6 棱/4 角表与原块+角表；新增四角×四中层棱联合表，8 个对称压缩为 3,233,313,360 个状态，完整距离最远 12 步。原生重型分析器默认加载，浏览器轻量路径不加载。',
    builtEn: 'Retains the in-RAM 6-edge/4-corner tables and original block+corners table. The new four-corner/four-middle-edge table uses eight symmetries for 3,233,313,360 states and complete distances up to 12. Native heavy analysis loads it by default; the browser light path does not.',
  },
};

// 内存档共享文案 (原「内存与剪枝表」三卡: huge / small / mid + 并行约束).
const MEM_HUGE = {
  zh: '本页按 128 GiB 主机、启动内存充足的日常档计表容量：std Deep 约 74.3 GiB，pair / f2leo 约 22.9–23.0 GiB，EO high-memory 约 40.2 GiB，pseudo 系约 2.1–2.2 GiB。阶段分析器使用只读 mmap；表容量不等于峰值 RSS。日常三阶整解使用 Egg 64G，实际单表 58.0 GiB，32G 档用于 64–不足 128 GiB 主机。',
  en: 'Table sizes assume a 128 GiB host with sufficient startup memory: about 74.3 GiB for std Deep, 22.9–23.0 GiB for pair / f2leo, 40.2 GiB for high-memory EO, and 2.1–2.2 GiB for the pseudo family. Stage analyzers use read-only mappings; table size is not peak RSS. Daily whole-cube statistics use Egg 64G with a 58.0 GiB table; the 32G tier serves hosts with 64 to below 128 GiB RAM.',
};
const MEM_SMALL = {
  zh: '333-daisy 与 333-first_layer 的 native 分析器复用 mt_edge4 (17.4MB)并现场建距离/PDB；first_layer 实测稳定约 107MiB、建表峰值约 258MiB。浏览器 first_layer 另拉 26.3MiB gzip 的预构建 bundle（54.7MiB 解压,4-bit PDB）,零现场 BFS。333-222/333-123/333-223 仅微移动表；其余 small 变体按各自微表现场建。无 GB 级依赖；日常统计仍按分析器串行调度。',
  en: 'The native 333-daisy and 333-first_layer analyzers reuse mt_edge4 (17.4MB) and build their distance/PDB data in RAM; first_layer measures ~107MiB steady and ~258MiB at build peak. Browser first_layer instead downloads a prebuilt 26.3MiB gzip bundle (54.7MiB raw, 4-bit PDBs), with zero client-side BFS. The 333-222/333-123/333-223 family uses only micro move tables; the remaining small solvers build their own micro tables. No GB-scale dependency; daily statistics still run analyzers sequentially.',
};
const MEM_MID = {
  zh: 'F2B（333-123x2）默认磁盘表合计约 2.79 GiB，包含原块+角表和新增 1.52 GiB 四角×四中层棱联合表；另现场 BFS 生成 6 棱与 4 角表。浏览器轻量路径单独使用小表。',
  en: 'F2B (333-123x2) loads about 2.79 GiB of disk tables by default, including the original block+corners table and new 1.52 GiB four-corner/four-middle-edge table. It also builds 6-edge and 4-corner tables in RAM. The browser light path uses separate small tables.',
};
const MEM_PARALLEL = {
  zh: '阶段分析器按可用 CPU 并行，本轮验收为 18 线程。变体之间串行执行，共享既有只读表；内存预算、压力和新增换出由资源监控检查。',
  en: 'Stage analyzers use the available CPUs; the latest validation used 18 threads. Variants run sequentially and reuse existing read-only tables, with memory-budget, pressure and swap-out monitoring.',
};
const MEM_LIST_HUGE = '333-std / 333-half_xcross / 333-eo / 333-pseudo / 333-pseudo_pair / 333-pair / 333-f2leo / 333-pseudo_f2leo / 333 / sq1';
const MEM_LIST_SMALL = '333-daisy / 333-first_layer / 333-222 / 333-123 / 333-223 / 333-eoline / 333-dr / 333-htr / 333-htr2 / 333-fr / 222 / pyraminx / skewb';

function fmtBytes(b: number): string {
  if (b >= 1_073_741_824) return (b / 1_073_741_824).toFixed(1) + ' GiB';
  if (b >= 1_048_576) return (b / 1_048_576).toFixed(b < 10_485_760 ? 1 : 0) + ' MiB';
  if (b >= 1024) return (b / 1024).toFixed(0) + ' KiB';
  return b + ' B';
}
function tblTotal(t: SolverTbls): number {
  // Snapshot: 128 GiB physical RAM, daily full mode with sufficient startup memory.
  const base = tblFullTotal(t);
  if (!t.plan?.activeOn128GiB) return base;
  const extra = [...t.plan.move, ...t.plan.prune].reduce((sum, x) => sum + x.b * (x.cnt ?? 1), 0);
  return t.plan.replacesBase ? extra : base + extra;
}
function tblFullTotal(t: SolverTbls): number {
  const sum = (arr: Tbl[]) => arr.reduce((a, x) => a + x.b * (x.cnt ?? 1), 0);
  return sum(t.move) + sum(t.prune);
}
function fmtProfileBytes(b: number): string {
  return `${(b / 1_000_000_000).toFixed(1)} GB / ${(b / 1_073_741_824).toFixed(1)} GiB`;
}

interface Coverage { generatedAt: string; target: number; counts: Record<string, number>; }

function deriveStatus(rows: number, target: number): Status {
  const pct = (rows / target) * 100;
  if (pct >= 99.9) return 'complete';
  if (pct < 1) return 'seed';
  return 'partial';
}

function fmtInt(n: number): string {
  return n.toLocaleString('en-US');
}

const STATUS_ICON = { complete: CircleCheck, partial: CircleDot, seed: CircleDashed } as const;

type ModalState = { title: string; sub?: string; body: ReactNode } | null;

export default function SolversPage() {
  const { i18n } = useTranslation();
  const zh = i18n.language.startsWith('zh');

  const [cov, setCov] = useState<Coverage | null>(null);
  // 非 3x3 puzzle 覆盖率走独立 puzzle_distribution.json(语料/目标都与 3x3 不同)。key 与 NATIVE.key 同名。
  const [puz, setPuz] = useState<Record<string, number> | null>(null);
  const [modal, setModal] = useState<ModalState>(null);

  useEffect(() => {
    let cancelled = false;
    fetchPuzzleDistribution()
      .then((j) => {
        if (cancelled) return;
        const counts: Record<string, number> = {};
        for (const [k, v] of Object.entries(j.puzzles)) {
          if (typeof v?.sample_count === 'number') counts[k] = v.sample_count;
        }
        setPuz(counts);
      })
      .catch(() => { /* 缺失则保留 pending 占位 */ });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(statsUrl('/stats/scramble/distribution.json'), { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((j) => {
        const wca = j?.sets?.wca;
        if (!wca?.variants) return;
        const counts: Record<string, number> = {};
        for (const [k, v] of Object.entries(wca.variants)) {
          const c = (v as { sample_count?: number })?.sample_count;
          if (typeof c === 'number') counts[k] = c;
        }
        if (!cancelled) {
          setCov({
            generatedAt: typeof j?.meta?.generated_at === 'string' ? j.meta.generated_at : FB_SNAPSHOT,
            target: typeof wca.sample_count === 'number' ? wca.sample_count : FB_TARGET,
            counts,
          });
        }
      })
      .catch(() => { /* 保留回退常量 */ });
    return () => { cancelled = true; };
  }, []);

  const target = cov?.target ?? FB_TARGET;
  const snapshot = cov?.generatedAt ?? FB_SNAPSHOT;
  const live = !!cov;
  const rowsOf = (s: NativeSolver) => cov?.counts[s.key] ?? s.fbRows;

  // puzzle_distribution.json 的键不一致: pyraminx/skewb/sq1 按 solver key, 但 pocket 按 event id '222'.
  // key 落空回退 event, 否则 pocket 永远误显「待灌注」(数据其实在 '222' 下).
  const puzCount = (s: NativeSolver) => puz?.[s.key] ?? (s.event ? puz?.[s.event] : undefined);
  const puzzleDone = (s: NativeSolver) => (puzCount(s) ?? 0) > 0;
  // 显示名: 3×3 子阶段加 333- 前缀 (与独立小魔方区分); 整解 333 保持裸名; 独立小魔方用真名 (pocket→222).
  const displayName = (s: NativeSolver) =>
    s.puzzle ? (s.key === 'pocket' ? '222' : s.key)
             : s.key === '333' ? '333' : `333-${s.key}`;
  const subName = (s: NativeSolver) =>
    s.puzzle ? s.puzzle : s.key === '333' ? (zh ? '整解' : 'whole') : `${s.stages}${zh ? '阶' : 'st'}`;
  const browserOf = (s: NativeSolver) => { const k = BROWSER_BY_KEY[s.key]; return k ? BROWSER_MAP[k] : undefined; };
  const engineShort = (b: BrowserSolver) => (zh ? b.zhEngine : b.enEngine).split(' (')[0];
  const completeN = NATIVE.filter((s) => (s.puzzle ? puzzleDone(s) : deriveStatus(rowsOf(s), target) === 'complete')).length;

  // ── 弹窗内容构造 ──
  const tblItem = (x: Tbl) => (
    <div className={`solv-tbl-item${x.cond ? ' solv-tbl-item-cond' : ''}`} key={x.n}>
      <span className="solv-tbl-name">{wrapIdentifier(x.n)}{x.cond ? <span className="solv-tbl-dag"> †</span> : null}</span>
      <span className="solv-tbl-sz">{fmtBytes(x.b)}{x.cnt ? ` ×${x.cnt}` : ''}</span>
    </div>
  );

  function covBody(s: NativeSolver): ReactNode {
    if (s.puzzle) {
      const n = puzCount(s);
      const done = typeof n === 'number' && n > 0;
      const foot = done
        ? (s.key === 'sq1'
          ? (zh ? `${fmtInt(n)} 条真题已灌 WCA 12c4 + slash 最优均可证最优 (0 残留)` : `${fmtInt(n)} scrambles poured WCA 12c4 + slash-optimal both provably optimal (0 residual)`)
          : (zh ? `${fmtInt(n)} 条真题已灌 全空间精确距离表, 逐条最优` : `${fmtInt(n)} scrambles poured full-space exact distance table, each optimal`))
        : (zh
          ? `非 3x3 独立 puzzle 语料 = WCA ${s.event} 打乱, 走 puzzle_distribution.json 新管线, 不计入 3x3 目标`
          : `standalone non-3x3 puzzle corpus = WCA ${s.event} scrambles via the new puzzle_distribution.json pipeline`);
      return (
        <>
          <span className={`solv-badge ${done ? 'solv-badge-complete' : 'solv-badge-seed'}`}>
            {done ? <CircleCheck size={12} strokeWidth={2.2} /> : <CircleDashed size={12} strokeWidth={2.2} />}
            {done ? (zh ? '已灌注' : 'poured') : (zh ? '待灌注' : 'pending')}
          </span>
          <p className="solv-modal-p">{foot}</p>
        </>
      );
    }
    const rows = rowsOf(s);
    const status = deriveStatus(rows, target);
    const pct = Math.min(100, (rows / target) * 100);
    const SIcon = STATUS_ICON[status];
    return (
      <>
        <span className={`solv-badge solv-badge-${status}`}>
          <SIcon size={12} strokeWidth={2.2} />
          {status === 'complete' ? (zh ? '已补齐' : 'complete') : status === 'partial' ? (zh ? '回填中' : 'partial') : (zh ? '仅种子' : 'seed')}
        </span>
        <div className="solv-bar solv-modal-bar">
          <div className={`solv-bar-fill solv-fill-${status}`} style={{ width: `${Math.max(0.4, pct)}%` }} />
        </div>
        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '已回填 / 目标' : 'rows / target'}</span><span className="solv-tbl-sz">{fmtInt(rows)} / {fmtInt(target)}</span></div>
        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '覆盖率' : 'coverage'}</span><span className="solv-tbl-sz">{pct >= 99.95 ? '100' : pct < 0.1 ? pct.toFixed(2) : pct.toFixed(1)}%</span></div>
        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '阶段数' : 'stages'}</span><span className="solv-tbl-sz">{s.stages}</span></div>
        <p className="solv-modal-p solv-dim">{zh ? '数据' : 'data'} {snapshot}&ensp;{live ? (zh ? '实时取自 distribution.json' : 'live from distribution.json') : (zh ? '回退内置快照' : 'fallback snapshot')}</p>
      </>
    );
  }

  function rateBody(s: NativeSolver): ReactNode {
    return (
      <>
        <div className="solv-modal-big">
          {s.rate == null ? (zh ? '未实测' : 'n/a') : <>{s.rate >= 10000 ? `${(s.rate / 1e6).toFixed(2)}M` : s.rate}<small> /s</small></>}
        </div>
        <p className="solv-modal-p">{zh ? s.zhWhy : s.enWhy}</p>
        {s.rate != null && <p className="solv-modal-p solv-dim">{tr({ zh: '上方 /s 为 2026 年 5–6 月旧机历史基准，不是当前 128 GiB 主机吞吐。', en: 'The /s figure above is a May–June 2026 baseline from the previous machine, not current throughput on the 128 GiB host.' })}</p>}
      </>
    );
  }

  function memBody(s: NativeSolver): ReactNode {
    const tierProse = s.tier === 'huge' ? MEM_HUGE : s.tier === 'small' ? MEM_SMALL : MEM_MID;
    return (
      <>
        <span className="solv-mem-tier"><Cpu size={13} strokeWidth={2} /> {s.tier}</span>
        <p className="solv-modal-p">{zh ? tierProse.zh : tierProse.en}</p>
        <p className="solv-modal-p solv-dim">{zh ? MEM_PARALLEL.zh : MEM_PARALLEL.en}</p>
      </>
    );
  }

  function tblBody(s: NativeSolver): ReactNode {
    const t = TABLES[s.key];
    if (!t) return null;
    const hasCond = [...t.move, ...t.prune].some((x) => x.cond);
    const total = tblTotal(t);
    const plannedBytes = t.plan
      ? [...t.plan.move, ...t.plan.prune].reduce((sum, x) => sum + x.b * (x.cnt ?? 1), 0)
      : 0;
    const plannedFullTotal = t.plan ? (t.plan.replacesBase ? plannedBytes : tblFullTotal(t) + plannedBytes) : 0;
    return (
      <>
        <div className="solv-tbl-item"><span className="solv-tbl-name">{tr({ zh: '128 GiB 主机 / full 档总和', en: '128 GiB host / full-tier total' })}</span><span className="solv-tbl-sz">{s.tier}&ensp;{total > 0 ? fmtBytes(total) : tr({ zh: '零盘（现场建）', en: 'in-RAM' })}</span></div>
        {t.move.length > 0 && (
          <div className="solv-tbl-grp">
            <div className="solv-tbl-grp-h">{zh ? '移动表 mt_*' : 'move tables mt_*'}</div>
            {t.move.map(tblItem)}
          </div>
        )}
        {t.prune.length > 0 && (
          <div className="solv-tbl-grp">
            <div className="solv-tbl-grp-h">{zh ? '剪枝表 pt_*' : 'prune tables pt_*'}</div>
            {t.prune.map(tblItem)}
          </div>
        )}
        {(zh ? t.builtZh : t.builtEn) && <p className="solv-tbl-built">{zh ? t.builtZh : t.builtEn}</p>}
        {t.benchmarkTables && <div className="solv-tbl-grp">
          <div className="solv-tbl-grp-h">{tr({ zh: '独立对照表，不计入当前引擎总和', en: 'Separate benchmark tables, excluded from this engine total' })}</div>
          {t.benchmarkTables.map(tblItem)}
        </div>}
        {hasCond && <p className="solv-tbl-note">{tr({
          zh: `† 对角剪枝表默认加载，已计入总和；设 ${s.key === 'pair' ? 'CUBE_PAIR_NO_DIAG' : 'CUBE_EO_NO_DIAG'}=1 可跳过，减少约 10.0 GiB，但剪枝变弱。`,
          en: `† The diagonal pruning table is loaded by default and included in the total; ${s.key === 'pair' ? 'CUBE_PAIR_NO_DIAG' : 'CUBE_EO_NO_DIAG'}=1 skips about 10.0 GiB with weaker pruning.`,
        })}</p>}
        {t.plan && (
          <div className="solv-tbl-grp">
            <div className="solv-tbl-grp-h">{tr({
              zh: `${t.plan.generated === false ? '待生成' : '本机已生成'} ${t.plan.profile} 文件集: ${fmtProfileBytes(plannedFullTotal)}`,
              en: `${t.plan.generated === false ? 'pending' : 'locally generated'} ${t.plan.profile} file set: ${fmtProfileBytes(plannedFullTotal)}`,
            })}</div>
            {t.plan.move.map(tblItem)}
            {t.plan.prune.map(tblItem)}
            <p className="solv-tbl-note">{tr(t.plan.note)}</p>
          </div>
        )}
      </>
    );
  }

  function browBody(s: NativeSolver): ReactNode {
    const b = browserOf(s);
    if (!b) return <p className="solv-modal-p solv-dim">{zh ? '无对应浏览器端求解器。' : 'No browser-side solver.'}</p>;
    return (
      <>
        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '浏览器条目' : 'browser entry'}</span><span className="solv-tbl-sz">{b.key}</span></div>
        <div className="solv-tbl-grp">
          <div className="solv-tbl-grp-h">{zh ? '引擎' : 'engine'}</div>
          <p className="solv-modal-p">{zh ? b.zhEngine : b.enEngine}</p>
        </div>
        <div className="solv-tbl-grp">
          <div className="solv-tbl-grp-h">{zh ? '时延' : 'latency'}</div>
          <p className="solv-modal-p solv-accent">{zh ? b.zhLatency : b.enLatency}</p>
        </div>
      </>
    );
  }

  // 列头 (维度) 说明弹窗 — 承载原各分区的 section note / 卡片散文.
  const dimInfo: Record<string, () => ModalState> = {
    cov: () => ({
      title: zh ? '回填进度' : 'Backfill coverage',
      body: <>
        <p className="solv-modal-p">{zh
          ? `目标 ${fmtInt(target)} 条 ${live ? '实时取自 distribution.json (每次手动跑管道才刷新, 无定时)' : '回退内置快照'} (${snapshot})。`
          : `Target ${fmtInt(target)} ${live ? 'live from distribution.json (refreshes only when the pipeline is run by hand)' : 'fallback snapshot'} (${snapshot}).`}</p>
        <p className="solv-modal-p">{zh
          ? '3×3 子阶段按 3×3 池百分比; 独立小魔方 (222/pyraminx/skewb/sq1) 走 puzzle_distribution.json 新管线, 不计入 3×3 目标, 已灌注即标「已灌注」。点任一回填单元看该求解器明细。'
          : '3×3 sub-stages show a percentage of the 3×3 pool; standalone puzzles (222/pyraminx/skewb/sq1) use the puzzle_distribution.json pipeline, excluded from the 3×3 target, marked “poured” once loaded. Tap any backfill cell for that solver’s detail.'}</p>
      </>,
    }),
    rate: () => ({
      title: tr({ zh: '历史吞吐', en: 'Historical throughput' }),
      body: <p className="solv-modal-p">{tr({
        zh: '此列保留旧 16 核主机在 2026 年 5–6 月的实测稳态。本轮 128 GiB / 18 线程的新表验收使用同一常驻进程：100 条预热，再跑 1,000 条固定样本三轮并逐项验解。各行详情给出样本中位耗时，不替代全语料稳态吞吐。',
        en: 'This column preserves steady-state measurements from the previous 16-core host in May–June 2026. New-table validation on 128 GiB / 18 threads keeps one process resident: 100 warmup inputs followed by three rounds of the same 1,000 inputs, comparing every distance. Row details show sample medians, not full-corpus steady-state throughput.',
      })}</p>,
    }),
    mem: () => ({
      title: zh ? '内存与并行' : 'Memory & parallelism',
      sub: tr({ zh: '验收主机：128 GiB，18 线程', en: 'Validation host: 128 GiB, 18 threads' }),
      body: <>
        <div className="solv-mem-tier"><Cpu size={13} strokeWidth={2} /> huge</div>
        <div className="solv-mem-list">{MEM_LIST_HUGE}</div>
        <p className="solv-modal-p">{zh ? MEM_HUGE.zh : MEM_HUGE.en}</p>
        <div className="solv-mem-tier" style={{ marginTop: 16 }}><Cpu size={13} strokeWidth={2} /> small</div>
        <div className="solv-mem-list">{MEM_LIST_SMALL}</div>
        <p className="solv-modal-p">{zh ? MEM_SMALL.zh : MEM_SMALL.en}</p>
        <div className="solv-mem-tier" style={{ marginTop: 16 }}><Cpu size={13} strokeWidth={2} /> mid</div>
        <div className="solv-mem-list">333-123x2</div>
        <p className="solv-modal-p">{zh ? MEM_MID.zh : MEM_MID.en}</p>
        <p className="solv-modal-p solv-dim" style={{ marginTop: 16 }}>{zh ? MEM_PARALLEL.zh : MEM_PARALLEL.en}</p>
      </>,
    }),
    tbl: () => ({
      title: zh ? '每个求解器的表' : 'Tables per analyzer',
      sub: tr({ zh: '源码核实，128 GiB 主机，full 档', en: 'Source-verified, 128 GiB host, full tier' }),
      body: <p className="solv-modal-p">{tr({
        zh: '显示 128 GiB 主机、启动内存充足时实际加载的表文件总量。标准阶段包含已验收的 61.38 GiB Deep 表，合计 74.30 GiB；EO 包含 high-memory 表。三阶整解显示 Egg 64G 单表。替代档和独立对照表单列，不相加；现场生成的数据不算磁盘表。91.4 GiB 候选尚未建表。',
        en: 'Totals show files loaded on a 128 GiB host with sufficient startup memory. Standard stages include the accepted 61.38 GiB Deep table and total 74.30 GiB; EO includes high-memory tables. Whole-cube statistics show the Egg 64G table. Alternative tiers and separate benchmark tables are not added together; in-RAM data is excluded. The 91.4 GiB candidate remains unbuilt.',
      })}</p>,
    }),
    brow: () => ({
      title: zh ? '浏览器端 WASM' : 'Browser WASM',
      sub: zh ? 'gen 页现算, 每 worker 自带小表 (手机 2 / 桌面 4)' : 'live on gen page, per-worker small tables (mobile 2 / desktop 4)',
      body: <p className="solv-modal-p">{zh
        ? '浏览器装不下 GB 级 huge 表, 故深阶段 (xxxxcross) 比原生慢几个量级; 无 SharedArrayBuffer, worker 之间不共享表。常见比赛已由 comp_steps 预计算秒出, 现算只在未收录比赛兜底。点任一「浏览器」单元看对应 WASM 引擎 + 时延。'
        : 'Browsers cannot hold GB-scale huge tables, so deep stages (xxxxcross) are orders of magnitude slower than native; no SharedArrayBuffer means workers don’t share tables. Common comps are served instantly from comp_steps precompute — live solve is only a fallback for uncovered comps. Tap any “browser” cell for the matching WASM engine + latency.'}</p>,
    }),
  };

  const openDim = (key: string) => setModal(dimInfo[key]());
  const openCell = (s: NativeSolver, dim: 'cov' | 'rate' | 'mem' | 'tbl' | 'brow') => {
    const titleMap = { cov: zh ? '回填' : 'backfill', rate: zh ? '吞吐' : 'throughput', mem: zh ? '内存' : 'memory', tbl: zh ? '表' : 'tables', brow: zh ? '浏览器' : 'browser' };
    const bodyMap = { cov: covBody, rate: rateBody, mem: memBody, tbl: tblBody, brow: browBody };
    setModal({ title: `${displayName(s)} ${titleMap[dim]}`, body: bodyMap[dim](s) });
  };

  // 单元值渲染 (紧凑)
  const covCell = (s: NativeSolver): { node: ReactNode; tone: string } => {
    if (s.puzzle) {
      const done = puzzleDone(s);
      return { node: done ? (zh ? '已灌注' : 'poured') : (zh ? '待灌注' : 'pending'), tone: done ? 'solv-tone-ok' : 'solv-tone-dim' };
    }
    const rows = rowsOf(s);
    const status = deriveStatus(rows, target);
    const pct = Math.min(100, (rows / target) * 100);
    const tone = status === 'complete' ? 'solv-tone-ok' : status === 'partial' ? 'solv-tone-warn' : 'solv-tone-dim';
    return { node: pct >= 99.95 ? '100%' : pct < 0.1 ? `${pct.toFixed(2)}%` : `${pct.toFixed(1)}%`, tone };
  };

  return (
    <div className="solv-page">
      <DevTopbar standalone>
        <span className="solv-snapshot" title={live ? (zh ? '覆盖率实时取自 distribution.json' : 'coverage live from distribution.json') : (zh ? '回退到内置快照' : 'fallback to built-in snapshot')}>
          {zh ? '数据' : 'data'} {snapshot}{live ? ' ↻' : ''}
        </span>
      </DevTopbar>
      <div className="dev-width">

        <header className="solv-hero">
          <SolverPreview />
          <h1 className="dev-page-title">{tr({ zh: '求解器', en: 'Solvers' })}</h1>
          <p className="solv-sub">
            {tr({ zh: '比较原生分析器的性能与内存需求，查看浏览器求解器支持的魔方和求解方法。', en: 'Compare native analyzer performance and memory use, or explore the puzzles and methods supported by browser solvers.' })}
          </p>
          <div className="solv-sub solv-related">
            <Link href="/dev/solvers/compare" prefetch={false}>
              {tr({ zh: '三阶最优求解器对比：CubeRoot / Egg', en: '3×3 optimal solver comparison: CubeRoot / Egg' })}
            </Link>
            <Link href="/dev/solvers/xcross-ranking" prefetch={false}>
              {tr({ zh: '十字课堂（十字、XCross、XXCross）', en: 'Cross Lab (Cross, XCross, XXCross)' })}
            </Link>
          </div>
          <div className="solv-herostats">
            <div className="solv-stat"><span className="solv-stat-num">{NATIVE.length}</span><span className="solv-stat-label">{zh ? '原生分析器' : 'native analyzers'}</span></div>
            <div className="solv-stat"><span className="solv-stat-num">128<small>GiB</small></span><span className="solv-stat-label">{tr({ zh: '验收主机内存', en: 'validation host RAM' })}</span></div>
            <div className="solv-stat"><span className="solv-stat-num">{completeN}<small>/{NATIVE.length}</small></span><span className="solv-stat-label">{zh ? '已补齐' : 'fully covered'}</span></div>
            <div className="solv-stat"><span className="solv-stat-num">0.9–1.25M<small>/s</small></span><span className="solv-stat-label">{tr({ zh: '旧机历史吞吐', en: 'previous-host throughput' })}</span></div>
            <div className="solv-stat"><span className="solv-stat-num">{BROWSER_TS.length}</span><span className="solv-stat-label">{zh ? '纯 TS 非 WCA' : 'pure-TS non-WCA'}</span></div>
          </div>
        </header>

        <NativeQuickStart />

        {/* 原生分析器矩阵 */}
        <section className="solv-section">
          <header className="solv-sec-head">
            <Database size={15} strokeWidth={2} />
            <h2>{zh ? '原生分析器' : 'Native analyzers'}</h2>
            <span className="solv-sec-note">{zh ? '点单元格 / 列头看详情' : 'tap a cell / header'}</span>
          </header>
          <p className="solv-tbl-intro">{tr({ zh: '2026-11-11：共建成 8 张三阶表。61.38 GiB Deep 表使标准阶段暖缓存样本约快 2.36 倍；F2B 联合表约快 2.8 倍，Pseudo F2LEO 紧排表使样本耗时下降 10.7%。', en: '2026-11-11: eight new 3×3 tables generated. The 61.38 GiB Deep table makes the warm standard-stage sample about 2.36× faster; the F2B joint table achieves about 2.8×, and compact Pseudo F2LEO reduces sample time by 10.7%.' })}</p>
          <div className="solv-mx-wrap" data-table-scroll>
            <table className="solv-mx">
              <thead>
                <tr>
                  <th className="solv-mx-corner" scope="col">{zh ? '求解器' : 'solver'}</th>
                  <th scope="col"><button type="button" className="solv-mx-hbtn" onClick={() => openDim('cov')}><Database size={12} strokeWidth={2} />{zh ? '回填' : 'backfill'}</button></th>
                  <th scope="col"><button type="button" className="solv-mx-hbtn" onClick={() => openDim('rate')}><Gauge size={12} strokeWidth={2} />{tr({ zh: '历史吞吐', en: 'historical /s' })}</button></th>
                  <th scope="col"><button type="button" className="solv-mx-hbtn" onClick={() => openDim('mem')}><HardDrive size={12} strokeWidth={2} />{zh ? '内存' : 'memory'}</button></th>
                  <th scope="col"><button type="button" className="solv-mx-hbtn" onClick={() => openDim('tbl')}><Layers size={12} strokeWidth={2} />{zh ? '表' : 'tables'}</button></th>
                  <th scope="col"><button type="button" className="solv-mx-hbtn" onClick={() => openDim('brow')}><Globe size={12} strokeWidth={2} />{zh ? '浏览器' : 'browser'}</button></th>
                </tr>
              </thead>
              <tbody>
                {NATIVE.map((s) => {
                  const t = TABLES[s.key];
                  const total = t ? tblTotal(t) : 0;
                  const b = browserOf(s);
                  const cc = covCell(s);
                  return (
                    <tr key={s.key}>
                      <th scope="row" className="solv-mx-name">
                        <span className="solv-mx-nm">{displayName(s)}</span>
                        <span className="solv-mx-sub">{subName(s)}</span>
                      </th>
                      <td className="solv-mx-cell">
                        <button type="button" className="solv-mx-btn" onClick={() => openCell(s, 'cov')}>
                          <span className={`solv-mx-val ${cc.tone}`}>{cc.node}</span>
                        </button>
                      </td>
                      <td className="solv-mx-cell">
                        <button type="button" className="solv-mx-btn" onClick={() => openCell(s, 'rate')}>
                          <span className={`solv-mx-val ${s.rate == null ? 'solv-tone-dim' : ''}`}>
                            {s.rate == null ? (zh ? '未实测' : 'n/a') : <>{s.rate >= 10000 ? `${(s.rate / 1e6).toFixed(2)}M` : s.rate}<small>/s</small></>}
                          </span>
                        </button>
                      </td>
                      <td className="solv-mx-cell">
                        <button type="button" className="solv-mx-btn" onClick={() => openCell(s, 'mem')}>
                          <span className="solv-mx-val solv-tone-accent">{s.tier}</span>
                        </button>
                      </td>
                      <td className="solv-mx-cell">
                        <button type="button" className="solv-mx-btn" onClick={() => openCell(s, 'tbl')}>
                          <span className={`solv-mx-val ${total > 0 ? '' : 'solv-tone-dim'}`}>{total > 0 ? fmtBytes(total) : (zh ? '零盘' : 'in-RAM')}</span>
                        </button>
                      </td>
                      <td className="solv-mx-cell">
                        {b ? (
                          <button type="button" className="solv-mx-btn" onClick={() => openCell(s, 'brow')}>
                            <span className="solv-mx-val solv-mx-eng">{engineShort(b)}</span>
                          </button>
                        ) : <span className="solv-mx-val solv-tone-dim solv-mx-pad">—</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* 纯 TS 非 WCA 求解器 */}
        <section className="solv-section">
          <header className="solv-sec-head">
            <Boxes size={15} strokeWidth={2} />
            <h2>{zh ? '纯 TS 非 WCA 求解器' : 'Pure-TS non-WCA solvers'}</h2>
          </header>
          <p className="solv-tbl-intro">{tr({ zh: 'A 至 C 档可求最短解。D 档分两阶段求解，解的质量因魔方而异。', en: 'Tiers A–C can find shortest solutions. Tier D uses two phases, and solution quality varies by puzzle.' })}</p>
          <div className="solv-mx-wrap" data-table-scroll>
            <table className="solv-mx">
              <thead>
                <tr>
                  <th className="solv-mx-corner" scope="col">{zh ? '求解器' : 'solver'}</th>
                  <th scope="col">{zh ? '档位' : 'tier'}</th>
                  <th scope="col">{zh ? '质量' : 'quality'}</th>
                  <th scope="col">{zh ? '态' : 'states'}</th>
                  <th scope="col">God</th>
                  <th scope="col">{zh ? '方法' : 'method'}</th>
                </tr>
              </thead>
              <tbody>
                {BROWSER_TS.map((s) => {
                  const q = TS_QUALITY[s.quality];
                  const gods = typeof s.gods === 'object' ? tr(s.gods) : s.gods;
                  const stateNote = zh ? s.zhStates : s.enStates;
                  return (
                    <tr key={s.event}>
                      <th scope="row" className="solv-mx-name">
                        <Link className="solv-mx-nm solv-ts-link" href={`/scramble/solver?event=${s.event}`} prefetch={false}>{zh ? s.zhName : s.enName}</Link>
                      </th>
                      <td className="solv-mx-cell"><span className="solv-mx-val solv-tone-dim">{zh ? TS_TIER_LABEL[s.tier].zh : TS_TIER_LABEL[s.tier].en}</span></td>
                      <td className="solv-mx-cell"><span className={`solv-badge ${q.cls} solv-mx-pad`}>{zh ? q.zh : q.en}</span></td>
                      <td className="solv-mx-cell"><span className="solv-mx-val solv-mx-states" title={s.states}>{s.states}</span></td>
                      <td className="solv-mx-cell"><span className="solv-mx-val solv-mx-detail solv-tone-dim">{gods ?? '—'}</span></td>
                      <td className="solv-mx-cell">
                        <button type="button" className="solv-mx-btn" onClick={() => setModal({
                          title: `${zh ? s.zhName : s.enName} ${zh ? '方法' : 'method'}`,
                          body: <>
                            <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '档位 / 质量' : 'tier / quality'}</span><span className="solv-tbl-sz">{zh ? TS_TIER_LABEL[s.tier].zh : TS_TIER_LABEL[s.tier].en}&ensp;{zh ? q.zh : q.en}</span></div>
                            <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '态' : 'states'}</span><span className="solv-tbl-sz">{s.states}{stateNote ? ` ${stateNote}` : ''}</span></div>
                            {gods && <div className="solv-tbl-item"><span className="solv-tbl-name">God</span><span className="solv-tbl-sz">{gods}</span></div>}
                            <p className="solv-modal-p">{zh ? s.zhMethod : s.enMethod}</p>
                          </>,
                        })}>
                          <span className="solv-mx-val solv-tone-accent">{zh ? '查看' : 'view'}</span><ChevronRight size={14} className="solv-mx-more" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="solv-ts-planned">
            <span className="solv-ts-planned-h">{tr({ zh: "规划中", en: "Planned" })}</span>{' '}
            {NONWCA_TS_PLANNED.map((p, i) => (
              <span key={p.event}>{i > 0 ? ' ' : ''}{zh ? p.zh : p.en}</span>
            ))}
          </p>
          <p className="solv-browser-note">
            {tr({ zh: '步数分布：A 档统计全部状态，C 档离线采样，D 档展示离线预计算结果。', en: 'Move-count distributions cover every state for tier A, use offline samples for C, and use precomputed results for D.' })}
          </p>
        </section>

        {/* 计时器「按步数」度量求解器 (纯 TS, /timer 生成+真题筛选 + /scramble 分布多口径共用) */}
        <section className="solv-section">
          <header className="solv-sec-head">
            <Gauge size={15} strokeWidth={2} />
            <h2>{tr({ zh: "计时器的步数指标", en: "Timer move counts" })}</h2>
            <span className="solv-sec-note">{tr({ zh: "打乱生成、真题筛选和步数统计共用同一套指标。", en: "Scramble generation, competition filters and statistics use the same metrics." })}</span>
          </header>
          <div className="solv-mx-wrap" data-table-scroll>
            <table className="solv-mx">
              <tbody>
                <tr>
                  <th scope="row" className="solv-mx-name">
                    <span className="solv-mx-nm">{zh ? '2×2 四口径' : '2×2 four metrics'}</span>
                    <span className="solv-mx-sub">{zh ? '底面，底层，魔方，QTM' : 'face, layer, cube, QTM'}</span>
                  </th>
                  <td className="solv-mx-cell"><span className="solv-mx-val solv-tone-dim">{zh ? '查表 + IDA*' : 'tables + IDA*'}</span></td>
                  <td className="solv-mx-cell"><span className="solv-badge solv-q-optimal solv-mx-pad">{zh ? '可证精确' : 'provably exact'}</span></td>
                  <td className="solv-mx-cell"><span className="solv-mx-val">3,674,160</span></td>
                  <td className="solv-mx-cell"><span className="solv-mx-val solv-tone-dim">0–5, 0–7, 0–11, 0–14</span></td>
                  <td className="solv-mx-cell">
                    <button type="button" className="solv-mx-btn" onClick={() => setModal({
                      title: zh ? '2×2 按步数度量，方法' : '2×2 by-steps metrics, method',
                      body: <>
                        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '态' : 'states'}</span><span className="solv-tbl-sz">3,674,160 = 7!·3⁶ {zh ? '(DBL 角固定 gauge, U/R/F 9 招 HTM)' : '(DBL corner fixed gauge, U/R/F 9 HTM moves)'}</span></div>
                        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '口径' : 'metrics'}</span><span className="solv-tbl-sz">{zh ? '底面 0–5(任一面同色)，底层 0–7(任一整层)，魔方 HTM 0–11，QTM 0–14, 全部色中立' : 'first face 0–5 (any solid face), first layer 0–7, cube HTM 0–11, QTM 0–14, all color-neutral'}</span></div>
                        <p className="solv-modal-p">{zh
                          ? '浏览器(/timer 按步数生成):均匀随机态拒绝采样 + 子目标/整解 IDA*(双剪枝表惰性建, 零表下载), 接受态出 WCA 式最优等态打乱。离线(统计管道 build_puzzle_metrics.mts):create222MetricEvaluator 全空间 BFS 距离表 —— perm(5040)×ori(729) 坐标独立演化 → 两张 move 表, face/layer 多源 BFS + HTM BFS + QTM 四分转 BFS, 建表 ~2s 后每条 O(1);对 24 万条 IDA* 结果 0 mismatch。同一份预计算喂 /scramble 分布「度量」下拉 + /timer WCA 真题稀有区间(如底层=0)即时出题。lib/cube222-metric.ts。'
                          : 'Browser (/timer by-move-count generation): uniform random-state rejection sampling + subgoal/full-solve IDA* (two pruning tables built lazily, zero downloads); accepted states emit a WCA-style optimal-equivalent scramble. Offline (stats pipeline build_puzzle_metrics.mts): create222MetricEvaluator full-space BFS distance tables — perm(5040)×ori(729) coordinates evolve independently → two move tables; multi-source BFS for face/layer, HTM BFS, quarter-turn BFS for QTM; ~2s build then O(1) per scramble; 0 mismatches against 240k IDA*-computed rows. The same precompute feeds the /scramble metric dropdown and instant rare-range real scrambles (e.g. layer=0) on /timer. lib/cube222-metric.ts.'}</p>
                      </>,
                    })}>
                      <span className="solv-mx-val solv-tone-accent">{zh ? '查看' : 'view'}</span><ChevronRight size={14} className="solv-mx-more" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
                <tr>
                  <th scope="row" className="solv-mx-name">
                    <span className="solv-mx-nm">{zh ? '金字塔双口径' : 'Pyraminx two metrics'}</span>
                    <span className="solv-mx-sub">{zh ? 'V 魔方' : 'V cube'}</span>
                  </th>
                  <td className="solv-mx-cell"><span className="solv-mx-val solv-tone-dim">{zh ? '面片态 IDA*' : 'facelet IDA*'}</span></td>
                  <td className="solv-mx-cell"><span className="solv-badge solv-q-optimal solv-mx-pad">{zh ? '可证精确' : 'provably exact'}</span></td>
                  <td className="solv-mx-cell"><span className="solv-mx-val">933,120</span></td>
                  <td className="solv-mx-cell"><span className="solv-mx-val solv-tone-dim">V 0–7 {zh ? '魔方' : 'cube'} 0–11</span></td>
                  <td className="solv-mx-cell">
                    <button type="button" className="solv-mx-btn" onClick={() => setModal({
                      title: zh ? '金字塔 V/魔方度量，方法' : 'Pyraminx V/cube metrics, method',
                      body: <>
                        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '态' : 'states'}</span><span className="solv-tbl-sz">933,120 = 360·2⁵·3⁴ {zh ? '(body, tips 独立剥离)' : '(body; tips independent, stripped)'}</span></div>
                        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '口径' : 'metrics'}</span><span className="solv-tbl-sz">{zh ? 'V 步 0–7(4 面框架最短 V-solve 取 min)，魔方 0–11(去 tips 整解最优)' : 'V 0–7 (min V-solve across the 4 face frames), cube 0–11 (tips-excluded optimal full solve)'}</span></div>
                        <p className="solv-modal-p">{zh
                          ? 'cstimer gsolver pyraCube 移植:24 字符面片态(F R L D ×6)+ R U L B 四角 120° 招, IDA* 精确最优(~1000–3000 条/s, 零表下载)。同一求解器喂 /timer「按步数」(V/魔方生成与筛选)与统计管道 pyraminx_metrics.csv(/scramble 分布「度量」下拉 + 真题稀有桶)。timer/_lib/solver/pyra.ts。'
                          : 'Port of cstimer gsolver pyraCube: 24-char facelet state (F R L D ×6) + R U L B 120° corner moves, exact-optimal IDA* (~1000–3000 scrambles/s, zero downloads). The same solver powers /timer by-steps (V/cube generation + filtering) and the stats pipeline pyraminx_metrics.csv (the /scramble metric dropdown + rare real-scramble buckets). timer/_lib/solver/pyra.ts.'}</p>
                      </>,
                    })}>
                      <span className="solv-mx-val solv-tone-accent">{zh ? '查看' : 'view'}</span><ChevronRight size={14} className="solv-mx-more" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 纯 TS 3×3 STM 最优(研究级,引擎就绪 / UI 待接) */}
        <section className="solv-section">
          <header className="solv-sec-head">
            <Boxes size={15} strokeWidth={2} />
            <h2>{tr({ zh: "三阶 STM 最优求解", en: "Optimal 3\u00d73 slice-turn solutions" })}</h2>
            <span className="solv-sec-note">{tr({ zh: "研究用 TypeScript 引擎，暂无网页入口。", en: "Research TypeScript engine. A web interface is pending." })}</span>
          </header>
          <div className="solv-mx-wrap" data-table-scroll>
            <table className="solv-mx">
              <tbody>
                <tr>
                  <th scope="row" className="solv-mx-name">
                    <span className="solv-mx-nm">{zh ? '3×3×3 STM 最优' : '3×3×3 STM optimal'}</span>
                    <span className="solv-mx-sub">{zh ? '转层计步' : 'slice-turn'}</span>
                  </th>
                  <td className="solv-mx-cell"><span className="solv-mx-val solv-tone-dim">{zh ? '研究级 IDA*' : 'research IDA*'}</span></td>
                  <td className="solv-mx-cell"><span className="solv-badge solv-q-optimal solv-mx-pad">{zh ? '可证最优' : 'provably optimal'}</span></td>
                  <td className="solv-mx-cell"><span className="solv-mx-val">~4.3×10¹⁹</span></td>
                  <td className="solv-mx-cell"><span className="solv-mx-val solv-tone-dim">{zh ? 'STM ∈ [18,20]' : 'STM ∈ [18,20]'}</span></td>
                  <td className="solv-mx-cell">
                    <button type="button" className="solv-mx-btn" onClick={() => setModal({
                      title: zh ? '3×3×3 STM 最优，方法' : '3×3×3 STM optimal, method',
                      body: <>
                        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '态' : 'states'}</span><span className="solv-tbl-sz">~4.3×10¹⁹ {zh ? '(目标含 6 中心归位, 中心置换群 24 阶)' : '(goal includes 6 centers home; center-perm group 24)'}</span></div>
                        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '上帝之数' : "God's number"}</span><span className="solv-tbl-sz">STM ∈ [18,20]</span></div>
                        <p className="solv-modal-p">{zh
                          ? '转层计步(Slice Turn Metric)可证最优:Korf 风 IDA* + Kociemba/Korf 模式数据库(角 8!×3⁷ + 双 6 棱 12P6×2⁶,h=max,绝不相加)。纯 TS,实用至 ~深度 12;superflip 等深态正确但慢(启发强度墙,非 bug)。173MB 表离线建,生产走 Node daemon(同 cube48opt);目前仅引擎 + 测试,UI 未接。lib/stm-solver.ts + stm-cube.ts。'
                          : 'Provably-optimal Slice Turn Metric: Korf-style IDA* + Kociemba/Korf pattern DBs (corner 8!×3⁷ + two 6-edge 12P6×2⁶, h=max — never summed). Pure TS, practical to ~depth 12; superflip-class deep states are correct but slow (heuristic-strength wall, not a bug). 173MB tables built offline, production via a Node daemon (like cube48opt); engine + tests only for now, UI not yet wired. lib/stm-solver.ts + stm-cube.ts.'}</p>
                      </>,
                    })}>
                      <span className="solv-mx-val solv-tone-accent">{zh ? '查看' : 'view'}</span><ChevronRight size={14} className="solv-mx-more" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* 魔表不进 NONWCA_TS(那张表的 event 集被 CI 锁死 == CSTIMER_SOLVABLE_IDS,且 A/B/C/D
            四档说的是非 WCA 小魔方的状态空间打法,套不上);它是**唯一一个**用纯 TS 在浏览器里
            现算、可证最优的 WCA 项目,故单列一节。 */}
        <section className="solv-section">
          <header className="solv-sec-head">
            <Boxes size={15} strokeWidth={2} />
            <h2>{tr({ zh: "魔表最优求解", en: "Optimal Clock solutions" })}</h2>
            <span className="solv-sec-note">{tr({ zh: "浏览器本地建表求解。", en: "Tables are built in the browser." })}</span>
          </header>
          <div className="solv-mx-wrap" data-table-scroll>
            <table className="solv-mx">
              <tbody>
                <tr>
                  <th scope="row" className="solv-mx-name">
                    <span className="solv-mx-nm">{zh ? '魔表' : "Rubik's Clock"}</span>
                    <span className="solv-mx-sub">{zh ? '一步 = 针脚组合 × 一次转动' : 'one move = pin pattern × one turn'}</span>
                  </th>
                  <td className="solv-mx-cell"><span className="solv-mx-val solv-tone-dim">{zh ? '双侧枚举 + 迭代加深' : 'two-side enumeration + IDA'}</span></td>
                  <td className="solv-mx-cell"><span className="solv-badge solv-q-optimal solv-mx-pad">{zh ? '可证最优' : 'provably optimal'}</span></td>
                  <td className="solv-mx-cell"><span className="solv-mx-val">1,283,918,464,548,864</span></td>
                  <td className="solv-mx-cell"><span className="solv-mx-val solv-tone-dim">12</span></td>
                  <td className="solv-mx-cell">
                    <button type="button" className="solv-mx-btn" onClick={() => setModal({
                      title: zh ? '魔表 方法' : "Rubik's Clock, method",
                      body: <>
                        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '态' : 'states'}</span><span className="solv-tbl-sz">12¹⁴ = 1,283,918,464,548,864 {zh ? '(阿贝尔群 (Z₁₂)¹⁴)' : '(abelian, (Z₁₂)¹⁴)'}</span></div>
                        <div className="solv-tbl-item"><span className="solv-tbl-name">{zh ? '上帝之数' : "God's number"}</span><span className="solv-tbl-sz">12 {zh ? '(Kogler 2014;全空间分布已知)' : '(Kogler 2014; full distribution known)'}</span></div>
                        <p className="solv-modal-p">{zh
                          ? '魔表群是阿贝尔群,且正面转动碰不到背面自有盘、反之亦然,两侧只通过 4 个角盘耦合。于是每侧建一张 Z₁₂⁴ → 最少步数的表(20,736 项,现场建、无落盘),答案 = min_α (F[α] + B[α − 角目标]);两侧按步数上限迭代加深,收敛判据保证漏掉的解不可能更短 —— 可证最优,不是近似。约 10ms/态,纯 TS、零 worker、零下载表。全空间分布(Rokicki 陪集法)与全部 39,248 个 12 步状态用作精确对账集。@cuberoot/puzzle-solvers/clock。'
                          : 'The clock group is abelian, and front moves never touch the back-only dials (and vice versa) — the two sides couple only through the 4 corner dials. So each side gets a Z₁₂⁴ → fewest-moves table (20,736 entries, built on the fly, nothing downloaded) and the answer is min_α (F[α] + B[α − corner target]); both sides iterative-deepen with a convergence test proving no shorter solution was skipped — provably optimal, not approximate. ~10ms per state, pure TS, no worker, no tables. Rokicki\'s full-space distribution and all 39,248 distance-12 states serve as exact regression oracles. @cuberoot/puzzle-solvers/clock.'}</p>
                      </>,
                    })}>
                      <span className="solv-mx-val solv-tone-accent">{zh ? '查看' : 'view'}</span><ChevronRight size={14} className="solv-mx-more" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <footer className="solv-foot">
          <span>{tr({ zh: '覆盖率来自 distribution.json；表配置核对于 2026-11-11。历史吞吐保留旧机 2026 年 5–6 月的测量。', en: 'Coverage comes from distribution.json; table configuration was checked on 2026-11-11. Historical throughput retains the previous-host measurements from May–June 2026.' })}</span>
          <Link href="/dev" className="solv-foot-link">/dev</Link>
        </footer>
      </div>

      {modal && (
        <SolverDetailModal modal={modal} closeLabel={zh ? '关闭' : 'Close'} onClose={() => setModal(null)} />
      )}
    </div>
  );
}

function SolverDetailModal({ modal, closeLabel, onClose }: {
  modal: NonNullable<ModalState>;
  closeLabel: string;
  onClose: () => void;
}) {
  const { motionRef, close } = useDialogMotion(onClose);
  const backdropProps = useModalDismiss(close);
  return (
    <div ref={motionRef} className="solv-modal-backdrop" {...backdropProps}>
      <div className="solv-modal" role="dialog" aria-modal="true">
        <div className="solv-modal-head">
          <div>
            <h3 className="solv-modal-title">{modal.title}</h3>
            {modal.sub && <p className="solv-modal-sub">{modal.sub}</p>}
          </div>
          <button type="button" className="solv-modal-x" onClick={close} aria-label={closeLabel}>
            <X size={18} strokeWidth={2} />
          </button>
        </div>
        <div className="solv-modal-body">{modal.body}</div>
      </div>
    </div>
  );
}
