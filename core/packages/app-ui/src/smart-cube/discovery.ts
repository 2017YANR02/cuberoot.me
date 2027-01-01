import { GIIKER_DATA_SERVICE_UUID, GIIKER_RW_SERVICE_UUID } from '@cuberoot/shared/smart-cube/giiker';
import { GOCUBE_SERVICE_UUID } from '@cuberoot/shared/smart-cube/gocube';
import { MOYU_SERVICE_UUID } from '@cuberoot/shared/smart-cube/moyu';
import { GAN_V1_SERVICE_UUID, GAN_V1_META_SERVICE_UUID } from '@cuberoot/shared/smart-cube/gan-v1';
import { GAN_V2_SERVICE_UUID } from '@cuberoot/shared/smart-cube/gan-v2';
import { GAN_V3_SERVICE_UUID } from '@cuberoot/shared/smart-cube/gan-v3';
import { GAN_V4_SERVICE_UUID } from '@cuberoot/shared/smart-cube/gan-v4';
import { MOYU32_SERVICE_UUID } from '@cuberoot/shared/smart-cube/moyu32';
import { QIYI_SERVICE_UUID, QIYI_CHARACTERISTIC_UUID } from '@cuberoot/shared/smart-cube/qiyi';
import { ganProtocolForServices } from './gan-cube';
import type { InstalledCubeModel } from './models';
import type { BleTransport, BleServiceRef } from './transport';

export const SMART_CUBE_NAME_PREFIXES = [
  'GAN', 'MG', 'AiCube', 'Gi',
  'WCU_MY3', 'QY-QYSC', 'XMD-TornadoV4-i',
  'Mi Smart Magic Cube', 'Hi-', 'GoCube', 'Rubik', 'MHC', 'MoYu', 'MY-',
] as const;

// FFF0 is shared by GAN Gen1 and QiYi. 180A alone is generic Device Information,
// so only request access to it during GATT discovery, never scan for it alone.
export const DISCOVERABLE_CUBE_SERVICES = [...new Set([
  GAN_V1_SERVICE_UUID, GAN_V2_SERVICE_UUID, GAN_V3_SERVICE_UUID, GAN_V4_SERVICE_UUID,
  MOYU32_SERVICE_UUID, QIYI_SERVICE_UUID, GIIKER_DATA_SERVICE_UUID, GIIKER_RW_SERVICE_UUID,
  GOCUBE_SERVICE_UUID, MOYU_SERVICE_UUID,
])];
export const CUBE_GATT_SERVICES = [...DISCOVERABLE_CUBE_SERVICES, GAN_V1_META_SERVICE_UUID];

function modelForServices(services: BleServiceRef[]): InstalledCubeModel {
  const byId = new Map(services.map(service => [service.uuid.toLowerCase(), service]));
  if (byId.has(GIIKER_DATA_SERVICE_UUID)) return 'giiker';
  if (byId.has(GOCUBE_SERVICE_UUID)) return 'gocube';
  if (byId.has(MOYU_SERVICE_UUID)) return 'moyu';
  if (byId.has(MOYU32_SERVICE_UUID)) return 'moyu32';
  const gan = ganProtocolForServices(services);
  if (gan && gan !== 'gan-v1') return gan;
  // GAN Gen1 reads FFF6 for timing. QiYi uses notifications on the same UUID.
  if (byId.get(QIYI_SERVICE_UUID)?.characteristics.some(c =>
    c.uuid.toLowerCase() === QIYI_CHARACTERISTIC_UUID && (c.properties.notify || c.properties.indicate))) return 'qiyi';
  if (gan) return gan;
  throw new Error('Unsupported smart cube services');
}

/** An unnamed device needs GATT discovery before we can select a driver. Hand
 * the open link to that driver, retaining cleanup even if selection fails. */
export function discoverCube(host: BleTransport, id: string) {
  let lost = false;
  let listener: (() => void) | undefined;
  const connected = host.connect(id, () => {
    lost = true;
    listener?.();
  });
  const discovered = connected.then(() => host.getServices!(id));
  let closing: Promise<void> | undefined;
  const close = () => closing ??= (async () => {
    listener = undefined;
    await connected.catch(() => undefined);
    await host.disconnect(id).catch(() => undefined);
  })();
  const check = () => {
    if (lost || closing) throw new Error('smart cube connection closed');
  };
  const transport: BleTransport = {
    initialize: host.initialize.bind(host),
    requestDevice: host.requestDevice.bind(host),
    connect: async (_, onDisconnect) => { check(); listener = onDisconnect; },
    disconnect: close,
    getServices: () => discovered,
    getMtu: host.getMtu.bind(host),
    read: host.read.bind(host),
    write: host.write.bind(host),
    subscribe: host.subscribe.bind(host),
  };
  return {
    transport, close,
    model: discovered.then(services => { check(); return modelForServices(services); }),
  };
}
