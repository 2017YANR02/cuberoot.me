//! Colour-neutral Yau scoring. Both trackers evaluate the same 96 stickers
//! and the same 24 colour schemes without modifying a candidate state.

use super::{centres::CentreDistances, env_f, finish::read_guide, parse, require};
use crate::projection::{dot, Geometry, Movie, State, V};

#[derive(Default, Clone)]
pub(super) struct Layout {
    edges: [[usize; 4]; 12],
    schemes: [[i32; 6]; 24],
}

pub(super) struct Centres {
    pub(super) colors: [i32; 6],
    pub(super) count: i32,
    pub(super) bars: i32,
    pub(super) opposite: i32,
    pub(super) base: Option<usize>,
}

impl Centres {
    pub(super) fn read(s: &State, primary: i32) -> Self {
        let mut result = Self {
            colors: [-1; 6],
            count: 0,
            bars: 0,
            opposite: 0,
            base: None,
        };
        for (f, q) in s.chunks_exact(16).enumerate() {
            let same = (q[5] == q[6]) as i32
                + (q[9] == q[10]) as i32
                + (q[5] == q[9]) as i32
                + (q[6] == q[10]) as i32;
            result.bars += same;
            if same == 4 {
                let color = q[5] as i32;
                result.colors[f] = color;
                result.count += 1;
                if f >= 3 && result.colors[f - 3] == (color + 3) % 6 {
                    result.opposite += 1;
                }
                if color == primary {
                    result.base = Some(f);
                }
            }
        }
        result
    }

    pub(super) fn has_opposite(&self, f: usize) -> bool {
        self.colors[f] >= 0 && self.colors[(f + 3) % 6] == (self.colors[f] + 3) % 6
    }
}

pub(super) struct Wings {
    pub(super) pairs: i32,
    matching: i32,
    pub(super) lanes: [i32; 6],
    pub(super) side: [i32; 6],
    singles: [i32; 6],
}

impl Layout {
    pub(super) fn new(geo: &Geometry) -> Result<Self, String> {
        let mut layout = Self::default();
        let mut edge = 0;
        for f in 0..6 {
            for g in f + 1..6 {
                if g == f + 3 {
                    continue;
                }
                let mut ids = [0; 4];
                let mut n = 0;
                for i in 0..96 {
                    if i / 16 != f && i / 16 != g {
                        continue;
                    }
                    let outer = geo.layer[i].iter().filter(|&&k| k == 0 || k == 3).count();
                    if outer == 2
                        && dot(geo.norm[f * 16], geo.c[i]) > 1.
                        && dot(geo.norm[g * 16], geo.c[i]) > 1.
                    {
                        require(n < 4, "Invalid 4x4 wing geometry")?;
                        ids[n] = i;
                        n += 1;
                    }
                }
                require(n == 4, "Invalid 4x4 wing geometry")?;
                layout.edges[edge] = ids;
                edge += 1;
            }
        }
        require(edge == 12, "Incomplete 4x4 wing geometry")?;
        for (scheme, rotation) in layout.schemes.iter_mut().zip(&geo.rotations) {
            let state = rotation.apply(&geo.solved);
            *scheme = std::array::from_fn(|f| state[16 * f] as i32);
        }
        Ok(layout)
    }

    #[inline]
    pub(super) fn wings(&self, s: &State, centres: &Centres) -> Wings {
        let mut wings = Wings {
            pairs: 0,
            matching: 0,
            lanes: [0; 6],
            side: [-1; 6],
            singles: [0; 6],
        };
        for &[a, b, c, d] in &self.edges {
            let (f, g) = (a / 16, c / 16);
            let left = centres.colors[f] == s[a] as i32;
            let right = centres.colors[g] == s[c] as i32;
            wings.singles[f] += left as i32 + (centres.colors[f] == s[b] as i32) as i32;
            wings.singles[g] += right as i32 + (centres.colors[g] == s[d] as i32) as i32;
            if s[a] != s[b] || s[c] != s[d] {
                continue;
            }
            wings.pairs += 1;
            wings.lanes[f] += left as i32;
            wings.lanes[g] += right as i32;
            wings.matching += (left && right) as i32;
            if centres.base == Some(f) && left {
                wings.side[g] = s[c] as i32;
            }
            if centres.base == Some(g) && right {
                wings.side[f] = s[a] as i32;
            }
        }
        wings
    }

    // Number of coherent centres, aligned cross edges, and centres in the
    // best scheme with at least the requested number of cross edges.
    pub(super) fn matches(
        &self,
        centres: &Centres,
        wings: &Wings,
        minimum: i32,
    ) -> (i32, i32, i32) {
        let (mut coherent, mut aligned, mut compatible) = (0, 0, 0);
        for scheme in &self.schemes {
            if let Some(base) = centres.base {
                if scheme[base] != centres.colors[base] {
                    continue;
                }
            }
            let (mut hit, mut count) = (0, 0);
            for (f, &color) in scheme.iter().enumerate() {
                hit += (color == centres.colors[f]) as i32;
                count += (color == wings.side[f]) as i32;
            }
            coherent = coherent.max(hit);
            aligned = aligned.max(count);
            if count >= minimum {
                compatible = compatible.max(hit);
            }
        }
        (coherent, aligned, compatible)
    }
}

#[derive(Clone)]
pub(super) struct Plan {
    pub(super) enabled: bool,
    pub(super) guided: bool,
    pub(super) opening_window: bool,
    pub(super) position_weight: f32,
    pub(super) cap: f32,
    pub(super) margin: f32,
    pub(super) scale: f32,
    pub(super) pace: f32,
    pub(super) hidden: f32,
    pub(super) level: f32,
    pub(super) floor: V,
    pub(super) speed: i32,
    pub(super) min_slice: i32,
    pub(super) gated: bool,
    pub(super) any_axis: bool,
    pub(super) triple: f32,
    pub(super) body: f32,
    pub(super) limit: f32,
    pub(super) primary: i32,
    pub(super) gain: f32,
    pub(super) persistence: f32,
    minimum: i32,
    cross_gain: f32,
    wrong: f32,
    strict: i32,
    paired: i32,
    side_bars: bool,
    bar_neighbours: [[usize; 6]; 6],
    layout: Layout,
    distances: Option<CentreDistances>,
}

impl Default for Plan {
    fn default() -> Self {
        Self {
            enabled: false,
            guided: false,
            opening_window: false,
            position_weight: 42.,
            cap: 7.,
            margin: 0.11,
            scale: 0.,
            pace: 3.,
            hidden: 0.,
            level: 0.,
            floor: [0.; 3],
            speed: 0,
            min_slice: 0,
            gated: false,
            any_axis: false,
            triple: 0.32,
            body: 0.,
            limit: 0.23,
            primary: -1,
            gain: 0.,
            persistence: 0.,
            minimum: 0,
            cross_gain: 0.,
            wrong: 0.,
            strict: 0,
            paired: 0,
            side_bars: false,
            bar_neighbours: [[0; 6]; 6],
            layout: Layout::default(),
            distances: None,
        }
    }
}

impl Plan {
    pub(super) fn locked(&self) -> bool {
        self.primary >= 0
    }

    pub(super) fn load_reverse(&mut self) -> Result<(), String> {
        self.position_weight = env_f("WEIGHT", self.position_weight)?;
        self.cap = env_f("CAP", self.cap)?;
        self.margin = env_f("MARGIN", self.margin)?;
        self.scale = env_f("SCALE", self.scale)?;
        self.pace = env_f("PACE", self.pace)?;
        self.wrong = env_f("MISMATCH", self.wrong)?;
        self.hidden = env_f("HIDDEN", self.hidden)?;
        self.guided = self.locked() || self.position_weight > 0.;
        Ok(())
    }

    fn load_forward(&mut self, geo: &Geometry, profile: &str) -> Result<(), String> {
        self.guided = self.locked();
        if profile.is_empty() {
            self.any_axis = true;
            self.gated = true;
            return Ok(());
        }
        self.guided = true;
        self.scale = 0.35;
        let centre_pass = profile == "first-centre" || profile.starts_with("second-centre-");
        if centre_pass
            || matches!(
                profile,
                "pickup" | "cross" | "focused" | "centers" | "lock" | "pll"
            )
        {
            self.position_weight = 29.;
            self.margin = 0.20;
            self.pace = 4.;
        }
        if centre_pass {
            require(
                !self.locked(),
                "Unexpected cross lock before the opposite centre",
            )?;
            self.opening_window = true;
            self.scale = 0.8;
            self.speed = 2;
            self.body = 14.;
            if let Some(color) = profile.strip_prefix("second-centre-") {
                require(color.len() == 1, "Missing first centre colour")?;
                let color = color.parse().map_err(|_| "Invalid centre colour")?;
                self.distances = Some(CentreDistances::new(geo, color)?);
            }
            return Ok(());
        }
        match profile {
            "loose" => {
                self.position_weight = 20.;
                self.margin = 0.15;
                self.pace = 4.;
                self.scale = 0.4;
                self.gated = true;
            }
            "width" | "free" => {}
            "outer" => self.paired = 12,
            "pickup" => self.gated = true,
            "cross" | "focused" => {
                if profile == "cross" {
                    self.gated = true;
                    self.any_axis = true;
                }
                self.wrong = 3.;
                self.hidden = 0.65;
            }
            "centers" => self.hidden = 0.65,
            "lock" | "paired" | "bars" => {
                self.strict = 3;
                self.speed = 2;
                self.triple = 0.9;
                if profile != "paired" {
                    self.scale = 0.65;
                }
                if profile == "bars" {
                    self.triple = 2.;
                    self.body = 7.;
                    self.side_bars = true;
                    // Adjacent centre along the direction orthogonal to the base axis.
                    for (base, row) in self.bar_neighbours.iter_mut().enumerate() {
                        let axis = geo.norm[16 * base];
                        for (f, neighbour) in row.iter_mut().enumerate() {
                            let i = 16 * f + 5;
                            *neighbour = i
                                + if dot(axis, geo.c[i]) * dot(axis, geo.c[i + 1]) > 0. {
                                    1
                                } else {
                                    4
                                };
                        }
                    }
                }
            }
            "level" => {
                require(self.locked(), "Missing primary colour for level tracking")?;
                self.level = 12.;
            }
            "oll" => self.speed = 2,
            "pll" => {
                self.scale = 0.65;
                self.speed = 2;
                self.min_slice = 6;
            }
            _ => return Err("Unknown guided pass".into()),
        }
        Ok(())
    }

    pub(super) fn prepare(
        &mut self,
        geo: &Geometry,
        movie: &mut Movie,
        argv: &[String],
        reverse: bool,
    ) -> Result<(), String> {
        self.enabled = true;
        self.gain = parse(&argv[15])?;
        self.persistence = parse(&argv[16])?;
        self.cross_gain = parse(&argv[17])?;
        self.primary = parse(&argv[19])?;
        self.minimum = parse(&argv[20])?;
        require(
            (-1..6).contains(&self.primary) && (0..=4).contains(&self.minimum),
            "Invalid cross target",
        )?;
        if reverse {
            self.load_reverse()?;
        } else {
            self.load_forward(
                geo,
                if argv[1] == "yau-guided" {
                    &argv[22]
                } else {
                    ""
                },
            )?;
        }
        if self.guided {
            let error = "Invalid tracking coordinates";
            let guide = read_guide(&argv[21], movie.frames.len(), error)?;
            for (f, coords) in movie.frames.iter_mut().zip(guide) {
                require(coords.iter().all(|x| x.is_finite()), error)?;
                [f.dx, f.dy, f.dz] = coords;
            }
        }
        self.layout = Layout::new(geo)?;
        Ok(())
    }

    pub(super) fn validate_centres(&self, state: &State) -> Result<(), String> {
        if self.distances.is_some() {
            CentreDistances::validate(state)?;
        }
        Ok(())
    }

    pub(super) fn assess(&self, s: &State) -> (f32, f32) {
        let centres = Centres::read(s, self.primary);
        if self.locked() && !centres.base.is_some_and(|f| centres.has_opposite(f)) {
            return (0., 1000.);
        }
        let wings = self.layout.wings(s, &centres);
        let (coherent, aligned, compatible) = if centres.count <= 2 && !self.locked() {
            (centres.count, 0, 0)
        } else {
            self.layout.matches(&centres, &wings, self.minimum)
        };
        if let Some(base) = centres.base {
            if aligned < self.strict || wings.pairs < self.paired {
                return (0., 1000.);
            }
            // The cross can briefly break while inserting an edge. Reward
            // solutions keeping the same colour scheme for cross and centres.
            let mut score = 0.34 * (centres.bars - 8) as f32
                + 1.2 * (coherent - 2) as f32
                + 0.12 * (wings.singles[base] - 2 * aligned) as f32
                + 0.82 * wings.pairs as f32
                + self.cross_gain * (aligned - self.minimum) as f32
                + 0.65 * (compatible - 2).max(0) as f32
                + 0.7 * (coherent - 3).max(0) as f32
                + (coherent == 6) as i32 as f32;
            if self.side_bars {
                if centres.count == 6 {
                    if coherent != 6 {
                        return (0., 1000.);
                    }
                } else {
                    if centres.bars != 16 || centres.count != 2 {
                        return (0., 1000.);
                    }
                    let mut tilted = 0;
                    for (f, &color) in centres.colors.iter().enumerate() {
                        if color == -1 && s[16 * f + 5] != s[self.bar_neighbours[base][f]] {
                            tilted += 1;
                        }
                    }
                    if tilted >= 3 {
                        return (0., 1000.);
                    }
                    score -= 1.15 * tilted as f32;
                }
            }
            score -= self.wrong * (wings.lanes[base] - aligned) as f32;
            let protect = if self.minimum == 4 { 0.1 } else { 0.25 };
            return (score, (self.minimum - aligned).max(0) as f32 * protect);
        }

        let mut cross = 0;
        let mut partial = 0f32;
        if centres.opposite > 0 {
            for f in 0..6 {
                if centres.has_opposite(f) {
                    let lanes = wings.lanes[f];
                    cross = cross.max(lanes);
                    partial =
                        partial.max(lanes as f32 + 0.14 * (wings.singles[f] - lanes * 2) as f32);
                }
            }
        }
        let mut result = 0.27 * centres.bars as f32
            + 1.13 * coherent as f32
            + 1.35 * (centres.opposite > 0) as i32 as f32
            + 1.82 * partial
            + 1f32.min(0.09 + 0.075 * coherent as f32) * wings.pairs as f32
            + 0.76 * (coherent - 2).max(0) as f32
            + 0.90 * (wings.pairs - 3).max(0) as f32
            + 0.37 * wings.matching as f32;
        if centres.opposite > 0 {
            result += self.cross_gain * cross as f32;
            if cross >= 3 {
                result += self.cross_gain;
            }
            if coherent >= 3 {
                result += 0.55 * self.cross_gain * (coherent - 2) as f32;
            }
        }
        match &self.distances {
            Some(distances) => distances.score(s, result),
            None => (result, 0.),
        }
    }
}
