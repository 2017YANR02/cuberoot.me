import { describe, expect, it } from 'vitest';
import { stageCues } from '@/lib/video-recon/stage-cues';
import { captionAss, initialCaptionStyle, prepareCaptions } from '@/lib/video-tools/recon-captions';

describe('verified stage captions', () => {
  it.each([.5, 1, 1.75])('keeps shared-frame stages and missing observations exportable at %s', time => {
    const mark = Object.freeze({ start: time, commit: true });
    const stages = [
      { text: 'R', marks: [mark] },
      { text: 'U', marks: [null] },
      { text: 'F', marks: [mark] },
      { text: 'L', marks: [mark] },
    ];
    const cues = stageCues(stages, .5, 1.75, 30)!;
    expect(cues.map(cue => cue.text)).toEqual(['R', 'U', 'F', 'L']);
    expect(cues[1].marks).toEqual([null]);
    let previous = .5;
    for (const cue of cues) {
      expect(cue.start).toBeGreaterThanOrEqual(previous);
      expect(cue.end).toBeGreaterThan(cue.start);
      expect(cue.end).toBeLessThanOrEqual(1.75);
      const observed = cue.marks?.[0];
      if (observed) {
        expect(observed.start).toBeGreaterThanOrEqual(cue.start);
        expect(observed.start).toBeLessThan(cue.end);
      }
      previous = cue.end;
    }
    const ass = captionAss(prepareCaptions(cues), initialCaptionStyle, 'Test', 640, 480);
    const lines = ass.split('\n').filter(row => row.startsWith('Dialogue: 1,'));
    expect(lines.map(line => line.replace(/{[^}]*}/g, '').at(-1))).toEqual(['R', 'U', 'F', 'L']);
  });

  it('retains pauses and the unaffected marks around a shared boundary', () => {
    const cues = stageCues([
      { text: 'R U', marks: [{ start: .7, end: .9 }, { start: 1.1, commit: true }] },
      { text: 'F', marks: [{ start: 1.1, end: 1.2 }] },
      { text: 'L', marks: [{ start: 1.6, end: 1.8 }] },
    ], .5, 2, 25)!;
    expect(cues[0].marks?.[0]).toEqual({ start: .7, end: .9 });
    expect(cues[0].marks?.[1]?.start).toBeLessThan(cues[0].end);
    expect(cues[1]).toMatchObject({ start: 1.1, end: 1.24, marks: [{ start: 1.1, end: 1.2 }] });
    expect(cues[2].start).toBe(1.6);
  });

  it('does not invent a solve from an empty interval or a wholly unobserved timeline', () => {
    expect(stageCues([{ text: 'R', marks: [null] }], 0, 1, 30)).toBeUndefined();
    expect(stageCues([{ text: 'R', marks: [{ start: 1 }] }], 1, 1, 30)).toBeUndefined();
  });
});
