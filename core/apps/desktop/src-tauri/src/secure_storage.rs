use super::SERVICE;
// Also compile the WinCred adapter in host tests so module moves fail on macOS too.
#[cfg(any(target_os = "windows", test))]
#[cfg_attr(not(target_os = "windows"), allow(dead_code))]
#[path = "windows_credentials.rs"]
mod windows_credentials;
use keyring::Entry;
#[cfg(not(target_os = "windows"))]
use keyring::Error as KeyringError;

fn entry(key: &str) -> Result<Entry, String> {
    if !matches!(key, "session" | "pending_auth" | "net_battle_session" | "record_push_device") {
        return Err("unsupported secure-storage key".into());
    }
    Entry::new(SERVICE.as_ref(), key).map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn secure_get(key: String) -> Result<Option<String>, String> {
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
pub(crate) fn secure_set(key: String, value: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    return windows_credentials::write(&key, &value);
    #[cfg(not(target_os = "windows"))]
    entry(&key)?.set_password(&value).map_err(|error| error.to_string())
}

#[tauri::command]
pub(crate) fn secure_remove(key: String) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    return windows_credentials::remove(&key);
    #[cfg(not(target_os = "windows"))]
    match entry(&key)?.delete_credential() {
        Ok(()) | Err(KeyringError::NoEntry) => Ok(()),
        Err(error) => Err(error.to_string()),
    }
}
