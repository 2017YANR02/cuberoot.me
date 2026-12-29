// WebView2 keeps the embedded site's font cache separate from the Tauri shell.
// Match Next's name.hash.woff2 to the existing Vite name-hash.woff2 asset.
use std::collections::HashMap;
use webview2_com::{
    take_pwstr, Microsoft::Web::WebView2::Win32::*, WebResourceRequestedEventHandler,
};
use windows::{
    core::{w, Interface, PWSTR},
    Win32::UI::Shell::SHCreateMemStream,
};

fn site_font(uri: &str) -> Option<&str> {
    let path = uri.strip_prefix("https://cuberoot.me/")?;
    let file = path
        .strip_prefix("_origin/")
        .unwrap_or(path)
        .strip_prefix("_next/static/media/")?;
    let (name, hash) = file
        .split('?')
        .next()?
        .strip_suffix(".woff2")?
        .rsplit_once('.')?;
    (hash.len() >= 8 && hash.bytes().all(|b| b.is_ascii_hexdigit())).then_some(name)
}

pub fn install(window: &tauri::WebviewWindow, assets: tauri::AssetResolver<tauri::Wry>) {
    let fonts: HashMap<_, _> = assets
        .iter()
        .filter_map(|(path, _)| {
            let stem = path.strip_prefix("/assets/")?.strip_suffix(".woff2")?;
            let (name, _) = stem.rsplit_once('-')?;
            Some((name.to_owned(), path.into_owned()))
        })
        .collect();
    if fonts.is_empty() {
        return;
    }

    // Older runtimes without iframe request filters keep the normal network path.
    let _ = window.with_webview(move |view| unsafe {
        let Ok(web) = view.controller().CoreWebView2() else { return };
        let Ok(filters) = web.cast::<ICoreWebView2_22>() else { return };
        let env = view.environment();
        let handler = WebResourceRequestedEventHandler::create(Box::new(move |_, args| {
            let Some(args) = args else { return Ok(()) };
            let mut context = COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL;
            args.ResourceContext(&mut context)?;
            if context != COREWEBVIEW2_WEB_RESOURCE_CONTEXT_FONT { return Ok(()) }
            let mut uri = PWSTR::null();
            args.Request()?.Uri(&mut uri)?;
            let uri = take_pwstr(uri);
            let Some(path) = site_font(&uri).and_then(|name| fonts.get(name)) else { return Ok(()) };
            let Some(font) = assets.get_for_scheme(path.clone(), true) else { return Ok(()) };
            if !font.bytes.starts_with(b"wOF2") { return Ok(()) }
            let Some(stream) = SHCreateMemStream(Some(&font.bytes)) else { return Ok(()) };
            let response = env.CreateWebResourceResponse(&stream, 200, w!("OK"),
                w!("Content-Type: font/woff2\r\nCache-Control: no-store\r\nX-CubeRoot-Font: bundled\r\n"))?;
            args.SetResponse(&response)
        }));
        let mut token = 0;
        if web.add_WebResourceRequested(&handler, &mut token).is_ok() {
            let _ = filters.AddWebResourceRequestedFilterWithRequestSourceKinds(
                w!("https://cuberoot.me/*_next/static/media/*.woff2*"),
                COREWEBVIEW2_WEB_RESOURCE_CONTEXT_FONT,
                COREWEBVIEW2_WEB_RESOURCE_REQUEST_SOURCE_KINDS_DOCUMENT,
            );
        }
    });
}
