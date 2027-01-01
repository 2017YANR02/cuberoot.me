//! Known-scramble frame reader for orders 4 through 7. Both native and
//! WASI commands consume the same measured crops and simulator geometry.
use crate::projection::{dot, fmt_float, fmt_precision, sq, Pose, PoseMath, V};
use crate::sort::rank_all;
use std::fs::File;
use std::io::{Read, Write};
use std::process::ExitCode;

mod backdrop;
mod deferred;
mod delay;
mod evidence;
mod flow;
mod grouped;
mod paired_review;
// Optional optical-flow width analysis, separate from the online recheck.
#[allow(dead_code)]
mod paired_width;
mod photometry;
mod pickup;
mod pose_boundary;
mod probe;
mod read;
mod reopen;
mod resume;
mod review;
mod rotation;
mod run;
mod search;
mod switches;

use backdrop::*;
use deferred::*;
use delay::*;
use evidence::*;
use flow::*;
use grouped::*;
use photometry::photometry;
use pickup::*;
use pose_boundary::*;
use reopen::*;
use resume::*;
use review::*;
use rotation::*;
use run::*;
use search::*;
use switches::*;

type R<T> = Result<T, String>;

fn err(error: std::io::Error) -> String {
    error.to_string()
}

fn number<T: std::str::FromStr>(s: &str) -> R<T> {
    s.parse().map_err(|_| format!("Invalid number {s}"))
}

fn finish(status: R<i32>, prefix: &str) -> ExitCode {
    match status {
        Ok(code) => ExitCode::from(code as u8),
        Err(message) => {
            eprintln!("{prefix}{message}");
            ExitCode::from(2)
        }
    }
}

pub fn reader_main(camera_colors: bool) -> ExitCode {
    let args: Vec<_> = std::env::args().collect();
    // A runtime may share one binary between the two colour profiles.
    let name = args
        .first()
        .and_then(|a| std::path::Path::new(a).file_stem())
        .and_then(|n| n.to_str());
    let camera = camera_colors
        || matches!(name, Some("nxn-camera" | "camera"))
        || std::env::var("NXN_CAMERA_COLORS").as_deref() == Ok("1");
    finish(read::execute(&args, camera), "Error: ")
}

pub fn probe_main() -> ExitCode {
    finish(probe::run(&std::env::args().collect::<Vec<_>>()), "")
}

pub fn photometry_main() -> ExitCode {
    let args: Vec<_> = std::env::args().collect();
    let result = if args.len() == 6 {
        number(&args[5])
            .and_then(|frames| photometry(&args[1], &args[2], &args[3], &args[4], frames, false))
    } else {
        Err("Expected geometry, pixels, path prefix, output and frame count".into())
    };
    finish(result, "")
}
