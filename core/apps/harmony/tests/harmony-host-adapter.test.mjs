import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deflateSync } from 'node:zlib';

const observedFoldFrames = [];

// Resolve extensionless relative TypeScript imports from core/apps/harmony/src
// and stub the browser-only @cuberoot/timer-ui barrel so Node runs adapters directly.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@cuberoot/timer-ui') {
      return { url: 'cuberoot-test://timer-ui', shortCircuit: true };
    }
    if (context.parentURL?.startsWith('file://') && (specifier.startsWith('./') || specifier.startsWith('../'))) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) {
        return { url: candidate.href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === 'cuberoot-test://timer-ui') {
      return {
        format: 'module',
        shortCircuit: true,
        source: 'export function observeFoldFrame() { return (frame) => globalThis.__harmonyFoldFrames.push(frame); }',
      };
    }
    return nextLoad(url, context);
  },
});

globalThis.__harmonyFoldFrames = observedFoldFrames;

class FakeWindow extends EventTarget {
  cubeRootHarmony = undefined;
}

const fakeWindow = new FakeWindow();
globalThis.window = fakeWindow;

const { bridgeCall, harmonySecureStorage, readTimerSnapshot } = await import(
  pathToFileURL(fileURLToPath(new URL('../src/harmony-native.ts', import.meta.url))).href
);
const { addBackEventListener, addNetworkEventListener } = await import(
  pathToFileURL(fileURLToPath(new URL('../src/harmony-events.ts', import.meta.url))).href
);
const { HarmonyBleTransport } = await import(
  pathToFileURL(fileURLToPath(new URL('../src/harmony-ble-transport.ts', import.meta.url))).href
);

const ok = (value) => JSON.stringify(value === undefined ? { ok: true } : { ok: true, value });
const fail = () => JSON.stringify({ ok: false });

test('bridgeCall unwraps ok responses and rejects failed envelopes', async () => {
  assert.equal(await bridgeCall(Promise.resolve(ok(42))), 42);
  await assert.rejects(() => bridgeCall(Promise.resolve(fail())), /Harmony native operation failed/);
});

test('harmonySecureStorage forwards get/set/remove through native bridge', async () => {
  const store = new Map();
  fakeWindow.cubeRootHarmony = {
    secureGet: async (k) => ok(store.get(k) ?? null),
    secureSet: async (k, v) => { store.set(k, v); return ok(); },
    secureRemove: async (k) => { store.delete(k); return ok(); },
  };
  await harmonySecureStorage.setItem('session', 'abc');
  assert.equal(await harmonySecureStorage.getItem('session'), 'abc');
  await harmonySecureStorage.removeItem('session');
  assert.equal(await harmonySecureStorage.getItem('session'), null);
});

test('readTimerSnapshot decodes both deflate-compressed and plain snapshots', async () => {
  const rows = [['revision', 'r1'], ['solves:333', '[]']];
  const compressed = deflateSync(Buffer.from(JSON.stringify(rows), 'utf8')).toString('base64');
  const deflatedBridge = { timerRecords: async (arg) => arg === 'read:deflate' ? ok(compressed) : fail() };
  assert.deepEqual(await readTimerSnapshot(deflatedBridge), rows);

  const fallbackBridge = { timerRecords: async (arg) => arg === '' ? ok(rows) : fail() };
  assert.deepEqual(await readTimerSnapshot(fallbackBridge), rows);
});

test('HarmonyBleTransport handles scan, negotiated MTU, 32B/48B writes, notifications, and disconnect', async () => {
  const calls = [];
  let activeScanId = '';
  let activeConnectionId = '';
  fakeWindow.cubeRootHarmony = {
    bleInitialize: async () => { calls.push('init'); return ok(); },
    bleStartScan: async (id, prefixes, services) => {
      activeScanId = id;
      calls.push(['startScan', JSON.parse(prefixes), JSON.parse(services)]);
      return ok();
    },
    bleStopScan: async (id) => { calls.push(['stopScan', id]); return ok(); },
    bleConnect: async (deviceId, connectionId) => {
      activeConnectionId = connectionId;
      calls.push(['connect', deviceId]);
      return ok();
    },
    bleDisconnect: async (deviceId, connectionId) => {
      calls.push(['disconnect', deviceId, connectionId === activeConnectionId]);
      return ok();
    },
    bleGetMtu: async () => ok(247),
    bleGetServices: async () => ok([{ uuid: '0000180a-0000-1000-8000-00805f9b34fb', characteristics: [] }]),
    bleWrite: async (deviceId, service, charUuid, payloadJson) => {
      calls.push(['write', deviceId, service, charUuid, JSON.parse(payloadJson).length]);
      return ok();
    },
    bleSubscribe: async (deviceId, service, charUuid) => {
      calls.push(['subscribe', deviceId, service, charUuid]);
      return ok();
    },
    bleUnsubscribe: async (deviceId, service, charUuid) => {
      calls.push(['unsubscribe', deviceId, service, charUuid]);
      return ok();
    },
  };

  const transport = new HarmonyBleTransport();
  await transport.initialize();

  const seen = [];
  const stopScan = await transport.scanDevices(
    { namePrefixes: ['QY-QYSC', 'GAN'], excludedDeviceIds: ['EE:FF'], services: ['0000180a-0000-1000-8000-00805f9b34fb'] },
    (devices) => seen.push(devices),
  );
  fakeWindow.dispatchEvent(new CustomEvent('cuberoot:ble-scan', {
    detail: {
      id: activeScanId,
      devices: [{ id: 'ee:ff', name: 'GAN', rssi: -10, manufacturerData: [] }, { id: 'AA:BB', name: 'QY-QYSC-S-1234', rssi: -55, manufacturerData: [{ companyId: 0x0504, value: [1, 2, 3] }] }],
    },
  }));
  assert.equal(seen.length, 1);
  assert.equal(seen[0].length, 1);
  assert.equal(seen[0][0].name, 'QY-QYSC-S-1234');
  assert.deepEqual(Array.from(seen[0][0].manufacturerData.get(0x0504)), [1, 2, 3]);
  for (const name of ['', 'AA:BB']) {
    fakeWindow.dispatchEvent(new CustomEvent('cuberoot:ble-scan', {
      detail: { id: activeScanId, devices: [{ id: 'AA:BB', name, rssi: -47, manufacturerData: [] }] },
    }));
    assert.equal(seen.at(-1)[0].name, 'QY-QYSC-S-1234');
    assert.equal(seen.at(-1)[0].rssi, -47);
    assert.deepEqual(Array.from(seen.at(-1)[0].manufacturerData.get(0x0504)), [1, 2, 3]);
  }
  await stopScan();

  let disconnected = false;
  await transport.connect('AA:BB', () => { disconnected = true; });
  assert.equal(await transport.getMtu('AA:BB'), 247);

  // QiYi 32-byte hello & 48-byte reset payloads must pass through cleanly.
  await transport.write('AA:BB', '0000fff0-0000-1000-8000-00805f9b34fb', '0000fff6-0000-1000-8000-00805f9b34fb', new Uint8Array(32));
  await transport.write('AA:BB', '0000fff0-0000-1000-8000-00805f9b34fb', '0000fff6-0000-1000-8000-00805f9b34fb', new Uint8Array(48));
  assert.deepEqual(
    calls.filter((entry) => Array.isArray(entry) && entry[0] === 'write').map((entry) => entry[4]),
    [32, 48],
  );

  const notifications = [];
  const unsubscribe = await transport.subscribe('AA:BB', '0000fff0-0000-1000-8000-00805f9b34fb', '0000fff6-0000-1000-8000-00805f9b34fb', (view) => {
    notifications.push(Array.from(new Uint8Array(view.buffer)));
  });
  fakeWindow.dispatchEvent(new CustomEvent('cuberoot:ble-value', {
    detail: {
      deviceId: 'AA:BB',
      connectionId: activeConnectionId,
      service: '0000FFF0-0000-1000-8000-00805F9B34FB',
      characteristic: '0000FFF6-0000-1000-8000-00805F9B34FB',
      value: [0xfe, 0x10],
    },
  }));
  assert.deepEqual(notifications, [[0xfe, 0x10]]);
  await unsubscribe();

  fakeWindow.dispatchEvent(new CustomEvent('cuberoot:ble-disconnect', {
    detail: { deviceId: 'AA:BB', connectionId: activeConnectionId },
  }));
  assert.equal(disconnected, true);
  await assert.rejects(
    () => transport.write('AA:BB', '0000fff0-0000-1000-8000-00805f9b34fb', '0000fff6-0000-1000-8000-00805f9b34fb', new Uint8Array([1])),
    /No active Bluetooth connection/,
  );
});

test('harmony-events delivers back and network events and stops after removal', () => {
  let backs = 0;
  const statuses = [];
  const removeBack = addBackEventListener(() => { backs++; });
  const removeNet = addNetworkEventListener((connected) => { statuses.push(connected); });

  fakeWindow.dispatchEvent(new CustomEvent('cuberoot:back', { detail: true }));
  fakeWindow.dispatchEvent(new CustomEvent('cuberoot:network', { detail: true }));
  fakeWindow.dispatchEvent(new CustomEvent('cuberoot:network', { detail: false }));
  removeBack();
  removeNet();
  fakeWindow.dispatchEvent(new CustomEvent('cuberoot:back', { detail: true }));
  fakeWindow.dispatchEvent(new CustomEvent('cuberoot:network', { detail: true }));

  assert.equal(backs, 1);
  assert.deepEqual(statuses, [true, false]);

  fakeWindow.dispatchEvent(new CustomEvent('cuberoot:fold-frame', {
    detail: { width: 800, height: 600, expanded: true },
  }));
  assert.deepEqual(observedFoldFrames, [{ width: 800, height: 600, expanded: true }]);
});

test('binary export saves empty files, respects cancellation and limits IPC without spreading large chunks', async () => {
  const { exportHarmonyBlob } = await import('../src/harmony-native.ts');
  const parts = [];
  let allow = false;
  fakeWindow.cubeRootHarmony = {
    async exportPdfChunk(data, offset, size, filename) {
      assert.ok(data.length <= 65536);
      parts.push([data, offset, size, filename]);
      return ok(allow);
    },
  };
  await assert.rejects(exportHarmonyBlob(new Blob(), 'empty.csv'), { name: 'AbortError' });
  allow = true;
  await exportHarmonyBlob(new Blob(), 'empty.csv');
  assert.deepEqual(parts.splice(0), [['', 0, 0, 'empty.csv'], ['', 0, 0, 'empty.csv']]);
  const bytes = Uint8Array.from({length: 1024 * 1024 + 1}, (_, i) => i % 256);
  const saved = exportHarmonyBlob(new Blob([bytes]), 'a.zip');
  await assert.rejects(exportHarmonyBlob(new Blob(), 'b.zip'), /in progress/);
  await saved;
  const chunks = parts.map(([data, offset, size, filename], i) => {
    assert.deepEqual([offset, size, filename], [i * 49152, bytes.length, 'a.zip']);
    return Buffer.from(data, 'base64');
  });
  assert.deepEqual(Buffer.concat(chunks), Buffer.from(bytes));
});

test('timer import drains one file at a time across startup, page readiness, shares and interrupted reads', async () => {
  const { listenForTimerFiles } = await import('../src/timer-files.ts');
  const input = [ok({ data: 'AAE=', size: 4 }), ok({ data: '/v8=', size: 4 }), ok(null), fail(),
    ok({ data: 'AQ==', size: 128 * 1024 * 1024 + 1 }), ok({ data: 'YQ==', size: 1 })];
  const calls = [];
  const files = [];
  const signal = () => fakeWindow.dispatchEvent(new Event('cuberoot:timer-file'));
  const stop = listenForTimerFiles({
    async readTimerFileChunk(offset) {
      calls.push(offset);
      if (calls.length === 1) signal();
      return input.shift();
    },
  }, 128 * 1024 * 1024, file => files.push(file));
  const settle = () => new Promise(resolve => setImmediate(resolve));
  await settle();
  assert.deepEqual(calls, [0, 2, 0]);
  assert.equal(files.length, 1);
  assert.deepEqual(new Uint8Array(await files[0].arrayBuffer()), new Uint8Array([0, 1, 254, 255]));
  for (let i = 0; i < 3; i++) { signal(); await settle(); }
  assert.deepEqual(files.slice(1, 3), [null, null]);
  assert.equal(await files[3].text(), 'a');
  stop();
  signal();
  assert.equal(calls.length, 6);
});

test('direct cube requests carry advertised services, never optional GATT access', async () => {
  const advertised = '0000fff0-0000-1000-8000-00805f9b34fb';
  fakeWindow.cubeRootHarmony = {
    bleRequestDevice: async (names, services, excludedIds) => {
      assert.deepEqual(JSON.parse(excludedIds), ['EE:FF']);
      assert.deepEqual(JSON.parse(names), ['GAN', 'MG']);
      assert.deepEqual(JSON.parse(services), [advertised]);
      return ok({ id: 'unnamed', name: '', manufacturerData: [], rssi: -23 });
    },
  };
  const device = await new HarmonyBleTransport().requestDevice({
    namePrefixes: ['GAN', 'MG'], excludedDeviceIds: ['EE:FF'], services: [advertised], optionalServices: ['read-only-service'],
  });
  assert.equal(device.id, 'unnamed');
});
