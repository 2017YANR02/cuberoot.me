import { describe, expect, it } from 'vitest';
import { riverLongWaves, waveFragment, waveVertex } from '@/app/[lang]/space/space-shanghai-wave-shader';

describe('Shanghai river shader guardrails', () => {
  it('keeps distance filtering and luma compression on the water glint path', () => {
    expect(riverLongWaves.length).toBe(3);
    expect(waveVertex).toContain('smoothstep(19.,30.,sqrt(d2))');
    expect(waveFragment).toContain('glintDistance=1.-smoothstep(300.,760.,range)');
    expect(waveFragment).toContain('foam=min(foam,.72)');
    expect(waveFragment).toContain('float outputLuma=dot(radiance');
  });
});
