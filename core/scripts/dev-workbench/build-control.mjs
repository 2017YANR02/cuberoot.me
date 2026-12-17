import { setTimeout as sleep } from 'node:timers/promises';

export function estimatedDuration(samples, fallbackSeconds) {
  if (!samples.length) return fallbackSeconds * 1000;
  const sorted = [...samples].sort((a, b) => a - b);
  return Math.round((sorted[sorted.length >> 1] + sorted[(sorted.length - 1) >> 1]) / 2);
}

// Each detached command owns a separate process group. Wait for the whole group
// before handing shared workspace outputs to the next queued build.
export async function stopGroup(pid) {
  if (!pid) return;
  try {
    process.kill(-pid, 'SIGTERM');
    for (let i = 0; i < 40; i++) {
      await sleep(100);
      process.kill(-pid, 0);
    }
    process.kill(-pid, 'SIGKILL');
    for (let i = 0; i < 10; i++) {
      await sleep(100);
      process.kill(-pid, 0);
    }
    throw new Error('Could not confirm build process group exit');
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}
