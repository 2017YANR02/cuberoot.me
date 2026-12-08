import path from 'node:path';

export function timerVideoDirectory(uid: number) {
  return path.join(process.env.RECON_VIDEO_DIR || path.join(process.cwd(), '.recon-videos'), 'timer-shares', String(uid));
}
