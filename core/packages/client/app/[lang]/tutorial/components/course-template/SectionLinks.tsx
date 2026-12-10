import Link from '@/components/AppLink';
import { T } from '@/i18n/tr';
import { validSectionHref, type SectionLink } from './studio/studio-model';

export default function SectionLinks({ links }: { links?: readonly SectionLink[] }) {
  const visible = links?.filter(link => validSectionHref(link.href));
  if (!visible?.length) return null;
  return <ul>{visible.map(({ href, label }, index) => <li key={index}>
    {href.startsWith('/')
      ? <Link href={href}><T {...label} /></Link>
      : <a href={href} target="_blank" rel="noreferrer"><T {...label} /></a>}
  </li>)}</ul>;
}
