use std::{
    collections::HashMap,
    future::Future,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc, LazyLock, Mutex as SyncMutex,
    },
    time::Duration,
};

use btleplug::{
    api::{
        Central, CentralEvent, CentralState, CharPropFlags, Characteristic, Manager as _,
        Peripheral as _, ScanFilter, Service, ValueNotification, WriteType,
    },
    platform::{Adapter, Manager, Peripheral},
};
use futures_util::{
    future::{select, Either},
    Stream, StreamExt,
};
use serde::Serialize;
use tauri::{async_runtime::JoinHandle, ipc::Channel};
use tokio::{
    sync::{oneshot, Mutex, OnceCell},
    time::timeout,
};
use uuid::Uuid;

use crate::ble_notifications::forwarder;

const GATT_TIMEOUT: Duration = Duration::from_secs(12);

type NotifyKey = (Uuid, Uuid);
type NotificationHandler = Box<dyn Fn(Vec<u8>) + Send + Sync>;

struct Connection<P = Peripheral> {
    peripheral: P,
    session_id: String,
    operations: Mutex<()>,
    closed: AtomicBool,
    notifications: SyncMutex<HashMap<NotifyKey, NotificationHandler>>,
    task: Mutex<Option<JoinHandle<()>>>,
}

struct Scan {
    id: String,
    _stop: oneshot::Sender<()>,
}

#[derive(Default)]
struct Bluetooth {
    adapter: OnceCell<Adapter>,
    scan: Mutex<Option<Scan>>,
    devices: Mutex<HashMap<String, Peripheral>>,
    connections: Mutex<HashMap<String, Arc<Connection>>>,
}

static BLE: LazyLock<Bluetooth> = LazyLock::new(Bluetooth::default);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Advertisement {
    address: String,
    name: String,
    service_match: bool,
    rssi: Option<i16>,
    manufacturer_data: HashMap<u16, Vec<u8>>,
}

async fn bounded<T>(operation: impl Future<Output = btleplug::Result<T>>) -> Result<T, String> {
    timeout(GATT_TIMEOUT, operation)
        .await
        .map_err(|_| "Bluetooth operation timed out".to_owned())?
        .map_err(|error| error.to_string())
}

pub(crate) async fn adapter() -> Result<&'static Adapter, String> {
    BLE.adapter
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

#[tauri::command]
pub async fn ble_initialize() -> Result<(), String> {
    if matches!(
        bounded(adapter().await?.adapter_state()).await?,
        CentralState::PoweredOn
    ) {
        Ok(())
    } else {
        Err("Bluetooth unavailable".into())
    }
}

fn matches_service<'a>(filters: &[Uuid], advertised: impl Iterator<Item = &'a Uuid>) -> bool {
    advertised.into_iter().any(|uuid| filters.contains(uuid))
}

#[test]
fn matches_only_requested_advertised_services() {
    let cube = Uuid::from_u128(1);
    let other = Uuid::from_u128(2);
    assert!(matches_service(&[cube], [other, cube].iter()));
    assert!(!matches_service(&[cube], [other].iter()));
    assert!(!matches_service(&[], [other].iter()));
}

#[tauri::command]
pub async fn ble_start_scan(
    scan_id: String,
    prefixes: Vec<String>,
    services: Vec<String>,
    on_devices: Channel<Vec<Advertisement>>,
) -> Result<(), String> {
    let adapter = adapter().await?;
    let mut scan = BLE.scan.lock().await;
    if let Some(previous) = scan.take() {
        drop(previous);
        bounded(adapter.stop_scan()).await?;
    }
    let prefixes: Vec<_> = prefixes
        .into_iter()
        .map(|prefix| prefix.to_lowercase())
        .collect();
    let services: Vec<_> = services.iter().filter_map(|s| Uuid::parse_str(s).ok()).collect();
    let mut events = bounded(adapter.events()).await?;
    bounded(adapter.start_scan(ScanFilter::default())).await?;
    let (stop, stopped) = oneshot::channel();
    *scan = Some(Scan {
        id: scan_id.clone(),
        _stop: stop,
    });
    tauri::async_runtime::spawn(async move {
        let scanning = async {
            while let Some(event) = events.next().await {
                let id = match event {
                    CentralEvent::DeviceDiscovered(id)
                    | CentralEvent::DeviceUpdated(id)
                    | CentralEvent::ManufacturerDataAdvertisement { id, .. }
                    | CentralEvent::ServicesAdvertisement { id, .. }
                    | CentralEvent::ServiceDataAdvertisement { id, .. }
                    | CentralEvent::RssiUpdate { id, .. } => id,
                    _ => continue,
                };
                let Ok(peripheral) = adapter.peripheral(&id).await else {
                    continue;
                };
                let Ok(Some(properties)) = peripheral.properties().await else {
                    continue;
                };
                let name = properties.local_name.filter(|n| !n.trim().is_empty())
                    .or(properties.advertisement_name).unwrap_or_default();
                let service_match = matches_service(&services,
                    properties.services.iter().chain(properties.service_data.keys()));
                let normalized = name.trim().to_lowercase();
                if !service_match && (normalized.is_empty() ||
                    !prefixes.iter().any(|prefix| normalized.starts_with(prefix))) {
                    continue;
                }
                #[cfg(target_vendor = "apple")]
                let address = id.to_string();
                #[cfg(not(target_vendor = "apple"))]
                let address = peripheral.address().to_string();
                BLE.devices.lock().await.insert(address.clone(), peripheral);
                if on_devices
                    .send(vec![Advertisement {
                        address,
                        name,
                        service_match,
                        rssi: properties.rssi,
                        manufacturer_data: properties.manufacturer_data,
                    }])
                    .is_err()
                {
                    break;
                }
            }
        };
        // Interactive pickers own their deadlines. A replaced or closed scan
        // drops its sender; a closed event stream or IPC channel stops the radio.
        if matches!(select(stopped, Box::pin(scanning)).await, Either::Left(_)) {
            return;
        }
        let _ = ble_stop_scan(scan_id).await;
    });
    Ok(())
}

#[tauri::command]
pub async fn ble_stop_scan(scan_id: String) -> Result<(), String> {
    let mut scan = BLE.scan.lock().await;
    if scan.as_ref().is_none_or(|active| active.id != scan_id) {
        return Ok(());
    }
    drop(scan.take());
    bounded(adapter().await?.stop_scan()).await
}

#[tauri::command]
pub async fn ble_connect(
    device_id: String,
    session_id: String,
    on_disconnect: Channel<()>,
) -> Result<(), String> {
    let peripheral = BLE
        .devices
        .lock()
        .await
        .get(&device_id)
        .cloned()
        .ok_or_else(|| "Bluetooth device was not selected".to_owned())?;
    let session = Arc::new(Connection {
        peripheral,
        session_id,
        operations: Mutex::new(()),
        closed: AtomicBool::new(false),
        notifications: SyncMutex::new(HashMap::new()),
        task: Mutex::new(None),
    });
    let gate = session.operations.lock().await;
    {
        let mut connections = BLE.connections.lock().await;
        if connections.contains_key(&device_id) {
            return Err("Bluetooth connection already active for this device".into());
        }
        connections.insert(device_id.clone(), session.clone());
    }

    let connected = connect(device_id.clone(), session.clone(), on_disconnect).await;
    if connected.is_err() {
        session.closed.store(true, Ordering::Release);
        // Keep the slot occupied until the platform finishes disposing GATT.
        let _ = bounded(session.peripheral.disconnect()).await;
        remove_connection(&BLE.connections, &device_id, &session).await;
    }
    drop(gate);
    connected
}

async fn connect(
    device_id: String,
    session: Arc<Connection>,
    on_disconnect: Channel<()>,
) -> Result<(), String> {
    let peripheral = &session.peripheral;
    let id = peripheral.id();
    let events = bounded(adapter().await?.events())
        .await?
        .map(move |event| match event {
            CentralEvent::DeviceDisconnected(device) if device == id => LinkEvent::Disconnected,
            CentralEvent::StateUpdate(state) => LinkEvent::State(state),
            _ => LinkEvent::Other,
        });
    bounded(peripheral.connect()).await?;
    bounded(peripheral.discover_services()).await?;
    let notifications = bounded(peripheral.notifications()).await?;
    let mut task = session.task.lock().await;
    *task = Some(tauri::async_runtime::spawn(monitor(
        &BLE.connections,
        device_id,
        session.clone(),
        events,
        notifications,
        on_disconnect,
    )));
    Ok(())
}

enum LinkEvent {
    Disconnected,
    State(CentralState),
    Other,
}

async fn monitor<P>(
    connections: &Mutex<HashMap<String, Arc<Connection<P>>>>,
    device_id: String,
    owner: Arc<Connection<P>>,
    mut events: impl Stream<Item = LinkEvent> + Unpin,
    mut notifications: impl Stream<Item = ValueNotification> + Unpin,
    on_disconnect: Channel<()>,
) {
    loop {
        match select(events.next(), notifications.next()).await {
            Either::Left((
                Some(LinkEvent::Disconnected | LinkEvent::State(CentralState::PoweredOff)),
                _,
            ))
            | Either::Left((None, _))
            | Either::Right((None, _)) => break,
            Either::Left((Some(_), _)) => {}
            Either::Right((Some(value), _)) => {
                let handlers = owner.notifications.lock().unwrap();
                if let Some(forward) = handlers.get(&(value.service_uuid, value.uuid)) {
                    forward(value.value);
                }
            }
        }
    }
    // A reloaded webview may never acknowledge the disconnect. Release this
    // session before notifying JS so the next connection can claim the slot.
    if !owner.closed.swap(true, Ordering::AcqRel) {
        owner.notifications.lock().unwrap().clear();
        remove_connection(connections, &device_id, &owner).await;
        let _ = on_disconnect.send(());
    }
}

async fn connection(device_id: &str) -> Result<Arc<Connection>, String> {
    BLE.connections
        .lock()
        .await
        .get(device_id)
        .cloned()
        .ok_or_else(|| "Bluetooth device not connected".to_owned())
}

async fn remove_connection<P>(
    connections: &Mutex<HashMap<String, Arc<Connection<P>>>>,
    device_id: &str,
    session: &Arc<Connection<P>>,
) {
    let mut connections = connections.lock().await;
    if connections
        .get(device_id)
        .is_some_and(|current| Arc::ptr_eq(current, session))
    {
        connections.remove(device_id);
    }
}

#[tauri::command]
pub async fn ble_disconnect(device_id: String, session_id: String) -> Result<(), String> {
    let Ok(session) = connection(&device_id).await else {
        return Ok(());
    };
    // A late pagehide from the old document must not close its replacement.
    if session.session_id != session_id || session.closed.swap(true, Ordering::AcqRel) {
        return Ok(());
    }
    let _gate = session.operations.lock().await;
    if !BLE
        .connections
        .lock()
        .await
        .get(&device_id)
        .is_some_and(|current| Arc::ptr_eq(current, &session))
    {
        return Ok(());
    }
    if let Some(task) = session.task.lock().await.take() {
        task.abort();
        let _ = task.await;
    }
    session.notifications.lock().unwrap().clear();
    let result = bounded(session.peripheral.disconnect()).await;
    remove_connection(&BLE.connections, &device_id, &session).await;
    result
}

#[derive(Serialize)]
pub struct ServiceInfo {
    uuid: String,
    characteristics: Vec<CharacteristicInfo>,
}

#[derive(Serialize)]
pub struct CharacteristicInfo {
    uuid: String,
    properties: u8,
}

fn service_info(service: Service) -> ServiceInfo {
    ServiceInfo {
        uuid: service.uuid.to_string(),
        characteristics: service
            .characteristics
            .into_iter()
            .map(|item| CharacteristicInfo {
                uuid: item.uuid.to_string(),
                properties: item.properties.bits(),
            })
            .collect(),
    }
}

#[tauri::command]
pub async fn ble_services(device_id: String) -> Result<Vec<ServiceInfo>, String> {
    let session = connection(&device_id).await?;
    let _gate = session.lock().await?;
    Ok(session
        .peripheral
        .services()
        .into_iter()
        .map(service_info)
        .collect())
}

#[tauri::command]
pub async fn ble_mtu(device_id: String) -> Result<u16, String> {
    let session = connection(&device_id).await?;
    let _gate = session.lock().await?;
    Ok(session.peripheral.mtu())
}

impl Connection {
    async fn lock(&self) -> Result<tokio::sync::MutexGuard<'_, ()>, String> {
        let gate = self.operations.lock().await;
        if self.closed.load(Ordering::Acquire) {
            return Err("Bluetooth connection closed".into());
        }
        Ok(gate)
    }

    fn characteristic(
        &self,
        service: &str,
        characteristic: &str,
    ) -> Result<Characteristic, String> {
        let service = Uuid::parse_str(service).map_err(|error| error.to_string())?;
        let characteristic = Uuid::parse_str(characteristic).map_err(|error| error.to_string())?;
        self.peripheral
            .characteristics()
            .into_iter()
            .find(|item| item.service_uuid == service && item.uuid == characteristic)
            .ok_or_else(|| "Bluetooth characteristic unavailable".to_owned())
    }
}

#[tauri::command]
pub async fn ble_read(
    device_id: String,
    service: String,
    characteristic: String,
) -> Result<Vec<u8>, String> {
    let session = connection(&device_id).await?;
    let _gate = session.lock().await?;
    let item = session.characteristic(&service, &characteristic)?;
    bounded(session.peripheral.read(&item)).await
}

#[tauri::command]
pub async fn ble_write(
    device_id: String,
    service: String,
    characteristic: String,
    value: Vec<u8>,
) -> Result<(), String> {
    let session = connection(&device_id).await?;
    let _gate = session.lock().await?;
    let item = session.characteristic(&service, &characteristic)?;
    let mode = if item.properties.contains(CharPropFlags::WRITE) {
        WriteType::WithResponse
    } else {
        WriteType::WithoutResponse
    };
    bounded(session.peripheral.write(&item, &value, mode)).await
}

#[tauri::command]
pub async fn ble_subscribe(
    device_id: String,
    service: String,
    characteristic: String,
    on_data: Channel<Vec<u8>>,
    on_error: Channel<()>,
) -> Result<(), String> {
    let session = connection(&device_id).await?;
    let _gate = session.lock().await?;
    let item = session.characteristic(&service, &characteristic)?;
    let key = (item.service_uuid, item.uuid);
    session
        .notifications
        .lock()
        .unwrap()
        .insert(key, Box::new(forwarder(on_data, on_error)));
    let result = bounded(session.peripheral.subscribe(&item)).await;
    if result.is_err() {
        session.notifications.lock().unwrap().remove(&key);
    }
    result
}

#[tauri::command]
pub async fn ble_unsubscribe(
    device_id: String,
    service: String,
    characteristic: String,
) -> Result<(), String> {
    let session = connection(&device_id).await?;
    let _gate = session.lock().await?;
    let item = session.characteristic(&service, &characteristic)?;
    session
        .notifications
        .lock()
        .unwrap()
        .remove(&(item.service_uuid, item.uuid));
    bounded(session.peripheral.unsubscribe(&item)).await
}

#[cfg(test)]
mod lifecycle_tests {
    use super::*;
    use futures_util::{stream, FutureExt};

    fn session() -> Arc<Connection<()>> {
        Arc::new(Connection {
            peripheral: (),
            session_id: "test".into(),
            operations: Mutex::new(()),
            closed: AtomicBool::new(false),
            notifications: SyncMutex::new(HashMap::new()),
            task: Mutex::new(None),
        })
    }

    #[test]
    fn terminal_events_release_the_slot_even_if_the_webview_is_gone() {
        tauri::async_runtime::block_on(async {
            for (event, end_notifications) in [
                (Some(LinkEvent::Disconnected), false),
                (Some(LinkEvent::State(CentralState::PoweredOff)), false),
                (None, false),
                (None, true),
            ] {
                let owner = session();
                let id = String::from("device");
                let connections = Mutex::new(HashMap::from([(id.clone(), owner.clone())]));
                let keep_events_open = event.is_some() || end_notifications;
                let events = stream::iter(event).chain(if keep_events_open {
                    stream::pending().left_stream()
                } else {
                    stream::empty().right_stream()
                });
                let notifications = if end_notifications {
                    stream::empty().left_stream()
                } else {
                    stream::pending().right_stream()
                };
                monitor(
                    &connections,
                    id.clone(),
                    owner.clone(),
                    events,
                    notifications,
                    Channel::new(|_| Err(std::io::Error::other("webview gone").into())),
                )
                .now_or_never()
                .expect("terminal event must release the connection immediately");
                assert!(owner.closed.load(Ordering::Acquire));
                let next = session();
                assert!(connections
                    .lock()
                    .await
                    .insert(id.clone(), next.clone())
                    .is_none());
                remove_connection(&connections, &id, &owner).await;
                assert!(Arc::ptr_eq(&connections.lock().await[&id], &next));
            }
        });
    }
}
