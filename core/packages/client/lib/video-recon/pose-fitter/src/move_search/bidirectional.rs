//! Post-fitting, cooperative two-frontier search over the existing mechanical
//! rows. End-frame solved colors constrain the reverse frontier, never a known
//! solution sequence. Reverse ties use predecessor-frame color evidence.
use super::{
    cube::{inverse_move, Tables},
    frontier::{self, SavedStep, Stats, Step},
    motion_history::{required_tps_ratio, MotionHistory},
    prepared::{self, Prepared, RowBatch, COLORS},
    Config,
};
use std::{
    cmp::Ordering,
    collections::{BinaryHeap, HashMap, HashSet},
    sync::Arc,
};

const BLIND_BEAM_WIDTH: usize = 16;

#[derive(Clone, Hash, PartialEq, Eq)]
struct Context {
    depth: usize,
    state: Vec<u8>,
    cue: Option<usize>,
}
#[derive(Clone)]
struct Node {
    context: Context,
    priority: f64,
    color_priority: f64,
    parent: Option<usize>,
    step: Option<SavedStep>,
    window: Vec<(usize, usize)>,
    motion: MotionHistory,
    expanded: bool,
}
#[derive(Clone, Copy)]
struct Entry {
    priority: f64,
    progress: usize,
    serial: usize,
    id: usize,
}
impl PartialEq for Entry {
    fn eq(&self, b: &Self) -> bool {
        self.serial == b.serial
    }
}
impl Eq for Entry {}
impl Ord for Entry {
    fn cmp(&self, b: &Self) -> Ordering {
        b.priority
            .total_cmp(&self.priority)
            .then(self.progress.cmp(&b.progress))
            .then(b.serial.cmp(&self.serial))
    }
}
impl PartialOrd for Entry {
    fn partial_cmp(&self, b: &Self) -> Option<Ordering> {
        Some(self.cmp(b))
    }
}
#[derive(Default)]
struct Side {
    nodes: Vec<Node>,
    pending: BinaryHeap<Entry>,
    seen: HashMap<Context, usize>,
    deferred: HashMap<(usize, Context), usize>,
    expanded: usize,
    stage: usize,
    stage_start: usize,
    serial: usize,
    best: usize,
}
impl Side {
    fn clean(&mut self) {
        while self
            .pending
            .peek()
            .is_some_and(|e| self.seen.get(&self.nodes[e.id].context) != Some(&e.id))
        {
            self.pending.pop();
        }
    }
    fn offer(
        &mut self,
        node: Node,
        direction: usize,
        length: usize,
        stats: &mut Stats,
    ) -> Option<usize> {
        if let Some(&old) = self.seen.get(&node.context) {
            if self.nodes[old].priority <= node.priority {
                stats.dominated_pruned += 1;
                return None;
            }
            if self.nodes[old].expanded {
                stats.reopened_states += 1;
            } else {
                stats.improved_pending += 1;
            }
        }
        let progress = if direction == 0 {
            node.context.depth
        } else {
            length - node.context.depth
        };
        let id = self.nodes.len();
        if self.nodes.is_empty()
            || progress
                > if direction == 0 {
                    self.nodes[self.best].context.depth
                } else {
                    length - self.nodes[self.best].context.depth
                }
        {
            self.best = id;
        }
        self.seen.insert(node.context.clone(), id);
        self.nodes.push(node);
        self.serial += 1;
        self.pending.push(Entry {
            priority: self.nodes[id].priority,
            progress,
            serial: self.serial,
            id,
        });
        Some(id)
    }
    fn widen(
        &mut self,
        c: &Config,
        direction: usize,
        length: usize,
        stats: &mut Stats,
        events: &mut Vec<usize>,
    ) {
        self.clean();
        if self.stage + 1 >= c.branch_widths.len()
            || (!self.pending.is_empty()
                && self.expanded - self.stage_start < c.branch_stage_expansions)
        {
            return;
        }
        self.stage += 1;
        self.stage_start = self.expanded;
        let width = c.branch_widths[self.stage];
        let mut ready: Vec<_> = self
            .deferred
            .iter()
            .filter(|((rank, _), _)| *rank <= width)
            .map(|(key, &id)| (key.clone(), id))
            .collect();
        ready.sort_by(|(a, ai), (b, bi)| {
            a.0.cmp(&b.0)
                .then(
                    self.nodes[*ai]
                        .priority
                        .total_cmp(&self.nodes[*bi].priority),
                )
                .then(ai.cmp(bi))
        });
        for (key, id) in ready {
            self.deferred.remove(&key);
            stats.deferred_promoted += 1;
            if let Some(id) = self.offer(self.nodes[id].clone(), direction, length, stats) {
                events.push(id);
            }
        }
    }
    fn path(&self, mut id: usize, reverse: bool) -> Vec<SavedStep> {
        let mut path = vec![];
        loop {
            let node = &self.nodes[id];
            if let Some(step) = &node.step {
                path.push(step.clone());
            }
            if let Some(parent) = node.parent {
                id = parent;
            } else {
                break;
            }
        }
        if !reverse {
            path.reverse();
        }
        path
    }
}
struct Candidate {
    state: Vec<u8>,
    cue: Option<usize>,
    step: Step,
    rank: [f64; 5],
}
pub(super) struct Bidirectional {
    sides: [Side; 2],
    stats: Stats,
    color_ids: Vec<usize>,
    length: usize,
    winner: Option<(usize, Option<usize>)>,
    status: &'static str,
    reverse_rows: HashMap<(usize, Option<usize>), Arc<Vec<Arc<RowBatch>>>>,
    forward_meetings: HashMap<Context, usize>,
    backward_meetings: HashMap<Context, usize>,
    events: Vec<usize>,
    backward_status: &'static str,
    infer_scramble: bool,
    inferred_opening: Option<(usize, String)>,
    blind_layer: Vec<Entry>,
    blind_frame: Option<usize>,
    blind_opening_floor: Option<usize>,
    // Only TemporalSearch may opt in, since it verifies the moves independently.
    pub(super) multi_frame_evidence: bool,
    // The final layer has at most BLIND_BEAM_WIDTH candidates. Record the
    // first failed check for each, without retaining colour or pose data.
    opening_rejections: Vec<serde_json::Value>,
    rejected_ids: Vec<usize>,
    last_reverse_index: Option<usize>,
}

fn root(state: Vec<u8>, depth: usize) -> Node {
    Node {
        context: Context {
            state,
            depth,
            cue: None,
        },
        priority: 0.,
        color_priority: 0.,
        parent: None,
        step: None,
        window: vec![],
        motion: MotionHistory::default(),
        expanded: false,
    }
}
fn rank_cmp(a: &[f64; 5], b: &[f64; 5]) -> Ordering {
    a.iter()
        .zip(b)
        .map(|(x, y)| x.total_cmp(y))
        .find(|v| *v != Ordering::Equal)
        .unwrap_or(Ordering::Equal)
}
fn held_step(frames: &[Prepared], index: usize, cue: Option<usize>) -> Step {
    let mut step = Step::hold(frames[index].frame, cue);
    if let Some(g) = frames[..index]
        .iter()
        .rev()
        .find(|p| !p.held)
        .and_then(|p| cue.and_then(|cue| p.geometry(cue)))
    {
        step.geometry_option_index = Some(g.bank_index);
        step.orientation_symmetry_index = (g.symmetry
            != super::orientations::tables().identity_index)
            .then_some(g.symmetry as u8);
    }
    step
}
fn has_layer_turn(moves: &[String]) -> bool {
    moves.iter().any(|name| !name.starts_with(['x', 'y', 'z']))
}
/// Corroborate the chosen view with a flat fit in the same camera orientation.
/// A real resting layer often fits a few degrees off zero. Pick the closest
/// flat view by rotation alone, before checking its sticker colors.
fn flat_witness<'a>(
    frame: &'a Prepared,
    selected: &'a prepared::Geometry,
) -> Option<&'a prepared::Geometry> {
    if selected.observations.len() < 12 {
        return None;
    }
    if selected.shape.axis.is_none() {
        return Some(selected);
    }
    // The pose fitter also treats cameras within eight degrees as one view.
    let minimum_similarity = 1. + 2. * 8_f64.to_radians().cos();
    frame.geometries.iter()
        .filter(|g| g.shape.axis.is_none() && g.observations.len() >= 12)
        .filter_map(|g| {
            let similarity = super::orientations::similarity(selected.rotation, g.rotation);
            (similarity >= minimum_similarity).then_some((g, similarity))
        })
        .max_by(|(_, a), (_, b)| a.total_cmp(b))
        .map(|(g, _)| g)
}

fn flat_agreement(t: &Tables, frame: &Prepared, geometry: &prepared::Geometry, state: &[u8], colors: &[usize]) -> Option<bool> {
    let flat = flat_witness(frame, geometry)?;
    let agrees = |view| frontier::color(t, view, state, colors).0 <= 0.15;
    Some(agrees(geometry) && (geometry.index == flat.index || agrees(flat)))
}

/// A moving layer can make two fits disagree on camera angle while both
/// independently assign the same physical stickers to the same detections.
/// This cross-check can bridge a gap between established opening and end
/// views. It cannot establish either boundary or override a color conflict.
fn corroborated_stickers(t: &Tables, frame: &Prepared, selected: &prepared::Geometry, state: &[u8], colors: &[usize]) -> bool {
    let expected = |face: usize| colors[state[t.geometry_positions[face]] as usize];
    let exact_colors = |g: &prepared::Geometry| g.observations.iter().all(|(face, costs)| {
        costs[expected(*face)] == 0. && costs.iter().filter(|&&value| value == 0.).count() == 1
    });
    if selected.shape.axis.is_none() || selected.observations.len() < 12 || !exact_colors(selected) {
        return false;
    }
    // Choose the independent view using only the detector-to-sticker mapping.
    let flat = frame.geometries.iter().filter(|g| g.shape.axis.is_none() && g.observations.len() >= 12)
        .filter_map(|g| {
            let mut shared = 0_u64;
            let mut different = 0;
            for (&a, &b) in selected.signature.iter().zip(&g.signature) {
                if a != b {
                    if a == 255 || b == 255 { return None; }
                    different += 1;
                } else if a != 255 {
                    shared |= 1_u64 << a;
                }
            }
            let count = shared.count_ones();
            let angle = super::orientations::similarity(selected.rotation, g.rotation);
            (count >= 12).then_some((count, different, angle, g))
        })
        .max_by(|a, b| a.0.cmp(&b.0).then(b.1.cmp(&a.1)).then_with(|| a.2.total_cmp(&b.2)));
    let Some((_, _, _, flat)) = flat else { return false; };
    exact_colors(flat) && selected.signature.iter().zip(&flat.signature)
        .all(|(&a, &b)| a == b || expected(a) == expected(b))
}

/// During a turn, several views can expose different subsets of the same
/// physical stickers. Follow sticker identities through the candidate moves,
/// so repeatedly seeing one face cannot add up to a twelve-sticker witness.
#[derive(Default)]
struct StickerWindow(std::collections::VecDeque<(u64, u64)>);

impl StickerWindow {
    // The witness covers the shortest qualifying suffix, including the
    // observations before the last sticker became visible. Return its start
    // and how many earlier views now belong to this witness.
    fn observe(&mut self, time: u64, stickers: u64) -> Option<(u64, usize)> {
        if self.0.back().is_some_and(|&(last, _)| time <= last) {
            self.0.clear();
        }
        if stickers.count_ones() < 8 {
            self.0.clear();
            return None;
        }
        while self.0.front().is_some_and(|&(start, _)| time - start > 120) {
            self.0.pop_front();
        }
        self.0.push_back((time, stickers));
        let mut mask = 0u64;
        for (earlier, &(start, seen)) in self.0.iter().rev().enumerate() {
            mask |= seen;
            if earlier >= 2 && mask.count_ones() >= 12 {
                return Some((start, earlier));
            }
        }
        None
    }
}

fn exact_stickers(t: &Tables, view: &prepared::Geometry, state: &[u8], colors: &[usize]) -> u64 {
    let mut mask = 0;
    for (face, costs) in &view.observations {
        let sticker = state[t.geometry_positions[*face]];
        if costs[colors[sticker as usize]] != 0. || costs.iter().filter(|&&v| v == 0.).count() != 1 {
            return 0;
        }
        mask |= 1u64 << sticker;
    }
    mask
}

/// Walk from either end while overlapping sticker identities and the camera
/// pose corroborate the same static view. Missing evidence ends the run.
fn static_pose_boundary<'a>(mut frames: impl Iterator<Item = &'a Prepared>) -> Option<usize> {
    let flat = |g: &&prepared::Geometry| g.index < 6 && g.shape.axis.is_none() && g.observations.len() >= 12;
    let first = frames.find(|p| !p.held && !p.geometry_flagged && p.geometries.iter().any(|g| flat(&g)))?;
    let mut end = first.frame;
    let minimum_similarity = 1. + 2. * 8_f64.to_radians().cos();
    for p in frames {
        let unchanged = !p.held && !p.geometry_flagged && first.geometries.iter().filter(flat).any(|a| {
            p.geometries.iter().filter(flat).any(|b| {
                if super::orientations::similarity(a.rotation, b.rotation) < minimum_similarity {
                    return false;
                }
                let mut matches = 0;
                for (face, colors) in &a.observations {
                    if let Ok(i) = b.observations.binary_search_by_key(face, |row| row.0) {
                        if !colors.iter().zip(&b.observations[i].1).any(|(&x, &y)| x == 0. && y == 0.) {
                            return false;
                        }
                        matches += 1;
                    }
                }
                matches >= 12
            })
        });
        if !unchanged { break; }
        end = p.frame;
    }
    Some(end)
}

impl Bidirectional {
    pub(super) fn exhausted_blind_states(&self) -> Option<usize> {
        (self.infer_scramble && self.backward_status == "exhausted").then_some(self.stats.evaluated_states)
    }
    pub(super) fn carry_blind_states(&mut self, evaluated: usize) {
        self.stats.evaluated_states += evaluated;
    }
    pub(super) fn has_winner(&self) -> bool {
        self.winner.is_some() || self.inferred_opening.is_some()
    }
    /// Start of the last corroborated cluster of flat solved views. This is the
    /// same boundary evidence used by the standalone Python search; no inference.
    pub(super) fn new(t: &Tables, c: &Config, frames: &[Prepared]) -> Option<Self> {
        let colors = t.colors(&c.scramble).ok()?;
        let color_ids: Vec<_> = colors
            .iter()
            .map(|s| COLORS.iter().position(|v| v == s).unwrap())
            .collect();
        let goals = t.solved_seeds(&c.scramble).ok()?;
        let mut cluster: Vec<usize> = vec![];
        let mut contradictory_views = 0;
        let mut last_clear = None;
        let max_gap = (0.15 * c.fps).round().max(2.) as usize;
        for index in (0..frames.len()).rev() {
            let p = &frames[index];
            if cluster
                .last()
                .is_some_and(|&j| frames[j].frame - p.frame > max_gap)
            {
                if cluster.len() >= 2 {
                    break;
                }
                cluster.clear();
            }
            if p.held || p.geometry_flagged {
                continue;
            }
            let mut flat_views = p.geometries.iter()
                .filter(|g| g.index < 6 && g.shape.axis.is_none() && g.observations.len() >= 12)
                .peekable();
            if flat_views.peek().is_some() {
                last_clear.get_or_insert(p.frame);
            }
            let closest = flat_views.flat_map(|g| goals.iter().map(|state| {
                frontier::color(t, g, state, &color_ids).0
            })).min_by(f64::total_cmp);
            if closest.is_some_and(|score| score <= 0.1) {
                cluster.push(index);
                contradictory_views = 0;
            } else if c.infer_scramble && closest.is_some_and(|score| score > 0.15) {
                // A near-solved face can look solved before the last turn. Two
                // clearly different views separate that episode from the finish.
                contradictory_views += 1;
                if contradictory_views >= 2 && !cluster.is_empty() { break; }
            } else if closest.is_some() {
                contradictory_views = 0;
            }
        }
        if cluster.len() < 2 {
            return None;
        }
        // A solved-looking episode before a clearly different tail is not a
        // valid endpoint for a video-only reconstruction.
        if c.infer_scramble && last_clear? - frames[cluster[0]].frame > max_gap {
            return None;
        }
        let anchor = if c.infer_scramble {
            // A partially visible cube may look solved before its last turn.
            // Skip only the stationary part of the corroborated final cluster.
            let latest = cluster[0];
            let stationary = static_pose_boundary(frames[..=latest].iter().rev())?;
            cluster.iter().take_while(|&&i| frames[i].frame >= stationary).last().copied()?
        } else {
            *cluster.last()?
        };
        let length = anchor + 1;
        let blind_opening_floor = if c.infer_scramble {
            frames[..length]
                .iter()
                .filter(|p| !p.held && !p.geometry_flagged && p.geometries.iter()
                    .any(|g| g.shape.axis.is_none() && g.observations.len() >= 12))
                .nth(1)
                .map(|p| p.frame)
                .map(|floor| floor.max(static_pose_boundary(frames[..length].iter()).unwrap_or(floor)))
        } else {
            None
        };
        let mut search = Self {
            sides: [Side::default(), Side::default()],
            stats: Stats::default(),
            color_ids,
            length,
            winner: None,
            status: "running",
            reverse_rows: HashMap::new(),
            forward_meetings: HashMap::new(),
            backward_meetings: HashMap::new(),
            events: vec![],
            backward_status: "running",
            infer_scramble: c.infer_scramble,
            inferred_opening: None,
            blind_layer: vec![],
            blind_frame: None,
            blind_opening_floor,
            multi_frame_evidence: false,
            opening_rejections: vec![],
            rejected_ids: vec![],
            last_reverse_index: None,
        };
        for goal in goals {
            if c.infer_scramble && !frames[length - 1].geometries.iter().any(|g| {
                g.index < 6 && g.shape.axis.is_none() && g.observations.len() >= 12
                    && frontier::color(t, g, &goal, &search.color_ids).0 <= 0.15
            }) {
                continue;
            }
            if let Some(id) =
                search.sides[1].offer(root(goal, length), 1, length, &mut search.stats)
            {
                search.events.push(id);
            }
        }
        Some(search)
    }
    /// Keep both indexes in sync. Dropping just the per-frame cache would
    /// leave the same row batches alive through the reverse index.
    pub(super) fn trim_verification_cache(&mut self, frames: &mut [Prepared]) {
        self.reverse_rows.retain(|&(index, _), _| frames[index].transitions_used.get());
        for frame in frames {
            if !frame.transitions_used.replace(false) {
                frame.orientation_cache.get_mut().clear();
            }
        }
    }

    // Every row is generated by the forward mechanical compiler, including its
    // shared turn, slice, rigid-camera and material-motion checks. Cache lazily.
    fn rows(
        &mut self,
        t: &Tables,
        frames: &[Prepared],
        index: usize,
        after: Option<usize>,
    ) -> Arc<Vec<Arc<RowBatch>>> {
        frames[index].transitions_used.set(true);
        if let Some(rows) = self.reverse_rows.get(&(index, after)) {
            return Arc::clone(rows);
        }
        let p = &frames[index];
        let mut result = vec![];
        if p.resolve_orientation {
            // The base endpoint is always allowed. Only a requested symmetry
            // variant needs the nearest-rotation check, and only within its own
            // fit bank. Preserve the original parent and base traversal order.
            let end = after.and_then(|index| p.geometry(index));
            let variants: Vec<_> = end.filter(|g| g.index >= 6).map_or_else(Vec::new, |end| {
                p.geometries.iter().filter(|g| g.bank_index == end.bank_index).collect()
            });
            for (&before, (_, prior, _)) in &p.orientation_parents {
                for base in p.geometries.iter().take_while(|g| g.index < 6) {
                    let endpoint = match end {
                        None if after.is_none() => base.index,
                        Some(g) if g.index == base.index => base.index,
                        Some(g) if g.index >= 6 && g.bank_index == base.bank_index => {
                            let closest = if let Some(prior) = prior {
                                if super::orientations::angle(*prior, base.rotation) <= 45. { continue; }
                                variants.iter().map(|v| (v.index, super::orientations::similarity(*prior, v.rotation)))
                                    .min_by(|a, b| b.1.total_cmp(&a.1)).map(|v| v.0)
                            } else if self.infer_scramble {
                                Some(g.index)
                            } else if p.rotation_limit.is_some() {
                                variants.iter().map(|v| (v.index, frontier::color(t, v, &t.identity, &self.color_ids).0))
                                    .min_by(|a, b| a.1.total_cmp(&b.1)).map(|v| v.0)
                            } else {
                                None
                            };
                            if closest != after { continue; }
                            g.index
                        }
                        _ => continue,
                    };
                    result.push(prepared::orientation_rows(t, p, before, endpoint));
                }
            }
        } else {
            let rows: Vec<_> = p
                .scoring_rows
                .values()
                .flatten()
                .filter_map(|&i| {
                    let row = &p.rows[i];
                    (!after.is_some_and(|a| a != row.after)).then(|| row.clone())
                })
                .collect();
            result.push(Arc::new(RowBatch {
                scoring_indices: (0..rows.len()).collect(),
                rows,
            }));
        }
        let rows = Arc::new(result);
        self.reverse_rows.insert((index, after), Arc::clone(&rows));
        rows
    }
    // Reverse rows share the known successor. Score it once per geometry, rank
    // row indices, then allocate the predecessor and its Step only when consumed.
    fn reverse_candidates<'a>(
        &mut self, t: &Tables, frames: &'a [Prepared], node: &'a Node,
    ) -> (bool, impl ExactSizeIterator<Item = Candidate> + 'a) {
        let index = node.context.depth - 1;
        let p = &frames[index];
        let rows = if p.held { Arc::new(vec![]) } else { profile_search!(rows, self.rows(t, frames, index, node.context.cue)) };
        let terminal = self.infer_scramble && index + 1 == self.length;
        let mut evidence = vec![None; p.geometry_lookup.len()];
        let mut ranked = Vec::new();
        let mut max_matches = 0;
        profile_search!(scoring, for (batch_index, batch) in rows.iter().enumerate() {
            for &row_index in &batch.scoring_indices {
                let row = &batch.rows[row_index];
                let g = p.geometry(row.after).unwrap();
                let Some(score) = *evidence[row.after].get_or_insert_with(|| {
                    if terminal && (row.after >= 6 || flat_agreement(t, p, g, &node.context.state, &self.color_ids) != Some(true)) {
                        return None;
                    }
                    frontier::reverse_evidence(t, p, g, &node.context.state, &self.color_ids)
                }) else { continue };
                let prior = p.previous.and_then(|i| {
                    if frames[i].flagged { return None; }
                    row.before.and_then(|cue| frames[i].geometry(cue))
                });
                let mut earlier_color = 0.;
                if prior.is_some() || (row.before.is_none() && !self.infer_scramble) {
                    let mut state = [0; 54];
                    for (target, &source) in row.sources.iter().enumerate() {
                        state[source] = node.context.state[target];
                    }
                    if row.before.is_none() && !self.infer_scramble && state.as_slice() != t.identity { continue; }
                    if let Some(g) = prior {
                        earlier_color = frontier::color(t, g, &state, &self.color_ids).0;
                        if !earlier_color.is_finite() { continue; }
                    }
                }
                max_matches = max_matches.max(score.count);
                let rank = [score.score, earlier_color, -(g.inliers as f64), g.p90, -(g.layer_inliers as f64)];
                ranked.push((batch_index, row_index, rank));
            }
        });
        let sparse = !ranked.is_empty() && p.color_evidence_threshold.is_some_and(|n| max_matches <= n);
        profile_search!(sort, ranked.sort_by(|a, b| rank_cmp(&a.2, &b.2)));
        if p.held { ranked.push((0, 0, [0.; 5])); }
        (sparse, ranked.into_iter().map(move |(batch, index_in_batch, rank)| {
            let (state, cue, step) = if p.held {
                (node.context.state.clone(), node.context.cue, held_step(frames, index, node.context.cue))
            } else {
                let row = &rows[batch].rows[index_in_batch];
                let mut state = vec![0; 54];
                for (target, &source) in row.sources.iter().enumerate() {
                    state[source] = node.context.state[target];
                }
                let score = evidence[row.after].flatten().unwrap();
                (state, row.before, score.step(p, p.geometry(row.after).unwrap(), row))
            };
            Candidate { state, cue, step, rank }
        }))
    }
    pub(super) fn run_backward(
        &mut self,
        t: &Tables,
        c: &Config,
        frames: &[Prepared],
        budget: usize,
    ) {
        if self.backward_status != "running" {
            return;
        }
        let direction = 1;
        for _ in 0..budget {
            if self.stats.evaluated_states >= c.state_limit {
                self.backward_status = "state_limit";
                break;
            }
            let entry = if self.infer_scramble {
                self.next_blind_entry(frames)
            } else {
                self.sides[1].widen(c, 1, self.length, &mut self.stats, &mut self.events);
                self.sides[1].clean();
                self.sides[1].pending.pop()
            };
            let Some(Entry { id, .. }) = entry else {
                self.backward_status = "exhausted";
                break;
            };
            let node = self.sides[1].nodes[id].clone();
            self.sides[1].nodes[id].expanded = true;
            if node.context.depth == 0 {
                if self.infer_scramble {
                    match self.infer_opening(t, frames, id, c.fps) {
                        Ok(scramble) => {
                            self.inferred_opening = Some((id, scramble));
                            self.backward_status = "solved";
                            return;
                        }
                        Err(reason) => {
                            self.rejected_ids.push(id);
                            self.opening_rejections.push(reason);
                        }
                    }
                }
                continue;
            }
            self.stats.evaluated_states += 1;
            self.sides[1].expanded += 1;
            let index = if direction == 0 {
                node.context.depth
            } else {
                node.context.depth - 1
            };
            let p = &frames[index];
            self.last_reverse_index = Some(index);
            let (sparse, mut ranked) = self.reverse_candidates(t, frames, &node);
            let flagged = p.flagged || c.expand_flagged_frames && sparse;
            let unrestricted = flagged || sparse;
            if flagged {
                self.stats.flagged_expanded_states += 1;
            }
            let mut contexts = HashSet::new();
            let mut moves = HashSet::new();
            let mut prior_rank = None;
            let mut admission = 0;
            profile_search!(admission, while let Some(candidate) = ranked.next() {
                self.stats.attempted_transitions += 1;
                let Candidate { state, cue, mut step, rank } = candidate;
                if self.blind_opening_floor.is_some_and(|floor| p.frame <= floor) && has_layer_turn(&step.state_moves) {
                    continue;
                }
                let context = Context {
                    depth: if direction == 0 {
                        node.context.depth + 1
                    } else {
                        node.context.depth - 1
                    },
                    state,
                    cue,
                };
                // A slightly tilted fit can win the color tie but be unreachable
                // from the aligned opening. Check before deduplicating by move,
                // while another fit for the same move can still be admitted.
                if self.infer_scramble && !p.held {
                    if let Some(first) = p.previous.filter(|&j| frames[j].previous.is_none()) {
                        let rows = self.rows(t, frames, first, cue);
                        let stationary = self.blind_opening_floor.is_some_and(|floor| frames[first].frame <= floor);
                        if !rows.iter().any(|batch| batch.scoring_indices.iter().any(|&i| {
                            !stationary || !has_layer_turn(&batch.rows[i].moves)
                        })) { continue; }
                    }
                }
                if contexts.contains(&context) || !flagged && moves.contains(&step.state_moves) {
                    continue;
                }
                contexts.insert(context.clone());
                moves.insert(step.state_moves.clone());
                let sibling = contexts.len();
                if prior_rank.is_none_or(|old| rank_cmp(&old, &rank) != Ordering::Equal) {
                    admission = sibling;
                    prior_rank = Some(rank);
                }
                let preserve = c.preserve_hold && step.state_moves.is_empty();
                if !unrestricted && !preserve && admission > *c.branch_widths.last().unwrap() {
                    // Stable rank order makes every subsequent admission at
                    // least this large. Only a preserved hold could bypass it.
                    if !c.preserve_hold {
                        self.stats.attempted_transitions += ranked.len();
                        break;
                    }
                    continue;
                }
                let mut window = node.window.clone();
                if !flagged && (step.color_match_count > 0 || !window.is_empty()) {
                    if window.len() == 8 {
                        window.remove(0);
                    }
                    window.push((step.color_forbidden_count, step.color_match_count));
                }
                let (misses, total) = window.iter().fold((0, 0), |(a, b), (c, d)| (a + c, b + d));
                let rate = (total > 0).then(|| misses as f64 / total as f64);
                let penalty = if window.len() == 8 {
                    c.mismatch_window_weight * rate.unwrap_or(0.)
                } else {
                    0.
                };
                let color_priority = if self.infer_scramble {
                    let weight = step.color_match_count.min(12) as f64 / 12.;
                    let evidence_cost = if p.held { 0. } else if flagged { 0.18 }
                        else { weight * step.color_error + (1. - weight) * 0.18 };
                    node.color_priority + evidence_cost + 0.005 * step.state_moves.len() as f64
                } else if flagged {
                    node.color_priority
                } else {
                    0.5 * step.color_error + penalty
                };
                let ratio =
                    required_tps_ratio(step.angular_travel_degrees, step.rotation_budget_degrees);
                let motion = if c.motion_cost_weight > 0. {
                    node.motion.with_ratio(ratio)
                } else {
                    MotionHistory::default()
                };
                let motion_penalty = motion.penalty(c.motion_cost_weight);
                let priority = color_priority + motion_penalty + if self.infer_scramble { 0.18 * rank[1] } else { 0. };
                step.sibling_rank = sibling;
                step.pose_flagged = flagged;
                step.branch_cutoff_bypassed = unrestricted;
                step.window_mismatch_rate = rate;
                step.window_mismatch_penalty = penalty;
                step.queue_priority = priority;
                if c.motion_cost_weight > 0. {
                    step.recent_motion_penalty = Some(motion_penalty);
                    step.required_tps_ratio = Some(ratio);
                }
                let child = Node {
                    context: context.clone(),
                    priority,
                    color_priority,
                    parent: Some(id),
                    step: Some(SavedStep::new(step, c.diagnostics)),
                    window,
                    motion,
                    expanded: false,
                };
                let side = &mut self.sides[direction];
                if !self.infer_scramble && !unrestricted && !preserve && admission > c.branch_widths[side.stage] {
                    let key = (admission, context);
                    if side
                        .deferred
                        .get(&key)
                        .is_none_or(|&old| side.nodes[old].priority > priority)
                    {
                        let id = side.nodes.len();
                        side.nodes.push(child);
                        side.deferred.insert(key, id);
                    }
                } else {
                    if let Some(id) = side.offer(child, direction, self.length, &mut self.stats) {
                        self.events.push(id);
                    }
                }
            });
            self.stats.peak_pending = self
                .stats
                .peak_pending
                .max(self.sides.iter().map(|s| s.pending.len()).sum());
        }
        self.stats.branch_stage = self.sides[1].stage;
        if self.stats.evaluated_states >= c.state_limit {
            self.backward_status = "state_limit";
        }
    }

    /// With no target opening, prioritize a bounded set at every frame. A
    /// locally ambiguous suffix should not absorb the entire search budget.
    fn next_blind_entry(&mut self, frames: &[Prepared]) -> Option<Entry> {
        if self.blind_layer.is_empty() {
            if let Some(index) = self.blind_frame.take() {
                self.reverse_rows.clear();
                frames[index].orientation_cache.borrow_mut().clear();
                frames[index].mechanical_cache.borrow_mut().clear();
            }
            let side = &mut self.sides[1];
            for _ in 0..BLIND_BEAM_WIDTH {
                side.clean();
                let Some(entry) = side.pending.pop() else { break };
                self.blind_layer.push(entry);
            }
            side.pending.clear();
            side.seen.clear();
            self.blind_frame = self.blind_layer.first()
                .and_then(|entry| side.nodes[entry.id].context.depth.checked_sub(1));
            self.blind_layer.reverse();
        }
        self.blind_layer.pop()
    }

    fn infer_opening(&self, t: &Tables, frames: &[Prepared], id: usize, fps: f64) -> Result<String, serde_json::Value> {
        use serde_json::json;
        let nodes = &self.sides[1].nodes;
        let mut node = &nodes[id];
        let mut moves = Vec::new();
        let mut first_turn = false;
        let mut opening = 0;
        let mut matches = 0;
        let mut conflicts = 0;
        // Disjoint reasons a frame between two accepted observations did not
        // support this candidate. Reset whenever the path is corroborated.
        #[derive(Default, serde::Serialize)]
        struct Unsupported {
            held: usize,
            geometry_flagged: usize,
            missing_geometry: usize,
            unconfirmed_view: usize,
            color_conflict: usize,
        }
        let mut skipped = Unsupported::default();
        let mut last_support: Option<&Prepared> = None;
        let mut gaps = Vec::new();
        let mut recent = StickerWindow::default();
        let anchor = self.anchor_frame(frames);
        let max_gap = (0.5 * fps).ceil() as usize;
        while let Some(parent) = node.parent.map(|id| &nodes[id]) {
            let step = node.step.as_ref().ok_or_else(|| json!({"reason":"missing_step"}))?;
            let frame = &frames[node.context.depth];
            first_turn |= has_layer_turn(step.moves());
            if first_turn && opening < 2 {
                return Err(json!({"reason":"opening_support","matches":opening,"at_ms":frame.timestamp_ms}));
            }
            moves.extend(step.moves());
            let view = step.geometry().and_then(|index| frame.geometry(index));
            if frame.held || frame.geometry_flagged || view.is_none() {
                recent.0.clear();
            }
            if frame.held {
                skipped.held += 1;
            } else if frame.geometry_flagged {
                skipped.geometry_flagged += 1;
            } else if let Some(geometry) = view {
                let agrees = flat_agreement(t, frame, geometry, &parent.context.state, &self.color_ids);
                let interior = agrees.is_none() && first_turn && frame.frame != anchor;
                let combined = match frame.timestamp_ms {
                    Some(ms) if self.multi_frame_evidence && interior && !frame.flagged =>
                        recent.observe(ms, exact_stickers(t, geometry, &parent.context.state, &self.color_ids)),
                    _ => {
                        recent.0.clear();
                        None
                    }
                };
                let bridge = combined.is_some() || interior &&
                    corroborated_stickers(t, frame, geometry, &parent.context.state, &self.color_ids);
                if agrees == Some(true) || bridge {
                    if let Some(previous) = last_support {
                        let start = combined.map(|(start, _)| start).or(frame.timestamp_ms);
                        let too_far = match (frame.timestamp_ms, previous.timestamp_ms, start) {
                            (Some(now), Some(then), Some(first)) => now < then || first.saturating_sub(then) > 500,
                            _ => frame.frame - previous.frame > max_gap,
                        };
                        if too_far {
                            if let Some((_, earlier)) = combined {
                                skipped.unconfirmed_view = skipped.unconfirmed_view.saturating_sub(earlier);
                            }
                            gaps.push(json!({"reason":"support_gap","from_ms":previous.timestamp_ms,
                                "at_ms":start,"limit_ms":500,"skipped":skipped}));
                        }
                    }
                    skipped = Unsupported::default();
                    last_support = Some(frame);
                    if !bridge {
                        matches += 1;
                        opening += usize::from(!first_turn);
                    }
                } else if agrees == Some(false) {
                    conflicts += 1;
                    skipped.color_conflict += 1;
                } else {
                    skipped.unconfirmed_view += 1;
                }
            } else {
                skipped.missing_geometry += 1;
            }
            node = parent;
        }
        // Retain the first rejection for the retry policy, but report every
        // unsupported interval even when the user has disabled retries.
        if !gaps.is_empty() {
            let mut first = gaps.remove(0);
            if !gaps.is_empty() {
                first["additional_gaps"] = serde_json::Value::Array(gaps);
            }
            return Err(first);
        }
        if !first_turn {
            return Err(json!({"reason":"no_turn"}));
        }
        if matches < 2 * conflicts {
            return Err(json!({"reason":"color_conflict","matches":matches,"conflicts":conflicts}));
        }
        if last_support.map(|p| p.frame) != Some(anchor) {
            return Err(json!({"reason":"anchor_mismatch","at_ms":last_support.and_then(|p| p.timestamp_ms)}));
        }
        let colors: Vec<String> = self.color_ids.iter().map(|&id| COLORS[id].into()).collect();
        if t.solved(&nodes[id].context.state, &colors) {
            return Err(json!({"reason":"solved_opening"}));
        }
        let mut scramble = t.solved_orientation(&node.context.state).ok_or_else(|| json!({"reason":"end_orientation"}))?;
        scramble.extend(moves.into_iter().rev().map(|name| inverse_move(name)));
        Ok(scramble.join(" "))
    }
    pub(super) fn run(
        &mut self,
        forward: &mut frontier::Frontier,
        t: &Tables,
        c: &Config,
        frames: &[Prepared],
        budget: usize,
    ) {
        if self.status != "running" {
            return;
        }
        let limit = forward.stats.evaluated_states + self.stats.evaluated_states + budget;
        while forward.stats.evaluated_states + self.stats.evaluated_states < limit {
            if forward.stats.evaluated_states >= c.state_limit
                && self.stats.evaluated_states >= c.state_limit {
                self.status = "state_limit";
                break;
            }
            let f_running = !matches!(
                forward.status.as_str(),
                "exhausted" | "state_limit" | "solved" | "already_solved"
            );
            let b_running = self.backward_status == "running";
            if !f_running && !b_running {
                self.status = if forward.status == "state_limit" || self.backward_status == "state_limit" {
                    "state_limit"
                } else { "exhausted" };
                break;
            }
            if f_running
                && (!b_running || forward.stats.evaluated_states <= self.stats.evaluated_states)
            {
                forward.run(t, c, frames, true, 1);
                for id in forward.take_meeting_events() {
                    let (depth, state, cue) = forward.node_context(id).unwrap();
                    let context = Context {
                        depth,
                        state: state.to_vec(),
                        cue,
                    };
                    self.forward_meetings.entry(context.clone()).or_insert(id);
                    if let Some(&other) = self.backward_meetings.get(&context) {
                        self.winner = Some((id, Some(other)));
                        self.status = "solved";
                        break;
                    }
                }
                if let Some(id) = forward.winner {
                    self.winner = Some((id, None));
                    self.status = "solved";
                }
            } else {
                self.run_backward(t, c, frames, 1);
                for id in self.take_events() {
                    let context = &self.sides[1].nodes[id].context;
                    self.backward_meetings.entry(context.clone()).or_insert(id);
                    if let Some(&other) = self.forward_meetings.get(context) {
                        self.winner = Some((other, Some(id)));
                        self.status = "solved";
                        break;
                    }
                }
            }
            if self.status != "running" {
                break;
            }
        }
        if self.status == "running"
            && forward.stats.evaluated_states >= c.state_limit
            && self.stats.evaluated_states >= c.state_limit
        {
            self.status = "state_limit";
        }
    }
    pub(super) fn take_events(&mut self) -> Vec<usize> {
        std::mem::take(&mut self.events)
    }
    pub(super) fn anchor_depth(&self) -> usize {
        self.length
    }
    pub(super) fn anchor_frame(&self, frames: &[Prepared]) -> usize {
        frames[self.length - 1].frame
    }
    pub(super) fn node(&self, id: usize) -> Option<(usize, &[u8], Option<usize>)> {
        self.sides[1]
            .nodes
            .get(id)
            .map(|n| (n.context.depth, n.context.state.as_slice(), n.context.cue))
    }
    pub(super) fn node_path(&self, id: usize) -> Option<Vec<SavedStep>> {
        self.sides[1].nodes.get(id)?;
        Some(self.sides[1].path(id, true))
    }
    pub(super) fn fragment(&self, mut id:usize)->Option<serde_json::Value>{
        let root=self.sides[1].nodes.get(id)?;let depth=root.context.depth;let state=root.context.state.clone();let cue=root.context.cue;
        let mut steps=vec![];
        while let Some(parent)=self.sides[1].nodes.get(id)?.parent {
            let node=&self.sides[1].nodes[id];let after=&self.sides[1].nodes[parent];
            let mut step=serde_json::to_value(node.step.as_ref()?).ok()?;
            let bank=step["geometry_option_index"].as_u64().map(|n|n as usize);
            let selected=bank.map(|bank|step["orientation_symmetry_index"].as_u64().map_or(bank,|sym|6+24*bank+sym as usize));
            step["state_after"]=serde_json::to_value(&after.context.state).ok()?;
            step["cue_after"]=after.context.cue.or(selected).into();steps.push(step);id=parent;
        }
        Some(serde_json::json!({"depth":depth,"state":state,"cue":cue,"steps":steps}))
    }
    pub(super) fn backward_snapshot(&self, frames: &[Prepared]) -> serde_json::Value {
        serde_json::json!({"status":self.backward_status,"stats":self.stats,"search_direction":"bidirectional",
            "frames_received":frames.len(),"frames_prepared":frames.len(),"frames_searchable":frames.len(),
            "pending":self.sides[1].pending.len(),"deferred":self.sides[1].deferred.len(),"blocked":0,"ended":true,
            "steps":[],"solved_frame_index":null,"solved_anchor_frame":frames[self.length-1].frame})
    }
    // Keep the moves out of opening_diagnostic. That object is also exported
    // and logged on the web. A partial path must never acquire solved status.
    fn review_suffix(&self, t: &Tables, frames: &[Prepared], result: &mut serde_json::Value) {
        use serde_json::json;
        let nodes = &self.sides[1].nodes;
        let mut ids = self.rejected_ids.clone();
        if ids.is_empty() {
            ids.push(self.sides[1].best);
        }
        let paths: Vec<_> = ids.iter().map(|&id| {
            let mut path = Vec::new();
            let mut cursor = id;
            while let Some(parent) = nodes[cursor].parent {
                path.push(cursor);
                cursor = parent;
            }
            path
        }).collect();
        let Some(first) = paths.first() else { return };
        let Some(end) = frames[self.length - 1].timestamp_ms else { return };
        let mut evidence = Vec::new();
        let mut last = end;
        let mut start = end;
        let mut moves = Vec::new();
        let mut connected = true;
        let mut conflicts_since_match = 0;
        let mut boundary = None;
        let mut weak = None;
        // Compare colours in physical space. A different whole-cube orientation
        // or two indistinguishable stickers must not break a common suffix.
        let same = |a: &[u8], b: &[u8]| {
            let color = |s: &[u8], i: usize| self.color_ids[s[t.geometry_positions[i]] as usize];
            a == b || super::orientations::tables().face_permutations.iter().any(|perm|
                (0..54).all(|i| color(a, i) == color(b, perm[i])))
        };
        for (index, &id) in first.iter().enumerate().rev() {
            let node = &nodes[id];
            let frame = &frames[node.context.depth];
            let (Some(ms), Some(parent), Some(step)) = (frame.timestamp_ms, node.parent, node.step.as_ref()) else { return };
            let state = &nodes[parent].context.state;
            let view = step.geometry().and_then(|idx| frame.geometry(idx));
            let score = view.map(|g| frontier::color(t, g, state, &self.color_ids));
            let check = if frame.held { "held" }
                else if frame.geometry_flagged { "geometry_flagged" }
                else if let Some(g) = view {
                    match flat_agreement(t, frame, g, state, &self.color_ids) {
                        Some(true) => "match",
                        Some(false) => "color_conflict",
                        None => "unconfirmed_view",
                    }
                } else { "missing_geometry" };
            let supported = check == "match";
            if matches!(check, "color_conflict" | "missing_geometry" | "geometry_flagged") {
                weak.get_or_insert(ms);
            }
            // A bounded, chronological trace for candidate one (no stickers, moves or pixels).
            if index < 1800 {
                let (_, exact, confused, conflicts) = score.unwrap_or_default();
                evidence.push(json!({"ms":ms, "check":check,"exact":exact,"confused":confused,
                    "conflicts":conflicts,"turn":has_layer_turn(step.moves())}));
            }
            if !connected { continue; }
            // A single flat fit may disagree in mid-turn. Only bridge it
            // between two matching views, never across a second conflict.
            conflicts_since_match += usize::from(check == "color_conflict");
            if ms > last || last - ms > 500 || conflicts_since_match >= 2 {
                connected = false;
                boundary = Some(ms);
                continue;
            }
            if supported {
                conflicts_since_match = 0;
                last = ms;
                start = ms;
            }
            if !paths[1..].iter().all(|path| path.get(index).is_some_and(|&other|
                same(&node.context.state, &nodes[other].context.state))) {
                connected = false;
                boundary = Some(ms);
                continue;
            }
            if !step.moves().is_empty() {
                moves.push(json!({"ms":ms, "moves":step.moves()}));
            }
        }
        evidence.reverse();
        let detail = &mut result["opening_diagnostic"];
        detail["frames"] = evidence.into();
        detail["truncated"] = (first.len() > 1800).into();
        detail["boundary_ms"] = boundary.into();
        detail["last_weak_ms"] = weak.into();
        moves.retain(|row| row["ms"].as_u64().is_some_and(|ms| ms > start));
        if !moves.iter().any(|row| row["moves"].as_array().is_some_and(|names| names.iter()
            .any(|m| m.as_str().is_some_and(|s| !s.starts_with(['x','y','z']))))) { return; }
        moves.reverse();
        result["partial_review"] = json!({"from_ms":start,"to_ms":end,"candidates":ids.len(),"steps":moves});
    }

    pub(super) fn inferred_snapshot(&self, t: &Tables, frames: &[Prepared]) -> serde_json::Value {
        let mut result = self.backward_snapshot(frames);
        result["search_direction"] = "reverse".into();
        result["stats"]["furthest_frames"] = (self.length - self.sides[1].nodes[self.sides[1].best].context.depth).into();
        if let Some((id, scramble)) = &self.inferred_opening {
            let path = self.sides[1].path(*id, true);
            result["solved_frame_index"] = path.iter().rev().find(|step| !step.moves().is_empty()).map(SavedStep::frame_index).into();
            result["steps"] = serde_json::to_value(path).unwrap();
            result["inferred_scramble"] = scramble.clone().into();
        } else if self.backward_status != "running" {
            result["inference_failure"] = "no_supported_opening".into();
            result["opening_diagnostic"] = serde_json::json!({
                "anchor_ms": frames[self.length - 1].timestamp_ms,
                "last_reverse_ms": self.last_reverse_index.and_then(|i| frames[i].timestamp_ms),
                "rejections": self.opening_rejections,
            });
            self.review_suffix(t, frames, &mut result);
        }
        result
    }
    pub(super) fn snapshot(
        &self,
        forward: &frontier::Frontier,
        frames: &[Prepared],
    ) -> serde_json::Value {
        let mut result = forward.snapshot(frames, 0, true);
        let stats = result["stats"].as_object_mut().unwrap();
        let back = serde_json::to_value(&self.stats).unwrap();
        for key in [
            "evaluated_states",
            "attempted_transitions",
            "dominated_pruned",
            "reopened_states",
            "improved_pending",
            "deferred_promoted",
            "unsolved_endpoints",
            "flagged_expanded_states",
        ] {
            stats.insert(
                key.into(),
                (stats[key].as_u64().unwrap() + back[key].as_u64().unwrap()).into(),
            );
        }
        stats.insert(
            "branch_stage".into(),
            forward
                .stats
                .branch_stage
                .max(self.stats.branch_stage)
                .into(),
        );
        stats.insert(
            "peak_pending".into(),
            (forward.stats.peak_pending + self.stats.peak_pending).into(),
        );
        stats.insert(
            "forward_expanded".into(),
            forward.stats.evaluated_states.into(),
        );
        stats.insert(
            "backward_expanded".into(),
            self.stats.evaluated_states.into(),
        );
        let winner = self.winner.or_else(|| forward.winner.map(|id| (id, None)));
        result["status"] = if winner.is_some() {
            "solved"
        } else {
            self.status
        }
        .into();
        result["search_direction"] = "bidirectional".into();
        result["solved_anchor_frame"] = frames[self.length - 1].frame.into();
        result["pending"] =
            (result["pending"].as_u64().unwrap() + self.sides[1].pending.len() as u64).into();
        result["deferred"] =
            (result["deferred"].as_u64().unwrap() + self.sides[1].deferred.len() as u64).into();
        if let Some((id, backward)) = winner {
            let mut path = forward.node_path(id).unwrap();
            if let Some(backward) = backward {
                path.extend(self.sides[1].path(backward, true));
            }
            result["solved_frame_index"] = path.last().map(SavedStep::frame_index).into();
            result["furthest_admitted_frames"] = path.len().into();
            let depth = forward.node_context(id).unwrap().0;
            result["join_frame_index"] = if backward.is_some() {
                depth.checked_sub(1).map(|i| frames[i].frame).into()
            } else {
                serde_json::Value::Null
            };
            result["steps"] = serde_json::to_value(path).unwrap();
        }
        result
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::move_search::{Engine, Frame};

    fn inputs(scramble: &str) -> (Config, Vec<Frame>) {
        let t = Tables::load();
        let colors = t.colors(scramble).unwrap();
        let goal = t.solved_seeds(scramble).unwrap().remove(0);
        let frames = (0..4)
            .map(|sequence| {
                let state = if sequence == 0 { &t.identity } else { &goal };
                let colors = t
                    .geometry_positions
                    .iter()
                    .map(|&position| colors[state[position] as usize].clone())
                    .collect();
                Frame {
                    timestamp_ms: None,
                    sequence,
                    frame: sequence * 2,
                    bank: vec![crate::Fit {
                        axis: 0,
                        params: [0.; 8],
                        angles: [0.; 3],
                        score: 0.,
                        recovery_score_components: None,
                        source: "bidirectional test".into(),
                        flat_fallback: true,
                        metrics: crate::Metrics {
                            inlier_count: 54,
                            keypoint_inlier_count: 54,
                            ..Default::default()
                        },
                        nearest: (0..54).collect(),
                        valid: vec![true; 54],
                        assignment_objects: vec![],
                        assignment_projected: vec![],
                        assignment_classes: vec![],
                    }],
                    colors,
                    landmark_count: Some(54),
                    flagged: Some(false),
                    geometry_flagged: Some(false),
                }
            })
            .collect();
        (
            Config {
                scramble: scramble.into(),
                fps: 60.,
                bidirectional: true,
                motion_cost_weight: 0.025,
                state_limit: 10000,
                ..Config::default()
            },
            frames,
        )
    }
    fn finish(engine: &mut Engine, budget: usize) -> serde_json::Value {
        for _ in 0..10000 {
            engine.advance(budget);
            if engine.snapshot()["status"] != "running" {
                return engine.snapshot();
            }
        }
        panic!("search did not terminate");
    }

    #[test]
    fn articulated_view_requires_a_nearby_flat_witness_with_enough_stickers() {
        let (config, frames) = inputs("R");
        let mut frame = prepared::compile(&Tables::load(), &config, &frames[0]).unwrap();
        let mut chosen = frame.geometries[0].clone();
        chosen.index = 1;
        chosen.shape = super::super::routes::Shape::new(0, [2., 0., 0.]);
        assert!(flat_witness(&frame, &chosen).is_some());

        frame.geometries[0].rotation = crate::math::rodrigues([0., 0., 45_f64.to_radians()]).0;
        assert!(flat_witness(&frame, &chosen).is_none());
        frame.geometries[0].rotation = chosen.rotation;
        frame.geometries[0].observations.truncate(11);
        assert!(flat_witness(&frame, &chosen).is_none());
    }

    #[test]
    fn partial_views_need_distinct_stickers_in_one_uninterrupted_window() {
        let mut window = StickerWindow::default();
        let face = (1 << 9) - 1;
        for ms in [0, 33, 67, 100] {
            assert_eq!(window.observe(ms, face), None);
        }
        assert_eq!(window.observe(133, face << 3), Some((67, 2)));
        assert_eq!(window.observe(167, 0), None); // A conflicting or ambiguous color resets the window.
        assert_eq!(window.observe(200, face), None);
        assert_eq!(window.observe(233, face << 3), None);
        assert_eq!(window.observe(400, face << 3), None);
    }

    #[test]
    fn partial_confirmation_covers_the_contributing_samples_only() {
        let mut window = StickerWindow::default();
        let face = (1 << 9) - 1;
        for ms in [9807, 9840, 9873] {
            assert_eq!(window.observe(ms, face), None);
        }
        assert_eq!(window.observe(9907, face << 5), Some((9840, 2)));
        assert_eq!(window.observe(9907, face), None); // Repeated timestamps cannot add evidence.
    }

    #[test]
    fn tinted_stickers_cost_half_but_cannot_validate_a_swapped_face_pair() {
        let (_, frames) = inputs("");
        let config = Config { infer_scramble: true, ..Config::default() };
        let t = Tables::load();
        let colors: Vec<_> = t.colors(&config.scramble).unwrap().iter()
            .map(|name| COLORS.iter().position(|color| color == name).unwrap()).collect();
        let score = |view: &Frame, config: &Config| {
            let frame = prepared::compile(&t, config, view).unwrap();
            let geometry = &frame.geometries[0];
            let (_, exact, confused, conflicts) = frontier::color(&t, geometry, &t.identity, &colors);
            (exact, confused, conflicts, flat_agreement(&t, &frame, geometry, &t.identity, &colors))
        };
        for (expected, detected) in [("orange", "yellow"), ("yellow", "orange"),
                                     ("green", "blue"), ("blue", "green")] {
            let mut view = frames[0].clone();
            *view.colors.iter_mut().find(|name| *name == expected).unwrap() = detected.into();
            assert_eq!(score(&view, &config), (53, 1, 0, Some(true)));
            if expected != "yellow" {
                assert_eq!(score(&view, &Config::default()), (53, 0, 1, Some(true)));
            }
        }
        let mut view = frames[0].clone();
        for name in &mut view.colors {
            match name.as_str() {
                "green" => *name = "blue".into(),
                "blue" => *name = "green".into(),
                _ => {}
            }
        }
        assert_eq!(score(&view, &config), (36, 18, 0, Some(false)));
        view.colors.fill("red".into());
        assert_eq!(score(&view, &config), (9, 9, 36, Some(false)));
    }

    #[test]
    fn intermediate_sticker_witness_rejects_wrong_colors_and_duplicate_evidence() {
        let (config, frames) = inputs("");
        let t = Tables::load();
        let mut frame = prepared::compile(&t, &config, &frames[0]).unwrap();
        let colors: Vec<_> = t.colors("").unwrap().iter()
            .map(|name| COLORS.iter().position(|color| color == name).unwrap()).collect();
        let color = |face: usize| colors[t.identity[t.geometry_positions[face]] as usize];
        let same = (1..54).find(|&i| color(i) == color(0)).unwrap();
        let other = (1..54).find(|&i| color(i) != color(0)).unwrap();
        let mut chosen = frame.geometries[0].clone();
        chosen.shape = super::super::routes::Shape::new(0, [25., 0., 0.]);
        chosen.rotation = crate::math::rodrigues([0., 0., 25_f64.to_radians()]).0;
        chosen.signature.swap(0, same);
        assert!(flat_witness(&frame, &chosen).is_none());
        assert!(corroborated_stickers(&t, &frame, &chosen, &t.identity, &colors));
        chosen.signature.swap(0, other);
        assert!(!corroborated_stickers(&t, &frame, &chosen, &t.identity, &colors));
        chosen.signature.swap(0, other);
        let saved = frame.geometries[0].observations[0];
        assert_eq!(exact_stickers(&t, &frame.geometries[0], &t.identity, &colors).count_ones(), 54);
        frame.geometries[0].observations[0].1 = [0.; 6];
        assert_eq!(exact_stickers(&t, &frame.geometries[0], &t.identity, &colors), 0);
        assert!(!corroborated_stickers(&t, &frame, &chosen, &t.identity, &colors));
        frame.geometries[0].observations[0] = saved;
        chosen.signature.fill(0);
        frame.geometries[0].signature.fill(0);
        assert!(!corroborated_stickers(&t, &frame, &chosen, &t.identity, &colors));
    }

    #[test]
    fn blind_boundaries_use_the_observed_opening_and_separate_a_nearby_earlier_solved_episode() {
        let (_, frames) = inputs("R");
        let mut engine = Engine::new(Config { fps: 60., infer_scramble: true, ..Config::default() }).unwrap();
        // Three unchanged opening frames, two solved-looking views, two clearly
        // scrambled views, then two actual solved views, all within 150 ms.
        for (sequence, view) in [0, 0, 0, 1, 1, 0, 0, 1, 1].into_iter().enumerate() {
            let mut frame = frames[view].clone();
            frame.sequence = sequence;
            frame.frame = sequence;
            engine.push(frame).unwrap();
        }
        engine.end().unwrap();
        let search = engine.bidirectional.as_ref().unwrap();
        assert_eq!(search.blind_opening_floor, Some(2));
        assert_eq!(search.anchor_frame(&engine.frames), 7);
    }

    #[test]
    fn reverse_anchor_keeps_visible_changes_inside_a_solved_looking_cluster() {
        let (_, frames) = inputs("R");
        let mut engine = Engine::new(Config { fps: 60., infer_scramble: true, ..Config::default() }).unwrap();
        for (sequence, view) in [0, 0, 1, 1, 1, 1].into_iter().enumerate() {
            let mut frame = frames[view].clone();
            frame.sequence = sequence;
            frame.frame = sequence;
            if sequence == 2 || sequence == 3 {
                // A single conflicting sticker still passes the aggregate solved
                // threshold, but the final static frames visibly differ from it.
                frame.colors[0] = if frame.colors[0] == "white" { "blue" } else { "white" }.into();
            }
            engine.push(frame).unwrap();
        }
        engine.end().unwrap();
        assert_eq!(engine.bidirectional.as_ref().unwrap().anchor_frame(&engine.frames), 4);
    }

    #[test]
    fn video_only_search_infers_the_opening_from_the_solved_end() {
        let (_, mut frames) = inputs("R");
        frames.insert(1, frames[0].clone());
        for resolve_orientation_ambiguity in [false, true] {
            let mut engine = Engine::new(Config {
                fps: 60., infer_scramble: true, state_limit: 1000, diagnostics: false, branch_widths: vec![1, 3],
                resolve_orientation_ambiguity, max_rotation_tps: Some(20.), postprocess_identity_loops: true,
                ..Config::default()
            }).unwrap();
            for (sequence, mut frame) in frames.iter().cloned().enumerate() {
                frame.sequence = sequence;
                frame.frame = sequence * 2;
                engine.push(frame).unwrap();
                engine.advance(128);
                assert_eq!(engine.snapshot()["status"], "waiting_for_frames");
            }
            engine.end().unwrap();
            let result = finish(&mut engine, 16);
            assert_eq!(result["status"], "solved", "{result}");
            assert_eq!(result["inferred_scramble"], "R");
            assert_eq!(result["postprocess"]["enabled"], true);
            assert!(result["postprocess"]["error"].is_null());
            assert_eq!(result["solved_frame_index"], 4);
            assert_eq!(result["deferred"], 0);
            assert_eq!(result["steps"][2]["state_moves"], serde_json::json!(["R'"]));
        }
    }

    #[test]
    fn video_only_gap_replays_hidden_turns_on_the_full_source_clock() {
        // Fully observed openings isolate the bridge with a single branch.
        // In the fourth clip the camera sees only 26 stickers at the start;
        // the default three-way beam agrees on the same unsupported span.
        for (scramble, width) in [("U2", 1), ("R U", 1), ("F R U", 1), ("R U", 3)] {
            let (_, frames) = inputs(scramble);
            let mut engine = Engine::new(Config {
                fps: 1000., max_tps: 54., infer_scramble: true, skip_failed_spans: true,
                expand_flagged_frames: true, state_limit: 3000, branch_widths: vec![width],
                ..Config::default()
            }).unwrap();
            for sequence in 0..24 {
                let mut frame = match sequence {
                    0..=3 => frames[0].clone(),
                    9 if scramble == "F R U" => inputs("F R").1.remove(0),
                    14 if scramble == "F R U" => inputs("F").1.remove(0),
                    4..=20 => Frame::default(),
                    _ => frames[1].clone(),
                };
                frame.sequence = sequence;
                frame.frame = (sequence * 100 + 1) / 3;
                frame.timestamp_ms = Some(frame.frame as u64);
                if sequence <= 3 && width == 3 {
                    let visible = [1, 4, 7, 8, 10, 11, 13, 14, 17, 20, 23, 24, 26, 27, 29, 30, 33, 36, 39, 42, 43, 45, 46, 48, 49, 52];
                    for (i, valid) in frame.bank[0].valid.iter_mut().enumerate() {
                        *valid = visible.contains(&i);
                    }
                }
                // The three-turn clip has two partial fits for dense verification,
                // neither corroborated by a flat pose for blind inference.
                if matches!(sequence, 9 | 14) && scramble == "F R U" {
                    frame.bank[0].flat_fallback = false;
                    frame.bank[0].metrics.layer_inlier_count = 9;
                    frame.bank[0].angles[0] = 1.;
                }
                engine.push(frame).unwrap();
            }
            engine.end().unwrap();
            let result = finish(&mut engine, 16);
            assert_eq!(result["status"], "solved", "{scramble}/{width}");
            assert_eq!(result["inferred_scramble"], scramble);
            assert_eq!(result["skipped_spans"],
                serde_json::json!([{"from_ms":100,"at_ms":700,"count":17}]));
            let attempts = result["search_attempts"].as_array().unwrap();
            assert_eq!(attempts[0]["reason"], "support_gap");
            assert_eq!(attempts[1]["samples"], 7);
            assert_eq!(attempts[1]["status"], "solved");
            let verification = attempts.last().unwrap();
            assert_eq!(verification["verification"], true);
            assert_eq!(verification["samples"], 24);
            assert_eq!(verification["status"], "solved");
            assert_eq!(result["steps"].as_array().unwrap().len(), 22);
            assert_eq!(result["solved_anchor_frame"], 700);
        }
        eprintln!("video-gap-recovery 4/4");
    }

    #[test]
    fn video_only_gap_bounds_apply_only_to_skipped_spans() {
        let (mut config, frames) = inputs("R");
        config.infer_scramble = true;
        config.skip_failed_spans = true;
        let mut frame = prepared::compile(&Tables::load(), &config, &frames[0]).unwrap();
        frame.set_motion_budget(&config, 2.);
        assert_eq!(frame.limit, 180.);
        frame.gap_bridge = true;
        frame.set_motion_budget(&config, 2.);
        assert_eq!(frame.limit, 270.);
        frame.set_motion_budget(&config, 0.025);
        assert_eq!(frame.limit, 90.);
        config.infer_scramble = false;
        frame.set_motion_budget(&config, 2.);
        assert_eq!(frame.limit, 270.);
    }

    #[test]
    fn video_only_resampling_returns_the_verified_source_timeline() {
        // One conflicting opening view exhausts the dense reverse pass.
        // The staggered pass infers R, then independent replay uses every view.
        let (_, frames) = inputs("R");
        let (_, conflict) = inputs("U");
        let views = [&frames[0], &conflict[0], &frames[0], &frames[0], &frames[0],
            &frames[1], &frames[2], &frames[3]];
        let mut engine = Engine::new(Config {
            fps: 60., infer_scramble: true, state_limit: 3000, branch_widths: vec![1, 3],
            ..Config::default()
        }).unwrap();
        for (sequence, mut frame) in views.into_iter().cloned().enumerate() {
            frame.sequence = sequence;
            frame.frame = sequence * 2;
            frame.timestamp_ms = Some((sequence as u64 * 100 + 1) / 3);
            engine.push(frame).unwrap();
        }
        engine.end().unwrap();
        let result = finish(&mut engine, 16);
        assert_eq!(result["status"], "solved");
        assert_eq!(result["inferred_scramble"], "R");
        let attempts = result["search_attempts"].as_array().unwrap();
        assert_eq!(attempts[0]["status"], "exhausted");
        assert!(attempts.iter().any(|a| a["status"] == "solved"
            && a["samples"].as_u64().unwrap() < views.len() as u64));
        let verification = attempts.last().unwrap();
        assert_eq!(verification["verification"], true);
        assert_eq!(verification["samples"], views.len());
        // Two trailing solved views confirm the anchor, outside the solve itself.
        let timeline: Vec<_> = result["steps"].as_array().unwrap().iter()
            .map(|step| step["frame_index"].as_u64().unwrap()).collect();
        assert_eq!(timeline, [0, 2, 4, 6, 8, 10]);
        assert_eq!(result["solved_frame_index"], result["solved_anchor_frame"]);
    }

    #[test]
    fn video_only_search_refuses_unseen_ends_and_openings() {
        let (_, frames) = inputs("R");
        let mut old_solved_episode = frames.clone();
        old_solved_episode.extend(vec![frames[0].clone(); 6]);
        for (input, failure) in [
            (vec![frames[0].clone(); 4], "no_solved_end"),
            (old_solved_episode, "no_solved_end"),
            (vec![frames[1].clone(); 4], "no_supported_opening"),
            (frames, "no_supported_opening"),
        ] {
            let mut engine = Engine::new(Config {
                fps: 60., infer_scramble: true, state_limit: 1000, ..Config::default()
            }).unwrap();
            for (sequence, mut frame) in input.into_iter().enumerate() {
                frame.sequence = sequence;
                frame.frame = sequence * 2;
                frame.timestamp_ms = Some((sequence as u64 * 100 + 1) / 3);
                engine.push(frame).unwrap();
            }
            engine.end().unwrap();
            let result = finish(&mut engine, 16);
            assert_eq!(result["inference_failure"], failure, "{result}");
            if failure == "no_supported_opening" {
                let detail = &result["opening_diagnostic"];
                assert!(detail["anchor_ms"].is_number());
                assert!(detail["rejections"].is_array());
            } else {
                assert!(result.get("opening_diagnostic").is_none());
            }
            assert!(result["inferred_scramble"].is_null());
            assert_eq!(result["steps"], serde_json::json!([]));
        }
    }
    #[test]
    fn solved_seeds_invert_scrambles_in_all_rigid_orientations() {
        let t = Tables::load();
        for scramble in ["R U R' U'", "r U’ x R2'", "F2 U' L' U2 F D2"] {
            let colors = t.colors(scramble).unwrap();
            let seeds = t.solved_seeds(scramble).unwrap();
            assert_eq!(seeds.len(), 24);
            assert!(seeds.iter().all(|s| t.solved(s, &colors)));
        }
    }
    #[test]
    fn fitting_must_close_before_either_direction_expands_and_end_is_idempotent() {
        let (config, frames) = inputs("R");
        let mut engine = Engine::new(config).unwrap();
        for frame in frames {
            engine.push(frame).unwrap();
            engine.advance(100);
            assert_eq!(engine.snapshot()["stats"]["evaluated_states"], 0);
        }
        engine.end().unwrap();
        engine.advance(1);
        assert_eq!(engine.snapshot()["stats"]["evaluated_states"], 1);
        engine.end().unwrap();
        assert_eq!(engine.snapshot()["stats"]["evaluated_states"], 1);
        let result = finish(&mut engine, 1);
        assert_eq!(result["status"], "solved");
        assert_eq!(result["search_direction"], "bidirectional");
    }
    #[test]
    fn stitched_steps_replay_through_forward_probes_and_solve_the_scramble() {
        let (config, frames) = inputs("R");
        let t = Tables::load();
        let colors = t.colors(&config.scramble).unwrap();
        let mut engine = Engine::new(config).unwrap();
        for frame in &frames {
            engine.push(frame.clone()).unwrap();
        }
        engine.end().unwrap();
        let result = finish(&mut engine, 3);
        assert_eq!(result["status"], "solved");
        let mut state = t.identity.clone();
        let mut cue = None;
        for (sequence, step) in result["steps"].as_array().unwrap().iter().enumerate() {
            let choices = engine.probe(sequence, state.clone(), cue).unwrap();
            let matched = choices["choices"]
                .as_array()
                .unwrap()
                .iter()
                .find(|choice| {
                    choice["state_moves"] == step["state_moves"]
                        && choice["geometry_option_index"] == step["geometry_option_index"]
                        && choice["orientation_symmetry_index"]
                            == step["orientation_symmetry_index"]
                });
            assert!(
                matched.is_some(),
                "stitched edge must be a real forward edge"
            );
            for name in step["state_moves"].as_array().unwrap() {
                state = t.moves[name.as_str().unwrap()]
                    .iter()
                    .map(|&i| state[i])
                    .collect();
            }
            cue = step["geometry_option_index"].as_u64().map(|i| i as usize);
        }
        assert!(t.solved(&state, &colors));
    }
    #[test]
    fn diagnostics_and_cooperative_chunk_size_do_not_change_the_solution() {
        let (config, frames) = inputs("R");
        let mut results = vec![];
        for (diagnostics, budget) in [(true, 1), (true, 128), (false, 7)] {
            let mut engine = Engine::new(Config {
                diagnostics,
                ..config.clone()
            })
            .unwrap();
            for frame in &frames {
                engine.push(frame.clone()).unwrap();
            }
            engine.end().unwrap();
            results.push(finish(&mut engine, budget));
        }
        assert_eq!(results[0], results[1]);
        assert_eq!(results[0]["stats"], results[2]["stats"]);
        for (detailed, essential) in results[0]["steps"]
            .as_array()
            .unwrap()
            .iter()
            .zip(results[2]["steps"].as_array().unwrap())
        {
            for (key, value) in essential.as_object().unwrap() {
                assert_eq!(detailed[key], *value);
            }
            assert!(essential.get("queue_priority").is_none());
        }
    }
    #[test]
    fn a_missing_solved_anchor_falls_back_to_forward_after_fitting() {
        let (config, mut frames) = inputs("R");
        for frame in &mut frames {
            frame.bank.clear();
            frame.colors.clear();
        }
        let mut engine = Engine::new(config).unwrap();
        for frame in frames {
            engine.push(frame).unwrap();
        }
        engine.end().unwrap();
        assert_eq!(engine.snapshot()["search_direction"], "forward");
        assert!(engine.snapshot()["bidirectional_fallback"].is_string());
        assert_eq!(finish(&mut engine, 16)["status"], "exhausted");
    }
    #[test]
    fn each_direction_retains_its_full_expansion_budget() {
        let (config, frames) = inputs("R U F");
        let mut engine = Engine::new(Config {
            state_limit: 1,
            ..config
        })
        .unwrap();
        for frame in frames {
            engine.push(frame).unwrap();
        }
        engine.end().unwrap();
        let result = finish(&mut engine, 128);
        assert_eq!(result["status"], "state_limit");
        assert_eq!(result["stats"]["evaluated_states"], 2);
        assert_eq!(
            result["stats"]["forward_expanded"].as_u64().unwrap()
                + result["stats"]["backward_expanded"].as_u64().unwrap(),
            2
        );
    }
    #[test]
    fn backward_work_does_not_change_any_forward_progress_snapshot() {
        let (config, frames) = inputs("R U");
        let mut plain = Engine::new(Config {
            bidirectional: false,
            ..config.clone()
        })
        .unwrap();
        let mut paired = Engine::new(config).unwrap();
        for frame in frames {
            plain.push(frame.clone()).unwrap();
            paired.push(frame).unwrap();
        }
        plain.end().unwrap();
        paired.end().unwrap();
        for _ in 0..1000 {
            // Arbitrary reverse work may populate mechanical caches, but must
            // never change the forward queue, admission, history, or dominance.
            paired.advance_side(1, 7).unwrap();
            let actual = paired.advance_side(0, 1).unwrap();
            plain.advance(1);
            let expected = plain.snapshot();
            assert_eq!(actual["stats"], expected["stats"]);
            assert_eq!(actual["steps"], expected["steps"]);
            assert_eq!(actual["status"], expected["status"]);
            if actual["status"] != "running" {
                break;
            }
        }
    }
    #[test]
    fn cleanup_runs_for_serial_and_parallel_forward_winners_without_changing_expansions() {
        let (config, frames) = inputs("R");
        for parallel in [false,true] {
            let mut outputs=vec![];
            for enabled in [false,true] {
                let mut engine=Engine::new(Config{postprocess_identity_loops:enabled,postprocess_pose_cleanup:enabled,..config.clone()}).unwrap();
                for frame in &frames {engine.push(frame.clone()).unwrap();}engine.end().unwrap();
                let result=if parallel {
                    let mut result=engine.snapshot();
                    for _ in 0..100 {result=engine.advance_side(0,128).unwrap();if result["status"]!="running" {break;}}
                    result
                } else {finish(&mut engine,128)};
                assert_eq!(result["status"],"solved");
                assert_eq!(result.get("postprocess").is_some(),enabled);
                assert!(result["postprocess"].get("error").is_none());
                outputs.push(result);
            }
            assert_eq!(outputs[0]["steps"],outputs[1]["steps"]);
            assert_eq!(outputs[0]["stats"],outputs[1]["stats"]);
        }
    }
    #[test]
    fn remote_fragments_rebase_across_all_cube_pose_bases_without_changing_forward_search() {
        let (config,frames)=inputs("R");let t=Tables::load();let goal=t.solved_seeds("R").unwrap().remove(0);
        let mut changed_notation=false;
        for symmetry in 0..24 {
            if symmetry==super::super::orientations::tables().identity_index {continue;}
            let mut engine=Engine::new(Config{postprocess_identity_loops:true,resolve_orientation_ambiguity:true,max_rotation_tps:Some(20.),..config.clone()}).unwrap();
            for frame in &frames {engine.push(frame.clone()).unwrap();}engine.end().unwrap();
            let initial=engine.advance_side(0,1).unwrap();
            let id=initial["meeting_states"].as_array().unwrap().iter().find(|row|row[1]==1).unwrap()[0].as_u64().unwrap() as usize;
            let(_,state,_)=engine.frontier.node_context(id).unwrap();let state=state.to_vec();
            let perm=&super::super::orientations::tables().face_permutations[symmetry];
            let mut inverse=vec![0;54];
            for face in 0..54 {inverse[t.geometry_positions[perm[face]]]=t.geometry_positions[face];}
            let before:Vec<_>=inverse.iter().map(|&i|state[i]).collect();
            let after:Vec<_>=inverse.iter().map(|&i|goal[i]).collect();
            let cue=6+symmetry;
            let options=engine.probe(1,before.clone(),Some(cue)).unwrap();
            let choice=options["choices"].as_array().unwrap().iter().find(|choice|{
                if choice["geometry_option_index"]!=0||choice["orientation_symmetry_index"].as_u64()!=Some(symmetry as u64){return false;}
                let mut state=before.clone();for name in choice["state_moves"].as_array().unwrap(){state=t.moves[name.as_str().unwrap()].iter().map(|&i|state[i]).collect();}state==after
            }).expect("a rotated copy of the ordinary R-prime transition");
            let mut step=choice.clone();step["state_after"]=serde_json::json!(after);step["cue_after"]=cue.into();
            changed_notation|=step["state_moves"]!=serde_json::json!(["R'"]);
            let result=engine.complete_join(id,vec![step],Some(before),serde_json::json!({"evaluated_states":1})).unwrap();
            assert_eq!(result["status"],"solved");
            assert_eq!(result["postprocess"]["color_aggregation"],"segment_mean");
            assert!(result["postprocess"].get("error").is_none());
            assert_eq!(result["steps"][1]["state_moves"],serde_json::json!(["R'"]));
            assert!(result["steps"][1]["orientation_symmetry_index"].is_null());
            assert_eq!(engine.frontier.stats.evaluated_states,1);
        }
        assert!(changed_notation,"test must exercise a real move-basis transformation");
    }
    #[test]
    fn verification_reclaims_idle_rows_from_both_indexes_and_rebuilds_them() {
        let (config, frames) = inputs("R");
        let mut engine = Engine::new(Config {
            resolve_orientation_ambiguity: true,
            max_rotation_tps: Some(20.),
            ..config
        }).unwrap();
        for frame in frames {
            engine.push(frame).unwrap();
        }
        engine.end().unwrap();
        let mut search = engine.bidirectional.take().unwrap();
        let index = search.length - 1;
        let rows = search.rows(&engine.tables, &engine.frames, index, None);
        let batch = rows.iter().find(|b| !b.rows.is_empty()).unwrap();
        let expected = batch.rows.clone();
        let weak = Arc::downgrade(batch);
        drop(rows);
        search.trim_verification_cache(&mut engine.frames);
        assert!(weak.upgrade().is_some());
        search.trim_verification_cache(&mut engine.frames);
        assert!(weak.upgrade().is_none());
        let rebuilt = search.rows(&engine.tables, &engine.frames, index, None);
        assert_eq!(rebuilt.iter().find(|b| !b.rows.is_empty()).unwrap().rows, expected);
    }

    #[test]
    fn reverse_rows_are_inverses_of_forward_rows_and_keep_their_motion_caps() {
        let (config, frames) = inputs("R");
        let mut engine = Engine::new(Config {
            resolve_orientation_ambiguity: true,
            max_rotation_tps: Some(20.),
            ..config
        })
        .unwrap();
        for frame in frames {
            engine.push(frame).unwrap();
        }
        engine.end().unwrap();
        let mut search = engine.bidirectional.take().unwrap();
        let goals = engine.tables.solved_seeds("R").unwrap();
        let index = search.length - 1;
        let node = root(goals[0].clone(), search.length);
        let (_, candidates) = search.reverse_candidates(&engine.tables, &engine.frames, &node);
        assert!(candidates.len() > 0);
        for c in candidates {
            let mut after = c.state.clone();
            for name in &c.step.state_moves {
                after = engine.tables.moves[name]
                    .iter()
                    .map(|&i| after[i])
                    .collect();
            }
            assert_eq!(after, node.context.state);
            assert!(c.step.angular_travel_degrees <= c.step.rotation_budget_degrees + 1e-6);
            if let Some(m) = c.step.cube_rotation_motion {
                assert!(m.rigid_degrees <= c.step.cube_rotation_budget_degrees.unwrap() + 1e-6);
                assert!(m.combined_degrees <= c.step.rotation_budget_degrees + 1e-6);
            }
            let probe = engine.probe(index, c.state, c.cue).unwrap();
            assert!(probe["choices"]
                .as_array()
                .unwrap()
                .iter()
                .any(
                    |s| s["state_moves"] == serde_json::json!(c.step.state_moves)
                        && s["geometry_option_index"]
                            == serde_json::json!(c.step.geometry_option_index)
                        && s["orientation_symmetry_index"]
                            == serde_json::json!(c.step.orientation_symmetry_index)
                ));
        }
    }
}
