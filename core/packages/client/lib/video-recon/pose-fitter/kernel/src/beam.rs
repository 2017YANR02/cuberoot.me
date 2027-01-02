//! One step of the generic sticker search. The projection supplies scores for
//! each possible colour. This code only sees physical permutations and states.
use crate::{camera::run, gather, scatter};
use std::collections::HashSet;

const EMPTY: u8 = 255;
struct Action<'a> {
    to: Vec<u16>,
    slots: &'a [f64],
    delta: &'a [f64],
    penalty: f64,
    legal: &'a [f64],
}

impl Action<'_> {
    fn gain(&self, state: &[u8], colors: usize, backwards: bool) -> f64 {
        let mut gain = -self.penalty;
        for &slot in self.slots {
            let i = slot as usize;
            let color = state[if backwards { self.to[i] as usize } else { i }];
            if color != EMPTY {
                gain += self.delta[i * colors + color as usize];
            }
        }
        gain
    }
}

struct Candidate {
    parent: usize,
    action: usize, // zero means hold
    score: f64,
    gain: f64,
    margin: f64,
}

fn take<'a>(input: &mut &'a [f64], len: usize) -> &'a [f64] {
    let (head, tail) = input.split_at(len);
    *input = tail;
    head
}

// Keep each path's original position, including the hold. A hold still
// competes for the margin where the time lattice forbids returning one.
#[no_mangle]
pub extern "C" fn advance(
    len: usize,
    n: usize,
    colors: usize,
    batch: usize,
    count: usize,
    width: usize,
    backwards: bool,
    allow_hold: bool,
) -> *const u64 {
    assert!((1..=65536).contains(&n) && (1..=255).contains(&colors));
    assert!(width <= 256 && batch <= 256 && count <= 8192);
    let stride = n + 5;
    run(
        len,
        2 + width * stride,
        |mut input: &[f64], out: &mut [f64]| {
            let hold = take(&mut input, n * colors);
            let mut states = Vec::with_capacity(batch);
            let mut scores = Vec::with_capacity(batch);
            for _ in 0..batch {
                scores.push(take(&mut input, 1)[0]);
                states.push(
                    take(&mut input, n)
                        .iter()
                        .map(|&v| v as u8)
                        .collect::<Vec<_>>(),
                );
            }
            let mut actions = Vec::with_capacity(count);
            for _ in 0..count {
                let header = take(&mut input, 3);
                actions.push(Action {
                    penalty: header[0],
                    legal: take(&mut input, if header[1] == 0.0 { 0 } else { batch }),
                    slots: take(&mut input, header[2] as usize),
                    to: take(&mut input, n).iter().map(|&i| i as u16).collect(),
                    delta: take(&mut input, n * colors),
                });
            }
            assert!(input.is_empty());

            let mut candidates = Vec::with_capacity(batch * (count + 1));
            for (parent, state) in states.iter().enumerate() {
                // Accumulate each term before adding the path's previous score.
                // Different rounding here can move a tie across the beam cutoff.
                let mut still = 0.;
                for (i, &color) in state.iter().enumerate() {
                    if color != EMPTY {
                        still += hold[i * colors + color as usize];
                    }
                }
                let score = scores[parent] + still;
                let start = candidates.len();
                candidates.push(Candidate {
                    parent,
                    action: 0,
                    score,
                    gain: 0.,
                    margin: 0.,
                });
                let mut best = start;
                let mut runner = f64::NEG_INFINITY;
                for (i, action) in actions.iter().enumerate() {
                    if !action.legal.is_empty() && action.legal[parent] == 0. {
                        continue;
                    }
                    let gain = action.gain(state, colors, backwards);
                    if gain > candidates[best].gain {
                        runner = candidates[best].gain;
                        best = candidates.len();
                    } else if gain > runner {
                        runner = gain;
                    }
                    candidates.push(Candidate {
                        parent,
                        action: i + 1,
                        score: score + gain,
                        gain,
                        margin: 0.,
                    });
                }
                let top = candidates[best].gain;
                for (i, candidate) in candidates[start..].iter_mut().enumerate() {
                    candidate.margin =
                        candidate.gain - if start + i == best { runner } else { top };
                }
            }
            // Stable order also chooses the same arc when two half-turns tie.
            candidates.sort_by(|a, b| b.score.partial_cmp(&a.score).unwrap());
            out[0] = candidates.len() as f64;
            let mut seen = HashSet::with_capacity(width);
            for c in candidates {
                if seen.len() == width {
                    break;
                }
                let parent = &states[c.parent];
                let state = if c.action == 0 {
                    if !allow_hold {
                        continue;
                    }
                    parent.clone()
                } else {
                    let to = &actions[c.action - 1].to;
                    if backwards {
                        gather(parent, to)
                    } else {
                        let mut dst = vec![0; n];
                        scatter(parent, to, &mut dst);
                        dst
                    }
                };
                if seen.contains(&state) {
                    continue;
                }
                let offset = 2 + stride * seen.len();
                let row = &mut out[offset..offset + stride];
                row[..5].copy_from_slice(&[
                    c.parent as f64,
                    c.action as f64,
                    c.score,
                    c.gain,
                    c.margin,
                ]);
                for (v, &color) in row[5..].iter_mut().zip(&state) {
                    *v = color as f64;
                }
                seen.insert(state);
            }
            out[1] = seen.len() as f64;
        },
    )
}
