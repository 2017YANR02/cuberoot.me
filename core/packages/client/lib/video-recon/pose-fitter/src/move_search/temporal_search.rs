//! File exports can place a sample on either side of a fast turn. When the
//! dense reverse beam loses its opening, reconstruct at staggered cadences and
//! verify the inferred turns independently against the complete sequence.
use super::{cube, Config, Engine, Frame};
use serde_json::Value;

pub(super) struct TemporalSearch {
    config: Config,
    frames: Vec<Frame>,
    plans: std::vec::IntoIter<Vec<usize>>,
    replay: Vec<usize>,
    next: usize,
    evaluated: usize,
    failure: Option<Value>,
    candidate: Option<Value>,
    pub(super) report: Option<Value>,
    finished: bool,
}

impl TemporalSearch {
    pub(super) fn new(config: Config) -> Self {
        Self {
            config,
            frames: vec![],
            plans: vec![].into_iter(),
            replay: vec![],
            next: 0,
            evaluated: 0,
            failure: None,
            candidate: None,
            report: None,
            finished: false,
        }
    }

    pub(super) fn record(&mut self, frame: Frame) {
        self.frames.push(frame);
    }

    pub(super) fn advance(&mut self, engine: &mut Engine, budget: usize) {
        if self.finished {
            return;
        }
        if self.next < self.replay.len() {
            // Input preparation is incremental too, so callers can cancel a retry.
            let end = (self.next + 8).min(self.replay.len());
            for ordinal in self.next..end {
                let mut frame = self.frames[self.replay[ordinal]].clone();
                frame.sequence = ordinal;
                if engine.push(frame).is_err() {
                    self.finish(None);
                    return;
                }
            }
            self.next = end;
            if self.next == self.replay.len() && engine.end().is_err() {
                self.finish(None);
            }
            return;
        }

        engine.advance_pass(budget);
        if self.candidate.is_some() {
            // Both verification frontiers revisit fitted poses. Keep the scored
            // transitions but release the intermediate cubie motion matrices.
            for frame in &mut engine.frames {
                frame.mechanical_cache.get_mut().clear();
            }
        }
        if !engine.ended {
            return;
        }
        if self.failure.is_none() {
            // The common case never builds alternate plans or replays a frame.
            if !engine
                .bidirectional
                .as_ref()
                .is_some_and(|s| s.exhausted_blind_states().is_some())
            {
                if engine.bidirectional.as_ref().is_none_or(|s| s.has_winner()) {
                    self.frames.clear();
                    self.finished = true;
                }
                return;
            }
            self.frames.sort_unstable_by_key(|f| f.sequence);
            self.plans = sample_plans(&self.frames).into_iter();
            let failure = engine.snapshot();
            self.report = Some(failure.clone());
            self.failure = Some(failure);
        }

        let result = engine.snapshot();
        if result["status"] == "running" {
            return;
        }
        self.evaluated += result["stats"]["evaluated_states"].as_u64().unwrap_or(0) as usize;
        let remaining = self.config.state_limit.saturating_sub(self.evaluated);
        let mut config = self.config.clone();
        config.state_limit = remaining;

        if let Some(candidate) = self.candidate.take() {
            // Reaching the solved state is insufficient. Both searches must
            // independently describe the same moves, allowing adjacent turns
            // of the same axis to combine or cancel.
            if result["status"] == "solved"
                && result["solved_anchor_frame"].is_number()
                && same_turns(&engine.tables, &candidate, &result)
            {
                self.finish(Some(candidate));
                return;
            }
        } else if let Some(scramble) = result["inferred_scramble"]
            .as_str()
            .filter(|_| result["status"] == "solved")
        {
            config.scramble = scramble.to_owned();
            config.diagnostics = false;
            config.infer_scramble = false;
            config.bidirectional = true;
            // The two directional frontiers each enforce their own node limit.
            config.state_limit /= 2;
            self.candidate = Some(result);
        }

        if config.state_limit == 0 {
            self.finish(None);
            return;
        }
        self.replay = if self.candidate.is_some() {
            (0..self.frames.len()).collect()
        } else if let Some(plan) = self.plans.next() {
            plan
        } else {
            self.finish(None);
            return;
        };
        let Ok(mut pass) = Engine::new(config) else {
            self.finish(None);
            return;
        };
        pass.temporal = None;
        *engine = pass;
        self.next = 0;
        let progress = self.report.as_mut().unwrap();
        progress["status"] = "running".into();
        progress
            .as_object_mut()
            .unwrap()
            .remove("inference_failure");
        progress["stats"]["evaluated_states"] = self.evaluated.into();
    }

    fn finish(&mut self, verified: Option<Value>) {
        let mut result = verified.or_else(|| self.failure.take()).unwrap();
        result["frames_prepared"] = self.frames.len().into();
        result["frames_received"] = self.frames.len().into();
        result["stats"]["evaluated_states"] = self.evaluated.into();
        self.report = Some(result);
        self.frames.clear();
        self.replay.clear();
        self.plans = vec![].into_iter();
        self.finished = true;
    }
}

fn sample_plans(frames: &[Frame]) -> Vec<Vec<usize>> {
    // Estimate the local cadence from media timestamps. Long edits or gaps
    // must not stretch every sampling window in the clip.
    let times: Option<Vec<_>> = frames.iter().map(|f| f.timestamp_ms).collect();
    let Some(times) = times else { return vec![] };
    let mut gaps: Vec<_> = times
        .windows(2)
        .filter_map(|p| p[1].checked_sub(p[0]).filter(|&d| d > 0))
        .collect();
    if gaps.is_empty() || times.windows(2).any(|p| p[1] <= p[0]) {
        return vec![];
    }
    gaps.sort_unstable();
    let median = gaps[gaps.len() / 2];
    let typical: Vec<_> = gaps
        .into_iter()
        .filter(|&d| d * 4 >= median * 3 && d * 4 <= median * 5)
        .collect();
    let fps = (1000. * typical.len() as f64 / typical.iter().sum::<u64>() as f64).round();
    let mut plans = Vec::new();
    for ratio in [2. / 3., 4. / 5.] {
        for offset in [0., 0.5] {
            let mut plan = Vec::new();
            let mut last_bucket = None;
            for (i, &time) in times.iter().enumerate() {
                let bucket =
                    ((time - times[0]) as f64 * fps * ratio / 1000. + offset + 1e-9).floor() as u64;
                if last_bucket == Some(bucket) {
                    plan.pop();
                }
                plan.push(i);
                last_bucket = Some(bucket);
            }
            if plan.len() < frames.len() && !plans.contains(&plan) {
                plans.push(plan);
            }
        }
    }
    plans
}

fn same_turns(t: &cube::Tables, a: &Value, b: &Value) -> bool {
    let groups = |result: &Value| -> Option<Vec<cube::Group>> {
        let mut groups = vec![];
        for step in result["steps"].as_array()? {
            for name in step["state_moves"].as_array()? {
                groups.push(t.move_group(name.as_str()?)?);
            }
        }
        Some(cube::normalize(&groups))
    };
    groups(a).is_some_and(|a| !a.is_empty() && groups(b) == Some(a))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn sample_plans_preserve_source_time_and_do_not_depend_on_the_edit_origin() {
        let frames = |origin| {
            (0..32_u64)
                .map(|i| Frame {
                    timestamp_ms: Some(origin + (i * 100 + 1) / 3 + if i > 20 { 700 } else { 0 }),
                    ..Frame::default()
                })
                .collect::<Vec<_>>()
        };
        let plans = sample_plans(&frames(0));
        assert_eq!(plans, sample_plans(&frames(713)));
        assert_eq!(plans.len(), 4);
        for plan in plans {
            assert_eq!(plan.last(), Some(&31));
            assert!(plan.windows(2).all(|p| p[1] > p[0]));
        }
    }

    #[test]
    fn dense_verification_requires_the_same_turn_sequence() {
        let t = cube::Tables::load();
        let path = |moves: &[&str]| json!({"steps":[{"state_moves":moves}]});
        assert!(same_turns(
            &t,
            &path(&["R", "U'", "F"]),
            &path(&["R", "U2", "U", "L", "L'", "F"])
        ));
        assert!(!same_turns(&t, &path(&["R", "U"]), &path(&["U", "R"])));
        assert!(!same_turns(&t, &path(&[]), &path(&[])));
    }
}
