#[tauri::command]
pub async fn render_primary_navigation(
    window: tauri::WebviewWindow,
    state: Option<serde_json::Value>,
) -> Result<bool, String> {
    #[cfg(target_os = "macos")]
    {
        use std::ffi::{c_char, c_void, CString};

        unsafe extern "C" {
            fn cuberoot_render_primary_navigation(view: *mut c_void, state: *const c_char,
                timer_svg: *const u8, timer_svg_len: usize, tools_svg: *const u8, tools_svg_len: usize,
                chat_png: *const u8, chat_png_len: usize,
                competition_svg: *const u8, competition_svg_len: usize) -> bool;
        }

        let json = CString::new(state.unwrap_or(serde_json::Value::Null).to_string())
            .map_err(|error| error.to_string())?;
        let (send, mut receive) = tauri::async_runtime::channel(1);
        window
            .with_webview(move |view| {
                const TIMER_ICON: &[u8] = include_bytes!("../../../../packages/app-ui/src/timer-navigation.svg");
                const CHAT_ICON: &[u8] = include_bytes!("../../../../packages/app-ui/src/chat-navigation.png");
                const COMPETITION_ICON: &[u8] = include_bytes!("../../../../packages/app-ui/src/competition-navigation.svg");
                const TOOLS_ICON: &[u8] = include_bytes!("../../../../packages/shared/src/timer/tools-navigation.svg");
                let rendered = unsafe {
                    cuberoot_render_primary_navigation(view.inner(), json.as_ptr(), TIMER_ICON.as_ptr(), TIMER_ICON.len(),
                        TOOLS_ICON.as_ptr(), TOOLS_ICON.len(), CHAT_ICON.as_ptr(), CHAT_ICON.len(),
                        COMPETITION_ICON.as_ptr(), COMPETITION_ICON.len())
                };
                let _ = send.try_send(rendered);
            })
            .map_err(|error| error.to_string())?;
        Ok(receive.recv().await.unwrap_or(false))
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (window, state);
        Ok(false)
    }
}
