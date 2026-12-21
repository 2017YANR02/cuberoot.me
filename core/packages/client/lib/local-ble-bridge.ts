'use client';

/**
 * Local desktop Bluetooth bridge client for browsers whose Web Bluetooth
 * chooser is unavailable (e.g. Antigravity built-in browser, macOS Safari,
 * and macOS/Windows Firefox).
 *
 * Production safety:
 * - Never probes localhost passively on page loads.
 * - Keep the browser chooser when available. On desktop localhost, a selected
 *   cube can still need an advertisement lookup before opening GATT.
 * - On macOS/Windows desktop browsers without `navigator.bluetooth` (Safari/Firefox),
 *   probes on demand only when the user opens a Bluetooth device surface.
 */

import { createElement } from 'react';
import type { ConnectionTrace } from './bluetooth/connection-log';
import { createRoot } from 'react-dom/client';
import type { TimerSmartCubeAvailableDevice } from '@cuberoot/timer-ui';
import { extractMacFromManufacturerData, macAdvSpecsForDevice } from '@/app/[lang]/timer/_lib/bluetooth/mac';
import { normalizeMac } from '@cuberoot/shared/timer/external/mac';
import { recordNativeBleDeviceMac } from '@/lib/installed-ble-bridge';
import { tr } from '@/i18n/tr';
import type {} from '@/app/[lang]/timer/_lib/bluetooth/driver';

const LOCAL_BLE_PORT = Number(process.env.NEXT_PUBLIC_LOCAL_BLE_PORT || 17654);
const LOCAL_BLE_TLS_PORT = Number(process.env.NEXT_PUBLIC_LOCAL_BLE_TLS_PORT || 17655);

interface BridgeEndpoint {
  http: string;
  ws: string;
}

const HTTP_ENDPOINT: BridgeEndpoint = {
  http: `http://127.0.0.1:${LOCAL_BLE_PORT}`,
  ws: `ws://127.0.0.1:${LOCAL_BLE_PORT}/ws`,
};

const HTTPS_ENDPOINT: BridgeEndpoint = {
  http: `https://localhost:${LOCAL_BLE_TLS_PORT}`,
  ws: `wss://localhost:${LOCAL_BLE_TLS_PORT}/ws`,
};

interface DiscoveredBridgeDevice {
  id: string;
  name: string;
  rssi?: number;
  macAddress?: string;
  manufacturerData: [number, number[]][];
}

interface BridgeCharacteristicInfo {
  uuid: string;
  properties: {
    read?: boolean;
    write?: boolean;
    writeWithoutResponse?: boolean;
    notify?: boolean;
    indicate?: boolean;
  };
}

interface BridgeServiceInfo {
  uuid: string;
  characteristics: BridgeCharacteristicInfo[];
}

interface BridgeConnectResult {
  macAddress?: string;
  services: BridgeServiceInfo[];
}

let bridgeAvailable = false;
let activeEndpoint: BridgeEndpoint = HTTP_ENDPOINT;
let lastProbeAt = 0;
let pendingProbe: Promise<boolean> | null = null;
const availabilityListeners = new Set<() => void>();

function setBridgeAvailable(next: boolean): void {
  if (next === bridgeAvailable) return;
  bridgeAvailable = next;
  for (const listener of availabilityListeners) listener();
}

function isMacOsDesktopBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent ?? '';
  const isIPadDesktopUA = navigator.platform === 'MacIntel' && (navigator.maxTouchPoints ?? 0) > 1;
  return /Macintosh|Mac OS X/i.test(ua) && !/iPad|iPhone|iPod/i.test(ua) && !isIPadDesktopUA;
}

function isSupportedDesktopBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (isMacOsDesktopBrowser()) return true;
  const ua = navigator.userAgent ?? '';
  return /Windows/i.test(ua) && !/Windows Phone|Android|Mobile/i.test(ua);
}

function isMacOsSafari(): boolean {
  if (!isMacOsDesktopBrowser()) return false;
  const ua = navigator.userAgent ?? '';
  return /Safari/i.test(ua) && !/Chrome\/|Chromium|CriOS|Edg|OPR\/|Opera|Firefox|FxiOS/i.test(ua);
}

function candidateEndpoints(): readonly BridgeEndpoint[] {
  if (typeof window === 'undefined') return [HTTP_ENDPOINT];
  if (window.location.protocol !== 'https:') return [HTTP_ENDPOINT];
  // WebKit/Safari blocks https:// -> http://127.0.0.1 and ws://127.0.0.1 as mixed content.
  if (isMacOsSafari()) return [HTTPS_ENDPOINT];
  return [HTTP_ENDPOINT, HTTPS_ENDPOINT];
}

export function isLocalBleBridgeEnabled(): boolean {
  if (process.env.NODE_ENV === 'test' || typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost'
    || host === '127.0.0.1'
    || /^(?:(?:www|next|dev(?:-[a-z0-9-]+)?)\.)?cuberoot\.me$/i.test(host);
}

export function shouldAutoProbeLocalBleBridge(): boolean {
  if (!isLocalBleBridgeEnabled()) return false;
  if (process.env.NODE_ENV === 'development' || isSupportedDesktopBrowser()) return true;
  try {
    return new URLSearchParams(window.location.search).get('ble') === 'local';
  } catch {
    return false;
  }
}

export function localBleBridgeAvailable(): boolean {
  return isLocalBleBridgeEnabled() && bridgeAvailable;
}

export function subscribeLocalBleBridge(listener: () => void): () => void {
  availabilityListeners.add(listener);
  return () => { availabilityListeners.delete(listener); };
}

async function checkEndpoint(endpoint: BridgeEndpoint): Promise<boolean> {
  try {
    const res = await fetch(`${endpoint.http}/health`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(450),
    });
    if (!res.ok) return false;
    const data = await res.json() as { ok?: unknown };
    return data?.ok === true;
  } catch {
    return false;
  }
}

export async function probeLocalBleBridge(force = false): Promise<boolean> {
  if (!isLocalBleBridgeEnabled()) return false;
  if (!force && bridgeAvailable && Date.now() - lastProbeAt < 3000) return true;
  if (pendingProbe) return pendingProbe;
  pendingProbe = (async () => {
    try {
      for (const endpoint of candidateEndpoints()) {
        if (await checkEndpoint(endpoint)) {
          activeEndpoint = endpoint;
          lastProbeAt = Date.now();
          setBridgeAvailable(true);
          return true;
        }
      }
      setBridgeAvailable(false);
      return false;
    } finally {
      pendingProbe = null;
    }
  })();
  return pendingProbe;
}

export function shouldPreferLocalBleBridge(): boolean {
  return isLocalBleBridgeEnabled() && new URLSearchParams(window.location.search).get('ble') === 'local';
}

const normalizeUuid = (value: string | number): string => typeof value === 'number'
  ? `${value.toString(16).padStart(8, '0')}-0000-1000-8000-00805f9b34fb`
  : value.toLowerCase();

function extractScanFilters(options: RequestDeviceOptions): {
  acceptAllDevices: boolean;
  namePrefixes: string[];
  services: string[];
} {
  const acceptAllDevices = Boolean((options as { acceptAllDevices?: boolean }).acceptAllDevices);
  const filters = (options as { filters?: BluetoothLEScanFilter[] }).filters ?? [];
  const namePrefixes = new Set<string>();
  const services = new Set<string>();
  for (const filter of filters) {
    if (filter.namePrefix) namePrefixes.add(filter.namePrefix);
    if (filter.name) namePrefixes.add(filter.name);
    for (const service of filter.services ?? []) services.add(normalizeUuid(service));
  }
  return {
    acceptAllDevices,
    namePrefixes: [...namePrefixes],
    services: [...services],
  };
}

function adapterStateMessage(state: string): string | null {
  switch (state) {
    case 'poweredOn':
      return null;
    case 'poweredOff':
      return tr({
        zh: '本机蓝牙已关闭，请在系统设置中打开蓝牙后重试。',
        en: 'Bluetooth is turned off. Enable Bluetooth in system settings and try again.',
      });
    case 'unauthorized':
      return tr({
        zh: '本机应用尚未获得系统蓝牙权限，请在系统隐私设置中允许蓝牙访问后重试。',
        en: 'Bluetooth permission was denied. Allow Bluetooth access in system privacy settings and try again.',
      });
    case 'unsupported':
      return tr({
        zh: '当前设备不支持低功耗蓝牙（BLE）。',
        en: 'This computer does not support Bluetooth Low Energy (BLE).',
      });
    default:
      return null;
  }
}

class LocalBleSocket {
  private ws: WebSocket | null = null;
  private nextId = 1;
  private pending = new Map<number, {
    resolve(value: unknown): void;
    reject(error: Error): void;
    timer: ReturnType<typeof setTimeout>;
  }>();
  private onEvent: (event: Record<string, unknown>) => void;
  private onUnexpectedClose: () => void;
  private intentionalClose = false;

  constructor(
    onEvent: (event: Record<string, unknown>) => void,
    onUnexpectedClose: () => void,
  ) {
    this.onEvent = onEvent;
    this.onUnexpectedClose = onUnexpectedClose;
  }

  get isOpen(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  async open(): Promise<void> {
    if (this.isOpen) return;
    this.intentionalClose = false;
    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(activeEndpoint.ws);
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        try { ws.close(); } catch { /* ignore */ }
        reject(new Error('Local BLE bridge connection timed out'));
      }, 2500);

      ws.onopen = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        this.ws = ws;
        resolve();
      };
      ws.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(new Error('Local BLE bridge is unavailable'));
      };
      ws.onmessage = (message) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(String(message.data)) as Record<string, unknown>;
        } catch {
          return;
        }
        if (typeof data.id === 'number') {
          const rpc = this.pending.get(data.id);
          if (!rpc) return;
          this.pending.delete(data.id);
          clearTimeout(rpc.timer);
          if (data.ok) rpc.resolve(data.value);
          else rpc.reject(new Error(typeof data.error === 'string' ? data.error : 'Bluetooth operation failed'));
          return;
        }
        this.onEvent(data);
      };
      ws.onclose = () => {
        if (this.ws === ws) this.ws = null;
        this.rejectAll(new Error('Local BLE bridge disconnected'));
        if (!this.intentionalClose) this.onUnexpectedClose();
      };
    });
  }

  call(command: Record<string, unknown>, timeoutMs = 15_000): Promise<unknown> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('Local BLE bridge not connected'));
    }
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('Bluetooth operation timed out'));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.ws!.send(JSON.stringify({ ...command, id }));
    });
  }

  close(): void {
    this.intentionalClose = true;
    const ws = this.ws;
    this.ws = null;
    this.rejectAll(new Error('Local BLE bridge closed'));
    if (ws && ws.readyState !== WebSocket.CLOSED) {
      try { ws.close(); } catch { /* ignore */ }
    }
  }

  private rejectAll(error: Error): void {
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.reject(error);
    }
    this.pending.clear();
  }
}

function bridgeDeviceMac(selected: DiscoveredBridgeDevice): string | null {
  const manufacturerData = new Map(
    selected.manufacturerData.map(([cic, bytes]) => [cic, new DataView(Uint8Array.from(bytes).buffer)]),
  );
  return normalizeMac(selected.macAddress)
    ?? normalizeMac(selected.id)
    ?? extractMacFromManufacturerData(manufacturerData, macAdvSpecsForDevice(selected.name));
}

/** The browser owns GATT. Only look up the selected cube's address. */
export async function lookupLocalCubeMac(device: BluetoothDevice, trace?: ConnectionTrace): Promise<string | null> {
  const name = device.name?.trim();
  const suffix = name?.match(/[_-]([0-9a-f]{4,6})$/i)?.[1]?.toUpperCase();
  if (!name || !suffix || !isLocalBleBridgeEnabled() || !isSupportedDesktopBrowser()
    || !['localhost', '127.0.0.1'].includes(window.location.hostname)
    || typeof navigator.bluetooth?.requestDevice !== 'function' || shouldPreferLocalBleBridge()) {
    trace?.('mac.local.skipped');
    return null;
  }
  const connected = !!device.gatt?.connected;
  if (connected && !isMacOsDesktopBrowser()) return null;
  trace?.('mac.local.start', { connected });
  if (!await probeLocalBleBridge()) {
    trace?.('mac.local.unavailable');
    return null;
  }

  let seen = 0;
  const candidates = new Set<string>();
  const socket = new LocalBleSocket(event => {
    if (event.event !== 'device' || event.name !== name || typeof event.id !== 'string') return;
    seen++;
    const mac = bridgeDeviceMac({
      name, id: event.id,
      macAddress: typeof event.macAddress === 'string' ? event.macAddress : undefined,
      manufacturerData: Array.isArray(event.manufacturerData) ? event.manufacturerData : [],
    });
    if (seen === 1 || (mac && !candidates.has(mac))) {
      trace?.('mac.local.device', { deviceId: event.id, name, mac });
    }
    if (mac && mac !== '00:00:00:00:00:00' && mac.replaceAll(':', '').endsWith(suffix)) candidates.add(mac);
  }, () => {});
  try {
    await socket.open();
    if (connected) {
      const value = await socket.call({ op: 'connectedCubeMac', name }, 2500);
      const mac = typeof value === 'string' ? normalizeMac(value) : null;
      trace?.('mac.local.connected', { name, mac });
      return mac && mac !== '00:00:00:00:00:00' && mac.replaceAll(':', '').endsWith(suffix) ? mac : null;
    }
    await socket.call({ op: 'scanStart', namePrefixes: [name] }, 1500);
    await new Promise(resolve => setTimeout(resolve, 1200));
    trace?.('mac.local.result', { seen, matches: candidates.size });
    return candidates.size === 1 ? [...candidates][0] : null;
  } catch (error) {
    trace?.('mac.local.failed', {}, error);
    return null;
  } finally {
    // Closing a scan-only socket releases its scan without touching other clients.
    socket.close();
  }
}

let pickerOpen = false;
export const localBlePickerOpen = () => pickerOpen;
function setPickerOpen(open: boolean) {
  pickerOpen = open;
  for (const listener of availabilityListeners) listener();
}

async function pickLocalBleDeviceUi(
  socket: LocalBleSocket,
  options: RequestDeviceOptions,
): Promise<DiscoveredBridgeDevice | null> {
  const { default: LocalBleDevicePicker } = await import('@/components/LocalBleDevicePicker');
  return new Promise((resolve) => {
    const filters = extractScanFilters(options);
    const host = document.createElement('div');
    host.setAttribute('data-no-timer', '');
    document.body.appendChild(host);
    const root = createRoot(host);

    const discovered = new Map<string, DiscoveredBridgeDevice>();
    let showAll = filters.acceptAllDevices;
    let scanning = true;
    let error: string | null = null;
    let settled = false;
    let scanTimer: ReturnType<typeof setTimeout> | null = null;

    const sortedDevices = (): TimerSmartCubeAvailableDevice[] => [...discovered.values()]
      .sort((a, b) => (b.rssi ?? -999) - (a.rssi ?? -999) || a.name.localeCompare(b.name))
      .map((item) => ({
        id: item.id,
        name: item.name || item.macAddress || item.id,
        rssi: item.rssi,
      }));

    const finish = (selected: DiscoveredBridgeDevice | null) => {
      if (settled) return;
      settled = true;
      if (scanTimer) clearTimeout(scanTimer);
      void socket.call({ op: 'scanStop' }, 2000).catch(() => {});
      root.unmount();
      host.remove();
      resolve(selected);
    };

    const render = () => {
      if (settled) return;
      root.render(createElement(LocalBleDevicePicker, {
        devices: sortedDevices(),
        scanning,
        showAll,
        error,
        onSelect: (deviceId: string) => {
          finish(discovered.get(deviceId) ?? null);
        },
        onRescan: () => { void startScan(showAll); },
        onToggleShowAll: () => {
          showAll = !showAll;
          discovered.clear();
          void startScan(showAll);
        },
        onCancel: () => finish(null),
      }));
    };

    const startScan = async (acceptAll: boolean) => {
      if (settled) return;
      if (scanTimer) clearTimeout(scanTimer);
      error = null;
      scanning = true;
      render();
      try {
        await socket.call({
          op: 'scanStart',
          acceptAllDevices: acceptAll,
          namePrefixes: acceptAll ? [] : filters.namePrefixes,
          services: acceptAll ? [] : filters.services,
        });
        scanTimer = setTimeout(() => {
          scanning = false;
          void socket.call({ op: 'scanStop' }, 2000).catch(() => {});
          render();
        }, 12_000);
      } catch (err) {
        scanning = false;
        error = err instanceof Error ? err.message : tr({ zh: '扫描失败', en: 'Scan failed' });
        render();
      }
    };

    // Attach temporary event listeners for picker scanning.
    pickerEventSink = (event) => {
      if (settled) return;
      if (event.event === 'state' && typeof event.state === 'string') {
        const msg = adapterStateMessage(event.state);
        if (msg) {
          error = msg;
          scanning = false;
          render();
        }
        return;
      }
      if (event.event !== 'device' || typeof event.id !== 'string') return;
      const existing = discovered.get(event.id);
      const name = typeof event.name === 'string' && event.name.trim()
        ? event.name.trim()
        : existing?.name ?? '';
      const rssi = typeof event.rssi === 'number' ? event.rssi : existing?.rssi;
      const macAddress = typeof event.macAddress === 'string' ? event.macAddress : existing?.macAddress;
      const manufacturerData = Array.isArray(event.manufacturerData)
        ? event.manufacturerData as [number, number[]][]
        : existing?.manufacturerData ?? [];
      discovered.set(event.id, { id: event.id, name, rssi, macAddress, manufacturerData });
      render();
    };

    pickerCloseSink = () => {
      finish(null);
    };

    render();
    void (async () => {
      try {
        const status = await socket.call({ op: 'status' }, 4000) as { state?: string } | undefined;
        const msg = status?.state ? adapterStateMessage(status.state) : null;
        if (msg) {
          error = msg;
          scanning = false;
          render();
          return;
        }
      } catch { /* proceed to scanStart which reports its own error */ }
      await startScan(showAll);
    })();
  });
}

let pickerEventSink: ((event: Record<string, unknown>) => void) | null = null;
let pickerCloseSink: (() => void) | null = null;

function createLocalBleDevice(
  selected: DiscoveredBridgeDevice,
  initialSocket: LocalBleSocket,
  attachHandlers: (
    onEvent: (event: Record<string, unknown>) => void,
    onUnexpectedClose: () => void,
  ) => void,
): BluetoothDevice {
  const device = new EventTarget() as BluetoothDevice;
  Object.defineProperties(device, {
    id: { value: selected.id },
    name: { value: selected.name },
  });

  const recordMac = (rawMac?: string) => {
    const mac = normalizeMac(rawMac) ?? bridgeDeviceMac(selected);
    if (mac && mac !== '00:00:00:00:00:00') recordNativeBleDeviceMac(device, mac);
  };
  recordMac();

  let socket = initialSocket;
  let connected = false;
  let generation = 0;
  let services: BluetoothRemoteGATTService[] = [];
  const characteristics = new Map<string, BluetoothRemoteGATTCharacteristic>();
  const values = new Map<string, DataView>();

  const handleBridgeEvent = (event: Record<string, unknown>) => {
    if (event.deviceId !== selected.id) return;
    if (event.event === 'disconnected') {
      if (!connected) return;
      generation++;
      connected = false;
      device.dispatchEvent(new Event('gattserverdisconnected'));
      return;
    }
    if (event.event === 'value'
      && typeof event.service === 'string'
      && typeof event.characteristic === 'string'
      && Array.isArray(event.bytes)) {
      const key = `${event.service.toLowerCase()}/${event.characteristic.toLowerCase()}`;
      const characteristic = characteristics.get(key);
      if (!characteristic) return;
      values.set(key, new DataView(Uint8Array.from(event.bytes as number[]).buffer));
      characteristic.dispatchEvent(new Event('characteristicvaluechanged'));
    }
  };

  const handleSocketDrop = () => {
    if (!connected) return;
    generation++;
    connected = false;
    device.dispatchEvent(new Event('gattserverdisconnected'));
  };

  attachHandlers(handleBridgeEvent, handleSocketDrop);

  const onPageHide = () => {
    socket.close();
  };
  window.addEventListener('pagehide', onPageHide);

  const ensureSocket = async (): Promise<LocalBleSocket> => {
    if (socket.isOpen) return socket;
    const next = new LocalBleSocket(handleBridgeEvent, handleSocketDrop);
    await next.open();
    socket = next;
    return socket;
  };

  const server: BluetoothRemoteGATTServer = {
    device,
    get connected() { return connected; },
    async connect() {
      if (connected) return server;
      const attempt = ++generation;
      const activeSocket = await ensureSocket();
      const result = await activeSocket.call(
        { op: 'connect', deviceId: selected.id },
        20_000,
      ) as BridgeConnectResult;
      if (attempt !== generation) throw new Error('Bluetooth connection cancelled');
      if (result.macAddress) recordMac(result.macAddress);
      characteristics.clear();
      values.clear();
      services = (result.services ?? []).map((description) => {
        const serviceUuid = description.uuid.toLowerCase();
        const service: BluetoothRemoteGATTService = {
          uuid: serviceUuid,
          device,
          async getCharacteristic(id) {
            const list = await service.getCharacteristics(id);
            if (!list[0]) throw new Error('Bluetooth characteristic unavailable');
            return list[0];
          },
          async getCharacteristics(id) {
            const targetUuid = id === undefined ? undefined : normalizeUuid(id);
            return description.characteristics
              .filter((c) => targetUuid === undefined || c.uuid.toLowerCase() === targetUuid)
              .map((c) => {
                const characteristicId = c.uuid.toLowerCase();
                const key = `${serviceUuid}/${characteristicId}`;
                const existing = characteristics.get(key);
                if (existing) return existing;
                const characteristic = new EventTarget() as BluetoothRemoteGATTCharacteristic;
                const params = {
                  deviceId: selected.id,
                  service: serviceUuid,
                  characteristic: characteristicId,
                };
                const write = async (value: BufferSource) => {
                  const bytes = ArrayBuffer.isView(value)
                    ? new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
                    : new Uint8Array(value);
                  await socket.call({ op: 'write', ...params, bytes: Array.from(bytes) });
                };
                Object.defineProperties(characteristic, {
                  uuid: { value: characteristicId },
                  service: { value: service },
                  properties: { value: c.properties },
                  value: { get: () => values.get(key) },
                });
                Object.assign(characteristic, {
                  async readValue() {
                    const bytes = await socket.call({ op: 'read', ...params }) as number[];
                    const view = new DataView(Uint8Array.from(bytes).buffer);
                    values.set(key, view);
                    return view;
                  },
                  writeValue: write,
                  writeValueWithResponse: write,
                  writeValueWithoutResponse: write,
                  async startNotifications() {
                    await socket.call({ op: 'subscribe', ...params });
                    return characteristic;
                  },
                  async stopNotifications() {
                    if (socket.isOpen) await socket.call({ op: 'unsubscribe', ...params });
                    return characteristic;
                  },
                });
                characteristics.set(key, characteristic);
                return characteristic;
              });
          },
        };
        return service;
      });
      connected = true;
      return server;
    },
    disconnect() {
      generation++;
      const wasConnected = connected;
      connected = false;
      window.removeEventListener('pagehide', onPageHide);
      if (socket.isOpen) {
        void socket.call({ op: 'disconnect', deviceId: selected.id }, 4000)
          .catch(() => {})
          .finally(() => socket.close());
      } else {
        socket.close();
      }
      if (wasConnected) {
        device.dispatchEvent(new Event('gattserverdisconnected'));
      }
    },
    async getPrimaryService(id) {
      const targetUuid = normalizeUuid(id);
      const service = services.find((s) => s.uuid === targetUuid);
      if (!service) throw new Error('Bluetooth service unavailable');
      return service;
    },
    async getPrimaryServices(id) {
      if (id === undefined) return services;
      const targetUuid = normalizeUuid(id);
      return services.filter((s) => s.uuid === targetUuid);
    },
  };

  Object.defineProperty(device, 'gatt', { value: server });
  return device;
}

export async function requestLocalBleDevice(
  options: RequestDeviceOptions,
): Promise<BluetoothDevice | null> {
  let activeEventHandler: ((event: Record<string, unknown>) => void) | null = null;
  let activeCloseHandler: (() => void) | null = null;

  const socket = new LocalBleSocket(
    (event) => {
      if (activeEventHandler) activeEventHandler(event);
      else pickerEventSink?.(event);
    },
    () => {
      if (activeCloseHandler) activeCloseHandler();
      else pickerCloseSink?.();
    },
  );

  await socket.open();
  let selected: DiscoveredBridgeDevice | null = null;
  try {
    setPickerOpen(true);
    selected = await pickLocalBleDeviceUi(socket, options);
  } finally {
    setPickerOpen(false);
    pickerEventSink = null;
    pickerCloseSink = null;
  }

  if (!selected) {
    socket.close();
    return null;
  }

  return createLocalBleDevice(selected, socket, (onEvent, onClose) => {
    activeEventHandler = onEvent;
    activeCloseHandler = onClose;
  });
}
