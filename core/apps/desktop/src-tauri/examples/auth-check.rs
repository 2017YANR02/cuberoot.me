// A separate test process. Only the real desktop session commands are registered.
// Neither the production WebView nor the user's credential service is opened.
#[cfg(target_os = "macos")]
#[path = "../src/secure_storage.rs"]
mod secure_storage;

#[cfg(target_os = "macos")]
static SERVICE: std::sync::LazyLock<String> = std::sync::LazyLock::new(|| {
    format!("me.cuberoot.test.auth.{}", std::process::id())
});

#[cfg(target_os = "macos")]
fn main() {
    use tauri::{WebviewUrl, WebviewWindowBuilder};

    let mut line = String::new();
    std::io::stdin().read_line(&mut line).unwrap();
    let url = tauri::Url::parse(line.trim()).unwrap();
    assert_eq!(url.scheme(), "http");
    assert_eq!(url.host_str(), Some("127.0.0.1"));
    assert!(url.port().is_some() && url.fragment().is_some());

    let mut context = tauri::generate_context!();
    let config = context.config_mut();
    config.identifier = "me.cuberoot.test.auth".into();
    config.app.windows.clear();
    config.build.dev_url = Some(tauri::Url::parse(&url.origin().ascii_serialization()).unwrap());
    let app = tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            secure_storage::secure_get,
            secure_storage::secure_set,
            secure_storage::secure_remove
        ])
        .setup(move |app| {
            WebviewWindowBuilder::new(app, "auth-check", WebviewUrl::External(url))
                .title("CubeRoot Auth Test")
                .incognito(true)
                .inner_size(480.0, 720.0)
                .build()?;
            let handle = app.handle().clone();
            std::thread::spawn(move || {
                // EOF also closes the test if its parent exits unexpectedly.
                let _ = std::io::stdin().read_line(&mut String::new());
                handle.exit(0);
            });
            Ok(())
        })
        .build(context)
        .expect("build auth test window");

    app.run(|_, event| {
        if let tauri::RunEvent::Exit = event {
            for key in ["session", "pending_auth"] {
                secure_storage::secure_remove(key.into()).expect("remove test entry");
            }
        }
    });
}

#[cfg(not(target_os = "macos"))]
fn main() {
    panic!("Requires macOS");
}
