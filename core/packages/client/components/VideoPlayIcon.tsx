/** Marks a video or animation link. Playback controls use their own icons. */
export default function VideoPlayIcon({ size = '1em', className }: { size?: number | string; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none">
    <circle cx="12" cy="12" r="10.75" stroke="currentColor" strokeWidth="1.5" />
    <path fill="currentColor" d="M9 7.9a.7.7 0 0 1 1.06-.6l6.8 4.1a.7.7 0 0 1 0 1.2l-6.8 4.1A.7.7 0 0 1 9 16.1Z" />
  </svg>;
}
