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
    attempts: Vec<Value>,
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
            attempts: Vec::new(),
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
                let bridge = self.gap_trial.as_ref()
                    .is_some_and(|trial| trial.bridge[self.replay[ordinal]]);
                if engine.push_sample(frame, bridge).is_err() {
                    self.finish(None);
                    return;
                }
            }
            self.next = end;
            if self.next == self.replay.len() {
                if engine.end().is_err() {
                    self.finish(None);
                } else if self.candidate.is_some() {
                    // A forward-only win on an ambiguous early view would truncate
                    // the replay even though the reverse anchor is much later.
                    if let Some(search) = &engine.bidirectional {
                        engine.frontier.minimum_solution_depth = search.anchor_depth();
                    }
                } else if self.replay.len() == self.frames.len() {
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
            let rejected = failure["opening_diagnostic"]["rejections"].as_array();
            let retry_opening = rejected.is_some_and(|rows| !rows.is_empty() &&
                rows.iter().all(|row| row["reason"] == "opening_support"));
            let mut plans = sample_plans(&self.frames, retry_opening);
            if retry_opening {
                if let Some(i) = uncertain_turn(&self.frames, &failure) {
                    plans.insert(0, (0..self.frames.len()).filter(|&j| j != i).collect());
                }
            }
            if rejected.is_some_and(|rows|
                rows.iter().any(|row| row["reason"] == "support_gap")) {
                plans.insert(0, (0..self.frames.len()).collect());
            }
            self.plans = plans.into_iter();
            // Progress is polled throughout the retries. Keep the per-frame
            // evidence and provisional turns only in the final failure.
            let mut progress = failure.clone();
            if let Some(fields) = progress.as_object_mut() {
                fields.remove("partial_review");
            }
            if let Some(detail) = progress["opening_diagnostic"].as_object_mut() {
                detail.remove("frames");
            }
            self.report = Some(progress);
            self.failure = Some(failure);
        }

        let mut result = engine.snapshot();
        if result["status"] == "running" {
            return;
        }
        if self.attempts.len() < 32 {
            self.attempts.push(serde_json::json!({
                "samples": if self.replay.is_empty() { self.frames.len() } else { self.replay.len() },
                "verification": self.candidate.is_some(),
                "resampled_ms": if self.gap_trial.is_none() && self.frames.len() == self.replay.len() + 1 {
                    self.replay.iter().enumerate().position(|(a, &b)| a != b)
                        .and_then(|i| self.frames[i].timestamp_ms)
                } else { None },
                "status": result["status"],
                "states": result["stats"]["evaluated_states"],
                "reason": result["opening_diagnostic"]["rejections"][0]["reason"],
                "rejected": result["opening_diagnostic"]["rejections"].as_array().map(Vec::len),
            }));
        }
        self.evaluated += result["stats"]["evaluated_states"].as_u64().unwrap_or(0) as usize;
        let remaining = self.config.state_limit.saturating_sub(self.evaluated);
        let mut config = self.config.clone();
        config.state_limit = remaining;

        if let Some(mut candidate) = self.candidate.take() {
            // Reaching the solved state is insufficient. Both searches must
            // independently describe the same moves, allowing adjacent turns
            // of the same axis to combine or cancel.
            if result["status"] == "solved"
                && result["solved_anchor_frame"].is_number()
                && same_turns(&engine.tables, &candidate, &result)
            {
                // Both cadence retries and gap retries can omit source frames.
                // Only the scramble comes from the candidate, never its timeline.
                result["inferred_scramble"] = candidate["inferred_scramble"].take();
                if let Some(trial) = self.gap_trial.take() {
                    result["skipped_spans"] = Value::Array(trial.spans);
                }
                self.finish(Some(result));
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
            self.gap_trial = Some(GapTrial { times, spans: vec![], bridge: vec![false; self.frames.len()] });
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
        // Retain up to the support window instead of just the last sample
        // interval. The mechanical cap applies only inside the identified gap.
        trial.bridge[self.replay[a] + 1..=self.replay[b]].fill(true);
        let removed = (end - start).saturating_sub(500);
        for time in &mut trial.times[b..] { *time -= removed; }
        trial.times.drain(a + 1..b);
        self.replay.drain(a + 1..b);
        true
    }

    #[cfg(any(feature = "native-review", all(test, feature = "cpu-pipeline")))]
    pub(super) fn interrupted(&mut self) -> Option<Value> {
        // Reuse the recorded full-density failure. Never publish a retry's
        // compressed clock or a solution that has not passed full replay.
        self.failure.as_ref()?;
        self.finish(None);
        self.report.take()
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
        if let Some(mut first) = self.failure.take() {
            // Preserve the explanation for the retry without the candidate moves.
            if let Some(opening) = first.get_mut("opening_diagnostic") {
                result["initial_opening"] = opening.take();
            }
        }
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
        result["search_attempts"] = std::mem::take(&mut self.attempts).into();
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
    bridge: Vec<bool>,
}

fn shared_gap(result: &Value) -> Option<(u64, u64)> {
    if result["status"] != "exhausted" || result["inference_failure"] != "no_supported_opening" {
        return None;
    }
    let rows = result["opening_diagnostic"]["rejections"].as_array()?;
    // A branch can miss one more boundary frame than its neighbours. Keep
    // the longest common interior of a strict majority, counting unrelated
    // failures against that majority. Both endpoints must be real samples.
    let quorum = rows.len() / 2 + 1;
    let mut gaps: Vec<_> = rows.iter().filter(|row| row["reason"] == "support_gap")
        .filter_map(|row| Some((row["from_ms"].as_u64()?, row["at_ms"].as_u64()?)))
        .filter(|(start, end)| start < end)
        .collect();
    gaps.sort_unstable();
    let mut ends = std::collections::BinaryHeap::new();
    let mut best = None;
    for (start, end) in gaps {
        // Of all gaps starting by this time, keep the quorum latest ends.
        ends.push(std::cmp::Reverse(end));
        if ends.len() > quorum { ends.pop(); }
        if ends.len() == quorum {
            let end = ends.peek()?.0;
            if end > start && best.is_none_or(|(a, b)| end - start > b - a) {
                best = Some((start, end));
            }
        }
    }
    best
}

// A wrong turn on the reverse path corrupts earlier states. Find the
// transition from conflicting observations to a stable run of matches.
// Re-sample just the first uncertain turn in between, keeping both clock
// endpoints. Verification must still account for *every* original frame.
fn uncertain_turn(frames: &[Frame], failure: &Value) -> Option<usize> {
    let evidence = failure["opening_diagnostic"]["frames"].as_array()?;
    let stable = evidence.windows(3).position(|run| run.iter().all(|r| r["check"] == "match"))?;
    let conflict = evidence[..stable].iter().rposition(|r| r["check"] == "color_conflict")?;
    if !evidence[..conflict].iter().any(|r| r["check"] == "color_conflict") { return None; }
    let uncertain = &evidence[conflict + 1..stable];
    if !uncertain.iter().all(|r| r["check"] == "unconfirmed_view") { return None; }
    let tick = uncertain.iter().find(|r| r["turn"] == true)?["ms"].as_u64()?;
    let i = frames.iter().position(|f| f.timestamp_ms == Some(tick))?;
    if i == 0 || i + 1 >= frames.len() { return None; }
    let gap = frames[i + 1].timestamp_ms?.checked_sub(frames[i - 1].timestamp_ms?)?;
    (gap <= 500).then_some(i)
}

fn sample_plans(frames: &[Frame], retry_opening: bool) -> Vec<Vec<usize>> {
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
    // A turn close to a sample boundary can eliminate the correct branch.
    // Try the other phases only after the normal plans fail. Never shorten
    // the verification track or relax the two opening witnesses.
    let mut schedules = vec![(2. / 3., 0.), (2. / 3., 0.5), (4. / 5., 0.), (4. / 5., 0.5)];
    if retry_opening {
        schedules.extend([(4. / 5., 0.25), (4. / 5., 0.75), (5. / 6., 0.), (5. / 6., 0.5)]);
    }
    for (ratio, offset) in schedules {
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
        assert!(search.try_skip_gap(&mixed));
        assert_eq!(search.replay, vec![0, 3, 4, 5, 6, 7]);
        assert!(search.try_skip_gap(&failure(630, 1240)));
        assert_eq!(search.replay, vec![0, 3, 4, 7]);
        let trial = search.gap_trial.unwrap();
        assert_eq!(trial.times, vec![100, 600, 630, 1130]);
        assert_eq!(trial.spans[1], json!({"from_ms":730,"at_ms":1340,"count":2}));
        assert_eq!(search.frames[7].timestamp_ms, Some(1340));
    }

    #[test]
    fn only_a_strict_majority_can_authorize_an_overlapping_gap() {
        let gap = |a, b| json!({"reason":"support_gap","from_ms":a,"at_ms":b});
        let other = json!({"reason":"opening_support","at_ms":900});
        let choose = |rows: Vec<Value>| shared_gap(&json!({
            "status":"exhausted","inference_failure":"no_supported_opening",
            "opening_diagnostic":{"rejections":rows}
        }));
        assert_eq!(choose(vec![gap(120, 750), other.clone(), gap(90, 700)]), Some((120, 700)));
        assert_eq!(choose(vec![gap(900, 1500), gap(120, 750), gap(90, 700)]), Some((120, 700)));
        assert_eq!(choose(vec![gap(120, 750), other]), None);
        assert_eq!(choose(vec![gap(90, 700), gap(700, 1300)]), None);
        assert_eq!(choose(vec![gap(90, 700), gap(730, 1400)]), None);
        assert_eq!(choose(vec![]), None);
    }

    #[test]
    fn isolate_uncertain_turn_only_between_conflicts_and_stable_support() {
        let frames: Vec<_> = (0..7).map(|i| Frame {
            timestamp_ms: Some(780 + 33 * i), ..Frame::default()
        }).collect();
        let mut failure = json!({"opening_diagnostic":{"frames":[
            {"check":"color_conflict"},{"check":"color_conflict"},
            {"check":"unconfirmed_view","ms":846,"turn":false},
            {"check":"unconfirmed_view","ms":879,"turn":true},
            {"check":"match"},{"check":"match"},{"check":"match"}
        ]}});
        assert_eq!(uncertain_turn(&frames, &failure), Some(3));
        failure["opening_diagnostic"]["frames"][3]["turn"] = false.into();
        assert_eq!(uncertain_turn(&frames, &failure), None);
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
        let plans = sample_plans(&frames(0), false);
        assert_eq!(plans, sample_plans(&frames(713), false));
        assert_eq!(plans.len(), 4);
        let extra = sample_plans(&frames(0), true);
        assert!(extra.starts_with(&plans));
        assert!(extra.len() > plans.len());
        assert_eq!(extra, sample_plans(&frames(713), true));
        for plan in extra {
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
