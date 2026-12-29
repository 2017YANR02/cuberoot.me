use std::{
    fs::File,
    io::Read,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::Emitter;

// Only OS-supplied document opens enter the queue. The webview cannot choose a path.
static PENDING: Mutex<Option<PathBuf>> = Mutex::new(None);
const MAX_BYTES: u64 = 128 * 1024 * 1024;

fn supported(path: &Path) -> bool {
    path.is_absolute()
        && path
            .extension()
            .and_then(|s| s.to_str())
            .is_some_and(|ext| {
                ["json", "txt", "db", "sqlite", "sqlite3"]
                    .iter()
                    .any(|e| ext.eq_ignore_ascii_case(e))
            })
}

pub fn enqueue(app: &tauri::AppHandle, path: PathBuf) {
    if !supported(&path) {
        return;
    }
    if let Ok(mut pending) = PENDING.lock() {
        *pending = Some(path);
    }
    let _ = app.emit_to("main", "desktop-timer-file", ());
}

#[cfg(target_os = "windows")]
pub fn open_argument(app: &tauri::AppHandle, path: Option<std::ffi::OsString>) {
    if let Some(path) = path {
        enqueue(app, path.into());
    }
}

fn read_backup(path: &Path) -> Result<Vec<u8>, ()> {
    let metadata = path.metadata().map_err(|_| ())?;
    if !metadata.is_file() || metadata.len() == 0 || metadata.len() > MAX_BYTES {
        return Err(());
    }
    let mut data = Vec::with_capacity(metadata.len() as usize);
    File::open(path)
        .map_err(|_| ())?
        .take(MAX_BYTES + 1)
        .read_to_end(&mut data)
        .map_err(|_| ())?;
    if data.is_empty() || data.len() as u64 > MAX_BYTES {
        return Err(());
    }
    Ok(data)
}

#[tauri::command]
pub async fn pending_timer_file(window: tauri::WebviewWindow) -> Result<tauri::ipc::Response, ()> {
    if window.label() != "main" {
        return Err(());
    }
    let path = PENDING.lock().map_err(|_| ())?.take();
    let Some(path) = path else {
        return Ok(tauri::ipc::Response::new(Vec::<u8>::new()));
    };
    let data = tauri::async_runtime::spawn_blocking(move || read_backup(&path))
        .await
        .map_err(|_| ())??;
    Ok(tauri::ipc::Response::new(data))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_only_local_backup_formats() {
        let dir = std::env::temp_dir();
        for ext in ["json", "TXT", "db", "sqlite", "SQLite3"] {
            assert!(supported(&dir.join(format!("my backup.{ext}"))));
        }
        for other in [
            "backup.json",
            "me.cuberoot.app://auth?code=abc.json",
            "--open.json",
        ] {
            assert!(!supported(Path::new(other)));
        }
        assert!(!supported(&dir.join("backup.json.exe")));
    }

    #[test]
    fn rejects_empty_and_oversized_backups_before_reading() {
        let dir = std::env::temp_dir();
        let file = dir.join(format!("cuberoot-import-{}.json", std::process::id()));
        std::fs::write(&file, b"{}").unwrap();
        assert_eq!(read_backup(&file).unwrap(), b"{}");
        let handle = File::create(&file).unwrap();
        assert!(read_backup(&file).is_err());
        handle.set_len(MAX_BYTES + 1).unwrap();
        assert!(read_backup(&file).is_err());
        drop(handle);
        std::fs::remove_file(file).unwrap();
    }
}
