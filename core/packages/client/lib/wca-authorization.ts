const WCA_CLIENT_ID = 'mPeg5FiAn7l0CcyQ9CdiSEn3XlBrcA7IMw6Vd9AOsz4';
const WCA_AUTHORIZE_URL = 'https://www.worldcubeassociation.org/oauth/authorize';

export function wcaAuthorizationUrl(state: string) {
  const redirectUri = window.location.origin + '/auth/callback';
  const params = [
    `client_id=${encodeURIComponent(WCA_CLIENT_ID)}`,
    `redirect_uri=${encodeURIComponent(redirectUri)}`,
    'response_type=token',
    'scope=public',
    `state=${encodeURIComponent(state)}`,
  ].join('&');

  return `${WCA_AUTHORIZE_URL}?${params}`;
}
