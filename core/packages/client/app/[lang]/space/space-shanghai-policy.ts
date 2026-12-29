// The public shell must not import Three.js to decide which resources to prefetch.
// Next opts production into a verified bundle at build time. An explicit flag
// also supports separately provisioned resources and the offline Mac player.
const streaming = process.env.NEXT_PUBLIC_SPACE_STREAMING;
export const useCityStream = streaming === '1' || (streaming !== '0' && process.env.NODE_ENV === 'development');
export const cityStreamPath = '/assets/space/shanghai-stream/';
export const cityMapPath = '/assets/space/shanghai-v1/huangpu.json?v=20260908-traffic';
