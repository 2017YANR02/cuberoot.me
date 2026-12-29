import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('reports the applied camera format on both cancel and library handoff without requiring a recorded file', () => {
  const camera = readFileSync(new URL('../ios/App/App/ReviewCamera.swift', import.meta.url), 'utf8');
  const plugin = readFileSync(new URL('../ios/App/App/TimerVideoReviewPlugin.swift', import.meta.url), 'utf8');
  expect(camera).toMatch(/try self\.applyFormat\(choice\.format, rate: choice\.rate\)\s+self\.sampleQueue\.sync \{ self\.recordingFormat = \(choice\.height, choice\.rate\)/);
  const finish = plugin.slice(plugin.indexOf('camera.finished ='), plugin.indexOf('self.keepCopy(file, nil'));
  expect(finish).toContain('let (recordingHeight, recordingRate) = camera?.recordingFormat');
  expect(finish).toMatch(/if error is CancellationError[\s\S]*?"cancelled": !library, "openLibrary": library[^\]]*"recordingHeight": recordingHeight, "recordingRate": recordingRate/);
});
