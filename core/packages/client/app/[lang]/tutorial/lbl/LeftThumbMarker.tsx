import { useId } from 'react';

export default function LeftThumbMarker() {
  const thumbShadingId = useId();
  return <svg viewBox="0 0 32 30" aria-hidden="true">
    <defs>
      <radialGradient id={thumbShadingId} cx="35%" cy="30%" r="80%">
        <stop stopColor="color-mix(in srgb, var(--accent) 45%, var(--accent-foreground))" />
        <stop offset="100%" stopColor="var(--accent)" />
      </radialGradient>
    </defs>
    <path fill={`url(#${thumbShadingId})`} d="M5.2 10.4C8.5 5.7 15.8 2 22 1.8c4.8-.2 8 2.4 8.8 6.8.8 4.8-1.4 9.2-5.2 12.9-3.4 3.3-7.8 6.1-12 6.4-4 .4-7.6-1.6-9.6-5.2-2.2-3.9-1.7-8.2 1.2-12.3Z" />
    <path className="lbl-left-thumb-nail" d="M12.9 10.5c2.6-2.6 6.5-4.8 9.8-5 2.8-.2 4.5 1.3 4.7 3.7.2 2.5-1.3 5-3.3 7.1-2 2-4.7 3.9-7.1 4.1-2.1.2-4.2-1.3-5.3-3.3-1.2-2.1-.7-4.7 1.2-6.6Z" />
    <path className="lbl-left-thumb-lunula" d="M11 15.1q4.7-.9 7.4 4.9c-.5.2-1 .4-1.4.4-2.1.2-4.2-1.3-5.3-3.3-.4-.6-.6-1.3-.7-2Z" />
  </svg>;
}
