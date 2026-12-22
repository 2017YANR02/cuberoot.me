interface BridgeEnvelope<T = undefined> {
  ok: boolean;
  value?: T;
}

export function nativeBridge(): CubeRootHarmonyBridge {
  const bridge = window.cubeRootHarmony;
  if (!bridge) throw new Error('Harmony native bridge unavailable');
  return bridge;
}

export async function bridgeCall<T>(operation: Promise<string>): Promise<T> {
  const response = JSON.parse(await operation) as BridgeEnvelope<T>;
  if (!response.ok) throw new Error('Harmony native operation failed');
  return response.value as T;
}

type TimerSnapshot = [string, string][];

function checkedSnapshot(rows: unknown): TimerSnapshot {
  if (!Array.isArray(rows) || rows.some(row => !Array.isArray(row) || row.length !== 2
    || typeof row[0] !== 'string' || typeof row[1] !== 'string')) {
    throw new Error('Invalid timer snapshot');
  }
  return rows;
}

export async function readTimerSnapshot(bridge: CubeRootHarmonyBridge): Promise<TimerSnapshot> {
  if (typeof DecompressionStream !== 'undefined') {
    try {
      const value = await bridgeCall<TimerSnapshot | string>(bridge.timerRecords('read:deflate'));
      if (typeof value !== 'string') return checkedSnapshot(value);
      const binary = atob(value);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
      return checkedSnapshot(await new Response(stream).json());
    } catch {
      // Older native builds and unavailable codecs can still serve a plain
      // snapshot. Never turn a failed read into an empty database.
    }
  }
  return checkedSnapshot(await bridgeCall(bridge.timerRecords('')));
}

export const harmonySecureStorage = {
  getItem: (key: string): Promise<string | null> =>
    bridgeCall<string | null>(nativeBridge().secureGet(key)),
  setItem: (key: string, value: string): Promise<void> =>
    bridgeCall<void>(nativeBridge().secureSet(key, value)),
  removeItem: (key: string): Promise<void> =>
    bridgeCall<void>(nativeBridge().secureRemove(key)),
};
