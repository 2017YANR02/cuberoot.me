import { open } from 'node:fs/promises';
import { detectImageAi } from '@cuberoot/shared/forum-ai-image';
import { readVideoAiFromReader } from '@cuberoot/shared/forum-ai-video';

type AiCheck = 'marked' | 'none' | 'unreadable';

// Only save a verdict derived from the uploaded bytes, never metadata or
// a client-provided flag. An incomplete check must not count as a clean scan.
export function checkImageAi(bytes: Uint8Array): AiCheck {
  try {
    return detectImageAi(bytes) ? 'marked' : 'none';
  } catch {
    return 'unreadable';
  }
}

export async function checkVideoAi(path: string, size: number): Promise<AiCheck> {
  try {
    return await videoProduction(path, size) ? 'marked' : 'none';
  } catch {
    return 'unreadable';
  }
}

export async function videoProduction(path: string, size: number) {
  const file = await open(path, 'r');
  try {
    return await readVideoAiFromReader(size, async (offset, length) => {
      // The shared reader bounds total bytes and seek count. Read only the
      // requested metadata range, without buffering an entire video.
      const bytes = new Uint8Array(length);
      let read = 0;
      while (read < length) {
        const { bytesRead } = await file.read(bytes, read, length - read, offset + read);
        if (!bytesRead) throw new Error('Truncated video metadata');
        read += bytesRead;
      }
      return bytes;
    });
  } finally {
    await file.close();
  }
}
