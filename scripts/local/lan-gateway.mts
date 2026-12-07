import { execFileSync } from 'node:child_process';
import { X509Certificate, createPrivateKey, randomBytes, randomUUID } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer as httpServer, request as forward, type IncomingMessage } from 'node:http';
import { createServer as httpsServer, get as httpsGet } from 'node:https';
import { BlockList, type Socket } from 'node:net';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const directory = fileURLToPath(new URL('../../.local-data/local-dev/lan/', import.meta.url));
const httpsPort = 3443;
const downloadPort = 3444;
const certificateName = 'CubeRoot Local Development CA';
const privateAddress = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;
const openssl = (args: string[]) => execFileSync('openssl', args, { cwd: directory, stdio: ['ignore', 'ignore', 'pipe'], timeout: 30000 });

export function prepareLanGateway(address?: string) {
  const interfaces = networkInterfaces();
  let preferred: string | undefined;
  if (!address && process.platform === 'darwin') {
    try {
      preferred = execFileSync('route', ['-n', 'get', 'default'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
        .match(/^\s*interface:\s+(\S+)/m)?.[1];
    } catch { /* A disconnected private network may have no default route. */ }
  }
  const candidates = [...(preferred ? interfaces[preferred] ?? [] : []), ...Object.values(interfaces).flatMap(list => list ?? [])];
  const lan = candidates.find(item => item.family === 'IPv4' && !item.internal && privateAddress.test(item.address)
    && (!address || item.address === address));
  if (!lan?.cidr) throw Error('Connect this computer to a private LAN, or specify an assigned private IPv4 address with --lan-address.');
  const [ip, prefix] = lan.cidr.split('/');
  const subnet = new BlockList();
  subnet.addSubnet(ip, Number(prefix), 'ipv4');
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const caPath = join(directory, 'ca.pem');
  const rootKey = join(directory, 'ca.key');
  if (!existsSync(caPath) && !existsSync(rootKey)) {
    writeFileSync(join(directory, 'ca.cnf'),
      `[req]\nprompt=no\ndistinguished_name=dn\nx509_extensions=ca\n[dn]\nCN=${certificateName}\n[ca]\nbasicConstraints=critical,CA:true,pathlen:0\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\n`, { mode: 0o600 });
    openssl(['req', '-new', '-x509', '-newkey', 'rsa:3072', '-nodes', '-sha256', '-days', '1825',
      '-config', 'ca.cnf', '-keyout', 'ca.key', '-out', 'ca.pem']);
  }
  const ca = readFileSync(caPath);
  chmodSync(rootKey, 0o600);
  const root = new X509Certificate(ca);
  if (!root.ca || !root.checkPrivateKey(createPrivateKey(readFileSync(rootKey))) || Date.parse(root.validTo) - Date.now() <= 100 * 86400000) {
    throw Error(`The local CA in ${directory} needs renewal before signing another server certificate.`);
  }
  const leafKeyPath = join(directory, 'server.key');
  const leafPath = join(directory, 'server.pem');
  let validLeaf = false;
  if (existsSync(leafPath) && existsSync(leafKeyPath)) {
    const leaf = new X509Certificate(readFileSync(leafPath));
    validLeaf = !!leaf.checkIP(lan.address) && leaf.verify(root.publicKey)
      && leaf.checkPrivateKey(createPrivateKey(readFileSync(leafKeyPath))) && Date.parse(leaf.validTo) - Date.now() > 7 * 86400000;
  }
  if (!validLeaf) {
    writeFileSync(join(directory, 'server.cnf'),
      `[req]\nprompt=no\ndistinguished_name=dn\n[dn]\nCN=${lan.address}\n[tls]\nbasicConstraints=critical,CA:false\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=IP:${lan.address}\n`, { mode: 0o600 });
    openssl(['req', '-new', '-newkey', 'rsa:2048', '-nodes', '-sha256', '-config', 'server.cnf', '-keyout', 'server.key', '-out', 'server.csr']);
    openssl(['x509', '-req', '-in', 'server.csr', '-CA', 'ca.pem', '-CAkey', 'ca.key', '-set_serial', `0x${randomBytes(16).toString('hex')}`,
      '-days', '90', '-sha256', '-extfile', 'server.cnf', '-extensions', 'tls', '-out', 'server.pem']);
  }
  chmodSync(leafKeyPath, 0o600);
  const certPath = join(directory, 'cuberoot-local.cer');
  const profilePath = join(directory, 'cuberoot-local.mobileconfig');
  if (!existsSync(profilePath) || !existsSync(certPath) || !readFileSync(certPath).equals(root.raw)) {
    writeFileSync(certPath, root.raw, { mode: 0o644 });
    const payload = (type: string, id: string) => `<key>PayloadType</key><string>${type}</string>
      <key>PayloadIdentifier</key><string>me.cuberoot.local.${id}</string>
      <key>PayloadUUID</key><string>${randomUUID()}</string>
      <key>PayloadDisplayName</key><string>${certificateName}</string>
      <key>PayloadVersion</key><integer>1</integer>`;
    writeFileSync(profilePath, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
${payload('Configuration', 'profile')}<key>PayloadContent</key><array><dict>
${payload('com.apple.security.root', 'root')}<key>PayloadCertificateFileName</key><string>cuberoot-local.cer</string>
<key>PayloadContent</key><data>${root.raw.toString('base64')}</data>
</dict></array></dict></plist>\n`, { mode: 0o644 });
  }
  return {
    address: lan.address, subnet, ca, cert: readFileSync(leafPath), key: readFileSync(leafKeyPath), certPath, profilePath,
    origin: `https://${lan.address}:${httpsPort}`, downloads: `http://${lan.address}:${downloadPort}`,
  };
}

type LanGateway = ReturnType<typeof prepareLanGateway>;

export async function startLanGateway(lan: LanGateway, localVideoUrl: string) {
  const host = new URL(lan.origin).host;
  const downloadHost = new URL(lan.downloads).host;
  const sockets = new Set<Socket>();
  const permitted = (req: IncomingMessage, expectedHost: string) =>
    req.headers.host === expectedHost && !!req.socket.remoteAddress && lan.subnet.check(req.socket.remoteAddress);
  function upstream(req: IncomingMessage) {
    const path = req.url || '/';
    const route = path.split('?', 1)[0];
    const video = route === '/rtc' || route.startsWith('/rtc/');
    const api = route === '/v1' || route.startsWith('/v1/');
    return {
      hostname: '127.0.0.1', port: video ? Number(new URL(localVideoUrl).port) : api ? 3001 : 3000,
      method: req.method, path,
      headers: {
        ...req.headers, host, 'x-forwarded-host': host, 'x-forwarded-proto': 'https',
        'x-forwarded-port': String(httpsPort), 'x-forwarded-for': req.socket.remoteAddress, 'x-real-ip': req.socket.remoteAddress,
      },
    };
  }
  const gateway = httpsServer({ cert: lan.cert, key: lan.key, minVersion: 'TLSv1.2' }, (req, res) => {
    if (!permitted(req, host)) { res.writeHead(403).end(); return; }
    const target = forward(upstream(req), response => {
      res.writeHead(response.statusCode ?? 502, response.headers);
      response.pipe(res);
    });
    target.once('error', () => {
      if (!res.headersSent) res.writeHead(502).end('Local CubeRoot service is starting.');
      else res.destroy();
    });
    res.once('close', () => { if (!res.writableEnded) target.destroy(); });
    req.pipe(target);
  });
  gateway.on('upgrade', (req, socket, head) => {
    if (!permitted(req, host) || (req.headers.origin && req.headers.origin !== lan.origin)) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    const target = forward(upstream(req));
    target.on('upgrade', (response, destination, pending) => {
      const headers = response.rawHeaders.flatMap((name, index) => index % 2 ? [] : [`${name}: ${response.rawHeaders[index + 1]}`]);
      socket.write(`HTTP/1.1 101 Switching Protocols\r\n${headers.join('\r\n')}\r\n\r\n`);
      if (pending.length) socket.write(pending);
      if (head.length) destination.write(head);
      socket.pipe(destination).pipe(socket);
      socket.once('close', () => destination.destroy());
      destination.once('close', () => socket.destroy());
      socket.once('error', () => destination.destroy());
      destination.once('error', () => socket.destroy());
    });
    target.once('response', response => { response.resume(); socket.end('HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n'); });
    target.once('error', () => socket.destroy());
    target.end();
  });
  const downloads = httpServer((req, res) => {
    if (!permitted(req, downloadHost) || !['GET', 'HEAD'].includes(req.method ?? '')) { res.writeHead(403).end(); return; }
    const file = req.url === '/cuberoot-local.mobileconfig' ? [lan.profilePath, 'application/x-apple-aspen-config']
      : req.url === '/cuberoot-local.cer' ? [lan.certPath, 'application/x-x509-ca-cert'] : null;
    if (!file) { res.writeHead(404).end(); return; }
    const body = readFileSync(file[0]);
    res.writeHead(200, { 'Content-Type': file[1], 'Content-Length': body.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  function close() {
    gateway.close();
    downloads.close();
    for (const socket of sockets) socket.destroy();
  }
  try {
    for (const [server, port] of [[gateway, httpsPort], [downloads, downloadPort]] as const) {
      server.on('connection', socket => {
        sockets.add(socket);
        socket.once('close', () => sockets.delete(socket));
      });
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, lan.address, () => { server.off('error', reject); resolve(); });
      });
    }
  } catch (error) { close(); throw error; }
  return close;
}

export function checkLanGateway(lan: LanGateway): Promise<boolean> {
  return new Promise(resolve => {
    const request = httpsGet(lan.origin + '/zh', { ca: lan.ca, timeout: 8000 }, response => {
      response.resume();
      resolve(response.statusCode === 200);
    });
    request.on('error', () => resolve(false));
    request.on('timeout', () => request.destroy());
  });
}
