// @vitest-environment jsdom
import { GAN_V1_SERVICE_UUID, GAN_V1_META_SERVICE_UUID, GAN_V1_CHARACTERISTICS } from '@cuberoot/shared/smart-cube/gan-v1';
import { GAN_V2_SERVICE_UUID, GAN_V2_NOTIFY_CHARACTERISTIC_UUID } from '@cuberoot/shared/smart-cube/gan-v2';
import { GAN_V3_SERVICE_UUID, GAN_V3_NOTIFY_CHARACTERISTIC_UUID } from '@cuberoot/shared/smart-cube/gan-v3';
import { GAN_V4_SERVICE_UUID, GAN_V4_NOTIFY_CHARACTERISTIC_UUID } from '@cuberoot/shared/smart-cube/gan-v4';
import { GIIKER_DATA_SERVICE_UUID, GIIKER_NOTIFY_CHARACTERISTIC_UUID } from '@cuberoot/shared/smart-cube/giiker';
import { GOCUBE_SERVICE_UUID, GOCUBE_NOTIFY_CHARACTERISTIC_UUID } from '@cuberoot/shared/smart-cube/gocube';
import { MOYU_SERVICE_UUID, MOYU_TURN_CHARACTERISTIC_UUID } from '@cuberoot/shared/smart-cube/moyu';
import { MOYU32_SERVICE_UUID, MOYU32_NOTIFY_CHARACTERISTIC_UUID, MOYU32_WRITE_CHARACTERISTIC_UUID } from '@cuberoot/shared/smart-cube/moyu32';
import { QIYI_SERVICE_UUID, QIYI_CHARACTERISTIC_UUID } from '@cuberoot/shared/smart-cube/qiyi';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import type { InstalledAppSmartCube } from '../platform';
import type { BleTransport } from './transport';
import { useInstalledSmartCube } from './use-smart-cube';

it.each([
  ['gan-v1', GAN_V1_SERVICE_UUID, GAN_V1_CHARACTERISTICS.version],
  ['gan-v2', GAN_V2_SERVICE_UUID, GAN_V2_NOTIFY_CHARACTERISTIC_UUID],
  ['gan-v3', GAN_V3_SERVICE_UUID, GAN_V3_NOTIFY_CHARACTERISTIC_UUID],
  ['gan-v4', GAN_V4_SERVICE_UUID, GAN_V4_NOTIFY_CHARACTERISTIC_UUID],
  ['giiker', GIIKER_DATA_SERVICE_UUID, GIIKER_NOTIFY_CHARACTERISTIC_UUID],
  ['gocube', GOCUBE_SERVICE_UUID, GOCUBE_NOTIFY_CHARACTERISTIC_UUID],
  ['moyu', MOYU_SERVICE_UUID, MOYU_TURN_CHARACTERISTIC_UUID],
  ['moyu32', MOYU32_SERVICE_UUID, MOYU32_NOTIFY_CHARACTERISTIC_UUID],
  ['qiyi', QIYI_SERVICE_UUID, QIYI_CHARACTERISTIC_UUID],
  ['unknown', GAN_V1_META_SERVICE_UUID, ''],
])('hands one unnamed connection to the %s driver and frees it on handshake failure', async (model, service, expected) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const id = 'AB:CD:EF:01:23:45';
  const firstIO = vi.fn(async (_id: string, _service: string, _characteristic: string): Promise<never> => {
    throw new Error('GATT test interruption');
  });
  const transport: BleTransport = {
    initialize: async () => undefined,
    requestDevice: vi.fn(async () => ({ id, name: model === 'gan-v4' ? id : '' })),
    connect: vi.fn(async () => undefined),
    disconnect: vi.fn(async () => undefined),
    getServices: vi.fn(async () => [{
      uuid: service.toUpperCase(),
      characteristics: model === 'moyu32' ? [MOYU32_NOTIFY_CHARACTERISTIC_UUID, MOYU32_WRITE_CHARACTERISTIC_UUID]
        .map(uuid => ({ uuid, properties: { notify: true, write: true } }))
        : model === 'qiyi' ? [{ uuid: QIYI_CHARACTERISTIC_UUID, properties: { notify: true, write: true } }] : [],
    }, { uuid: GAN_V1_META_SERVICE_UUID, characteristics: [] }]),
    getMtu: async () => 517,
    read: firstIO, subscribe: firstIO, write: firstIO,
  };
  let cube!: InstalledAppSmartCube;
  function Harness() {
    cube = useInstalledSmartCube(() => transport, { language: 'en', onMove: () => undefined });
    return null;
  }
  const root = createRoot(document.createElement('div'));
  try {
    await act(async () => root.render(<Harness />));
    await act(async () => {
      await expect(cube.connect()).rejects.toThrow(expected ? 'GATT test interruption' : 'Unsupported smart cube services');
    });
    expect(transport.requestDevice).toHaveBeenCalledWith(expect.objectContaining({
      optionalServices: expect.arrayContaining([GAN_V1_SERVICE_UUID, GAN_V1_META_SERVICE_UUID]),
      services: expected ? expect.arrayContaining([service]) : expect.not.arrayContaining([service]),
    }));
    expect(transport.connect).toHaveBeenCalledOnce();
    expect(transport.getServices).toHaveBeenCalledOnce();
    if (expected) expect(firstIO.mock.calls[0][2]).toBe(expected);
    else expect(firstIO).not.toHaveBeenCalled();
    expect(transport.disconnect).toHaveBeenCalledOnce();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
