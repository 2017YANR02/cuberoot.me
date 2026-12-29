use super::{
    cube::Tables,
    routes::{self, Shape},
    Config, Frame,
};
use serde::Serialize;
use std::collections::BTreeMap;
use std::collections::{HashMap, HashSet};
use std::cell::{Cell, RefCell};
use std::sync::Arc;

#[derive(Clone)]
pub struct Geometry {
    pub index: usize,
    pub bank_index: usize,
    pub symmetry: usize,
    pub rotation: crate::M3,
    pub shape: Shape,
    pub signature: Vec<usize>,
    pub score: f64,
    pub inliers: usize,
    pub p90: f64,
    pub layer_inliers: usize,
    pub observations: Vec<(usize, [f64; 6])>,
}
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Row {
    pub before: Option<usize>,
    pub after: usize,
    pub moves: Arc<Vec<String>>,
    pub sources: Arc<Vec<usize>>,
    pub degrees: f64,
    pub budget: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub motion: Option<super::motion::Motion>,
}
/// Keep raw rows for probes, and cache the scorer's first-permutation wins rule.
pub struct RowBatch {
    pub rows: Vec<Row>,
    pub scoring_indices: Vec<usize>,
}
impl std::ops::Deref for RowBatch {
    type Target = [Row];
    fn deref(&self) -> &[Row] {
        &self.rows
    }
}
fn scoring_indices(rows: &[Row]) -> Vec<usize> {
    // Tables interns equal source arrays across every route in this engine.
    let mut seen = HashSet::with_capacity(rows.len());
    rows.iter()
        .enumerate()
        .filter_map(|(i, row)| {
            seen.insert((row.before, row.after, Arc::as_ptr(&row.sources)))
                .then_some(i)
        })
        .collect()
}
pub struct Prepared {
    pub frame: usize,
    pub timestamp_ms: Option<u64>,
    pub held: bool,
    pub(super) gap_bridge: bool,
    pub geometries: Vec<Geometry>,
    pub geometry_lookup: Vec<usize>,
    pub shapes: BTreeMap<usize, Shape>,
    pub previous: Option<usize>,
    pub elapsed: f64,
    pub limit: f64,
    pub slice_limit: f64,
    pub rows: Vec<Row>,
    pub scoring_rows: BTreeMap<Option<usize>, Vec<usize>>,
    pub ready: bool,
    pub flagged: bool,
    pub geometry_flagged: bool,
    pub flag_sparse_color_contexts: bool,
    pub color_evidence_threshold: Option<usize>,
    pub reliability_reason: Option<&'static str>,
    pub resolve_orientation: bool,
    pub rotation_limit: Option<f64>,
    pub orientation_parents: BTreeMap<Option<usize>, (Shape, Option<crate::M3>, bool)>,
    pub(super) transitions_used: Cell<bool>,
    pub orientation_cache: RefCell<HashMap<(Option<usize>, usize), Arc<RowBatch>>>,
    pub mechanical_cache: RefCell<HashMap<(ShapeKey, ShapeKey), Arc<MechanicalRoutes>>>,
}
impl Prepared {
    pub fn set_motion_budget(&mut self, config: &Config, elapsed: f64) {
        self.elapsed = elapsed;
        self.limit = 90. * config.max_tps * elapsed;
        if self.gap_bridge {
            // Only a unanimous support gap earns one extra quarter turn. Keep
            // the bound on full replay too: missing fits can span many seconds.
            self.limit = self.limit.min(270.);
        } else if config.infer_scramble {
            // Several turns may be mechanically possible across a dropout,
            // but the video supplies no intermediate evidence to choose them.
            self.limit = self.limit.min(180.);
        }
        self.slice_limit = self.limit * config.max_slice_tps.unwrap_or(config.max_tps) / config.max_tps;
        self.rotation_limit = config.max_rotation_tps.map(|rate| self.limit * rate / config.max_tps);
    }
    pub fn geometry(&self, index: usize) -> Option<&Geometry> {
        self.geometry_lookup
            .get(index)
            .and_then(|&i| self.geometries.get(i))
    }
    pub fn index_geometries(&mut self) {
        self.geometry_lookup = vec![usize::MAX; 150];
        for (position, geometry) in self.geometries.iter().enumerate() {
            self.geometry_lookup[geometry.index] = position;
        }
    }
}
pub struct MechanicalRoutes {
    routes: Vec<MechanicalRoute>,
    matrices: Vec<crate::M3>,
    indices: Vec<usize>,
}
struct MechanicalRoute {
    route: routes::Route,
    material: std::ops::Range<usize>,
    permutation: std::sync::OnceLock<super::cube::SharedPermutation>,
}
#[derive(Clone, PartialEq, Eq, Hash)]
pub struct ShapeKey(Option<usize>, [u64; 3]);
impl From<&Shape> for ShapeKey {
    fn from(shape: &Shape) -> Self {
        Self(
            shape.axis,
            shape.angles.map(|a| if a == 0. { 0 } else { a.to_bits() }),
        )
    }
}
// Enumerating legal groups depends on endpoint angles and which axes are
// equal. The camera, cubie matrices, and sticker permutations do depend on
// the actual axis and are always computed in the requested basis.
const AXIS_RENAMES: [[usize; 3]; 5] = [
    [1, 0, 2], [2, 1, 0], [0, 2, 1], [1, 2, 0], [2, 0, 1],
];
#[derive(Default)]
pub(super) struct RouteBoundaries {
    by_shape: RefCell<HashMap<(ShapeKey, u64, bool), Arc<[routes::Boundary]>>>,
}
impl RouteBoundaries {
    fn get(&self, shape: &Shape, key: &ShapeKey, limit: f64, exiting: bool) -> Arc<[routes::Boundary]> {
        let key = (key.clone(), limit.to_bits(), exiting);
        let mut cache = self.by_shape.borrow_mut();
        if let Some(edges) = cache.get(&key) { return Arc::clone(edges); }
        let edges = Arc::from(routes::boundary(shape, limit, exiting));
        // The cache is local to the search. Retain only small motion budgets.
        if limit <= 180. {
            if cache.len() >= 128 { cache.clear(); }
            cache.insert(key, Arc::clone(&edges));
        }
        edges
    }
}
fn mechanical_paths(t: &Tables, frame: &Prepared, old: &Shape, new: &Shape, shapes: &(ShapeKey, ShapeKey)) -> Vec<routes::Route> {
    let cache = frame.mechanical_cache.borrow();
    for axes in AXIS_RENAMES {
        let rename = |s: &ShapeKey| ShapeKey(s.0.map(|i| axes[i]), s.1);
        let key = (rename(&shapes.0), rename(&shapes.1));
        if key == *shapes { continue; }
        if let Some(cached) = cache.get(&key) {
            let mut inverse = [0; 3];
            for (i, axis) in axes.into_iter().enumerate() { inverse[axis] = i; }
            let mut paths: Vec<_> = cached.routes.iter().map(|entry| {
                let mut path = entry.route.clone();
                for group in &mut path.groups { group.axis = inverse[group.axis]; }
                path
            }).collect();
            // Ties use the group order of the requested axes.
            routes::sort_routes(&mut paths);
            #[cfg(feature = "review-profile")]
            super::profile::count(|stats| stats.remaps += 1);
            return paths;
        }
    }
    #[cfg(feature = "review-profile")]
    super::profile::count(|stats| stats.enumerations += 1);
    let exits = t.route_boundaries.get(old, &shapes.0, frame.limit, true);
    let entries = t.route_boundaries.get(new, &shapes.1, frame.limit, false);
    routes::between_boundaries(old, new, frame.limit, frame.slice_limit, &exits, &entries)
}
pub const COLORS: [&str; 6] = ["blue", "green", "orange", "red", "white", "yellow"];
fn balance(t: &Tables, k: f64, s: f64) -> f64 {
    0.5 * (k / t.keypoint_scale).clamp(0., 1.) + 0.5 * (s / t.sticker_scale).clamp(0., 1.)
}
pub fn compile(t: &Tables, c: &Config, input: &Frame) -> Result<Prepared, String> {
    let reason = super::reliability::reason(&input.bank, input.landmark_count, input.colors.len());
    let geometry_reason = super::reliability::geometry_reason(&input.bank, input.landmark_count, input.colors.len());
    // Legacy explicit flags described bad geometry. New producers distinguish
    // insufficient color evidence so reliable geometry still constrains moves.
    let geometry_flagged = c.expand_flagged_frames && input.geometry_flagged
        .unwrap_or_else(|| input.flagged.unwrap_or(geometry_reason.is_some()));
    let flagged = c.expand_flagged_frames && (input.flagged.unwrap_or(reason.is_some()) || geometry_flagged);
    if input.bank.len() > 6 {
        return Err("A frame may contain at most five fits and one flat fallback".into());
    }
    if input.bank.iter().any(|f| {
        f.nearest.len() != input.colors.len()
            || f.valid.len() != input.colors.len()
            || f.nearest.iter().any(|&i| i >= 54)
    }) {
        return Err("Each fit needs one valid face assignment per sticker observation".into());
    }
    if input.colors.iter().any(|s| !COLORS.contains(&s.as_str())) {
        return Err("Unknown sticker color".into());
    }
    let held = c.turning_start_frame.is_some_and(|end| input.frame <= end) || input.bank.is_empty();
    let mut geometries: Vec<Geometry> = vec![];
    let mut ordinary = 0;
    let mut flat = false;
    if !held {
        for (index, f) in input.bank.iter().enumerate() {
            if f.flat_fallback {
                if flat {
                    continue;
                }
                flat = true;
            } else {
                if ordinary >= 5 {
                    continue;
                }
                ordinary += 1;
            }
            if f.angles.iter().any(|&a| a != 0.) && f.metrics.layer_inlier_count == 0 {
                continue;
            }
            let score = balance(t, f.metrics.keypoint_error, f.metrics.sticker_error);
            if !score.is_finite() {
                continue;
            }
            let shape = Shape::new(f.axis, f.angles);
            let signature: Vec<_> = f
                .nearest
                .iter()
                .zip(&f.valid)
                .map(|(&i, &v)| if v { i } else { 255 })
                .collect();
            let mut costs: BTreeMap<usize, [f64; 6]> = BTreeMap::new();
            for ((&face, &valid), predicted) in f.nearest.iter().zip(&f.valid).zip(&input.colors) {
                if valid {
                    let row = costs.entry(face).or_insert([1.; 6]);
                    for (i, truth) in COLORS.iter().enumerate() {
                        let cost = if *truth == predicted {
                            0.
                        } else if t.confusion[*truth].contains(predicted)
                            // A tinted face can rescue an inferred candidate, but the independent
                            // full replay and supplied-scramble searches keep their strict costs.
                            || (c.infer_scramble && t.inference_confusion.get(*truth)
                                .is_some_and(|colors| colors.contains(predicted)))
                        {
                            0.5
                        } else {
                            1.
                        };
                        row[i] = row[i].min(cost);
                    }
                }
            }
            let g = Geometry {
                index,
                bank_index: index,
                symmetry: super::orientations::tables().identity_index,
                rotation: crate::math::rodrigues([f.params[0], f.params[1], f.params[2]]).0,
                shape,
                signature,
                score,
                inliers: f.metrics.inlier_count,
                p90: f.metrics.p90_error,
                layer_inliers: if f.angles.iter().any(|&a| a != 0.) {
                    f.metrics.layer_inlier_count
                } else {
                    0
                },
                observations: costs.into_iter().collect(),
            };
            // Match _rotation_plans: collapse only identical shape AND assignment.
            if let Some(i) = geometries
                .iter()
                .position(|p| p.shape == g.shape && p.signature == g.signature)
            {
                let p = &geometries[i];
                if (g.score, -(g.inliers as i64), g.p90) < (p.score, -(p.inliers as i64), p.p90) {
                    geometries[i] = g;
                }
            } else {
                geometries.push(g);
            }
        }
    }
    geometries.sort_by_key(|g| g.index);
    let shapes = geometries
        .iter()
        .map(|g| (g.index, g.shape.clone()))
        .collect();
    let mut result = Prepared {
        frame: input.frame,
        timestamp_ms: input.timestamp_ms,
        held,
        gap_bridge: false,
        geometries,
        geometry_lookup: vec![],
        shapes,
        previous: None,
        elapsed: 0.,
        limit: 0.,
        slice_limit: 0.,
        rows: vec![],
        scoring_rows: BTreeMap::new(),
        ready: held,
        flagged,
        geometry_flagged,
        flag_sparse_color_contexts: c.expand_flagged_frames,
        color_evidence_threshold: c.unrestricted_sticker_count,
        reliability_reason: flagged.then_some(reason.unwrap_or("explicit_flag")),
        resolve_orientation: c.resolve_orientation_ambiguity,
        rotation_limit: None,
        orientation_parents: BTreeMap::new(),
        transitions_used: Cell::new(false),
        orientation_cache: RefCell::new(HashMap::new()),
        mechanical_cache: RefCell::new(HashMap::new()),
    };
    result.index_geometries();
    Ok(result)
}
fn rows(t: &Tables, frame: &Prepared, previous: Option<&Prepared>) -> Vec<Row> {
    let before = previous
        .map(|p| {
            p.shapes
                .iter()
                .map(|(&i, s)| (Some(i), s.clone()))
                .collect::<Vec<_>>()
        })
        .unwrap_or_else(|| vec![(None, Shape::flat())]);
    let mut rows: Vec<Row> = vec![];
    let mut seen = HashMap::new();
    for (&after, shape) in &frame.shapes {
        for (before_index, old) in &before {
            for route in routes::between_with_slice_limit(old, shape, frame.limit, frame.slice_limit) {
                let (sources, moves) = t.shared_permutation(&route.groups);
                let key = (*before_index, after, Arc::as_ptr(&moves));
                if let Some(&index) = seen.get(&key) {
                    let row: &mut Row = &mut rows[index];
                    row.degrees = row.degrees.min(route.degrees);
                    row.budget = route.budget;
                } else {
                    seen.insert(key, rows.len());
                    rows.push(Row {
                        before: *before_index,
                        after,
                        moves,
                        sources,
                        degrees: route.degrees,
                        budget: route.budget,
                        motion: None,
                    });
                }
            }
        }
    }
    rows
}
pub fn orientation_rows(
    t: &Tables,
    frame: &Prepared,
    before: Option<usize>,
    after: usize,
) -> Arc<RowBatch> {
    frame.transitions_used.set(true);
    let key = (before, after);
    if let Some(rows) = frame.orientation_cache.borrow().get(&key) {
        return Arc::clone(rows);
    }
    let mut result: Vec<Row> = vec![];
    let mut seen = HashMap::new();
    if let Some((old, prior, geometry_flagged)) = frame.orientation_parents.get(&before) {
        let geometry = frame.geometry(after).unwrap();
        let shapes = (ShapeKey::from(old), ShapeKey::from(&frame.shapes[&after]));
        let cached = frame.mechanical_cache.borrow().get(&shapes).cloned();
        let measure_motion =
            !frame.geometry_flagged && !*geometry_flagged && prior.is_some() && frame.rotation_limit.is_some();
        let routes = cached.unwrap_or_else(|| {
            // A fully aligned pair has identical mechanical paths across frames at the same
            // travel limits. Camera rotations are still evaluated separately for every pair.
            let flat = old.axis.is_none() && geometry.shape.axis.is_none() && frame.limit <= 180.;
            let key = (frame.limit.to_bits(), frame.slice_limit.to_bits(), measure_motion);
            if flat {
                if let Some(routes) = t.flat_routes.borrow().get(&key) {
                    let routes = Arc::clone(routes);
                    frame.mechanical_cache.borrow_mut().insert(shapes, Arc::clone(&routes));
                    return routes;
                }
            }
            let paths = profile_search!(inside routes, mechanical_paths(t, frame, old, &geometry.shape, &shapes));
            let routes = profile_search!(inside material, {
                let mut pair = super::motion::MaterialPair::new(old, &geometry.shape);
                let routes = paths.into_iter().map(|route| {
                    let material = if measure_motion { pair.append(&t.material_cache, &route.groups) } else { 0..0 };
                    MechanicalRoute { route, material, permutation: Default::default() }
                }).collect();
                Arc::new(MechanicalRoutes { routes, matrices: pair.matrices, indices: pair.indices })
            });
            if flat && t.flat_routes.borrow().len() < 12 {
                t.flat_routes.borrow_mut().insert(key, Arc::clone(&routes));
            }
            frame.mechanical_cache.borrow_mut().insert(shapes, Arc::clone(&routes));
            routes
        });
        let camera = if measure_motion {
            prior.zip(frame.rotation_limit).map(|(prior, limit)| (crate::math::mm(crate::math::transpose(prior), geometry.rotation), limit))
        } else { None };
        let accepted = camera.map(|(camera, limit)| profile_search!(inside camera, {
            let angles: Vec<_> = routes.matrices.iter().map(|matrix| {
                super::motion::camera_cosine(&camera, matrix).acos().to_degrees()
            }).collect();
            let accepted: Vec<_> = routes.routes.iter().enumerate().filter_map(|(index, route)| {
                let indices = &routes.indices[route.material.clone()];
                super::motion::screen_angles(&angles, indices, limit + 1e-6, frame.limit + 1e-6)
                    .map(|motion| (index, motion))
            }).collect();
            #[cfg(feature = "review-profile")]
            super::profile::count(|stats| {
                stats.camera_pairs += 1;
                stats.matrices += routes.matrices.len();
                stats.checked += routes.routes.len();
                stats.passed += accepted.len();
            });
            accepted
        }));
        let mut include = |prepared: &MechanicalRoute, motion| {
            let route = &prepared.route;
            let (sources, moves) = prepared.permutation.get_or_init(|| t.shared_permutation(&route.groups)).clone();
            if let Some(&i) = seen.get(&Arc::as_ptr(&moves)) {
                let row: &mut Row = &mut result[i];
                row.degrees = row.degrees.min(route.degrees);
                row.budget = route.budget;
            } else {
                seen.insert(Arc::as_ptr(&moves), result.len());
                result.push(Row {
                    before,
                    after,
                    moves,
                    sources,
                    degrees: route.degrees,
                    budget: route.budget,
                    motion,
                });
            }
        };
        if let Some(accepted) = accepted {
            for (index, motion) in accepted {
                include(&routes.routes[index], Some(motion));
            }
        } else {
            for route in &routes.routes { include(route, None); }
        }
    }
    let result = Arc::new(RowBatch {
        scoring_indices: scoring_indices(&result),
        rows: result,
    });
    frame.orientation_cache.borrow_mut().insert(key, Arc::clone(&result));
    result
}
/// Equal 54/54 limits need no future double-turn classification. Each bank
/// becomes searchable as soon as its preceding eligible bank is linked.
pub fn release(t: &Tables, frames: &mut [Prepared]) -> usize {
    for index in 0..frames.len() {
        if !frames[index].ready {
            let (earlier, tail) = frames.split_at_mut(index);
            let current = &mut tail[0];
            let previous = current.previous.map(|j| &earlier[j]);
            if current.resolve_orientation {
                super::orientations::augment(current, previous);
            } else {
                current.rows = rows(t, current, previous);
                for index in scoring_indices(&current.rows) {
                    current
                        .scoring_rows
                        .entry(current.rows[index].before)
                        .or_default()
                        .push(index);
                }
            }
            current.ready = true;
        }
    }
    frames.len()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn renamed_paths_match_independent_enumeration_in_order() {
        let tables = Tables::load();
        let input: Frame = serde_json::from_value(serde_json::json!({
            "frame": 1, "sequence": 1, "bank": [], "colors": []
        })).unwrap();
        let mut frame = compile(&tables, &Config::default(), &input).unwrap();
        let a = [17.25, 0., -24.75];
        let b = [-34., 0., 19.25];
        for (limit, slice) in [(0., 0.), (90., 61.), (179.999999999, 160.), (180., 180.), (220., 160.)] {
            frame.limit = limit;
            frame.slice_limit = slice;
            for (old, new) in [(Shape::flat(), Shape::new(1, b)), (Shape::new(1, a), Shape::flat()),
                (Shape::new(0, a), Shape::new(0, b)), (Shape::new(2, a), Shape::new(0, b))] {
                let paths = routes::between_with_slice_limit(&old, &new, limit, slice);
                let cache = frame.mechanical_cache.get_mut();
                cache.clear();
                cache.insert(((&old).into(), (&new).into()), Arc::new(MechanicalRoutes {
                    routes: paths.into_iter().map(|route| MechanicalRoute {
                        route, material: 0..0, permutation: Default::default(),
                    }).collect(),
                    matrices: vec![], indices: vec![],
                }));
                for axes in AXIS_RENAMES {
                    let rename = |s: &Shape| Shape { axis: s.axis.map(|i| axes[i]), angles: s.angles };
                    let (old, new) = (rename(&old), rename(&new));
                    let keys = ((&old).into(), (&new).into());
                    let actual = mechanical_paths(&tables, &frame, &old, &new, &keys);
                    assert_eq!(actual, routes::between_with_slice_limit(&old, &new, limit, slice));
                }
            }
        }
    }

    #[test]
    fn scoring_index_keeps_first_row_metadata_and_separates_contexts() {
        let first = Row {
            before: Some(0),
            after: 1,
            moves: Arc::new(vec!["R".into()]),
            sources: Arc::new((0..54).collect()),
            degrees: 90.,
            budget: 162.,
            motion: None,
        };
        let mut alias = first.clone();
        alias.moves = Arc::new(vec!["different spelling".into()]);
        alias.degrees = 180.;
        let mut other_parent = first.clone();
        other_parent.before = Some(2);
        let mut other_endpoint = first.clone();
        other_endpoint.after = 3;
        let rows = vec![first.clone(), alias, other_parent, other_endpoint];
        assert_eq!(scoring_indices(&rows), vec![0, 2, 3]);
        assert_eq!(rows[0], first);
        assert_eq!(rows.len(), 4, "Raw diagnostic rows must not be removed");
    }
}
