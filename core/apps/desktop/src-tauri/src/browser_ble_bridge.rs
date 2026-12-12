//! Embedded local HTTP/WebSocket (and macOS HTTPS/WSS) Bluetooth bridge.
//!
//! Allows desktop browsers without a Web Bluetooth device chooser (e.g. Antigravity
//! built-in browser, macOS Safari, macOS/Windows Firefox) to reuse CubeRoot Desktop's
//! native `btleplug` BLE transport over loopback without any CLI or dev toolchain.
//!
//! Security:
//! - Strictly bound to loopback (`127.0.0.1` / `::1`).
//! - Strictly validates the HTTP `Origin` header on both HTTP and WebSocket requests.
//! - Disabled in Mac App Store sandboxed builds (`feature = "mac-app-store"`).

#![cfg_attr(feature = "mac-app-store", allow(dead_code))]

use std::{
    collections::{HashMap, HashSet},
    future::Future,
    sync::{
        atomic::{AtomicBool, AtomicU64, Ordering},
        Arc, LazyLock,
    },
    time::{Duration, Instant},
};

use btleplug::{
    api::{
        Central, CentralEvent, CentralState, CharPropFlags, Characteristic, Peripheral as _,
        ScanFilter, WriteType,
    },
    platform::Peripheral,
};
use futures_util::{
    future::{select, Either},
    StreamExt,
};
use serde_json::{json, Value};
use tokio::{
    io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt},
    net::TcpListener,
    sync::{mpsc, oneshot, Mutex},
    task::JoinHandle,
    time::timeout,
};
use uuid::Uuid;

use crate::ble_transport;

pub const DEFAULT_HTTP_PORT: u16 = 17654;
pub const DEFAULT_TLS_PORT: u16 = 17655;
const WS_MAGIC_GUID: &str = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
const MAX_HTTP_HEADER_BYTES: usize = 16 * 1024;
const MAX_WS_PAYLOAD_BYTES: usize = 256 * 1024;
const GATT_TIMEOUT: Duration = Duration::from_secs(12);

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

struct ClientRecord {
    tx: mpsc::UnboundedSender<Vec<u8>>,
    scanning: bool,
    owned_devices: HashSet<String>,
}

#[derive(Default)]
struct BridgeState {
    next_client_id: AtomicU64,
    clients: Mutex<HashMap<u64, ClientRecord>>,
    scan: Mutex<Option<ActiveScan>>,
    devices: Mutex<HashMap<String, Peripheral>>,
    connections: Mutex<HashMap<String, Arc<ActiveConnection>>>,
    http_port: Mutex<Option<u16>>,
    tls_port: Mutex<Option<u16>>,
    started: AtomicBool,
}

static BRIDGE: LazyLock<Arc<BridgeState>> = LazyLock::new(|| Arc::new(BridgeState::default()));

fn platform_label() -> &'static str {
    if cfg!(target_os = "macos") {
        "darwin"
    } else if cfg!(target_os = "windows") {
        "win32"
    } else {
        "linux"
    }
}

fn state_name(state: CentralState) -> &'static str {
    match state {
        CentralState::PoweredOn => "poweredOn",
        CentralState::PoweredOff => "poweredOff",
        CentralState::Unknown => "unknown",
    }
}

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

pub(crate) fn is_allowed_origin(origin: Option<&str>) -> bool {
    let Some(origin) = origin.map(str::trim).filter(|s| !s.is_empty()) else {
        return false;
    };
    let Ok(url) = tauri::Url::parse(origin) else {
        return false;
    };
    if !url.username().is_empty() || url.password().is_some() {
        return false;
    }
    let Some(host) = url.host_str() else {
        return false;
    };
    let host_lower = host.to_ascii_lowercase();
    match url.scheme() {
        "http" => host_lower == "localhost" || host_lower == "127.0.0.1",
        "https" => is_allowed_cuberoot_host(&host_lower),
        _ => false,
    }
}

fn is_allowed_cuberoot_host(host: &str) -> bool {
    if matches!(host, "cuberoot.me" | "www.cuberoot.me" | "next.cuberoot.me" | "dev.cuberoot.me") {
        return true;
    }
    if let Some(rest) = host.strip_prefix("dev-") {
        if let Some(slug) = rest.strip_suffix(".cuberoot.me") {
            return !slug.is_empty()
                && slug
                    .bytes()
                    .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-');
        }
    }
    false
}

/// Pure-Rust SHA-1 (RFC 3174) used solely for RFC 6455 `Sec-WebSocket-Accept`.
fn sha1(data: &[u8]) -> [u8; 20] {
    let mut h: [u32; 5] = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
    let bit_len = (data.len() as u64) * 8;
    let mut msg = Vec::with_capacity(data.len() + 72);
    msg.extend_from_slice(data);
    msg.push(0x80);
    while msg.len() % 64 != 56 {
        msg.push(0);
    }
    msg.extend_from_slice(&bit_len.to_be_bytes());

    for chunk in msg.chunks_exact(64) {
        let mut w = [0u32; 80];
        for (i, word) in w.iter_mut().take(16).enumerate() {
            let o = i * 4;
            *word = u32::from_be_bytes([chunk[o], chunk[o + 1], chunk[o + 2], chunk[o + 3]]);
        }
        for i in 16..80 {
            w[i] = (w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]).rotate_left(1);
        }
        let [mut a, mut b, mut c, mut d, mut e] = h;
        for (i, &wi) in w.iter().enumerate() {
            let (f, k) = match i {
                0..=19 => ((b & c) | ((!b) & d), 0x5A827999u32),
                20..=39 => (b ^ c ^ d, 0x6ED9EBA1u32),
                40..=59 => ((b & c) | (b & d) | (c & d), 0x8F1BBCDCu32),
                _ => (b ^ c ^ d, 0xCA62C1D6u32),
            };
            let temp = a
                .rotate_left(5)
                .wrapping_add(f)
                .wrapping_add(e)
                .wrapping_add(k)
                .wrapping_add(wi);
            e = d;
            d = c;
            c = b.rotate_left(30);
            b = a;
            a = temp;
        }
        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
    }

    let mut out = [0u8; 20];
    for (i, word) in h.iter().enumerate() {
        out[i * 4..i * 4 + 4].copy_from_slice(&word.to_be_bytes());
    }
    out
}

fn base64_encode(input: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(input.len().div_ceil(3) * 4);
    for chunk in input.chunks(3) {
        let b0 = chunk[0] as u32;
        let b1 = if chunk.len() > 1 { chunk[1] as u32 } else { 0 };
        let b2 = if chunk.len() > 2 { chunk[2] as u32 } else { 0 };
        let n = (b0 << 16) | (b1 << 8) | b2;
        out.push(TABLE[((n >> 18) & 0x3f) as usize] as char);
        out.push(TABLE[((n >> 12) & 0x3f) as usize] as char);
        out.push(if chunk.len() > 1 {
            TABLE[((n >> 6) & 0x3f) as usize] as char
        } else {
            '='
        });
        out.push(if chunk.len() > 2 {
            TABLE[(n & 0x3f) as usize] as char
        } else {
            '='
        });
    }
    out
}

fn websocket_accept_key(client_key: &str) -> String {
    let mut input = Vec::with_capacity(client_key.len() + WS_MAGIC_GUID.len());
    input.extend_from_slice(client_key.trim().as_bytes());
    input.extend_from_slice(WS_MAGIC_GUID.as_bytes());
    base64_encode(&sha1(&input))
}

fn encode_ws_frame(opcode: u8, payload: &[u8]) -> Vec<u8> {
    let len = payload.len();
    let mut out = Vec::with_capacity(len + 10);
    out.push(0x80 | (opcode & 0x0f));
    if len < 126 {
        out.push(len as u8);
    } else if len < 65536 {
        out.push(126);
        out.extend_from_slice(&(len as u16).to_be_bytes());
    } else {
        out.push(127);
        out.extend_from_slice(&(len as u64).to_be_bytes());
    }
    out.extend_from_slice(payload);
    out
}

enum WsFrame {
    Text(String),
    Ping(Vec<u8>),
    Pong,
    Close,
}

async fn read_ws_frame<R: AsyncRead + Unpin>(
    reader: &mut R,
    fragment_buf: &mut Vec<u8>,
    fragmenting: &mut bool,
) -> Result<Option<WsFrame>, ()> {
    loop {
        let mut header = [0u8; 2];
        if reader.read_exact(&mut header).await.is_err() {
            return Ok(None);
        }
        let fin = (header[0] & 0x80) != 0;
        let opcode = header[0] & 0x0f;
        let masked = (header[1] & 0x80) != 0;
        if !masked {
            return Err(());
        }
        let mut payload_len = (header[1] & 0x7f) as usize;
        if payload_len == 126 {
            let mut ext = [0u8; 2];
            if reader.read_exact(&mut ext).await.is_err() {
                return Ok(None);
            }
            payload_len = u16::from_be_bytes(ext) as usize;
        } else if payload_len == 127 {
            let mut ext = [0u8; 8];
            if reader.read_exact(&mut ext).await.is_err() {
                return Ok(None);
            }
            let big = u64::from_be_bytes(ext);
            if big > MAX_WS_PAYLOAD_BYTES as u64 {
                return Err(());
            }
            payload_len = big as usize;
        }
        if payload_len > MAX_WS_PAYLOAD_BYTES {
            return Err(());
        }
        let mut mask = [0u8; 4];
        if reader.read_exact(&mut mask).await.is_err() {
            return Ok(None);
        }
        let mut payload = vec![0u8; payload_len];
        if payload_len > 0 && reader.read_exact(&mut payload).await.is_err() {
            return Ok(None);
        }
        for (i, byte) in payload.iter_mut().enumerate() {
            *byte ^= mask[i & 3];
        }

        match opcode {
            0x8 => return Ok(Some(WsFrame::Close)),
            0x9 => return Ok(Some(WsFrame::Ping(payload))),
            0xA => return Ok(Some(WsFrame::Pong)),
            0x1 | 0x2 => {
                if fin {
                    let text = String::from_utf8(payload).map_err(|_| ())?;
                    return Ok(Some(WsFrame::Text(text)));
                }
                fragment_buf.clear();
                fragment_buf.extend_from_slice(&payload);
                *fragmenting = true;
            }
            0x0 if *fragmenting => {
                if fragment_buf.len() + payload.len() > MAX_WS_PAYLOAD_BYTES {
                    return Err(());
                }
                fragment_buf.extend_from_slice(&payload);
                if fin {
                    *fragmenting = false;
                    let bytes = std::mem::take(fragment_buf);
                    let text = String::from_utf8(bytes).map_err(|_| ())?;
                    return Ok(Some(WsFrame::Text(text)));
                }
            }
            _ => return Err(()),
        }
    }
}

struct ParsedHttpRequest {
    method: String,
    path: String,
    headers: HashMap<String, String>,
}

async fn read_http_request<R: AsyncRead + Unpin>(reader: &mut R) -> Option<ParsedHttpRequest> {
    let mut buf = Vec::with_capacity(1024);
    let mut chunk = [0u8; 512];
    let header_end = loop {
        let n = timeout(Duration::from_secs(5), reader.read(&mut chunk))
            .await
            .ok()?
            .ok()?;
        if n == 0 {
            return None;
        }
        buf.extend_from_slice(&chunk[..n]);
        if let Some(pos) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
            break pos;
        }
        if buf.len() > MAX_HTTP_HEADER_BYTES {
            return None;
        }
    };

    let head = std::str::from_utf8(&buf[..header_end]).ok()?;
    let mut lines = head.split("\r\n");
    let request_line = lines.next()?;
    let mut parts = request_line.split_whitespace();
    let method = parts.next()?.to_owned();
    let raw_target = parts.next()?;
    let path = raw_target.split('?').next().unwrap_or("/").to_owned();
    let mut headers = HashMap::new();
    for line in lines {
        if let Some((name, value)) = line.split_once(':') {
            headers.insert(name.trim().to_ascii_lowercase(), value.trim().to_owned());
        }
    }
    Some(ParsedHttpRequest {
        method,
        path,
        headers,
    })
}

fn cors_headers(origin: Option<&str>, pna: bool) -> String {
    let mut out = String::new();
    if let Some(orig) = origin {
        out.push_str(&format!("Access-Control-Allow-Origin: {orig}\r\nVary: Origin\r\n"));
    }
    out.push_str("Access-Control-Allow-Methods: GET, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\n");
    if pna {
        out.push_str("Access-Control-Allow-Private-Network: true\r\n");
    }
    out
}

async fn write_http_response<W: AsyncWrite + Unpin>(
    writer: &mut W,
    status: &str,
    extra_headers: &str,
    body: &str,
) {
    let response = format!(
        "HTTP/1.1 {status}\r\n{extra_headers}Content-Type: application/json\r\nCache-Control: no-store\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    let _ = writer.write_all(response.as_bytes()).await;
    let _ = writer.flush().await;
}

async fn current_bluetooth_state() -> &'static str {
    let Ok(adapter) = ble_transport::adapter().await else {
        return "unknown";
    };
    match timeout(Duration::from_millis(400), adapter.adapter_state()).await {
        Ok(Ok(state)) => state_name(state),
        _ => "unknown",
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

impl BridgeState {
    async fn broadcast_to_scanners(&self, payload: Value) {
        let Ok(text) = serde_json::to_string(&payload) else {
            return;
        };
        let frame = encode_ws_frame(0x1, text.as_bytes());
        let clients = self.clients.lock().await;
        for client in clients.values() {
            if client.scanning {
                let _ = client.tx.send(frame.clone());
            }
        }
    }

    async fn broadcast_all(&self, payload: Value) {
        let Ok(text) = serde_json::to_string(&payload) else {
            return;
        };
        let frame = encode_ws_frame(0x1, text.as_bytes());
        let clients = self.clients.lock().await;
        for client in clients.values() {
            let _ = client.tx.send(frame.clone());
        }
    }

    async fn send_to_owners(&self, device_id: &str, payload: Value, clear_owner: bool) {
        let Ok(text) = serde_json::to_string(&payload) else {
            return;
        };
        let frame = encode_ws_frame(0x1, text.as_bytes());
        let mut clients = self.clients.lock().await;
        for client in clients.values_mut() {
            if client.owned_devices.contains(device_id) {
                if clear_owner {
                    client.owned_devices.remove(device_id);
                }
                let _ = client.tx.send(frame.clone());
            }
        }
    }

    async fn stop_scan(&self) {
        let active = self.scan.lock().await.take();
        if let Some(mut scan) = active {
            if let Some(tx) = scan.stop_tx.take() {
                let _ = tx.send(());
            }
            let _ = scan.task.await;
            if let Ok(adapter) = ble_transport::adapter().await {
                let _ = bounded(adapter.stop_scan()).await;
            }
        }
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

    async fn cleanup_client(&self, client_id: u64) {
        let (owned, was_scanning, any_still_scanning, orphaned) = {
            let mut clients = self.clients.lock().await;
            let removed = clients.remove(&client_id);
            let Some(record) = removed else {
                return;
            };
            let any_scanning = clients.values().any(|c| c.scanning);
            let mut orphaned = Vec::new();
            for dev in &record.owned_devices {
                if !clients.values().any(|c| c.owned_devices.contains(dev)) {
                    orphaned.push(dev.clone());
                }
            }
            (record.owned_devices, record.scanning, any_scanning, orphaned)
        };
        let _ = owned;
        for device_id in orphaned {
            let _ = self.disconnect_device(&device_id).await;
        }
        if was_scanning && !any_still_scanning {
            self.stop_scan().await;
        }
    }

    async fn shutdown(&self) {
        self.stop_scan().await;
        let ids: Vec<String> = self.connections.lock().await.keys().cloned().collect();
        for id in ids {
            let _ = self.disconnect_device(&id).await;
        }
        self.clients.lock().await.clear();
    }
}

async fn handle_ws_rpc(state: Arc<BridgeState>, client_id: u64, msg: Value) -> Option<Value> {
    let req_id = msg.get("id")?.as_i64()?;
    let op = msg.get("op")?.as_str()?;

    let outcome: Result<Option<Value>, String> = match op {
        "status" => async {
            let adapter = ble_transport::adapter().await?;
            let adapter_state = bounded(adapter.adapter_state()).await?;
            Ok(Some(json!({ "state": state_name(adapter_state) })))
        }
        .await,

        "scanStart" => async {
            let adapter = ble_transport::adapter().await?;
            let adapter_state = bounded(adapter.adapter_state()).await?;
            if !matches!(adapter_state, CentralState::PoweredOn) {
                return Err(format!("Bluetooth adapter is {}", state_name(adapter_state)));
            }
            {
                let mut clients = state.clients.lock().await;
                if let Some(client) = clients.get_mut(&client_id) {
                    client.scanning = true;
                }
            }
            state.stop_scan().await;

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
            let task = tokio::spawn(async move {
                let mut seen: HashMap<String, DiscoveredMeta> = HashMap::new();
                loop {
                    let next_event = match select(events.next(), &mut stop_rx).await {
                        Either::Left((Some(ev), _)) => ev,
                        Either::Left((None, _)) | Either::Right(_) => break,
                    };
                    if let CentralEvent::StateUpdate(new_state) = next_event {
                        state_clone
                            .broadcast_all(json!({ "event": "state", "state": state_name(new_state) }))
                            .await;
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
                    let Ok(peripheral) = adapter.peripheral(&peripheral_id).await else {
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
                        let mfg: Vec<Value> = entry
                            .manufacturer_data
                            .iter()
                            .map(|(cic, bytes)| json!([cic, bytes]))
                            .collect();
                        let svc_list: Vec<&String> = entry.services.iter().collect();
                        let mut payload = json!({
                            "event": "device",
                            "id": device_id,
                            "name": entry.name,
                            "manufacturerData": mfg,
                            "services": svc_list,
                        });
                        if let Some(rssi) = entry.rssi {
                            payload["rssi"] = json!(rssi);
                        }
                        if let Some(mac) = &entry.mac_address {
                            payload["macAddress"] = json!(mac);
                        }
                        state_clone.broadcast_to_scanners(payload).await;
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
            let any_scanning = {
                let mut clients = state.clients.lock().await;
                if let Some(client) = clients.get_mut(&client_id) {
                    client.scanning = false;
                }
                clients.values().any(|c| c.scanning)
            };
            if !any_scanning {
                state.stop_scan().await;
            }
            Ok(Some(json!({ "scanning": false })))
        }
        .await,

        "connect" => async {
            let device_id = msg
                .get("deviceId")
                .and_then(Value::as_str)
                .ok_or_else(|| "Missing deviceId".to_owned())?
                .to_owned();
            let adapter = ble_transport::adapter().await?;
            let adapter_state = bounded(adapter.adapter_state()).await?;
            if !matches!(adapter_state, CentralState::PoweredOn) {
                return Err(format!("Bluetooth adapter is {}", state_name(adapter_state)));
            }
            {
                let mut clients = state.clients.lock().await;
                if let Some(client) = clients.get_mut(&client_id) {
                    client.scanning = false;
                    client.owned_devices.insert(device_id.clone());
                }
            }
            state.stop_scan().await;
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
                                state_for_task
                                    .send_to_owners(
                                        &device_id_for_task,
                                        json!({
                                            "event": "value",
                                            "deviceId": device_id_for_task,
                                            "service": value.service_uuid.to_string().to_lowercase(),
                                            "characteristic": value.uuid.to_string().to_lowercase(),
                                            "bytes": value.value,
                                        }),
                                        false,
                                    )
                                    .await;
                            }
                        }
                    }
                    {
                        let mut connections = state_for_task.connections.lock().await;
                        if connections
                            .get(&device_id_for_task)
                            .is_some_and(|current| Arc::ptr_eq(current, &owner))
                        {
                            connections.remove(&device_id_for_task);
                        }
                    }
                    if !owner.closed.load(Ordering::Acquire) {
                        state_for_task
                            .send_to_owners(
                                &device_id_for_task,
                                json!({
                                    "event": "disconnected",
                                    "deviceId": device_id_for_task,
                                }),
                                true,
                            )
                            .await;
                    }
                }));

                let mut payload = json!({ "services": services_json(&peripheral) });
                #[cfg(target_os = "macos")]
                {
                    let lookup_id = device_id.clone();
                    if let Ok(Some(mac)) = tauri::async_runtime::spawn_blocking(move || {
                        crate::ble_address::lookup_mac(&lookup_id)
                    })
                    .await
                    {
                        if let Some(clean) = valid_mac(&mac) {
                            payload["macAddress"] = json!(clean);
                        }
                    }
                }
                #[cfg(not(target_os = "macos"))]
                if let Some(mac) = valid_mac(&peripheral.address().to_string()) {
                    payload["macAddress"] = json!(mac);
                }
                Ok(payload)
            }
            .await;

            if connect_result.is_err() {
                {
                    let mut clients = state.clients.lock().await;
                    if let Some(client) = clients.get_mut(&client_id) {
                        client.owned_devices.remove(&device_id);
                    }
                }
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
            {
                let mut clients = state.clients.lock().await;
                if let Some(client) = clients.get_mut(&client_id) {
                    client.owned_devices.remove(device_id);
                }
            }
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

        other => Err(format!("Unsupported op: {other}")),
    };

    Some(match outcome {
        Ok(Some(value)) => json!({ "id": req_id, "ok": true, "value": value }),
        Ok(None) => json!({ "id": req_id, "ok": true }),
        Err(error) => json!({ "id": req_id, "ok": false, "error": error }),
    })
}

async fn serve_stream<S>(stream: S, state: Arc<BridgeState>)
where
    S: AsyncRead + AsyncWrite + Unpin + Send + 'static,
{
    let (mut reader, mut writer) = tokio::io::split(stream);
    let Some(req) = read_http_request(&mut reader).await else {
        return;
    };
    let origin = req.headers.get("origin").map(String::as_str);
    let wants_pna = req
        .headers
        .get("access-control-request-private-network")
        .is_some_and(|v| v.eq_ignore_ascii_case("true"));

    if let Some(orig) = origin {
        if !is_allowed_origin(Some(orig)) {
            write_http_response(&mut writer, "403 Forbidden", "", r#"{"ok":false,"error":"Origin not allowed"}"#).await;
            return;
        }
    }

    let is_ws_upgrade = req.method == "GET"
        && req.path == "/ws"
        && req
            .headers
            .get("upgrade")
            .is_some_and(|v| v.eq_ignore_ascii_case("websocket"));

    if is_ws_upgrade {
        if !is_allowed_origin(origin) {
            write_http_response(&mut writer, "403 Forbidden", "", r#"{"ok":false,"error":"Origin not allowed"}"#).await;
            return;
        }
        let Some(ws_key) = req.headers.get("sec-websocket-key") else {
            write_http_response(&mut writer, "400 Bad Request", "", r#"{"ok":false,"error":"Missing Sec-WebSocket-Key"}"#).await;
            return;
        };
        let accept = websocket_accept_key(ws_key);
        let handshake = format!(
            "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {accept}\r\n\r\n"
        );
        if writer.write_all(handshake.as_bytes()).await.is_err() || writer.flush().await.is_err() {
            return;
        }

        let (tx, mut rx) = mpsc::unbounded_channel::<Vec<u8>>();
        let client_id = state.next_client_id.fetch_add(1, Ordering::Relaxed) + 1;
        state.clients.lock().await.insert(
            client_id,
            ClientRecord {
                tx: tx.clone(),
                scanning: false,
                owned_devices: HashSet::new(),
            },
        );

        let initial_state = current_bluetooth_state().await;
        let initial_text = json!({ "event": "state", "state": initial_state }).to_string();
        let _ = tx.send(encode_ws_frame(0x1, initial_text.as_bytes()));

        let writer_task = tokio::spawn(async move {
            while let Some(frame) = rx.recv().await {
                if writer.write_all(&frame).await.is_err() || writer.flush().await.is_err() {
                    break;
                }
            }
        });

        let mut fragment_buf = Vec::new();
        let mut fragmenting = false;
        while let Ok(Some(frame)) = read_ws_frame(&mut reader, &mut fragment_buf, &mut fragmenting).await {
            match frame {
                WsFrame::Text(text) => {
                    if let Ok(parsed) = serde_json::from_str::<Value>(&text) {
                        let state_clone = state.clone();
                        let tx_clone = tx.clone();
                        tokio::spawn(async move {
                            if let Some(reply) = handle_ws_rpc(state_clone, client_id, parsed).await {
                                let text = reply.to_string();
                                let _ = tx_clone.send(encode_ws_frame(0x1, text.as_bytes()));
                            }
                        });
                    }
                }
                WsFrame::Ping(payload) => {
                    let _ = tx.send(encode_ws_frame(0xA, &payload));
                }
                WsFrame::Pong => {}
                WsFrame::Close => {
                    let _ = tx.send(encode_ws_frame(0x8, &1000u16.to_be_bytes()));
                    break;
                }
            }
        }

        drop(tx);
        writer_task.abort();
        state.cleanup_client(client_id).await;
        return;
    }

    let cors = cors_headers(origin, wants_pna);
    if req.method == "OPTIONS" {
        let response = format!("HTTP/1.1 204 No Content\r\n{cors}Connection: close\r\n\r\n");
        let _ = writer.write_all(response.as_bytes()).await;
        let _ = writer.flush().await;
        return;
    }
    if req.method == "GET" && req.path == "/health" {
        let bt = current_bluetooth_state().await;
        let http_port = *state.http_port.lock().await;
        let tls_port = *state.tls_port.lock().await;
        let body = json!({
            "ok": true,
            "source": "desktop-app",
            "platform": platform_label(),
            "bluetooth": bt,
            "port": http_port.unwrap_or(DEFAULT_HTTP_PORT),
            "tlsPort": tls_port,
        })
        .to_string();
        write_http_response(&mut writer, "200 OK", &cors, &body).await;
        return;
    }
    write_http_response(&mut writer, "404 Not Found", &cors, r#"{"ok":false,"error":"Not found"}"#).await;
}

#[cfg(all(target_os = "macos", not(feature = "mac-app-store")))]
mod macos_tls {
    use std::{
        fs,
        io::BufReader,
        path::PathBuf,
        process::Command,
        sync::Arc,
    };

    use tokio_rustls::{rustls::ServerConfig, TlsAcceptor};

    const LOCAL_CA_NAME: &str = "CubeRoot Local Bluetooth Bridge CA";

    pub fn tls_dir() -> Option<PathBuf> {
        let home = std::env::var_os("HOME")?;
        Some(
            PathBuf::from(home)
                .join("Library")
                .join("Application Support")
                .join("CubeRoot")
                .join("local-ble-bridge")
                .join("tls"),
        )
    }

    fn ensure_cert_files() -> Option<(PathBuf, PathBuf, PathBuf)> {
        let dir = tls_dir()?;
        let ca_path = dir.join("ca.pem");
        let ca_key_path = dir.join("ca.key");
        let cert_path = dir.join("server.pem");
        let key_path = dir.join("server.key");

        if cert_path.exists() && key_path.exists() && ca_path.exists() {
            return Some((ca_path, cert_path, key_path));
        }

        fs::create_dir_all(&dir).ok()?;
        let openssl = if PathBuf::from("/usr/bin/openssl").exists() {
            "/usr/bin/openssl"
        } else {
            "openssl"
        };

        if !ca_path.exists() || !ca_key_path.exists() {
            let ca_cnf = dir.join("ca.cnf");
            fs::write(
                &ca_cnf,
                format!(
                    "[req]\nprompt=no\ndistinguished_name=dn\nx509_extensions=ca\n[dn]\nCN={LOCAL_CA_NAME}\n[ca]\nbasicConstraints=critical,CA:true,pathlen:0\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\n"
                ),
            )
            .ok()?;
            let ok = Command::new(openssl)
                .current_dir(&dir)
                .args([
                    "req", "-new", "-x509", "-newkey", "rsa:3072", "-nodes", "-sha256",
                    "-days", "3650", "-config", "ca.cnf", "-keyout", "ca.key", "-out", "ca.pem",
                ])
                .status()
                .ok()?
                .success();
            if !ok {
                return None;
            }
        }

        let server_cnf = dir.join("server.cnf");
        fs::write(
            &server_cnf,
            "[req]\nprompt=no\ndistinguished_name=dn\n[dn]\nCN=localhost\n[tls]\nbasicConstraints=critical,CA:false\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1\n",
        )
        .ok()?;
        let csr_ok = Command::new(openssl)
            .current_dir(&dir)
            .args([
                "req", "-new", "-newkey", "rsa:2048", "-nodes", "-sha256",
                "-config", "server.cnf", "-keyout", "server.key", "-out", "server.csr",
            ])
            .status()
            .ok()?
            .success();
        if !csr_ok {
            return None;
        }
        let sign_ok = Command::new(openssl)
            .current_dir(&dir)
            .args([
                "x509", "-req", "-in", "server.csr", "-CA", "ca.pem", "-CAkey", "ca.key",
                "-CAcreateserial", "-days", "365", "-sha256", "-extfile", "server.cnf",
                "-extensions", "tls", "-out", "server.pem",
            ])
            .status()
            .ok()?
            .success();
        if !sign_ok {
            return None;
        }
        Some((ca_path, cert_path, key_path))
    }

    pub fn load_acceptor() -> Option<TlsAcceptor> {
        let (_, cert_path, key_path) = ensure_cert_files()?;
        let cert_file = fs::File::open(cert_path).ok()?;
        let key_file = fs::File::open(key_path).ok()?;
        let certs: Vec<_> = rustls_pemfile::certs(&mut BufReader::new(cert_file))
            .filter_map(Result::ok)
            .collect();
        let key = rustls_pemfile::private_key(&mut BufReader::new(key_file)).ok()??;
        #[allow(deprecated)]
        let provider = tokio_rustls::rustls::crypto::ring::default_provider();
        let config = ServerConfig::builder_with_provider(Arc::new(provider))
            .with_safe_default_protocol_versions()
            .ok()?
            .with_no_client_auth()
            .with_single_cert(certs, key)
            .ok()?;
        Some(TlsAcceptor::from(Arc::new(config)))
    }

    pub fn is_trusted() -> bool {
        let Some(dir) = tls_dir() else {
            return false;
        };
        let cert_path = dir.join("server.pem");
        if !cert_path.exists() {
            return false;
        }
        Command::new("/usr/bin/security")
            .args(["verify-cert", "-c"])
            .arg(&cert_path)
            .args(["-p", "ssl", "-n", "localhost"])
            .status()
            .is_ok_and(|s| s.success())
    }

    pub fn trust_safari_cert() -> Result<bool, String> {
        let (ca_path, _, _) =
            ensure_cert_files().ok_or_else(|| "Could not generate local TLS certificate".to_owned())?;
        if is_trusted() {
            return Ok(true);
        }
        let home = std::env::var_os("HOME").ok_or_else(|| "HOME unavailable".to_owned())?;
        let keychain = PathBuf::from(home)
            .join("Library")
            .join("Keychains")
            .join("login.keychain-db");
        let status = Command::new("/usr/bin/security")
            .args(["add-trusted-cert", "-r", "trustRoot", "-k"])
            .arg(&keychain)
            .arg(&ca_path)
            .status()
            .map_err(|e| e.to_string())?;
        if !status.success() {
            return Err("Certificate trust was cancelled or denied".into());
        }
        Ok(is_trusted())
    }

    pub fn revoke_safari_cert() -> Result<bool, String> {
        let Some(dir) = tls_dir() else {
            return Ok(false);
        };
        let ca_path = dir.join("ca.pem");
        if !ca_path.exists() || !is_trusted() {
            return Ok(false);
        }
        let status = Command::new("/usr/bin/security")
            .args(["remove-trusted-cert"])
            .arg(&ca_path)
            .status()
            .map_err(|e| e.to_string())?;
        if !status.success() {
            return Err("Certificate trust removal was cancelled or denied".into());
        }
        Ok(is_trusted())
    }
}

async fn bind_plain_loopback(port: u16, state: Arc<BridgeState>) -> bool {
    let mut bound = false;
    for addr in [format!("127.0.0.1:{port}"), format!("[::1]:{port}")] {
        if let Ok(listener) = TcpListener::bind(&addr).await {
            bound = true;
            let state_clone = state.clone();
            tokio::spawn(async move {
                while let Ok((stream, _)) = listener.accept().await {
                    let _ = stream.set_nodelay(true);
                    let s = state_clone.clone();
                    tokio::spawn(async move {
                        serve_stream(stream, s).await;
                    });
                }
            });
        }
    }
    if bound {
        *state.http_port.lock().await = Some(port);
    }
    bound
}

#[cfg(all(target_os = "macos", not(feature = "mac-app-store")))]
async fn bind_tls_loopback(port: u16, state: Arc<BridgeState>) -> bool {
    let Some(acceptor) = macos_tls::load_acceptor() else {
        return false;
    };
    let mut bound = false;
    for addr in [format!("127.0.0.1:{port}"), format!("[::1]:{port}")] {
        if let Ok(listener) = TcpListener::bind(&addr).await {
            bound = true;
            let state_clone = state.clone();
            let acceptor_clone = acceptor.clone();
            tokio::spawn(async move {
                while let Ok((stream, _)) = listener.accept().await {
                    let _ = stream.set_nodelay(true);
                    let s = state_clone.clone();
                    let acc = acceptor_clone.clone();
                    tokio::spawn(async move {
                        if let Ok(tls_stream) = acc.accept(stream).await {
                            serve_stream(tls_stream, s).await;
                        }
                    });
                }
            });
        }
    }
    if bound {
        *state.tls_port.lock().await = Some(port);
    }
    bound
}

/// Start the embedded loopback Bluetooth bridge in the background (non-fatal if port is occupied).
pub fn start() {
    #[cfg(feature = "mac-app-store")]
    return;

    #[cfg(not(feature = "mac-app-store"))]
    {
        if BRIDGE.started.swap(true, Ordering::AcqRel) {
            return;
        }
        let state = BRIDGE.clone();
        tauri::async_runtime::spawn(async move {
            let http_port = std::env::var("CUBEROOT_LOCAL_BLE_PORT")
                .ok()
                .and_then(|v| v.parse::<u16>().ok())
                .unwrap_or(DEFAULT_HTTP_PORT);
            let _ = bind_plain_loopback(http_port, state.clone()).await;

            #[cfg(target_os = "macos")]
            {
                let tls_port = std::env::var("CUBEROOT_LOCAL_BLE_TLS_PORT")
                    .ok()
                    .and_then(|v| v.parse::<u16>().ok())
                    .unwrap_or(DEFAULT_TLS_PORT);
                let _ = bind_tls_loopback(tls_port, state).await;
            }
        });
    }
}

/// Release any browser bridge scans and BLE peripheral connections on app shutdown.
pub fn shutdown() {
    #[cfg(not(feature = "mac-app-store"))]
    if BRIDGE.started.load(Ordering::Acquire) {
        let state = BRIDGE.clone();
        tauri::async_runtime::spawn(async move {
            state.shutdown().await;
        });
    }
}

#[tauri::command]
pub async fn ble_bridge_status() -> Result<Value, String> {
    let http_port = *BRIDGE.http_port.lock().await;
    let tls_port = *BRIDGE.tls_port.lock().await;
    #[cfg(all(target_os = "macos", not(feature = "mac-app-store")))]
    let safari_trusted = tauri::async_runtime::spawn_blocking(macos_tls::is_trusted)
        .await
        .unwrap_or(false);
    #[cfg(not(all(target_os = "macos", not(feature = "mac-app-store"))))]
    let safari_trusted = false;
    Ok(json!({
        "running": http_port.is_some() || tls_port.is_some(),
        "httpPort": http_port,
        "tlsPort": tls_port,
        "safariTrusted": safari_trusted,
    }))
}

#[tauri::command]
pub async fn ble_bridge_trust_safari_cert() -> Result<bool, String> {
    #[cfg(all(target_os = "macos", not(feature = "mac-app-store")))]
    {
        let trusted = tauri::async_runtime::spawn_blocking(macos_tls::trust_safari_cert)
            .await
            .map_err(|e| e.to_string())??;
        if trusted && BRIDGE.tls_port.lock().await.is_none() {
            let tls_port = std::env::var("CUBEROOT_LOCAL_BLE_TLS_PORT")
                .ok()
                .and_then(|v| v.parse::<u16>().ok())
                .unwrap_or(DEFAULT_TLS_PORT);
            let _ = bind_tls_loopback(tls_port, BRIDGE.clone()).await;
        }
        Ok(trusted)
    }
    #[cfg(not(all(target_os = "macos", not(feature = "mac-app-store"))))]
    {
        Ok(false)
    }
}

#[tauri::command]
pub async fn ble_bridge_revoke_safari_cert() -> Result<bool, String> {
    #[cfg(all(target_os = "macos", not(feature = "mac-app-store")))]
    {
        tauri::async_runtime::spawn_blocking(macos_tls::revoke_safari_cert)
            .await
            .map_err(|e| e.to_string())?
    }
    #[cfg(not(all(target_os = "macos", not(feature = "mac-app-store"))))]
    {
        Ok(false)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio::net::TcpStream;

    #[test]
    fn origin_allowlist_permits_cuberoot_and_loopback_only() {
        assert!(is_allowed_origin(Some("http://localhost:3000")));
        assert!(is_allowed_origin(Some("http://127.0.0.1:3000")));
        assert!(is_allowed_origin(Some("https://cuberoot.me")));
        assert!(is_allowed_origin(Some("https://www.cuberoot.me")));
        assert!(is_allowed_origin(Some("https://next.cuberoot.me")));
        assert!(is_allowed_origin(Some("https://dev.cuberoot.me")));
        assert!(is_allowed_origin(Some("https://dev-ruimin-macbook-pro.cuberoot.me")));

        assert!(!is_allowed_origin(None));
        assert!(!is_allowed_origin(Some("")));
        assert!(!is_allowed_origin(Some("https://evil.example")));
        assert!(!is_allowed_origin(Some("https://cuberoot.me.evil.com")));
        assert!(!is_allowed_origin(Some("http://cuberoot.me")));
        assert!(!is_allowed_origin(Some("https://localhost:3000")));
    }

    #[test]
    fn websocket_accept_matches_rfc6455_vector() {
        assert_eq!(
            websocket_accept_key("dGhlIHNhbXBsZSBub25jZQ=="),
            "s3pPLMBiTxaQ9kYGzzhZRbK+xOo="
        );
    }

    #[test]
    fn http_health_and_origin_enforcement_work_over_loopback() {
        let rt = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .unwrap();
        rt.block_on(async {
            let state = Arc::new(BridgeState::default());
            let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
            let addr = listener.local_addr().unwrap();
            *state.http_port.lock().await = Some(addr.port());
            let server_state = state.clone();
            let server = tokio::spawn(async move {
                for _ in 0..3 {
                    let (stream, _) = listener.accept().await.unwrap();
                    let s = server_state.clone();
                    tokio::spawn(async move { serve_stream(stream, s).await });
                }
            });

            // 1. Allowed Origin GET /health
            let mut client = TcpStream::connect(addr).await.unwrap();
            client
                .write_all(b"GET /health HTTP/1.1\r\nHost: 127.0.0.1\r\nOrigin: https://cuberoot.me\r\n\r\n")
                .await
                .unwrap();
            let mut resp = String::new();
            client.read_to_string(&mut resp).await.unwrap();
            assert!(resp.starts_with("HTTP/1.1 200 OK\r\n"));
            assert!(resp.contains("Access-Control-Allow-Origin: https://cuberoot.me"));
            assert!(resp.contains(r#""source":"desktop-app""#));

            // 2. Private Network Access preflight OPTIONS
            let mut pna_client = TcpStream::connect(addr).await.unwrap();
            pna_client
                .write_all(
                    b"OPTIONS /health HTTP/1.1\r\nHost: 127.0.0.1\r\nOrigin: https://cuberoot.me\r\nAccess-Control-Request-Private-Network: true\r\n\r\n",
                )
                .await
                .unwrap();
            let mut pna_resp = String::new();
            pna_client.read_to_string(&mut pna_resp).await.unwrap();
            assert!(pna_resp.starts_with("HTTP/1.1 204 No Content\r\n"));
            assert!(pna_resp.contains("Access-Control-Allow-Private-Network: true"));

            // 3. Disallowed Origin rejected with 403
            let mut bad_client = TcpStream::connect(addr).await.unwrap();
            bad_client
                .write_all(b"GET /health HTTP/1.1\r\nHost: 127.0.0.1\r\nOrigin: https://evil.example\r\n\r\n")
                .await
                .unwrap();
            let mut bad_resp = String::new();
            bad_client.read_to_string(&mut bad_resp).await.unwrap();
            assert!(bad_resp.starts_with("HTTP/1.1 403 Forbidden\r\n"));

            let _ = server.await;
        });
    }

    #[test]
    fn websocket_upgrade_and_ping_pong_work_over_loopback() {
        let rt = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .unwrap();
        rt.block_on(async {
            let state = Arc::new(BridgeState::default());
            let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
            let addr = listener.local_addr().unwrap();
            let server_state = state.clone();
            let server = tokio::spawn(async move {
                let (stream, _) = listener.accept().await.unwrap();
                serve_stream(stream, server_state).await;
            });

            let mut client = TcpStream::connect(addr).await.unwrap();
            client
                .write_all(
                    b"GET /ws HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nOrigin: https://cuberoot.me\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n",
                )
                .await
                .unwrap();

            // Read 101 handshake headers
            let mut buf = Vec::new();
            let mut byte = [0u8; 1];
            while !buf.ends_with(b"\r\n\r\n") {
                client.read_exact(&mut byte).await.unwrap();
                buf.push(byte[0]);
            }
            let head = String::from_utf8(buf).unwrap();
            assert!(head.starts_with("HTTP/1.1 101 Switching Protocols\r\n"));
            assert!(head.contains("Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo="));

            // Read initial state event frame
            let mut h = [0u8; 2];
            client.read_exact(&mut h).await.unwrap();
            assert_eq!(h[0], 0x81);
            let len = (h[1] & 0x7f) as usize;
            let mut body = vec![0u8; len];
            client.read_exact(&mut body).await.unwrap();
            let initial: Value = serde_json::from_slice(&body).unwrap();
            assert_eq!(initial["event"], "state");

            // Send masked Ping ("hi") and expect unmasked Pong ("hi")
            let mask = [0x12u8, 0x34, 0x56, 0x78];
            let ping = [0x89u8, 0x82, mask[0], mask[1], mask[2], mask[3], b'h' ^ mask[0], b'i' ^ mask[1]];
            client.write_all(&ping).await.unwrap();
            let mut pong = [0u8; 4];
            client.read_exact(&mut pong).await.unwrap();
            assert_eq!(pong, [0x8A, 0x02, b'h', b'i']);

            // Send masked Close frame
            let close = [0x88u8, 0x80, mask[0], mask[1], mask[2], mask[3]];
            client.write_all(&close).await.unwrap();
            drop(client);
            let _ = server.await;
        });
    }
}
