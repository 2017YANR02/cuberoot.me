mod inbox_push;
mod navigation_menu;
mod screen_awake;
use keyring::Entry;
#[cfg(not(target_os = "windows"))]
use keyring::Error as KeyringError;
#[cfg(target_os = "windows")]
mod windows_credentials;
use tauri::{Emitter, Manager};

mod ble_notifications;
mod ble_transport;
mod ble_address;
mod browser_ble_bridge;
mod file_export;
mod native_print;
mod primary_navigation;
mod apple_membership;

const SERVICE: &str = if cfg!(all(target_os = "macos", feature = "apple-iap-sandbox")) {
    "me.cuberoot.app.sandbox"
} else if cfg!(all(target_os = "macos", debug_assertions)) {
    "me.cuberoot.desktop.debug"
} else if cfg!(all(target_os = "macos", not(feature = "mac-app-store"))) {
    "me.cuberoot.desktop"
} else {
    // Preserve existing Mac App Store sessions across updates.
    "me.cuberoot.app"
};

#[tauri::command]
fn copy_text(text: String) -> Result<(), String> {
    arboard::Clipboard::new()
        .and_then(|mut clipboard| clipboard.set_text(text))
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn desktop_distribution() -> &'static str {
    if cfg!(all(target_os = "windows", feature = "microsoft-store")) {
        "microsoft-store"
    } else if cfg!(all(target_os = "macos", feature = "mac-app-store")) {
        "mac-app-store"
    } else {
        "direct"
    }
}

#[tauri::command]
async fn open_auth_session(window: tauri::WebviewWindow, url: String) -> Result<bool, String> {
    let url = tauri::Url::parse(&url).map_err(|_| "Invalid login URL")?;
    if window.label() != "main" || url.origin().ascii_serialization() != "https://cuberoot.me"
        || url.path() != "/auth/mobile" || !url.username().is_empty() || url.password().is_some() {
        return Err("Unsupported login URL".into());
    }
    #[cfg(target_os = "macos")]
    {
        let href = std::ffi::CString::new(url.as_str()).map_err(|_| "Invalid login URL")?;
        let (send, receive) = tokio::sync::oneshot::channel();
        window.run_on_main_thread(move || {
            unsafe extern "C" { fn cuberoot_open_auth_session(url: *const std::ffi::c_char) -> i32; }
            let _ = send.send(unsafe { cuberoot_open_auth_session(href.as_ptr()) });
        }).map_err(|e| e.to_string())?;
        return match receive.await.map_err(|e| e.to_string())? {
            1 => Ok(true),
            0 => Ok(false), // macOS before 10.15 uses the registered URL scheme.
            _ => Err("Could not start system login".into()),
        };
    }
    // Standalone Windows binaries have no installer to register their login callback.
    // Register only when signing in, not every time a second installation is launched.
    // MSIX owns protocol registration through AppxManifest.xml. Never overwrite
    // that association with the executable's versioned WindowsApps path.
    #[cfg(all(target_os = "windows", not(feature = "microsoft-store")))]
    {
        use tauri_plugin_deep_link::DeepLinkExt;
        window.app_handle().deep_link().register_all().map_err(|error| error.to_string())?;
    }
    #[cfg(not(target_os = "macos"))]
    Ok(false)
}

#[tauri::command]
async fn open_web_link(window: tauri::WebviewWindow, href: String) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        let url = tauri::Url::parse(&href).map_err(|_| "Invalid website URL")?;
        if window.label() != "main"
            || !matches!(url.scheme(), "http" | "https")
            || url.host_str().is_none()
            || href.len() > 8192
        {
            return Err("Unsupported website URL".into());
        }
        let href = std::ffi::CString::new(url.as_str()).map_err(|_| "Invalid website URL")?;
        window.run_on_main_thread(move || {
            unsafe extern "C" { fn cuberoot_open_web_link(href: *const std::ffi::c_char); }
            unsafe { cuberoot_open_web_link(href.as_ptr()); }
        }).map_err(|error| error.to_string())
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (window, href);
        Err("In-app web window unavailable".into())
    }
}

fn entry(key: &str) -> Result<Entry, String> {
    if !matches!(key, "session" | "pending_auth" | "net_battle_session" | "record_push_device") {
        return Err("unsupported secure-storage key".into());
    }
    Entry::new(SERVICE, key).map_err(|error| error.to_string())
}

#[tauri::command]
fn secure_get(key: String) -> Result<Option<String>, String> {
    #[cfg(target_os = "windows")]
    return windows_credentials::read(&key);
    #[cfg(not(target_os = "windows"))]
    match entry(&key)?.get_password() {
        Ok(value) => Ok(Some(value)),
        Err(KeyringError::NoEntry) => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

#[tauri::command]
fn secure_set(key: String, value: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    return windows_credentials::write(&key, &value);
    #[cfg(not(target_os = "windows"))]
    entry(&key)?.set_password(&value).map_err(|error| error.to_string())
}

#[tauri::command]
fn secure_remove(key: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    return windows_credentials::remove(&key);
    #[cfg(not(target_os = "windows"))]
    match entry(&key)?.delete_credential() {
        Ok(()) | Err(KeyringError::NoEntry) => Ok(()),
        Err(error) => Err(error.to_string()),
    }
}

pub fn run() {
    #[cfg(target_os = "macos")]
    inbox_push::install_taps();
    let context = tauri::generate_context!();
    let mut parent_origins = vec![String::from("tauri://localhost"), String::from("https://tauri.localhost")];
    if cfg!(debug_assertions) {
        if let Some(url) = &context.config().build.dev_url {
            parent_origins.push(url.origin().ascii_serialization());
        }
    }
    let layout_script = format!(
        "(() => {{ const parentOrigins = {}; const styles = {};\n{}\n{}\n(() => {{ {} }})();\n{}\n}})();",
        serde_json::json!(parent_origins),
        serde_json::json!(concat!(include_str!("../../../../packages/app-ui/src/embedded-layout.css"), "\n", include_str!("../../../../packages/app-ui/src/installed-page-loading.css"))),
        include_str!("../../../../packages/app-ui/src/embedded-top-row.js"),
        concat!(include_str!("../../../../packages/app-ui/src/embedded-search-overlay.js"), "\n", include_str!("../../../../packages/app-ui/src/embedded-page-preview.js")),
        include_str!("../../../../packages/app-ui/src/embedded-layout.js"),
        include_str!("tools-input.js")
    );
    tauri::Builder::default()
        .plugin(tauri::plugin::Builder::<_>::new("embedded-layout").js_init_script_on_all_frames(layout_script).build())
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|_app| {
            browser_ble_bridge::start();
            #[cfg(target_os = "macos")]
            inbox_push::attach(_app.handle());
            #[cfg(all(target_os = "macos", feature = "mac-app-store"))]
            apple_membership::listen_for_updates(_app.handle());
            #[cfg(target_os = "windows")]
            if let Some(window) = _app.get_webview_window("main") {
                use windows_sys::Win32::UI::WindowsAndMessaging::*;
                let hwnd = window.hwnd()?.0;
                // Suppress the caption icon and its fallback while keeping the large shell icon.
                unsafe {
                    let style = GetWindowLongW(hwnd, GWL_EXSTYLE);
                    SetWindowLongW(hwnd, GWL_EXSTYLE, style | WS_EX_DLGMODALFRAME as i32);
                    SendMessageW(hwnd, WM_SETICON, ICON_SMALL as usize, 0);
                    SetWindowPos(hwnd, std::ptr::null_mut(), 0, 0, 0, 0,
                        SWP_FRAMECHANGED | SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE);
                }
            }
            #[cfg(target_os = "macos")]
            if let Some(window) = _app.get_webview_window("main") {
                window.with_webview(|view| {
                    unsafe extern "C" { fn cuberoot_install_tools_search(view: *mut std::ffi::c_void, guest_tour: *const std::ffi::c_char); }
                    unsafe extern "C" { fn cuberoot_install_home_toolbar(view: *mut std::ffi::c_void, script: *const std::ffi::c_char, icons: *const u8, length: usize); }
                    let home_toolbar = concat!(include_str!("../../../../packages/app-ui/apple/home-toolbar.js"), "\0");
                    let icons = include_bytes!("../../../../packages/app-ui/src/artwork/home-toolbar-icons.json");
                    unsafe { cuberoot_install_home_toolbar(view.inner(), home_toolbar.as_ptr().cast(), icons.as_ptr(), icons.len()); }
                    let script = concat!(include_str!("../../../../packages/app-ui/src/guest-tour.js"), "\0");
                    unsafe { cuberoot_install_tools_search(view.inner(), script.as_ptr().cast()); }
                })?;
            }
            Ok(())
        })
        .on_menu_event(|app, event| {
            if let Some(command) = event.id().as_ref().strip_prefix("nav-") {
                let _ = app.emit_to("main", "desktop-navigation", command);
            }
        })
        .on_window_event(|_, event| {
            if matches!(event, tauri::WindowEvent::Destroyed) {
                let _ = screen_awake::apply(false);
                browser_ble_bridge::shutdown();
            }
        })
        .invoke_handler(tauri::generate_handler![inbox_push::desktop_push, inbox_push::pending_push_open, copy_text, navigation_menu::configure_navigation_menu, primary_navigation::render_primary_navigation, desktop_distribution, open_auth_session, open_web_link, screen_awake::set_keep_awake, native_print::print_document, file_export::export_file, secure_get, secure_set, secure_remove, ble_transport::ble_initialize, ble_transport::ble_start_scan, ble_transport::ble_stop_scan, ble_transport::ble_connect, ble_transport::ble_disconnect, ble_transport::ble_services, ble_transport::ble_mtu, ble_transport::ble_read, ble_transport::ble_write, ble_transport::ble_subscribe, ble_transport::ble_unsubscribe, ble_address::ble_device_mac, browser_ble_bridge::ble_bridge_status, browser_ble_bridge::ble_bridge_trust_safari_cert, browser_ble_bridge::ble_bridge_revoke_safari_cert, apple_membership::apple_store, apple_membership::apple_membership, apple_membership::apple_membership_mode])
        .run(context)
        .expect("error while running CubeRoot");
}
