import type { VideoWorkspace } from '../workspace';
import type { TimerReconstructionResult } from './cube-timer';

/** Re-read the original movie when live fitting could not reconstruct a timed solve. */
export async function reviewTimedCameraFile(id: string, file: File, signal: AbortSignal,
  onWorkspace: (workspace: VideoWorkspace) => void, useEntireRecording = false): Promise<TimerReconstructionResult | undefined> {
  const { createVideoWorkspace } = await import('../workspace');
  signal.throwIfAborted();
  const workspace = createVideoWorkspace(document.createElement('canvas'), 'record');
  try {
    return await new Promise((resolve, reject) => {
      const abort = () => { dispose(); reject(signal.reason); };
      const stop = workspace.subscribe(() => {
        const view = workspace.getSnapshot();
        if (view.cameraRecordingPhase === 'complete') {
          dispose(); resolve(view.cameraRecordingResult);
        } else if (view.recordingReview === 'range' && useEntireRecording) {
          // A timer-owned file is already bounded by the start and stop events.
          void workspace.beginReconstruction();
        } else if ((!view.recordingReview && view.cameraRecordingPhase === 'error') || view.recordingReview === 'range') {
          dispose(); resolve(undefined);
        }
      });
      function dispose() {
        stop();
        signal.removeEventListener('abort', abort);
      }
      signal.addEventListener('abort', abort, { once: true });
      onWorkspace(workspace);
      workspace.reviewRecordedFile(id, file);
      void workspace.loadModel();
    });
  } finally {
    workspace.cleanup();
  }
}
