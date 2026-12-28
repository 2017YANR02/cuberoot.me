import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('math/exponential-relations');

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
