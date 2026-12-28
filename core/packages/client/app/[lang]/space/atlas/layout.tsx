import { pageMetadata } from '../../../../lib/page-meta';

export const generateMetadata = pageMetadata('space/atlas');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
