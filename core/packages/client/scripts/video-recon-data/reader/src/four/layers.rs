//! A wide return can conceal a catch. Probe the outer and adjacent inner
//! layers independently unless the request explicitly couples them with '+'.
use super::{
    num,
    phase::{motion_field, Probe},
    require,
};
use crate::projection::{read_state, warm_highlights, Geometry, Movie, Pose};
use std::fs::{self, File};
use std::io::{BufWriter, Write};

pub(super) fn run(g: &Geometry, movie: &mut Movie, input: &str, dest: &str) -> Result<(), String> {
    const OPEN: &str = "Missing independent layer scan";
    const MALFORMED: &str = "Invalid layer probe";
    const INCOMPLETE: &str = "Incomplete independent layer scan";
    let mut field = motion_field(movie.side);
    let src = fs::read_to_string(input).map_err(|_| OPEN)?;
    let mut tokens = src.split_ascii_whitespace();
    let mut out = BufWriter::new(File::create(dest).map_err(|_| OPEN)?);
    let mut warmed = vec![false; movie.frames.len()];
    while let Some(tag) = tokens.next() {
        let index = tag.parse::<i32>().map_err(|_| INCOMPLETE)? as usize;
        let name = tokens.next().ok_or(MALFORMED)?;
        let text = tokens.next().ok_or(MALFORMED)?;
        let reference = Pose::read(&mut tokens).map_err(|_| MALFORMED)?;
        require(
            index < movie.frames.len() && reference.s > 0.0,
            "Invalid layer frame",
        )?;
        let state = read_state(text).map_err(|_| "Invalid layer state")?;
        let together = name.starts_with('+');
        let name = name.strip_prefix('+').unwrap_or(name);
        let turn = g
            .moves
            .iter()
            .find(|m| m.name == name)
            .filter(|m| m.id > 0 && !m.half && (together || (m.width == 1 && !m.inner)))
            .ok_or("Expected an outer layer")?;
        if !warmed[index] {
            warm_highlights(&mut movie.frames[index]);
            warmed[index] = true;
        }
        field.build(&movie.frames[index]);
        let mut parts = [0; 4];
        if together {
            parts[turn.lo..=turn.hi].fill(1);
        } else {
            parts[turn.lo] = 1;
            parts[if turn.lo == 3 { 2 } else { 1 }] = 2;
        }
        let probe = Probe {
            g,
            field: &field,
            state: &state,
            reference,
            turn,
            parts,
        };
        write!(out, "{index}").map_err(|_| INCOMPLETE)?;
        let limit = if together { 0 } else { 7 };
        for outer in -7..=7 {
            for inner in -limit..=limit {
                let steps = [0, outer, inner];
                let (value, mass, fit) = probe.fit(if together { &steps[..2] } else { &steps });
                write!(
                    out,
                    " {}:{}:{}:{}:{}",
                    outer * 15,
                    inner * 15,
                    num(value, 6),
                    num(mass, 6),
                    num(fit, 6)
                )
                .map_err(|_| INCOMPLETE)?;
            }
        }
        writeln!(out).map_err(|_| INCOMPLETE)?;
    }
    out.flush().map_err(|_| INCOMPLETE.to_owned())
}
