//! Synchronous counterpart of the buffered host. Startup selection may depend
//! on finalized earlier poses, so complete passes cannot run stage-by-stage.
//! Each frame still runs the same numerical stages once, with immutable initial
//! neighbors and the same recovery window. Reference eligibility depends only
//! on source time, never on worker completion order.
use super::*;

// The timestamps only exist in instrumented native builds. Worker times overlap the detector.
#[cfg(any(feature = "review-profile", all(target_os = "android", feature = "native-review")))]
#[derive(Default)]
struct FitTimes {
    initial: std::time::Duration,
    neighbor: std::time::Duration,
    orient: std::time::Duration,
    finalize: std::time::Duration,
}

macro_rules! timed {
    ($total:expr, $work:expr) => {{
        #[cfg(any(feature = "review-profile", all(target_os = "android", feature = "native-review")))]
        let started = std::time::Instant::now();
        let result = $work;
        #[cfg(any(feature = "review-profile", all(target_os = "android", feature = "native-review")))]
        { $total += started.elapsed(); }
        result
    }};
}

struct Sequence<'a> {
    #[cfg(any(feature = "review-profile", all(target_os = "android", feature = "native-review")))]
    times: FitTimes,
    g: &'a Geometry,
    input: Input,
    startups: Vec<Option<Pose>>,
    reference_cores: Vec<Option<V2>>,
    motion_allowances: Vec<f64>,
    anchors: Vec<usize>,
    initial: Vec<Vec<Fit>>,
    temporal: Vec<Vec<Fit>>,
    oriented: Vec<Vec<Fit>>,
    final_banks: Vec<Vec<Fit>>,
    targets: Vec<Option<f64>>,
    recovered: Vec<bool>,
    initial_cursor: usize,
    final_cursor: usize,
    previous: Option<Pose>,
    boundaries: FitBoundaries,
    orientation_reference: Option<jobs::Reference>,
    core_history: Vec<startup::FinalizedCore>,
    has_startup: bool,
}
impl Sequence<'_> {
    fn right_anchor(&self, i: usize) -> Option<Pose> {
        self.boundaries.after.as_ref()
            .filter(|(tick, _)| *tick == self.input.frames[i].frame)
            .map(|(_, p)| p.clone())
    }
    fn neighbor(&mut self, i: usize) {
        let left = match i.checked_sub(1) {
            Some(j) => self.initial[j].first().map(pose),
            None => self.boundaries.before.as_ref().map(|(_, p)| p.clone()),
        };
        let right = match self.initial.get(i + 1) {
            Some(bank) => bank.first().map(pose),
            None => self.right_anchor(i),
        };
        let neighbors = left.into_iter().chain(right).collect();
        let frame = &self.input.frames[i];
        self.temporal[i] = timed!(self.times.neighbor, jobs::neighbors(
            self.g,
            frame,
            self.initial[i].clone(),
            neighbors,
            static_frame(&self.input, frame),
        ));
        self.orient(i);
    }
    fn orient(&mut self,i:usize) {
        let frame = &self.input.frames[i];
        let bank = timed!(self.times.orient, jobs::orient(
            self.g,
            frame,
            self.temporal[i].clone(),
            &self.input.expected_center_colors,
            self.orientation_reference.as_ref(),
            self.input.fps,
        ));
        self.oriented[i]=bank;
        self.orientation_reference = jobs::next_reference(frame, &self.oriented[i], self.orientation_reference.take());
    }
    fn advance_initial(&mut self, selected: usize, eof: bool) {
        while self.initial_cursor < selected {
            let i = self.initial_cursor;
            let frame = &self.input.frames[i];
            let source = self.startups[i]
                .clone()
                .or_else(|| self.previous.clone())
                .or_else(|| self.startups[i + 1..selected].iter().find_map(Clone::clone))
                .or_else(|| self.right_anchor(i));
            if source.is_none()
                && frame.observations.points.len() >= 3
                && !frame.observations.stickers.is_empty()
                && !eof
            {
                break;
            }
            self.initial[i] = timed!(self.times.initial, jobs::initial(
                self.g,
                frame,
                source,
                self.previous.clone(),
                static_frame(&self.input, frame),
            ));
            if let Some(first) = self.initial[i].first() {
                self.previous = Some(pose(first));
            }
            self.initial_cursor += 1;
            if i > 0 {
                self.neighbor(i - 1);
            }
        }
        if eof && selected > 0 && self.initial_cursor == selected {
            self.neighbor(selected - 1);
        }
    }
    fn finalize(&mut self, i: usize, on_fit: &mut impl FnMut(&Frame, &[Fit])) {
        let frame = &self.input.frames[i];
        let mut bank = self.oriented[i].clone();
        if !bank.is_empty() && self.startups[i].is_some() && !static_frame(&self.input, frame) {
            let time = frame.frame as f64 / self.input.fps;
            let (mut lo, mut hi) = (i, i);
            while lo > 0 && time - self.input.frames[lo - 1].frame as f64 / self.input.fps <= 0.18 {
                lo -= 1;
            }
            while hi + 1 < self.input.frames.len()
                && self.input.frames[hi + 1].frame as f64 / self.input.fps - time <= 0.18
            {
                hi += 1;
            }
            let anchors = self
                .anchors
                .iter()
                .copied()
                .filter(|&a| a >= lo && a <= hi)
                .map(|a| a - lo)
                .collect::<Vec<_>>();
            self.targets[i] = depth::targets_from_anchors(
                &self.input.frames[lo..=hi],
                &self.startups[lo..=hi],
                &anchors,
                self.input.fps,
            )[i - lo];
            if let Some(target) = self.targets[i] {
                (bank, self.recovered[i]) = depth::recover(
                    self.g,
                    frame,
                    self.startups[i].as_ref().unwrap(),
                    bank,
                    target,
                );
            }
        }
        if let Some(core) = jobs::continuity_core(frame, &bank) {
            self.core_history.push(startup::FinalizedCore {
                frame: frame.frame,
                core,
            });
            if self.core_history.len() > 2 {
                self.core_history.remove(0);
            }
        }
        // All initial, orientation and continuity state above uses the original
        // score-first bank. Only the immutable final output is simplified.
        self.final_banks[i] = if let Some(first) = bank.first() {
            let w = work(frame, &pose(first), None, vec![], vec![], false);
            crate::final_bank::select(self.g, &w, &bank).bank
        } else { bank };
        on_fit(frame, &self.final_banks[i]);
    }
}

pub(super) fn stream(g: &Geometry, input: Input, frames: impl Iterator<Item=(Frame, Option<Vec<startup::Seed>>)>, boundaries: FitBoundaries, active: &impl Fn() -> bool, mut on_fit: impl FnMut(&Frame, &[Fit])) -> Result<Output, String> {
    opencv::diagnostic("CPU pipeline: finalized_unflagged_core_startup");
    let mut s = Sequence {
        #[cfg(any(feature = "review-profile", all(target_os = "android", feature = "native-review")))]
        times: FitTimes::default(),
        g,
        input,
        startups: vec![],
        reference_cores: vec![],
        motion_allowances: vec![],
        anchors: vec![],
        initial: vec![],
        temporal: vec![],
        oriented: vec![],
        final_banks: vec![],
        targets: vec![],
        recovered: vec![],
        initial_cursor: 0,
        final_cursor: 0,
        previous: boundaries.before.as_ref().map(|(_, p)| p.clone()),
        orientation_reference: boundaries.before.as_ref().map(|(frame, p)| jobs::Reference { frame: *frame, rvec: p.rvec }),
        boundaries,
        core_history: vec![],
        has_startup: false,
    };
    for (frame, seeds) in frames {
        let i = s.input.frames.len();
        let tick = frame.frame;
        super::validate_frame(&frame, s.input.frames.last())?;
        s.input.frames.push(frame);
        s.startups.push(None);
        s.reference_cores.push(None);
        s.motion_allowances.push(0.);
        s.initial.push(vec![]);
        s.temporal.push(vec![]);
        s.oriented.push(vec![]);
        s.final_banks.push(vec![]);
        s.targets.push(None);
        s.recovered.push(false);
        if !active() { return Err("Cancelled".into()); }
        while s.has_startup
            && s.final_cursor + 1 < i
            && tick as f64 / s.input.fps
                - s.input.frames[s.final_cursor].frame as f64 / s.input.fps
                > 0.18
        {
            timed!(s.times.finalize, s.finalize(s.final_cursor, &mut on_fit));
            s.final_cursor += 1;
        }
        let frame = &s.input.frames[i];
        let candidates = seeds.unwrap_or_else(|| super::frame_seeds(g, frame));
        let (reference, allowance) = startup::selection_context(&s.core_history, frame.frame);
        s.reference_cores[i] = reference;
        s.motion_allowances[i] = allowance;
        s.startups[i] = startup::select_seed_with_allowance(&candidates, reference, allowance)
            .map(|c| c.pose.clone());
        if let Some(p) = &s.startups[i] {
            s.has_startup = true;
            if jobs::anchor(g, frame, p) {
                s.anchors.push(i);
            }
        }
        s.advance_initial(i + 1, false);
    }
    let n = s.input.frames.len();
    s.advance_initial(n, true);
    while s.final_cursor < n {
        timed!(s.times.finalize, s.finalize(s.final_cursor, &mut on_fit));
        s.final_cursor += 1;
    }
    #[cfg(any(feature = "review-profile", all(target_os = "android", feature = "native-review")))]
    if n > 0 {
        let message = format!("Review fitting: initial {:.3} s, neighbors {:.3} s, orientation {:.3} s, finalize {:.3} s",
            s.times.initial.as_secs_f64(), s.times.neighbor.as_secs_f64(),
            s.times.orient.as_secs_f64(), s.times.finalize.as_secs_f64());
        #[cfg(all(target_os = "android", feature = "native-review"))]
        crate::native_review::log_timing(message);
        #[cfg(not(all(target_os = "android", feature = "native-review")))]
        eprintln!("{message}");
    }
    let stages = s.input.capture_stages.then(|| {
        let mut map = std::collections::BTreeMap::new();
        let mut state = State {
            startups: s.startups.clone(),
            startup_reference_cores: s.reference_cores.clone(),
            startup_motion_allowances: s.motion_allowances.clone(),
            ..State::default()
        };
        map.insert("startup".into(), state.clone());
        state.depth_targets = s.targets.clone();
        map.insert("depth_targets".into(), state.clone());
        for (label, banks) in [
            ("initial", &s.initial),
            ("neighbors", &s.temporal),
            ("orientation", &s.oriented),
        ] {
            state.banks = banks.clone();
            map.insert(label.into(), state.clone());
        }
        state.banks = s.final_banks.clone();
        state.recovered = s.recovered.clone();
        map.insert("recovery".into(), state);
        map
    });
    Ok(Output {
        frames: s.input
            .frames
            .iter()
            .enumerate()
            .map(|(i, f)| FrameOutput {
                frame: f.frame,
                startup: s.startups[i].clone(),
                startup_reference_core: s.reference_cores[i],
                startup_motion_allowance: s.motion_allowances[i],
                bank: std::mem::take(&mut s.final_banks[i]),
                depth_recovery: s.recovered[i],
            })
            .collect(),
        stages,
    })
}
