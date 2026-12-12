import { isPublicationToken, proxyPublicShare, publicShareUnavailable, shareOrigin } from '@app-foundation/employee-workspace/share-contract';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, {params}: {params: Promise<{site: string; id: string}>}) {
  const {site, id} = await params;
  if (!isPublicationToken(id) || site !== 'cuberoot') return publicShareUnavailable(404);
  const local = process.env.NODE_ENV !== 'production';
  const upstream = new URL('/v1/shared-html/' + id, shareOrigin('https://api.cuberoot.me', local ? process.env.SHARE_LOCAL_CUBE_API : undefined));
  return proxyPublicShare(upstream);
}
