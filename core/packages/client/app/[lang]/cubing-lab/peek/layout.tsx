import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('cubing-lab/peek');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
