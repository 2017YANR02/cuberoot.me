use super::*;

/// Report the highest-scoring changes to the path using its observed colours.
pub(super) fn run(args: &[String]) -> R<i32> {
    if args.len() < 6 {
        return Err("Expected measured directory, cache, input prefix, pitch, last frame".into());
    }
    let mut g = Geometry::new(&args[1], false)?;
    let mut pixels = File::open(format!("{}/pixels.bgr", args[2])).map_err(err)?;
    let path = std::fs::read_to_string(format!("{}.path", args[3])).map_err(err)?;
    g.pitch(number(&args[4])?);
    let end: i32 = number(&args[5])?;
    let full = args.len() >= 7;
    let dir = if args[3].ends_with("reverse") { -1 } else { 1 };
    let mut image = FieldMap::default();
    let mut recheck = Recheck::new(&g, if dir < 0 { g.finish } else { g.start }, 0, dir, 100.);
    let mut words = path.split_whitespace();
    while let Some((mut s, token)) = Surface::read_path(&mut words) {
        if dir * (s.frame - end) > 0 {
            break;
        }
        s.op =
            g.op.iter()
                .rposition(|op| op.label == token)
                .map_or(-1, |i| i as i32);
        if token != "-" && s.op < 0 {
            return Err("Unknown move".into());
        }
        if s.cut < -1 || s.cut >= g.cuts.len() as i32 {
            return Err("Invalid observation".into());
        }
        image.load(&mut pixels, s.frame, &g)?;
        recheck.add(&s, &image);
    }
    let label = |op: i32| {
        if op >= 0 {
            g.op[op as usize].label.as_str()
        } else {
            "-"
        }
    };
    let mut output = std::io::stdout().lock();
    for k in 1..recheck.states.len() {
        if args.len() <= 7 && k + 1 < recheck.states.len() {
            continue;
        }
        let fixes = recheck.options(k as i32, 450, full, false);
        write!(output, "to {}: ", recheck.states[k].end).map_err(err)?;
        for fix in fixes.iter().take(5) {
            write!(
                output,
                "{:.1} @ {}",
                fix.gain, recheck.states[fix.start as usize].frame
            )
            .map_err(err)?;
            for i in fix.start..=fix.end {
                write!(output, " {}", label(recheck.states[i as usize].op)).map_err(err)?;
            }
            write!(output, "=>{}", label(fix.op)).map_err(err)?;
            if fix.op2 >= 0 {
                write!(output, " {}", label(fix.op2)).map_err(err)?;
            }
            write!(output, " | ").map_err(err)?;
        }
        writeln!(output).map_err(err)?;
    }
    Ok(0)
}
