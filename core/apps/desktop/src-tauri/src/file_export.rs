use tauri_plugin_dialog::DialogExt;

#[tauri::command]
pub async fn export_file(app: tauri::AppHandle, text: String, filename: String) -> Result<bool, String> {
    save(app, text.into_bytes(), filename).await
}

fn split_download(body: &[u8]) -> Result<(&str, &[u8]), String> {
    let end = body.iter().take(1025).position(|&b| b == 0).ok_or("Missing filename")?;
    let filename = std::str::from_utf8(&body[..end]).map_err(|_| "Invalid filename")?;
    let bytes = &body[end + 1..];
    if bytes.len() > 32 * 1024 * 1024 {
        return Err("Download too large".into());
    }
    Ok((filename, bytes))
}

#[tauri::command]
pub async fn export_blob(app: tauri::AppHandle, request: tauri::ipc::Request<'_>) -> Result<bool, String> {
    let tauri::ipc::InvokeBody::Raw(body) = request.body() else {
        return Err("Expected binary download".into());
    };
    let (filename, bytes) = split_download(body)?;
    save(app, bytes.to_vec(), filename.to_owned()).await
}

async fn save(app: tauri::AppHandle, bytes: Vec<u8>, filename: String) -> Result<bool, String> {
    if filename.is_empty() || filename == "." || filename == ".." || filename.contains(['/', '\\', '\0']) {
        return Err("Invalid filename".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        let Some(file) = app.dialog().file().set_file_name(&filename).blocking_save_file() else { return Ok(false); };
        let path = file.into_path().map_err(|error| error.to_string())?;
        std::fs::write(path, bytes).map_err(|error| error.to_string())?;
        Ok(true)
    }).await.map_err(|error| error.to_string())?
}

#[test]
fn binary_download_preserves_utf8_filename_and_arbitrary_bytes() {
    let name = "比赛日程.ics";
    let bytes = [0, 255, 13, 10];
    let body = [name.as_bytes(), &[0], &bytes].concat();
    assert_eq!(split_download(&body).unwrap(), (name, &bytes[..]));
    assert!(split_download(b"missing delimiter").is_err());
    assert!(split_download(&[255, 0, 0]).is_err());
}
