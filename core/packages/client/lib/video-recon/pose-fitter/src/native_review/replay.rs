//! Private developer export. Stream to the clip's sandbox and never carry
//! the detector or pose banks over the WebView bridge.
use super::*;
use std::fs::File;
use std::io::{self, BufWriter, Write};
use std::path::PathBuf;

pub(super) struct Replay {
    path: PathBuf,
    output: BufWriter<File>,
    started: Instant,
    observations: usize,
    frames: usize,
    search_started: bool,
    native_done: bool,
    keep: bool,
}

impl Drop for Replay {
    fn drop(&mut self) {
        if !self.keep {
            let _ = std::fs::remove_file(&self.path);
        }
    }
}

impl Replay {
    fn create(path: PathBuf, session: &Session, environment: Value) -> io::Result<Self> {
        let file = File::options().create_new(true).write(true).open(&path)?;
        let mut log = Self {
            path,
            output: BufWriter::new(file),
            started: Instant::now(),
            observations: 0,
            frames: 0,
            search_started: false,
            native_done: false,
            keep: false,
        };
        let out = &mut log.output;
        out.write_all(br#"{"format":"cuberoot-review-1","environment":"#)?;
        serde_json::to_writer(&mut *out, &environment)?;
        out.write_all(br#","config":"#)?;
        serde_json::to_writer(&mut *out, &session.config)?;
        out.write_all(br#","detectorConfig":"#)?;
        out.write_all(session.original_config.as_bytes())?;
        out.write_all(br#","observations":["#)?;
        Ok(log)
    }

    pub(super) fn observation(&mut self, bytes: &[u8]) -> io::Result<()> {
        if self.observations > 0 {
            self.output.write_all(b",")?;
        }
        self.output.write_all(bytes)?;
        self.observations += 1;
        Ok(())
    }

    pub(super) fn start_search(&mut self) -> io::Result<()> {
        if !self.search_started {
            write!(
                self.output,
                "],\"fitElapsedMs\":{},\"frames\":[",
                self.started.elapsed().as_millis()
            )?;
            self.search_started = true;
        }
        Ok(())
    }

    pub(super) fn frame(&mut self, frame: &move_search::Frame) -> io::Result<()> {
        if self.frames > 0 {
            self.output.write_all(b",")?;
        }
        serde_json::to_writer(&mut self.output, frame)?;
        self.frames += 1;
        Ok(())
    }

    pub(super) fn result(&mut self, value: &Value) -> io::Result<()> {
        self.start_search()?;
        write!(
            self.output,
            "],\"nativeElapsedMs\":{},\"native\":{{",
            self.started.elapsed().as_millis()
        )?;
        let mut comma = false;
        for key in [
            "search",
            "error",
            "missing_tick",
            "location",
            "search_memory",
        ] {
            if let Some(field) = value.get(key) {
                if comma {
                    self.output.write_all(b",")?;
                }
                write!(self.output, "\"{key}\":")?;
                serde_json::to_writer(&mut self.output, field)?;
                comma = true;
            }
        }
        self.output.write_all(b"}")?;
        self.native_done = true;
        Ok(())
    }

    fn finish(mut self, report: &Value) -> io::Result<()> {
        if !self.native_done {
            self.result(&json!({"error":"interrupted"}))?;
        }
        write!(
            self.output,
            ",\"elapsedMs\":{},\"observationCount\":{},\"frameCount\":{},\"report\":",
            self.started.elapsed().as_millis(),
            self.observations,
            self.frames
        )?;
        serde_json::to_writer(&mut self.output, report)?;
        self.output.write_all(b"}")?;
        self.output.flush()?;
        self.keep = true;
        Ok(())
    }
}

impl Session {
    // Missing disk space or a write failure must never abort reconstruction,
    // nor should a partial file be offered as a complete replay.
    pub(super) fn record(&self, write: impl FnOnce(&mut Replay) -> io::Result<()>) {
        let mut guard = self.replay.lock().unwrap();
        if guard.as_mut().is_some_and(|log| write(log).is_err()) {
            *guard = None;
        }
    }
}

#[no_mangle]
pub unsafe extern "C" fn review_replay_begin(
    session: &Session,
    file: *const c_char,
    meta: *const c_char,
) {
    let Ok(path) = CStr::from_ptr(file).to_str() else {
        return;
    };
    let Ok(environment) = serde_json::from_slice(CStr::from_ptr(meta).to_bytes()) else {
        return;
    };
    *session.replay.lock().unwrap() = Replay::create(path.into(), session, environment).ok();
}

#[no_mangle]
pub unsafe extern "C" fn review_replay_finish(session: &Session, summary: *const c_char) -> bool {
    let Some(log) = session.replay.lock().unwrap().take() else {
        return false;
    };
    let Ok(report) = serde_json::from_slice(CStr::from_ptr(summary).to_bytes()) else {
        return false;
    };
    log.finish(&report).is_ok()
}
