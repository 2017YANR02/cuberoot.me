//! Distances for the C(24,4) placements of a single centre colour.
//! Only the second-centre pass needs this table. It contains no move paths.

use crate::projection::{Geometry, State};

const COUNT: usize = 10_626;
const CHOOSE: [[usize; 5]; 25] = {
    let mut choose = [[0; 5]; 25];
    let mut a = 0;
    while a <= 24 {
        choose[a][0] = 1;
        if a > 0 {
            let mut b = 1;
            while b <= 4 {
                choose[a][b] = choose[a - 1][b - 1] + choose[a - 1][b];
                b += 1;
            }
        }
        a += 1;
    }
    assert!(choose[24][4] == COUNT);
    choose
};

fn rank(mut mask: u32) -> usize {
    let mut n = 1;
    let mut value = 0;
    while mask != 0 {
        value += CHOOSE[mask.trailing_zeros() as usize][n];
        n += 1;
        mask &= mask - 1;
    }
    value
}

// Clockwise on each 2x2 centre, so adjacent stickers form a bar.
fn slot(j: usize) -> usize {
    16 * (j / 4) + [5, 6, 10, 9][j % 4]
}

#[derive(Clone)]
pub(super) struct CentreDistances {
    fixed: usize,
    distance: [Vec<u8>; 6],
}

impl CentreDistances {
    // Every move is checked to permute the centre slots at setup, so this
    // invariant only needs to be established once on the starting state.
    pub(super) fn validate(s: &State) -> Result<(), String> {
        let mut counts = [0; 6];
        for j in 0..24 {
            counts[s[slot(j)] as usize] += 1;
        }
        if counts != [4; 6] {
            return Err("Expected four centres per colour".into());
        }
        Ok(())
    }

    pub(super) fn new(geo: &Geometry, fixed: usize) -> Result<Self, String> {
        if fixed >= 6 {
            return Err("Invalid centre colour".into());
        }
        let mut index = [usize::MAX; 96];
        for j in 0..24 {
            index[slot(j)] = j;
        }
        // Project each of the 81 non-identity turns once before enumerating
        // placements. The geometry includes the inverse of each turn.
        let mut turns = [[0u32; 24]; 81];
        for (turn, action) in turns.iter_mut().zip(&geo.moves[1..]) {
            for (k, target) in turn.iter_mut().enumerate() {
                let pos = index[action.to[slot(k)] as usize];
                if pos >= 24 {
                    return Err("Move does not preserve centres".into());
                }
                *target = 1 << pos;
            }
        }
        let mut edges = vec![[0u16; 81]; COUNT];
        let mut mask = 15u32;
        while mask < 1 << 24 {
            let id = rank(mask);
            if id >= COUNT {
                return Err("Bad four-centre rank".into());
            }
            for (edge, turn) in edges[id].iter_mut().zip(&turns) {
                let mut bits = mask;
                let mut target = 0;
                while bits != 0 {
                    target |= turn[bits.trailing_zeros() as usize];
                    bits &= bits - 1;
                }
                *edge = rank(target) as u16;
            }
            let low = mask & mask.wrapping_neg();
            let sum = mask + low;
            mask = (((sum ^ mask) >> 2) / low) | sum;
        }

        let mut distance = std::array::from_fn(|_| vec![u8::MAX; COUNT]);
        let mut queue = Vec::with_capacity(COUNT);
        for (f, dist) in distance.iter_mut().enumerate() {
            let goal = rank(15 << (f * 4));
            queue.clear();
            queue.push(goal);
            dist[goal] = 0;
            let mut i = 0;
            while i < queue.len() {
                let current = queue[i];
                for &step in &edges[current] {
                    let step = step as usize;
                    if dist[step] == u8::MAX {
                        dist[step] = dist[current] + 1;
                        queue.push(step);
                    }
                }
                i += 1;
            }
            if queue.len() != COUNT || dist[goal] != 0 {
                return Err("Incomplete centre projection".into());
            }
            for (i, neighbours) in edges.iter().enumerate() {
                if neighbours
                    .iter()
                    .any(|&j| dist[i].abs_diff(dist[j as usize]) > 1)
                {
                    return Err("Invalid centre distance gradient".into());
                }
            }
        }
        Ok(Self { fixed, distance })
    }

    // Keep the first centre intact or in two bars while evaluating its opposite.
    pub(super) fn score(&self, s: &State, base: f32) -> (f32, f32) {
        let mut masks = [0u32; 6];
        let second = (self.fixed + 3) % 6;
        let mut full = None;
        let (mut bars, mut pairs) = (0, 0);
        let mut singles = [0; 6];
        let mut runs = [0; 6];
        for f in 0..6 {
            let mut num = 0;
            for z in 0..4 {
                let i = 4 * f + z;
                let a = s[slot(i)] as usize;
                let b = s[slot(4 * f + (z + 1) % 4)] as usize;
                masks[a] |= 1 << i;
                if a == self.fixed {
                    num += 1;
                    bars += (b == self.fixed) as i32;
                } else if a == second {
                    singles[f] += 1;
                    runs[f] += (b == second) as i32;
                    pairs += (b == second) as i32;
                }
            }
            if num == 4 {
                full = Some(f);
            }
        }
        if full.is_none() && bars != 2 {
            return (0., 1000.);
        }
        debug_assert!(masks.iter().all(|mask| mask.count_ones() == 4));
        let pos = masks.map(rank);
        let mut best = 1e4f32;
        for colour in 0..3 {
            for f in 0..6 {
                let a = self.distance[f][pos[colour]] as f32;
                let b = self.distance[(f + 3) % 6][pos[colour + 3]] as f32;
                best = best.min(0.45 * a.max(b) + 0.95 * a.min(b) + 0.35 * (a + b));
            }
        }
        let mut progress = -100f32;
        for f in 0..6 {
            if full.is_some() && full != Some(f) {
                continue;
            }
            let target = (f + 3) % 6;
            let a = self.distance[f][pos[self.fixed]];
            let b = self.distance[target][pos[second]];
            if a > 2 {
                continue;
            }
            let step =
                0.27 * singles[target] as f32 + 0.35 * runs[target] as f32 + 0.42 * pairs as f32
                    - 0.94 * b as f32
                    - 0.74 * a as f32;
            progress = progress.max(step);
        }
        if progress < -90. {
            return (0., 1000.);
        }
        (
            base + 0.15 * (8. - best) + 1.4 * progress,
            if full.is_none() { 0.11 } else { 0. },
        )
    }
}
