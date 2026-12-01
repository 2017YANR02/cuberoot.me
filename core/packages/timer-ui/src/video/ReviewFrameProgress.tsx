import './video-recon-progress.css';
export function VideoFrameProgressRing({ progress, label }: { progress: number; label: string }) {
  return <svg className="video-frame-progress-ring" role="progressbar" aria-label={label}
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
    <rect x="1" y="1" rx="9" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - progress} />
  </svg>;
}
