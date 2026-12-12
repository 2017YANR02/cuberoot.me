import { pageMetadata } from '@/lib/page-meta';
import LocalWorkspaceLogin from './LocalWorkspaceLogin';
import WorkspaceNavigation from '../workspace/WorkspaceNavigation';
const title = pageMetadata('admin');
export async function generateMetadata(props: Parameters<typeof title>[0]) { return { ...await title(props), robots: { index: false, follow: false } }; }
export default function Layout({ children }: { children: React.ReactNode }) {
  const page = <WorkspaceNavigation>{children}</WorkspaceNavigation>;
  return process.env.NODE_ENV === 'development' && process.env.CUBEROOT_LOCAL_WORKSPACE === '1'
    ? <LocalWorkspaceLogin>{page}</LocalWorkspaceLogin> : page;
}
