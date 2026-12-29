import { pageMetadata } from '../../../../lib/page-meta';
import { AtlasProvider } from './AtlasData';
import { atlasRegions } from './regions';

export const generateMetadata = pageMetadata('space/atlas');

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AtlasProvider regions={atlasRegions}>{children}</AtlasProvider>;
}
