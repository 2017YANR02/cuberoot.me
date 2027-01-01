//! Structural prior for tracking backwards from an observed solved state.

use super::{
    env_f, require,
    yau::{Centres, Layout},
};
use crate::projection::{dot, Geometry, State};
use std::collections::HashSet;

#[derive(Clone, Copy)]
pub(super) struct Profile {
    pub(super) opp: i32,
    pub(super) centers: i32,
    pub(super) bars: i32,
    pub(super) pairs: i32,
    pub(super) lanes: i32,
    pub(super) formed: bool,
    pub(super) ready: bool,
    pub(super) cross: i32,
    pub(super) slots: i32,
    pub(super) coherent: i32,
    pub(super) axis: i32,
    pub(super) value: f32,
    pub(super) bias: f32,
}

impl Default for Profile {
    fn default() -> Self {
        Self {
            opp: 0,
            centers: 0,
            bars: 0,
            pairs: 0,
            lanes: 0,
            formed: false,
            ready: false,
            cross: -1,
            slots: 0,
            coherent: 0,
            axis: -1,
            value: 0.,
            bias: 0.,
        }
    }
}

impl Profile {
    fn reduced(&self) -> bool {
        self.formed && self.pairs == 12
    }

    pub(super) fn safe_axis(&self) -> Option<i32> {
        (self.axis >= 0 && !self.ready && self.lanes >= 2 && self.pairs <= 5).then_some(self.axis)
    }
}

#[derive(Clone)]
pub(super) struct Progress {
    layout: Layout,
    sub: [[[usize; 7]; 4]; 6],
    axes: [i32; 6],
    triple: [bool; 82],
    phase: HashSet<u64>,
    primary: i32,
    pub(super) gain: f32,
    pub(super) weight: f32,
    pub(super) cross_weight: f32,
    slot_weight: f32,
    broad: f32,
    structural: f32,
    pub(super) slip: f32,
    pub(super) fall: f32,
    pub(super) sides: f32,
    pub(super) disrupt: f32,
    undo: f32,
}

impl Default for Progress {
    fn default() -> Self {
        Self {
            layout: Layout::default(),
            sub: [[[0; 7]; 4]; 6],
            axes: [-1; 6],
            triple: [false; 82],
            phase: HashSet::new(),
            primary: -1,
            gain: 1.,
            weight: 0.045,
            cross_weight: 1.,
            slot_weight: 0.6,
            broad: 1.1,
            structural: 1.,
            slip: 6.,
            fall: 3.,
            sides: 1.07,
            disrupt: 1.7,
            undo: 0.,
        }
    }
}

fn centre_key(state: &State) -> u64 {
    let mut key = 0;
    for face in state.chunks_exact(16) {
        for j in [5, 6, 9, 10] {
            key = key * 6 + face[j] as u64;
        }
    }
    key
}

impl Progress {
    pub(super) fn from_env() -> Result<Self, String> {
        let mut plan = Self::default();
        plan.gain = env_f("GAIN", plan.gain)?;
        plan.weight = env_f("PERSIST", plan.weight)?;
        plan.cross_weight = env_f("CROSS", plan.cross_weight)?;
        plan.slot_weight = env_f("SLOTS", plan.slot_weight)?;
        plan.broad = env_f("BREAK", plan.broad)?;
        plan.structural = env_f("REDUCED", plan.structural)?;
        plan.slip = env_f("SLIP", plan.slip)?;
        plan.fall = env_f("FALL", plan.fall)?;
        plan.sides = env_f("SIDEWIDE", plan.sides)?;
        plan.disrupt = env_f("SIDEAWAY", plan.disrupt)?;
        plan.undo = env_f("BACKWARDS", plan.undo)?;
        Ok(plan)
    }

    pub(super) fn setup(&mut self, geo: &Geometry, upper: i32) -> Result<(), String> {
        self.primary = (upper + 3) % 6;
        self.layout = Layout::new(geo)?;
        for (triple, action) in self.triple.iter_mut().zip(&geo.moves) {
            *triple = action.width == 3;
        }
        // Each slot contains the three stickers of one corner and both
        // stickers of each of the two wings directly above it.
        for a in 0..6 {
            let base = geo.norm[16 * a];
            self.axes[a] = base.iter().rposition(|&v| v != 0.).map_or(-1, |k| k as i32);
            let mut corner = 0;
            for b in 0..6 {
                if a % 3 == b % 3 {
                    continue;
                }
                for d in b + 1..6 {
                    if d % 3 == a % 3 || d % 3 == b % 3 {
                        continue;
                    }
                    let mut m = 0;
                    for (k, &coord) in geo.c.iter().enumerate() {
                        if dot(geo.norm[b * 16], coord) > 1.
                            && dot(geo.norm[d * 16], coord) > 1.
                            && dot(base, coord) > -0.8
                        {
                            require(m < 7, "Invalid reverse slot geometry")?;
                            self.sub[a][corner][m] = k;
                            m += 1;
                        }
                    }
                    require(m == 7, "Invalid reverse slot geometry")?;
                    corner += 1;
                }
            }
            require(corner == 4, "Invalid reverse corner geometry")?;
        }

        // A single inner turn can displace side centres during pairing.
        self.phase.clear();
        for rotation in &geo.rotations {
            let q = rotation.apply(&geo.solved);
            self.phase.insert(centre_key(&q));
            for turn in &geo.moves {
                if turn.inner && turn.width == 1 {
                    self.phase.insert(centre_key(&turn.apply(&q)));
                }
            }
        }
        eprintln!(
            "prepared {} centre patterns, base colour {}",
            self.phase.len(),
            self.primary
        );
        Ok(())
    }

    pub(super) fn assess(&self, s: &State) -> Profile {
        let centres = Centres::read(s, self.primary);
        let wings = self.layout.wings(s, &centres);
        let mut p = Profile {
            opp: centres.opposite,
            centers: centres.count,
            bars: centres.bars,
            pairs: wings.pairs,
            lanes: centres.base.map_or(0, |base| wings.lanes[base]),
            ..Profile::default()
        };
        if let Some(base) = centres.base.filter(|&f| centres.has_opposite(f)) {
            p.axis = self.axes[base];
            let (coherent, cross, _) = self.layout.matches(&centres, &wings, 0);
            p.coherent = coherent;
            p.cross = cross;
            if p.centers == 6 && coherent == 6 {
                p.formed = true;
                p.ready = true;
                p.cross = (0..6)
                    .filter(|&k| wings.side[k] == centres.colors[k])
                    .count() as i32;
                if p.pairs == 12 {
                    for slot in &self.sub[base] {
                        p.slots +=
                            slot.iter().all(|&k| s[k] as i32 == centres.colors[k / 16]) as i32;
                    }
                }
            } else if p.opp > 0 && p.bars >= 16 {
                p.ready = self.phase.contains(&centre_key(s));
            }
        }
        let reduced = p.reduced() as i32 as f32;
        let bars = 0.14 * p.bars as f32 + 0.05 * p.centers as f32 + 0.2 * p.coherent as f32;
        let structure = bars
            + 0.65 * (p.opp > 0) as i32 as f32
            + 0.28 * p.pairs as f32
            + 0.55 * p.ready as i32 as f32
            + 0.5 * p.formed as i32 as f32;
        let cross = p.cross.max(0) as f32
            + 0.7 * (p.cross >= 3) as i32 as f32
            + 0.45 * (p.cross == 4) as i32 as f32;
        p.value = self.structural * (structure + 1.1 * reduced)
            + self.cross_weight * cross
            + self.slot_weight * p.slots as f32;
        p.bias = self.weight
            * (self.structural * (0.27 * structure + reduced)
                + self.cross_weight * (cross + 0.3 * p.lanes as f32)
                + self.slot_weight * 0.5 * p.slots as f32);
        p
    }

    pub(super) fn transition(&self, a: &Profile, b: &Profile, k: usize) -> f32 {
        let mut boost = self.gain * (b.value - a.value) + b.bias;
        if k == 0 {
            return boost;
        }
        if a.reduced() && !b.reduced() {
            boost -= self.broad;
        }
        if a.ready && !b.ready {
            boost -= self.broad;
        }
        if a.cross >= 3 && b.cross < 2 {
            boost -= 0.75 * self.broad;
        }
        if self.triple[k] {
            boost -= 0.6;
        }
        if a.safe_axis().is_some() {
            if a.lanes >= 3 && b.lanes < 3 {
                boost -= self.slip * if a.centers >= 3 { 1. } else { 0.35 };
            }
            if b.axis < 0 {
                boost -= self.fall;
            }
            if a.lanes == 3 && b.lanes > 3 {
                boost -= self.undo;
            }
        }
        boost
    }
}
