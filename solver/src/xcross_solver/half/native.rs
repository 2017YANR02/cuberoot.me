use super::*;
use crate::stage_joint_table::JointCoordinates;

fn deep_triple_root(coords: &JointCoordinates, mask: u8, moves: &[u8]) -> (usize, JointState) {
    // Rotate the missing slot out of DeepSeven's canonical three-slot goal.
    let missing = (0..4).find(|k| mask & (1 << k) == 0).unwrap();
    let view = (missing + 1) % 4;
    let rotated: Vec<_> = moves
        .iter()
        .map(|&m| conj_moves_flat()[m as usize][view])
        .collect();
    (view, coords.root(&rotated))
}

// Only the offline analyzer pins a complete-slot combination and carries its
// standard PDB coordinates down the search. Interactive filters use the small path.
impl XCrossSolver {
    pub fn half_stats_distance(&self, alg: &[Move], rot: &str, full: usize) -> u32 {
        assert!(full < 4);
        let Some(neighbor) = self.pt_cross_c4c5e0e1.as_deref().filter(|_| full >= 2) else {
            return self.half_solutions(alg, rot, full, 0, 1, |_| {});
        };
        let mut moves: Vec<_> = alg.iter().map(|m| m.index() as u8).collect();
        alg_rotation(&mut moves, rot);
        let views = std::array::from_fn(|k| self.get_virt(&moves, k));
        let slots = views.map(|s| Slot {
            cross: s.im as usize,
            corner: s.ic as usize,
            edge: s.ie as usize,
        });
        let projected = self.half_projections();
        let mut goals = Vec::with_capacity(6);
        for mask in 1u8..16 {
            if mask.count_ones() as usize != full {
                continue;
            }
            let selected: Vec<_> = (0..4).filter(|k| mask & (1 << k) != 0).collect();
            let mut pairs = Vec::with_capacity(3);
            let mut coords = [(0, 0); 3];
            let mut lower = 0;
            for (i, &a) in selected.iter().enumerate() {
                for &b in &selected[i + 1..] {
                    let (edge, corner, view, table) =
                        self.pair_huge(&views, a, b, neighbor, self.pt_cross_c4c6e0e2.as_deref());
                    lower = lower.max(self.exact_pair_distance(edge, corner, table));
                    // With Deep replacing the diagonal table, retain its exact
                    // root bound. The single-slot tests still cover it below root.
                    if let Some(table) = table {
                        coords[pairs.len()] = (edge, corner);
                        pairs.push((view, table));
                    }
                }
            }
            let joint = self.stage_deep.as_ref().filter(|_| full == 3).map(|pdb| {
                let (view, state) = deep_triple_root(&pdb.graph.coordinates, mask, &moves);
                (pdb, view, state)
            });
            if let Some((pdb, _, state)) = joint {
                lower = lower.max(pdb.bound(state));
            }
            goals.push((mask, lower, pairs, coords, joint));
        }
        goals.sort_by_key(|g| g.1);
        let mut path = Vec::new();
        for depth in goals[0].1..=20 {
            for &(mask, lower, ref pairs, coords, joint) in &goals {
                if lower > depth {
                    break;
                }
                let search = Search {
                    filter: HalfFilter {
                        fixed: mask,
                        ..HalfFilter::default()
                    },
                    solver: self,
                    projected,
                    full,
                };
                let advance = |(mut next, mut next_joint): ([(u32, u32); 3], JointState),
                               mv: u8,
                               remaining: u8| {
                    for (i, &(view, table)) in pairs.iter().enumerate() {
                        let (edge, corner) = next[i];
                        let (pruned, e, c) = self.huge_check(
                            view,
                            Some(table),
                            edge,
                            corner,
                            mv as usize,
                            u32::from(remaining),
                        );
                        if pruned {
                            return None;
                        }
                        next[i] = (e, c);
                    }
                    if let Some((pdb, view, _)) = joint {
                        next_joint = pdb
                            .graph
                            .step(next_joint, conj_moves_flat()[mv as usize][view] as usize);
                        if pdb.bound(next_joint) >= u32::from(remaining) {
                            return None;
                        }
                    }
                    Some((next, next_joint))
                };
                let initial_joint = joint.map(|(_, _, state)| state).unwrap_or_default();
                if search.visit(
                    &slots,
                    depth as u8,
                    18,
                    &mut path,
                    &mut |_| true,
                    (coords, initial_joint),
                    &advance,
                ) {
                    return depth;
                }
            }
        }
        unreachable!("every legal cube has a half-slot solution within 20 HTM")
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::cube_common::{string_to_alg, State};

    #[test]
    fn deep_goal_is_solved_for_every_completed_slot_triple() {
        let coords = JointCoordinates::new(JointKind::DeepSeven);
        let solved = coords.root(&[]);
        let mut covered_missing = 0u8;
        for text in ["R U R'", "R' U R", "L U L'", "L' U L"] {
            let alg = string_to_alg(text);
            let cube = alg.iter().fold(State::SOLVED, |s, &m| s.applied(m));
            assert_eq!(cube.edges[8..], State::SOLVED.edges[8..]);
            let mut full = 0u8;
            for i in 0..4 {
                if cube.edges[i] == State::SOLVED.edges[i]
                    && cube.corners[4 + i] == State::SOLVED.corners[4 + i]
                {
                    full |= 1 << i;
                }
            }
            assert_eq!(full.count_ones(), 3);
            covered_missing |= 15 ^ full;
            let moves: Vec<_> = alg.iter().map(|m| m.index() as u8).collect();
            assert_eq!(deep_triple_root(&coords, full, &moves).1, solved);
        }
        assert_eq!(covered_missing, 15);
    }
}
