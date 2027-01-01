//! Positional command line and environment shared with the native launcher
//! and the browser's per-pass WASI adapter.
use super::{
    drop, env_f, finish, last, layers, look, parse, phase, pickup_fit, require, Context, Planner,
    Reduction, Settings,
};
use crate::projection::{
    fmt_float, suppress_background, warm_highlights, Anchor, Field, Geometry, Movie, Profile,
};
use std::env;

fn flag(name: &str) -> bool {
    env::var_os(name).is_some()
}

fn select_profile(mode: &str, reverse: bool, use_list: bool) -> Result<Profile, String> {
    Ok(match mode {
        "finish" | "finish-motion" => Profile::Finish,
        "fluid" | "yau" => Profile::Fluid,
        "yau-guided" if !reverse => Profile::Fluid,
        "cadence" => Profile::Cadence,
        "final" => Profile::FinalLayers,
        "motion" | "resume-motion" | "pickup" => Profile::Motion,
        _ if use_list => Profile::Motion,
        "restart" => Profile::Restart,
        "standard" | "paired" => Profile::Standard,
        _ => return Err("Unknown motion profile".into()),
    })
}

fn setup_list(ctx: &mut Context, args: &[String], perm: Option<&str>) -> Result<(), String> {
    if ctx.reverse {
        let p = Anchor::read(&args[18])?.pose;
        let (id, peak) = drop::upper(&ctx.g, &p);
        if !flag("ALLSIDES") {
            ctx.lattice.up = id as i32;
        }
        if let Ok(value) = env::var("UPCOLOR") {
            ctx.lattice.up = parse(&value)?;
        }
        eprintln!(
            "observed up {} confidence {}",
            ctx.lattice.up,
            fmt_float(peak)
        );
        require((-1..6).contains(&ctx.lattice.up), "Invalid top colour")?;
    }
    if !ctx.reverse || !flag("MIDGAME") {
        ctx.lattice
            .read(&ctx.g, perm.unwrap_or(&args[19]), ctx.reverse)?;
    }
    Ok(())
}

fn set_scale(ctx: &mut Context, m: &mut Movie, a: &Anchor, mode: &str) -> Result<(), String> {
    let factor = ctx.plan.scale;
    if (ctx.reverse && ctx.plan.guided) || (!ctx.reverse && factor > 0.) {
        // A later zoom must not change the first two centres.
        let limit = if ctx.plan.opening_window {
            320
        } else {
            m.frames.len()
        };
        let mut spans: Vec<_> = m.frames.iter().take(limit).map(|f| f.dz).collect();
        require(!spans.is_empty(), "Missing tracked widths")?;
        spans.sort_unstable_by(f32::total_cmp);
        let med = spans[spans.len() / 2];
        let anchor = 3. * a.pose.s;
        if factor > 0. {
            m.side = (factor * anchor + (1. - factor) * med / 1.5) / 1.056;
        } else if factor < 0. {
            m.side *= -factor;
        }
        if ctx.reverse {
            eprintln!(
                "adjust side {} anchor {} boxes {}",
                fmt_float(m.side),
                fmt_float(anchor),
                fmt_float(med)
            );
        }
    }
    require(
        a.i >= 0 && (a.i as usize) < m.frames.len() && a.pose.s > 0.,
        "Missing or invalid anchor",
    )?;
    ctx.plan.validate_centres(&a.state)?;
    if ctx.reverse && mode == "perm" {
        if let Ok(path) = env::var("GUIDE") {
            ctx.plan.load_reverse()?;
            let guide = finish::read_guide(&path, m.frames.len(), "Invalid motion guide")?;
            let mut spans = Vec::with_capacity(guide.len());
            for (f, [x, y, z]) in m.frames.iter_mut().zip(guide) {
                require(
                    x.is_finite() && y.is_finite() && z.is_finite() && z > 0.,
                    "Invalid motion guide",
                )?;
                (f.dx, f.dy, f.dz) = (x, y, z);
                spans.push(z);
            }
            let z = ctx.plan.scale;
            if z > 0. {
                spans.sort_unstable_by(f32::total_cmp);
                m.side = (z * 3. * a.pose.s + (1. - z) * spans[spans.len() / 2] / 1.5) / 1.056;
            }
        }
    }
    if ctx.reverse {
        m.side *= env_f("SIDE", 1.075)?;
    }
    Ok(())
}

fn settings(
    args: &[String],
    ctx: &mut Context,
    m: &mut Movie,
    use_list: bool,
) -> Result<(Settings, Anchor), String> {
    let mode = args[1].as_str();
    let rev = args[8] == "reverse";
    let only = parse(&args[7])?;
    let pickup = mode == "pickup";
    let reorient = pickup || mode == "resume-motion";
    if mode == "yau" || (mode == "yau-guided" && !ctx.reverse) {
        require(ctx.reverse || !rev, "A Yau pass requires a forward opening")?;
        ctx.plan.prepare(&ctx.g, m, args, ctx.reverse)?;
        if rev {
            ctx.plan.enabled = false;
        }
    }
    if reorient {
        require(
            rev && matches!(only, 3 | 6),
            "Expected a reverse centre-stage profile",
        )?;
    }
    if use_list {
        let allowed = if ctx.reverse {
            only >= 0
        } else {
            matches!(only, 0 | 3 | 4)
        };
        require(rev && allowed, "Expected a supported reverse profile")?;
    }
    let beam: i32 = parse(&args[4])?;
    let limit = parse(&args[5])?;
    let camera: i32 = parse(&args[6])?;
    require(
        (1..=512).contains(&beam) && (1..=64).contains(&camera) && limit > 0,
        "Invalid beam settings",
    )?;
    let a = Anchor::read(&args[18])?;
    set_scale(ctx, m, &a, mode)?;
    let mut options = Settings {
        beam: beam as usize,
        limit,
        rev,
        only,
        camera: camera as usize,
        pickup,
        reorient: if ctx.reverse { flag("ROT") } else { reorient },
        inner_cost: 1.2,
        wide_cost: 2.8,
        force_outer: 0,
        clock: 0,
        narrow: 0,
        fixed: 2.,
        base: parse(&args[10])?,
        rapid: parse(&args[11])?,
        angle: parse(&args[12])?,
        tempo: 1.,
    };
    if ctx.profile.motion() {
        options.wide_cost = parse(&args[15])?;
        options.inner_cost = parse(&args[16])?;
        options.fixed = parse(&args[17])?;
    }
    if ctx.profile == Profile::Restart {
        require(rev, "A restart must originate at a reverse observation")?;
        options.wide_cost = parse(&args[19])?;
        options.inner_cost = parse(&args[20])?;
        options.force_outer = parse(&args[21])?;
    } else if rev && !options.reorient {
        require(a.state == ctx.g.solved, "A reverse path must start solved")?;
    }
    for i in options.frames(a.i, m.frames.len()) {
        suppress_background(&mut m.frames[i as usize], m.side, ctx.profile);
    }
    if ctx.profile.cadence() {
        options.tempo = parse(&args[15])?;
        options.narrow = parse(&args[16])?;
        options.fixed = parse(&args[17])?;
    }
    if mode == "paired" {
        require(!rev, "Expected a forward track after pairing")?;
        ctx.reduction = Reduction {
            triple: parse(&args[15])?,
            repeat: parse(&args[16])?,
            position: parse(&args[17])?,
        };
    }
    Ok((options, a))
}

pub(super) fn execute(args: &[String], reverse: bool) -> Result<(), String> {
    require(args.len() >= 3, "Expected a mode and frame file")?;
    let mode = args[1].as_str();
    match mode {
        "table" if reverse => return pickup_fit::inspect(args),
        "align" if reverse => return pickup_fit::fit(args),
        "inspect" | "layers" | "phase" if !reverse || mode == "inspect" => {
            require(
                args.len() == 6,
                if mode == "inspect" {
                    "Expected inspection geometry, frames, states and output"
                } else {
                    "Expected angular geometry, frames, probes and output"
                },
            )?;
            let g = Geometry::read(&args[2])?;
            let mut m = Movie::read(&args[3])?;
            let run = match mode {
                "layers" => layers::run,
                "phase" => phase::run,
                _ => look::run,
            };
            return run(&g, &mut m, &args[4], &args[5]);
        }
        _ => {}
    }
    let perm = if reverse { env::var("PERM").ok() } else { None };
    let use_list = mode == "perm" || perm.is_some();
    let profile = select_profile(mode, reverse, use_list)?;
    let expected = match mode {
        "yau-guided" if !reverse => 24,
        "yau" => 22,
        _ if use_list => 20,
        _ if profile.finish() => 5,
        _ if profile == Profile::Restart => 22,
        _ => 19,
    };
    require(
        args.len() == expected,
        "Unexpected motion profile arguments",
    )?;
    let mut ctx = Context::new(Geometry::read(&args[2])?, profile, reverse)?;
    require(ctx.rate > 0. && ctx.rate.is_finite(), "Invalid frame rate")?;
    if use_list {
        setup_list(&mut ctx, args, perm.as_deref())?;
    }
    let mut m = Movie::read(&args[3])?;
    if reverse && use_list {
        ctx.progress.setup(&ctx.g, ctx.lattice.up)?;
    }
    if profile.motion() || mode == "finish-motion" {
        for frame in &mut m.frames {
            warm_highlights(frame);
        }
    }
    if profile.finish() {
        if reverse && flag("DROP") {
            return drop::release(&ctx.g, &m, &args[4]);
        }
        return finish::scan(&ctx.g, &m, &args[4], mode == "finish-motion", reverse);
    }
    let (options, a) = settings(args, &mut ctx, &mut m, use_list)?;
    let dest = &args[9];
    let field = Field {
        loss: if reverse && flag("LOSS") {
            env_f("LOSS", 0.)?
        } else if profile.fluid() {
            0.40
        } else {
            parse(&args[13])?
        },
        expo: parse(&args[14])?,
        ..Field::default()
    };
    if !reverse && mode == "yau-guided" {
        match args[22].as_str() {
            "oll" | "width" => last::oriented(&mut ctx, &args[23])?,
            "pll" => last::select(&mut ctx, &a.state, &args[23], dest)?,
            _ => require(args[23] == "-", "Unexpected last-layer catalogue")?,
        }
    }
    let strength = if reverse { env_f("HULL", 0.8)? } else { 0. };
    let mut planner = Planner::new(&m, ctx, options, field, strength);
    if reverse && flag("BRANCHES") {
        planner.branch(
            a,
            dest,
            &env::var("BRANCHES").map_err(|_| "Invalid opening hypotheses")?,
        )?;
    } else {
        planner.run(a)?;
    }
    let rank = if mode == "paired" {
        planner.completed()
    } else {
        0
    };
    planner.write(dest, rank)
}
