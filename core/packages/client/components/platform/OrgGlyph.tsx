/** Same silhouette from the collapsed rail to the empty list illustration. */
const glyphs = {
  home: <>
    <rect x="2.5" y="3" width="8" height="10.5" rx="2" fill="currentColor" />
    <rect x="14" y="11" width="7.5" height="10" rx="2" />
    <path d="M14 4h7.5v3.5H14zM3 17h7.5v3.5H3z" />
  </>,
  campuses: <>
    <path d="M3 21V9l9-6.5L21 9v12z" />
    <path d="M9 21v-6h6v6M1.5 10 12 2.5 22.5 10" fill="none" />
    <circle cx="12" cy="9.5" r="1.5" fill="currentColor" />
  </>,
  classes: <>
    <path d="M12 6Q9 3 2 4v14q6-1 10 2 4-3 10-2V4Q15 3 12 6Z" />
    <path d="M12 6v14M5 8l3.5.7M5 12l3.5.7" fill="none" />
    <path d="M16 4v7l1.5-1.3L19 11V4Z" fill="currentColor" strokeWidth="1" />
  </>,
  students: <>
    <path d="M5.5 10v6.5q6.5 5 13 0V10" />
    <path d="m1.5 8 10.5-5 10.5 5L12 13Z" fill="currentColor" />
    <path d="M22 8v7" />
  </>,
  sessions: <>
    <rect x="3" y="4" width="18" height="17" rx="3" />
    <path d="M3 9h18M7 2v4m10-4v4m-8.5 9 2.5 2.5 5-5" fill="none" />
  </>,
  packages: <>
    <path d="m12 2 9 5v10l-9 5-9-5V7z" />
    <path d="m3 7 9 5 9-5m-9 5v10" fill="none" />
    <path d="m7 5 9 5v4l2-1V9L9 4Z" stroke="none" fill="currentColor" />
  </>,
  training: <>
    <path d="M14 3a9.5 9.5 0 1 0 7 7" />
    <path d="M12 7a5 5 0 1 0 5 5M12 12l5-5" fill="none" />
    <path d="M17 7V5l3-3v2h2l-3 3Z" fill="currentColor" />
  </>,
  reports: <>
    <path d="M6 2.5h9l5 5v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Z" />
    <path d="M14 3v5h5M8 17v-3m4 3v-6m4 6v-4" fill="none" />
  </>,
  members: <>
    <circle cx="9" cy="8" r="4" />
    <path d="M2 20a7 6 0 0 1 14 0Z" />
    <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14q4 1.5 4 6h-2" fill="none" />
  </>,
  operations: <>
    <path d="M3 15h3v6H3Zm7-4h3v10h-3Zm7-4h3v14h-3Z" />
    <path d="m2.5 10 6-5 3.5 1.5L18 2" fill="none" />
  </>,
  verification: <>
    <path d="M12 2q4 3 9 3v5q0 8-9 12-9-4-9-12V5q5 0 9-3Z" />
    <path d="m8 12 2.7 2.7 5.5-6" fill="none" />
  </>,
  audit: <>
    <path d="M3 18V4q0-2 2-2h11q2 0 2 2v12H9v2a3 3 0 0 1-6 0Z" />
    <path d="M6 21h12q3 0 3-3v-2h-3M7 7h7m-7 4h4" fill="none" />
  </>,
  invite: <>
    <rect x="2" y="5" width="20" height="15" rx="3" />
    <path d="m3 7 9 7 9-7" fill="none" />
  </>,
  templates: <>
    <rect x="6.5" y="2.5" width="14.5" height="15" rx="2.5" />
    <path d="M10 7h7m-7 4h4M3 7v12q0 2.5 2.5 2.5h11" fill="none" />
  </>,
} as const;

export type OrgGlyphName = keyof typeof glyphs;

export function OrgGlyph({ name, size = 20, className }: {
  name: OrgGlyphName; size?: number; className?: string;
}) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24"
    fill="color-mix(in srgb, currentColor 10%, transparent)" stroke="currentColor"
    strokeWidth={size >= 32 ? 1.4 : 1.8} strokeLinecap="round" strokeLinejoin="round">
    {glyphs[name]}
  </svg>;
}
