// WinCred limits each credential blob to 2560 bytes (1280 UTF-16 units for
// passwords). Keep old, small entries readable, and commit larger values by
// switching the root pointer only after the entire inactive bank is written.
use keyring::{Entry, Error};
use std::fs::{File, OpenOptions};

const CHUNK: usize = 2560;
const MAX_CHUNKS: usize = 32;
const PREFIX: &str = "cuberoot:chunks:v1:";

fn lock() -> Result<File, String> {
    // Store and direct installations use the same Credential Manager service.
    let file = OpenOptions::new()
        .create(true)
        .write(true)
        .truncate(false)
        .open(std::env::temp_dir().join("me.cuberoot.app.credentials.lock"))
        .map_err(|e| e.to_string())?;
    file.lock().map_err(|e| e.to_string())?;
    Ok(file)
}

fn root_value(root: &Entry) -> Result<Option<String>, String> {
    match root.get_password() {
        Ok(value) => Ok(Some(value)),
        Err(Error::NoEntry) => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

fn manifest(value: &str) -> Result<Option<(usize, usize)>, String> {
    let Some(meta) = value.strip_prefix(PREFIX) else {
        return Ok(None);
    };
    let (bank, count) = meta.split_once(':').ok_or("Invalid credential manifest")?;
    let bank: usize = bank.parse().map_err(|_| "Invalid credential bank")?;
    let count: usize = count.parse().map_err(|_| "Invalid credential length")?;
    if bank > 1 || !(1..=MAX_CHUNKS).contains(&count) {
        return Err("Invalid credential manifest".into());
    }
    Ok(Some((bank, count)))
}

fn part(key: &str, bank: usize, index: usize) -> Result<Entry, String> {
    Entry::new(super::SERVICE, &format!("{key}.chunk.{bank}.{index}")).map_err(|e| e.to_string())
}

fn delete(entry: Entry) -> Result<(), String> {
    match entry.delete_credential() {
        Ok(()) | Err(Error::NoEntry) => Ok(()),
        Err(e) => Err(e.to_string()),
    }
}

pub fn read(key: &str) -> Result<Option<String>, String> {
    let _guard = lock()?;
    let Some(value) = root_value(&super::entry(key)?)? else {
        return Ok(None);
    };
    let Some((bank, count)) = manifest(&value)? else {
        return Ok(Some(value));
    };
    let mut bytes = Vec::new();
    for index in 0..count {
        bytes.extend(
            part(key, bank, index)?
                .get_secret()
                .map_err(|e| e.to_string())?,
        );
    }
    String::from_utf8(bytes)
        .map(Some)
        .map_err(|_| "Invalid credential encoding".into())
}

pub fn write(key: &str, value: &str) -> Result<(), String> {
    let _guard = lock()?;
    let root = super::entry(key)?;
    let previous = root_value(&root)?;
    let old = manifest(previous.as_deref().unwrap_or(""))?;
    if value.encode_utf16().count() <= CHUNK / 2 && !value.starts_with(PREFIX) {
        root.set_password(value).map_err(|e| e.to_string())?;
    } else {
        let bank = old.map_or(0, |(active, _)| 1 - active);
        let chunks = value.as_bytes().chunks(CHUNK);
        let count = chunks.len();
        if count > MAX_CHUNKS {
            return Err("Credential too large".into());
        }
        for (index, bytes) in chunks.enumerate() {
            part(key, bank, index)?
                .set_secret(bytes)
                .map_err(|e| e.to_string())?;
        }
        root.set_password(&format!("{PREFIX}{bank}:{count}"))
            .map_err(|e| e.to_string())?;
    }
    if let Some((bank, count)) = old {
        // The new value is already committed. Logout also sweeps leftovers
        // from a stopped writer or a temporarily unavailable credential store.
        for index in 0..count {
            if let Ok(entry) = part(key, bank, index) {
                let _ = delete(entry);
            }
        }
    }
    Ok(())
}

pub fn remove(key: &str) -> Result<(), String> {
    let _guard = lock()?;
    delete(super::entry(key)?)?;
    for bank in 0..2 {
        for index in 0..MAX_CHUNKS {
            delete(part(key, bank, index)?)?;
        }
    }
    Ok(())
}
