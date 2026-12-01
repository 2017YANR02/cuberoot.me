use serde_json::Value;
use std::sync::Mutex;

static PENDING: Mutex<Option<Value>> = Mutex::new(None);

#[tauri::command]
pub fn pending_push_open(window: tauri::WebviewWindow) -> Option<Value> {
    if window.label() != "main" { return None; }
    PENDING.lock().ok()?.take()
}

#[tauri::command]
pub async fn desktop_push(window: tauri::WebviewWindow, action: String) -> Result<Value, String> {
    if window.label() != "main" { return Err("Unsupported window".into()); }
    let action = match action.as_str() {
        "status" => 0, "start" => 1, "stop" => 2,
        _ => return Err("Unsupported notification action".into()),
    };
    #[cfg(target_os = "macos")]
    { return macos::request(action).await; }
    #[cfg(all(target_os = "windows", desktop_wns))]
    { return windows_push::request(action).await; }
    #[cfg(not(any(target_os = "macos", all(target_os = "windows", desktop_wns))))]
    {
        let _ = action;
        Ok(serde_json::json!({"provider":"wns", "environment":"production", "configured":false, "enabled":false, "clientId":null}))
    }
}

#[cfg(target_os = "macos")]
pub use macos::{attach, install_taps};

#[cfg(target_os = "macos")]
mod macos {
    use super::*;
    use std::ffi::{c_char, c_int, c_void, CStr};
    use std::sync::OnceLock;
    use tauri::async_runtime::{channel, Sender};
    use tauri::Emitter;

    static APP: OnceLock<tauri::AppHandle> = OnceLock::new();
    unsafe extern "C" {
        fn cuberoot_install_push_taps(callback: extern "C" fn(*const c_char));
        fn cuberoot_desktop_push(action: c_int, ctx: *mut c_void, callback: extern "C" fn(*mut c_void, *const c_char));
    }

    pub fn install_taps() { unsafe { cuberoot_install_push_taps(receive_tap); } }
    pub fn attach(app: &tauri::AppHandle) { let _ = APP.set(app.clone()); }

    extern "C" fn receive_tap(json: *const c_char) {
        if json.is_null() { return; }
        if let Ok(value) = serde_json::from_slice::<Value>(unsafe { CStr::from_ptr(json) }.to_bytes()) {
            if let Ok(mut pending) = PENDING.lock() { *pending = Some(value); }
            if let Some(app) = APP.get() { let _ = app.emit_to("main", "desktop-push-open", ()); }
        }
    }

    extern "C" fn reply(ctx: *mut c_void, json: *const c_char) {
        let sender = unsafe { Box::from_raw(ctx.cast::<Sender<Result<Value, String>>>()) };
        let status = if json.is_null() { Err("No APNs status".into()) } else {
            serde_json::from_slice(unsafe { CStr::from_ptr(json) }.to_bytes()).map_err(|_| "Invalid APNs status".into())
        };
        let _ = sender.try_send(status);
    }

    pub async fn request(action: c_int) -> Result<Value, String> {
        let (sender, mut receiver) = channel(1);
        unsafe { cuberoot_desktop_push(action, Box::into_raw(Box::new(sender)).cast(), reply); }
        receiver.recv().await.ok_or("No APNs response")?
    }
}

#[cfg(all(target_os = "windows", desktop_wns))]
mod windows_push {
    use super::*;
    use std::ffi::{c_char, c_int, CStr};

    unsafe extern "C" {
        fn cuberoot_wns(action: c_int, remote_id: *const c_char, uri: *mut c_char, size: usize) -> c_int;
    }

    pub async fn request(action: c_int) -> Result<Value, String> {
        tauri::async_runtime::spawn_blocking(move || {
            let mut uri = [0i8; 4097];
            let remote_id = concat!(env!("CUBEROOT_WNS_REMOTE_ID"), "\0");
            let result = unsafe { cuberoot_wns(action, remote_id.as_ptr().cast(), uri.as_mut_ptr(), uri.len()) };
            if result < 0 { return Err("WNS channel registration failed".into()); }
            let value = unsafe { CStr::from_ptr(uri.as_ptr()) }.to_str().map_err(|_| "Invalid WNS channel")?;
            if !value.is_empty() {
                let url = tauri::Url::parse(value).map_err(|_| "Invalid WNS channel")?;
                if url.scheme() != "https" || !url.host_str().is_some_and(|host| host.ends_with(".notify.windows.com"))
                    || url.port().is_some() || !url.username().is_empty() || url.password().is_some() || url.fragment().is_some() {
                    return Err("Invalid WNS channel".into());
                }
            }
            Ok(serde_json::json!({"provider":"wns", "environment":"production", "configured": result > 0,
                "enabled":result == 2, "clientId": (!value.is_empty()).then_some(value)}))
        }).await.map_err(|_| "WNS worker stopped")?
    }
}
