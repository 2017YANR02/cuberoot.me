import type { PuzzleGeometry } from '../geometry';
import { trackingPreview } from '../cube-preview';
import { locatePuzzle } from '../locator-model';
import { estimateCubePose } from '../locator-pose';

/** The same 160px RGBA sample from follow.preview_packet on either host.
 * This display never changes the measured colours or search inputs. */
export function trackingPacket(bytes: Uint8Array, puzzle: PuzzleGeometry, offset = 0) {
  if (bytes.length !== 16 + 160 * 160 * 4) return;
  const header = new DataView(bytes.buffer, bytes.byteOffset, 16);
  const frame = { width: 160, height: 160, time: header.getFloat64(4, true),
    data: new Uint8ClampedArray(bytes.buffer, bytes.byteOffset + 16, 160 * 160 * 4) };
  const size = header.getFloat32(12, true);
  const region = size > 0 ? { x: 80, y: 80, size, confidence: 1 } : locatePuzzle(frame);
  const sample = trackingPreview(frame, region && estimateCubePose(frame, region), puzzle);
  if (sample) return { ...sample, frame: offset + header.getUint32(0, true) };
}
