//! Search orchestration, progress and the file protocol used by the joiner.
use super::*;
use std::fs;
use std::io::{self, BufWriter};
use std::time::Instant;

pub(super) const GRAPH_MAGIC: f32 = 17001.;
pub(super) const NODE_FIELDS: usize = 20;

pub(super) struct Plan<'a> {
    pub(super) seed: Estimate,
    pub(super) first: i32,
    pub(super) last: i32,
    pub(super) width: i32,
    pub(super) reverse: bool,
    pub(super) fps: f32,
    pub(super) out: &'a str,
    pub(super) barrier: f32,
    pub(super) boundary_weight: f32,
    pub(super) recovery: bool,
    pub(super) deferred: bool,
    pub(super) prior_search: &'a str,
    pub(super) rotation: bool,
    pub(super) paired_widths: bool,
}

fn state(g: &Geometry, node: &PathNode) -> String {
    node.board[..g.count]
        .iter()
        .map(|&c| char::from(b'0' + c))
        .collect()
}

fn preview_json(g: &Geometry, node: &PathNode, frame: i32, reverse: bool) -> String {
    let p = node.p;
    let [pitch, angle, x, y, scale, perspective] = [
        g.ratio,
        node.angle,
        p.x / SIDE as f32,
        p.y / SIDE as f32,
        p.s / SIDE as f32,
        p.f,
    ]
    .map(fmt_float);
    let token = if node.cut < 0 {
        ""
    } else {
        &g.op[g.cuts[node.cut as usize].pos as usize].label
    };
    let board = state(g, node);
    let [right, up, toward] = [p.r, p.u, p.t].map(|v| v.map(fmt_float).join(","));
    format!(
        r#"{{"index":{frame},"reverse":{reverse},"pitch":{pitch},"angle":{angle},"token":"{token}","state":"{board}","pose":{{"x":{x},"y":{y},"scale":{scale},"perspective":{perspective},"right":[{right}],"up":[{up}],"toward":[{toward}]}}}}"#
    )
}

// Provisional poses only feed the UI and never influence which node wins.
pub(super) fn preview(g: &Geometry, node: &PathNode, base: &str, frame: i32, reverse: bool) {
    let json = preview_json(g, node, frame, reverse);
    if cfg!(target_arch = "wasm32") {
        println!("preview {json}");
    } else {
        let temp = format!("{base}.live.part");
        if fs::write(&temp, json).is_ok() {
            let _ = fs::rename(temp, format!("{base}.live.json"));
        }
    }
}

// Store parent links and operation indices, allowing a later pass to
// reconstruct each board from the scramble or the independent finish.
fn save_graph(
    name: &str,
    g: &Geometry,
    first: i32,
    step: i32,
    history: &[Vec<PathNode>],
) -> io::Result<()> {
    let file = File::create(name)?;
    let header = [
        GRAPH_MAGIC,
        g.n as f32,
        first as f32,
        step as f32,
        history.len() as f32,
    ];
    // The browser filesystem copies the previous buffer whenever a write
    // extends a file. Reserve the exact graph once, including row widths.
    if cfg!(target_arch = "wasm32") {
        let nodes: u64 = history.iter().map(|layer| layer.len() as u64).sum();
        let fields = (header.len() + history.len()) as u64 + nodes * NODE_FIELDS as u64;
        file.set_len(fields * std::mem::size_of::<f32>() as u64)?;
    }
    let mut graph = BufWriter::new(file);
    graph.write_all(header.map(f32::to_ne_bytes).as_flattened())?;
    for layer in history {
        graph.write_all(&(layer.len() as f32).to_ne_bytes())?;
        for node in layer {
            let mut row = [0.; NODE_FIELDS];
            row[..7].copy_from_slice(&[
                node.parent as f32,
                node.action as f32,
                node.observed.ratio(),
                node.observed.mass,
                node.weight,
                node.cut as f32,
                node.angle,
            ]);
            row[7..].copy_from_slice(&node.p.to_array());
            graph.write_all(row.map(f32::to_ne_bytes).as_flattened())?;
        }
    }
    graph.flush()
}

fn save_path(
    out: &str,
    g: &Geometry,
    first: i32,
    step: i32,
    history: &[Vec<PathNode>],
    winner: i32,
) -> io::Result<()> {
    let indices = path_indices(history, winner);
    let mut file = BufWriter::new(File::create(format!("{out}.path"))?);
    for (k, layer) in history.iter().enumerate() {
        let v = &layer[indices[k] as usize];
        let label = if v.action < 0 {
            "-"
        } else {
            &g.op[v.action as usize].label
        };
        writeln!(
            file,
            "{} {label} {} {} {} {} {} {} {}",
            first + k as i32 * step,
            fmt_float(v.observed.ratio()),
            fmt_float(v.observed.mass),
            fmt_float(v.weight),
            v.cut,
            fmt_float(v.angle),
            v.p,
            state(g, v)
        )?;
    }
    file.flush()
}

pub(super) fn run_search(
    g: &Geometry,
    pixels: &mut File,
    flow: &mut FlowMap,
    plan: Plan<'_>,
) -> R<()> {
    let Plan {
        seed,
        first,
        last,
        width,
        reverse,
        fps,
        out,
        barrier,
        boundary_weight,
        recovery,
        deferred,
        prior_search,
        rotation,
        paired_widths,
    } = plan;
    let mut search = Search::new(g, flow, width, 100. / fps, boundary_weight);
    let init = PathNode {
        board: if reverse { g.finish } else { g.start },
        p: seed.p,
        prev: seed.p,
        observed: seed.quality,
        ..PathNode::default()
    };
    let mut history = vec![vec![init]];
    let step = if reverse { -1 } else { 1 };
    let mut pending = Vec::new();
    let mut delay = Delay::new(g, first, step, fps);
    let mut log = BufWriter::new(File::create(format!("{out}.revisions")).map_err(err)?);
    let mut reopen = Reopen::new(g, fps);
    let started = Instant::now();
    let mut trace = BufWriter::new(File::create(format!("{out}.trace")).map_err(err)?);
    if prior_search.is_empty() {
        let mut i = first + step;
        while step * (i - last) <= 0 {
            search.im.load(pixels, i, g)?;
            search.flow.load(i, reverse)?;
            let layer = if deferred {
                pending.push(DeferredLayer::default());
                pending.last_mut()
            } else {
                None
            };
            let parents = &history[history.len() - 1];
            let mut next = search.tick(parents, layer)?;
            if g.camera_colors {
                rest(&mut next, parents, g, &search.im, search.dt, &mut log)?;
            }
            let b = next[0];
            writeln!(
                trace,
                "{i} {} {} {} {} {} {} {} {}",
                next.len(),
                b.steps,
                fmt_float(b.observed.ratio()),
                fmt_float(b.observed.mass),
                fmt_float(b.weight),
                b.cut,
                fmt_float(b.angle),
                b.p
            )
            .map_err(err)?;
            history.push(next);
            if barrier > 0. {
                delay.revise(
                    &mut history,
                    barrier,
                    recovery,
                    false,
                    paired_widths,
                    pixels,
                    &mut log,
                )?;
            }
            if g.pickup {
                pickup_gap(g, &search.im, &mut history, search.dt, &mut log)?;
            }
            if recovery {
                reopen.revisit(&mut history, &search.im, &mut log)?;
            }
            if (i - first).abs() % 24 == 1 || i == last {
                preview(g, &history[history.len() - 1][0], out, i, reverse);
            }
            if (i - first) % 200 == 0 {
                eprintln!(
                    "frame {i} q {} match {} elapsed {}",
                    b.steps,
                    fmt_float(b.observed.ratio()),
                    fmt_float(started.elapsed().as_secs_f32())
                );
                trace.flush().map_err(err)?;
            }
            i += step;
        }
    }
    trace.flush().map_err(err)?;
    let mut winner = 0;
    if deferred {
        winner = DeferredSearch::new(g, &mut pending).resume(
            &mut search,
            &mut history,
            pixels,
            first,
            step,
            fps,
            &mut log,
            out,
        )?;
        fs::write(format!("{out}.tip"), winner.to_string()).map_err(err)?;
    } else if !prior_search.is_empty() {
        winner = read_failed_search(&search, &mut history, first, last, step, prior_search)?;
        if rotation {
            // Keep the independent finish and its whole frontier intact.
            if !reverse {
                winner = RotationSearch::new(
                    &mut search,
                    &mut history,
                    pixels,
                    first,
                    fps,
                    &mut log,
                    out,
                )
                .run(winner)?;
            }
        } else {
            winner = SwitchSearch { s: &mut search }.run(
                &mut history,
                winner,
                pixels,
                first,
                step,
                fps,
                &mut log,
                out,
            )?;
            fs::write(format!("{out}.tip"), winner.to_string()).map_err(err)?;
        }
    }
    if g.bg.active() {
        let mut start = if reverse {
            (0, 0)
        } else {
            grouped_seed(g, &history, fps, winner)
        };
        // Only revisit near-face turns that resemble a camera roll when a
        // stable reduction could not be found.
        if g.n == 7 && !reverse && start.0 < 0 {
            let mut rescue =
                RotationSearch::new(&mut search, &mut history, pixels, first, fps, &mut log, out);
            let retry = rescue.recover_rolls(winner, barrier)?;
            if retry != winner {
                winner = retry;
                start = grouped_seed(g, rescue.h, fps, winner);
            }
            if start.0 < 0 && barrier > 0. {
                start = rescue.paired_review(winner, barrier)?;
            }
        }
        add_grouped_branch(
            &mut search,
            &mut history,
            pixels,
            first,
            step,
            fps,
            barrier,
            out,
            start,
            Phase::Grouped,
        )?;
    }
    log.flush().map_err(err)?;
    // Optional evidence may fail to save without losing the primary path.
    let graph = format!("{out}.frontier");
    if save_graph(&graph, g, first, step, &history).is_err() {
        let _ = fs::remove_file(graph);
    }
    save_path(out, g, first, step, &history, winner).map_err(err)?;
    eprintln!(
        "path {first} to {last} raw quarter turns {}",
        history[history.len() - 1][winner as usize].steps
    );
    Ok(())
}
