//! Export sticker observations in the camera pose of each original frame.
//! The same measurements can then be scored against alternative boards.
use super::*;
use std::fs::read_to_string;
use std::io::{Seek, SeekFrom};

fn anchor_pitch(anchors: &str, frame: i32) -> Option<f32> {
    anchors.lines().find_map(|line| {
        let mut row = line.split_whitespace();
        if row.next()?.parse::<i32>().ok()? != frame {
            return None;
        }
        let _value: f32 = row.next()?.parse().ok()?;
        let _ratio: f32 = row.next()?.parse().ok()?;
        let _support: f32 = row.next()?.parse().ok()?;
        row.next()?.parse().ok()
    })
}

pub(crate) fn photometry(
    root: &str,
    cache: &str,
    prefix: &str,
    output: &str,
    frames: i32,
    camera_colors: bool,
) -> R<i32> {
    const MISSING: &str = "Measurement inputs missing";
    const FAILED: &str = "Failed to write observations";
    let mut g = Geometry::new(root, camera_colors)?;
    let mut input = File::open(format!("{cache}/pixels.bgr")).map_err(|_| MISSING)?;
    let path = read_to_string(format!("{prefix}.path")).map_err(|_| MISSING)?;
    let seeds = read_to_string(format!("{prefix}.anchors")).map_err(|_| MISSING)?;
    if !(2..=24000).contains(&frames) {
        return Err("Invalid frame count".into());
    }
    let mut out = File::create(output).map_err(|_| FAILED)?;
    let stride = std::mem::size_of::<[f32; 6]>() * g.count;
    let mut buffer = vec![0; stride];
    // Reserve all original frame slots, including unsampled leading and
    // trailing frames. A reverse path fills the same slots in reverse order.
    out.seek(SeekFrom::Start((frames - 1) as u64 * stride as u64))
        .and_then(|_| out.write_all(&buffer))
        .map_err(|_| FAILED)?;
    let mut image = FieldMap::default();
    let mut words = path.split_whitespace();
    let (mut n, mut prev) = (0, -1);
    while let Some((s, _)) = Surface::read_path(&mut words) {
        if !(0..frames).contains(&s.frame) || !(-1..g.cuts.len() as i32).contains(&s.cut) {
            return Err("Invalid observation".into());
        }
        if n == 0 {
            g.pitch(anchor_pitch(&seeds, s.frame).ok_or("Anchor missing")?);
        } else if (prev - s.frame).abs() != 1 {
            return Err("Non-contiguous input".into());
        }
        image.load(&mut input, s.frame, &g)?;
        let votes = read_surface(&g, &s, &image);
        for (dst, value) in buffer
            .chunks_exact_mut(4)
            .zip(votes[..g.count].iter().flatten())
        {
            dst.copy_from_slice(&value.to_le_bytes());
        }
        out.seek(SeekFrom::Start(s.frame as u64 * stride as u64))
            .and_then(|_| out.write_all(&buffer))
            .map_err(|_| FAILED)?;
        prev = s.frame;
        n += 1;
    }
    if n == 0 {
        return Err(FAILED.into());
    }
    println!("{n} frames, {} stickers", g.count);
    Ok(0)
}
