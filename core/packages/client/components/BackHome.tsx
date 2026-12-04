'use client';
import PageBackLink from './PageBackLink';
const ignoreEntry = () => false;

/** Default home return, overridden by an explicit entry continuation. */
export default function BackHome({ homeOnly, ...props }: { className?: string; prefetch?: false; miniProgramTarget?: 'tools' | 'account'; homeOnly?: boolean }) {
  return <PageBackLink {...props} acceptEntry={homeOnly ? ignoreEntry : undefined} />;
}
