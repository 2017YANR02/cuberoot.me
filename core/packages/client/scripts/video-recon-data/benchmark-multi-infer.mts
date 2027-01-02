/** Isolated per-attempt process. The only incoming messages are an allowed
 * request, sampled pixels with source PTS, then the end marker. */
import { Kernel } from '../../lib/video-recon/multi/native/kernel';
import { createAnalyzer } from '../../lib/video-recon/multi/analysis';
import { MULTI_ISSUES, videoPuzzle, type MultiIssue, type MultiResult, type VideoEvent } from '../../lib/video-recon/multi/types';
import type { ReviewFrame } from '../../lib/video-recon/multi/decode';
import { supportsExtraFrames, type ReviewSampling } from '../../lib/video-recon/multi/review-sampling';

export type Input = { event: VideoEvent; duration: number; scramble: string } & Partial<ReviewSampling>;
export type Output = { result: MultiResult; analyzeMs: number; error?: string };
// esbuild embeds the same bytes in the frozen, self-contained analyzer.
const kernel = await Kernel.fromBytes(require('../../public/vendor/video-recon/nxn/kernel.wasm'));
let analyzer: ReturnType<typeof createAnalyzer> | undefined;
let request: Input, started = 0, analyzeMs = 0, frames = 0;
let failure: { issue: MultiIssue; error: string } | undefined;
function measure<T>(run: () => T) {
  started = performance.now();
  try { return run(); }
  catch (error) {
    const issue = error instanceof Error && 'issue' in error ? error.issue : undefined;
    failure = {
      issue: MULTI_ISSUES.find(kind => kind === issue) ?? 'engine',
      error: error instanceof Error ? error.message : String(error),
    };
  } finally { analyzeMs += performance.now() - started; }
}

process.on('message', (message: Input | ReviewFrame | 'end') => {
  if (message === 'end') {
    const result = analyzer && !failure ? measure(() => analyzer!.finish()) : undefined;
    const reply: Output = {
      result: result ?? {
        event: request.event, puzzle: videoPuzzle(request.event), status: 'failed', issue: failure?.issue ?? 'engine',
        scramble: request.scramble, moves: [], frames, elapsedMs: analyzeMs, coverage: 0,
      },
      analyzeMs, error: failure?.error,
    };
    process.send!(reply, () => process.disconnect());
  } else if ('event' in message) {
    request = message;
    analyzer = measure(() => createAnalyzer(request.event, request.scramble, () => {}, request.duration, kernel));
    if (request.denseFps && analyzer && (!supportsExtraFrames(request.event, request.duration, request.denseFps) || !analyzer.addDense)) {
      throw new Error('Analyzer does not support the requested dense stream');
    }
  } else if (analyzer && !failure) {
    if (message.extra && !request.denseFps) throw new Error('Unexpected supplemental frame');
    measure(() => {
      if (request.denseFps) analyzer!.addDense!(message);
      if (!message.extra) analyzer!.add(message);
    });
    if (!message.extra) frames++;
  }
});
