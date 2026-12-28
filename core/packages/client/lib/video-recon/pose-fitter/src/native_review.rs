//! One file review per invocation. No process-wide engine, browser host or serialized fit banks.
mod replay;
use crate::{move_search, pipeline, Geometry};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, VecDeque};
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

struct MemoryBudget { remaining_floor: usize, allowance: usize, exhausted: std::cell::Cell<bool> }
impl MemoryBudget {
    fn new() -> Self {
        let available = available_memory();
        // Leave room for the decoder, UI and allocation bursts inside one search batch.
        let remaining_floor = available.saturating_sub((available / 2).min(512 << 20)).max(192 << 20);
        Self { remaining_floor, allowance: available.saturating_sub(remaining_floor), exhausted: std::cell::Cell::new(false) }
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
    #[serde(default)]
    cached_neighbors: bool,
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

// Keep only the projection inputs while the player is behind. Retaining full fit banks or
// polygons here would make long clips expensive; dropping old rows loses the opening grid.
struct PreviewSample {
    tick: usize,
    width: f64,
    height: f64,
    pose: Option<(PreviewPose, [f64; 3])>,
}

impl PreviewSample {
    fn new(tick: usize, width: f64, height: f64, fit: Option<&crate::Fit>) -> Self {
        let pose = fit.map(|fit| {
            let p = &fit.params;
            (PreviewPose { rotation_vector: [p[0], p[1], p[2]], axis: fit.axis, angles: fit.angles },
                [p[3], p[4], p[5]])
        });
        Self { tick, width, height, pose }
    }

    fn project(self) -> PreviewFrame {
        let polygons = self.pose.as_ref().map(|(pose, translation)| {
            let camera = crate::startup::camera_for_size(self.width, self.height);
            let surface = crate::projection::surface(geometry(), &camera, pose.axis, pose.angles,
                pose.rotation_vector, *translation);
            surface.face_polygons.into_iter().zip(surface.face_front)
                .filter_map(|(face, front)| front.then(|| face.map(|xy| xy.map(|v| v.round() as i32))))
                .collect()
        }).unwrap_or_default();
        PreviewFrame { timestamp: self.tick as f64 / 1000., width: self.width, height: self.height,
            polygons, pose: self.pose.map(|(pose, _)| pose) }
    }
}

#[derive(Default)]
struct Preview {
    frames: VecDeque<PreviewSample>,
    complete: bool,
    recording: Option<CachedPreview>,
}

impl Preview {
    fn take(&mut self) -> (Vec<PreviewSample>, bool) {
        const BATCH: usize = 60;
        let Some(replay) = self.recording.as_mut() else {
            let frames = self.frames.drain(..self.frames.len().min(BATCH)).collect();
            return (frames, self.complete && self.frames.is_empty());
        };
        let mut frames = Vec::new();
        while let Some(&tick) = replay.ticks.get(replay.next) {
            let tick = tick as usize;
            while self.frames.front().is_some_and(|row| row.tick < tick) { self.frames.pop_front(); }
            let fresh = self.frames.front().is_some_and(|row| row.tick == tick)
                .then(|| self.frames.pop_front().unwrap());
            if let Ok(i) = replay.rows.binary_search_by_key(&tick, |row| row.frame) {
                let row = &replay.rows[i];
                let captured = PreviewSample::new(tick, replay.width, replay.height,
                    row.bank.first().filter(|_| row.flagged != Some(true)));
                frames.push(match fresh {
                    Some(repaired) if captured.pose.is_none() && repaired.pose.is_some() => repaired,
                    _ => captured,
                });
            } else if let Some(row) = fresh {
                frames.push(row);
            } else if self.frames.is_empty() && !self.complete {
                // This movie frame still needs a file fit. Keep its place in the playback clock.
                break;
            } else {
                frames.push(PreviewSample::new(tick, replay.width, replay.height, None));
            }
            replay.next += 1;
            if frames.len() == BATCH { break; }
        }
        (frames, replay.next == replay.ticks.len())
    }
}

fn fit_frames(review: Review, frames: Receiver<SeededFrame>, preview: &Mutex<Preview>, active: impl Fn() -> bool) -> Result<Vec<move_search::Frame>, String> {
    let memory = MemoryBudget::new();
    let mut frames = frames.into_iter().peekable();
    // The host installs the cache clock before it submits the first repair frame.
    let recording = if review.cached_neighbors && frames.peek().is_some() {
        preview.lock().unwrap().recording.as_ref().map(|r| (r.rows.clone(), r.ticks.clone()))
    } else { None };
    const MAX_NEIGHBOR_MS: u64 = 180; // Same local horizon as depth recovery.
    let mut fits = Vec::new();
    if let Some((cached, ticks)) = recording {
        let cached_at = |tick: u64| cached.binary_search_by_key(&tick, |r| r.frame as u64).ok().map(|i| &cached[i]);
        let anchor = |tick| cached_at(tick).filter(|row| row.geometry_flagged != Some(true))
            .and_then(|row| row.bank.first()).map(pipeline::pose);
        while let Some((first, _)) = frames.peek() {
            let start = ticks.binary_search(&(first.frame as u64)).map_err(|_| "Unexpected repair timestamp")?;
            let mut end = start + 1;
            while end < ticks.len() && ticks[end] - ticks[end - 1] <= MAX_NEIGHBOR_MS && cached_at(ticks[end]).is_none() {
                end += 1;
            }
            let before = start.checked_sub(1).map(|i| ticks[i]).filter(|t| ticks[start] - t <= MAX_NEIGHBOR_MS)
                .and_then(|t| anchor(t).map(|p| (t as usize, p)));
            let after = ticks.get(end).filter(|t| **t - ticks[end - 1] <= MAX_NEIGHBOR_MS).and_then(|t| anchor(*t).map(|p| (ticks[end - 1] as usize, p)));
            let run = std::iter::from_fn(|| frames.next_if(|(f, _)| f.frame as u64 <= ticks[end - 1]));
            fits.extend(fit_run(&review, run, pipeline::FitBoundaries { before, after }, preview, &memory, &active)?);
        }
    } else {
        fits = fit_run(&review, frames, Default::default(), preview, &memory, &active)?;
    }
    preview.lock().unwrap().complete = true;
    Ok(fits)
}

fn fit_run(review: &Review, frames: impl Iterator<Item=SeededFrame>, boundaries: pipeline::FitBoundaries,
    preview: &Mutex<Preview>, memory: &MemoryBudget, active: &impl Fn() -> bool) -> Result<Vec<move_search::Frame>, String> {
    let mut observations = Vec::new();
    let frames = frames.into_iter().inspect(|(f, _)| observations.push((f.observations.points.len(), f.colors.clone())));
    memory.check()?;
    let fitted = pipeline::run_bounded_stream(geometry(), review.input.clone(), frames, boundaries, &|| active() && memory.check().is_ok(), |frame, bank| {
        if !review.preview { return; }
        let flagged = move_search::reliability::reason(bank, Some(frame.observations.points.len()), frame.colors.len()).is_some();
        let row = PreviewSample::new(frame.frame, frame.width, frame.height, bank.first().filter(|_| !flagged));
        preview.lock().unwrap().frames.push_back(row);
    });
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

fn search_frames(session: &Session, frames: impl Iterator<Item=move_search::Frame>, active: impl Fn() -> bool) -> Result<Value,String> {
    let memory = MemoryBudget::new();
    #[cfg(feature = "review-profile")]
    let setup = Instant::now();
    #[cfg(feature = "review-profile")]
    move_search::profile::reset();
    let mut search = move_search::Engine::new(session.config.clone())?;
    session.record(|log| log.start_search());
    // A budget stop must not serialize the pose bank or take a new search snapshot.
    let stopped = |prepared: usize, verifying: bool| json!({
        "error": "review_memory_budget",
        "search_memory": { "prepared": prepared, "verifying": verifying, "budget_mib": memory.allowance >> 20 }
    });
    #[cfg(feature = "review-profile")]
    let push = Instant::now();
    let mut poses = Vec::new();
    for (sequence, mut fit) in frames.enumerate() {
        if !active() { return Err("Cancelled".into()); }
        if memory.check().is_err() { return Ok(stopped(poses.len(), false)); }
        let bank: Vec<_> = fit.bank.iter().map(|f| json!({
            "axis": f.axis, "params": f.params, "angles": f.angles, "flat_fallback": f.flat_fallback
        })).collect();
        poses.push(json!({"sourceFrame":fit.frame,"pose":fit.bank.first().map(|f|json!({"rvec":&f.params[..3],"tvec":&f.params[3..6]})),"bank":bank,
                          "pose_flag_reason":if fit.flagged == Some(true) {Some("flagged")} else {None}}));
        fit.sequence = sequence;
        session.record(|log| log.frame(&fit));
        search.push(fit)?;
    }
    if memory.check().is_err() { return Ok(stopped(poses.len(), false)); }
    #[cfg(feature = "review-profile")]
    let anchor = Instant::now();
    search.end()?;
    let started = Instant::now();
    #[cfg(feature = "review-profile")]
    let (mut snapshots, mut batches) = (Duration::ZERO, 0usize);
    loop {
        if memory.check().is_err() {
            return Ok(stopped(poses.len(), search.verifying_inferred_moves()));
        }
        if started.elapsed() >= Duration::from_secs(30) {
            return Ok(json!({"error":"review_search_limit", "search":search.interrupted_review()}));
        }
        if !active() { return Err("Cancelled".into()); }
        search.advance(128);
        #[cfg(feature = "review-profile")]
        let snapshot = Instant::now();
        let result = search.snapshot();
        #[cfg(feature = "review-profile")]
        { snapshots += snapshot.elapsed(); batches += 1; }
        if result["status"] != "running" {
            #[cfg(feature = "review-profile")]
            move_search::profile::report();
            #[cfg(feature = "review-profile")]
            eprintln!("Review search: setup {:.3} s, prepare {:.3} s, anchor {:.3} s, advance {:.3} s, snapshot {:.3} s, {} batches",
                (push-setup).as_secs_f64(), (anchor-push).as_secs_f64(), (started-anchor).as_secs_f64(),
                (started.elapsed()-snapshots).as_secs_f64(), snapshots.as_secs_f64(), batches);
            return Ok(json!({"search":result,"poses":poses}));
        }
    }
}

#[cfg(target_os = "android")]
pub(crate) fn log_timing(message: String) {
    #[link(name = "log")]
    extern "C" { fn __android_log_write(priority: i32, tag: *const c_char, text: *const c_char) -> i32; }
    if let Ok(text) = CString::new(message) {
        unsafe { __android_log_write(4, b"CubeReview\0".as_ptr().cast(), text.as_ptr()); }
    }
}

pub struct Session {
    original_config: String,
    replay: Mutex<Option<replay::Replay>>,
    #[cfg(target_os = "android")]
    queue_ns: std::sync::atomic::AtomicU64,
    preview: Arc<Mutex<Preview>>,
    capture_inputs: Option<Mutex<CaptureInputs>>,
    frames: Mutex<Option<SyncSender<pipeline::Frame>>>,
    active: Arc<AtomicBool>,
    config: move_search::Config,
    worker: Mutex<Option<JoinHandle<Result<Vec<move_search::Frame>,String>>>>,
}

#[no_mangle]
pub unsafe extern "C" fn review_begin(config: *const c_char) -> *mut Session {
    let Ok(review): Result<Review,_> = serde_json::from_slice(CStr::from_ptr(config).to_bytes()) else { return std::ptr::null_mut() };
    let original_config = CStr::from_ptr(config).to_string_lossy().into_owned();
    let (frames, receiver) = sync_channel(3);
    let active = Arc::new(AtomicBool::new(true));
    let running = active.clone();
    let preview = Arc::new(Mutex::new(Preview::default()));
    let output = preview.clone();
    let config = review.config.clone();
    let capture_inputs = (!review.preview).then(|| Mutex::new(CaptureInputs::default()));
    // The detector can start the next video frame while PnP generates hypotheses and the
    // ordered fitter finalizes earlier frames. Both queues apply bounded backpressure.
    let worker = thread::spawn(move || thread::scope(|scope| {
        let (seeded, ordered) = sync_channel(5);
        let active = &running;
        scope.spawn(move || {
            #[cfg(feature = "review-profile")]
            let mut seed_time = Duration::ZERO;
            for frame in receiver {
                if !active.load(Ordering::Relaxed) { break; }
                #[cfg(feature = "review-profile")]
                let started = Instant::now();
                let seeds = pipeline::validate_frame(&frame, None).is_ok().then(|| pipeline::frame_seeds(geometry(), &frame));
                #[cfg(feature = "review-profile")]
                { seed_time += started.elapsed(); }
                if seeded.send((frame, seeds)).is_err() { break; }
            }
            #[cfg(feature = "review-profile")]
            if !seed_time.is_zero() { eprintln!("Review seeds: PnP hypotheses {:.3} s", seed_time.as_secs_f64()); }
        });
        fit_frames(review, ordered, &output, || running.load(Ordering::Relaxed))
    }));
    Box::into_raw(Box::new(Session {
        original_config, replay: Mutex::new(None),
        #[cfg(target_os = "android")]
        queue_ns: 0.into(),
        config, preview, capture_inputs, frames:Mutex::new(Some(frames)), active, worker:Mutex::new(Some(worker))}))
}
#[no_mangle]
pub unsafe extern "C" fn review_frame(session: &Session, frame: *const c_char) -> bool {
    if !session.active.load(Ordering::Relaxed) { return false; }
    let input = CStr::from_ptr(frame);
    let Ok(frame): Result<pipeline::Frame, _> = serde_json::from_slice(input.to_bytes()) else { return false; };
    session.record(|log| log.observation(input.to_bytes()));
    if let Some(capture) = &session.capture_inputs {
        let mut capture = capture.lock().unwrap();
        let bytes = input.to_bytes_with_nul().len();
        if capture.bytes + bytes <= 16 * 1024 * 1024 {
            capture.rows.insert(frame.frame, input.to_owned());
            capture.bytes += bytes;
        }
    }
    #[cfg(target_os = "android")]
    let started = Instant::now();
    let sent = session.frames.lock().unwrap().as_ref().is_some_and(|sender| sender.send(frame).is_ok());
    #[cfg(target_os = "android")]
    session.queue_ns.fetch_add(started.elapsed().as_nanos() as u64, Ordering::Relaxed);
    sent
}
#[no_mangle]
pub extern "C" fn review_take_preview(session: &Session) -> *mut c_char {
    let (frames, complete) = session.preview.lock().unwrap().take();
    if frames.is_empty() && !complete { return std::ptr::null_mut(); }
    let frames: Vec<_> = frames.into_iter().map(PreviewSample::project).collect();
    #[derive(Serialize)]
    struct Batch { frames: Vec<PreviewFrame>, complete: bool }
    CString::new(serde_json::to_vec(&Batch { frames, complete }).unwrap()).unwrap().into_raw()
}

#[no_mangle]
pub extern "C" fn review_cancel(session: &Session) { session.active.store(false,Ordering::Relaxed); }

fn drain(session: &Session) -> Result<Vec<move_search::Frame>,String> {
    #[cfg(target_os = "android")]
    log_timing(format!("Fit producer: queueSendMs={}", session.queue_ns.load(Ordering::Relaxed) / 1_000_000));
    drop(session.frames.lock().unwrap().take());
    session.worker.lock().unwrap().take()
        .ok_or_else(|| "Pose session already finished".to_string())
        .and_then(|worker| worker.join().unwrap_or_else(|_|Err("Pose worker stopped".into())))
}

#[derive(Default)]
struct CaptureInputs {
    rows: BTreeMap<usize, CString>,
    bytes: usize,
}

pub struct Capture {
    fits: Arc<Vec<move_search::Frame>>,
    inputs: CaptureInputs,
}

struct CachedPreview {
    rows: Arc<Vec<move_search::Frame>>,
    ticks: Vec<u64>,
    next: usize,
    width: f64,
    height: f64,
}

#[no_mangle]
pub extern "C" fn review_capture_seal(session: &Session) -> *mut Capture {
    drain(session).ok().map(|rows| {
        let inputs = session.capture_inputs.as_ref().map(|inputs| std::mem::take(&mut *inputs.lock().unwrap())).unwrap_or_default();
        Box::into_raw(Box::new(Capture { fits: Arc::new(rows), inputs }))
    }).unwrap_or(std::ptr::null_mut())
}

#[no_mangle]
pub unsafe extern "C" fn review_capture_free(capture: *mut Capture) { drop(Box::from_raw(capture)); }

// An accepted detector input need not have a row in the sealed fit cache.
#[no_mangle]
pub extern "C" fn review_capture_has_fit(capture: &Capture, tick: usize) -> bool {
    capture.fits.binary_search_by_key(&tick, |row| row.frame).is_ok()
}

// Owned by the sealed capture for its lifetime. MP4 and camera clocks can differ by one millisecond.
#[no_mangle]
pub extern "C" fn review_capture_observation(capture: &Capture, tick: usize) -> *const c_char {
    [tick, tick.saturating_sub(1), tick.saturating_add(1)].iter()
        .find_map(|t| capture.inputs.rows.get(t)).map_or(std::ptr::null(), |s| s.as_ptr())
}

fn response(session: &Session, result: Result<Value,String>) -> *mut c_char {
    let result = result.unwrap_or_else(|error| json!({"error":error}));
    session.record(|log| log.result(&result));
    CString::new(result.to_string()).unwrap().into_raw()
}

#[no_mangle]
pub extern "C" fn review_finish(session: &Session) -> *mut c_char {
    #[cfg(feature = "review-profile")]
    let start = Instant::now();
    let rows = drain(session);
    #[cfg(feature = "review-profile")]
    eprintln!("Review search drain {:.3} s", start.elapsed().as_secs_f64());
    response(session, rows.and_then(|rows| search_frames(session, rows.into_iter(),
        || session.active.load(Ordering::Relaxed))))
}

// Install the movie clock before decoding any repair windows. The player can immediately
// consume recorded poses, then pick up newly fitted gaps in the same timestamp order.
#[no_mangle]
pub unsafe extern "C" fn review_capture_preview(session: &Session, capture: &Capture, ticks: *const u64, n: usize, width: i32, height: i32) {
    if n == 0 { return; }
    session.preview.lock().unwrap().recording = Some(CachedPreview {
        rows: capture.fits.clone(), ticks: std::slice::from_raw_parts(ticks, n).to_vec(),
        next: 0, width: width as f64, height: height as f64,
    });
}

// The movie clock determines membership: ignore samples that were never written by the encoder.
#[no_mangle]
pub unsafe extern "C" fn review_capture_search(session: &Session, capture: &Capture, ticks: *const u64, n: usize, repaired: bool) -> *mut c_char {
    let ticks = std::slice::from_raw_parts(ticks,n);
    let result = (|| {
        let extra = if repaired { drain(session)? } else { drop(session.frames.lock().unwrap().take()); Vec::new() };
        let rows: std::collections::BTreeMap<_,_> = extra.iter().chain(capture.fits.iter())
            .map(|row| (row.frame as u64,row)).collect();
        if let Some(index) = ticks.iter().position(|t| !rows.contains_key(t)) {
            let location = if index == 0 { "first" } else if index + 1 == ticks.len() { "last" } else { "interior" };
            return Ok(json!({"error":"Missing captured pose", "missing_tick":ticks[index], "location":location}));
        }
        session.record(|log| {
            for &tick in ticks {
                if let Some(input) = capture.inputs.rows.get(&(tick as usize)) {
                    log.observation(input.to_bytes())?;
                }
            }
            Ok(())
        });
        search_frames(session, ticks.iter().map(|t| rows[t].clone()), || session.active.load(Ordering::Relaxed))
    })();
    response(session, result)
}

#[no_mangle]
pub unsafe extern "C" fn review_free(output: *mut c_char) { drop(CString::from_raw(output)); }

#[no_mangle]
pub unsafe extern "C" fn review_destroy(session: *mut Session) {
    let session = Box::from_raw(session);
    review_cancel(&session);
    if session.worker.lock().unwrap().is_some() { let _ = drain(&session); }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn playback_joins_recorded_and_repaired_frames_on_the_movie_clock() {
        let mut preview = Preview { recording: Some(CachedPreview {
            rows: Arc::new([100, 166, 200].map(|frame| move_search::Frame { frame, ..Default::default() }).into()),
            ticks: vec![100, 133, 166, 200], next: 0, width: 640., height: 480.,
        }), ..Default::default() };
        let (opening, complete) = preview.take();
        assert_eq!(opening.iter().map(|r| r.tick).collect::<Vec<_>>(), [100]);
        assert!(!complete);
        assert!(preview.take().0.is_empty());
        // Context overlaps recorded samples, and the repair decoder can deliver a whole window at once.
        for tick in [67, 100, 133, 166] { preview.frames.push_back(PreviewSample::new(tick, 320., 240., None)); }
        let mut repaired = PreviewSample::new(200, 320., 240., None);
        repaired.pose = Some((PreviewPose { rotation_vector: [0.; 3], axis: 0, angles: [0.; 3] }, [0.; 3]));
        preview.frames.push_back(repaired);
        let (rest, complete) = preview.take();
        assert!(rest.last().unwrap().pose.is_some());
        assert_eq!(rest.iter().map(|r| (r.tick, r.width)).collect::<Vec<_>>(), [(133, 320.), (166, 640.), (200, 320.)]);
        assert!(complete);
    }
}
