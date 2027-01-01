//! Inspect the view on the mat and refit proposed pickup turns to the
//! moving frames. Preserve the untouched suffix of each candidate verbatim.
use super::{
    finish::read_guide,
    look, next, num, parse, require,
    rerank::{Alignment, Mode, Refinement},
    Context, Track,
};
use crate::projection::{
    read_state, state_text, suppress_background, warm_highlights, Geometry, Movie, Pose, Profile,
};
use std::fs;
use std::io::{BufWriter, Write};
use std::path::Path;

struct Line<'a> {
    track: Track,
    original: &'a str,
}

fn read_route<'a>(geo: &Geometry, text: &'a str) -> Result<Vec<Line<'a>>, String> {
    let mut rows = Vec::new();
    for (index, original) in text.lines().rev().enumerate() {
        let mut fields = original.split_whitespace();
        let i: usize = next(&mut fields, "Invalid row")?;
        require(i == index, "Missing frame")?;
        let _time: f32 = next(&mut fields, "Invalid row")?;
        let name = fields.next().ok_or("Invalid row")?;
        let fit = next(&mut fields, "Invalid row")?;
        let mass = next(&mut fields, "Invalid row")?;
        let value = next(&mut fields, "Invalid row")?;
        let score = next(&mut fields, "Invalid row")?;
        let count = next(&mut fields, "Invalid row")?;
        let _rank: i32 = next(&mut fields, "Invalid row")?;
        let p = Pose::read(&mut fields).map_err(|_| "Invalid row")?;
        let paint = fields.next().ok_or("Invalid row")?;
        let action = geo
            .moves
            .iter()
            .find(|m| m.name == name)
            .ok_or("Invalid candidate move")?
            .id;
        let s = read_state(paint)?;
        let track = Track {
            action,
            fit,
            mass,
            value,
            score,
            count,
            p,
            s,
            ..Track::default()
        };
        rows.push(Line { track, original });
    }
    Ok(rows)
}

fn token<'a>(text: &mut &'a str) -> &'a str {
    let trimmed = text.trim_start();
    let end = trimmed.find(char::is_whitespace).unwrap_or(trimmed.len());
    let (word, rest) = trimmed.split_at(end);
    *text = rest;
    word
}

// Match std::quoted, including backslash escapes in a file name with spaces.
fn quoted_path(text: &mut &str) -> Result<String, String> {
    let Some(tail) = text.trim_start().strip_prefix('"') else {
        return Ok(token(text).to_owned());
    };
    let mut path = String::new();
    let mut chars = tail.chars();
    while let Some(c) = chars.next() {
        match c {
            '"' => {
                *text = chars.as_str();
                return Ok(path);
            }
            '\\' => path.push(chars.next().ok_or("Invalid candidate path")?),
            _ => path.push(c),
        }
    }
    Err("Invalid candidate path".into())
}

struct Candidate<'a> {
    index: i32,
    route: String,
    origin: usize,
    initial: &'a str,
    seq: Vec<usize>,
}

impl<'a> Candidate<'a> {
    fn read(geo: &Geometry, input: &mut &'a str) -> Result<Self, String> {
        let index = parse(token(input))?;
        let route = quoted_path(input)?;
        let origin = token(input).parse().map_err(|_| "Bad candidate interval")?;
        let initial = token(input);
        let n: usize = token(input).parse().map_err(|_| "Bad candidate length")?;
        require(n <= 5, "Bad candidate length")?;
        let mut seq = Vec::with_capacity(n);
        for _ in 0..n {
            let name = token(input);
            let turn = geo
                .moves
                .iter()
                .find(|m| m.name == name)
                .ok_or("Unknown candidate")?;
            seq.push(turn.id);
        }
        Ok(Self {
            index,
            route,
            origin,
            initial,
            seq,
        })
    }

    fn write(
        &self,
        ctx: &Context,
        movie: &Movie,
        dir: &str,
        raw: &[Line<'_>],
        hold: usize,
        path: Alignment,
    ) -> Result<(), String> {
        let i = path.track.len() - 1;
        let start = &raw[i].track;
        let mut state = start.s;
        let mut count = start.count;
        let file = Path::new(dir).join(format!("option{}.dat", self.index));
        let mut out = BufWriter::new(fs::File::create(file).map_err(|e| e.to_string())?);
        let (mut weighted, mut weight) = (0.0, 0.0);
        for j in (i..raw.len()).rev() {
            writeln!(out, "{}", raw[j].original).map_err(|e| e.to_string())?;
            if j > i && j < hold + 55 {
                weighted += raw[j].track.fit;
                weight += 1.0;
            }
        }

        let (mut total, mut early, mut visible) = (0.0, 0.0, 0.0);
        for (j, point) in path.track.iter().enumerate().skip(1) {
            let k = i - j;
            let turn = &ctx.g.moves[point.action];
            count += i32::from(point.action != 0);
            state = turn.apply(&state);
            total += point.fit;
            let w = if k < hold {
                early += point.fit;
                (24.0 / hold as f32).max(1.0)
            } else {
                1.0
            };
            weighted += w * point.fit;
            weight += w;
            visible += point.mass;
            writeln!(
                out,
                "{k} {} {} {} {} {} {} {count} 0 {:.8} {}",
                num(movie.frames[k].time, 8),
                turn.name,
                num(point.fit, 8),
                num(point.mass, 8),
                num(point.value, 8),
                num(point.score + start.score, 8),
                point.pose,
                state_text(&state)
            )
            .map_err(|e| e.to_string())?;
        }
        out.flush().map_err(|e| e.to_string())?;
        require(self.initial == state_text(&state), "Identity mismatch")?;
        println!(
            "{} {i} {} {} {} {} {} {count}",
            self.index,
            num(early / hold as f32, 6),
            num(total / i as f32, 6),
            num(visible / i as f32, 6),
            num(weighted / weight, 6),
            num(path.score, 6)
        );
        Ok(())
    }
}

pub(super) fn fit(args: &[String]) -> Result<(), String> {
    require(args.len() == 8, "Invalid arguments")?;
    let ctx = Context::new(Geometry::read(&args[2])?, Profile::Motion, true)?;
    let mut movie = Movie::read(&args[3])?;
    let hold: i32 = parse(&args[7])?;
    require(
        hold >= 1 && (hold as usize) < movie.frames.len(),
        "Invalid pickup interval",
    )?;
    let hold = hold as usize;
    let guide = read_guide(&args[4], movie.frames.len(), "Missing guide")?;
    let mut sizes = Vec::with_capacity(guide.len());
    for (frame, [x, y, z]) in movie.frames.iter_mut().zip(guide) {
        (frame.dx, frame.dy, frame.dz) = (x, y, z);
        sizes.push(z);
    }
    sizes.sort_unstable_by(f32::total_cmp);
    movie.side = 0.67 * sizes[sizes.len() / 2];

    let candidates = fs::read_to_string(&args[5]).map_err(|e| e.to_string())?;
    let mut input = candidates.as_str();
    let mut prepared = 0;
    while !input.trim_start().is_empty() {
        let candidate = Candidate::read(&ctx.g, &mut input)?;
        let text = fs::read_to_string(&candidate.route).map_err(|_| "Bad candidate interval")?;
        let raw = read_route(&ctx.g, &text)?;
        let mut i = candidate.origin;
        require(
            i < raw.len() && raw.len() <= movie.frames.len(),
            "Bad candidate interval",
        )?;
        while i + 1 < raw.len() && raw[i].track.action == 0 {
            i += 1;
        }
        if i + 1 < hold + candidate.seq.len() {
            continue;
        }
        // Warm each image at most once, regardless of candidate order.
        while prepared <= i {
            let frame = &mut movie.frames[prepared];
            warm_highlights(frame);
            suppress_background(frame, movie.side, ctx.profile);
            prepared += 1;
        }
        let reference = raw[..=i]
            .iter()
            .rev()
            .map(|row| row.track)
            .collect::<Vec<_>>();
        let mut search = Refinement::new(&ctx, &movie, &reference, i, i, Mode::Pickup { hold })?;
        let path = search.align(&candidate.seq);
        if !path.track.is_empty() {
            candidate.write(&ctx, &movie, &args[6], &raw, hold, path)?;
        }
    }
    Ok(())
}

pub(super) fn inspect(args: &[String]) -> Result<(), String> {
    require(
        args.len() == 8,
        "Expected shape, frames, guide, states, scores and hold",
    )?;
    let geo = Geometry::read(&args[2])?;
    let mut movie = Movie::read(&args[3])?;
    let n: i32 = parse(&args[7])?;
    require(
        n > 0 && (n as usize) < movie.frames.len(),
        "Bad table length",
    )?;
    movie.frames.truncate(n as usize);
    let guide = read_guide(&args[4], movie.frames.len(), "Bad opening guide")?;
    for (frame, [x, y, z]) in movie.frames.iter_mut().zip(guide) {
        require(z > 0.0, "Bad opening guide")?;
        (frame.dx, frame.dy, frame.dz) = (x, y, z);
    }
    look::run(&geo, &mut movie, &args[5], &args[6])
}
