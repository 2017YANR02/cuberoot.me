use std::{
    collections::{HashMap, HashSet},
    future::Future,
    io::{self, Write},
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, Mutex as SyncMutex,
    },
    time::{Duration, Instant},
};

use btleplug::{
    api::{
        Central, CentralEvent, CentralState, CharPropFlags, Characteristic, Manager as _,
        Peripheral as _, ScanFilter, WriteType,
    },
    platform::{Adapter, Manager, Peripheral},
};
use futures_util::{
    future::{select, Either},
    StreamExt,
};
use serde_json::{json, Value};
use tokio::{
    io::{AsyncBufReadExt, BufReader},
    sync::{oneshot, Mutex, OnceCell},
    task::JoinHandle,
    time::timeout,
};
use uuid::Uuid;

const GATT_TIMEOUT: Duration = Duration::from_secs(12);

static STDOUT_LOCK: SyncMutex<()> = SyncMutex::new(());

fn emit(payload: Value) {
    let Ok(line) = serde_json::to_string(&payload) else {
        return;
    };
    let _guard = STDOUT_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    let mut out = io::stdout().lock();
    let _ = writeln!(out, "{line}");
    let _ = out.flush();
}

fn reply_ok(id: i64, value: Option<Value>) {
    match value {
        Some(v) => emit(json!({ "id": id, "ok": true, "value": v })),
        None => emit(json!({ "id": id, "ok": true })),
    }
}

fn reply_err(id: i64, error: impl Into<String>) {
    emit(json!({ "id": id, "ok": false, "error": error.into() }));
}

fn state_name(state: CentralState) -> &'static str {
    match state {
        CentralState::PoweredOn => "poweredOn",
        CentralState::PoweredOff => "poweredOff",
        CentralState::Unknown => "unknown",
    }
}

#[cfg(not(target_vendor = "apple"))]
fn valid_mac(raw: &str) -> Option<String> {
    let lower = raw.trim().to_lowercase();
    if lower.len() != 17 || lower == "00:00:00:00:00:00" || lower == "ff:ff:ff:ff:ff:ff" {
        return None;
    }
    let valid = lower.split(':').count() == 6
        && lower
            .split(':')
            .all(|part| part.len() == 2 && part.bytes().all(|b| b.is_ascii_hexdigit()));
    valid.then_some(lower)
}

async fn bounded<T>(operation: impl Future<Output = btleplug::Result<T>>) -> Result<T, String> {
    timeout(GATT_TIMEOUT, operation)
        .await
        .map_err(|_| "Bluetooth operation timed out".to_owned())?
        .map_err(|error| error.to_string())
}

struct DiscoveredMeta {
    name: String,
    rssi: Option<i16>,
    mac_address: Option<String>,
    manufacturer_data: HashMap<u16, Vec<u8>>,
    services: HashSet<String>,
    last_emit: Option<Instant>,
}

struct ActiveScan {
    stop_tx: Option<oneshot::Sender<()>>,
    task: JoinHandle<()>,
}

struct ActiveConnection {
    peripheral: Peripheral,
    operations: Mutex<()>,
    closed: AtomicBool,
    task: Mutex<Option<JoinHandle<()>>>,
}

impl ActiveConnection {
    fn characteristic(&self, service: &str, characteristic: &str) -> Result<Characteristic, String> {
        let service = Uuid::parse_str(service).map_err(|error| error.to_string())?;
        let characteristic = Uuid::parse_str(characteristic).map_err(|error| error.to_string())?;
        self.peripheral
            .characteristics()
            .into_iter()
            .find(|item| item.service_uuid == service && item.uuid == characteristic)
            .ok_or_else(|| "Bluetooth characteristic unavailable".to_owned())
    }
}

#[derive(Default)]
struct BleState {
    adapter: OnceCell<Adapter>,
    scan: Mutex<Option<ActiveScan>>,
    devices: Mutex<HashMap<String, Peripheral>>,
    connections: Mutex<HashMap<String, Arc<ActiveConnection>>>,
}

impl BleState {
    async fn adapter(&self) -> Result<&Adapter, String> {
        self.adapter
            .get_or_try_init(|| async {
                let manager = bounded(Manager::new()).await?;
                bounded(manager.adapters())
                    .await?
                    .into_iter()
                    .next()
                    .ok_or_else(|| "Bluetooth adapter unavailable".to_owned())
            })
            .await
    }

    async fn stop_scan(&self) -> Result<(), String> {
        let active = self.scan.lock().await.take();
        if let Some(mut scan) = active {
            if let Some(tx) = scan.stop_tx.take() {
                let _ = tx.send(());
            }
            let _ = scan.task.await;
            if let Ok(adapter) = self.adapter().await {
                let _ = bounded(adapter.stop_scan()).await;
            }
        }
        Ok(())
    }

    async fn disconnect_device(&self, device_id: &str) -> Result<(), String> {
        let conn = self.connections.lock().await.get(device_id).cloned();
        let Some(conn) = conn else {
            return Ok(());
        };
        conn.closed.store(true, Ordering::Release);
        let _gate = conn.operations.lock().await;
        if let Some(task) = conn.task.lock().await.take() {
            task.abort();
            let _ = task.await;
        }
        let result = bounded(conn.peripheral.disconnect()).await;
        let mut connections = self.connections.lock().await;
        if connections
            .get(device_id)
            .is_some_and(|current| Arc::ptr_eq(current, &conn))
        {
            connections.remove(device_id);
        }
        result
    }

    async fn shutdown(&self) {
        let _ = self.stop_scan().await;
        let ids: Vec<String> = self.connections.lock().await.keys().cloned().collect();
        for id in ids {
            let _ = self.disconnect_device(&id).await;
        }
    }
}

fn matches_filter(
    accept_all: bool,
    prefixes: &[String],
    services: &HashSet<String>,
    name: &str,
    advertised_services: &HashSet<String>,
) -> bool {
    if accept_all {
        return !name.trim().is_empty();
    }
    let normalized = name.trim().to_lowercase();
    if !normalized.is_empty() && prefixes.iter().any(|prefix| normalized.starts_with(prefix)) {
        return true;
    }
    if !services.is_empty() && !services.is_disjoint(advertised_services) {
        return true;
    }
    false
}

fn emit_device(device_id: &str, meta: &DiscoveredMeta) {
    let mfg: Vec<Value> = meta
        .manufacturer_data
        .iter()
        .map(|(cic, bytes)| json!([cic, bytes]))
        .collect();
    let services: Vec<&String> = meta.services.iter().collect();
    let mut obj = json!({
        "event": "device",
        "id": device_id,
        "name": meta.name,
        "manufacturerData": mfg,
        "services": services,
    });
    if let Some(rssi) = meta.rssi {
        obj["rssi"] = json!(rssi);
    }
    if let Some(mac) = &meta.mac_address {
        obj["macAddress"] = json!(mac);
    }
    emit(obj);
}

fn services_json(peripheral: &Peripheral) -> Vec<Value> {
    peripheral
        .services()
        .into_iter()
        .map(|service| {
            let chars: Vec<Value> = service
                .characteristics
                .into_iter()
                .map(|ch| {
                    let props = ch.properties;
                    json!({
                        "uuid": ch.uuid.to_string().to_lowercase(),
                        "properties": {
                            "read": props.contains(CharPropFlags::READ),
                            "write": props.contains(CharPropFlags::WRITE),
                            "writeWithoutResponse": props.contains(CharPropFlags::WRITE_WITHOUT_RESPONSE),
                            "notify": props.contains(CharPropFlags::NOTIFY),
                            "indicate": props.contains(CharPropFlags::INDICATE),
                        },
                    })
                })
                .collect();
            json!({
                "uuid": service.uuid.to_string().to_lowercase(),
                "characteristics": chars,
            })
        })
        .collect()
}

async fn handle_command(state: Arc<BleState>, msg: Value) {
    let Some(id) = msg.get("id").and_then(Value::as_i64) else {
        return;
    };
    let Some(op) = msg.get("op").and_then(Value::as_str) else {
        reply_err(id, "Missing op");
        return;
    };

    let result: Result<Option<Value>, String> = match op {
        "status" => async {
            let adapter = state.adapter().await?;
            let adapter_state = bounded(adapter.adapter_state()).await?;
            Ok(Some(json!({ "state": state_name(adapter_state) })))
        }
        .await,

        "scanStart" => async {
            let adapter = state.adapter().await?;
            let adapter_state = bounded(adapter.adapter_state()).await?;
            if !matches!(adapter_state, CentralState::PoweredOn) {
                return Err(format!("Bluetooth adapter is {}", state_name(adapter_state)));
            }
            state.stop_scan().await?;

            let accept_all = msg
                .get("acceptAllDevices")
                .and_then(Value::as_bool)
                .unwrap_or(false);
            let prefixes: Vec<String> = msg
                .get("namePrefixes")
                .and_then(Value::as_array)
                .map(|arr| {
                    arr.iter()
                        .filter_map(Value::as_str)
                        .map(|s| s.trim().to_lowercase())
                        .filter(|s| !s.is_empty())
                        .collect()
                })
                .unwrap_or_default();
            let services: HashSet<String> = msg
                .get("services")
                .and_then(Value::as_array)
                .map(|arr| {
                    arr.iter()
                        .filter_map(Value::as_str)
                        .map(|s| s.trim().to_lowercase())
                        .filter(|s| !s.is_empty())
                        .collect()
                })
                .unwrap_or_default();

            let mut events = bounded(adapter.events()).await?;
            bounded(adapter.start_scan(ScanFilter::default())).await?;

            let (stop_tx, mut stop_rx) = oneshot::channel::<()>();
            let state_clone = state.clone();
            let adapter_clone = adapter.clone();
            let task = tokio::spawn(async move {
                let mut seen: HashMap<String, DiscoveredMeta> = HashMap::new();
                loop {
                    let next_event = match select(events.next(), &mut stop_rx).await {
                        Either::Left((Some(ev), _)) => ev,
                        Either::Left((None, _)) | Either::Right(_) => break,
                    };
                    if let CentralEvent::StateUpdate(new_state) = next_event {
                        emit(json!({ "event": "state", "state": state_name(new_state) }));
                        continue;
                    }
                    let peripheral_id = match next_event {
                        CentralEvent::DeviceDiscovered(pid)
                        | CentralEvent::DeviceUpdated(pid)
                        | CentralEvent::ManufacturerDataAdvertisement { id: pid, .. }
                        | CentralEvent::ServiceDataAdvertisement { id: pid, .. }
                        | CentralEvent::ServicesAdvertisement { id: pid, .. }
                        | CentralEvent::RssiUpdate { id: pid, .. } => pid,
                        _ => continue,
                    };
                    let Ok(peripheral) = adapter_clone.peripheral(&peripheral_id).await else {
                        continue;
                    };
                    let Ok(Some(props)) = peripheral.properties().await else {
                        continue;
                    };

                    #[cfg(target_vendor = "apple")]
                    let device_id = peripheral_id.to_string();
                    #[cfg(not(target_vendor = "apple"))]
                    let device_id = {
                        let addr = peripheral.address().to_string().to_lowercase();
                        if valid_mac(&addr).is_some() {
                            addr
                        } else {
                            peripheral_id.to_string()
                        }
                    };

                    #[cfg(target_vendor = "apple")]
                    let mac_address: Option<String> = None;
                    #[cfg(not(target_vendor = "apple"))]
                    let mac_address = valid_mac(&peripheral.address().to_string());

                    let name = props
                        .local_name
                        .or(props.advertisement_name)
                        .map(|s| s.trim().to_owned())
                        .filter(|s| !s.is_empty())
                        .or_else(|| seen.get(&device_id).map(|m| m.name.clone()))
                        .unwrap_or_default();

                    let entry = seen.entry(device_id.clone()).or_insert_with(|| DiscoveredMeta {
                        name: name.clone(),
                        rssi: props.rssi,
                        mac_address: mac_address.clone(),
                        manufacturer_data: HashMap::new(),
                        services: HashSet::new(),
                        last_emit: None,
                    });

                    let mut changed = entry.last_emit.is_none();
                    if !name.is_empty() && entry.name != name {
                        entry.name = name;
                        changed = true;
                    }
                    if props.rssi.is_some() {
                        entry.rssi = props.rssi;
                    }
                    if entry.mac_address.is_none() && mac_address.is_some() {
                        entry.mac_address = mac_address;
                        changed = true;
                    }
                    for (cic, data) in props.manufacturer_data {
                        if entry.manufacturer_data.get(&cic) != Some(&data) {
                            entry.manufacturer_data.insert(cic, data);
                            changed = true;
                        }
                    }
                    for uuid in props.services {
                        if entry.services.insert(uuid.to_string().to_lowercase()) {
                            changed = true;
                        }
                    }

                    state_clone
                        .devices
                        .lock()
                        .await
                        .insert(device_id.clone(), peripheral);

                    let now = Instant::now();
                    let throttle_elapsed = entry
                        .last_emit
                        .is_none_or(|last| now.duration_since(last) >= Duration::from_millis(800));
                    if (changed || throttle_elapsed)
                        && matches_filter(
                            accept_all,
                            &prefixes,
                            &services,
                            &entry.name,
                            &entry.services,
                        )
                    {
                        entry.last_emit = Some(now);
                        emit_device(&device_id, entry);
                    }
                }
            });

            *state.scan.lock().await = Some(ActiveScan {
                stop_tx: Some(stop_tx),
                task,
            });
            Ok(Some(json!({ "scanning": true })))
        }
        .await,

        "scanStop" => async {
            state.stop_scan().await?;
            Ok(Some(json!({ "scanning": false })))
        }
        .await,

        "connect" => async {
            let device_id = msg
                .get("deviceId")
                .and_then(Value::as_str)
                .ok_or_else(|| "Missing deviceId".to_owned())?
                .to_owned();
            let adapter = state.adapter().await?;
            let adapter_state = bounded(adapter.adapter_state()).await?;
            if !matches!(adapter_state, CentralState::PoweredOn) {
                return Err(format!("Bluetooth adapter is {}", state_name(adapter_state)));
            }
            state.stop_scan().await?;
            let _ = state.disconnect_device(&device_id).await;

            let peripheral = state
                .devices
                .lock()
                .await
                .get(&device_id)
                .cloned()
                .ok_or_else(|| "Bluetooth device not found".to_owned())?;

            let conn = Arc::new(ActiveConnection {
                peripheral: peripheral.clone(),
                operations: Mutex::new(()),
                closed: AtomicBool::new(false),
                task: Mutex::new(None),
            });
            let _gate = conn.operations.lock().await;
            state
                .connections
                .lock()
                .await
                .insert(device_id.clone(), conn.clone());

            let connect_result: Result<Value, String> = async {
                let mut events = bounded(adapter.events()).await?;
                bounded(peripheral.connect()).await?;
                bounded(peripheral.discover_services()).await?;
                let mut notifications = bounded(peripheral.notifications()).await?;

                let peripheral_id = peripheral.id();
                let owner = conn.clone();
                let state_for_task = state.clone();
                let device_id_for_task = device_id.clone();
                *conn.task.lock().await = Some(tokio::spawn(async move {
                    loop {
                        match select(events.next(), notifications.next()).await {
                            Either::Left((Some(CentralEvent::DeviceDisconnected(dev)), _))
                                if dev == peripheral_id =>
                            {
                                break;
                            }
                            Either::Left((
                                Some(CentralEvent::StateUpdate(CentralState::PoweredOff)),
                                _,
                            )) => {
                                break;
                            }
                            Either::Left((Some(_), _)) => {}
                            Either::Left((None, _)) | Either::Right((None, _)) => break,
                            Either::Right((Some(value), _)) => {
                                if owner.closed.load(Ordering::Acquire) {
                                    break;
                                }
                                emit(json!({
                                    "event": "value",
                                    "deviceId": device_id_for_task,
                                    "service": value.service_uuid.to_string().to_lowercase(),
                                    "characteristic": value.uuid.to_string().to_lowercase(),
                                    "bytes": value.value,
                                }));
                            }
                        }
                    }
                    let mut connections = state_for_task.connections.lock().await;
                    if connections
                        .get(&device_id_for_task)
                        .is_some_and(|current| Arc::ptr_eq(current, &owner))
                    {
                        connections.remove(&device_id_for_task);
                    }
                    drop(connections);
                    if !owner.closed.load(Ordering::Acquire) {
                        emit(json!({
                            "event": "disconnected",
                            "deviceId": device_id_for_task,
                        }));
                    }
                }));

                #[allow(unused_mut)]
                let mut payload = json!({ "services": services_json(&peripheral) });
                #[cfg(not(target_vendor = "apple"))]
                if let Some(mac) = valid_mac(&peripheral.address().to_string()) {
                    payload["macAddress"] = json!(mac);
                }
                Ok(payload)
            }
            .await;

            if connect_result.is_err() {
                conn.closed.store(true, Ordering::Release);
                let _ = bounded(peripheral.disconnect()).await;
                let mut connections = state.connections.lock().await;
                if connections
                    .get(&device_id)
                    .is_some_and(|current| Arc::ptr_eq(current, &conn))
                {
                    connections.remove(&device_id);
                }
            }
            connect_result.map(Some)
        }
        .await,

        "disconnect" => async {
            let device_id = msg
                .get("deviceId")
                .and_then(Value::as_str)
                .ok_or_else(|| "Missing deviceId".to_owned())?;
            state.disconnect_device(device_id).await?;
            Ok(None)
        }
        .await,

        "read" => async {
            let device_id = msg
                .get("deviceId")
                .and_then(Value::as_str)
                .ok_or_else(|| "Invalid read arguments".to_owned())?;
            let service = msg
                .get("service")
                .and_then(Value::as_str)
                .ok_or_else(|| "Invalid read arguments".to_owned())?;
            let characteristic = msg
                .get("characteristic")
                .and_then(Value::as_str)
                .ok_or_else(|| "Invalid read arguments".to_owned())?;
            let conn = state
                .connections
                .lock()
                .await
                .get(device_id)
                .cloned()
                .ok_or_else(|| "Bluetooth device not connected".to_owned())?;
            let _gate = conn.operations.lock().await;
            if conn.closed.load(Ordering::Acquire) {
                return Err("Bluetooth connection closed".to_owned());
            }
            let ch = conn.characteristic(service, characteristic)?;
            let bytes = bounded(conn.peripheral.read(&ch)).await?;
            Ok(Some(json!(bytes)))
        }
        .await,

        "write" => async {
            let device_id = msg
                .get("deviceId")
                .and_then(Value::as_str)
                .ok_or_else(|| "Invalid write arguments".to_owned())?;
            let service = msg
                .get("service")
                .and_then(Value::as_str)
                .ok_or_else(|| "Invalid write arguments".to_owned())?;
            let characteristic = msg
                .get("characteristic")
                .and_then(Value::as_str)
                .ok_or_else(|| "Invalid write arguments".to_owned())?;
            let bytes: Vec<u8> = msg
                .get("bytes")
                .and_then(Value::as_array)
                .ok_or_else(|| "Invalid write arguments".to_owned())?
                .iter()
                .map(|v| v.as_u64().unwrap_or(0).min(255) as u8)
                .collect();
            let conn = state
                .connections
                .lock()
                .await
                .get(device_id)
                .cloned()
                .ok_or_else(|| "Bluetooth device not connected".to_owned())?;
            let _gate = conn.operations.lock().await;
            if conn.closed.load(Ordering::Acquire) {
                return Err("Bluetooth connection closed".to_owned());
            }
            let ch = conn.characteristic(service, characteristic)?;
            let mode = if ch.properties.contains(CharPropFlags::WRITE) {
                WriteType::WithResponse
            } else {
                WriteType::WithoutResponse
            };
            bounded(conn.peripheral.write(&ch, &bytes, mode)).await?;
            Ok(None)
        }
        .await,

        "subscribe" | "unsubscribe" => async {
            let device_id = msg
                .get("deviceId")
                .and_then(Value::as_str)
                .ok_or_else(|| "Invalid subscription arguments".to_owned())?;
            let service = msg
                .get("service")
                .and_then(Value::as_str)
                .ok_or_else(|| "Invalid subscription arguments".to_owned())?;
            let characteristic = msg
                .get("characteristic")
                .and_then(Value::as_str)
                .ok_or_else(|| "Invalid subscription arguments".to_owned())?;
            let conn = state
                .connections
                .lock()
                .await
                .get(device_id)
                .cloned()
                .ok_or_else(|| "Bluetooth device not connected".to_owned())?;
            let _gate = conn.operations.lock().await;
            if conn.closed.load(Ordering::Acquire) {
                return Err("Bluetooth connection closed".to_owned());
            }
            let ch = conn.characteristic(service, characteristic)?;
            if op == "subscribe" {
                bounded(conn.peripheral.subscribe(&ch)).await?;
            } else {
                bounded(conn.peripheral.unsubscribe(&ch)).await?;
            }
            Ok(None)
        }
        .await,

        other => Err(format!("Unsupported operation: {other}")),
    };

    match result {
        Ok(value) => reply_ok(id, value),
        Err(error) => reply_err(id, error),
    }
}

#[tokio::main]
async fn main() {
    let state = Arc::new(BleState::default());

    if let Ok(adapter) = state.adapter().await {
        if let Ok(adapter_state) = bounded(adapter.adapter_state()).await {
            emit(json!({ "event": "state", "state": state_name(adapter_state) }));
        }
    }

    let mut lines = BufReader::new(tokio::io::stdin()).lines();
    while let Ok(Some(line)) = lines.next_line().await {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let Ok(msg) = serde_json::from_str::<Value>(trimmed) else {
            continue;
        };
        let state_clone = state.clone();
        tokio::spawn(async move {
            handle_command(state_clone, msg).await;
        });
    }

    state.shutdown().await;
}
