//! XCross 阶段 IDA* 搜索器(Std),对应 C++ `std_analyzer.cpp` 的 `XCrossSolver`。
//!
//! 5 个 cross 阶段中本模块负责后 4 个(Cross 由 cross_solver 负责):
//!   - XCross   (search_1):pt_cross_C4E0,1 个 F2L 槽
//!   - XXCross  (search_2):1 张 huge 表,2 个相邻/对角槽
//!   - XXXCross (search_3):3 张 huge 表(三元组的 3 个 pair),3 个槽
//!   - XXXXCross(search_4):4 张 neighbor + 2 张 diagonal huge 表,F2L 全 4 槽
//!
//! 关键事实(对照 C++):search_2/3/4 仅用 huge 表(pt_cross_C4C5E0E1 相邻 /
//! pt_cross_C4C6E0E2 对角)剪枝;C++ 里那些逐槽 `SlotView` 的 move-table
//! 查表是重构残留的死代码(只赋值、从不参与剪枝或叶子判定),故本移植直接省去,
//! 等价且更快。huge 表本身是对应子集的精确 BFS 距离表 → 单表 XXCross 的解
//! 恒等于该表查值 h;多槽阶段则要求所有 pair 同时 < depth 才继续。
//!
//! 依赖表:
//!   - mt_edge4 / mt_corn / mt_edge(XCross)
//!   - pt_cross_C4E0(~52 MB,XCross h + search_1)
//!   - mt_edge6(~3 GB)/ mt_corn2 + pt_cross_C4C5E0E1 / pt_cross_C4C6E0E2
//!     (各 ~10 GB,XXCross+;均 mmap 载入,solve 期不占常驻 RAM)

mod half;
pub use half::HalfFilter;

use std::sync::Arc;

use crate::cube_common::{
    alg_rotation, array_to_index, conj_moves_flat, get_diagonal_view, get_neighbor_view,
    state_space, valid_moves, valid_moves_masked, Move, MoveMask, ValidMovesTable,
};
use crate::executor::bump_node_count;
use crate::move_tables::{self, MoveTable};
use crate::prune_tables::{self, PackedPruneTable};
#[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
use crate::stage_joint_table::{enabled_table, JointKind, JointMode, JointPdb, JointState};

fn requested_deep_no_diagonal(
    flag: Option<&str>,
    mode: Option<&str>,
    with_huge: bool,
    supported: bool,
) -> Result<bool, &'static str> {
    match flag {
        None | Some("0") => return Ok(false),
        Some("1") => {}
        Some(_) => return Err("CUBE_STAGE_DEEP_NO_DIAG must be unset, 0 or 1"),
    }
    if !supported {
        return Err("CUBE_STAGE_DEEP_NO_DIAG=1 requires native std with stage-joint-table and std-exact-lookup, without wasm-small");
    }
    if !with_huge {
        return Err("CUBE_STAGE_DEEP_NO_DIAG=1 requires the full huge std stages");
    }
    if !matches!(mode, Some("deep" | "both")) {
        return Err("CUBE_STAGE_DEEP_NO_DIAG=1 requires explicit CUBE_STAGE_JOINT_MODE=deep|both");
    }
    Ok(true)
}

/// Validate the opt-in before either native std entry point can preload diagonal
/// tables. Deep must be present and exact through the coarse goal's diameter 12.
pub fn use_deep_instead_of_diagonal(with_huge: bool) -> bool {
    let read_env = |name| match std::env::var(name) {
        Ok(value) => Some(value),
        Err(std::env::VarError::NotPresent) => None,
        Err(_) => panic!("{name} must contain valid Unicode"),
    };
    let flag = read_env("CUBE_STAGE_DEEP_NO_DIAG");
    let mode = read_env("CUBE_STAGE_JOINT_MODE");
    let requested = requested_deep_no_diagonal(
        flag.as_deref(),
        mode.as_deref(),
        with_huge,
        cfg!(all(
            not(target_arch = "wasm32"),
            not(feature = "wasm-small"),
            feature = "stage-joint-table",
            feature = "std-exact-lookup"
        )),
    )
    .unwrap_or_else(|error| panic!("{error}"));
    if !requested {
        return false;
    }
    #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
    {
        let deep = enabled_table(JointKind::DeepSeven, JointMode::Off)
            .expect("CUBE_STAGE_DEEP_NO_DIAG=1 requires a loaded DeepSeven table");
        assert!(
            deep.completed_depth() >= 12,
            "CUBE_STAGE_DEEP_NO_DIAG=1 requires DeepSeven completed_depth >= 12"
        );
        true
    }
    #[cfg(not(all(not(target_arch = "wasm32"), feature = "stage-joint-table")))]
    {
        unreachable!(
            "unsupported deep-no-diagonal configuration must be rejected before table access"
        )
    }
}

/// XCross 求解器。线程局部构造(内部仅持 Arc,无可变状态)。
pub struct XCrossSolver {
    mt_edge4: Arc<MoveTable>,
    mt_corn: Arc<MoveTable>,
    mt_edge: Arc<MoveTable>,
    pt_cross_c4e0: Arc<PackedPruneTable>,
    // XXCross+ 所需(huge 关闭时为 None,后 18 列输出 0)
    mt_edge6: Option<Arc<MoveTable>>,
    mt_corn2: Option<Arc<MoveTable>>,
    pt_cross_c4c5e0e1: Option<Arc<PackedPruneTable>>, // neighbor
    pt_cross_c4c6e0e2: Option<Arc<PackedPruneTable>>, // diagonal
    idx_solved_e6_nb: u32,
    idx_solved_c2_nb: u32,
    idx_solved_e6_dg: u32,
    idx_solved_c2_dg: u32,
    /// first-layer-solved input:physical code(2*position+orientation) → each slot's
    /// canonical single-edge code. Built from the same move semantics as `get_virt`.
    second_layer_edge_map: [[u8; 24]; 4],
    #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
    stage_middle: Option<Arc<JointPdb>>,
    #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
    stage_deep: Option<Arc<JointPdb>>,
}

/// 单槽位在 alg 下的虚拟状态。im/ic/ie 用于 XCross;ie6_*/ic2_* 用于 huge 阶段。
/// 对应 C++ `get_conjugated_indices_all`(去掉死代码的 e2/e4/e6/c5/c6/c7)。
#[derive(Debug, Clone, Copy, Default)]
struct VirtState {
    im: u32,
    ic: u32,
    ie: u32,
    ie6_nb: u32,
    ic2_nb: u32,
    ie6_dg: u32,
    ic2_dg: u32,
}

const IDX_C4: u32 = 12;

/// With the first layer fixed, only the four labelled middle-layer edges vary:
/// P(8,4) positions × 2^4 orientations. Top-layer pieces are irrelevant fillers.
pub const SECOND_LAYER_INPUT_STATES: usize = 26_880;

fn build_second_layer_edge_map(mt_edge: &MoveTable) -> [[u8; 24]; 4] {
    let mt = mt_edge.as_u32();
    let cj = conj_moves_flat();
    std::array::from_fn(|slot| {
        let mut out = [u8::MAX; 24];
        let mut queue = std::collections::VecDeque::new();
        // Physical piece `slot` starts in physical position `slot`; after the slot
        // conjugation the same solved piece is canonical edge 0.
        out[2 * slot] = 0;
        queue.push_back((2 * slot, 0usize));
        while let Some((physical, canonical)) = queue.pop_front() {
            for m in 0..18 {
                let np = mt[physical * 18 + m] as usize;
                let nc = mt[canonical * 18 + cj[m][slot] as usize] as usize;
                if out[np] == u8::MAX {
                    out[np] = nc as u8;
                    queue.push_back((np, nc));
                } else {
                    assert_eq!(out[np] as usize, nc, "inconsistent slot edge conjugation");
                }
            }
        }
        assert!(out.iter().all(|&v| v != u8::MAX));
        out
    })
}

impl XCrossSolver {
    /// `with_huge=false`:仅 XCross(52 MB 表);`true`:额外 ensure mt_edge6 +
    /// mt_corn2 + 两张 ~10 GB huge 表(需 CUBE_ALLOW_HUGE_TABLES=1)。
    /// native-only(走 manager);WASM 用 from_small_tables。
    #[cfg(not(target_arch = "wasm32"))]
    pub fn new(with_huge: bool) -> Self {
        let omit_diagonal = use_deep_instead_of_diagonal(with_huge);
        let mtm = move_tables::instance();
        let ptm = prune_tables::instance();

        let v_e6_nb: [i32; 6] = [0, 2, 16, 18, 20, 22];
        let v_e6_dg: [i32; 6] = [0, 4, 16, 18, 20, 22];
        let v_c2_nb: [i32; 2] = [12, 15];
        let v_c2_dg: [i32; 2] = [12, 18];

        let (mt_edge6, mt_corn2, pt_nb, pt_dg) = if with_huge {
            (
                Some(mtm.ensure_edge6()),
                Some(mtm.ensure_corn2()),
                Some(ptm.ensure_pt_cross_c4c5e0e1()),
                if omit_diagonal {
                    None
                } else {
                    Some(ptm.ensure_pt_cross_c4c6e0e2())
                },
            )
        } else {
            (None, None, None, None)
        };

        let mt_edge4 = mtm.ensure_edge4();
        let mt_corn = mtm.ensure_corn();
        let mt_edge = mtm.ensure_edge();
        let second_layer_edge_map = build_second_layer_edge_map(&mt_edge);
        XCrossSolver {
            mt_edge4,
            mt_corn,
            mt_edge,
            pt_cross_c4e0: ptm.ensure_pt_cross_c4e0(),
            mt_edge6,
            mt_corn2,
            pt_cross_c4c5e0e1: pt_nb,
            pt_cross_c4c6e0e2: pt_dg,
            idx_solved_e6_nb: array_to_index(&v_e6_nb, 6, 2, 12) as u32,
            idx_solved_c2_nb: array_to_index(&v_c2_nb, 2, 3, 8) as u32,
            idx_solved_e6_dg: array_to_index(&v_e6_dg, 6, 2, 12) as u32,
            idx_solved_c2_dg: array_to_index(&v_c2_dg, 2, 3, 8) as u32,
            second_layer_edge_map,
            #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
            stage_middle: if with_huge {
                enabled_table(JointKind::MiddleFour, JointMode::Off)
            } else {
                None
            },
            #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
            stage_deep: if with_huge {
                enabled_table(JointKind::DeepSeven, JointMode::Off)
            } else {
                None
            },
        }
    }

    /// 直接用预建小表构造(绕过 manager / 磁盘 / mmap),仅小表 cascade 用。
    /// huge 字段全 None;idx_solved_* 仅 huge=Some 时被读,这里照常算以备一致性。
    /// WASM 路径用。
    pub fn from_small_tables(
        mt_edge4: Arc<MoveTable>,
        mt_corn: Arc<MoveTable>,
        mt_edge: Arc<MoveTable>,
        pt_cross_c4e0: Arc<PackedPruneTable>,
    ) -> Self {
        let v_e6_nb: [i32; 6] = [0, 2, 16, 18, 20, 22];
        let v_e6_dg: [i32; 6] = [0, 4, 16, 18, 20, 22];
        let v_c2_nb: [i32; 2] = [12, 15];
        let v_c2_dg: [i32; 2] = [12, 18];
        let second_layer_edge_map = build_second_layer_edge_map(&mt_edge);
        XCrossSolver {
            mt_edge4,
            mt_corn,
            mt_edge,
            pt_cross_c4e0,
            mt_edge6: None,
            mt_corn2: None,
            pt_cross_c4c5e0e1: None,
            pt_cross_c4c6e0e2: None,
            idx_solved_e6_nb: array_to_index(&v_e6_nb, 6, 2, 12) as u32,
            idx_solved_c2_nb: array_to_index(&v_c2_nb, 2, 3, 8) as u32,
            idx_solved_e6_dg: array_to_index(&v_e6_dg, 6, 2, 12) as u32,
            idx_solved_c2_dg: array_to_index(&v_c2_dg, 2, 3, 8) as u32,
            second_layer_edge_map,
            #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
            stage_middle: None,
            #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
            stage_deep: None,
        }
    }

    /// 在 slot_k 视角下推 alg。对应 C++ `get_conjugated_indices_all`。
    fn get_virt(&self, alg: &[u8], slot_k: usize) -> VirtState {
        self.virt_state(alg, slot_k, true)
    }

    fn virt_state(&self, alg: &[u8], slot_k: usize, with_pairs: bool) -> VirtState {
        let mt_e4 = self.mt_edge4.as_u32();
        let mt_c = self.mt_corn.as_u32();
        let mt_e = self.mt_edge.as_u32();
        let cj = conj_moves_flat();

        let mut cur_mul: u32 = (state_space::CROSS_SOLVED as u32) * (state_space::CORNER as u32);
        let mut cur_corn: u32 = IDX_C4 * 18;
        let mut cur_e0: u32 = 0;

        // huge 阶段才需要 edge6/corn2 的两套(nb/dg)共轭轨迹
        let huge = self.mt_edge6.as_ref().filter(|_| with_pairs).map(|m6| {
            let mt_e6 = m6.as_u32();
            let mt_c2 = self.mt_corn2.as_ref().unwrap().as_u32();
            (mt_e6, mt_c2)
        });
        let mut cur_e6_n = self.idx_solved_e6_nb * 18;
        let mut cur_c2_n = self.idx_solved_c2_nb * 18;
        let mut cur_e6_d = self.idx_solved_e6_dg * 18;
        let mut cur_c2_d = self.idx_solved_c2_dg * 18;

        for &m in alg {
            let mc = cj[m as usize][slot_k] as usize;
            cur_mul = mt_e4[(cur_mul as usize) + mc];
            cur_corn = mt_c[(cur_corn as usize) + mc] * 18;
            cur_e0 = mt_e[(cur_e0 as usize) * 18 + mc];
            if let Some((mt_e6, mt_c2)) = huge {
                cur_e6_n = mt_e6[(cur_e6_n as usize) + mc] * 18;
                cur_c2_n = mt_c2[(cur_c2_n as usize) + mc] * 18;
                cur_e6_d = mt_e6[(cur_e6_d as usize) + mc] * 18;
                cur_c2_d = mt_c2[(cur_c2_d as usize) + mc] * 18;
            }
        }
        VirtState {
            im: cur_mul,
            ic: cur_corn / 18,
            ie: cur_e0,
            ie6_nb: cur_e6_n / 18,
            ic2_nb: cur_c2_n / 18,
            ie6_dg: cur_e6_d / 18,
            ic2_dg: cur_c2_d / 18,
        }
    }

    /// 翻译 C++ `hugeTablePrunes`。返回 (剪枝?, new_e6, new_c2)。
    /// conj=-1 或 table=None → (false, 0, 0)。
    #[inline]
    fn huge_check(
        &self,
        conj: i32,
        table: Option<&PackedPruneTable>,
        e6: u32,
        c2: u32,
        m: usize,
        depth: u32,
    ) -> (bool, u32, u32) {
        let table = match table {
            Some(t) if conj != -1 => t,
            _ => return (false, 0, 0),
        };
        let cj = conj_moves_flat();
        let mx = cj[m][conj as usize] as usize;
        let n_e6 = self.mt_edge6.as_ref().unwrap().as_u32()[(e6 as usize) * 18 + mx];
        let n_c2 = self.mt_corn2.as_ref().unwrap().as_u32()[(c2 as usize) * 18 + mx];
        let idx: u64 = n_e6 as u64 * state_space::CORNER2 as u64 + n_c2 as u64;
        (table.get(idx) as u32 >= depth, n_e6, n_c2)
    }

    // --- search_1: XCross(1 槽,pt_cross_C4E0)---
    fn search_1(&self, i1: usize, i2: usize, i3: usize, s1: usize, depth: u32, prev: u8) -> bool {
        let (vmoves, vcnt) = valid_moves();
        let count = vcnt[prev as usize] as usize;
        let row = &vmoves[prev as usize];
        let mt_e4 = self.mt_edge4.as_u32();
        let mt_c = self.mt_corn.as_u32();
        let mt_e = self.mt_edge.as_u32();
        let cj = conj_moves_flat();
        let pt = &self.pt_cross_c4e0;

        let mut local: u64 = 0;
        for k in 0..count {
            let m = row[k] as usize;
            local += 1;
            let m1 = cj[m][s1] as usize;
            let n_i1 = mt_e4[i1 + m1] as usize;
            let n_i2 = mt_c[i2 + m1] as usize;
            let n_i3 = mt_e[i3 + m1] as usize;
            let idx: u64 = (n_i1 as u64 + n_i2 as u64) * 24 + n_i3 as u64;
            if pt.get(idx) as u32 >= depth {
                continue;
            }
            if depth == 1 {
                bump_node_count(local);
                return true;
            }
            if self.search_1(n_i1, n_i2 * 18, n_i3 * 18, s1, depth - 1, m as u8) {
                bump_node_count(local);
                return true;
            }
        }
        bump_node_count(local);
        false
    }

    // --- search_2: XXCross(1 张 huge 表)---
    fn search_2(
        &self,
        e6: u32,
        c2: u32,
        conj: i32,
        table: &PackedPruneTable,
        depth: u32,
        prev: u8,
    ) -> bool {
        let (vmoves, vcnt) = valid_moves();
        let count = vcnt[prev as usize] as usize;
        let row = &vmoves[prev as usize];

        let mut local: u64 = 0;
        for k in 0..count {
            let m = row[k] as usize;
            local += 1;
            let (pruned, n_e6, n_c2) = self.huge_check(conj, Some(table), e6, c2, m, depth);
            if pruned {
                continue;
            }
            if depth == 1 {
                bump_node_count(local);
                return true;
            }
            if self.search_2(n_e6, n_c2, conj, table, depth - 1, m as u8) {
                bump_node_count(local);
                return true;
            }
        }
        bump_node_count(local);
        false
    }

    // --- search_3: XXXCross(三元组的 3 个 pair,3 张 huge 表)---
    fn search_3(
        &self,
        e6: [u32; 3],
        c2: [u32; 3],
        conj: [i32; 3],
        table: [Option<&PackedPruneTable>; 3],
        depth: u32,
        prev: u8,
        #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))] joint: JointState,
        #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))] joint_view: usize,
    ) -> bool {
        let (vmoves, vcnt) = valid_moves();
        let count = vcnt[prev as usize] as usize;
        let row = &vmoves[prev as usize];

        let mut local: u64 = 0;
        for k in 0..count {
            let m = row[k] as usize;
            local += 1;
            let mut n_e6 = e6;
            let mut n_c2 = c2;
            let mut pruned = false;
            for i in 0..3 {
                // The opt-in omits only the diagonal pair. The remaining two
                // adjacent pairs still cover every corner/edge in this triple.
                if table[i].is_none() {
                    continue;
                }
                let (pr, ne6, nc2) = self.huge_check(conj[i], table[i], e6[i], c2[i], m, depth);
                if pr {
                    pruned = true;
                    break;
                }
                n_e6[i] = ne6;
                n_c2[i] = nc2;
            }
            if pruned {
                continue;
            }
            if depth == 1 {
                bump_node_count(local);
                return true;
            }
            #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
            let next_joint = if let Some(pdb) = &self.stage_deep {
                let next = pdb
                    .graph
                    .step(joint, conj_moves_flat()[m][joint_view] as usize);
                if pdb.bound(next) >= depth {
                    continue;
                }
                next
            } else {
                joint
            };
            if self.search_3(
                n_e6,
                n_c2,
                conj,
                table,
                depth - 1,
                m as u8,
                #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
                next_joint,
                #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
                joint_view,
            ) {
                bump_node_count(local);
                return true;
            }
        }
        bump_node_count(local);
        false
    }

    // --- search_4: XXXXCross / F2L(4 张 neighbor + 2 张 diagonal huge 表)---
    // conj slot 即数组下标:nb[i] conj=i (i=0..3),dg[i] conj=i (i=0,1)。
    fn search_4(
        &self,
        nb_e6: [u32; 4],
        nb_c2: [u32; 4],
        dg_e6: [u32; 2],
        dg_c2: [u32; 2],
        depth: u32,
        prev: u8,
        #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))] middle: JointState,
        #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))] deep: [JointState;
            4],
    ) -> bool {
        let (vmoves, vcnt) = valid_moves();
        let count = vcnt[prev as usize] as usize;
        let row = &vmoves[prev as usize];
        let nb_table = self.pt_cross_c4c5e0e1.as_deref();
        let dg_table = self.pt_cross_c4c6e0e2.as_deref();

        let mut local: u64 = 0;
        for k in 0..count {
            let m = row[k] as usize;
            local += 1;

            let mut n_nb_e6 = [0u32; 4];
            let mut n_nb_c2 = [0u32; 4];
            let mut pruned = false;
            for i in 0..4 {
                let (pr, ne6, nc2) =
                    self.huge_check(i as i32, nb_table, nb_e6[i], nb_c2[i], m, depth);
                if pr {
                    pruned = true;
                    break;
                }
                n_nb_e6[i] = ne6;
                n_nb_c2[i] = nc2;
            }
            if pruned {
                continue;
            }

            let mut n_dg_e6 = dg_e6;
            let mut n_dg_c2 = dg_c2;
            if let Some(dg_table) = dg_table {
                for i in 0..2 {
                    let (pr, ne6, nc2) =
                        self.huge_check(i as i32, Some(dg_table), dg_e6[i], dg_c2[i], m, depth);
                    if pr {
                        pruned = true;
                        break;
                    }
                    n_dg_e6[i] = ne6;
                    n_dg_c2[i] = nc2;
                }
            }
            if pruned {
                continue;
            }

            // Four adjacent-pair goals already cover all F2L pieces, including
            // when the opt-in replaces diagonal pruning with DeepSeven.
            if depth == 1 {
                bump_node_count(local);
                return true;
            }
            #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
            let next_middle = if let Some(pdb) = &self.stage_middle {
                let next = pdb.graph.step(middle, m);
                if pdb.bound(next) >= depth {
                    continue;
                }
                next
            } else {
                middle
            };
            #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
            let next_deep = {
                let mut next = deep;
                let mut rejected = false;
                if let Some(pdb) = &self.stage_deep {
                    for k in 0..4 {
                        next[k] = pdb.graph.step(deep[k], conj_moves_flat()[m][k] as usize);
                        if pdb.bound(next[k]) >= depth {
                            rejected = true;
                            break;
                        }
                    }
                }
                if rejected {
                    continue;
                }
                next
            };
            if self.search_4(
                n_nb_e6,
                n_nb_c2,
                n_dg_e6,
                n_dg_c2,
                depth - 1,
                m as u8,
                #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
                next_middle,
                #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
                next_deep,
            ) {
                bump_node_count(local);
                return true;
            }
        }
        bump_node_count(local);
        false
    }

    /// 单视角 huge 表查值:pair (a,b) 的 (e6, c2, conj, table)。
    /// 优先 neighbor(C4C5E0E1),否则 diagonal(C4C6E0E2)。
    fn pair_huge<'a>(
        &'a self,
        st: &[VirtState; 4],
        a: usize,
        b: usize,
        nb: &'a PackedPruneTable,
        dg: Option<&'a PackedPruneTable>,
    ) -> (u32, u32, i32, Option<&'a PackedPruneTable>) {
        let v_nb = get_neighbor_view(a as i32, b as i32);
        if v_nb != -1 {
            let s = &st[v_nb as usize];
            (s.ie6_nb, s.ic2_nb, v_nb, Some(nb))
        } else {
            let v_dg = get_diagonal_view(a as i32, b as i32);
            let s = &st[v_dg as usize];
            (s.ie6_dg, s.ic2_dg, v_dg, dg)
        }
    }

    fn has_diagonal_source(&self) -> bool {
        if self.pt_cross_c4c6e0e2.is_some() {
            return true;
        }
        #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
        {
            self.stage_deep.is_some()
        }
        #[cfg(not(all(not(target_arch = "wasm32"), feature = "stage-joint-table")))]
        {
            false
        }
    }

    fn exact_pair_distance(&self, e6: u32, c2: u32, table: Option<&PackedPruneTable>) -> u32 {
        if let Some(table) = table {
            return table.get(e6 as u64 * state_space::CORNER2 as u64 + c2 as u64) as u32;
        }
        #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
        {
            self.stage_deep
                .as_ref()
                .expect("missing diagonal source must not disable huge stages")
                .diagonal_distance(c2, e6)
        }
        #[cfg(not(all(not(target_arch = "wasm32"), feature = "stage-joint-table")))]
        {
            unreachable!("diagonal table omission requires the native stage feature")
        }
    }

    /// 6 视角 × 4 阶段(XC/XXC/XXXC/F2L),返回 24 值,顺序
    /// [xcross×6, xxcross×6, xxxcross×6, xxxxcross×6]。
    pub fn get_stats(&self, alg: &[Move], rots: &[&str]) -> Vec<u32> {
        let n = rots.len();
        let mut xc = vec![0u32; n];
        let mut xxc = vec![0u32; n];
        let mut xxxc = vec![0u32; n];
        let mut f2l = vec![0u32; n];

        let base: Vec<u8> = alg.iter().map(|m| m.index() as u8).collect();
        let huge = match (&self.pt_cross_c4c5e0e1, self.has_diagonal_source()) {
            (Some(nb), true) => Some((nb.as_ref(), self.pt_cross_c4c6e0e2.as_deref())),
            _ => None,
        };

        for (r, rot) in rots.iter().enumerate() {
            let mut a = base.clone();
            alg_rotation(&mut a, rot);
            let st: [VirtState; 4] = std::array::from_fn(|k| self.get_virt(&a, k));
            #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
            let joint_middle = self
                .stage_middle
                .as_ref()
                .map_or(JointState::default(), |p| p.graph.coordinates.root(&a));
            #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
            let joint_deep: [JointState; 4] = std::array::from_fn(|k| {
                self.stage_deep.as_ref().map_or(JointState::default(), |p| {
                    let moves: Vec<u8> = a
                        .iter()
                        .map(|&m| conj_moves_flat()[m as usize][k])
                        .collect();
                    p.graph.coordinates.root(&moves)
                })
            });

            // --- 1. XCross ---
            let mut tasks: [(usize, u32); 4] = std::array::from_fn(|k| {
                let s = &st[k];
                let idx = (s.im as u64 + s.ic as u64) * 24 + s.ie as u64;
                (k, self.pt_cross_c4e0.get(idx) as u32)
            });
            tasks.sort_by_key(|t| t.1);
            let mut best = 99u32;
            for &(id, h) in &tasks {
                if h >= best {
                    break;
                }
                // One canonical table gives the exact unrestricted single-slot
                // distance; no witness search is needed for distance statistics.
                let res = if h == 0
                    || (cfg!(all(
                        feature = "std-exact-lookup",
                        not(target_arch = "wasm32")
                    )) && h <= 12)
                {
                    h
                } else {
                    let max_d = std::cmp::min(12, best.saturating_sub(1));
                    let mut found = 99;
                    for d in h..=max_d {
                        if self.search_1(
                            st[id].im as usize,
                            (st[id].ic as usize) * 18,
                            (st[id].ie as usize) * 18,
                            id,
                            d,
                            18,
                        ) {
                            found = d;
                            break;
                        }
                    }
                    found
                };
                best = best.min(res);
            }
            xc[r] = best;

            let (nb, dg) = match huge {
                Some(t) => t,
                None => continue, // huge 关闭:xxc/xxxc/f2l 保持 0
            };

            // --- 2. XXCross ---
            const PAIRS: [(usize, usize); 6] = [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)];
            let mut t2: [(usize, usize, u32); 6] = std::array::from_fn(|i| {
                let (a, b) = PAIRS[i];
                let (e6, c2, conj, table) = self.pair_huge(&st, a, b, nb, dg);
                let h = self.exact_pair_distance(e6, c2, table);
                let _ = conj;
                (a, b, h)
            });
            t2.sort_by_key(|t| t.2);
            let mut best = 99u32;
            for &(a, b, h) in &t2 {
                if h >= best {
                    break;
                }
                // The huge pair table is exact for this XXCross goal. Keep the
                // original cap/fallback for any unavailable distance sentinel.
                let res = if h == 0
                    || (cfg!(all(
                        feature = "std-exact-lookup",
                        not(target_arch = "wasm32")
                    )) && h <= 14)
                {
                    h
                } else {
                    let (e6, c2, conj, table) = self.pair_huge(&st, a, b, nb, dg);
                    let table = table.expect("Deep diagonal projection requires exact lookup; legacy fallback needs its original table");
                    let max_d = std::cmp::min(14, best.saturating_sub(1));
                    let start = h.max(xc[r]);
                    let mut found = 99;
                    for d in start..=max_d {
                        if self.search_2(e6, c2, conj, table, d, 18) {
                            found = d;
                            break;
                        }
                    }
                    found
                };
                best = best.min(res);
            }
            xxc[r] = best;

            // --- 3. XXXCross ---
            const TRIPS: [(usize, usize, usize); 4] = [(0, 1, 2), (0, 1, 3), (0, 2, 3), (1, 2, 3)];
            let mut t3: [(usize, usize, usize, u32); 4] = std::array::from_fn(|i| {
                let (a, b, c) = TRIPS[i];
                let h = [(a, b), (b, c), (c, a)]
                    .iter()
                    .map(|&(x, y)| {
                        let (e6, c2, _, table) = self.pair_huge(&st, x, y, nb, dg);
                        self.exact_pair_distance(e6, c2, table)
                    })
                    .max()
                    .unwrap();
                #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
                let h = {
                    let missing = (0..4).find(|k| ![a, b, c].contains(k)).unwrap();
                    self.stage_deep
                        .as_ref()
                        .map_or(h, |p| h.max(p.bound(joint_deep[(missing + 1) % 4])))
                };
                (a, b, c, h)
            });
            t3.sort_by_key(|t| t.3);
            let mut best = 99u32;
            for &(a, b, c, h) in &t3 {
                if h >= best {
                    break;
                }
                let res = if h == 0 {
                    0
                } else {
                    let mut e6 = [0u32; 3];
                    let mut c2 = [0u32; 3];
                    let mut conj = [-1i32; 3];
                    let mut table: [Option<&PackedPruneTable>; 3] = [None; 3];
                    for (i, &(x, y)) in [(a, b), (b, c), (c, a)].iter().enumerate() {
                        let (pe6, pc2, pconj, pt) = self.pair_huge(&st, x, y, nb, dg);
                        e6[i] = pe6;
                        c2[i] = pc2;
                        conj[i] = pconj;
                        table[i] = pt;
                    }
                    let max_d = std::cmp::min(16, best.saturating_sub(1));
                    let start = h.max(xxc[r]);
                    let mut found = 99;
                    #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
                    let joint_view = ((0..4).find(|k| ![a, b, c].contains(k)).unwrap() + 1) % 4;
                    for d in start..=max_d {
                        if self.search_3(
                            e6,
                            c2,
                            conj,
                            table,
                            d,
                            18,
                            #[cfg(all(
                                not(target_arch = "wasm32"),
                                feature = "stage-joint-table"
                            ))]
                            joint_deep[joint_view],
                            #[cfg(all(
                                not(target_arch = "wasm32"),
                                feature = "stage-joint-table"
                            ))]
                            joint_view,
                        ) {
                            found = d;
                            break;
                        }
                    }
                    found
                };
                best = best.min(res);
            }
            xxxc[r] = best;

            // --- 4. XXXXCross / F2L ---
            let nb_e6: [u32; 4] = std::array::from_fn(|i| st[i].ie6_nb);
            let nb_c2: [u32; 4] = std::array::from_fn(|i| st[i].ic2_nb);
            let dg_e6: [u32; 2] = std::array::from_fn(|i| st[i].ie6_dg);
            let dg_c2: [u32; 2] = std::array::from_fn(|i| st[i].ic2_dg);
            let mut max_h = 0u32;
            for i in 0..4 {
                let v = nb.get(nb_e6[i] as u64 * state_space::CORNER2 as u64 + nb_c2[i] as u64);
                max_h = max_h.max(v as u32);
            }
            if let Some(dg) = dg {
                for i in 0..2 {
                    let v = dg.get(dg_e6[i] as u64 * state_space::CORNER2 as u64 + dg_c2[i] as u64);
                    max_h = max_h.max(v as u32);
                }
            }
            #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
            {
                if let Some(p) = &self.stage_middle {
                    max_h = max_h.max(p.bound(joint_middle));
                }
                if let Some(p) = &self.stage_deep {
                    for state in joint_deep {
                        max_h = max_h.max(p.bound(state));
                    }
                }
            }
            f2l[r] = if max_h > 16 {
                17
            } else if max_h == 0 {
                0
            } else {
                let start = max_h.max(xxxc[r]);
                let mut found = 0;
                for d in start..=16 {
                    if self.search_4(
                        nb_e6,
                        nb_c2,
                        dg_e6,
                        dg_c2,
                        d,
                        18,
                        #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
                        joint_middle,
                        #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
                        joint_deep,
                    ) {
                        found = d;
                        break;
                    }
                }
                found
            };
        }

        let mut out = Vec::with_capacity(4 * n);
        out.extend(xc);
        out.extend(xxc);
        out.extend(xxxc);
        out.extend(f2l);
        out
    }
}

// ============================================================================
// 小表 cascade(WASM 友好,候选 A:单槽 max admissible heuristic)
// ----------------------------------------------------------------------------
// 动机:big 路径的 XXCross/XXXCross/XXXXCross 依赖 EDGE6×CORNER2 的 ~10 GB
// 精确 pair 表,WASM 装不下。这里用 `pt_cross_C4E0`(52 MB,单槽 XCross 精确距离)
// 做可采纳下界:K 槽问题的 IDA* 在每个节点取 max_k(单槽距离) 作 h。
//
// 正确性:解 K 个槽 ≥ 解其中最难的单槽 → max 单槽距离是可采纳下界(admissible)。
// 目标判定 = 所有 K 槽各自 XCross 已解(h_k==0)⟺ cross + 这 K 个 pair 全归位
// ⟺ K-cross 解出。从可采纳下界起步的 IDA* 迭代加深 → 首个成功深度即真最优。
// 故输出与 big 路径(精确 pair 表)逐格 bit-exact,只是搜索访问更多节点。
//
// 复用:`XCrossSolver::new(false)` 已 ensure mt_edge4/corn/edge + pt_cross_C4E0;
// `get_virt` 的 im/ic/ie 在 huge=None 下照常算。本块不碰任何 huge 表。
impl XCrossSolver {
    /// K 槽多槽 IDA* 单次深度尝试。coords[j] = (i1=im, i2=ic*18, i3=ie*18, slot)。
    /// 推进逻辑逐槽等同 search_1;prune = 任一槽 pt_cross_C4E0 >= depth(即 max >= depth)。
    /// depth==1 且未被剪 ⟹ 所有槽 h==0 ⟹ 全解。
    fn search_multi(&self, coords: &[(usize, usize, usize, usize)], depth: u32, prev: u8) -> bool {
        let (vmoves, vcnt) = valid_moves();
        let count = vcnt[prev as usize] as usize;
        let row = &vmoves[prev as usize];
        let mt_e4 = self.mt_edge4.as_u32();
        let mt_c = self.mt_corn.as_u32();
        let mt_e = self.mt_edge.as_u32();
        let cj = conj_moves_flat();
        let pt = &self.pt_cross_c4e0;
        let n = coords.len();

        let mut local: u64 = 0;
        let mut next = [(0usize, 0usize, 0usize, 0usize); 4];
        for ki in 0..count {
            let m = row[ki] as usize;
            local += 1;
            let mut pruned = false;
            for (j, &(i1, i2, i3, slot)) in coords.iter().enumerate() {
                let m1 = cj[m][slot] as usize;
                let n_i1 = mt_e4[i1 + m1] as usize;
                let n_i2 = mt_c[i2 + m1] as usize;
                let n_i3 = mt_e[i3 + m1] as usize;
                let idx: u64 = (n_i1 as u64 + n_i2 as u64) * 24 + n_i3 as u64;
                if pt.get(idx) as u32 >= depth {
                    pruned = true;
                    break;
                }
                next[j] = (n_i1, n_i2 * 18, n_i3 * 18, slot);
            }
            if pruned {
                continue;
            }
            if depth == 1 {
                bump_node_count(local);
                return true;
            }
            if self.search_multi(&next[..n], depth - 1, m as u8) {
                bump_node_count(local);
                return true;
            }
        }
        bump_node_count(local);
        false
    }

    /// 单槽 XCross 距离(pt_cross_C4E0 查值),作 per-slot 启发式。
    #[inline]
    fn slot_h(&self, s: &VirtState) -> u32 {
        let idx = (s.im as u64 + s.ic as u64) * 24 + s.ie as u64;
        self.pt_cross_c4e0.get(idx) as u32
    }

    /// 解一个 slot 子集的 K-cross 最优步数。subset_h = max 单槽下界;
    /// start = subset_h.max(prev_stage)(cascade 单调);搜到 max_d 为止。
    fn solve_subset(
        &self,
        st: &[VirtState; 4],
        slots: &[usize],
        subset_h: u32,
        prev_stage: u32,
        max_d: u32,
    ) -> u32 {
        if subset_h == 0 {
            return 0; // 根状态各槽已解
        }
        let n = slots.len();
        let mut coords = [(0usize, 0usize, 0usize, 0usize); 4];
        for (j, &k) in slots.iter().enumerate() {
            coords[j] = (
                st[k].im as usize,
                (st[k].ic as usize) * 18,
                (st[k].ie as usize) * 18,
                k,
            );
        }
        let start = subset_h.max(prev_stage);
        for d in start..=max_d {
            if self.search_multi(&coords[..n], d, 18) {
                return d;
            }
        }
        99
    }

    fn second_layer_state(&self, middle_edges: [u8; 4]) -> Option<[VirtState; 4]> {
        let mut seen = 0u16;
        for &code in &middle_edges {
            let pos = (code / 2) as usize;
            if code >= 16 || seen & (1 << pos) != 0 {
                return None;
            }
            seen |= 1 << pos;
        }

        let solved_im = (state_space::CROSS_SOLVED * state_space::CORNER) as u32;
        Some(std::array::from_fn(|slot| VirtState {
            im: solved_im,
            ic: IDX_C4,
            ie: self.second_layer_edge_map[slot][middle_edges[slot] as usize] as u32,
            ..VirtState::default()
        }))
    }

    fn second_layer_distance_from_state(&self, st: &[VirtState; 4]) -> u32 {
        let h = st.iter().map(|s| self.slot_h(s)).max().unwrap_or(0);
        // Any cube state is at most 20 HTM from solved, so 20 is a strict upper
        // bound for this weaker target as well. Returning 99 would be a bug.
        let distance = self.solve_subset(&st, &[0, 1, 2, 3], h, 0, 20);
        assert!(
            distance <= 20,
            "conditional second-layer search exceeded cube upper bound"
        );
        distance
    }

    /// Exact HTM distance for the conditional LBL Second Layer problem.
    ///
    /// The input contains the four labelled middle-layer edge pieces (piece 0..3),
    /// encoded as `2 * physical_position + orientation`. A valid conditional input
    /// has four distinct positions in 0..=7:the complete first layer is fixed, while
    /// the four untracked U-layer edges fill the remaining positions. Search is still
    /// unrestricted and may temporarily disturb the first layer; the goal restores it
    /// and solves all four middle edges.
    pub fn second_layer_distance(&self, middle_edges: [u8; 4]) -> Option<u32> {
        let st = self.second_layer_state(middle_edges)?;
        Some(self.second_layer_distance_from_state(&st))
    }

    /// One optimal move-index path from the conditional state to solved F2L.
    /// Offline corpus builders invert this path to obtain a representative scramble;
    /// the browser never runs this search.
    pub fn second_layer_solution(&self, middle_edges: [u8; 4]) -> Option<Vec<u8>> {
        let st = self.second_layer_state(middle_edges)?;
        let depth = self.second_layer_distance_from_state(&st);
        if depth == 0 {
            return Some(Vec::new());
        }
        let coords: [(usize, usize, usize, usize); 4] = std::array::from_fn(|slot| {
            (
                st[slot].im as usize,
                (st[slot].ic as usize) * 18,
                (st[slot].ie as usize) * 18,
                slot,
            )
        });
        let mut paths = Vec::with_capacity(1);
        self.enumerate_multi(&coords, depth, 18, &mut Vec::new(), &mut paths, 1);
        let path = paths
            .pop()
            .expect("exact conditional distance must have an optimal witness");
        debug_assert_eq!(path.len(), depth as usize);
        Some(path)
    }

    /// K 槽多解枚举:把 `coords` 对应的子集在恰好 `depth` 步内的所有解(rotated frame
    /// 的 move 索引路径)收进 `out`。与 `search_multi` 同剪枝,但不首解 return;cap 封顶。
    #[allow(clippy::too_many_arguments)]
    fn enumerate_multi(
        &self,
        coords: &[(usize, usize, usize, usize)],
        depth: u32,
        prev: u8,
        path: &mut Vec<u8>,
        out: &mut Vec<Vec<u8>>,
        cap: usize,
    ) {
        if out.len() >= cap {
            return;
        }
        let (vmoves, vcnt) = valid_moves();
        let count = vcnt[prev as usize] as usize;
        let row = &vmoves[prev as usize];
        let mt_e4 = self.mt_edge4.as_u32();
        let mt_c = self.mt_corn.as_u32();
        let mt_e = self.mt_edge.as_u32();
        let cj = conj_moves_flat();
        let pt = &self.pt_cross_c4e0;
        let n = coords.len();
        let mut next = [(0usize, 0usize, 0usize, 0usize); 4];
        for ki in 0..count {
            if out.len() >= cap {
                return;
            }
            let m = row[ki] as usize;
            let mut pruned = false;
            let mut max_h = 0u32; // 子状态各槽启发式最大值;==0 ⟺ 该子集已全解
            for (j, &(i1, i2, i3, slot)) in coords.iter().enumerate() {
                let m1 = cj[m][slot] as usize;
                let n_i1 = mt_e4[i1 + m1] as usize;
                let n_i2 = mt_c[i2 + m1] as usize;
                let n_i3 = mt_e[i3 + m1] as usize;
                let idx: u64 = (n_i1 as u64 + n_i2 as u64) * 24 + n_i3 as u64;
                let h = pt.get(idx) as u32;
                if h >= depth {
                    pruned = true;
                    break;
                }
                if h > max_h {
                    max_h = h;
                }
                next[j] = (n_i1, n_i2 * 18, n_i3 * 18, slot);
            }
            if pruned {
                continue;
            }
            path.push(m as u8);
            if depth == 1 {
                out.push(path.clone());
            } else if max_h > 0 {
                // max_h==0 且 depth>1:子集已解却还要再走 depth-1 步 → 更短解 + 无效尾动
                // (如 XCross 已成再多转一个 U),冗余,跳过不递归。
                self.enumerate_multi(&next[..n], depth - 1, m as u8, path, out, cap);
            }
            path.pop();
        }
    }

    /// 给定变体槽数 `k`(1=xc,2=xxc,3=xxxc,4=xxxxc),挑最优 combo 后枚举其多解。
    /// 返回 (最优步数, 最优 combo 槽位, 解集)。解是 rotated frame move 索引路径。
    /// `extra`=允许超出最优步数;`cap`=最多收集条数。与 `get_stats_small` 同口径(min over combos)。
    pub fn enumerate_best(
        &self,
        alg: &[Move],
        rot: &str,
        k: usize,
        extra: u32,
        cap: usize,
        emit: &mut dyn FnMut(&[usize], &[u8]),
    ) -> (u32, Vec<(Vec<usize>, Vec<u8>)>) {
        const PAIRS: [(usize, usize); 6] = [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)];
        const TRIPS: [(usize, usize, usize); 4] = [(0, 1, 2), (0, 1, 3), (0, 2, 3), (1, 2, 3)];

        let base: Vec<u8> = alg.iter().map(|m| m.index() as u8).collect();
        let mut a = base.clone();
        alg_rotation(&mut a, rot);
        let st: [VirtState; 4] = std::array::from_fn(|j| self.get_virt(&a, j));
        let h0: [u32; 4] = std::array::from_fn(|j| self.slot_h(&st[j]));

        let combos: Vec<Vec<usize>> = match k {
            1 => vec![vec![0], vec![1], vec![2], vec![3]],
            2 => PAIRS.iter().map(|&(x, y)| vec![x, y]).collect(),
            3 => TRIPS.iter().map(|&(x, y, z)| vec![x, y, z]).collect(),
            _ => vec![vec![0, 1, 2, 3]],
        };
        let max_d = match k {
            1 => 12,
            2 => 14,
            _ => 16,
        };

        // 按启发式排序,solve_subset 求每个 combo 长度。求最优长度 best_len,并收集**所有**
        // 并列最优(长度 == best_len)的 combo,而非只取第一个 argmin。
        let mut scored: Vec<(u32, Vec<usize>)> = combos
            .into_iter()
            .map(|c| (c.iter().map(|&s| h0[s]).max().unwrap(), c))
            .collect();
        scored.sort_by_key(|t| t.0);

        let mut best_len = 99u32;
        let mut evaluated: Vec<(Vec<usize>, u32)> = Vec::new();
        for (h, c) in &scored {
            // h 是该 combo 的可采纳下界;> 当前最优则不可能并列(后续 h 只增),停。
            // 用 `>`(非 `>=`)以便 h == best_len 的 combo 也被评估(可能恰好并列)。
            if *h > best_len {
                break;
            }
            let res = self.solve_subset(&st, c, *h, 0, max_d);
            if res < best_len {
                best_len = res;
            }
            evaluated.push((c.clone(), res));
        }

        if best_len == 0 || best_len >= 99 {
            return (best_len.min(0), Vec::new());
        }
        // 并列最优的 combo(长度 == best_len)。
        let tied: Vec<Vec<usize>> = evaluated
            .into_iter()
            .filter(|(_, l)| *l == best_len)
            .map(|(c, _)| c)
            .collect();
        let out = self.enumerate_tied(&st, &tied, best_len, extra, cap, emit);
        (best_len, out)
    }

    /// 指定单个 combo(用户选定的槽位组合,槽位索引 0..3)枚举其多解:用该 combo 自身的最优
    /// 长度(不与其它槽比较),再逐深度收集到 best+extra。combo 长度即变体槽数 k。
    /// 返回与 enumerate_best 同形 (best_len, Vec<(combo, sol)>)。
    pub fn enumerate_combo(
        &self,
        alg: &[Move],
        rot: &str,
        combo: &[usize],
        extra: u32,
        cap: usize,
        emit: &mut dyn FnMut(&[usize], &[u8]),
    ) -> (u32, Vec<(Vec<usize>, Vec<u8>)>) {
        let base: Vec<u8> = alg.iter().map(|m| m.index() as u8).collect();
        let mut a = base.clone();
        alg_rotation(&mut a, rot);
        let st: [VirtState; 4] = std::array::from_fn(|j| self.get_virt(&a, j));
        let h = combo
            .iter()
            .map(|&s| self.slot_h(&st[s]))
            .max()
            .unwrap_or(99);
        let max_d = match combo.len() {
            1 => 12,
            2 => 14,
            _ => 16,
        };
        let best_len = self.solve_subset(&st, combo, h, 0, max_d);
        if best_len == 0 || best_len >= 99 {
            return (best_len.min(0), Vec::new());
        }
        let out = self.enumerate_tied(&st, &[combo.to_vec()], best_len, extra, cap, emit);
        (best_len, out)
    }

    /// 给定一组 combo + 最优长度,逐深度 d 外层、combo 内层交错枚举(跨 combo 也按长度升序);
    /// 每条解带它自己的 combo;cap 控总条数。enumerate_best / enumerate_combo 共用。
    /// `emit(combo, sol)`:每枚举到一条解即回调(流式输出用,顺序 = 长度升序、DFS 序)。
    fn enumerate_tied(
        &self,
        st: &[VirtState; 4],
        tied: &[Vec<usize>],
        best_len: u32,
        extra: u32,
        cap: usize,
        emit: &mut dyn FnMut(&[usize], &[u8]),
    ) -> Vec<(Vec<usize>, Vec<u8>)> {
        let mut out: Vec<(Vec<usize>, Vec<u8>)> = Vec::new();
        let mut path = Vec::new();
        'outer: for d in best_len..=(best_len + extra).min(16) {
            for combo in tied {
                if out.len() >= cap {
                    break 'outer;
                }
                let n = combo.len();
                let mut coords = [(0usize, 0usize, 0usize, 0usize); 4];
                for (j, &s) in combo.iter().enumerate() {
                    coords[j] = (
                        st[s].im as usize,
                        (st[s].ic as usize) * 18,
                        (st[s].ie as usize) * 18,
                        s,
                    );
                }
                let mut combo_out: Vec<Vec<u8>> = Vec::new();
                self.enumerate_multi(
                    &coords[..n],
                    d,
                    18,
                    &mut path,
                    &mut combo_out,
                    cap - out.len(),
                );
                for sol in combo_out {
                    emit(combo, &sol);
                    out.push((combo.clone(), sol));
                }
            }
        }
        out
    }

    /// 小表版 6 视角 × 4 阶段,返回 24 值,顺序 [xc×6, xxc×6, xxxc×6, xxxxc×6]。
    /// 与 `get_stats`(big)同口径但全程仅用 pt_cross_C4E0(52 MB),不依赖 huge 表。
    /// `max_v`:封顶阶段(0=只到 xc,1=xxc,2=xxxc,3=xxxxc);超过的阶段不计算,留 0。
    /// WASM 据用户选的变体封顶,避免没要 xxxxc 时白跑最慢阶段。
    pub fn get_stats_small(&self, alg: &[Move], rots: &[&str], max_v: usize) -> Vec<u32> {
        const PAIRS: [(usize, usize); 6] = [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)];
        const TRIPS: [(usize, usize, usize); 4] = [(0, 1, 2), (0, 1, 3), (0, 2, 3), (1, 2, 3)];

        let n = rots.len();
        let mut xc = vec![0u32; n];
        let mut xxc = vec![0u32; n];
        let mut xxxc = vec![0u32; n];
        let mut f2l = vec![0u32; n];
        let base: Vec<u8> = alg.iter().map(|m| m.index() as u8).collect();

        for (r, rot) in rots.iter().enumerate() {
            let mut a = base.clone();
            alg_rotation(&mut a, rot);
            let st: [VirtState; 4] = std::array::from_fn(|k| self.get_virt(&a, k));
            let h0: [u32; 4] = std::array::from_fn(|k| self.slot_h(&st[k]));

            // --- XCross:min over 4 单槽 ---
            let mut order: [usize; 4] = [0, 1, 2, 3];
            order.sort_by_key(|&k| h0[k]);
            let mut best = 99u32;
            for &k in &order {
                if h0[k] >= best {
                    break;
                }
                let res = self.solve_subset(&st, &[k], h0[k], 0, 12);
                best = best.min(res);
            }
            xc[r] = best;
            if max_v == 0 {
                continue;
            }

            // --- XXCross:min over 6 pair ---
            let mut t2: [(usize, usize, u32); 6] = std::array::from_fn(|i| {
                (PAIRS[i].0, PAIRS[i].1, h0[PAIRS[i].0].max(h0[PAIRS[i].1]))
            });
            t2.sort_by_key(|t| t.2);
            let mut best = 99u32;
            for &(a0, b0, h) in &t2 {
                if h >= best {
                    break;
                }
                let res = self.solve_subset(&st, &[a0, b0], h, xc[r], 14);
                best = best.min(res);
            }
            xxc[r] = best;
            if max_v == 1 {
                continue;
            }

            // --- XXXCross:min over 4 triple ---
            let mut t3: [(usize, usize, usize, u32); 4] = std::array::from_fn(|i| {
                let (x, y, z) = TRIPS[i];
                (x, y, z, h0[x].max(h0[y]).max(h0[z]))
            });
            t3.sort_by_key(|t| t.3);
            let mut best = 99u32;
            for &(x, y, z, h) in &t3 {
                if h >= best {
                    break;
                }
                let res = self.solve_subset(&st, &[x, y, z], h, xxc[r], 16);
                best = best.min(res);
            }
            xxxc[r] = best;
            if max_v == 2 {
                continue;
            }

            // --- XXXXCross / F2L:全 4 槽 ---
            let h4 = h0[0].max(h0[1]).max(h0[2]).max(h0[3]);
            f2l[r] = self.solve_subset(&st, &[0, 1, 2, 3], h4, xxxc[r], 16);
        }

        let mut out = Vec::with_capacity(4 * n);
        out.extend(xc);
        out.extend(xxc);
        out.extend(xxxc);
        out.extend(f2l);
        out
    }
}

// ============================================================================
// 受限 move 集小表 cascade(Phase 2:XCross / F2L std 阶段步法限制)
// ----------------------------------------------------------------------------
// 与上面无限制 cascade 同结构、同剪枝表(pt_cross_C4E0),仅把 `valid_moves()`
// 换成 `valid_moves_masked(mask)`,并加 `max_depth` 上限(限制下可能无解)。
//
// 正确性同 Phase 1 cross:pt_cross_C4E0 是「无限制」单槽 XCross 距离 → 对任意
// mask 仍是可采纳下界(受限距离 ≥ 无限制距离)。从该下界起步的 IDA* 迭代加深,
// 首个成功深度即真·受限最优(≤ max_depth);超过 max_depth 仍无解返回 99 哨兵。
// mask=MASK_ALL 且 max_depth 够大时与无限制版逐格 bit-exact。
impl XCrossSolver {
    /// search_multi 的受限版:`vm` 是预过滤的 valid-moves 表(`valid_moves_masked`)。
    fn search_multi_masked(
        &self,
        coords: &[(usize, usize, usize, usize)],
        depth: u32,
        prev: u8,
        vm: &ValidMovesTable,
    ) -> bool {
        let (vmoves, vcnt) = vm;
        let count = vcnt[prev as usize] as usize;
        let row = &vmoves[prev as usize];
        let mt_e4 = self.mt_edge4.as_u32();
        let mt_c = self.mt_corn.as_u32();
        let mt_e = self.mt_edge.as_u32();
        let cj = conj_moves_flat();
        let pt = &self.pt_cross_c4e0;
        let n = coords.len();

        let mut local: u64 = 0;
        let mut next = [(0usize, 0usize, 0usize, 0usize); 4];
        for ki in 0..count {
            let m = row[ki] as usize;
            local += 1;
            let mut pruned = false;
            for (j, &(i1, i2, i3, slot)) in coords.iter().enumerate() {
                let m1 = cj[m][slot] as usize;
                let n_i1 = mt_e4[i1 + m1] as usize;
                let n_i2 = mt_c[i2 + m1] as usize;
                let n_i3 = mt_e[i3 + m1] as usize;
                let idx: u64 = (n_i1 as u64 + n_i2 as u64) * 24 + n_i3 as u64;
                if pt.get(idx) as u32 >= depth {
                    pruned = true;
                    break;
                }
                next[j] = (n_i1, n_i2 * 18, n_i3 * 18, slot);
            }
            if pruned {
                continue;
            }
            if depth == 1 {
                bump_node_count(local);
                return true;
            }
            if self.search_multi_masked(&next[..n], depth - 1, m as u8, vm) {
                bump_node_count(local);
                return true;
            }
        }
        bump_node_count(local);
        false
    }

    /// solve_subset 的受限版:max_d 内无解返回 99。
    fn solve_subset_masked(
        &self,
        st: &[VirtState; 4],
        slots: &[usize],
        subset_h: u32,
        prev_stage: u32,
        max_d: u32,
        vm: &ValidMovesTable,
    ) -> u32 {
        if subset_h == 0 {
            return 0;
        }
        let n = slots.len();
        let mut coords = [(0usize, 0usize, 0usize, 0usize); 4];
        for (j, &k) in slots.iter().enumerate() {
            coords[j] = (
                st[k].im as usize,
                (st[k].ic as usize) * 18,
                (st[k].ie as usize) * 18,
                k,
            );
        }
        let start = subset_h.max(prev_stage);
        for d in start..=max_d {
            if self.search_multi_masked(&coords[..n], d, 18, vm) {
                return d;
            }
        }
        99
    }

    /// get_stats_small 的受限版:返回单个变体 `max_v`(0=xc..3=xxxxc)的 6 视角值,
    /// max_depth 内无解的视角为 None(client 侧映射 u32::MAX 哨兵显示 '-')。
    /// 注:cascade 的 prev_stage 单调约束(后阶段 ≥ 前阶段)只在「无限制」下成立;
    /// 受限时各阶段独立从自身 subset_h 起步,prev_stage 传 0(不引入跨阶段下界,
    /// 因为限制可能让浅阶段反而比深阶段「相对更难」搜)。只算 max_v 这一个变体。
    pub fn get_stats_small_masked(
        &self,
        alg: &[Move],
        rots: &[&str],
        max_v: usize,
        mask: MoveMask,
        max_depth: u32,
    ) -> Vec<Option<u32>> {
        const PAIRS: [(usize, usize); 6] = [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)];
        const TRIPS: [(usize, usize, usize); 4] = [(0, 1, 2), (0, 1, 3), (0, 2, 3), (1, 2, 3)];

        let vm = valid_moves_masked(mask);
        let base: Vec<u8> = alg.iter().map(|m| m.index() as u8).collect();
        let mut out = Vec::with_capacity(rots.len());
        for rot in rots {
            let mut a = base.clone();
            alg_rotation(&mut a, rot);
            let st: [VirtState; 4] = std::array::from_fn(|k| self.get_virt(&a, k));
            let h0: [u32; 4] = std::array::from_fn(|k| self.slot_h(&st[k]));

            // combos + max_d 按变体选;受限「最优」= min over combos(<= max_depth)。
            let combos: Vec<Vec<usize>> = match max_v {
                0 => vec![vec![0], vec![1], vec![2], vec![3]],
                1 => PAIRS.iter().map(|&(x, y)| vec![x, y]).collect(),
                2 => TRIPS.iter().map(|&(x, y, z)| vec![x, y, z]).collect(),
                _ => vec![vec![0, 1, 2, 3]],
            };
            let cap_d = match max_v {
                0 => 12u32,
                1 => 14,
                _ => 16,
            }
            .min(max_depth);

            // 按可采纳下界升序;限制下解可能更深,故评估到下界 > 当前最优才停。
            let mut scored: Vec<(u32, Vec<usize>)> = combos
                .into_iter()
                .map(|c| (c.iter().map(|&s| h0[s]).max().unwrap(), c))
                .collect();
            scored.sort_by_key(|t| t.0);
            let mut best = 99u32;
            for (h, c) in &scored {
                if *h > best {
                    break;
                }
                let res = self.solve_subset_masked(&st, c, *h, 0, cap_d, &vm);
                best = best.min(res);
            }
            out.push(if best >= 99 { None } else { Some(best) });
        }
        out
    }

    /// enumerate_multi 的受限版。
    #[allow(clippy::too_many_arguments)]
    fn enumerate_multi_masked(
        &self,
        coords: &[(usize, usize, usize, usize)],
        depth: u32,
        prev: u8,
        path: &mut Vec<u8>,
        out: &mut Vec<Vec<u8>>,
        cap: usize,
        vm: &ValidMovesTable,
        budget: &mut usize,
    ) {
        if out.len() >= cap {
            return;
        }
        let (vmoves, vcnt) = vm;
        let count = vcnt[prev as usize] as usize;
        let row = &vmoves[prev as usize];
        let mt_e4 = self.mt_edge4.as_u32();
        let mt_c = self.mt_corn.as_u32();
        let mt_e = self.mt_edge.as_u32();
        let cj = conj_moves_flat();
        let pt = &self.pt_cross_c4e0;
        let n = coords.len();
        let mut next = [(0usize, 0usize, 0usize, 0usize); 4];
        for ki in 0..count {
            if out.len() >= cap || *budget == 0 {
                return;
            }
            *budget -= 1;
            let m = row[ki] as usize;
            let mut pruned = false;
            let mut max_h = 0u32;
            for (j, &(i1, i2, i3, slot)) in coords.iter().enumerate() {
                let m1 = cj[m][slot] as usize;
                let n_i1 = mt_e4[i1 + m1] as usize;
                let n_i2 = mt_c[i2 + m1] as usize;
                let n_i3 = mt_e[i3 + m1] as usize;
                let idx: u64 = (n_i1 as u64 + n_i2 as u64) * 24 + n_i3 as u64;
                let h = pt.get(idx) as u32;
                if h >= depth {
                    pruned = true;
                    break;
                }
                if h > max_h {
                    max_h = h;
                }
                next[j] = (n_i1, n_i2 * 18, n_i3 * 18, slot);
            }
            if pruned {
                continue;
            }
            path.push(m as u8);
            if depth == 1 {
                out.push(path.clone());
            } else if max_h > 0 {
                self.enumerate_multi_masked(
                    &next[..n],
                    depth - 1,
                    m as u8,
                    path,
                    out,
                    cap,
                    vm,
                    budget,
                );
            }
            path.pop();
        }
    }

    /// Bounded candidate coverage for inspection ranking, separate from exact
    /// distance/length-ordered enumeration. Reserve a quota for EACH depth,
    /// slot combination and first move so short solutions cannot fill the pool.
    /// A budget stop means incomplete candidates, never an impossibility proof.
    #[allow(clippy::too_many_arguments)]
    pub fn enumerate_candidates(
        &self,
        alg: &[Move],
        rot: &str,
        k: usize,
        fixed: &[usize],
        min_depth: u32,
        max_depth: u32,
        mask: MoveMask,
    ) -> Vec<(Vec<usize>, Vec<u8>)> {
        if !(1..=2).contains(&k)
            || min_depth == 0
            || min_depth > 16
            || fixed.iter().any(|&s| s >= 4)
            || (!fixed.is_empty() && fixed.len() != k)
        {
            return Vec::new();
        }
        let combos: Vec<Vec<usize>> = if !fixed.is_empty() {
            vec![fixed.to_vec()]
        } else if k == 1 {
            (0..4).map(|s| vec![s]).collect()
        } else {
            (0..4)
                .flat_map(|a| ((a + 1)..4).map(move |b| vec![a, b]))
                .collect()
        };
        let mut a: Vec<u8> = alg.iter().map(|m| m.index() as u8).collect();
        alg_rotation(&mut a, rot);
        let st: [VirtState; 4] = std::array::from_fn(|j| self.get_virt(&a, j));
        let vm = valid_moves_masked(mask);
        let mut out = Vec::new();
        for depth in min_depth..=max_depth.min(min_depth + 6).min(16) {
            for combo in &combos {
                let h = combo.iter().map(|&s| self.slot_h(&st[s])).max().unwrap();
                if h == 0 || h > depth {
                    continue;
                }
                let coords: Vec<_> = combo
                    .iter()
                    .map(|&s| {
                        (
                            st[s].im as usize,
                            st[s].ic as usize * 18,
                            st[s].ie as usize * 18,
                            s,
                        )
                    })
                    .collect();
                for &first in &vm.0[18][..vm.1[18] as usize] {
                    let mut branch = vm;
                    branch.0[18][0] = first;
                    branch.1[18] = 1;
                    let mut paths = Vec::new();
                    // At most 6 * 7 * 18 * 8,000 attempted moves and 3,024
                    // candidates. No extra tables or unbounded browser search.
                    let mut budget = 8_000;
                    self.enumerate_multi_masked(
                        &coords,
                        depth,
                        18,
                        &mut Vec::new(),
                        &mut paths,
                        4,
                        &branch,
                        &mut budget,
                    );
                    out.extend(paths.into_iter().map(|p| (combo.clone(), p)));
                }
            }
        }
        out
    }

    /// enumerate_best 的受限版:挑最优 combo(<= max_depth)后枚举多解;限制下无解返回 (99, []).
    #[allow(clippy::too_many_arguments)]
    pub fn enumerate_best_masked(
        &self,
        alg: &[Move],
        rot: &str,
        k: usize,
        extra: u32,
        cap: usize,
        mask: MoveMask,
        max_depth: u32,
        emit: &mut dyn FnMut(&[usize], &[u8]),
    ) -> (u32, Vec<(Vec<usize>, Vec<u8>)>) {
        const PAIRS: [(usize, usize); 6] = [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)];
        const TRIPS: [(usize, usize, usize); 4] = [(0, 1, 2), (0, 1, 3), (0, 2, 3), (1, 2, 3)];

        let vm = valid_moves_masked(mask);
        let base: Vec<u8> = alg.iter().map(|m| m.index() as u8).collect();
        let mut a = base.clone();
        alg_rotation(&mut a, rot);
        let st: [VirtState; 4] = std::array::from_fn(|j| self.get_virt(&a, j));
        let h0: [u32; 4] = std::array::from_fn(|j| self.slot_h(&st[j]));

        let combos: Vec<Vec<usize>> = match k {
            1 => vec![vec![0], vec![1], vec![2], vec![3]],
            2 => PAIRS.iter().map(|&(x, y)| vec![x, y]).collect(),
            3 => TRIPS.iter().map(|&(x, y, z)| vec![x, y, z]).collect(),
            _ => vec![vec![0, 1, 2, 3]],
        };
        let cap_d = match k {
            1 => 12u32,
            2 => 14,
            _ => 16,
        }
        .min(max_depth);

        let mut scored: Vec<(u32, Vec<usize>)> = combos
            .into_iter()
            .map(|c| (c.iter().map(|&s| h0[s]).max().unwrap(), c))
            .collect();
        scored.sort_by_key(|t| t.0);

        let mut best_len = 99u32;
        let mut evaluated: Vec<(Vec<usize>, u32)> = Vec::new();
        for (h, c) in &scored {
            if *h > best_len {
                break;
            }
            let res = self.solve_subset_masked(&st, c, *h, 0, cap_d, &vm);
            if res < best_len {
                best_len = res;
            }
            evaluated.push((c.clone(), res));
        }

        if best_len == 0 || best_len >= 99 {
            return (best_len, Vec::new());
        }
        let tied: Vec<Vec<usize>> = evaluated
            .into_iter()
            .filter(|(_, l)| *l == best_len)
            .map(|(c, _)| c)
            .collect();
        let out = self.enumerate_tied_masked(&st, &tied, best_len, extra, cap, &vm, emit);
        (best_len, out)
    }

    /// enumerate_combo 的受限版(指定单个 combo)。
    #[allow(clippy::too_many_arguments)]
    pub fn enumerate_combo_masked(
        &self,
        alg: &[Move],
        rot: &str,
        combo: &[usize],
        extra: u32,
        cap: usize,
        mask: MoveMask,
        max_depth: u32,
        emit: &mut dyn FnMut(&[usize], &[u8]),
    ) -> (u32, Vec<(Vec<usize>, Vec<u8>)>) {
        let vm = valid_moves_masked(mask);
        let base: Vec<u8> = alg.iter().map(|m| m.index() as u8).collect();
        let mut a = base.clone();
        alg_rotation(&mut a, rot);
        let st: [VirtState; 4] = std::array::from_fn(|j| self.get_virt(&a, j));
        let h = combo
            .iter()
            .map(|&s| self.slot_h(&st[s]))
            .max()
            .unwrap_or(99);
        let cap_d = match combo.len() {
            1 => 12u32,
            2 => 14,
            _ => 16,
        }
        .min(max_depth);
        let best_len = self.solve_subset_masked(&st, combo, h, 0, cap_d, &vm);
        if best_len == 0 || best_len >= 99 {
            return (best_len, Vec::new());
        }
        let out =
            self.enumerate_tied_masked(&st, &[combo.to_vec()], best_len, extra, cap, &vm, emit);
        (best_len, out)
    }

    /// enumerate_tied 的受限版。
    #[allow(clippy::too_many_arguments)]
    fn enumerate_tied_masked(
        &self,
        st: &[VirtState; 4],
        tied: &[Vec<usize>],
        best_len: u32,
        extra: u32,
        cap: usize,
        vm: &ValidMovesTable,
        emit: &mut dyn FnMut(&[usize], &[u8]),
    ) -> Vec<(Vec<usize>, Vec<u8>)> {
        let mut out: Vec<(Vec<usize>, Vec<u8>)> = Vec::new();
        let mut path = Vec::new();
        'outer: for d in best_len..=(best_len + extra).min(16) {
            for combo in tied {
                if out.len() >= cap {
                    break 'outer;
                }
                let n = combo.len();
                let mut coords = [(0usize, 0usize, 0usize, 0usize); 4];
                for (j, &s) in combo.iter().enumerate() {
                    coords[j] = (
                        st[s].im as usize,
                        (st[s].ic as usize) * 18,
                        (st[s].ie as usize) * 18,
                        s,
                    );
                }
                let mut combo_out: Vec<Vec<u8>> = Vec::new();
                let mut budget = usize::MAX;
                self.enumerate_multi_masked(
                    &coords[..n],
                    d,
                    18,
                    &mut path,
                    &mut combo_out,
                    cap - out.len(),
                    vm,
                    &mut budget,
                );
                for sol in combo_out {
                    emit(combo, &sol);
                    out.push((combo.clone(), sol));
                }
            }
        }
        out
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cube_common::{string_to_alg, test_env_lock};
    use std::path::PathBuf;

    #[test]
    fn deep_no_diagonal_requires_explicit_compatible_configuration() {
        for flag in [None, Some("0")] {
            assert_eq!(
                requested_deep_no_diagonal(flag, None, false, false),
                Ok(false)
            );
        }
        for mode in ["deep", "both"] {
            assert_eq!(
                requested_deep_no_diagonal(Some("1"), Some(mode), true, true),
                Ok(true)
            );
            assert!(requested_deep_no_diagonal(Some("1"), Some(mode), false, true).is_err());
            assert!(requested_deep_no_diagonal(Some("1"), Some(mode), true, false).is_err());
        }
        for mode in [None, Some("off"), Some("middle"), Some("default"), Some("")] {
            assert!(requested_deep_no_diagonal(Some("1"), mode, true, true).is_err());
        }
        for flag in ["", "true", "2", "1 "] {
            assert!(requested_deep_no_diagonal(Some(flag), Some("deep"), true, true).is_err());
        }
    }

    #[test]
    fn deep_no_diagonal_keeps_complete_neighbor_goal_coverage() {
        for selected in [
            vec![0, 1, 2],
            vec![0, 1, 3],
            vec![0, 2, 3],
            vec![1, 2, 3],
            vec![0, 1, 2, 3],
        ] {
            let mut covered = 0u8;
            let mut adjacent = 0;
            for (i, &a) in selected.iter().enumerate() {
                for &b in &selected[i + 1..] {
                    if get_neighbor_view(a, b) != -1 {
                        covered |= (1 << a) | (1 << b);
                        adjacent += 1;
                    }
                }
            }
            assert_eq!(
                covered,
                selected.iter().fold(0u8, |mask, &slot| mask | (1 << slot))
            );
            assert_eq!(adjacent, if selected.len() == 3 { 2 } else { 4 });
        }
    }

    fn setup_iso_dir(name: &str) -> PathBuf {
        let p = PathBuf::from("target").join("test-tables").join(name);
        let _ = std::fs::remove_dir_all(&p);
        std::fs::create_dir_all(&p).unwrap();
        p
    }

    fn cleanup(p: &PathBuf) {
        let _ = std::fs::remove_dir_all(p);
    }

    /// XCross 6 列对照 D:/cube/solver/golden/scramble_1000_std.txt 前 3 行
    /// (列顺序 _z0 _z2 _z3 _z1 _x3 _x1 对应 rot ""/z2/z'/z/x'/x)。
    /// 仅 XCross(new(false)),不碰 ~10 GB huge 表;`cargo test --release -- --ignored`。
    #[test]
    #[ignore]
    fn xcross_matches_golden_first3() {
        let _lock = test_env_lock().lock().unwrap_or_else(|e| e.into_inner());
        let dir = setup_iso_dir("xcross_golden");
        std::env::set_var("CUBE_TABLE_DIR", &dir);

        let cases: &[(&str, &str, [u32; 6])] = &[
            (
                "22001",
                "B2 U' L2 U F2 L2 D2 L2 U F2 L F2 L D U L' D2 F' U2 B",
                [7, 7, 8, 7, 9, 7],
            ),
            (
                "23001",
                "D2 U L2 B2 R2 F2 R2 U2 R2 D' R' D B2 U B' R B' D B' L'",
                [7, 7, 6, 8, 7, 5],
            ),
            (
                "24001",
                "L2 D F2 D' B2 L2 R2 U2 F2 D L' U2 R2 B' R F R2 D' U F L' F'",
                [8, 7, 8, 8, 8, 7],
            ),
        ];

        let rots = ["", "z2", "z'", "z", "x'", "x"];
        let solver = XCrossSolver::new(false);

        for (id, scramble, expected) in cases {
            let alg = string_to_alg(scramble);
            let got = solver.get_stats(&alg, &rots);
            assert_eq!(
                &got[0..6],
                expected.as_slice(),
                "xcross id {} mismatch: got {:?} expected {:?}",
                id,
                &got[0..6],
                expected
            );
        }

        cleanup(&dir);
    }

    /// 小表 cascade(get_stats_small)24 列对照 scramble_5 golden(全 5 行,
    /// xcross/xxcross/xxxcross/xxxxcross)。验小表 admissible 启发式仍返回最优
    /// ⟹ 与 big(huge pair 表)逐格 bit-exact。
    ///
    /// 用真实 `./tables/`(pt_cross_C4E0 52MB mmap 复用,不重生成,不碰 huge)。
    /// 慢(xxxxcross 松启发式),故 #[ignore];跑:
    ///   `cargo test --release -- --ignored small_cascade_matches_golden_scramble5`
    #[test]
    #[ignore]
    fn small_cascade_matches_golden_scramble5() {
        let _lock = test_env_lock().lock().unwrap_or_else(|e| e.into_inner());
        let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tables");
        std::env::set_var("CUBE_TABLE_DIR", &dir);

        // 每行 24 值 = [xcross×6, xxcross×6, xxxcross×6, xxxxcross×6]
        let cases: &[(&str, &str, [u32; 24])] = &[
            (
                "22001",
                "B2 U' L2 U F2 L2 D2 L2 U F2 L F2 L D U L' D2 F' U2 B",
                [
                    7, 7, 8, 7, 9, 7, 9, 10, 10, 9, 10, 9, 11, 11, 11, 12, 12, 10, 14, 14, 14, 13,
                    14, 14,
                ],
            ),
            (
                "23001",
                "D2 U L2 B2 R2 F2 R2 U2 R2 D' R' D B2 U B' R B' D B' L'",
                [
                    7, 7, 6, 8, 7, 5, 10, 9, 8, 9, 9, 8, 12, 11, 11, 11, 12, 11, 13, 13, 12, 13,
                    14, 12,
                ],
            ),
            (
                "24001",
                "L2 D F2 D' B2 L2 R2 U2 F2 D L' U2 R2 B' R F R2 D' U F L' F'",
                [
                    8, 7, 8, 8, 8, 7, 10, 9, 10, 9, 10, 9, 12, 11, 11, 11, 12, 11, 14, 14, 14, 13,
                    13, 14,
                ],
            ),
            (
                "25001",
                "U' B2 U2 F2 L2 D' F2 L2 B' D2 B' L' F R D L' B2 L2 B2 D' L2 U",
                [
                    8, 7, 7, 7, 7, 7, 10, 9, 9, 10, 9, 9, 12, 10, 12, 12, 12, 12, 14, 13, 15, 14,
                    14, 15,
                ],
            ),
            (
                "26001",
                "U2 R2 U' F2 D' L2 F2 D L B2 F2 D' L' U2 L R F U2 B' D2 B R2",
                [
                    3, 8, 7, 4, 6, 5, 5, 10, 10, 5, 8, 7, 9, 11, 11, 8, 10, 9, 12, 14, 13, 11, 13,
                    12,
                ],
            ),
        ];

        let rots = ["", "z2", "z'", "z", "x'", "x"];
        let solver = XCrossSolver::new(false);

        for (id, scramble, expected) in cases {
            let alg = string_to_alg(scramble);
            let got = solver.get_stats_small(&alg, &rots, 3);
            assert_eq!(
                got.as_slice(),
                expected.as_slice(),
                "small cascade id {} mismatch:\n got {:?}\n exp {:?}",
                id,
                got,
                expected
            );
        }
    }

    /// 多解枚举锚定:对 scramble_5 的 22001,rot=""(Rotation None),全 4 槽 xxxxcross,
    /// 最优深度必须 = 14,且 or18 给的那条解必须在枚举集合里。
    /// (来源:or18 F2L Lite solver 截图,Slot=BL BR FR FL,Current Depth 14。)
    /// 跑:`cargo test --release -- --ignored enumerate_xxxxcross_matches_or18`
    #[test]
    #[ignore]
    fn enumerate_xxxxcross_matches_or18() {
        use crate::cube_common::MOVE_NAMES;
        let _lock = test_env_lock().lock().unwrap_or_else(|e| e.into_inner());
        let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tables");
        std::env::set_var("CUBE_TABLE_DIR", &dir);

        let scramble = "B2 U' L2 U F2 L2 D2 L2 U F2 L F2 L D U L' D2 F' U2 B";
        let alg = string_to_alg(scramble);
        let solver = XCrossSolver::new(false);

        // k=4 = 全 4 槽 = xxxxcross;cap 拉高确保 14 步全部解都枚举出来
        let (best_len, items) = solver.enumerate_best(&alg, "", 4, 0, 100_000, &mut |_, _| {});
        assert_eq!(
            best_len, 14,
            "xxxxcross optimal must be 14, got {}",
            best_len
        );
        assert!(
            items.iter().all(|(c, _)| *c == vec![0, 1, 2, 3]),
            "全 4 槽 combo"
        );

        let strs: Vec<String> = items
            .iter()
            .map(|(_, p)| {
                p.iter()
                    .map(|&m| MOVE_NAMES[m as usize])
                    .collect::<Vec<_>>()
                    .join(" ")
            })
            .collect();

        // 每条解长度都必须 = 14
        for (_, p) in &items {
            assert_eq!(p.len(), 14, "all enumerated sols must be length 14");
        }

        let target = "L D2 B L2 U' B R2 U' F2 B D R U2 L'";
        assert!(
            strs.iter().any(|s| s == target),
            "or18 solution `{}` must be in the {} enumerated optimal solutions",
            target,
            strs.len()
        );
        eprintln!(
            "enumerated {} optimal (14-move) xxxxcross solutions; or18 ref found ✓",
            strs.len()
        );
    }

    /// 回归:枚举(含 +2 松弛)出的 XCross 解不得带「无效尾动」——
    /// 即去掉最后一步后该子集就已解(如 XCross 已成再多转一个 U,U 不动 XCross 任何块)。
    /// 复现用户报的 R2 U' R2 … 在 x' 视角下出现 `… B U` / `… B U2` / `… B U'` 冗余解。
    /// 跑:`cargo test --release -- --ignored enumerate_no_redundant_trailing`
    #[test]
    #[ignore]
    fn enumerate_no_redundant_trailing() {
        use crate::cube_common::MOVE_NAMES;
        let _lock = test_env_lock().lock().unwrap_or_else(|e| e.into_inner());
        let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tables");
        std::env::set_var("CUBE_TABLE_DIR", &dir);

        let scramble = "R2 U' R2 B2 U' L2 R2 U2 F2 U L F2 L' B D B2 L2 U B";
        let alg = string_to_alg(scramble);
        let solver = XCrossSolver::new(false);
        let rots = ["", "z2", "z'", "z", "x'", "x"];

        // k=1 = XCross(单槽);extra=2 暴露松弛解里的尾动冗余。
        let mut total = 0usize;
        for rot in rots {
            let (best_len, items) = solver.enumerate_best(&alg, rot, 1, 2, 100_000, &mut |_, _| {});
            if best_len == 0 || best_len >= 99 {
                continue;
            }
            let base: Vec<u8> = alg.iter().map(|m| m.index() as u8).collect();
            let mut a = base.clone();
            alg_rotation(&mut a, rot);
            for (combo, path) in &items {
                assert!(!path.is_empty(), "解不应为空");
                // 去掉最后一步后,combo 子集不得已解(否则末步是无效尾动)。
                let prefix = &path[..path.len() - 1];
                let full: Vec<u8> = a.iter().copied().chain(prefix.iter().copied()).collect();
                let max_h = combo
                    .iter()
                    .map(|&s| solver.slot_h(&solver.get_virt(&full, s)))
                    .max()
                    .unwrap_or(0);
                assert!(
                    max_h > 0,
                    "rot={:?} 解去掉末步后已解(冗余尾动): {}",
                    rot,
                    path.iter()
                        .map(|&m| MOVE_NAMES[m as usize])
                        .collect::<Vec<_>>()
                        .join(" "),
                );
                total += 1;
            }
        }
        eprintln!("checked {} enumerated XCross solutions (6 views, +2 slack); no redundant trailing move ✓", total);
    }

    /// 节点天花板:用 huge 表(完美 pair 启发式)跑 25001 的 6 视角 xxxxc,报告节点。
    /// 对比小表 max-单槽 的 325M,判断 reduced 表能压到什么量级。
    /// 跑:`cargo test --release -- --ignored --nocapture bench_xxxxc_huge_ceiling`
    #[test]
    #[ignore]
    fn bench_xxxxc_huge_ceiling() {
        use crate::executor::GLOBAL_NODES;
        use std::sync::atomic::Ordering;
        use std::time::Instant;

        let _lock = test_env_lock().lock().unwrap_or_else(|e| e.into_inner());
        let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tables");
        std::env::set_var("CUBE_TABLE_DIR", &dir);

        let scrambles: &[(&str, &str)] = &[
            (
                "26001",
                "U2 R2 U' F2 D' L2 F2 D L B2 F2 D' L' U2 L R F U2 B' D2 B R2",
            ),
            (
                "25001",
                "U' B2 U2 F2 L2 D' F2 L2 B' D2 B' L' F R D L' B2 L2 B2 D' L2 U",
            ),
        ];
        let rots = ["", "z2", "z'", "z", "x'", "x"];
        eprintln!("\n=== xxxxcross HUGE-path node ceiling (perfect pair heuristic) ===");
        let solver = XCrossSolver::new(true);
        for (id, scr) in scrambles {
            let alg = string_to_alg(scr);
            GLOBAL_NODES.store(0, Ordering::Relaxed);
            let t = Instant::now();
            let out = solver.get_stats(&alg, &rots);
            let ms = t.elapsed().as_secs_f64() * 1e3;
            let nodes = GLOBAL_NODES.load(Ordering::Relaxed);
            eprintln!(
                "{}: {:>8.1}ms  nodes={:>12}  f2l={:?}",
                id,
                ms,
                nodes,
                &out[18..24]
            );
        }
    }

    /// xxxxcross 逐打乱基准:scramble_5 每条跑 6 视角 xxxxc,报告 ms + 节点。
    /// 这是 UI 实际口径(get_stats_small max_v=3 取 f2l 6 视角)。
    /// 跑:`cargo test --release -- --ignored --nocapture bench_xxxxc_per_scramble`
    #[test]
    #[ignore]
    fn bench_xxxxc_per_scramble() {
        use crate::executor::GLOBAL_NODES;
        use std::sync::atomic::Ordering;
        use std::time::Instant;

        let _lock = test_env_lock().lock().unwrap_or_else(|e| e.into_inner());
        let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tables");
        std::env::set_var("CUBE_TABLE_DIR", &dir);

        let scrambles: &[(&str, &str)] = &[
            (
                "22001",
                "B2 U' L2 U F2 L2 D2 L2 U F2 L F2 L D U L' D2 F' U2 B",
            ),
            (
                "23001",
                "D2 U L2 B2 R2 F2 R2 U2 R2 D' R' D B2 U B' R B' D B' L'",
            ),
            (
                "24001",
                "L2 D F2 D' B2 L2 R2 U2 F2 D L' U2 R2 B' R F R2 D' U F L' F'",
            ),
            (
                "25001",
                "U' B2 U2 F2 L2 D' F2 L2 B' D2 B' L' F R D L' B2 L2 B2 D' L2 U",
            ),
            (
                "26001",
                "U2 R2 U' F2 D' L2 F2 D L B2 F2 D' L' U2 L R F U2 B' D2 B R2",
            ),
        ];
        let rots = ["", "z2", "z'", "z", "x'", "x"];
        let solver = XCrossSolver::new(false);

        eprintln!("\n=== xxxxcross per-scramble bench (6 rotations) ===");
        let mut tot_ms = 0.0;
        let mut tot_nodes = 0u64;
        for (id, scr) in scrambles {
            let alg = string_to_alg(scr);
            GLOBAL_NODES.store(0, Ordering::Relaxed);
            let t = Instant::now();
            let out = solver.get_stats_small(&alg, &rots, 3);
            let ms = t.elapsed().as_secs_f64() * 1e3;
            let nodes = GLOBAL_NODES.load(Ordering::Relaxed);
            let f2l = &out[18..24];
            tot_ms += ms;
            tot_nodes += nodes;
            eprintln!("{}: {:>8.1}ms  nodes={:>12}  f2l={:?}", id, ms, nodes, f2l);
        }
        eprintln!(
            "TOTAL: {:.1}ms  nodes={}  (avg {:.1}ms/scramble)\n",
            tot_ms,
            tot_nodes,
            tot_ms / 5.0
        );
    }

    /// Phase 2 基准:小表 cascade 逐变体(cross/xc/xxc/xxxc/xxxxc)单视角(rot="")
    /// 的墙钟 + 节点数,scramble_5 全 5 条。打印表格,不做断言。
    /// 跑:`cargo test --release -- --ignored --nocapture bench_small_per_stage`
    #[test]
    #[ignore]
    fn bench_small_per_stage() {
        use crate::cross_solver::CrossSolver;
        use crate::executor::GLOBAL_NODES;
        use std::sync::atomic::Ordering;
        use std::time::Instant;

        let _lock = test_env_lock().lock().unwrap_or_else(|e| e.into_inner());
        let dir = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tables");
        std::env::set_var("CUBE_TABLE_DIR", &dir);

        let scrambles: &[(&str, &str)] = &[
            (
                "22001",
                "B2 U' L2 U F2 L2 D2 L2 U F2 L F2 L D U L' D2 F' U2 B",
            ),
            (
                "23001",
                "D2 U L2 B2 R2 F2 R2 U2 R2 D' R' D B2 U B' R B' D B' L'",
            ),
            (
                "24001",
                "L2 D F2 D' B2 L2 R2 U2 F2 D L' U2 R2 B' R F R2 D' U F L' F'",
            ),
            (
                "25001",
                "U' B2 U2 F2 L2 D' F2 L2 B' D2 B' L' F R D L' B2 L2 B2 D' L2 U",
            ),
            (
                "26001",
                "U2 R2 U' F2 D' L2 F2 D L B2 F2 D' L' U2 L R F U2 B' D2 B R2",
            ),
        ];
        const PAIRS: [(usize, usize); 6] = [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)];
        const TRIPS: [(usize, usize, usize); 4] = [(0, 1, 2), (0, 1, 3), (0, 2, 3), (1, 2, 3)];

        let cross_solver = CrossSolver::new(false);
        let solver = XCrossSolver::new(false);

        // (stage, total_ms, total_nodes)
        let mut agg: [(f64, u64); 5] = [(0.0, 0); 5];

        eprintln!("\n=== small cascade per-stage bench (rot=\"\", single rotation) ===");
        eprintln!(
            "{:<7} {:>10} {:>10} {:>10} {:>10} {:>10}",
            "id", "cross", "xc", "xxc", "xxxc", "xxxxc"
        );
        for (id, scr) in scrambles {
            let alg = string_to_alg(scr);
            let st: [VirtState; 4] = std::array::from_fn(|k| {
                solver.get_virt(&alg.iter().map(|m| m.index() as u8).collect::<Vec<_>>(), k)
            });
            let h0: [u32; 4] = std::array::from_fn(|k| solver.slot_h(&st[k]));
            let mut ms = [0.0f64; 5];

            // cross
            let t = Instant::now();
            let _ = cross_solver.get_stats(&alg, &[""]);
            ms[0] = t.elapsed().as_secs_f64() * 1e3;

            // xc: min over 4 single slots
            GLOBAL_NODES.store(0, Ordering::Relaxed);
            let t = Instant::now();
            let mut order = [0usize, 1, 2, 3];
            order.sort_by_key(|&k| h0[k]);
            let mut best = 99u32;
            for &k in &order {
                if h0[k] >= best {
                    break;
                }
                best = best.min(solver.solve_subset(&st, &[k], h0[k], 0, 12));
            }
            let xc = best;
            ms[1] = t.elapsed().as_secs_f64() * 1e3;
            agg[1].1 += GLOBAL_NODES.load(Ordering::Relaxed);

            // xxc: min over 6 pairs
            GLOBAL_NODES.store(0, Ordering::Relaxed);
            let t = Instant::now();
            let mut t2: [(usize, usize, u32); 6] = std::array::from_fn(|i| {
                (PAIRS[i].0, PAIRS[i].1, h0[PAIRS[i].0].max(h0[PAIRS[i].1]))
            });
            t2.sort_by_key(|t| t.2);
            let mut best = 99u32;
            for &(a, b, h) in &t2 {
                if h >= best {
                    break;
                }
                best = best.min(solver.solve_subset(&st, &[a, b], h, xc, 14));
            }
            let xxc = best;
            ms[2] = t.elapsed().as_secs_f64() * 1e3;
            agg[2].1 += GLOBAL_NODES.load(Ordering::Relaxed);

            // xxxc: min over 4 triples
            GLOBAL_NODES.store(0, Ordering::Relaxed);
            let t = Instant::now();
            let mut t3: [(usize, usize, usize, u32); 4] = std::array::from_fn(|i| {
                let (x, y, z) = TRIPS[i];
                (x, y, z, h0[x].max(h0[y]).max(h0[z]))
            });
            t3.sort_by_key(|t| t.3);
            let mut best = 99u32;
            for &(x, y, z, h) in &t3 {
                if h >= best {
                    break;
                }
                best = best.min(solver.solve_subset(&st, &[x, y, z], h, xxc, 16));
            }
            let xxxc = best;
            ms[3] = t.elapsed().as_secs_f64() * 1e3;
            agg[3].1 += GLOBAL_NODES.load(Ordering::Relaxed);

            // xxxxc: all 4
            GLOBAL_NODES.store(0, Ordering::Relaxed);
            let t = Instant::now();
            let h4 = h0[0].max(h0[1]).max(h0[2]).max(h0[3]);
            let _ = solver.solve_subset(&st, &[0, 1, 2, 3], h4, xxxc, 16);
            ms[4] = t.elapsed().as_secs_f64() * 1e3;
            agg[4].1 += GLOBAL_NODES.load(Ordering::Relaxed);

            for i in 0..5 {
                agg[i].0 += ms[i];
            }
            eprintln!(
                "{:<7} {:>9.1}ms {:>9.1}ms {:>9.1}ms {:>9.1}ms {:>9.1}ms",
                id, ms[0], ms[1], ms[2], ms[3], ms[4]
            );
        }
        eprintln!(
            "{:<7} {:>9.1}ms {:>9.1}ms {:>9.1}ms {:>9.1}ms {:>9.1}ms",
            "TOTAL", agg[0].0, agg[1].0, agg[2].0, agg[3].0, agg[4].0
        );
        eprintln!(
            "nodes:  cross={} xc={} xxc={} xxxc={} xxxxc={}",
            agg[0].1, agg[1].1, agg[2].1, agg[3].1, agg[4].1
        );
        eprintln!("(单视角;analyzer 实际 ×6 视角。WASM 预估 ×1.5-3。)\n");
    }
}
