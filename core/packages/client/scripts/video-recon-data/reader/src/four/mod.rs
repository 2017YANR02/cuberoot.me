//! Sparse 4×4 video reconstruction. Both commands use the same observations,
//! beam transitions and backtracking. A command may traverse frames either way.
mod advice;
mod branch;
mod centres;
mod cli;
mod drop;
mod finish;
mod last;
mod lattice;
mod layers;
mod look;
mod order;
mod output;
mod phase;
mod pickup_fit;
mod planner;
mod rerank;
mod reverse_plan;
mod shape;
mod yau;

use crate::projection::{
    fmt_precision as num, number as next, Field, Geometry, Movie, Pattern, Pose, Profile, Read,
    State,
};
use advice::{Advice, Opening, Prior};
use order::{order_by, partial_sort};
use std::{env, process::ExitCode, str::FromStr};

/// Execute one job. Owned state prevents one pass from modifying another's
/// algorithm catalogue, camera guide or search priors.
pub fn run(reverse: bool) -> ExitCode {
    match cli::execute(&env::args().collect::<Vec<_>>(), reverse) {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            eprintln!("{message}");
            ExitCode::FAILURE
        }
    }
}

fn require(ok: bool, error: &str) -> Result<(), String> {
    if ok {
        Ok(())
    } else {
        Err(error.into())
    }
}

fn parse<T: FromStr>(value: &str) -> Result<T, String> {
    value
        .trim()
        .parse()
        .map_err(|_| format!("Invalid argument: {value}"))
}

fn env_f(name: &str, default: f32) -> Result<f32, String> {
    match env::var(name) {
        Ok(s) => parse(&s),
        Err(env::VarError::NotPresent) => Ok(default),
        Err(_) => Err(format!("Invalid {name}")),
    }
}

// Applied only after restarting at a fully paired, monochrome-centre state.
#[derive(Default, Clone, Copy)]
struct Reduction {
    triple: f32,
    repeat: f32,
    position: f32,
}

struct Context {
    g: Geometry,
    profile: Profile,
    // Selection of the reverse reader. Settings::rev controls frame order.
    reverse: bool,
    lattice: lattice::Lattice,
    plan: yau::Plan,
    progress: reverse_plan::Progress,
    reduction: Reduction,
    opening: Opening,
    pll: bool,
    is_oll: bool,
    rate: f32,
    lattice_slow: f32,
    disrupt: f32,
    early_drop: f32,
    grace: f32,
    pace_factor: f32,
}

impl Context {
    fn new(g: Geometry, profile: Profile, reverse: bool) -> Result<Self, String> {
        let option = |name, default| {
            if reverse {
                env_f(name, default)
            } else {
                Ok(default)
            }
        };
        Ok(Self {
            g,
            profile,
            reverse,
            lattice: lattice::Lattice::default(),
            plan: yau::Plan::default(),
            progress: if reverse {
                reverse_plan::Progress::from_env()?
            } else {
                reverse_plan::Progress::default()
            },
            reduction: Reduction::default(),
            opening: Opening::default(),
            pll: false,
            is_oll: false,
            rate: option("RATE", 1.)?,
            lattice_slow: option("SLOW", 1.)?,
            disrupt: option("DISRUPT", 2.5)?,
            early_drop: option("EARLY", 0.015)?,
            grace: option("EARLYDELAY", 5.)?,
            pace_factor: option("PACEFACTOR", 0.64)?,
        })
    }
}

#[derive(Clone, Copy)]
struct Settings {
    beam: usize,
    limit: i32,
    rev: bool,
    camera: usize,
    only: i32,
    inner_cost: f32,
    wide_cost: f32,
    force_outer: i32,
    clock: i32,
    narrow: i32,
    reorient: bool,
    pickup: bool,
    fixed: f32,
    base: f32,
    angle: f32,
    rapid: f32,
    tempo: f32,
}

impl Settings {
    fn frames(&self, anchor: i32, len: usize) -> impl Iterator<Item = i32> {
        let direction = if self.rev { -1 } else { 1 };
        (0..self.limit)
            .map(move |offset| anchor + direction * offset)
            .take_while(move |&i| i >= 0 && (i as usize) < len)
    }
}

#[derive(Clone, Copy)]
struct Track {
    node: i32,
    from: i32,
    action: usize,
    last: usize,
    age: i32,
    count: i32,
    faces: u32,
    run: i32,
    score: f32,
    fit: f32,
    mass: f32,
    value: f32,
    p: Pose,
    s: State,
}

impl Default for Track {
    fn default() -> Self {
        Self {
            node: -1,
            from: -1,
            action: 0,
            last: 0,
            age: 9,
            count: 0,
            faces: 0,
            run: 0,
            score: 0.,
            fit: 0.,
            mass: 0.,
            value: 0.,
            p: Pose::default(),
            s: [0; 96],
        }
    }
}

struct Beam {
    nodes: Vec<Track>,
    i: i32,
}

#[derive(Clone, Default)]
struct Sight {
    read: Read,
    pose: Pose,
    outside: f32,
}

#[derive(Clone, Copy, Default)]
struct Adjust {
    parent: usize,
    score: f32,
    pose: Pose,
}

struct Planner<'a> {
    m: &'a Movie,
    ctx: Context,
    settings: Settings,
    field: Field,
    history: Vec<Beam>,
    views: Vec<Sight>,
    hints: Vec<Advice>,
    patterns: Vec<Pattern>,
    priors: Vec<Prior>,
    contour: shape::Cover,
    goal: u64,
}
