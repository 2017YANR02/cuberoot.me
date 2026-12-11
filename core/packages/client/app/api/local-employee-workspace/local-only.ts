import type { NextRequest } from 'next/server';

export function localOnly<T extends unknown[]>(handler:(request:NextRequest,...args:T)=>Promise<Response>) {
  return async (request:NextRequest,...args:T) => {
    if (process.env.NODE_ENV!=='development' || process.env.CUBEROOT_LOCAL_WORKSPACE!=='1'
      || request.headers.get('host')!=='127.0.0.1:3040') return new Response(null,{status:404});
    return handler(request,...args);
  };
}
