use super::*;
use std::collections::BTreeMap;
use std::io::BufWriter;

#[derive(Clone, Copy)]
struct SolutionSeed {
    est: Estimate,
    frame: i32,
    ori: usize,
    pitch: f32,
}

fn best(a: &SolutionSeed, b: &SolutionSeed) -> bool {
    a.est.value > b.est.value
}

fn find_seeds(
    pixels: &mut File,
    g: &mut Geometry,
    reverse: bool,
    limit: i32,
    output: &mut impl Write,
    begin: i32,
    end: i32,
    optional: bool,
) -> R<Vec<SolutionSeed>> {
    if begin < 0 || end > g.proposals.last().ok_or("Missing grid proposals")?.0 || begin >= end {
        return Err("Invalid video interval".into());
    }
    let mut seeds = Vec::new();
    let mut image = FieldMap::default();
    let state = if reverse { g.finish } else { g.start };
    for k in 0..g.proposals.len() {
        let (frame, poses) = &g.proposals[k];
        let frame = *frame;
        let offset = if reverse { end - frame } else { frame - begin };
        if poses.is_empty() || frame < begin || frame > end || offset > limit {
            continue;
        }
        image.load(pixels, frame, g)?;
        if image.width < SIDE as f32 * 0.12 {
            continue;
        }
        g.pitch(1.1);
        let projection = Projection::new(g, &image, &state);
        let mut bucket = Vec::with_capacity(24 * g.proposals[k].1.len());
        for (ori, rotation) in g.rot.iter().enumerate() {
            for &p in &g.proposals[k].1 {
                let p = rotation.rotated(p);
                let quality = projection.fit(p, -1, 0., 0.43);
                let est = Estimate {
                    p,
                    quality,
                    value: quality.score(),
                    ..Estimate::default()
                };
                bucket.push(SolutionSeed {
                    est,
                    frame,
                    ori,
                    pitch: g.ratio,
                });
            }
        }
        rank_all(&mut bucket, best);
        let mut refined = Vec::with_capacity(36);
        for seed in bucket.iter().take(9) {
            let penalty = Penalty {
                prior: seed.est.p,
                position: 1.6,
                rotation: 1.5,
                scale: 12.,
                ..Penalty::default()
            };
            for pitch in [1., 1.14, 1.3, 1.5] {
                g.pitch(pitch);
                let projection = Projection::new(g, &image, &state);
                let mut est = seed.est;
                est.p.f = 0.014;
                refine(&projection, &mut est, &penalty, 4, 0.82, 0.36);
                for perspective in [0.006, 0.026, 0.042] {
                    let mut trial = est;
                    trial.p.f = perspective;
                    refine(&projection, &mut trial, &penalty, 2, 0.28, 0.36);
                    if trial.value > est.value {
                        est = trial;
                    }
                }
                est.value = est.quality.score() + 0.14 * est.quality.mass.min((g.n * g.n) as f32)
                    - 4. * sq(pitch - 1.14);
                refined.push(SolutionSeed {
                    est,
                    frame,
                    ori: seed.ori,
                    pitch,
                });
            }
        }
        rank_all(&mut refined, best);
        let seed = refined[0];
        let e = seed.est;
        seeds.push(seed);
        // Anchors can be reloaded for a new pass. Keep all nine significant
        // digits so a binary32 pose round-trips through the text file.
        writeln!(
            output,
            "{frame} {} {} {} {} {} {:.9}",
            fmt_precision(e.value, 9),
            fmt_precision(e.quality.ratio(), 9),
            fmt_precision(e.quality.mass, 9),
            fmt_precision(seed.pitch, 9),
            seed.ori,
            e.p
        )
        .map_err(err)?;
    }
    rank_all(&mut seeds, best);
    if let Some(seed) = seeds.first() {
        g.pitch(seed.pitch);
    } else if !optional {
        return Err("No usable opening or finish".into());
    }
    Ok(seeds)
}

// A coarse finish can coincide with the last half turn. Fit the intervening
// exposures against the solved board before choosing the reverse anchor.
fn refine_finish(
    pixels: &mut File,
    g: &mut Geometry,
    seeds: &mut Vec<SolutionSeed>,
    output: &mut impl Write,
    span: i32,
    begin: i32,
    end: i32,
    radius: i32,
) -> R<()> {
    if radius > 24 {
        return Err("End refinement exceeds one sampling interval".into());
    }
    let centre = seeds[0].frame;
    let mut extra: BTreeMap<i32, Vec<Pose>> = BTreeMap::new();
    for (frame, poses) in &g.proposals {
        if (frame - centre).abs() > radius {
            continue;
        }
        for j in begin.max(end - span).max(centre - radius)..=end.min(centre + radius) {
            if j != centre && (j - frame).abs() <= radius {
                extra.entry(j).or_default().extend(poses);
            }
        }
    }
    let original = std::mem::take(&mut g.proposals);
    g.proposals = extra
        .into_iter()
        .filter(|(_, poses)| !poses.is_empty())
        .collect();
    if !g.proposals.is_empty() {
        g.proposals.push((end, Vec::new()));
        seeds.extend(find_seeds(pixels, g, true, span, output, begin, end, true)?);
        seeds.sort_by(|a, b| {
            b.est
                .value
                .partial_cmp(&a.est.value)
                .unwrap_or(std::cmp::Ordering::Equal)
        });
    }
    g.proposals = original;
    Ok(())
}

// Each turned sticker must land on the simulator's destination, including
// its sign convention. Untouched layers must preserve their indices.
fn turn_test(g: &Geometry) -> R<()> {
    let identity = Pose {
        s: 1.,
        r: [1., 0., 0.],
        u: [0., 1., 0.],
        t: [0., 0., 1.],
        ..Pose::default()
    };
    for op in &g.op {
        let p = spin(identity, op.axis, op.turn as f32 * Q);
        for i in 0..g.count {
            let s = &g.slots[i];
            let dest = op.to[i] as usize;
            if op.mask & (1 << s.layer[op.axis as usize]) != 0 {
                let target = g.slots[dest].pos;
                let error = sq(dot(p.r, s.pos) - target[0])
                    + sq(dot(p.u, s.pos) - target[1])
                    + sq(dot(p.t, s.pos) - target[2]);
                if !error.is_finite() || error >= 1e-5 {
                    return Err("Projection signed angle differs from simulator".into());
                }
            } else if dest != i {
                return Err("Layer mask differs from simulator".into());
            }
        }
    }
    Ok(())
}

pub(super) fn execute(args: &[String], camera_colors: bool) -> R<i32> {
    if args.len() < 6 {
        return Err(
            "Expected measured input, pixels, output prefix, direction and opening span".into(),
        );
    }
    let (folder, input, out) = (&args[1], &args[2], &args[3]);
    let span = number(&args[5])?;
    if args.len() == 6 && args[4] == "photometry" {
        return photometry(
            folder,
            input,
            out,
            &format!("{out}.votes"),
            span,
            camera_colors,
        );
    }
    let reverse = args[4] == "reverse";
    let mut g = Geometry::new(folder, camera_colors)?;
    turn_test(&g)?;
    let mode = args.get(16).map(String::as_str).unwrap_or_default();
    g.pickup = mode == "pickup";
    if g.pickup && g.n != 4 {
        return Err("Pickup requires a four-layer scramble".into());
    }
    let clip_end = g.proposals.last().ok_or("Missing grid proposals")?.0;
    if mode == "grouped" {
        if g.n < 6 {
            return Err("Grouped pass requires a large cube".into());
        }
        g.bg.load(folder, clip_end + 1)?;
    }
    let mut pixels = File::open(format!("{input}/pixels.bgr")).map_err(|_| "No source crop")?;
    let mut anchors = BufWriter::new(File::create(format!("{out}.anchors")).map_err(err)?);
    let begin = args.get(12).map_or(Ok(0), |s| number(s))?;
    let end = args.get(13).map_or(Ok(clip_end), |s| number(s))?;
    let mut seeds = find_seeds(
        &mut pixels,
        &mut g,
        reverse,
        span,
        &mut anchors,
        begin,
        end,
        false,
    )?;
    if reverse {
        let radius = args.get(15).map_or(Ok(0), |s| number(s))?;
        if radius > 0 {
            refine_finish(
                &mut pixels,
                &mut g,
                &mut seeds,
                &mut anchors,
                span,
                begin,
                end,
                radius,
            )?;
        }
    }
    anchors.flush().map_err(err)?;
    drop(anchors);
    for c in seeds.iter().take(4) {
        eprintln!(
            "{} fit {} support {} pitch {} grid {}",
            c.frame,
            fmt_float(c.est.quality.ratio()),
            fmt_float(c.est.quality.mass),
            fmt_float(c.pitch),
            c.est.p
        );
    }
    if args.len() < 9 {
        return Ok(0);
    }

    let last = number(&args[6])?;
    let width = number(&args[7])?;
    let fps: f32 = number(&args[8])?;
    let deferred = mode == "deferred";
    let paired_widths = mode == "paired" || (mode == "grouped" && g.n == 7);
    if paired_widths && g.n < 6 {
        return Err("Paired widths require a large cube".into());
    }
    let rotation = args.len() > 17 && mode == "rotation";
    let switches = args.len() > 17 && mode == "switches";
    let recovery = rotation || switches || deferred || mode == "recover";
    let mut seed = seeds[0];
    if recovery && reverse {
        // Prefer a centred seed near release to a largely uniform face
        // supported by fewer stickers.
        let mid = SIDE as f32 * 0.5;
        for candidate in &seeds {
            let e = candidate.est;
            if e.quality.ratio() < 0.985
                || e.value < 0.85 * seeds[0].est.value
                || (e.p.x - mid).hypot(e.p.y - mid) > e.p.s
            {
                continue;
            }
            if candidate.frame > seed.frame {
                seed = *candidate;
            }
        }
    }
    if g.pickup && reverse && args.len() > 17 {
        let at: i32 = number(&args[17])?;
        let zone = 2.max((0.16 * fps as f64).round() as i32);
        let mut high = f32::NEG_INFINITY;
        for q in &seeds {
            let gap = (q.frame - at).abs();
            if gap > zone || q.est.quality.ratio() < 0.65 || q.est.quality.mass < 10. {
                continue;
            }
            let score = q.est.value - 0.45 * gap as f32;
            if score > high {
                high = score;
                seed = *q;
            }
        }
    }
    let mut flow = FlowMap::default();
    if let Some(strength) = args.get(10) {
        flow.open(input, number(strength)?)?;
    }
    if let Some(selected) = args.get(9).filter(|s| s.as_str() != "-") {
        let frame: i32 = number(selected)?;
        seed = *seeds
            .iter()
            .find(|x| x.frame == frame)
            .ok_or("Missing selected seed")?;
    }
    if !(1..=128).contains(&width)
        || !(20.0..=144.0).contains(&fps)
        || !(0..=clip_end).contains(&last)
    {
        return Err("Invalid options".into());
    }
    g.pitch(seed.pitch);
    let plan = Plan {
        seed: seed.est,
        first: seed.frame,
        last,
        width,
        reverse,
        fps,
        out,
        barrier: args.get(11).map_or(Ok(0.), |s| number(s))?,
        boundary_weight: args.get(14).map_or(Ok(0.), |s| number(s))?,
        recovery,
        deferred,
        rotation,
        paired_widths,
        prior_search: if switches || rotation { &args[17] } else { "" },
    };
    run_search(&g, &mut pixels, &mut flow, plan)?;
    Ok(0)
}
