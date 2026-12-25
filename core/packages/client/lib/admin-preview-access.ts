import { NextResponse, type NextRequest } from 'next/server';
import { decodeWebSessionUserEnvelope } from '@cuberoot/shared/auth/web-session';
import { PAGE_SESSION_COOKIE } from './home-card-access';
import { SITE_READER_HEADERS } from './api-base';
import { pageAccessApiUrl } from './page-access-api';

export const ADMIN_PREVIEW_HEADERS = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
};

/** Unreleased pages are private until launch, independently of homepage card locks. */
export function isAdminPreviewPath(pathname: string): boolean {
  try { pathname = decodeURIComponent(pathname); } catch { return false; }
  return /^\/(?:en\/|zh\/)?(?:shop|daily)(?:\/|$)/.test(pathname);
}

export async function adminPreviewAccessDenied(request: NextRequest): Promise<NextResponse | null> {
  const token = request.cookies.get(PAGE_SESSION_COOKIE)?.value;
  if (token && token.length <= 8192 && !/[\r\n]/.test(token)) {
    try {
      const response = await fetch(pageAccessApiUrl('session'), {
        headers: { ...SITE_READER_HEADERS, Authorization: `Bearer ${token}` },
        cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(5000),
      });
      if (response.ok && decodeWebSessionUserEnvelope(await response.json())?.user.isAdmin === true) return null;
    } catch { /* Unavailable verification never exposes a private preview. */ }
  }
  return new NextResponse('Not Found', { status: 404, headers: ADMIN_PREVIEW_HEADERS });
}
