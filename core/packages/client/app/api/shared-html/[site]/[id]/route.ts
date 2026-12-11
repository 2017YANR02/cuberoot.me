import { isPublicationToken, proxyPublicShare, publicShareUnavailable, shareOrigin, sharePath } from '@app-foundation/employee-workspace/share-contract';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, {params}: {params: Promise<{site: string; id: string}>}) {
  const {site, id} = await params;
  if (!isPublicationToken(id) || (site !== 'cuberoot' && site !== 'mira')) return publicShareUnavailable(404);
  const local = process.env.NODE_ENV !== 'production';
  const upstream = site === 'cuberoot'
    ? new URL('/v1/shared-html/' + id, shareOrigin('https://api.cuberoot.me', local ? process.env.SHARE_LOCAL_CUBE_API : undefined))
    : new URL(sharePath('mira', id), shareOrigin('https://mira.fans', local ? process.env.SHARE_LOCAL_MIRA_WEB : undefined));
  return proxyPublicShare(upstream);
}
