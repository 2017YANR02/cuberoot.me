// The live site's environment switch waits for the local Next server itself.
function probe(request: Request) {
  const origin = request.headers.get('origin');
  if (process.env.NODE_ENV !== 'development' || !['localhost', '127.0.0.1'].includes(new URL(request.url).hostname)) {
    return new Response(null, { status: 404 });
  }
  if (origin !== 'https://cuberoot.me' && origin !== 'https://www.cuberoot.me') {
    return new Response(null, { status: 403 });
  }
  const headers = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Private-Network': 'true',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  return request.method === 'OPTIONS' ? new Response(null, { status: 204, headers })
    : new Response('cuberoot-local-ready', { headers });
}

export { probe as GET, probe as OPTIONS };
