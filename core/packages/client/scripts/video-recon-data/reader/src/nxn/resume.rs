use super::*;

// A turn may pause short of 45 degrees. Compare both rests against the
// level grid over consecutive frames, keeping a return to rest possible.
pub(crate) fn rest(
    nodes: &mut Vec<PathNode>,
    parents: &[PathNode],
    g: &Geometry,
    image: &FieldMap,
    dt: f32,
    log: &mut dyn Write,
) -> R<()> {
    for i in 0..nodes.len() {
        let v = &mut nodes[i];
        let p = &parents[v.parent as usize];
        if v.cut < 0
            || v.action >= 0
            || v.cut != p.cut
            || v.angle.abs() < 0.51
            || (v.angle - p.angle).abs() > 0.045 * dt
            || p.action >= 0
        {
            continue;
        }
        let cut = &g.cuts[v.cut as usize];
        let sign = if v.angle > 0.0 { 1 } else { -1 };
        let mut op = cut.index(sign);
        let mut alternate = g.op[op as usize].apply(&v.board, g.count);
        let surface = Surface {
            p: v.p,
            frame: image.id,
            fit: 1.0,
            ..Surface::default()
        };
        let votes = read_surface(g, &surface, image);
        // A stall may have been fitted in the opposite direction. Use the
        // newly visible stickers, with no partial twist, to compare the signs.
        let inverse = cut.index(-sign);
        let backwards = g.op[inverse as usize].apply(&v.board, g.count);
        if score(&votes, &backwards, g.count) > score(&votes, &alternate, g.count) {
            op = inverse;
            alternate = backwards;
        }
        let mut balance = 0.0;
        let mut total = 0.0;
        for j in 0..g.count {
            let q = &votes[j];
            total += q.iter().copied().fold(f32::NEG_INFINITY, f32::max);
            balance += q[alternate[j] as usize] - q[v.board[j] as usize];
        }
        if total < 0.25 * g.n as f32 * g.n as f32 {
            continue;
        }
        v.rest_evidence = p.rest_evidence + balance * (25.0 / (g.n * g.n) as f32);
        v.rest_age = p.rest_age + 1;
        if i != 0
            || v.rest_age as f32 * dt < 5.0
            || v.rest_evidence < v.rest_age as f32
            || balance < 0.3
        {
            continue;
        }
        // Keep the undecided path and start its alternative on the same parent.
        let mut n = PathNode {
            cut: -1,
            age: 0,
            action: op,
            last: op,
            angle: 0.0,
            speed: 0.0,
            board: alternate,
            steps: v.steps + 1,
            rest_age: 0,
            rest_evidence: 0.0,
            ..*v
        };
        n.observed = Projection::new(g, image, &n.board).fit(n.p, -1, 0.0, 0.36);
        if n.observed.ratio() < 0.72 || n.observed.ratio() < v.observed.ratio() + 0.12 {
            continue;
        }
        n.total += (v.rest_evidence * 0.34 - 1.5).clamp(-1.0, 4.0);
        writeln!(
            log,
            "{} recheck {} after {} gain {} fit {} -> {}",
            image.id,
            g.op[op as usize].label,
            v.rest_age,
            fmt_float(v.rest_evidence),
            fmt_float(v.observed.ratio()),
            fmt_float(n.observed.ratio())
        )
        .map_err(err)?;
        nodes.push(n);
        break;
    }
    Ok(())
}
