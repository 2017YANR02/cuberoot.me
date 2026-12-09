//! Inclusive n+½ XCross. Each selected full slot contributes its own corner and
//! edge. One further, distinct slot needs either piece solved (possibly both).
use super::*;
use std::sync::OnceLock;

#[derive(Clone, Copy)]
struct Slot {
    cross: usize, // mt_edge4 uses a stride of 24
    corner: usize,
    edge: usize,
}

struct Projections {
    corner: Vec<u8>,
    edge: Vec<u8>,
}

impl Projections {
    fn from_xcross(table: &PackedPruneTable) -> Self {
        let size = state_space::CROSS * 24;
        let mut corner = vec![15; size];
        let mut edge = vec![15; size];
        // Forget one labelled piece by minimizing over its possible coordinates.
        // Unreachable combinations carry nibble 15 and cannot lower this minimum.
        for cross in (0..size).step_by(24) {
            for c in 0..24 {
                for e in 0..24 {
                    let d = table.get(((cross + c) * 24 + e) as u64);
                    corner[cross + c] = corner[cross + c].min(d);
                    edge[cross + e] = edge[cross + e].min(d);
                }
            }
        }
        Self { corner, edge }
    }
}

#[derive(Clone, Copy, Default)]
pub struct HalfFilter {
    pub fixed: u8,
    pub target: Option<usize>,
    pub piece: u8, // 0: either, 1: corner, 2: edge
}

impl HalfFilter {
    pub fn valid(self, full: usize) -> bool {
        self.fixed < 16 && self.fixed.count_ones() as usize <= full && self.piece <= 2
            && self.target.is_none_or(|slot| slot < 4 && self.fixed & (1 << slot) == 0)
    }
}

struct Search<'a> {
    filter: HalfFilter,
    solver: &'a XCrossSolver,
    projected: &'a Projections,
    full: usize,
}

impl Search<'_> {
    // Full-slot candidates form a subset of half-slot candidates. Having n of
    // the former and n+1 of the latter permits a distinct extra slot. At depth
    // zero this is exactly the goal; at greater depths it is an admissible test.
    fn possible(&self, slots: &[Slot; 4], depth: u8) -> bool {
        if self.filter.fixed != 0 || self.filter.target.is_some() || self.filter.piece != 0 {
            let mut pairs = 0u8;
            let mut extra = 0u8;
            for (i, slot) in slots.iter().enumerate() {
                let bit = 1 << i;
                let corner = self.projected.corner[slot.cross + slot.corner] <= depth;
                let edge = self.projected.edge[slot.cross + slot.edge] <= depth;
                if corner && edge && self.solver.pt_cross_c4e0
                    .get(((slot.cross + slot.corner) * 24 + slot.edge) as u64) <= depth {
                    pairs |= bit;
                }
                if self.filter.target.is_none_or(|t| t == i)
                    && ((self.filter.piece != 2 && corner) || (self.filter.piece != 1 && edge)) {
                    extra |= bit;
                }
            }
            extra &= !self.filter.fixed;
            let count = pairs.count_ones() as usize;
            return pairs & self.filter.fixed == self.filter.fixed && count >= self.full
                && extra != 0 && (count > self.full || extra & !pairs != 0);
        }
        let mut halves = 0;
        let mut pairs = 0;
        for s in slots {
            if self.projected.corner[s.cross + s.corner].min(self.projected.edge[s.cross + s.edge])
                <= depth
            {
                halves += 1;
                if pairs < self.full
                    && self
                        .solver
                        .pt_cross_c4e0
                        .get(((s.cross + s.corner) * 24 + s.edge) as u64)
                        <= depth
                {
                    pairs += 1;
                }
                if pairs == self.full && halves > self.full {
                    return true;
                }
            }
        }
        false
    }

    fn visit<P: Copy>(
        &self,
        slots: &[Slot; 4],
        depth: u8,
        prev: usize,
        path: &mut Vec<u8>,
        emit: &mut impl FnMut(&[u8]) -> bool,
        pruning: P,
        advance: &impl Fn(P, u8, u8) -> Option<P>,
    ) -> bool {
        if !self.possible(slots, depth) {
            return false;
        }
        if depth == 0 {
            return emit(path);
        }
        // Longer enumerated paths must first attain the goal on their final move.
        if self.possible(slots, 0) {
            return false;
        }
        let (moves, counts) = valid_moves();
        for &mv in &moves[prev][..counts[prev] as usize] {
            let Some(next_pruning) = advance(pruning, mv, depth) else { continue };
            let next = std::array::from_fn(|k| {
                let s = slots[k];
                let m = conj_moves_flat()[mv as usize][k] as usize;
                Slot {
                    cross: self.solver.mt_edge4.as_u32()[s.cross + m] as usize,
                    corner: self.solver.mt_corn.as_u32()[s.corner * 18 + m] as usize,
                    edge: self.solver.mt_edge.as_u32()[s.edge * 18 + m] as usize,
                }
            });
            path.push(mv);
            let done = self.visit(&next, depth - 1, mv as usize, path, emit, next_pruning, advance);
            path.pop();
            if done {
                return true;
            }
        }
        false
    }
}

#[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
mod native;

impl XCrossSolver {
    fn half_projections(&self) -> &'static Projections {
        static PROJECTIONS: OnceLock<Projections> = OnceLock::new();
        PROJECTIONS.get_or_init(|| Projections::from_xcross(&self.pt_cross_c4e0))
    }
    pub fn half_solutions(
        &self,
        alg: &[Move],
        rot: &str,
        full: usize,
        extra: u32,
        cap: usize,
        emit: impl FnMut(&[u8]),
    ) -> u32 {
        self.half_solutions_filtered(alg, rot, full, extra, cap, HalfFilter::default(), emit)
    }

    pub fn half_solutions_filtered(
        &self, alg: &[Move], rot: &str, full: usize, extra: u32, cap: usize,
        filter: HalfFilter, mut emit: impl FnMut(&[u8]),
    ) -> u32 {
        assert!(full < 4 && cap > 0);
        if !filter.valid(full) { return u32::MAX; }
        let search = Search {
            solver: self,
            filter,
            full,
            projected: self.half_projections(),
        };
        let mut moves: Vec<u8> = alg.iter().map(|m| m.index() as u8).collect();
        alg_rotation(&mut moves, rot);
        let slots = std::array::from_fn(|k| {
            let s = self.virt_state(&moves, k, false);
            Slot {
                cross: s.im as usize,
                corner: s.ic as usize,
                edge: s.ie as usize,
            }
        });
        let mut best = None;
        let mut count = 0;
        let mut path = Vec::new();
        // Every legal state including the full cube has an HTM solution within 20.
        for depth in 0..=20 + extra.min(6) as u8 {
            if best.is_some_and(|d| u32::from(depth) > d + extra.min(6)) {
                break;
            }
            let capped = search.visit(&slots, depth, 18, &mut path, &mut |moves| {
                best.get_or_insert(depth as u32);
                emit(moves);
                count += 1;
                count >= cap
            }, (), &|(), _, _| Some(()));
            if capped {
                break;
            }
        }
        best.expect("any legal cube reaches the half-XCross goal within 20 HTM")
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cube_common::{string_to_alg, State};

    // Full cubie permutation/orientation model, independent of all solver tables.
    fn done(s: &State, full: usize) -> bool {
        if s.edges[8..] != State::SOLVED.edges[8..] {
            return false;
        }
        let mut pairs = 0;
        let mut occupied = 0;
        for slot in 0..4 {
            let c = s.corners[4 + slot] == State::SOLVED.corners[4 + slot];
            let e = s.edges[slot] == State::SOLVED.edges[slot];
            pairs += (c && e) as usize;
            occupied += (c || e) as usize;
        }
        pairs >= full && occupied > full
    }

    fn brute(s: &State, full: usize, depth: usize) -> bool {
        done(s, full)
            || (depth > 0
                && (0..18).any(|m| brute(&s.applied(Move::from_index(m)), full, depth - 1)))
    }

    #[test]
    #[ignore = "requires the precomputed XCross tables"]
    fn half_matches_cubie_search() {
        let solver = XCrossSolver::new(false);
        for text in ["", "R U R'", "F R U B", "R U2 F' L", "L' B2 R F2"] {
            let alg = string_to_alg(text);
            let s = alg.iter().fold(State::SOLVED, |s, &m| s.applied(m));
            for full in 0..4 {
                let exact = (0..=alg.len()).find(|&d| brute(&s, full, d)).unwrap();
                let len = solver.half_solutions(&alg, "", full, 1, 5, |path| {
                    let end = path
                        .iter()
                        .fold(s, |s, &m| s.applied(Move::from_index(m as usize)));
                    assert!(done(&end, full), "{text} {full}.5");
                    assert!((exact..=exact + 1).contains(&path.len()));
                });
                assert_eq!(len as usize, exact, "{text} {full}.5");
            }
        }
    }

    // Exercise the native pair-coordinate search within the light-table budget.
    // Project a six-edge coordinate to its labelled E0 and keep both corners.
    // The resulting exact BFS lower bounds use the production move conventions
    // and ranking stride, with only 24 * 504 entries instead of billions.
    #[cfg(all(not(target_arch = "wasm32"), feature = "stage-joint-table"))]
    #[test]
    #[ignore = "requires the small precomputed XCross tables"]
    fn native_pair_search_matches_cubies_with_compact_tables() {
        use crate::prune_tables::{get_prune_nibble, set_prune_nibble, PtStorage};
        use std::collections::VecDeque;
        let mut solver = XCrossSolver::new(false);
        let corners = move_tables::instance().ensure_corn2();
        let stride = state_space::CORNER2;
        let make_pair = |root: u32| {
            let mut data = vec![0xff; 24 * stride / 2];
            set_prune_nibble(&mut data, u64::from(root), 0);
            let mut pending = VecDeque::from([(0usize, root as usize)]);
            while let Some((edge, corner)) = pending.pop_front() {
                let depth = get_prune_nibble(&data, (edge * stride + corner) as u64);
                for mv in 0..18 {
                    let e = solver.mt_edge.as_u32()[edge * 18 + mv] as usize;
                    let c = corners.as_u32()[corner * 18 + mv] as usize;
                    let index = (e * stride + c) as u64;
                    if get_prune_nibble(&data, index) == 15 {
                        set_prune_nibble(&mut data, index, depth + 1);
                        pending.push_back((e, c));
                    }
                }
            }
            Arc::new(PackedPruneTable { data: PtStorage::Owned(data), entry_count: (24 * stride) as u64 })
        };
        solver.pt_cross_c4c5e0e1 = Some(make_pair(solver.idx_solved_c2_nb));
        solver.pt_cross_c4c6e0e2 = Some(make_pair(solver.idx_solved_c2_dg));
        solver.mt_edge6 = Some(solver.mt_edge.clone());
        solver.mt_corn2 = Some(corners);
        solver.idx_solved_e6_nb = 0;
        solver.idx_solved_e6_dg = 0;
        for text in ["", "R U R'", "F R U B", "R U2 F' L", "L' B2 R F2"] {
            let alg = string_to_alg(text);
            for rot in crate::block222_solver::ROTS6 {
                let mut rotated: Vec<_> = alg.iter().map(|m| m.index() as u8).collect();
                alg_rotation(&mut rotated, rot);
                let state = rotated.iter().fold(State::SOLVED, |s, &m| s.applied(Move::from_index(m as usize)));
                for full in 2..=3 {
                    let exact = (0..=alg.len()).find(|&d| brute(&state, full, d)).unwrap();
                    assert_eq!(solver.half_stats_distance(&alg, rot, full), exact as u32, "{text} {rot} {full}");
                }
            }
        }
    }

    // Enumerate the complete slot *sets* and a separate extra slot on a real cube.
    // Compare identity and orientation for each cubie, irrespective of search projections.
    fn constrained_goal(s: &State, full: usize, filter: HalfFilter) -> bool {
        if s.edges[8..] != State::SOLVED.edges[8..] {
            return false;
        }
        let corner = |slot: usize| s.corners[4 + slot] == State::SOLVED.corners[4 + slot];
        let edge = |slot: usize| s.edges[slot] == State::SOLVED.edges[slot];
        (0u8..16).any(|pairs| {
            pairs.count_ones() as usize == full
                && pairs & filter.fixed == filter.fixed
                && (0..4).all(|i| pairs & (1 << i) == 0 || corner(i) && edge(i))
                && (0..4).any(|i| {
                    pairs & (1 << i) == 0
                        && filter.target.is_none_or(|target| target == i)
                        && match filter.piece {
                            0 => corner(i) || edge(i),
                            1 => corner(i),
                            2 => edge(i),
                            _ => false,
                        }
                })
        })
    }

    fn has_shorter_solution(s: &State, full: usize, filter: HalfFilter, depth: usize) -> bool {
        constrained_goal(s, full, filter)
            || (depth > 0
                && (0..18).any(|m| {
                    has_shorter_solution(&s.applied(Move::from_index(m)), full, filter, depth - 1)
                }))
    }

    #[test]
    #[ignore = "requires the precomputed XCross tables"]
    fn constrained_half_matches_cubies() {
        let solver = XCrossSolver::new(false);
        // Physical order is BL, BR, FR, FL. The last two setups leave three full
        // slots and only the FR corner or only the FR edge solved.
        let cases = [
            ("L U L'", "", "L U L'", 0, 0b0000, Some(0), 1),
            ("R' U R", "", "R' U R", 1, 0b0001, Some(1), 2),
            ("R U R'", "", "R U R'", 2, 0b0001, Some(2), 0),
            ("L' U L", "", "L' U L", 3, 0b0000, Some(3), 1),
            ("R U R'", "", "R U R'", 2, 0b0100, None, 2),
            ("R U R'", "z2", "L D L'", 2, 0b0011, Some(3), 1),
            (
                "R U R' U' F' U' F",
                "",
                "R U R' U' F' U' F",
                3,
                0,
                Some(2),
                1,
            ),
            ("R U R' U2 R U R'", "", "R U R' U2 R U R'", 3, 0, Some(2), 2),
        ];
        for (scramble, rot, oriented, full, fixed, target, kind) in cases {
            let filter = HalfFilter {
                fixed,
                target,
                piece: kind,
            };
            let start = string_to_alg(oriented)
                .into_iter()
                .fold(State::SOLVED, |s, m| s.applied(m));
            let alg = string_to_alg(scramble);
            let mut lengths = Vec::new();
            let best = solver.half_solutions_filtered(&alg, rot, full, 1, 6, filter, |path| {
                let end = path
                    .iter()
                    .fold(start, |s, &m| s.applied(Move::from_index(m as usize)));
                assert!(
                    constrained_goal(&end, full, filter),
                    "{scramble} {rot} {target:?}/{kind}"
                );
                lengths.push(path.len());
            }) as usize;
            assert_eq!(lengths.first(), Some(&best), "{scramble} {rot}");
            assert!(lengths.iter().all(|&len| (best..=best + 1).contains(&len)));
            if best > 0 {
                assert!(
                    best <= 3,
                    "short filtered fixture unexpectedly needs {best} moves"
                );
                assert!(!has_shorter_solution(&start, full, filter, best - 1));
            }
        }

        // Swapping corner/edge in exactly the same slot must change zero into a
        // positive distance. An unrestricted search could still return zero here.
        for (scramble, absent) in [("R U R' U' F' U' F", 2), ("R U R' U2 R U R'", 1)] {
            let filter = HalfFilter {
                fixed: 0,
                target: Some(2),
                piece: absent,
            };
            let alg = string_to_alg(scramble);
            let start = alg.iter().fold(State::SOLVED, |s, &m| s.applied(m));
            let best = solver.half_solutions_filtered(&alg, "", 3, 0, 1, filter, |path| {
                let end = path
                    .iter()
                    .fold(start, |s, &m| s.applied(Move::from_index(m as usize)));
                assert!(constrained_goal(&end, 3, filter));
            });
            assert!(best > 0);
        }
    }
}
