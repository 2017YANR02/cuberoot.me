//! Construct the last-layer branches from the observed colours. A branch
//! still has to explain the images before the tracker can accept it.
use super::{lattice::Lattice, Context};
use crate::projection::{hstate, Geometry, State};
use std::collections::HashMap;
use std::fs;
use std::io::{BufWriter, Write};

pub(super) fn oriented(ctx: &mut Context, file: &str) -> Result<(), String> {
    let (g, lattice) = (&ctx.g, &mut ctx.lattice);
    let input = fs::read_to_string(file).map_err(|_| "No OLL list")?;
    lattice.nodes.push(Default::default());
    for line in input.lines() {
        let mut at = 0;
        let mut word = Vec::new();
        for token in line.split_whitespace() {
            let action = token.parse::<usize>().map_err(|_| "Invalid OLL turn")?;
            if action == 0 || action >= g.moves.len() {
                return Err("Invalid OLL turn".into());
            }
            word.push(action);
            at = lattice.extend(at, action);
        }
        if !word.is_empty() {
            lattice.nodes[at as usize].terminal = true;
            lattice.words.push(word);
        }
    }
    if lattice.words.is_empty() {
        return Err("No matching OLL".into());
    }
    ctx.pll = true;
    ctx.is_oll = true;
    Ok(())
}

fn by_center(state: &State) -> State {
    let mut colours = [0; 6];
    for face in 0..6 {
        colours[state[face * 16 + 5] as usize] = face as u8;
    }
    state.map(|c| colours[c as usize])
}

fn odd(g: &Geometry, word: &[usize]) -> bool {
    word.iter().any(|&id| {
        let m = &g.moves[id];
        (m.inner && m.width == 1) || (!m.inner && m.width == 2)
    })
}

pub(super) fn select(
    ctx: &mut Context,
    initial: &State,
    file: &str,
    out: &str,
) -> Result<(), String> {
    let (g, lattice) = (&ctx.g, &mut ctx.lattice);
    let mut catalogue = Lattice::default();
    catalogue.read(g, file, false)?;
    lattice.nodes.push(Default::default());
    let mut matches =
        BufWriter::new(fs::File::create(format!("{out}.candidates")).map_err(|e| e.to_string())?);
    let goal = g.canon(&g.solved);
    let play =
        |start: State, word: &[usize]| word.iter().fold(start, |s, &id| g.moves[id].apply(&s));
    let words = &catalogue.words;
    let mut reverse = HashMap::<u64, Vec<usize>>::new();
    for (index, word) in words.iter().enumerate() {
        let key = hstate(&by_center(&play(g.solved, word)));
        reverse.entry(key).or_default().push(index);
    }

    for first in &g.moves {
        if first.id != 0 && (first.inner || first.width != 1) {
            continue;
        }
        let start = first.apply(initial);
        let mut match_state = |state: &State, head: &[usize], wide: bool| -> Result<(), String> {
            let Some(indices) = reverse.get(&hstate(&by_center(state))) else {
                return Ok(());
            };
            for &index in indices {
                let word = &words[index];
                if !head.is_empty() && (wide == odd(g, word) || (!wide && word.len() > 9)) {
                    continue;
                }
                let mut path = Vec::with_capacity(1 + head.len() + word.len());
                if first.id != 0 {
                    path.push(first.id);
                }
                for seq in [head, word.as_slice()] {
                    path.extend(seq.iter().rev().map(|&id| g.moves[id].inv));
                }
                // Check all 96 stickers as well as the canonical hash.
                let end = play(*initial, &path);
                if g.canon(&end) != goal || !g.rotations.iter().any(|op| op.apply(&g.solved) == end)
                {
                    continue;
                }
                let mut at = 0;
                for &id in &path {
                    at = lattice.extend(at, id);
                }
                let node = &mut lattice.nodes[at as usize];
                if !node.terminal {
                    node.terminal = true;
                    for &id in &path {
                        write!(matches, "{} ", g.moves[id].name).map_err(|e| e.to_string())?;
                    }
                    writeln!(matches).map_err(|e| e.to_string())?;
                    lattice.words.push(path);
                }
            }
            Ok(())
        };
        match_state(&start, &[], false)?;
        for head in words {
            let wide = odd(g, head);
            if wide && head.len() > 9 {
                continue;
            }
            let state = head.iter().rev().fold(start, |s, &id| g.moves[id].undo(&s));
            match_state(&state, head, wide)?;
        }
    }
    matches.flush().map_err(|e| e.to_string())?;
    if lattice.words.is_empty() {
        return Err("No matching last-layer word".into());
    }
    ctx.pll = true;
    Ok(())
}
