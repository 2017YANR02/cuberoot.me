#[cfg(target_os = "windows")]
fn parse_hex_rgb(hex: &str, dark: bool) -> (u8, u8, u8) {
    if hex.len() == 7 && hex.starts_with('#') {
        if let (Ok(r), Ok(g), Ok(b)) = (
            u8::from_str_radix(&hex[1..3], 16),
            u8::from_str_radix(&hex[3..5], 16),
            u8::from_str_radix(&hex[5..7], 16),
        ) {
            return (r, g, b);
        }
    }
    if dark { (0x17, 0x17, 0x17) } else { (0xfa, 0xfa, 0xfa) }
}

#[cfg(target_os = "windows")]
#[link(name = "dwmapi")]
extern "system" {
    fn DwmSetWindowAttribute(
        hwnd: *mut std::ffi::c_void,
        dw_attribute: u32,
        pv_attribute: *const std::ffi::c_void,
        cb_attribute: u32,
    ) -> i32;
}

pub fn setup(window: &tauri::WebviewWindow) {
    #[cfg(target_os = "macos")]
    {
        use std::ffi::c_void;
        unsafe extern "C" {
            fn cuberoot_install_window_appearance(ns_window: *mut c_void, wk_webview: *mut c_void);
        }
        if let Ok(ns_window) = window.ns_window() {
            let ns_window_addr = ns_window as usize;
            let _ = window.with_webview(move |view| {
                unsafe {
                    cuberoot_install_window_appearance(ns_window_addr as *mut c_void, view.inner());
                }
            });
        }
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = window;
    }
}

#[tauri::command]
pub fn apply_window_appearance(
    window: tauri::WebviewWindow,
    dark: bool,
    background: String,
) -> Result<(), String> {
    if window.label() != "main" {
        return Err("Invalid window".into());
    }
    #[cfg(target_os = "macos")]
    {
        use std::ffi::{c_char, c_void, CString};
        unsafe extern "C" {
            fn cuberoot_apply_window_appearance(
                ns_window: *mut c_void,
                wk_webview: *mut c_void,
                dark: bool,
                hex_bg: *const c_char,
            );
        }
        let ns_window_addr = window.ns_window().map_err(|e| e.to_string())? as usize;
        let hex = CString::new(background).unwrap_or_else(|_| CString::new("").unwrap());
        window
            .with_webview(move |view| {
                unsafe {
                    cuberoot_apply_window_appearance(
                        ns_window_addr as *mut c_void,
                        view.inner(),
                        dark,
                        hex.as_ptr(),
                    );
                }
            })
            .map_err(|e| e.to_string())?;
        return Ok(());
    }
    #[cfg(target_os = "windows")]
    {
        let (r, g, b) = parse_hex_rgb(&background, dark);
        let _ = window.set_background_color(Some(tauri::window::Color(r, g, b, 255)));
        if let Ok(hwnd) = window.hwnd() {
            let hwnd_ptr = hwnd.0 as *mut std::ffi::c_void;
            let dark_value: i32 = if dark { 1 } else { 0 };
            let caption_color: u32 = ((b as u32) << 16) | ((g as u32) << 8) | (r as u32);
            let text_color: u32 = if dark { 0x00fa_fafa } else { 0x0017_1717 };
            unsafe {
                const DWMWA_USE_IMMERSIVE_DARK_MODE: u32 = 20;
                const DWMWA_USE_IMMERSIVE_DARK_MODE_LEGACY: u32 = 19;
                const DWMWA_CAPTION_COLOR: u32 = 35;
                const DWMWA_TEXT_COLOR: u32 = 36;
                let hr = DwmSetWindowAttribute(
                    hwnd_ptr,
                    DWMWA_USE_IMMERSIVE_DARK_MODE,
                    (&dark_value as *const i32).cast(),
                    std::mem::size_of::<i32>() as u32,
                );
                if hr < 0 {
                    let _ = DwmSetWindowAttribute(
                        hwnd_ptr,
                        DWMWA_USE_IMMERSIVE_DARK_MODE_LEGACY,
                        (&dark_value as *const i32).cast(),
                        std::mem::size_of::<i32>() as u32,
                    );
                }
                let _ = DwmSetWindowAttribute(
                    hwnd_ptr,
                    DWMWA_CAPTION_COLOR,
                    (&caption_color as *const u32).cast(),
                    std::mem::size_of::<u32>() as u32,
                );
                let _ = DwmSetWindowAttribute(
                    hwnd_ptr,
                    DWMWA_TEXT_COLOR,
                    (&text_color as *const u32).cast(),
                    std::mem::size_of::<u32>() as u32,
                );
            }
        }
        return Ok(());
    }
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    {
        let _ = (dark, background);
        Ok(())
    }
}
