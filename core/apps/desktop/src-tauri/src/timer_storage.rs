use rusqlite::{Connection, OptionalExtension, TransactionBehavior};
use tauri::Manager;

#[derive(serde::Deserialize)]
pub struct Patch {
    expected: String,
    revision: String,
    put: Vec<(String, String)>,
    remove: Vec<String>,
}

fn records(db: &mut Connection, patch: Option<Patch>) -> rusqlite::Result<Vec<(String, String)>> {
    db.execute_batch("CREATE TABLE IF NOT EXISTS timer(k TEXT PRIMARY KEY, v TEXT NOT NULL)")?;
    if let Some(patch) = patch {
        let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let revision: Option<String> = tx
            .query_row("SELECT v FROM timer WHERE k='revision'", [], |r| r.get(0))
            .optional()?;
        if revision.unwrap_or_default() != patch.expected {
            return Err(rusqlite::Error::QueryReturnedNoRows);
        }
        {
            let mut delete = tx.prepare("DELETE FROM timer WHERE k=?")?;
            for key in patch.remove {
                delete.execute([key])?;
            }
            let mut save = tx.prepare("INSERT OR REPLACE INTO timer(k,v) VALUES(?,?)")?;
            for (k, v) in patch.put {
                save.execute([k, v])?;
            }
            save.execute(["revision", &patch.revision])?;
        }
        tx.commit()?;
        return Ok(vec![]);
    }
    let mut query = db.prepare("SELECT k,v FROM timer")?;
    let rows = query.query_map([], |r| Ok((r.get(0)?, r.get(1)?)))?;
    rows.collect()
}

#[tauri::command]
pub async fn timer_storage(
    window: tauri::WebviewWindow,
    patch: Option<Patch>,
) -> Result<Vec<(String, String)>, String> {
    if window.label() != "main" {
        return Err("Invalid window".into());
    }
    let dir = window
        .path()
        .app_local_data_dir()
        .map_err(|e| e.to_string())?;
    tauri::async_runtime::spawn_blocking(move || {
        std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
        let mut db = Connection::open(dir.join("timer.sqlite")).map_err(|e| e.to_string())?;
        records(&mut db, patch).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| e.to_string())?
}
