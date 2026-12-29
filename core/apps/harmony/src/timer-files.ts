import { bridgeCall } from './harmony-native';

type FileBridge = Pick<CubeRootHarmonyBridge, 'readTimerFileChunk'>;
type Chunk = { data: string; size: number };

async function readFile(bridge: FileBridge, maxBytes: number): Promise<File | undefined> {
  const parts: BlobPart[] = [];
  let size = 0;
  let offset = 0;
  do {
    const chunk = await bridgeCall<Chunk | null>(bridge.readTimerFileChunk(offset));
    if (offset === 0 && !chunk) return undefined;
    if (!chunk || !Number.isSafeInteger(chunk.size) || chunk.size <= 0 || chunk.size > maxBytes
      || (offset && chunk.size !== size) || !chunk.data || chunk.data.length > 65536) {
      throw new Error('Invalid timer file chunk');
    }
    size = chunk.size;
    const bytes = Uint8Array.from(atob(chunk.data), c => c.charCodeAt(0));
    if (!bytes.length || offset + bytes.length > size) throw new Error('Invalid timer file length');
    parts.push(bytes);
    offset += bytes.length;
  } while (offset < size);
  return new File(parts, 'timer');
}

// Cold starts can deliver the file before React mounts. Later share intents
// can arrive during a read, so only one reader owns the native cursor.
export function listenForTimerFiles(bridge: FileBridge, maxBytes: number, receive: (file: File | null) => void) {
  let pending = false;
  let reading = false;
  const drain = async () => {
    pending = true;
    if (reading) return;
    reading = true;
    try {
      while (pending) {
        pending = false;
        const file = await readFile(bridge, maxBytes).catch(() => null);
        if (file !== undefined) receive(file);
      }
    } finally {
      reading = false;
    }
  };
  window.addEventListener('cuberoot:timer-file', drain);
  void drain();
  return () => window.removeEventListener('cuberoot:timer-file', drain);
}
