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
    gap_trial: Option<GapTrial>,
    next: usize,
    evaluated: usize,
    verifications_failed: usize,
    verification_work: usize,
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
            gap_trial: None,
            next: 0,
            evaluated: 0,
            verifications_failed: 0,
            verification_work: 0,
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
                // Keep source frame IDs. Only the inference pass uses shortened
                // time intervals. Verification always replays the untouched file.
                if self.candidate.is_none() {
                    if let Some(trial) = &self.gap_trial {
                        frame.timestamp_ms = Some(trial.times[ordinal]);
                    }
                }
                if engine.push(frame).is_err() {
                    self.finish(None);
                    return;
                }
            }
            self.next = end;
            if self.next == self.replay.len() {
                if engine.end().is_err() {
                    self.finish(None);
                } else if self.candidate.is_none() && self.replay.len() == self.frames.len() {
                    // Full-density evidence retry only. It must pass the same
                    // independent, unmodified bidirectional replay as other retries.
                    if let Some(search) = engine.bidirectional.as_mut() {
                        search.multi_frame_evidence = true;
                    }
                }
            }
            return;
        }

        engine.advance_pass(budget);
        if self.candidate.is_some() {
            // Drop only recomputable rows for frames neither direction has
            // visited recently. Search nodes and their priorities stay intact.
            self.verification_work += budget.min(128);
            if self.verification_work >= 1024 {
                if let Some(search) = engine.bidirectional.as_mut() {
                    search.trim_verification_cache(&mut engine.frames);
                }
                self.verification_work = 0;
            }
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
            let failure = engine.snapshot();
            let mut plans = sample_plans(&self.frames);
            if failure["opening_diagnostic"]["rejections"].as_array().is_some_and(|rows|
                rows.iter().any(|row| row["reason"] == "support_gap")) {
                plans.insert(0, (0..self.frames.len()).collect());
            }
            self.plans = plans.into_iter();
            self.report = Some(failure.clone());
            self.failure = Some(failure);
        }

        let mut result = engine.snapshot();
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
                if let Some(trial) = self.gap_trial.take() {
                    // Use the verified source timeline, including moves inside
                    // skipped spans. Do not export the accelerated candidate.
                    result["inferred_scramble"] = candidate["inferred_scramble"].clone();
                    result["skipped_spans"] = Value::Array(trial.spans);
                    self.finish(Some(result));
                } else {
                    self.finish(Some(candidate));
                }
                return;
            }
            self.gap_trial = None;
            self.verifications_failed += 1;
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
            self.verification_work = 0;
            self.candidate = Some(result.take());
        }

        if config.state_limit == 0 {
            self.finish(None);
            return;
        }
        if self.candidate.is_some() {
            self.replay = (0..self.frames.len()).collect();
        } else {
            let retry_gap = self.config.skip_failed_spans
                && (self.replay.is_empty() || self.gap_trial.is_some())
                && self.try_skip_gap(&result);
            if !retry_gap {
                self.gap_trial = None;
                let Some(plan) = self.plans.next() else {
                    self.finish(None);
                    return;
                };
                self.replay = plan;
            }
        }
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

    fn try_skip_gap(&mut self, result: &Value) -> bool {
        let Some((start, end)) = shared_gap(result) else { return false };
        if self.gap_trial.is_none() {
            let Some(times) = self.frames.iter().map(|f| f.timestamp_ms).collect::<Option<Vec<_>>>() else { return false };
            if times.windows(2).any(|pair| pair[0] >= pair[1]) { return false; }
            self.gap_trial = Some(GapTrial { times, spans: vec![] });
            self.replay = (0..self.frames.len()).collect();
        }
        let trial = self.gap_trial.as_mut().unwrap();
        let (Ok(a), Ok(b)) = (trial.times.binary_search(&start), trial.times.binary_search(&end)) else { return false };
        // Keep both witnesses. A single uncertain image, or a source time
        // discontinuity with no intervening frames, is not a failed run.
        if b <= a + 2 { return false; }
        trial.spans.push(serde_json::json!({
            "from_ms": self.frames[self.replay[a]].timestamp_ms,
            "at_ms": self.frames[self.replay[b]].timestamp_ms,
            "count": b - a - 1,
        }));
        let removed = trial.times[b - 1] - start;
        for time in &mut trial.times[b..] { *time -= removed; }
        trial.times.drain(a + 1..b);
        self.replay.drain(a + 1..b);
        true
    }

    fn finish(&mut self, verified: Option<Value>) {
        // Only the initial dense pass is in source time. Later attempts can
        // use a compressed clock, so never publish those times to the player.
        let mut spans = std::collections::BTreeSet::new();
        if let Some(rows) = self.failure.as_ref().and_then(|r| r["opening_diagnostic"]["rejections"].as_array()) {
            for row in rows {
                let rest = row["additional_gaps"].as_array().into_iter().flatten();
                for gap in std::iter::once(row).chain(rest) {
                    if let (Some(start), Some(end)) = (gap["from_ms"].as_u64(), gap["at_ms"].as_u64()) {
                        spans.insert((start, end));
                    }
                }
            }
        }
        let mut result = verified.or_else(|| self.failure.take()).unwrap();
        if !spans.is_empty() {
            result["problem_spans"] = spans.into_iter().map(|(start, end)|
                serde_json::json!({"from_ms":start,"at_ms":end})).collect();
        }
        result["frames_prepared"] = self.frames.len().into();
        result["frames_received"] = self.frames.len().into();
        result["stats"]["evaluated_states"] = self.evaluated.into();
        if let Some(detail) = result.get_mut("opening_diagnostic") {
            detail["verifications_failed"] = self.verifications_failed.into();
        }
        self.report = Some(result);
        self.frames.clear();
        self.replay.clear();
        self.gap_trial = None;
        self.plans = vec![].into_iter();
        self.finished = true;
    }
}

struct GapTrial {
    times: Vec<u64>,
    spans: Vec<Value>,
}

fn shared_gap(result: &Value) -> Option<(u64, u64)> {
    if result["status"] != "exhausted" || result["inference_failure"] != "no_supported_opening" {
        return None;
    }
    let rows = result["opening_diagnostic"]["rejections"].as_array()?;
    let first = rows.first()?;
    let start = first["from_ms"].as_u64()?;
    let end = first["at_ms"].as_u64()?;
    rows.iter().all(|row| row["reason"] == "support_gap"
        && row["from_ms"] == start && row["at_ms"] == end).then_some((start, end))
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
    fn skip_only_shared_gaps_and_keep_source_boundaries_across_retries() {
        let mut search = TemporalSearch::new(Config::default());
        for t in [100, 300, 510, 700, 730, 930, 1140, 1340] {
            search.record(Frame { timestamp_ms: Some(t), ..Frame::default() });
        }
        let failure = |a, b| {
            let gap = json!({"reason":"support_gap","from_ms":a,"at_ms":b});
            json!({"status":"exhausted","inference_failure":"no_supported_opening",
                "opening_diagnostic":{"rejections":[gap, gap]}})
        };
        let mut mixed = failure(100, 700);
        mixed["opening_diagnostic"]["rejections"][1]["at_ms"] = 730.into();
        assert!(!search.try_skip_gap(&mixed));
        assert!(search.try_skip_gap(&failure(100, 700)));
        assert!(search.try_skip_gap(&failure(320, 930)));
        assert_eq!(search.replay, vec![0, 3, 4, 7]);
        let trial = search.gap_trial.unwrap();
        assert_eq!(trial.times, vec![100, 290, 320, 520]);
        assert_eq!(trial.spans[1], json!({"from_ms":730,"at_ms":1340,"count":2}));
        assert_eq!(search.frames[7].timestamp_ms, Some(1340));
    }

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
