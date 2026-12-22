use std::path::PathBuf;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

use tauri::{Manager, PhysicalPosition, PhysicalSize};

const MIN_WIDTH: u32 = 360;
const MIN_HEIGHT: u32 = 640;
const MAX_DIMENSION: u32 = 16384;
const SAVE_DEBOUNCE: Duration = Duration::from_millis(1200);

#[derive(Debug, Clone, Copy, serde::Serialize, serde::Deserialize)]
struct SavedWindowState {
    x: i32,
    y: i32,
    width: u32,
    height: u32,
    maximized: bool,
}

#[derive(Default)]
struct Tracker {
    state: Option<SavedWindowState>,
    last_flush: Option<Instant>,
}

static TRACKER: OnceLock<Mutex<Tracker>> = OnceLock::new();

fn tracker() -> &'static Mutex<Tracker> {
    TRACKER.get_or_init(|| Mutex::new(Tracker::default()))
}

fn state_path(app: &tauri::AppHandle) -> Option<PathBuf> {
    let dir = app.path().app_local_data_dir().ok()?;
    Some(dir.join("window-state.json"))
}

fn is_visible_in_rects(state: SavedWindowState, rects: &[(i32, i32, u32, u32)]) -> bool {
    if state.width < MIN_WIDTH
        || state.height < MIN_HEIGHT
        || state.width > MAX_DIMENSION
        || state.height > MAX_DIMENSION
    {
        return false;
    }
    if rects.is_empty() {
        return true;
    }
    let wx1 = state.x as i64;
    let wy1 = state.y as i64;
    let wx2 = wx1 + state.width as i64;
    let wy2 = wy1 + state.height as i64;
    rects.iter().any(|&(mx, my, mw, mh)| {
        let overlap_x = wx2.min(mx as i64 + mw as i64) - wx1.max(mx as i64);
        let overlap_y = wy2.min(my as i64 + mh as i64) - wy1.max(my as i64);
        overlap_x >= 80 && overlap_y >= 40
    })
}

fn is_visible_on_monitors(state: SavedWindowState, monitors: &[tauri::Monitor]) -> bool {
    let rects: Vec<(i32, i32, u32, u32)> = monitors
        .iter()
        .map(|monitor| {
            let pos = monitor.position();
            let size = monitor.size();
            (pos.x, pos.y, size.width, size.height)
        })
        .collect();
    is_visible_in_rects(state, &rects)
}

fn persist(app: &tauri::AppHandle, state: SavedWindowState) {
    let Some(path) = state_path(app) else { return };
    let Some(dir) = path.parent() else { return };
    if std::fs::create_dir_all(dir).is_err() {
        return;
    }
    let Ok(bytes) = serde_json::to_vec(&state) else { return };
    let tmp = path.with_extension("json.tmp");
    if std::fs::write(&tmp, bytes).is_ok() {
        let _ = std::fs::rename(&tmp, &path);
    }
}

pub fn restore(window: &tauri::WebviewWindow) {
    if window.label() != "main" {
        return;
    }
    let Some(path) = state_path(window.app_handle()) else { return };
    let Ok(raw) = std::fs::read(&path) else { return };
    let Ok(saved) = serde_json::from_slice::<SavedWindowState>(&raw) else { return };
    let monitors = window.available_monitors().unwrap_or_default();
    if !is_visible_on_monitors(saved, &monitors) {
        return;
    }
    let _ = window.set_size(PhysicalSize::new(saved.width, saved.height));
    let _ = window.set_position(PhysicalPosition::new(saved.x, saved.y));
    if saved.maximized {
        let _ = window.maximize();
    }
    if let Ok(mut guard) = tracker().lock() {
        guard.state = Some(saved);
        guard.last_flush = Some(Instant::now());
    }
}

fn capture(window: &tauri::Window, force_flush: bool) {
    if window.label() != "main" {
        return;
    }
    if window.is_minimized().unwrap_or(false) || window.is_fullscreen().unwrap_or(false) {
        if force_flush {
            let snapshot = tracker().lock().ok().and_then(|guard| guard.state);
            if let Some(state) = snapshot {
                persist(window.app_handle(), state);
            }
        }
        return;
    }
    let maximized = window.is_maximized().unwrap_or(false);
    let mut to_flush: Option<SavedWindowState> = None;
    if let Ok(mut guard) = tracker().lock() {
        if maximized {
            if let Some(existing) = guard.state.as_mut() {
                existing.maximized = true;
            } else if let (Ok(pos), Ok(size)) = (window.outer_position(), window.inner_size()) {
                if size.width >= MIN_WIDTH && size.height >= MIN_HEIGHT {
                    guard.state = Some(SavedWindowState {
                        x: pos.x,
                        y: pos.y,
                        width: size.width,
                        height: size.height,
                        maximized: true,
                    });
                }
            }
        } else if let (Ok(pos), Ok(size)) = (window.outer_position(), window.inner_size()) {
            if size.width >= MIN_WIDTH
                && size.height >= MIN_HEIGHT
                && size.width <= MAX_DIMENSION
                && size.height <= MAX_DIMENSION
            {
                guard.state = Some(SavedWindowState {
                    x: pos.x,
                    y: pos.y,
                    width: size.width,
                    height: size.height,
                    maximized: false,
                });
            }
        }
        if let Some(current) = guard.state {
            let should_flush = force_flush
                || guard
                    .last_flush
                    .map_or(true, |last| last.elapsed() >= SAVE_DEBOUNCE);
            if should_flush {
                guard.last_flush = Some(Instant::now());
                to_flush = Some(current);
            }
        }
    }
    if let Some(state) = to_flush {
        persist(window.app_handle(), state);
    }
}

pub fn handle_event(window: &tauri::Window, event: &tauri::WindowEvent) {
    match event {
        tauri::WindowEvent::Moved(_) | tauri::WindowEvent::Resized(_) => capture(window, false),
        tauri::WindowEvent::CloseRequested { .. } | tauri::WindowEvent::Destroyed => {
            capture(window, true)
        }
        _ => {}
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_invalid_or_disconnected_monitor_window_bounds() {
        let primary = [(0, 0, 1920, 1080)];
        assert!(is_visible_in_rects(
            SavedWindowState { x: 100, y: 100, width: 1200, height: 820, maximized: false },
            &primary,
        ));
        assert!(!is_visible_in_rects(
            SavedWindowState { x: 2560, y: 100, width: 1200, height: 820, maximized: false },
            &primary,
        ));
        assert!(!is_visible_in_rects(
            SavedWindowState { x: 100, y: 100, width: 200, height: 820, maximized: false },
            &primary,
        ));
    }
}
