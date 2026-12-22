#[cfg(all(target_os = "macos", feature = "mac-app-store"))]
mod native {
    use std::ffi::{c_char, c_void, CStr, CString};
    use tokio::sync::oneshot;

    type Credential = Result<serde_json::Value, String>;
    type Callback = extern "C" fn(*mut c_void, *const c_char, *const c_char, i32);

    unsafe extern "C" {
        fn cuberoot_apple_login(nonce: *const c_char, context: *mut c_void, callback: Callback);
    }

    extern "C" fn complete(
        context: *mut c_void,
        token: *const c_char,
        code: *const c_char,
        cancelled: i32,
    ) {
        // The Objective-C delegate consumes the context exactly once, on the main queue.
        let sender = unsafe { Box::from_raw(context.cast::<oneshot::Sender<Credential>>()) };
        let result = if cancelled != 0 {
            Ok(serde_json::json!({"cancelled": true}))
        } else if token.is_null() || code.is_null() {
            Err("UNAVAILABLE".into())
        } else {
            let token = unsafe { CStr::from_ptr(token) }
                .to_str()
                .unwrap_or_default();
            let code = unsafe { CStr::from_ptr(code) }.to_str().unwrap_or_default();
            if token.is_empty() || code.is_empty() {
                Err("UNAVAILABLE".into())
            } else {
                Ok(serde_json::json!({"identityToken": token, "authorizationCode": code}))
            }
        };
        let _ = sender.send(result);
    }

    pub async fn login(window: tauri::WebviewWindow, nonce: String) -> Credential {
        if window.label() != "main"
            || nonce.len() != 64
            || !nonce.bytes().all(|b| b.is_ascii_hexdigit())
        {
            return Err("Invalid login request".into());
        }
        let nonce = CString::new(nonce).map_err(|_| "Invalid nonce")?;
        let (sender, receiver) = oneshot::channel::<Credential>();
        window
            .run_on_main_thread(move || unsafe {
                cuberoot_apple_login(
                    nonce.as_ptr(),
                    Box::into_raw(Box::new(sender)).cast(),
                    complete,
                )
            })
            .map_err(|_| "UNAVAILABLE")?;
        receiver.await.map_err(|_| "UNAVAILABLE")?
    }
}

#[tauri::command]
pub async fn sign_in_with_apple(
    window: tauri::WebviewWindow,
    nonce: String,
) -> Result<serde_json::Value, String> {
    #[cfg(all(target_os = "macos", feature = "mac-app-store"))]
    {
        native::login(window, nonce).await
    }
    #[cfg(not(all(target_os = "macos", feature = "mac-app-store")))]
    {
        let _ = (window, nonce);
        Err("UNAVAILABLE".into())
    }
}
