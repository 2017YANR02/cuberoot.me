import { pageMetadata } from '@/lib/page-meta';

const templateMetadata = pageMetadata('tutorial/template');

export const generateMetadata: typeof templateMetadata = async props => ({
  ...await templateMetadata(props),
  robots: { index: false, follow: false },
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
