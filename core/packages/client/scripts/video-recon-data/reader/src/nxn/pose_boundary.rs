//! A sharp frontal grid can hide a foreshortened side. The same silhouette
//! measurement is shared by every hypothesis for one frame.
use super::*;

const DIRECTIONS: usize = 16;
const STRIDE: usize = 8;
const CELLS: usize = SIDE / STRIDE;
const MIN_TILES: usize = 60;

#[derive(Clone, Copy, Default)]
struct Point {
    x: f32,
    y: f32,
}

#[derive(Clone, Default)]
pub(crate) struct PoseBoundary {
    dir: [Point; DIRECTIONS],
    limit: [f32; DIRECTIONS],
    count: usize,
}

impl PoseBoundary {
    pub(crate) fn new(im: &FieldMap) -> Self {
        // Ignore white (shirts, reflections) and isolated coloured patches.
        let center = |i: usize| (i as f32 + 0.5) * STRIDE as f32;
        let mut valid = [[false; CELLS]; CELLS];
        for (y, row) in valid.iter_mut().enumerate() {
            for (x, v) in row.iter_mut().enumerate() {
                let tap = im.tap(center(x), center(y), STRIDE as f32 * 0.5, 0, 1.0);
                *v = tap.mass - tap.gain > 0.52;
            }
        }
        let mut result = Self::default();
        let mut samples = [Point::default(); CELLS * CELLS];
        for y in 1..CELLS - 1 {
            for x in 1..CELLS - 1 {
                if !valid[y][x] {
                    continue;
                }
                let mut neighbors = 0;
                for row in &valid[y - 1..=y + 1] {
                    for &v in &row[x - 1..=x + 1] {
                        neighbors += i32::from(v);
                    }
                }
                if neighbors >= 5 {
                    samples[result.count] = Point {
                        x: center(x),
                        y: center(y),
                    };
                    result.count += 1;
                }
            }
        }
        if result.count < MIN_TILES {
            return result;
        }

        // Trim about 1% along each direction, so isolated finger edges and
        // timer logos do not determine the silhouette.
        let mut values = [0.0; CELLS * CELLS];
        let k = result.count - 1 - result.count / 90;
        for i in 0..DIRECTIONS {
            let a = i as f32 * (4.0 * Q / DIRECTIONS as f32);
            let dir = Point {
                x: a.cos(),
                y: a.sin(),
            };
            result.dir[i] = dir;
            for j in 0..result.count {
                values[j] = samples[j].x * dir.x + samples[j].y * dir.y;
            }
            values[..result.count].select_nth_unstable_by(k, f32::total_cmp);
            result.limit[i] = values[k];
        }
        result
    }

    pub(crate) fn cost(&self, g: &Geometry, p: Pose, cut: i32, angle: f32) -> f32 {
        if self.count < MIN_TILES {
            return 0.0;
        }
        let mut bound = [-1e5f32; DIRECTIONS];
        let (axis, mask) = if cut >= 0 {
            let c = &g.cuts[cut as usize];
            (c.axis as usize, c.mask as u32)
        } else {
            (0, 0)
        };
        let a = (axis + 1) % 3;
        let b = (axis + 2) % 3;
        let mut section = |pose: &Pose, t: f32| {
            for va in [-1.5, 1.5] {
                for vb in [-1.5, 1.5] {
                    let mut v = [0.0; 3];
                    v[axis] = t;
                    v[a] = va;
                    v[b] = vb;
                    let scale = p.s / (1.0 - p.f * dot(pose.t, v));
                    let x = p.x + scale * dot(pose.r, v);
                    let y = p.y - scale * dot(pose.u, v);
                    for (limit, dir) in bound.iter_mut().zip(&self.dir) {
                        *limit = limit.max(x * dir.x + y * dir.y);
                    }
                }
            }
        };
        if mask == 0 || angle.abs() < 0.01 {
            section(&p, -1.5);
            section(&p, 1.5);
        } else {
            // The hull includes both moving and fixed slabs, respecting
            // physical layer widths on each side of a partial turn.
            let first = mask.trailing_zeros() as usize;
            let end = (u32::BITS - mask.leading_zeros()) as usize;
            let plane = |i: usize| {
                if i == 0 {
                    return -1.5;
                }
                if i == g.n {
                    return 1.5;
                }
                (i as f32 - 0.5 * g.n as f32) * 3.0 / (g.n as f32 + 2.0 * (g.ratio - 1.0))
            };
            let q = spin(p, axis as i32, angle);
            section(&q, plane(first));
            section(&q, plane(end));
            section(&p, if first > 0 { -1.5 } else { plane(end) });
            section(&p, if end < g.n { 1.5 } else { plane(first) });
        }
        // Allow a sticker of slack in the missing projected area.
        let mut missing = 0.0;
        for (limit, edge) in self.limit.iter().zip(bound) {
            missing += (limit - edge).clamp(0.0, p.s);
        }
        (missing * (4.0 * g.n as f32 * g.n as f32 / (DIRECTIONS as f32 * 3.0 * SIDE as f32 * 0.17))
            - 1.0)
            .max(0.0)
    }

    // Pivoting requires colour transitions on the near face. Smaller grids
    // can look identical on nearly monochrome boards.
    fn textured(pr: &Projection<'_>) -> bool {
        let n = pr.g.n;
        let mut changes = 0;
        for base in (0..pr.g.count).step_by(n * n) {
            for j in 0..n {
                for k in 1..n {
                    let row = base + j * n + k;
                    let column = base + k * n + j;
                    changes += usize::from(pr.board[row - 1] != pr.board[row]);
                    changes += usize::from(pr.board[column - n] != pr.board[column]);
                }
            }
        }
        changes > 6 * n * (n - 1)
    }

    // After refinement, preserve the board, cut and its angle. Pivot around
    // the near face at step sizes measured in physical layer pitches.
    pub(crate) fn adjust(
        &self,
        pr: &Projection<'_>,
        est: &mut Estimate,
        pen: &Penalty,
        weight: f32,
        use_contour: bool,
    ) {
        if weight <= 0.0 || self.count < MIN_TILES {
            return;
        }
        let missing = self.cost(pr.g, est.p, est.cut, est.angle);
        if missing == 0.0 || (!use_contour && !Self::textured(pr)) {
            return;
        }
        est.value -= weight * missing;
        if missing < 0.15 {
            return;
        }
        let n = pr.g.n as f32;
        for step in [1.5 / n, 0.75 / n, 0.375 / n] {
            for k in [3, 4] {
                let p = est.p;
                for sign in [1.0, -1.0] {
                    let a = sign * step;
                    let mut q = p.step(k, a, pr.g.camera());
                    if k == 3 {
                        q.y += p.s * 1.5 * a;
                    } else {
                        q.x += p.s * 1.5 * a;
                    }
                    let m = pr.fit(q, est.cut, est.angle, 0.37);
                    let value = m.score()
                        - pen.cost(q, est.angle)
                        - weight * self.cost(pr.g, q, est.cut, est.angle);
                    if value > est.value {
                        est.p = q;
                        est.value = value;
                        est.quality = m;
                    }
                }
            }
        }
    }
}
