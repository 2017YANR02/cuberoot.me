import { Database } from 'lucide-react';
import { DevBrandMark } from '../../_shared/DevDirectory';
import { LANGUAGE_BRANDS } from '../language-brands';

export default function LanguageMark({ slug, size }: { slug: string; size: number }) {
  const brand = LANGUAGE_BRANDS[slug];

  if (brand) return <DevBrandMark brand={brand} size={size} />;
  return slug === 'sql' ? <Database size={size} aria-hidden="true" /> : null;
}
