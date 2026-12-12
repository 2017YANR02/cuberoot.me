export type MediaCheck = 'marked' | 'unreadable' | 'none';

// Inspect the original locally. The binary readers are not needed for text posts.
export async function checkForumMedia(file: File): Promise<MediaCheck> {
  try {
    const marked = file.type.startsWith('video/')
      ? await (await import('@cuberoot/shared/forum-ai-video')).detectVideoAi(file)
      : (await import('@cuberoot/shared/forum-ai-image')).detectImageAi(new Uint8Array(await file.arrayBuffer()));
    return marked ? 'marked' : 'none';
  } catch {
    // A failed read must not lose the attachment or be presented as a clean result.
    return 'unreadable';
  }
}
