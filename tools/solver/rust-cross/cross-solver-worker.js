// cross-solver 模块 worker:在后台线程加载 Rust WASM + 表,跑 cross 系列
// (cross/xc/xxc/xxxc/xxxxc)求解,不阻塞 UI 线程。
//
// 表来路(2026-07-27 重划):mt_*(移动表)一律 WASM 内现场生成(mt_gen,几十毫秒),
// 只有 pt_*/opt_*(BFS 产物)还需 fetch。std 池再拆两段 —— init 只拉 pt_cross(gz 50KB)
// 即可算纯十字,xcross+ 的 pt_cross_C4E0(gz 20MB)靠 ensure_xcross 惰性补。
//
// 消息协议(main → worker):
//   { type:'init', glueUrl, wasmUrl, tablesBase, tableQuery, need, xcross, gz? }
//   { type:'ensure_xcross', id, gz? }   gz = 主线程整池只下一次的那份 gzip 字节
//   { type:'solve', id, scramble, variant, cumulative }
//   { type:'moves', id, scramble, variant, face, extra, cap }
// (worker → main):
//   { type:'ready' } | { type:'xcross_ready', id } | { type:'error', error }
//   | { type:'result', id, values } | { type:'moves', id, data }
//   | { type:'face_progress', id, face, value }   逐视角进度,见下
//
// variant:0=cross,1=xc,2=xxc,3=xxxc,4=xxxxc。values 是普通 number[]。
// moves.data = { len, combo, sols:string[] }(单格多解步骤,sols 带视角前缀)。

let solver = null;       // CrossSolverWasm(std cross/xc..xxxxc);xcross 段惰性 attach
let f2leoSolver = null;  // F2leoSolverWasm(f2leo / pseudo),只需 pt_cross
let variantSolver = null;// VariantSolverWasm(pair / eo / pseudo / pseudo_pair),小表显式逐槽追踪
let block222Solver = null;// Block222SolverWasm(2x2x2 块),零下载,距离表现场 BFS
let daisySolver = null;  // DaisySolverWasm(四条指定色棱围绕对面中心),零下载,edge4 全空间精确 BFS
let firstLayerSolver = null; // FirstLayerSolverWasm(First Face / First Layer),预构建 bundle 直载
let roux223Solver = null; // Roux223SolverWasm(FB 方块/1x2x3/双1x2x3 + Petrus 2x2x2/2x2x3),零下载
let eoDrSolver = null;    // EoDrSolverWasm(EO/EOLine/DR),零表下载,微表现场建
let htrSolver = null;     // HtrSolverWasm(DR→HTR),零表下载,2.8MB 距离表首查惰性现场 BFS
let htr2Solver = null;    // HtrPhase2SolverWasm(G3→solved),零表下载,648KB 距离表首查惰性现场 BFS
let frSolver = null;      // FrSolverWasm(HTR→FR,Floppy 还原),零表下载,3456 态陪集表首查惰性现场 BFS
let chainSolver = null;   // ChainSolverWasm(mallard 链式 EO→DR→HTR→[FR]→Finish),零表下载,首查惰性建全套距离表
let crossRestrictSolver = null; // CrossRestrictSolverWasm(or18 式受限最优十字:6面+6宽+3中层+3旋转 54-move),零表下载,构造即建 coord/center transition
let xcrossRestrictSolver = null; // XCrossRestrictSolverWasm(受限最优 xcross=十字+1 F2L 对,54-move + 中心追踪 + 双 PDB IDA*),零表下载,构造现场建表
let cube222Solver = null;  // Cube222SolverWasm(2x2x2 口袋魔方整解最优),拉 opt_222(3.6MB)直接 from_dist
let pyraminxSolver = null; // PyraminxSolverWasm(金字塔整解最优,含 tips),拉 opt_pyraminx(0.9MB)直接 from_dist
let skewbSolver = null;   // SkewbSolverWasm(斜转整解最优),拉 opt_skewb(3.0MB)直接 from_dist

// 表 URL:主线程给 base(prod 直指 static.cuberoot.me,省掉主域 307 一跳)+ 一个长缓存
// 版本 query(表内容不变,配 nginx immutable → 一次下完永久命中)。
let tableQuery = '';
let nativeHost = null;
const postMessage = (message) => nativeHost ? nativeHost.postMessage(message) : self.postMessage(message);
const now = () => nativeHost ? nativeHost.now() : performance.now();

function tableUrl(base, name) {
  return `${base}/${name}.bin.gz${tableQuery ? `?${tableQuery}` : ''}`;
}

// 逐视角进度回调工厂(variant_stage / f2leo_stage 用)。WASM 每定下一个视角就 call 进来,
// 立刻 postMessage 给主线程 —— 这些 6 视角网格是**一次同步调用**跑完的(eo xxxxcross 实测
// 几十秒到几分钟),不逐格回报的话主线程在整段时间里收不到任何消息,UI 只有六个转圈。
// 最终那条 { type:'variant'|'f2leo', values } 仍是权威结果,进度只是提前把已定的格子交出去。
function onFace(id) {
  return (face, value) => postMessage({ type: 'face_progress', id, face, value });
}

async function gunzip(buf) {
  const stream = new Response(buf).body.pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function fetchTable(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${url}: ${res.status}`);
  const buf = await res.arrayBuffer();
  // 判 .gz 要看**路径**:URL 带 ?tv= 版本 query 时 url.endsWith('.gz') 是 false,
  // 会把 gzip 原字节直接喂给 WASM → magic 校验失败 panic('unreachable')。
  if (new URL(url, self.location.href).pathname.endsWith('.gz')) return gunzip(buf);
  return new Uint8Array(buf);
}

// 整解最优求解器(2x2x2/金字塔/斜转):优先拉预算好的全空间距离表(opt_*.bin.gz)
// 直接 from_dist 即时构造(秒算,无现场 BFS);表缺失/CDN 未就绪时回退现场 BFS 构造
// (首查 ~1s),保证始终可用。
async function buildOpt(tablesBase, name, Ctor) {
  try {
    const dist = await (nativeHost ? nativeHost.readTable(name) : fetchTable(tableUrl(tablesBase, name)));
    return Ctor.from_dist(dist);
  } catch {
    return new Ctor();
  }
}

// init 即按 `need` 拉所需表 + 建求解器,**然后**才发 ready —— 池子串行预热(同一时刻只
// 一个 worker 在 init),靠这点避免 N 个 worker 同时 fetch 同批表把 dev server 打到
// "Failed to fetch"。
//
// 2026-07-27:mt_*(移动表)全部改为 WASM 内现场生成(mt_gen),不再下载 —— 只有 pt_*
// (BFS 剪枝表)还得 fetch。`need='cross'` 因此只拉 pt_cross(gz 50KB)就能算纯十字;
// xcross 及以上要的 pt_cross_C4E0(gz 20MB)走 ensureXCross 惰性补(见下)。
async function init(glueUrl, wasmUrl, tablesBase, need, wantXCross, xcrossGz, xcrossBytes) {
  const pendingTables = new Map();
  const get = (n) => {
    if (!pendingTables.has(n)) {
      // The 49 KB cross table ships beside the engine, including installed hosts.
      // Older deployments can still fall back to their configured table origin.
      const remoteUrl = tableUrl(tablesBase, n);
      if (n === 'pt_cross_C4E0' && xcrossBytes) {
        pendingTables.set(n, Promise.resolve(new Uint8Array(xcrossBytes)));
      } else if (nativeHost) {
        pendingTables.set(n, nativeHost.readTable(n));
      } else {
        // Android's asset packager expands .gz files and strips the suffix.
        // Only Capacitor Android serves the bundled worker from https://localhost.
        const suffix = new URL(glueUrl).origin === 'https://localhost' ? '.bin' : '.bin.gz';
        const localUrl = new URL(`tables/${n}${suffix}${tableQuery ? '?' + tableQuery : ''}`, glueUrl).href;
        pendingTables.set(n, n === 'pt_cross' && localUrl !== remoteUrl
          ? fetchTable(localUrl).catch(() => fetchTable(remoteUrl))
          : fetchTable(remoteUrl));
      }
    }
    return pendingTables.get(n);
  };
  // Independent downloads must overlap, rather than paying three network waits.
  const moduleReady = nativeHost ? nativeHost.loadModule() : Promise.all([import(glueUrl), fetch(wasmUrl)]).then(async ([mod, response]) => {
    if (!response.ok) throw new Error(`fetch ${wasmUrl}: ${response.status}`);
    await mod.default({ module_or_path: response });
    return mod;
  });
  const [mod] = await Promise.all([
    moduleReady,
    ['cross', 'f2leo'].includes(need) ? get('pt_cross') : null,
  ]);
  if (need === 'f2leo') {
    // f2leo / pseudo:唯一下载 pt_cross;4 张 mt 现场生成。pseudo 首次求解再现场建剪枝表。
    f2leoSolver = new mod.F2leoSolverWasm(await get('pt_cross'));
  } else if (need === 'variant') {
    // pair / eo / pseudo / pseudo_pair 小表显式逐槽追踪:6 张 pt 下载,7 张 mt 现场生成。
    const [c4e0, insc4, pair, cross, ep4eo12, pscross] = await Promise.all(
      ['pt_cross_C4E0', 'pt_cross_ins_C4', 'pt_pair_C4E0',
       'pt_cross', 'pt_ep4eo12', 'pt_pscross'].map(get),
    );
    variantSolver = new mod.VariantSolverWasm(c4e0, insc4, pair, cross, ep4eo12, pscross);
  } else if (need === 'block222') {
    // 2x2x2 块:零下载(mt_edge3 + mt_corn 现场生成),距离表构造时现场 BFS(毫秒级)。
    block222Solver = new mod.Block222SolverWasm();
  } else if (need === 'daisy') {
    // Daisy:零下载(mt_edge4 现场生成),190,080 态 / 24 目标精确距离表构造时现场 BFS。
    daisySolver = new mod.DaisySolverWasm();
  } else if (need === 'first_layer') {
    // First Face / First Layer:下载离线预构建的最终移动表 + packed PDB bundle，
    // 构造器只校验/装载，客户端不生成移动表、不跑 44,906,400 态 BFS。
    firstLayerSolver = new mod.FirstLayerSolverWasm(await get('opt_first_layer'));
  } else if (need === 'roux223') {
    // FB(方块/1x2x3/双1x2x3)+ Petrus(2x2x2/2x2x3):零下载,4 张 mt 现场生成;方块与
    // 2x2x2 即建,1x2x3 全表(5.3M 态)与 2x2x3 启发式表首次查询时惰性 BFS(~秒级)。
    // 表是 block222 所需的超集 → 顺手把 Block222 求解器也建上,UI「砖」方法内切阶段
    // (含 2x2x2)同一个池服务,不用换池重载。
    roux223Solver = new mod.Roux223SolverWasm();
    block222Solver = new mod.Block222SolverWasm();
  } else if (need === 'eodr') {
    // EO/EOLine/DR:零表下载,全部微表现场从内置运动学建(EOLine 即建,DR 首查惰性)。
    eoDrSolver = new mod.EoDrSolverWasm();
  } else if (need === 'htr') {
    // HTR(DR→HTR):零表下载,2.8MB 全空间精确距离表首查惰性现场 BFS。
    htrSolver = new mod.HtrSolverWasm();
  } else if (need === 'htr2') {
    // HTR phase-2(G3→solved):零表下载,648KB 全空间精确距离表首查惰性现场 BFS。
    htr2Solver = new mod.HtrPhase2SolverWasm();
  } else if (need === 'fr') {
    // FR(HTR→FR,Floppy 还原):零表下载,3456 态陪集移动/距离表首查惰性现场 BFS。
    frSolver = new mod.FrSolverWasm();
  } else if (need === 'cross_restrict') {
    // or18 式受限最优十字(6面+6宽+3中层+3旋转):零表下载,构造现场建
    // coord_trans(190080×54)+ center_trans(24×54),~数百 ms。BFS 首达即最优。
    crossRestrictSolver = new mod.CrossRestrictSolverWasm();
  } else if (need === 'xcross_restrict') {
    // 受限最优 xcross(十字 + 1 F2L 对):零表下载,构造现场建物理 54-move
    // cross/corner/edge/center transition + 双 PDB（用到才按受限集建）,IDA* h=max 可采纳。
    xcrossRestrictSolver = new mod.XCrossRestrictSolverWasm();
  } else if (need === 'chain') {
    // 链式(EO→DR→HTR→[FR]→Finish):零表下载;首次 solve_chain 现场建
    // EOLine/DR/HTR/htr2 距离表(数秒),fr.enabled 再惰性建 FR 陪集表。
    chainSolver = new mod.ChainSolverWasm();
  } else if (need === '222') {
    // 2x2x2 口袋魔方整解最优:拉 opt_222(3.6MB 全空间精确距离表)直接 from_dist,秒算。
    cube222Solver = await buildOpt(tablesBase, 'opt_222', mod.Cube222SolverWasm);
  } else if (need === 'pyraminx') {
    // 金字塔整解最优(核心+tips):拉 opt_pyraminx(0.9MB 核心全空间距离表)直接 from_dist,秒算。
    pyraminxSolver = await buildOpt(tablesBase, 'opt_pyraminx', mod.PyraminxSolverWasm);
  } else if (need === 'skewb') {
    // 斜转整解最优:拉 opt_skewb(3.0MB 全空间 3,149,280 态距离表)直接 from_dist,秒算。
    skewbSolver = await buildOpt(tablesBase, 'opt_skewb', mod.SkewbSolverWasm);
  } else {
    // std(cross/xc/xxc/xxxc/xxxxc):默认只拉 pt_cross(gz 50KB)建纯十字段;
    // 若池已知本会话要算 xcross+(wantXCross),顺手把 20MB 的 pt_cross_C4E0 一并拉上,
    // 免得刚 ready 又立刻补一次 —— 字节优先用主线程递过来的那份(整池只下一次)。
    solver = new mod.CrossSolverWasm(await get('pt_cross'));
    crossTablesBase = tablesBase;
    if (wantXCross) await attachXCross(xcrossGz, xcrossBytes);
  }
}

// std 池的 xcross 段惰性补表。init 完成前调用会先等 init(worker 的 onmessage 是 async,
// 多条消息会并发进入,不串行化就可能在 solver 还是 null 时 attach)。
let crossTablesBase = '';
let initDone = null;      // init 的 Promise,供后续消息 await
let xcrossPending = null; // 进行中的 attach,合并重复请求
// New callers supply one verified raw table shared across the pool. The gzip /
// fetch fallback only supports older hosts during a rolling static deployment.
function attachXCross(gz, raw) {
  if (!solver) throw new Error('cross solver not initialized');
  if (solver.has_xcross()) return Promise.resolve();
  if (!xcrossPending) {
    xcrossPending = (raw ? Promise.resolve(new Uint8Array(raw))
      : nativeHost ? nativeHost.readTable('pt_cross_C4E0')
        : gz ? gunzip(gz) : fetchTable(tableUrl(crossTablesBase, 'pt_cross_C4E0')))
      .then((bytes) => { solver.attach_xcross(bytes); })
      .finally(() => { xcrossPending = null; });
  }
  return xcrossPending;
}

async function handleCrossSolverMessage(msg) {
  try {
    if (msg.type === 'init') {
      tableQuery = msg.tableQuery || '';
      initDone = init(msg.glueUrl, msg.wasmUrl, msg.tablesBase, msg.need, msg.xcross, msg.gz, msg.xcrossBytes);
      await initDone;
      postMessage({ type: 'ready' });
    } else if (msg.type === 'ensure_xcross') {
      // 池在用户切到 xcross+ 阶段时广播;init 未完成先等它(见 attachXCross 注释)。
      await initDone;
      await attachXCross(msg.gz, msg.xcrossBytes);
      postMessage({ type: 'xcross_ready', id: msg.id });
    } else if (msg.type === 'solve') {
      if (!solver) throw new Error('cross solver not initialized');
      const out = msg.cumulative
        ? solver.solve_cumulative(msg.scramble, msg.variant)
        : solver.solve(msg.scramble, msg.variant);
      postMessage({ type: 'result', id: msg.id, values: Array.from(out) });
    } else if (msg.type === 'face') {
      if (!solver) throw new Error('cross solver not initialized');
      const t0 = now();
      const v = msg.combo && msg.variant >= 5 && msg.variant <= 8
        ? JSON.parse(solver.solve_moves(msg.scramble, msg.variant, msg.face, 0, 1, msg.combo, () => {})).len
        : (msg.mask != null)
        ? solver.solve_face_masked(msg.scramble, msg.variant, msg.face, msg.mask >>> 0)
        : solver.solve_face(msg.scramble, msg.variant, msg.face);
      postMessage({ type: 'face', id: msg.id, value: v, ms: now() - t0 });
    } else if (msg.type === 'moves') {
      if (!solver) throw new Error('cross solver not initialized');
      const t0 = now();
      // 流式:每枚举到一条解,Rust 即回调 onSol → 立刻 postMessage 给主线程(算一条出一条)。
      // 同步求解仍最终返回完整 JSON(权威结果);partial 仅作渐进显示。
      const practical = msg.practical === true && (msg.variant === 1 || msg.variant === 2);
      const cap = practical ? Math.max(msg.cap ?? 50, 32) : (msg.cap ?? 50);
      // Practical candidates must be ranked together before they are shown.
      const onSol = (m, c, len) => {
        if (!practical) postMessage({ type: 'moves_partial', id: msg.id, m, c, len });
      };
      const json = (msg.mask != null)
        ? solver.solve_moves_masked(
            msg.scramble, msg.variant, msg.face, msg.extra ?? 0, cap, msg.combo ?? '', msg.mask >>> 0, onSol,
          )
        : solver.solve_moves(
            msg.scramble, msg.variant, msg.face, msg.extra ?? 0, cap, msg.combo ?? '', onSol,
          );
      const data = JSON.parse(json);
      if (practical && data.len > 0 && data.len < 99) {
        const extra = JSON.parse(solver.solve_candidates(msg.scramble, msg.variant, msg.face,
          data.len, msg.extra ?? 0, msg.combo ?? '', (msg.mask ?? 0x3ffff) >>> 0));
        const seen = new Set(data.sols.map(s => `${s.m}|${s.c}`));
        for (const sol of extra.sols) {
          const key = `${sol.m}|${sol.c}`;
          if (!seen.has(key)) { seen.add(key); data.sols.push(sol); }
        }
      }
      postMessage({ type: 'moves', id: msg.id, data, ms: now() - t0 });
    } else if (msg.type === 'cr_face') {
      // 受限最优十字单视角:54-bit allowed mask = (hi<<32)|lo;返回该视角最优步数
      // (含解里的整体旋转计数,与 or18 max_rot 计步一致);受限无解 → 0xFFFFFFFF 哨兵。
      if (!crossRestrictSolver) throw new Error('cross_restrict solver not initialized');
      const t0 = now();
      const sol = crossRestrictSolver.solve_cross_restricted(
        msg.scramble, msg.face | 0, msg.lo >>> 0, msg.hi >>> 0, msg.maxRot | 0,
      );
      const value = sol === '' ? 0xffffffff : sol.split(/\s+/).filter(Boolean).length;
      postMessage({ type: 'cr_face', id: msg.id, value, ms: now() - t0 });
    } else if (msg.type === 'cr_moves') {
      // 受限最优十字多解枚举(长度 ∈ [最优,最优+extra],最多 cap 条,升序)。受限无解 → len=0xFFFFFFFF + 空解集。
      if (!crossRestrictSolver) throw new Error('cross_restrict solver not initialized');
      const t0 = now();
      const json = crossRestrictSolver.solve_cross_restricted_moves(
        msg.scramble, msg.face | 0, msg.lo >>> 0, msg.hi >>> 0, msg.maxRot | 0, msg.extra ?? 2, msg.cap ?? 10,
      );
      postMessage({ type: 'cr_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'xcr_grid') {
      // 受限最优 xcross 6 视角长度网格(PDB 每次受限集只建一次 ≈40ms,6 视角 × 4 槽共用)。
      // wasm 返 JSON [l0..l5]:-1=真无解 → 0xFFFFFFFF;-2=限制过宽未在预算内判定 → 0xFFFFFFFE(⋯)。
      if (!xcrossRestrictSolver) throw new Error('xcross_restrict solver not initialized');
      const t0 = now();
      const json = xcrossRestrictSolver.solve_xcross_restricted_grid(
        msg.scramble, msg.lo >>> 0, msg.hi >>> 0, msg.maxRot | 0, msg.k | 0,
      );
      const arr = JSON.parse(json).map((v) => (v === -2 ? 0xfffffffe : v < 0 ? 0xffffffff : v));
      postMessage({ type: 'xcr_grid', id: msg.id, values: arr, ms: now() - t0 });
    } else if (msg.type === 'xcr_moves') {
      // 受限最优 xcross 多解枚举(长度 ∈ [最优,最优+extra],最多 cap 条,升序)。无解 → len=0xFFFFFFFF。
      if (!xcrossRestrictSolver) throw new Error('xcross_restrict solver not initialized');
      const t0 = now();
      // 流式:同 moves,每枚举到一条解即回调 → postMessage partial(xcr 的 c 恒空串)。
      const onSol = (m, c, len) => postMessage({ type: 'xcr_partial', id: msg.id, m, c, len });
      const json = xcrossRestrictSolver.solve_xcross_restricted_moves(
        msg.scramble, msg.face | 0, msg.lo >>> 0, msg.hi >>> 0, msg.maxRot | 0, msg.extra ?? 2, msg.cap ?? 10, msg.k | 0, msg.combo ?? '', onSol,
      );
      postMessage({ type: 'xcr_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'f2leo') {
      if (!f2leoSolver) throw new Error('f2leo solver not initialized');
      const t0 = now();
      // 整变体一次算:返回 24 值 [cross,xc,xxc,xxxc] × 6 朝向(已折叠 z0/z2/z3/z1/x3/x1)。
      const out = msg.pseudo
        ? f2leoSolver.solve_pseudo_f2leo(msg.scramble)
        : f2leoSolver.solve_f2leo(msg.scramble);
      postMessage({ type: 'f2leo', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'f2leo_stage') {
      if (!f2leoSolver) throw new Error('f2leo solver not initialized');
      const t0 = now();
      // 单阶段 6 值(stage 0=cross/1=xc/2=xxc/3=xxxc),cross 极快 → UI 先单算 cross 秒出。
      // mask 存在 = 受限步法(f2leo/pseudo_f2leo),无解视角返 u32::MAX 哨兵。
      // 未受限时走 *_progress:每定下一个视角就回调 → 立刻 postMessage(深阶段整格几十秒,
      // UI 靠它逐格填数)。受限搜索有深度封顶、本来就秒回,不必加这层。
      const out = (msg.mask != null)
        ? f2leoSolver.solve_f2leo_stage_masked(msg.scramble, !!msg.pseudo, msg.stage | 0, msg.mask >>> 0)
        : f2leoSolver.solve_f2leo_stage_progress(msg.scramble, !!msg.pseudo, msg.stage | 0, onFace(msg.id));
      postMessage({ type: 'f2leo', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'f2leo_moves') {
      if (!f2leoSolver) throw new Error('f2leo solver not initialized');
      const t0 = now();
      // 单格(F2LEO/Pseudo F2LEO × stage × face)多解步骤。前缀可能含尾随 y(破 y 对称)。
      const json = (msg.mask != null)
        ? f2leoSolver.solve_moves_masked(
            msg.scramble, !!msg.pseudo, msg.face | 0, msg.stage | 0, msg.extra ?? 0, msg.cap ?? 20, msg.combo ?? '', msg.mask >>> 0,
          )
        : f2leoSolver.solve_moves(
            msg.scramble, !!msg.pseudo, msg.face | 0, msg.stage | 0, msg.extra ?? 0, msg.cap ?? 20, msg.combo ?? '',
          );
      postMessage({ type: 'f2leo_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'variant') {
      if (!variantSolver) throw new Error('variant solver not initialized');
      const t0 = now();
      // 整变体 24(4 阶段)/30(5 阶段)值 × 6 视角(物理面序 z0/z2/z3/z1/x3/x1)。
      const out = variantSolver.solve(msg.scramble, msg.variant | 0);
      postMessage({ type: 'variant', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'variant_stage') {
      if (!variantSolver) throw new Error('variant solver not initialized');
      const t0 = now();
      // 单阶段 6 值。cross(stage 0)先出,深阶段后台补。
      // mask 存在 = 受限步法(pair/eo/pseudo/pseudo_pair),无解视角返 u32::MAX 哨兵。
      // 未受限时走 solve_stage_progress —— eo xxxxcross 这类整格实测几十秒到几分钟,
      // 逐格回报才不至于让 UI 六个转圈干等(issue #60)。受限搜索有深度封顶,不必加。
      const out = (msg.mask != null)
        ? variantSolver.solve_stage_masked(msg.scramble, msg.variant | 0, msg.stage | 0, msg.mask >>> 0)
        : variantSolver.solve_stage_progress(msg.scramble, msg.variant | 0, msg.stage | 0, onFace(msg.id));
      postMessage({ type: 'variant', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'block222_stage') {
      if (!block222Solver) throw new Error('block222 solver not initialized');
      const t0 = now();
      // 6 视角(每视角 = 该底色 4 个贴底块最小),物理面序 z0/z2/z3/z1/x3/x1。
      const out = block222Solver.solve(msg.scramble);
      postMessage({ type: 'variant', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'block222_moves') {
      if (!block222Solver) throw new Error('block222 solver not initialized');
      const t0 = now();
      // 单视角多解:4 贴底块合并按长度排序;前缀 = rot + y^k,c = 块标签(URF..DRB)。
      const json = block222Solver.solve_moves(
        msg.scramble, msg.face | 0, msg.extra ?? 0, msg.cap ?? 20,
      );
      postMessage({ type: 'block222_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'daisy_stage') {
      if (!daisySolver) throw new Error('daisy solver not initialized');
      const t0 = now();
      const out = daisySolver.solve(msg.scramble);
      postMessage({ type: 'variant', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'daisy_moves') {
      if (!daisySolver) throw new Error('daisy solver not initialized');
      const t0 = now();
      const json = daisySolver.solve_moves(
        msg.scramble, msg.face | 0, msg.extra ?? 0, msg.cap ?? 20,
      );
      postMessage({ type: 'daisy_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'first_layer_stage') {
      if (!firstLayerSolver) throw new Error('first-layer solver not initialized');
      const t0 = now();
      const out = firstLayerSolver.solve_stage(msg.scramble, msg.stage | 0);
      postMessage({ type: 'variant', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'first_layer_moves') {
      if (!firstLayerSolver) throw new Error('first-layer solver not initialized');
      const t0 = now();
      const json = firstLayerSolver.solve_moves(
        msg.scramble, msg.stage | 0, msg.face | 0, msg.extra ?? 0, msg.cap ?? 20,
      );
      postMessage({ type: 'first_layer_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'roux223_stage') {
      if (!roux223Solver) throw new Error('roux223 solver not initialized');
      const t0 = now();
      // 单阶段 6 视角(stage 0=FB方块 1=1x2x3 2=2x2x2 3=2x2x3 4=双1x2x3),物理面序 z0/z2/z3/z1/x3/x1。
      const out = roux223Solver.solve_stage(msg.scramble, msg.stage | 0);
      postMessage({ type: 'variant', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'roux223_moves') {
      if (!roux223Solver) throw new Error('roux223 solver not initialized');
      const t0 = now();
      // 单视角多解:前缀 = rot + y^k,c = 目标标签(方块 "DBL-L" / 1x2x3 "DL" / 2x2x2 角名 / 2x2x3 棱名 / f2b "D(LR)")。
      const json = roux223Solver.solve_moves(
        msg.scramble, msg.stage | 0, msg.face | 0, msg.extra ?? 0, msg.cap ?? 20,
      );
      postMessage({ type: 'roux223_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'eodr_stage') {
      if (!eoDrSolver) throw new Error('eodr solver not initialized');
      const t0 = now();
      // 单阶段 6 视角(stage 0=EO 1=EOLine 2=DR),物理面序 z0/z2/z3/z1/x3/x1。
      const out = eoDrSolver.solve_stage(msg.scramble, msg.stage | 0);
      postMessage({ type: 'variant', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'eodr_moves') {
      if (!eoDrSolver) throw new Error('eodr solver not initialized');
      const t0 = now();
      // 单视角多解:前缀 = rot + y^k,c = 目标标签(EO 轴 "FB" / EOLine "D(FB)" / DR 轴 "UD")。
      const json = eoDrSolver.solve_moves(
        msg.scramble, msg.stage | 0, msg.face | 0, msg.extra ?? 0, msg.cap ?? 20,
      );
      postMessage({ type: 'eodr_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'htr_stage') {
      if (!htrSolver) throw new Error('htr solver not initialized');
      const t0 = now();
      // 6 视角(物理面序 z0/z2/z3/z1/x3/x1);条件式阶段:非 DR 视角 = 0xFFFFFFFF 哨兵。
      const out = htrSolver.solve(msg.scramble);
      postMessage({ type: 'variant', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'htr_moves') {
      if (!htrSolver) throw new Error('htr solver not initialized');
      const t0 = now();
      // 单视角多解:前缀 = rot(HTR 对 y 不变),c = 轴标签(同 DR,如 "UD");非 DR 视角 len=0xFFFFFFFF。
      const json = htrSolver.solve_moves(
        msg.scramble, msg.face | 0, msg.extra ?? 0, msg.cap ?? 20,
      );
      postMessage({ type: 'htr_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'htr2_stage') {
      if (!htr2Solver) throw new Error('htr2 solver not initialized');
      const t0 = now();
      // 6 视角(物理面序 z0/z2/z3/z1/x3/x1);条件式阶段:非 HTR 视角 = 0xFFFFFFFF 哨兵。
      const out = htr2Solver.solve(msg.scramble);
      postMessage({ type: 'variant', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'htr2_moves') {
      if (!htr2Solver) throw new Error('htr2 solver not initialized');
      const t0 = now();
      // 单视角多解:前缀 = rot(HTR phase-2 对 y 不变),c = 轴标签(同 DR);非 HTR 视角 len=0xFFFFFFFF。
      const json = htr2Solver.solve_moves(
        msg.scramble, msg.face | 0, msg.extra ?? 0, msg.cap ?? 20,
      );
      postMessage({ type: 'htr2_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'fr_stage') {
      if (!frSolver) throw new Error('fr solver not initialized');
      const t0 = now();
      // 6 视角(物理面序 z0/z2/z3/z1/x3/x1);条件式阶段:非 HTR 视角 = 0xFFFFFFFF 哨兵。
      const out = frSolver.solve(msg.scramble);
      postMessage({ type: 'variant', id: msg.id, values: Array.from(out), ms: now() - t0 });
    } else if (msg.type === 'fr_moves') {
      if (!frSolver) throw new Error('fr solver not initialized');
      const t0 = now();
      // 单视角多解:前缀 = rot(FR 对 y 不变),c = 该视角 FR 轴标签(UD/FB/LR);非 HTR 视角 len=0xFFFFFFFF。
      const json = frSolver.solve_moves(
        msg.scramble, msg.face | 0, msg.extra ?? 0, msg.cap ?? 20,
      );
      postMessage({ type: 'fr_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'chain_solve') {
      if (!chainSolver) throw new Error('chain solver not initialized');
      const t0 = now();
      // 链式求解:config = JSON 串(per-stage {enabled,extra,cap,min,max,axes,excluded} + maxChains)。
      // data = { chains:[{steps:[{kind,variant,m,len,cum}],total}] },m 为 HOME 帧步骤串(无视角前缀)。
      const json = chainSolver.solve_chain(msg.scramble, msg.config || '{}');
      postMessage({ type: 'chain_solve', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'cube222_len') {
      if (!cube222Solver) throw new Error('cube222 solver not initialized');
      const t0 = now();
      // 2x2x2 整解最优 HTM 步数(0..=11)。全 18 记号,D/L/B 经 24 旋转归一。
      const v = cube222Solver.solve(msg.scramble);
      postMessage({ type: 'variant', id: msg.id, values: [v], ms: now() - t0 });
    } else if (msg.type === 'cube222_moves') {
      if (!cube222Solver) throw new Error('cube222 solver not initialized');
      const t0 = now();
      // 一条最优解:m 前缀 = 整体旋转(打乱含 D/L/B 时归一所需,可为空),c 恒空串。
      const json = cube222Solver.solve_moves(msg.scramble);
      postMessage({ type: 'cube222_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'pyraminx_len') {
      if (!pyraminxSolver) throw new Error('pyraminx solver not initialized');
      const t0 = now();
      // 金字塔整解最优 HTM 步数(0..=15,含 tips)。全 WCA pyram 记号(大写核心 + 小写 tips)。
      const v = pyraminxSolver.solve(msg.scramble);
      postMessage({ type: 'variant', id: msg.id, values: [v], ms: now() - t0 });
    } else if (msg.type === 'pyraminx_moves') {
      if (!pyraminxSolver) throw new Error('pyraminx solver not initialized');
      const t0 = now();
      // 一条最优解:m = 核心大写解 + 小写 tip 收尾(无整体旋转前缀),c 恒空串。
      const json = pyraminxSolver.solve_moves(msg.scramble);
      postMessage({ type: 'pyraminx_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'skewb_len') {
      if (!skewbSolver) throw new Error('skewb solver not initialized');
      const t0 = now();
      // 斜转整解最优步数(0..=11,每 120° 一步)。全 WCA skewb 记号 U/L/R/B ± '/2。
      const v = skewbSolver.solve(msg.scramble);
      postMessage({ type: 'variant', id: msg.id, values: [v], ms: now() - t0 });
    } else if (msg.type === 'skewb_moves') {
      if (!skewbSolver) throw new Error('skewb solver not initialized');
      const t0 = now();
      // 一条最优解:m = 最优解序列(无整体旋转前缀),c 恒空串。
      const json = skewbSolver.solve_moves(msg.scramble);
      postMessage({ type: 'skewb_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    } else if (msg.type === 'variant_moves') {
      if (!variantSolver) throw new Error('variant solver not initialized');
      const t0 = now();
      // 单格(variant × stage × face)多解步骤。eo 前缀可能含尾随 y(破 y 对称)。
      const json = (msg.mask != null)
        ? variantSolver.solve_moves_masked(
            msg.scramble, msg.variant | 0, msg.face | 0, msg.stage | 0, msg.extra ?? 0, msg.cap ?? 20, msg.combo ?? '', msg.base ?? -1, msg.mask >>> 0,
          )
        : variantSolver.solve_moves(
            msg.scramble, msg.variant | 0, msg.face | 0, msg.stage | 0, msg.extra ?? 0, msg.cap ?? 20, msg.combo ?? '', msg.base ?? -1,
          );
      postMessage({ type: 'variant_moves', id: msg.id, data: JSON.parse(json), ms: now() - t0 });
    }
  } catch (err) {
    postMessage({ type: 'error', operation: msg && msg.type, id: msg && msg.id, error: String(err && err.message || err) });
  }
}

// Web still uses its browser worker. A native host supplies transport and I/O
// while sharing every engine dispatch and result message below this boundary.
if (typeof self !== 'undefined' && self) {
  self.onmessage = (event) => handleCrossSolverMessage(event.data);
}

export function attachCrossSolverWorker(host) {
  if (nativeHost) throw new Error('cross solver worker already attached');
  nativeHost = host;
  return {
    handle: handleCrossSolverMessage,
    release() {
      for (const engine of [
        solver, f2leoSolver, variantSolver, block222Solver, daisySolver,
        firstLayerSolver, roux223Solver, eoDrSolver, htrSolver, htr2Solver,
        frSolver, chainSolver, crossRestrictSolver, xcrossRestrictSolver,
        cube222Solver, pyraminxSolver, skewbSolver,
      ]) engine?.free();
      solver = f2leoSolver = variantSolver = block222Solver = daisySolver = null;
      firstLayerSolver = roux223Solver = eoDrSolver = htrSolver = htr2Solver = null;
      frSolver = chainSolver = crossRestrictSolver = xcrossRestrictSolver = null;
      cube222Solver = pyraminxSolver = skewbSolver = null;
      initDone = xcrossPending = null;
    },
  };
}
