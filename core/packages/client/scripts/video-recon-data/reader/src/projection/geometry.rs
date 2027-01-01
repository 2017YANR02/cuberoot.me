//! The 96 sticker permutations come from the simulator. A turn maps
//! source to destination, while reading the resulting state uses its inverse.
use super::{number, Pose, V};
use std::ops::Deref;
use std::path::Path;
use std::str::FromStr;

pub type State = [u8; 96];

pub fn state_text(s: &State) -> String {
    s.iter().map(|&color| char::from(b'0' + color)).collect()
}

pub fn read_state(text: &str) -> Result<State, String> {
    if text.len() != 96 || !text.bytes().all(|b| (b'0'..=b'5').contains(&b)) {
        return Err("Invalid 4x4 state".into());
    }
    Ok(std::array::from_fn(|i| text.as_bytes()[i] - b'0'))
}

pub fn hstate(s: &State) -> u64 {
    s.as_chunks::<8>().0.iter().fold(1234567, |hash, &block| {
        (hash ^ u64::from_le_bytes(block))
            .wrapping_mul(0x517cc1b727220a95)
            .rotate_left(19)
    })
}

const INVALID: &str = "Invalid 4x4 geometry";

#[derive(Clone, Copy, Debug)]
pub struct Op {
    pub src: State,
    pub to: State,
}

impl Default for Op {
    fn default() -> Self {
        let identity = std::array::from_fn(|i| i as u8);
        Self {
            src: identity,
            to: identity,
        }
    }
}

impl Op {
    fn read<'a>(tokens: &mut impl Iterator<Item = &'a str>) -> Result<Self, String> {
        let mut src = [u8::MAX; 96];
        let mut to = [0; 96];
        for (i, dest) in to.iter_mut().enumerate() {
            let j: usize = number(tokens, INVALID)?;
            if j >= 96 || src[j] != u8::MAX {
                return Err(INVALID.into());
            }
            src[j] = i as u8;
            *dest = j as u8;
        }
        Ok(Self { src, to })
    }

    #[inline]
    pub fn apply(&self, s: &State) -> State {
        std::array::from_fn(|i| s[self.src[i] as usize])
    }

    #[inline]
    pub fn undo(&self, s: &State) -> State {
        std::array::from_fn(|i| s[self.to[i] as usize])
    }
}

#[derive(Clone, Debug, Default)]
pub struct Move {
    pub op: Op,
    pub name: String,
    pub axis: i32,
    pub lo: usize,
    pub hi: usize,
    pub q: i32,
    pub id: usize,
    pub inv: usize,
    pub inner: bool,
    pub half: bool,
    pub width: usize,
}

impl Deref for Move {
    type Target = Op;
    fn deref(&self) -> &Op {
        &self.op
    }
}

#[derive(Clone, Copy, Debug, Default)]
pub struct Rot {
    pub axis: [usize; 3],
    pub sign: V,
}

impl Rot {
    fn from_normals(norm: &[V; 96], op: &Op) -> Self {
        let mut rot = Self::default();
        for i in (0..96).step_by(16) {
            if let Some(k) = norm[i].iter().position(|&x| x > 0.0) {
                for (m, &sign) in norm[op.to[i] as usize].iter().enumerate() {
                    if sign != 0.0 {
                        rot.axis[m] = k;
                        rot.sign[m] = sign;
                    }
                }
            }
        }
        rot
    }

    #[inline]
    pub fn mul_vec(self, v: V) -> V {
        std::array::from_fn(|i| self.sign[i] * v[self.axis[i]])
    }

    #[inline]
    pub fn mul(self, p: Pose) -> Pose {
        Pose {
            r: self.mul_vec(p.r),
            u: self.mul_vec(p.u),
            t: self.mul_vec(p.t),
            ..p
        }
    }
}

#[derive(Clone, Debug)]
pub struct Geometry {
    pub c: [V; 96],
    pub norm: [V; 96],
    pub solved: State,
    pub layer: [[usize; 3]; 96],
    pub moves: Vec<Move>,
    pub rotations: Vec<Op>,
    pub variants: [Rot; 24],
    pub inverse_rot: [usize; 24],
    rotation_ids: [[usize; 4]; 3],
}

impl Default for Geometry {
    fn default() -> Self {
        Self {
            c: [[0.0; 3]; 96],
            norm: [[0.0; 3]; 96],
            solved: std::array::from_fn(|i| (i / 16) as u8),
            layer: [[0; 3]; 96],
            moves: Vec::with_capacity(82),
            rotations: Vec::with_capacity(24),
            variants: [Rot::default(); 24],
            inverse_rot: [0; 24],
            rotation_ids: [[0; 4]; 3],
        }
    }
}

impl Geometry {
    pub fn read(path: impl AsRef<Path>) -> Result<Self, String> {
        std::fs::read_to_string(path)
            .map_err(|e| e.to_string())?
            .parse()
    }

    pub fn nearest_rot(&self, p: &Pose, reference: &Pose) -> usize {
        let mut best = 1e8;
        let mut index = 0;
        for (i, variant) in self.variants.iter().enumerate() {
            let angle = variant.mul(*p).angle(reference);
            if angle < best {
                best = angle;
                index = i;
            }
        }
        index
    }

    pub fn nearest(&self, p: &Pose, reference: &Pose) -> Pose {
        self.variants[self.nearest_rot(p, reference)].mul(*p)
    }

    pub fn canon(&self, s: &State) -> u64 {
        let mut best = &self.rotations[0];
        for candidate in &self.rotations[1..] {
            for (&a, &b) in candidate.src.iter().zip(&best.src) {
                let (left, right) = (s[a as usize], s[b as usize]);
                if left != right {
                    if left < right {
                        best = candidate;
                    }
                    break;
                }
            }
        }
        hstate(&best.apply(s))
    }

    pub fn rotation_id(&self, axis: usize, q: i32) -> usize {
        self.rotation_ids[axis][q.rem_euclid(4) as usize]
    }

    fn index_rotations(&mut self) -> Result<(), String> {
        for (i, op) in self.rotations.iter().enumerate() {
            self.inverse_rot[i] = self
                .rotations
                .iter()
                .position(|r| r.to == op.src)
                .ok_or(INVALID)?;
        }
        // Two non-collinear sticker centres identify each whole-cube rotation.
        for axis in 0..3 {
            let (y, z) = ((axis + 1) % 3, (axis + 2) % 3);
            let mut probes = [self.c[0], self.c[9]];
            for id in &mut self.rotation_ids[axis] {
                *id = self
                    .variants
                    .iter()
                    .position(|v| {
                        v.mul_vec(self.c[0]) == probes[0] && v.mul_vec(self.c[9]) == probes[1]
                    })
                    .ok_or(INVALID)?;
                for p in &mut probes {
                    (p[y], p[z]) = (p[z], -p[y]);
                }
            }
        }
        Ok(())
    }
}

impl FromStr for Geometry {
    type Err = String;

    fn from_str(text: &str) -> Result<Self, Self::Err> {
        let mut tokens = text.split_whitespace();
        let mut g = Self::default();
        for i in 0..96 {
            for v in g.c[i].iter_mut().chain(&mut g.norm[i]) {
                *v = number(&mut tokens, INVALID)?;
                if !v.is_finite() {
                    return Err(INVALID.into());
                }
            }
            g.layer[i] = g.c[i].map(|x| (2.0 + x * 4.0 / 3.0).floor().clamp(0.0, 3.0) as usize);
        }

        if number::<usize>(&mut tokens, INVALID)? != 24 {
            return Err(INVALID.into());
        }
        for variant in &mut g.variants {
            let op = Op::read(&mut tokens)?;
            *variant = Rot::from_normals(&g.norm, &op);
            if (0..96).any(|i| variant.mul_vec(g.c[i]) != g.c[op.to[i] as usize]) {
                return Err(INVALID.into());
            }
            g.rotations.push(op);
        }
        g.index_rotations()?;

        if number::<usize>(&mut tokens, INVALID)? != 81 {
            return Err(INVALID.into());
        }
        g.moves.push(Move {
            name: "-".into(),
            axis: -1,
            ..Move::default()
        });
        for id in 1..=81 {
            let name = tokens.next().ok_or(INVALID)?.to_owned();
            let axis: usize = number(&mut tokens, INVALID)?;
            let lo: usize = number(&mut tokens, INVALID)?;
            let hi: usize = number(&mut tokens, INVALID)?;
            let q: i32 = number(&mut tokens, INVALID)?;
            if axis >= 3 || hi >= 4 || lo > hi || hi - lo >= 3 || !matches!(q, -2 | -1 | 1 | 2) {
                return Err(INVALID.into());
            }
            let op = Op::read(&mut tokens)?;
            let rot = &g.rotations[g.rotation_id(axis, q)];
            for (i, &dest) in op.to.iter().enumerate() {
                let moved = (lo..=hi).contains(&g.layer[i][axis]);
                let expected = if moved { rot.to[i] } else { i as u8 };
                if dest != expected {
                    return Err(INVALID.into());
                }
            }
            g.moves.push(Move {
                op,
                name,
                axis: axis as i32,
                lo,
                hi,
                q,
                id,
                inv: 0,
                inner: lo > 0 && hi < 3,
                half: q.abs() == 2,
                width: hi - lo + 1,
            });
        }
        for i in 0..g.moves.len() {
            g.moves[i].inv = g
                .moves
                .iter()
                .position(|m| m.to == g.moves[i].src)
                .ok_or(INVALID)?;
        }
        Ok(g)
    }
}
