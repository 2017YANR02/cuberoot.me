#!/usr/bin/env node
/**
 * Local macOS CoreBluetooth HTTP/WebSocket bridge for local development browsers
 * whose Web Bluetooth device chooser is unavailable (e.g. Antigravity built-in
 * browser, macOS Safari).
 *
 * Strictly bound to 127.0.0.1 and restricted to local / dev preview origins.
 */
import { spawn, execFile, execFileSync, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createHash, createPrivateKey, randomBytes, X509Certificate } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import { homedir } from 'node:os';
import type { Duplex } from 'node:stream';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

export const DEFAULT_LOCAL_BLE_PORT = 17654;
export const DEFAULT_LOCAL_BLE_TLS_PORT = 17655;
const LAUNCH_AGENT_LABEL = 'me.cuberoot.local-ble-bridge';
const WINDOWS_RUN_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const WINDOWS_RUN_VALUE = 'CubeRootLocalBleBridge';
const LOCAL_CA_NAME = 'CubeRoot Local Bluetooth Bridge CA';
const WS_MAGIC_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_WS_PAYLOAD_BYTES = 256 * 1024;
const HELPER_RPC_TIMEOUT_MS = 15_000;

function resolveCacheDir(): string {
  if (process.platform === 'darwin') {
    return join(homedir(), 'Library', 'Caches', 'CubeRoot', 'local-ble-bridge');
  }
  if (process.platform === 'win32') {
    return join(process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'CubeRoot', 'local-ble-bridge');
  }
  return join(process.env.XDG_CACHE_HOME || join(homedir(), '.cache'), 'cuberoot', 'local-ble-bridge');
}

function resolveTlsDir(): string {
  if (process.platform === 'darwin') {
    return join(homedir(), 'Library', 'Application Support', 'CubeRoot', 'local-ble-bridge', 'tls');
  }
  if (process.platform === 'win32') {
    return join(process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'CubeRoot', 'local-ble-bridge', 'tls');
  }
  return join(process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share'), 'cuberoot', 'local-ble-bridge', 'tls');
}

const swiftSourcePath = join(import.meta.dirname, 'local-ble-helper.swift');
const rustCrateDir = join(import.meta.dirname, 'local-ble-helper-rs');
const rustManifestPath = join(rustCrateDir, 'Cargo.toml');
const rustMainPath = join(rustCrateDir, 'src', 'main.rs');
const cacheDir = resolveCacheDir();
const tlsDir = resolveTlsDir();
const helperBinPath = join(cacheDir, process.platform === 'win32' ? 'local-ble-helper.exe' : 'local-ble-helper');
const helperHashPath = join(cacheDir, 'local-ble-helper.sha256');
const helperPlistPath = join(cacheDir, 'local-ble-helper-Info.plist');

const INFO_PLIST = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleIdentifier</key>
  <string>me.cuberoot.local-ble-helper</string>
  <key>CFBundleName</key>
  <string>CubeRoot Local BLE Helper</string>
  <key>NSBluetoothAlwaysUsageDescription</key>
  <string>CubeRoot local dev bridge uses Bluetooth to connect smart cubes and Bluetooth timers.</string>
</dict>
</plist>
`;

export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
      return true;
    }
    if (
      parsed.protocol === 'https:'
      && /^(?:(?:www|next|dev(?:-[a-z0-9-]+)?)\.)?cuberoot\.me$/i.test(parsed.hostname)
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// A cube can stop advertising as soon as Chrome opens GATT. macOS still
// reports its address while connected. Only return the selected cube, never
// the Bluetooth inventory or the address of another peripheral.
async function connectedCubeMac(name: unknown, origin: string | undefined): Promise<string | null> {
  if (process.platform !== 'darwin' || !origin || !isAllowedOrigin(origin)
    || new URL(origin).protocol !== 'http:' || typeof name !== 'string') return null;
  const suffix = /^(?:GAN|MG|AiCube)[a-z0-9 -]*[_-]([0-9a-f]{4,6})$/i.exec(name)?.[1].toUpperCase();
  if (!suffix) return null;
  const { stdout } = await promisify(execFile)('/usr/sbin/system_profiler',
    ['SPBluetoothDataType', '-json'], { timeout: 2000 });
  const report = JSON.parse(stdout) as {
    SPBluetoothDataType?: { device_connected?: Record<string, { device_address?: string }>[] }[];
  };
  const matches = new Set<string>();
  for (const adapter of report.SPBluetoothDataType ?? []) {
    for (const entry of adapter.device_connected ?? []) {
      const mac = entry[name]?.device_address?.toUpperCase();
      if (mac && /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(mac) && mac !== '00:00:00:00:00:00'
        && mac.replaceAll(':', '').endsWith(suffix)) matches.add(mac);
    }
  }
  return matches.size === 1 ? [...matches][0] : null;
}

function ensureHelperBinary(): string {
  if (process.platform === 'darwin') {
    const source = readFileSync(swiftSourcePath, 'utf8');
    const hash = createHash('sha256')
      .update('darwin-swift')
      .update(source)
      .update(INFO_PLIST)
      .digest('hex');
    if (existsSync(helperBinPath) && existsSync(helperHashPath) && readFileSync(helperHashPath, 'utf8').trim() === hash) {
      return helperBinPath;
    }
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(helperPlistPath, INFO_PLIST, 'utf8');
    execFileSync('/usr/bin/swiftc', [
      '-O',
      swiftSourcePath,
      '-framework', 'CoreBluetooth',
      '-framework', 'Foundation',
      '-Xlinker', '-sectcreate',
      '-Xlinker', '__TEXT',
      '-Xlinker', '__info_plist',
      '-Xlinker', helperPlistPath,
      '-o', helperBinPath,
    ], { stdio: 'inherit' });
    execFileSync('/usr/bin/codesign', ['--force', '--sign', '-', helperBinPath], { stdio: 'pipe' });
    writeFileSync(helperHashPath, `${hash}\n`, 'utf8');
    return helperBinPath;
  }

  if (process.platform === 'win32' || process.platform === 'linux') {
    const cargoToml = readFileSync(rustManifestPath, 'utf8');
    const mainRs = readFileSync(rustMainPath, 'utf8');
    const hash = createHash('sha256')
      .update(`${process.platform}-${process.arch}-rust`)
      .update(cargoToml)
      .update(mainRs)
      .digest('hex');
    if (existsSync(helperBinPath) && existsSync(helperHashPath) && readFileSync(helperHashPath, 'utf8').trim() === hash) {
      return helperBinPath;
    }
    mkdirSync(cacheDir, { recursive: true });
    const targetDir = join(cacheDir, 'rs-target');
    const cargoBin = process.platform === 'win32' ? 'cargo.exe' : 'cargo';
    try {
      execFileSync(cargoBin, [
        'build',
        '--release',
        '--manifest-path', rustManifestPath,
        '--target-dir', targetDir,
      ], { stdio: 'inherit', windowsHide: true });
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        throw new Error('Rust/Cargo is required to build the local BLE helper (install from https://rustup.rs).');
      }
      throw error;
    }
    const builtName = process.platform === 'win32'
      ? 'cuberoot-local-ble-helper.exe'
      : 'cuberoot-local-ble-helper';
    copyFileSync(join(targetDir, 'release', builtName), helperBinPath);
    writeFileSync(helperHashPath, `${hash}\n`, 'utf8');
    return helperBinPath;
  }

  throw new Error(`Local BLE bridge is not supported on platform: ${process.platform}`);
}

interface LocalTlsMaterial {
  caPath: string;
  certPath: string;
  keyPath: string;
  cert: Buffer;
  key: Buffer;
}

function runOpenssl(args: string[]): void {
  const bin = existsSync('/usr/bin/openssl') ? '/usr/bin/openssl' : 'openssl';
  execFileSync(bin, args, { cwd: tlsDir, stdio: ['ignore', 'ignore', 'pipe'], timeout: 30_000 });
}

function ensureLocalTlsCert(): LocalTlsMaterial | null {
  if (process.platform !== 'darwin') return null;
  try {
    mkdirSync(tlsDir, { recursive: true, mode: 0o700 });
    const caPath = join(tlsDir, 'ca.pem');
    const caKeyPath = join(tlsDir, 'ca.key');
    const certPath = join(tlsDir, 'server.pem');
    const keyPath = join(tlsDir, 'server.key');

    let validCa = false;
    if (existsSync(caPath) && existsSync(caKeyPath)) {
      try {
        const ca = new X509Certificate(readFileSync(caPath));
        validCa = ca.ca
          && ca.checkPrivateKey(createPrivateKey(readFileSync(caKeyPath)))
          && Date.parse(ca.validTo) - Date.now() > 60 * 86_400_000;
      } catch { validCa = false; }
    }
    if (!validCa) {
      writeFileSync(
        join(tlsDir, 'ca.cnf'),
        `[req]\nprompt=no\ndistinguished_name=dn\nx509_extensions=ca\n[dn]\nCN=${LOCAL_CA_NAME}\n[ca]\nbasicConstraints=critical,CA:true,pathlen:0\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\n`,
        { mode: 0o600 },
      );
      runOpenssl([
        'req', '-new', '-x509', '-newkey', 'rsa:3072', '-nodes', '-sha256', '-days', '3650',
        '-config', 'ca.cnf', '-keyout', 'ca.key', '-out', 'ca.pem',
      ]);
      chmodSync(caKeyPath, 0o600);
    }

    const root = new X509Certificate(readFileSync(caPath));
    let validLeaf = false;
    if (existsSync(certPath) && existsSync(keyPath)) {
      try {
        const leaf = new X509Certificate(readFileSync(certPath));
        validLeaf = Boolean(leaf.checkHost('localhost'))
          && Boolean(leaf.checkIP('127.0.0.1'))
          && leaf.verify(root.publicKey)
          && leaf.checkPrivateKey(createPrivateKey(readFileSync(keyPath)))
          && Date.parse(leaf.validTo) - Date.now() > 30 * 86_400_000;
      } catch { validLeaf = false; }
    }
    if (!validLeaf) {
      writeFileSync(
        join(tlsDir, 'server.cnf'),
        '[req]\nprompt=no\ndistinguished_name=dn\n[dn]\nCN=localhost\n[tls]\nbasicConstraints=critical,CA:false\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1\n',
        { mode: 0o600 },
      );
      runOpenssl([
        'req', '-new', '-newkey', 'rsa:2048', '-nodes', '-sha256',
        '-config', 'server.cnf', '-keyout', 'server.key', '-out', 'server.csr',
      ]);
      runOpenssl([
        'x509', '-req', '-in', 'server.csr', '-CA', 'ca.pem', '-CAkey', 'ca.key',
        '-set_serial', `0x${randomBytes(16).toString('hex')}`,
        '-days', '365', '-sha256', '-extfile', 'server.cnf', '-extensions', 'tls', '-out', 'server.pem',
      ]);
      chmodSync(keyPath, 0o600);
    }

    return {
      caPath,
      certPath,
      keyPath,
      cert: readFileSync(certPath),
      key: readFileSync(keyPath),
    };
  } catch (error) {
    console.warn(`[local-ble] Failed to prepare local TLS certificate: ${error instanceof Error ? error.message : String(error)}`);
    return null;
  }
}

function isLocalTlsCertTrusted(certPath: string): boolean {
  try {
    execFileSync('/usr/bin/security', ['verify-cert', '-c', certPath, '-p', 'ssl', '-n', 'localhost'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function ensureLocalCaTrusted(tls: LocalTlsMaterial): boolean {
  if (isLocalTlsCertTrusted(tls.certPath)) return true;
  const loginKeychain = join(homedir(), 'Library', 'Keychains', 'login.keychain-db');
  try {
    execFileSync('/usr/bin/security', ['add-trusted-cert', '-r', 'trustRoot', '-k', loginKeychain, tls.caPath], { stdio: 'inherit' });
    return isLocalTlsCertTrusted(tls.certPath);
  } catch {
    console.warn(
      `[local-ble] Safari HTTPS bridge needs the local CA trusted once. Run:\n`
      + `  security add-trusted-cert -r trustRoot -k "${loginKeychain}" "${tls.caPath}"`,
    );
    return false;
  }
}

function encodeWsFrame(opcode: number, payload: Buffer): Buffer {
  const len = payload.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.allocUnsafe(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.allocUnsafe(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.allocUnsafe(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

class WsClient {
  scanning = false;
  ownedDevices = new Set<string>();
  private closed = false;
  private buffer = Buffer.alloc(0);
  private fragments: Buffer[] = [];
  private fragmentOpcode: number | null = null;

  private socket: Duplex;
  private onMessage: (text: string) => void;
  private onClose: () => void;

  constructor(
    socket: Duplex,
    onMessage: (text: string) => void,
    onClose: () => void,
  ) {
    this.socket = socket;
    this.onMessage = onMessage;
    this.onClose = onClose;
    socket.on('data', (chunk: Buffer) => this.handleData(chunk));
    socket.on('close', () => this.finish());
    socket.on('error', () => this.finish());
  }

  sendJson(payload: unknown): void {
    if (this.closed || this.socket.destroyed) return;
    const data = Buffer.from(JSON.stringify(payload), 'utf8');
    try {
      this.socket.write(encodeWsFrame(0x1, data));
    } catch {
      this.finish();
    }
  }

  close(code = 1000): void {
    if (this.closed) return;
    const body = Buffer.allocUnsafe(2);
    body.writeUInt16BE(code, 0);
    try {
      this.socket.write(encodeWsFrame(0x8, body));
      this.socket.end();
    } catch { /* ignore */ }
    this.finish();
  }

  private finish(): void {
    if (this.closed) return;
    this.closed = true;
    this.buffer = Buffer.alloc(0);
    this.fragments = [];
    this.onClose();
  }

  private handleData(chunk: Buffer): void {
    if (this.closed) return;
    this.buffer = this.buffer.length === 0 ? chunk : Buffer.concat([this.buffer, chunk]);
    while (this.buffer.length >= 2) {
      const first = this.buffer[0];
      const second = this.buffer[1];
      const fin = (first & 0x80) !== 0;
      const opcode = first & 0x0f;
      const masked = (second & 0x80) !== 0;
      if (!masked) {
        this.close(1002);
        return;
      }
      let payloadLen = second & 0x7f;
      let offset = 2;
      if (payloadLen === 126) {
        if (this.buffer.length < 4) return;
        payloadLen = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (this.buffer.length < 10) return;
        const bigLen = this.buffer.readBigUInt64BE(2);
        if (bigLen > BigInt(MAX_WS_PAYLOAD_BYTES)) {
          this.close(1009);
          return;
        }
        payloadLen = Number(bigLen);
        offset = 10;
      }
      if (payloadLen > MAX_WS_PAYLOAD_BYTES) {
        this.close(1009);
        return;
      }
      const totalLen = offset + 4 + payloadLen;
      if (this.buffer.length < totalLen) return;
      const mask = this.buffer.subarray(offset, offset + 4);
      const maskedPayload = this.buffer.subarray(offset + 4, totalLen);
      const payload = Buffer.allocUnsafe(payloadLen);
      for (let i = 0; i < payloadLen; i++) {
        payload[i] = maskedPayload[i] ^ mask[i & 3];
      }
      this.buffer = this.buffer.subarray(totalLen);

      if (opcode === 0x8) {
        this.close(1000);
        return;
      }
      if (opcode === 0x9) {
        try { this.socket.write(encodeWsFrame(0xa, payload)); } catch { this.finish(); return; }
        continue;
      }
      if (opcode === 0xa) continue;

      if (opcode === 0x1 || opcode === 0x2) {
        if (fin) {
          this.onMessage(payload.toString('utf8'));
        } else {
          this.fragmentOpcode = opcode;
          this.fragments = [payload];
        }
      } else if (opcode === 0x0 && this.fragmentOpcode !== null) {
        this.fragments.push(payload);
        const totalSize = this.fragments.reduce((sum, part) => sum + part.length, 0);
        if (totalSize > MAX_WS_PAYLOAD_BYTES) {
          this.close(1009);
          return;
        }
        if (fin) {
          const full = Buffer.concat(this.fragments);
          this.fragments = [];
          this.fragmentOpcode = null;
          this.onMessage(full.toString('utf8'));
        }
      }
    }
  }
}

interface PendingRpc {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

class HelperProcess {
  private child: ChildProcessWithoutNullStreams | null = null;
  private stdoutBuffer = '';
  private nextId = 1;
  private pending = new Map<number, PendingRpc>();
  private stopped = false;
  bluetoothState = 'unknown';

  private binaryPath: string;
  private onEvent: (event: Record<string, unknown>) => void;

  constructor(
    binaryPath: string,
    onEvent: (event: Record<string, unknown>) => void,
  ) {
    this.binaryPath = binaryPath;
    this.onEvent = onEvent;
  }

  start(): void {
    if (this.stopped || this.child) return;
    const child = spawn(this.binaryPath, [], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    this.child = child;
    this.stdoutBuffer = '';

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      this.stdoutBuffer += chunk;
      let idx = this.stdoutBuffer.indexOf('\n');
      while (idx !== -1) {
        const line = this.stdoutBuffer.slice(0, idx).trim();
        this.stdoutBuffer = this.stdoutBuffer.slice(idx + 1);
        if (line) this.handleLine(line);
        idx = this.stdoutBuffer.indexOf('\n');
      }
    });

    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk: string) => {
      const text = chunk.trim();
      if (text) console.error(`[local-ble-helper] ${text}`);
    });

    child.once('exit', () => {
      if (this.child !== child) return;
      this.child = null;
      for (const p of this.pending.values()) {
        clearTimeout(p.timer);
        p.reject(new Error('Local BLE helper exited'));
      }
      this.pending.clear();
      if (!this.stopped) {
        setTimeout(() => this.start(), 500);
      }
    });

    void this.call({ op: 'status' }).then((value) => {
      const state = (value as { state?: unknown } | undefined)?.state;
      if (typeof state === 'string') this.bluetoothState = state;
    }).catch(() => {});
  }

  private handleLine(line: string): void {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(line) as Record<string, unknown>;
    } catch {
      return;
    }
    if (typeof msg.id === 'number') {
      const rpc = this.pending.get(msg.id);
      if (!rpc) return;
      this.pending.delete(msg.id);
      clearTimeout(rpc.timer);
      if (msg.ok) rpc.resolve(msg.value);
      else rpc.reject(new Error(typeof msg.error === 'string' ? msg.error : 'Bluetooth operation failed'));
      return;
    }
    if (msg.event === 'state' && typeof msg.state === 'string') {
      this.bluetoothState = msg.state;
    }
    this.onEvent(msg);
  }

  call(command: Record<string, unknown>, timeoutMs = HELPER_RPC_TIMEOUT_MS): Promise<unknown> {
    if (this.stopped) return Promise.reject(new Error('Local BLE bridge stopped'));
    if (!this.child) this.start();
    const child = this.child;
    if (!child || !child.stdin.writable) return Promise.reject(new Error('Local BLE helper unavailable'));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('Bluetooth operation timed out'));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      child.stdin.write(`${JSON.stringify({ ...command, id })}\n`);
    });
  }

  stop(): void {
    this.stopped = true;
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.reject(new Error('Local BLE bridge stopped'));
    }
    this.pending.clear();
    if (this.child) {
      try { this.child.stdin.end(); } catch { /* ignore */ }
      try { this.child.kill('SIGTERM'); } catch { /* ignore */ }
      this.child = null;
    }
  }
}

export async function isBridgeAlreadyHealthy(port = DEFAULT_LOCAL_BLE_PORT): Promise<boolean> {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/health`, {
      headers: { Origin: 'http://localhost:3000' },
      signal: AbortSignal.timeout(800),
    });
    if (!res.ok) return false;
    const body = await res.json() as { ok?: unknown };
    return body?.ok === true;
  } catch {
    return false;
  }
}

export async function startLocalBleBridge(
  port = DEFAULT_LOCAL_BLE_PORT,
  tlsPort = DEFAULT_LOCAL_BLE_TLS_PORT,
) {
  const binaryPath = ensureHelperBinary();
  const tlsMaterial = ensureLocalTlsCert();
  const clients = new Set<WsClient>();

  const helper = new HelperProcess(binaryPath, (event) => {
    const kind = event.event;
    if (kind === 'device') {
      for (const client of clients) {
        if (client.scanning) client.sendJson(event);
      }
      return;
    }
    if (kind === 'value' || kind === 'disconnected') {
      const deviceId = typeof event.deviceId === 'string' ? event.deviceId : '';
      for (const client of clients) {
        if (client.ownedDevices.has(deviceId)) {
          if (kind === 'disconnected') client.ownedDevices.delete(deviceId);
          client.sendJson(event);
        }
      }
      return;
    }
    for (const client of clients) {
      client.sendJson(event);
    }
  });
  helper.start();

  const applyCors = (req: IncomingMessage, res: ServerResponse): boolean => {
    const origin = req.headers.origin;
    if (origin && !isAllowedOrigin(origin)) {
      res.writeHead(403, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: 'Origin not allowed' }));
      return false;
    }
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.headers['access-control-request-private-network'] === 'true') {
      res.setHeader('Access-Control-Allow-Private-Network', 'true');
    }
    return true;
  };

  let activeTlsPort: number | null = null;

  const handleHttpRequest = (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);
    if (!applyCors(req, res)) return;
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (req.method === 'GET' && url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({
        ok: true,
        platform: process.platform,
        bluetooth: helper.bluetoothState,
        port,
        tlsPort: activeTlsPort,
      }));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Not found' }));
  };

  const handleUpgrade = (req: IncomingMessage, socket: Duplex) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);
    const origin = req.headers.origin;
    const key = req.headers['sec-websocket-key'];
    const upgrade = req.headers.upgrade?.toLowerCase();
    if (url.pathname !== '/ws' || upgrade !== 'websocket' || !key || !isAllowedOrigin(origin)) {
      socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      socket.destroy();
      return;
    }
    const accept = createHash('sha1').update(`${key}${WS_MAGIC_GUID}`).digest('base64');
    if ('setNoDelay' in socket && typeof socket.setNoDelay === 'function') {
      socket.setNoDelay(true);
    }
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n'
      + 'Upgrade: websocket\r\n'
      + 'Connection: Upgrade\r\n'
      + `Sec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );

    const client = new WsClient(
      socket,
      async (text) => {
        let reqMsg: Record<string, unknown>;
        try {
          reqMsg = JSON.parse(text) as Record<string, unknown>;
        } catch {
          return;
        }
        const clientReqId = reqMsg.id;
        const op = reqMsg.op;
        if (typeof clientReqId !== 'number' || typeof op !== 'string') return;
        try {
          if (op === 'connectedCubeMac') {
            const value = await connectedCubeMac(reqMsg.name, origin);
            client.sendJson({ id: clientReqId, ok: true, value });
            return;
          }
          if (op === 'scanStart') {
            client.scanning = true;
            const value = await helper.call({
              op: 'scanStart',
              acceptAllDevices: reqMsg.acceptAllDevices === true,
              namePrefixes: Array.isArray(reqMsg.namePrefixes) ? reqMsg.namePrefixes : [],
              services: Array.isArray(reqMsg.services) ? reqMsg.services : [],
            });
            client.sendJson({ id: clientReqId, ok: true, value });
            return;
          }
          if (op === 'scanStop') {
            client.scanning = false;
            const anyScanning = [...clients].some(c => c.scanning);
            if (!anyScanning) await helper.call({ op: 'scanStop' });
            client.sendJson({ id: clientReqId, ok: true, value: { scanning: false } });
            return;
          }
          if (op === 'connect') {
            const deviceId = typeof reqMsg.deviceId === 'string' ? reqMsg.deviceId : '';
            if (!deviceId) throw new Error('Missing deviceId');
            client.scanning = false;
            client.ownedDevices.add(deviceId);
            try {
              const value = await helper.call({ op: 'connect', deviceId }, 20_000);
              client.sendJson({ id: clientReqId, ok: true, value });
            } catch (error) {
              client.ownedDevices.delete(deviceId);
              throw error;
            }
            return;
          }
          if (op === 'disconnect') {
            const deviceId = typeof reqMsg.deviceId === 'string' ? reqMsg.deviceId : '';
            if (deviceId) client.ownedDevices.delete(deviceId);
            const value = await helper.call({ op: 'disconnect', deviceId });
            client.sendJson({ id: clientReqId, ok: true, value });
            return;
          }
          if (op === 'status' || op === 'read' || op === 'write' || op === 'subscribe' || op === 'unsubscribe') {
            const forward: Record<string, unknown> = { op };
            if (typeof reqMsg.deviceId === 'string') forward.deviceId = reqMsg.deviceId;
            if (typeof reqMsg.service === 'string') forward.service = reqMsg.service;
            if (typeof reqMsg.characteristic === 'string') forward.characteristic = reqMsg.characteristic;
            if (Array.isArray(reqMsg.bytes)) forward.bytes = reqMsg.bytes;
            const value = await helper.call(forward);
            client.sendJson({ id: clientReqId, ok: true, value });
            return;
          }
          client.sendJson({ id: clientReqId, ok: false, error: `Unsupported op: ${op}` });
        } catch (error) {
          client.sendJson({
            id: clientReqId,
            ok: false,
            error: error instanceof Error ? error.message : 'Bluetooth operation failed',
          });
        }
      },
      () => {
        clients.delete(client);
        const owned = [...client.ownedDevices];
        client.ownedDevices.clear();
        for (const deviceId of owned) {
          const stillUsed = [...clients].some(other => other.ownedDevices.has(deviceId));
          if (!stillUsed) {
            void helper.call({ op: 'disconnect', deviceId }).catch(() => {});
          }
        }
        if (client.scanning && ![...clients].some(other => other.scanning)) {
          void helper.call({ op: 'scanStop' }).catch(() => {});
        }
      },
    );
    clients.add(client);
    client.sendJson({ event: 'state', state: helper.bluetoothState });
  };

  const servers: Array<{ close(): void }> = [];
  const listenServer = async (
    srv: ReturnType<typeof createServer> | ReturnType<typeof createHttpsServer>,
    listenPort: number,
    host: string,
    required: boolean,
  ): Promise<boolean> => {
    srv.on('upgrade', handleUpgrade);
    try {
      await new Promise<void>((resolveListen, rejectListen) => {
        srv.once('error', rejectListen);
        srv.listen(listenPort, host, () => {
          srv.off('error', rejectListen);
          resolveListen();
        });
      });
      servers.push(srv);
      return true;
    } catch (error) {
      if (required) throw error;
      return false;
    }
  };

  const server = createServer(handleHttpRequest);
  await listenServer(server, port, '127.0.0.1', true);
  await listenServer(createServer(handleHttpRequest), port, '::1', false);

  if (tlsMaterial && tlsPort > 0) {
    const tlsOptions = { cert: tlsMaterial.cert, key: tlsMaterial.key, minVersion: 'TLSv1.2' as const };
    const v4Ok = await listenServer(createHttpsServer(tlsOptions, handleHttpRequest), tlsPort, '127.0.0.1', false);
    const v6Ok = await listenServer(createHttpsServer(tlsOptions, handleHttpRequest), tlsPort, '::1', false);
    if (v4Ok || v6Ok) activeTlsPort = tlsPort;
  }

  const stop = () => {
    for (const client of [...clients]) client.close(1001);
    clients.clear();
    for (const srv of servers) {
      try { srv.close(); } catch { /* ignore */ }
    }
    helper.stop();
  };

  return { server, port, tlsPort: activeTlsPort, stop };
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function launchAgentPaths() {
  const agentsDir = join(homedir(), 'Library', 'LaunchAgents');
  const logsDir = join(homedir(), 'Library', 'Logs');
  return {
    agentsDir,
    logsDir,
    plistPath: join(agentsDir, `${LAUNCH_AGENT_LABEL}.plist`),
    logPath: join(logsDir, 'cuberoot-local-ble-bridge.log'),
  };
}

function installLaunchAgent(port: number, tlsPort: number): void {
  ensureHelperBinary();
  const tls = ensureLocalTlsCert();
  if (tls) ensureLocalCaTrusted(tls);
  const { agentsDir, logsDir, plistPath, logPath } = launchAgentPaths();
  mkdirSync(agentsDir, { recursive: true });
  mkdirSync(logsDir, { recursive: true });
  const scriptPath = resolve(import.meta.dirname, 'local-ble-bridge.mts');
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LAUNCH_AGENT_LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${escapeXml(process.execPath)}</string>
    <string>${escapeXml(scriptPath)}</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>CUBEROOT_LOCAL_BLE_PORT</key>
    <string>${port}</string>
    <key>CUBEROOT_LOCAL_BLE_TLS_PORT</key>
    <string>${tlsPort}</string>
  </dict>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>
  <key>StandardOutPath</key>
  <string>${escapeXml(logPath)}</string>
  <key>StandardErrorPath</key>
  <string>${escapeXml(logPath)}</string>
</dict>
</plist>
`;
  writeFileSync(plistPath, plist, 'utf8');
  const uid = process.getuid?.();
  const domain = uid !== undefined ? `gui/${uid}` : 'gui/501';
  try { execFileSync('/bin/launchctl', ['bootout', domain, plistPath], { stdio: 'ignore' }); } catch { /* not loaded */ }
  execFileSync('/bin/launchctl', ['bootstrap', domain, plistPath], { stdio: 'inherit' });
  console.log(`Installed and started LaunchAgent: ${plistPath}`);
}

function uninstallLaunchAgent(): void {
  const { plistPath } = launchAgentPaths();
  const uid = process.getuid?.();
  const domain = uid !== undefined ? `gui/${uid}` : 'gui/501';
  try { execFileSync('/bin/launchctl', ['bootout', domain, plistPath], { stdio: 'ignore' }); } catch { /* not loaded */ }
  if (existsSync(plistPath)) unlinkSync(plistPath);
  console.log(`Removed LaunchAgent: ${plistPath}`);
}

function escapeVbs(value: string): string {
  return value.replaceAll('"', '""');
}

function windowsStartupPaths() {
  const systemRoot = process.env.SystemRoot || 'C:\\Windows';
  return {
    vbsPath: join(cacheDir, 'local-ble-bridge.vbs'),
    wscriptPath: join(systemRoot, 'System32', 'wscript.exe'),
    regPath: join(systemRoot, 'System32', 'reg.exe'),
  };
}

async function installWindowsStartup(port: number): Promise<void> {
  ensureHelperBinary();
  mkdirSync(cacheDir, { recursive: true });
  const { vbsPath, wscriptPath, regPath } = windowsStartupPaths();
  const scriptPath = resolve(import.meta.dirname, 'local-ble-bridge.mts');
  const vbs = [
    'Option Explicit',
    'Dim sh, q',
    'Set sh = CreateObject("WScript.Shell")',
    'q = Chr(34)',
    `sh.Environment("PROCESS")("CUBEROOT_LOCAL_BLE_PORT") = "${port}"`,
    `sh.Run q & "${escapeVbs(process.execPath)}" & q & " " & q & "${escapeVbs(scriptPath)}" & q, 0, False`,
    '',
  ].join('\r\n');
  writeFileSync(vbsPath, vbs, 'utf8');
  const command = `"${wscriptPath}" //nologo "${vbsPath}"`;
  execFileSync(
    regPath,
    ['add', WINDOWS_RUN_KEY, '/v', WINDOWS_RUN_VALUE, '/t', 'REG_SZ', '/d', command, '/f'],
    { stdio: 'inherit', windowsHide: true },
  );
  if (!(await isBridgeAlreadyHealthy(port))) {
    const child = spawn(wscriptPath, ['//nologo', vbsPath], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    child.unref();
  }
  console.log(`Installed Windows startup entry (${WINDOWS_RUN_VALUE}) -> ${vbsPath}`);
}

function uninstallWindowsStartup(): void {
  const { vbsPath, regPath } = windowsStartupPaths();
  try {
    execFileSync(
      regPath,
      ['delete', WINDOWS_RUN_KEY, '/v', WINDOWS_RUN_VALUE, '/f'],
      { stdio: 'ignore', windowsHide: true },
    );
  } catch { /* not registered */ }
  if (existsSync(vbsPath)) unlinkSync(vbsPath);
  console.log(`Removed Windows startup entry (${WINDOWS_RUN_VALUE})`);
}

async function main() {
  if (process.platform !== 'darwin' && process.platform !== 'win32' && process.platform !== 'linux') {
    console.error(`Local BLE bridge is not supported on platform: ${process.platform}`);
    process.exitCode = 1;
    return;
  }
  const args = new Set(process.argv.slice(2));
  const port = Number(process.env.CUBEROOT_LOCAL_BLE_PORT || DEFAULT_LOCAL_BLE_PORT);
  const tlsPort = Number(process.env.CUBEROOT_LOCAL_BLE_TLS_PORT || DEFAULT_LOCAL_BLE_TLS_PORT);
  if (args.has('--install')) {
    if (process.platform === 'darwin') installLaunchAgent(port, tlsPort);
    else if (process.platform === 'win32') await installWindowsStartup(port);
    else {
      ensureHelperBinary();
      console.log('Built local BLE helper. Run `pnpm dev:ble-bridge` to start the bridge.');
    }
    return;
  }
  if (args.has('--uninstall')) {
    if (process.platform === 'darwin') uninstallLaunchAgent();
    else if (process.platform === 'win32') uninstallWindowsStartup();
    else console.log('No startup service is installed on Linux.');
    return;
  }
  if (await isBridgeAlreadyHealthy(port)) {
    console.log(`CubeRoot local BLE bridge is already running on http://127.0.0.1:${port}`);
    return;
  }
  const bridge = await startLocalBleBridge(port, tlsPort);
  const tlsSuffix = bridge.tlsPort ? ` and https://localhost:${bridge.tlsPort}` : '';
  console.log(`CubeRoot local BLE bridge listening on http://127.0.0.1:${bridge.port}${tlsSuffix}`);
  const shutdown = () => {
    bridge.stop();
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  if (process.platform !== 'win32') process.once('SIGHUP', shutdown);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  void main();
}
