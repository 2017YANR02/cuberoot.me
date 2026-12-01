//! One file review per invocation. No process-wide engine, browser host or serialized fit banks.
use crate::{move_search, pipeline, Geometry};
use serde::{Deserialize, Serialize};
use std::collections::VecDeque;
use serde_json::{json, Value};
use std::ffi::{c_char, CStr, CString};
use std::sync::{Arc, OnceLock, atomic::{AtomicBool, Ordering}, Mutex, mpsc::{sync_channel, Receiver, SyncSender}};
use std::thread::{self, JoinHandle};
use std::time::{Duration, Instant};

// Jetsam does not deliver a recoverable allocation error. Check the headroom
// reported for this process before allocating another search batch.
#[cfg(all(target_os = "ios", not(target_env = "sim")))]
fn available_memory() -> usize {
    extern "C" { fn os_proc_available_memory() -> usize; }
    unsafe { os_proc_available_memory() }
}
// Simulator processes have no iOS jetsam headroom reading. Charge their real
// footprint growth against the same per-review budget as a device.
#[cfg(all(target_os = "ios", target_env = "sim"))]
fn available_memory() -> usize {
    extern "C" { fn review_simulator_footprint() -> usize; }
    usize::MAX.saturating_sub(unsafe { review_simulator_footprint() })
}
#[cfg(target_os = "android")]
fn available_memory() -> usize {
    extern "C" { fn review_android_headroom() -> usize; }
    unsafe { review_android_headroom() }
}
#[cfg(not(any(target_os = "ios", target_os = "android")))]
fn available_memory() -> usize { usize::MAX }

struct MemoryBudget { remaining_floor: usize, exhausted: std::cell::Cell<bool> }
impl MemoryBudget {
    fn new() -> Self {
        let available = available_memory();
        // Leave room for the decoder, UI and allocation bursts inside one search batch.
        let remaining_floor = available.saturating_sub((available / 2).min(512 << 20)).max(192 << 20);
        Self { remaining_floor, exhausted: std::cell::Cell::new(false) }
    }
    fn check(&self) -> Result<(), String> {
        if self.exhausted.get() || available_memory() <= self.remaining_floor {
            self.exhausted.set(true);
            return Err("review_memory_budget".into());
        }
        Ok(())
    }
}

#[derive(Deserialize)]
struct Review {
    #[serde(default)]
    preview: bool,
    config: move_search::Config,
    input: pipeline::Input,
}

type SeededFrame = (pipeline::Frame, Option<Vec<crate::startup::Seed>>);

fn geometry() -> &'static Geometry {
    static GEOMETRY: OnceLock<Geometry> = OnceLock::new();
    GEOMETRY.get_or_init(|| serde_json::from_str(include_str!(
        "../../../../public/vendor/video-recon/pose/geometry.17fe3805694d6366.json"
    )).expect("bundled pose geometry"))
}

#[derive(Serialize)]
struct PreviewPose {
    rotation_vector: [f64; 3],
    axis: usize,
    angles: [f64; 3],
}

#[derive(Serialize)]
struct PreviewFrame {
    timestamp: f64,
    width: f64,
    height: f64,
    polygons: Vec<[[i32; 2]; 4]>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pose: Option<PreviewPose>,
}

#[derive(Default, Serialize)]
struct Preview {
    frames: VecDeque<PreviewFrame>,
    complete: bool,
}

fn preview_frame(tick: usize, width: f64, height: f64, measured: Option<&crate::Fit>) -> PreviewFrame {
    let polygons = measured.map(|fit| {
            let camera = crate::startup::camera_for_size(width, height);
            let p = &fit.params;
            let surface = crate::projection::surface(geometry(), &camera, fit.axis, fit.angles,
                [p[0], p[1], p[2]], [p[3], p[4], p[5]]);
            surface.face_polygons.into_iter().zip(surface.face_front)
                .filter_map(|(face, front)| front.then(|| face.map(|xy| xy.map(|v| v.round() as i32))))
                .collect()
        }).unwrap_or_default();
    let pose = measured.map(|fit| PreviewPose {
        rotation_vector: [fit.params[0], fit.params[1], fit.params[2]], axis: fit.axis, angles: fit.angles,
    });
    PreviewFrame {timestamp: tick as f64 / 1000., width, height, polygons, pose}
}

fn fit_frames(review: Review, frames: Receiver<SeededFrame>, preview: &Mutex<Preview>, active: impl Fn() -> bool) -> Result<Vec<move_search::Frame>, String> {
    let memory = MemoryBudget::new();
    let mut observations = Vec::new();
    let frames = frames.into_iter().inspect(|(f, _)| observations.push((f.observations.points.len(), f.colors.clone())));
    memory.check()?;
    let fitted = pipeline::run_seeded_stream(geometry(), review.input, frames, &|| active() && memory.check().is_ok(), |frame, bank| {
        if !review.preview { return; }
        let flagged = move_search::reliability::reason(bank, Some(frame.observations.points.len()), frame.colors.len()).is_some();
        let row = preview_frame(frame.frame, frame.width, frame.height, bank.first().filter(|_| !flagged));
        let mut batch = preview.lock().unwrap();
        // A suspended player must not grow the native transfer queue indefinitely.
        if batch.frames.len() == 120 { batch.frames.pop_front(); }
        batch.frames.push_back(row);
    });
    preview.lock().unwrap().complete = true;
    memory.check()?;
    let fits = fitted?.frames;
    Ok(fits.into_iter().zip(observations).enumerate().map(|(sequence, (fit, observed))| {
        let count = Some(observed.0);
        let stickers = observed.1.len();
        let flagged = move_search::reliability::reason(&fit.bank, count, stickers).is_some();
        let geometry_flagged = move_search::reliability::geometry_reason(&fit.bank, count, stickers).is_some();
        move_search::Frame {sequence, frame: fit.frame, timestamp_ms: Some(fit.frame as u64),
            bank: fit.bank, colors: observed.1, landmark_count: count, flagged: Some(flagged),
            geometry_flagged: Some(geometry_flagged)}
    }).collect())
}

fn search_frames(config: move_search::Config, frames: impl Iterator<Item=move_search::Frame>, active: impl Fn() -> bool) -> Result<Value,String> {
    let memory = MemoryBudget::new();
    let mut search = move_search::Engine::new(config)?;
    let mut poses = Vec::new();
    for (sequence, mut fit) in frames.enumerate() {
        if !active() { return Err("Cancelled".into()); }
        memory.check()?;
        let bank: Vec<_> = fit.bank.iter().map(|f| json!({
            "axis": f.axis, "params": f.params, "angles": f.angles, "flat_fallback": f.flat_fallback
        })).collect();
        poses.push(json!({"sourceFrame":fit.frame,"pose":fit.bank.first().map(|f|json!({"rvec":&f.params[..3],"tvec":&f.params[3..6]})),"bank":bank,
                          "pose_flag_reason":if fit.flagged == Some(true) {Some("flagged")} else {None}}));
        fit.sequence = sequence;
        search.push(fit)?;
    }
    memory.check()?;
    search.end()?;
    let started = Instant::now();
    loop {
        memory.check()?;
        if started.elapsed() >= Duration::from_secs(30) { return Err("review_search_limit".into()); }
        if !active() { return Err("Cancelled".into()); }
        search.advance(128);
        let result = search.snapshot();
        if result["status"] != "running" {
            return Ok(json!({"search":result,"poses":poses}));
        }
    }
}

pub struct Session {
    preview: Arc<Mutex<Preview>>,
    cached_preview: Mutex<Option<CachedPreview>>,
    frames: Mutex<Option<SyncSender<pipeline::Frame>>>,
    active: Arc<AtomicBool>,
    config: move_search::Config,
    worker: Mutex<Option<JoinHandle<Result<Vec<move_search::Frame>,String>>>>,
}

#[no_mangle]
pub unsafe extern "C" fn review_begin(config: *const c_char) -> *mut Session {
    let Ok(review): Result<Review,_> = serde_json::from_slice(CStr::from_ptr(config).to_bytes()) else { return std::ptr::null_mut() };
    let (frames, receiver) = sync_channel(3);
    let active = Arc::new(AtomicBool::new(true));
    let running = active.clone();
    let preview = Arc::new(Mutex::new(Preview::default()));
    let output = preview.clone();
    let config = review.config.clone();
    // The detector can start the next video frame while PnP generates hypotheses and the
    // ordered fitter finalizes earlier frames. Both queues apply bounded backpressure.
    let worker = thread::spawn(move || thread::scope(|scope| {
        let (seeded, ordered) = sync_channel(5);
        let active = &running;
        scope.spawn(move || {
            for frame in receiver {
                if !active.load(Ordering::Relaxed) { break; }
                let seeds = pipeline::validate_frame(&frame, None).is_ok().then(|| pipeline::frame_seeds(geometry(), &frame));
                if seeded.send((frame, seeds)).is_err() { break; }
            }
        });
        fit_frames(review, ordered, &output, || running.load(Ordering::Relaxed))
    }));
    Box::into_raw(Box::new(Session {config, preview, cached_preview: Mutex::new(None), frames:Mutex::new(Some(frames)), active, worker:Mutex::new(Some(worker))}))
}
#[no_mangle]
pub unsafe extern "C" fn review_frame(session: &Session, frame: *const c_char) -> bool {
    if !session.active.load(Ordering::Relaxed) { return false; }
    let Ok(frame) = serde_json::from_slice(CStr::from_ptr(frame).to_bytes()) else { return false; };
    session.frames.lock().unwrap().as_ref().is_some_and(|sender| sender.send(frame).is_ok())
}
#[no_mangle]
pub extern "C" fn review_take_preview(session: &Session) -> *mut c_char {
    if let Some(replay) = session.cached_preview.lock().unwrap().as_mut() {
        // Project only the next few seconds requested by the player, without re-running the detector.
        let end = (replay.next + 60).min(replay.ticks.len());
        let frames = replay.ticks[replay.next..end].iter().filter_map(|tick| {
            let index = replay.rows.binary_search_by_key(&(*tick as usize), |row| row.frame).ok()?;
            let row = &replay.rows[index];
            Some(preview_frame(row.frame, replay.width, replay.height, row.bank.first().filter(|_| row.flagged != Some(true))))
        }).collect();
        replay.next = end;
        let batch = Preview {frames, complete: end == replay.ticks.len()};
        return CString::new(serde_json::to_vec(&batch).unwrap()).unwrap().into_raw();
    }
    let mut queue = session.preview.lock().unwrap();
    if queue.frames.is_empty() && !queue.complete { return std::ptr::null_mut(); }
    let batch = std::mem::take(&mut *queue);
    drop(queue);
    CString::new(serde_json::to_vec(&batch).unwrap()).unwrap().into_raw()
}

#[no_mangle]
pub extern "C" fn review_cancel(session: &Session) { session.active.store(false,Ordering::Relaxed); }

fn drain(session: &Session) -> Result<Vec<move_search::Frame>,String> {
    drop(session.frames.lock().unwrap().take());
    session.worker.lock().unwrap().take()
        .ok_or_else(|| "Pose session already finished".to_string())
        .and_then(|worker| worker.join().unwrap_or_else(|_|Err("Pose worker stopped".into())))
}

pub struct Capture(Arc<Vec<move_search::Frame>>);

struct CachedPreview {
    rows: Arc<Vec<move_search::Frame>>,
    ticks: Vec<u64>,
    next: usize,
    width: f64,
    height: f64,
}

#[no_mangle]
pub extern "C" fn review_capture_seal(session: &Session) -> *mut Capture {
    drain(session).ok().map(|rows| Box::into_raw(Box::new(Capture(Arc::new(rows))))).unwrap_or(std::ptr::null_mut())
}

#[no_mangle]
pub unsafe extern "C" fn review_capture_free(capture: *mut Capture) { drop(Box::from_raw(capture)); }

fn response(result: Result<Value,String>) -> *mut c_char {
    CString::new(result.unwrap_or_else(|error| json!({"error":error})).to_string()).unwrap().into_raw()
}

#[no_mangle]
pub extern "C" fn review_finish(session: &Session) -> *mut c_char {
    response(drain(session).and_then(|rows| search_frames(session.config.clone(), rows.into_iter(),
        || session.active.load(Ordering::Relaxed))))
}

// The movie clock determines membership: ignore samples that were never written
// by AVFoundation. The caller submits missing movie frames to the repair session.
#[no_mangle]
pub unsafe extern "C" fn review_capture_search(session: &Session, capture: &Capture, ticks: *const u64, n: usize, repaired: bool, width: i32, height: i32) -> *mut c_char {
    let ticks = std::slice::from_raw_parts(ticks,n);
    if !repaired {
        *session.cached_preview.lock().unwrap() = Some(CachedPreview {
            rows: capture.0.clone(), ticks: ticks.to_vec(), next: 0, width: width as f64, height: height as f64,
        });
    }
    let result = (|| {
        let extra = if repaired { drain(session)? } else { drop(session.frames.lock().unwrap().take()); Vec::new() };
        let rows: std::collections::BTreeMap<_,_> = extra.iter().chain(capture.0.iter())
            .map(|row| (row.frame as u64,row)).collect();
        if ticks.iter().any(|t| !rows.contains_key(t)) { return Err("Missing captured pose".into()); }
        search_frames(session.config.clone(), ticks.iter().map(|t| rows[t].clone()), || session.active.load(Ordering::Relaxed))
    })();
    response(result)
}

#[no_mangle]
pub unsafe extern "C" fn review_free(output: *mut c_char) { drop(CString::from_raw(output)); }

#[no_mangle]
pub unsafe extern "C" fn review_destroy(session: *mut Session) {
    let session = Box::from_raw(session);
    review_cancel(&session);
    if session.worker.lock().unwrap().is_some() { let _ = drain(&session); }
}
