import { pageMetadata } from '@/lib/page-meta';
import TeamRoom from './TeamRoom';

const title = pageMetadata('admin/team-room');
export async function generateMetadata(props: Parameters<typeof title>[0]) {
  return {...await title(props), robots:{index:false,follow:false}};
}
export default function Page() { return <TeamRoom/>; }
