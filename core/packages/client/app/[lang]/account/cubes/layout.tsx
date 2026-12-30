import { pageMetadata } from '@/lib/page-meta';

export const generateMetadata = pageMetadata('account/cubes');
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
