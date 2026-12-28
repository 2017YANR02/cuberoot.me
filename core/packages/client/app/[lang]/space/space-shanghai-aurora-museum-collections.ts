import type { Atelier } from './space-shanghai-aurora-museum-kit';
import { pottery } from './space-shanghai-aurora-museum-pottery';
import { jade } from './space-shanghai-aurora-museum-jade';
import { porcelain } from './space-shanghai-aurora-museum-porcelain';
import { sculpture } from './space-shanghai-aurora-museum-sculpture';

// Gallery order follows the institution's visitor programme.
// https://www.auroramuseum.cn/zh/permanent-exhibitions
export function collections(k:Atelier) {
  pottery(k);
  jade(k);
  porcelain(k);
  sculpture(k);
}
