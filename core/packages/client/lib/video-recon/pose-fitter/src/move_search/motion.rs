//! Coupled endpoint motion in camera space. No fitting or color scoring.
//!
//! A rigid turn and a layer turn combine before rate checks. Measuring material
//! cubies also removes the fitter's middle-slab gauge: an M turn must not be
//! mistaken for a whole-cube rotation just because its middle angle is in R.
use super::{cube::Group, routes::Shape};
use crate::math::*;
use std::{cell::RefCell, collections::HashMap};

struct CubiePath {
    start: [i32; 3],
    end: [i32; 3],
    rotation: M3,
    rotation_id: Option<usize>,
}
// Cubies with the same endpoint slabs and the same discrete rotation produce
// the same two matrix products at any fitted angles. Keep the first witness
// in cubie order, just as the final exact matrix deduplication does.
#[derive(Default)]
struct CubiePaths {
    cubies: Box<[CubiePath]>,
    representatives: [Option<Box<[u8]>>; 16],
}
impl CubiePaths {
    fn representatives(&mut self, old: Option<usize>, new: Option<usize>) -> impl Iterator<Item = &CubiePath> {
        let cubies = &self.cubies;
        let indices = self.representatives[old.unwrap_or(3) * 4 + new.unwrap_or(3)].get_or_insert_with(|| {
            let mut indices = Vec::<u8>::new();
            for (index, cubie) in cubies.iter().enumerate() {
                let known = indices.iter().any(|&i| {
                    let prior = &cubies[usize::from(i)];
                    old.is_none_or(|axis| prior.start[axis] == cubie.start[axis])
                        && new.is_none_or(|axis| prior.end[axis] == cubie.end[axis])
                        && prior.rotation == cubie.rotation
                });
                if !known { indices.push(index as u8); }
            }
            indices.into_boxed_slice()
        });
        indices.iter().map(|&i| &cubies[usize::from(i)])
    }
}
const MAX_MATERIAL_PATHS: usize = 4096;
// Bounds the dense per-slab lookup even for unusually long or varied routes.
const MAX_SHARED_ROTATIONS: usize = 512;
#[derive(Default)]
pub struct MaterialCache {
    paths: RefCell<HashMap<Vec<Group>, CubiePaths>>,
    rotation_ids: RefCell<HashMap<[[u64; 3]; 3], usize>>,
}
/// All routes between these two fitted shapes share endpoint slab rotations.
/// A route stores indices into this pool, so a camera scores each distinct
/// material rotation once. Pool keys retain the original floating-point bits.
pub(super) struct MaterialPair<'a> {
    old: &'a Shape,
    new: &'a Shape,
    before: [M3; 3],
    after: [M3; 3],
    single: [[[usize; 5]; 3]; 3],
    crossed: [Vec<usize>; 9],
    pub matrices: Vec<M3>,
    pub indices: Vec<usize>,
}
impl<'a> MaterialPair<'a> {
    pub fn new(old: &'a Shape, new: &'a Shape) -> Self {
        let slabs = |s: &Shape| std::array::from_fn(|i| {
            s.axis.map_or_else(identity, |axis| turn(axis, s.angles[i]))
        });
        Self { old, new, before: slabs(old).map(transpose), after: slabs(new),
            single: [[[usize::MAX; 5]; 3]; 3], crossed: Default::default(),
            matrices: Vec::new(), indices: Vec::new() }
    }
    pub fn append(&mut self, cache: &MaterialCache, groups: &[Group]) -> std::ops::Range<usize> {
        let start = self.indices.len();
        let axis = self.old.axis.or(self.new.axis).or_else(|| groups.first().map(|g| g.axis));
        if let Some(axis) = axis.filter(|&axis| self.old.axis.is_none_or(|a| a == axis)
            && self.new.axis.is_none_or(|a| a == axis) && groups.iter().all(|g| g.axis == axis)) {
            for layer in 0..3 {
                let offset: i32 = groups.iter().map(|g| g.offsets[layer]).sum();
                let delta = || turn(axis, self.new.angles[layer] - self.old.angles[layer] + 90. * offset as f64);
                let id = if (-2..=2).contains(&offset) {
                    cached_matrix(&mut self.single[axis][layer][(offset + 2) as usize], &mut self.matrices, delta)
                } else { push_matrix(&mut self.matrices, delta()) };
                self.indices.push(id);
            }
        } else if axis.is_none() {
            self.indices.push(push_matrix(&mut self.matrices, identity()));
        } else {
            let mut paths = cache.paths.borrow_mut();
            if !paths.contains_key(groups) && paths.len() < MAX_MATERIAL_PATHS {
                paths.insert(groups.to_vec(), cubie_paths(groups, Some(&mut cache.rotation_ids.borrow_mut())));
            }
            let mut uncached;
            let paths = match paths.get_mut(groups) {
                Some(paths) => paths,
                None => {
                    uncached = cubie_paths(groups, None);
                    &mut uncached
                }
            };
            for path in paths.representatives(self.old.axis, self.new.axis) {
                let first = self.old.axis.map_or(0, |axis| (path.start[axis] + 1) as usize);
                let last = self.new.axis.map_or(0, |axis| (path.end[axis] + 1) as usize);
                let delta = || mm(mm(self.after[last], path.rotation), self.before[first]);
                let id = if let Some(id) = path.rotation_id {
                    let slots = &mut self.crossed[first * 3 + last];
                    if slots.len() <= id { slots.resize(id + 1, usize::MAX); }
                    cached_matrix(&mut slots[id], &mut self.matrices, delta)
                } else { push_matrix(&mut self.matrices, delta()) };
                self.indices.push(id);
            }
        }
        start..self.indices.len()
    }
}
fn push_matrix(matrices: &mut Vec<M3>, matrix: M3) -> usize {
    let index = matrices.len();
    matrices.push(matrix);
    index
}
fn cached_matrix(slot: &mut usize, matrices: &mut Vec<M3>, make: impl FnOnce() -> M3) -> usize {
    if *slot == usize::MAX { *slot = push_matrix(matrices, make()); }
    *slot
}
#[cfg(test)]
impl MaterialCache {
    fn prepare(&self, old: &Shape, new: &Shape, groups: &[Group]) -> Vec<M3> {
        let mut pair = MaterialPair::new(old, new);
        let range = pair.append(self, groups);
        let mut matrices = Vec::new();
        for &id in &pair.indices[range] {
            if !matrices.contains(&pair.matrices[id]) { matrices.push(pair.matrices[id]); }
        }
        matrices
    }
}
fn cubie_paths(groups: &[Group], mut rotation_ids: Option<&mut HashMap<[[u64; 3]; 3], usize>>) -> CubiePaths {
    let mut paths = Vec::with_capacity(27);
    for x in -1..=1 {
        for y in -1..=1 {
            for z in -1..=1 {
                let start = [x, y, z];
                let mut end = start;
                let mut rotation = identity();
                for group in groups {
                    let q = turn(
                        group.axis,
                        90. * group.offsets[(end[group.axis] + 1) as usize] as f64,
                    );
                    rotation = mm(q, rotation);
                    end = mv(q, end.map(|v| v as f64)).map(|v| v.round() as i32);
                }
                paths.push(CubiePath {
                    start,
                    end,
                    rotation_id: rotation_ids.as_deref_mut().and_then(|ids| {
                        let key = rotation.map(|row| row.map(f64::to_bits));
                        let next = ids.len();
                        if next < MAX_SHARED_ROTATIONS { Some(*ids.entry(key).or_insert(next)) }
                        else { ids.get(&key).copied() }
                    }),
                    rotation,
                });
            }
        }
    }
    CubiePaths { cubies: paths.into_boxed_slice(), ..Default::default() }
}

#[derive(Clone, Copy, Debug, Default, PartialEq, serde::Serialize)]
pub struct Motion {
    pub rigid_degrees: f64,
    pub combined_degrees: f64,
}
fn turn(axis: usize, degrees: f64) -> M3 {
    let (s, c) = degrees.to_radians().sin_cos();
    let mut result = identity();
    let a = (axis + 1) % 3;
    let b = (axis + 2) % 3;
    result[a][a] = c;
    result[b][b] = c;
    result[a][b] = -s;
    result[b][a] = s;
    result
}
fn slab(shape: &Shape, position: [i32; 3]) -> M3 {
    shape
        .axis
        .map(|axis| turn(axis, shape.angles[(position[axis] + 1) as usize]))
        .unwrap_or_else(identity)
}
pub fn prepare(old: &Shape, new: &Shape, groups: &[Group]) -> Vec<M3> {
    let mut result = vec![];
    let mut include = |delta: M3| {
        if !result.contains(&delta) {
            result.push(delta);
        }
    };
    let axis = old
        .axis
        .or(new.axis)
        .or_else(|| groups.first().map(|g| g.axis));
    if let Some(axis) = axis.filter(|&a| {
        old.axis.is_none_or(|v| v == a)
            && new.axis.is_none_or(|v| v == a)
            && groups.iter().all(|g| g.axis == a)
    }) {
        for layer in 0..3 {
            let degrees = new.angles[layer] - old.angles[layer]
                + 90. * groups.iter().map(|g| g.offsets[layer]).sum::<i32>() as f64;
            include(turn(axis, degrees));
        }
    } else if groups.is_empty() && old.axis.is_none() && new.axis.is_none() {
        include(identity());
    } else {
        for x in -1..=1 {
            for y in -1..=1 {
                for z in -1..=1 {
                    let start = [x, y, z];
                    let mut position = start;
                    let mut moved = identity();
                    for group in groups {
                        let q = turn(
                            group.axis,
                            90. * group.offsets[(position[group.axis] + 1) as usize] as f64,
                        );
                        moved = mm(q, moved);
                        position = mv(q, position.map(|v| v as f64)).map(|v| v.round() as i32);
                    }
                    include(mm(
                        mm(slab(new, position), moved),
                        transpose(slab(old, start)),
                    ));
                }
            }
        }
    }
    result
}
pub fn measure_prepared(before: M3, after: M3, material: &[M3]) -> Motion {
    measure_camera(mm(transpose(before), after), material)
}
pub(super) fn measure_camera(camera: M3, material: &[M3]) -> Motion {
    motion_from_cosines(material.iter().map(|delta| camera_cosine(&camera, delta)))
}
pub(super) fn camera_cosine(camera: &M3, delta: &M3) -> f64 {
    let trace = (0..3).flat_map(|i| (0..3).map(move |j| (i, j)))
        .map(|(i, j)| camera[i][j] * delta[j][i]).sum::<f64>();
    ((trace - 1.) * 0.5).clamp(-1., 1.)
}
pub(super) fn motion_from_cosines(cosines: impl Iterator<Item = f64>) -> Motion {
    let (mut low, mut high) = (1_f64, -1_f64);
    for cosine in cosines {
        low = low.min(cosine);
        high = high.max(cosine);
    }
    Motion {
        rigid_degrees: high.acos().to_degrees(),
        combined_degrees: low.acos().to_degrees(),
    }
}
/// acos is monotone on the clamped cosine range. Taking extrema of the
/// shared angles returns the same two measurements as converting the extrema.
pub(super) fn screen_angles(angles: &[f64], indices: &[usize], rigid_limit: f64, combined_limit: f64) -> Option<Motion> {
    let mut motion = Motion { rigid_degrees: 180., combined_degrees: 0. };
    for &index in indices {
        let angle = angles[index];
        if angle > combined_limit { return None; }
        motion.rigid_degrees = motion.rigid_degrees.min(angle);
        motion.combined_degrees = motion.combined_degrees.max(angle);
    }
    if motion.rigid_degrees > rigid_limit || motion.combined_degrees > combined_limit {
        None
    } else {
        Some(motion)
    }
}
pub fn measure(before: M3, old: &Shape, after: M3, new: &Shape, groups: &[Group]) -> Motion {
    measure_prepared(before, after, &prepare(old, new, groups))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn pooled_angles_preserve_motion_and_exact_cutoffs() {
        let cosines = [1_f64, 1_f64.next_down(), -0.25, 0., -1., f64::NAN];
        let angles = cosines.map(|c| c.acos().to_degrees());
        for indices in [&[][..], &[1], &[5, 1, 2, 1], &[4, 0], &[3, 3], &[5]] {
            let expected = motion_from_cosines(indices.iter().map(|&i| cosines[i]));
            let r = expected.rigid_degrees;
            let c = expected.combined_degrees;
            for (rigid, combined) in [(r, c), (r.next_down(), c), (r, c.next_down()), (r.next_up(), c.next_up())] {
                assert_eq!(screen_angles(&angles, indices, rigid, combined),
                    (r <= rigid && c <= combined).then_some(expected));
            }
        }
    }

    #[test]
    fn a_full_material_cache_preserves_exact_motion_without_growing() {
        let cache = MaterialCache::default();
        for index in 0..MAX_MATERIAL_PATHS {
            cache.paths.borrow_mut().insert(
                vec![Group {
                    axis: 0,
                    offsets: [index as i32, 0, 0],
                }],
                CubiePaths::default(),
            );
        }
        let old = Shape::new(1, [30., 0., -15.]);
        let new = Shape::new(2, [-45., 0., 45.]);
        let groups = [
            Group {
                axis: 0,
                offsets: [0, 0, 1],
            },
            Group {
                axis: 1,
                offsets: [1, 0, 0],
            },
        ];
        for _ in 0..2 {
            assert_eq!(
                cache.prepare(&old, &new, &groups),
                prepare(&old, &new, &groups)
            );
            assert_eq!(cache.paths.borrow().len(), MAX_MATERIAL_PATHS);
        }
    }
    #[test]
    fn cached_cubie_paths_match_every_original_matrix_bit_for_bit() {
        let cache = MaterialCache::default();
        let shapes = [
            Shape::flat(),
            Shape::new(0, [30., 0., -15.]),
            Shape::new(1, [-45., 0., 45.]),
            Shape::new(2, [0., 0., 18.]),
        ];
        let group = |axis, offsets| Group { axis, offsets };
        let moves = [
            vec![],
            vec![group(0, [0, 0, 1])],
            vec![group(1, [-1, -1, 0])],
            vec![group(0, [0, 0, -1]), group(1, [1, 0, 0])],
            vec![
                group(2, [0, 1, 0]),
                group(0, [2, 2, 0]),
                group(1, [0, 0, -1]),
            ],
        ];
        let bits = |matrices: &[M3]| {
            matrices
                .iter()
                .flatten()
                .flatten()
                .map(|value| value.to_bits())
                .collect::<Vec<_>>()
        };
        for old in &shapes {
            for new in &shapes {
                let mut pair = MaterialPair::new(old, new);
                for groups in &moves {
                    let expected = prepare(old, new, groups);
                    let actual = cache.prepare(old, new, groups);
                    assert_eq!(bits(&actual), bits(&expected));
                    let range = pair.append(&cache, groups);
                    let camera = axis_rotation(1, 12.);
                    let cosines: Vec<_> = pair.matrices.iter().map(|m| camera_cosine(&camera, m)).collect();
                    assert_eq!(motion_from_cosines(pair.indices[range].iter().map(|&i| cosines[i])),
                        measure_camera(camera, &expected));
                    assert_eq!(
                        measure_prepared(identity(), axis_rotation(1, 12.), &actual),
                        measure_prepared(identity(), axis_rotation(1, 12.), &expected)
                    );
                }
            }
        }
        assert!(
            cache.paths.borrow().len() <= moves.len(),
            "Discrete paths must be shared across fitted shape pairs"
        );
    }
    #[test]
    fn rotation_and_turn_combine_before_limits() {
        // R x' = Lw in the immutable renderer convention.
        let flat = Shape::flat();
        let r = Group {
            axis: 0,
            offsets: [0, 0, -1],
        };
        let combined = measure(identity(), &flat, axis_rotation(0, 90.), &flat, &[r]);
        assert!(combined.rigid_degrees < 1e-6);
        assert!((combined.combined_degrees - 90.).abs() < 1e-6);
        let hold = measure(identity(), &flat, axis_rotation(0, 90.), &flat, &[]);
        assert!((hold.rigid_degrees - 90.).abs() < 1e-6);
        let wide = measure(
            identity(),
            &flat,
            identity(),
            &flat,
            &[Group {
                axis: 0,
                offsets: [1, 1, 0],
            }],
        );
        assert!((wide.rigid_degrees - combined.rigid_degrees).abs() < 1e-6);
        assert!((wide.combined_degrees - combined.combined_degrees).abs() < 1e-6);
        let tables = super::super::cube::Tables::load();
        let mut state = tables.identity.clone();
        for token in ["R", "x'"] {
            state = tables.moves[token].iter().map(|&i| state[i]).collect();
        }
        let expected: Vec<_> = tables.moves["Lw"]
            .iter()
            .map(|&i| tables.identity[i])
            .collect();
        assert_eq!(state, expected);
    }
    #[test]
    fn middle_slab_gauge_is_layer_motion() {
        let moved = Shape::new(0, [-45., 0., -45.]);
        let m = measure(
            identity(),
            &Shape::flat(),
            axis_rotation(0, 45.),
            &moved,
            &[],
        );
        assert!(m.rigid_degrees < 1e-6);
        assert!((m.combined_degrees - 45.).abs() < 1e-6);
    }
    #[test]
    fn unrelated_rotation_increases_total_motion() {
        let m = measure(
            identity(),
            &Shape::flat(),
            axis_rotation(1, 45.),
            &Shape::flat(),
            &[Group {
                axis: 0,
                offsets: [0, 0, 1],
            }],
        );
        assert!((m.rigid_degrees - 45.).abs() < 1e-6);
        assert!(m.combined_degrees > 90.);
    }
}
