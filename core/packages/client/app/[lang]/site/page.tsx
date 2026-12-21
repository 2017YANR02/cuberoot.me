import { preload } from 'react-dom';
import SitesPageClient from './SitesPageClient';
import { fetchInitialNavDirectory } from './nav-sites-server';
import { SITE_ICON_ATLAS } from './site-icons';

export const revalidate = 60;

export default async function SitesPage() {
  preload(SITE_ICON_ATLAS.spriteUrl, { as: 'image', fetchPriority: 'high' });
  const initial = await fetchInitialNavDirectory();
  return (
    <SitesPageClient
      initialSites={initial?.sites ?? null}
      initialTopics={initial?.topics ?? null}
    />
  );
}
