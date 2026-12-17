import { pageMetadata } from '../../../lib/page-meta';

export const generateMetadata = pageMetadata('logo');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
