// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { openVideoFile, type VideoFileSource } from '@/lib/video-recon/engine/frame-stream';
import { createVideoWorkspace } from '@/lib/video-recon/workspace';

vi.mock('@/lib/video-recon/engine/frame-stream', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/video-recon/engine/frame-stream')>(),
  openVideoFile: vi.fn(),
}));

it('retains a stopped timer movie when the detector tab effect runs during decoder startup', async () => {
  const decoder = Promise.withResolvers<VideoFileSource>();
  vi.mocked(openVideoFile).mockReturnValueOnce(decoder.promise);
  const canvas = document.createElement('canvas');
  vi.spyOn(canvas, 'getContext').mockReturnValue(null);
  const workspace = createVideoWorkspace(canvas, 'record', vi.fn());
  const file = new File(['recording'], 'solve.mp4', { type: 'video/mp4' });
  const source = {
    duration: 4.7, sourceFps: 50, videoSize: { width: 1920, height: 1080 },
    next: vi.fn(), preview: vi.fn().mockResolvedValue(null), previewAdjacent: vi.fn(),
    async *thumbnails() { /* No decoded frames in this handoff fixture. */ },
    seek: vi.fn(), close: vi.fn(),
  };
  try {
    const opening = workspace.openLocalReview({ file, scramble: '', autoStart: true });
    workspace.selectTab('detector');
    decoder.resolve(source);
    await opening;
    expect(workspace.getSnapshot()).toMatchObject({ activeTab: 'detector', sourceKind: 'video', sourceFile: file });
    expect(source.close).not.toHaveBeenCalled();
  } finally {
    workspace.cleanup();
  }
});
