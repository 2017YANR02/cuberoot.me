import { cityMapPath } from './space-shanghai-policy';

type Binding = { collisionBytes?: number; collisionSha256?: string };

export function boundSurvey(link?: Binding): link is Required<Binding> {
  return !!link && typeof link.collisionBytes === 'number' && Number.isSafeInteger(link.collisionBytes) &&
    link.collisionBytes > 0 && typeof link.collisionSha256 === 'string' && /^[a-f0-9]{64}$/.test(link.collisionSha256);
}

// Consume the map while the manifests load. Only its verified bytes may
// authorize geometry. A failed refresh must not discard the usable preview.
export async function verifiedSurvey(response: Response, signal: AbortSignal, binding?: Binding | Promise<Binding | undefined>):
  Promise<{data:unknown; matched:boolean}> {
  signal.throwIfAborted();
  if (!response.ok) throw Error('Shanghai map HTTP ' + response.status);
  const [first, link] = await Promise.all([response.arrayBuffer(), binding]);
  signal.throwIfAborted();
  const parse = (bytes: ArrayBuffer): unknown => JSON.parse(new TextDecoder().decode(bytes));
  if (boundSurvey(link) && globalThis.crypto?.subtle) {
    const matches = async (bytes: ArrayBuffer) => {
      if (bytes.byteLength !== link.collisionBytes) return false;
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      return Array.from(hash, b => b.toString(16).padStart(2,'0')).join('') === link.collisionSha256;
    };
    try {
      const matched = await matches(first);
      signal.throwIfAborted();
      if (matched) return {data:parse(first), matched:true};
      const fresh = await fetch(cityMapPath, {signal, cache:'reload'});
      if (fresh.ok) {
        const bytes = await fresh.arrayBuffer();
        signal.throwIfAborted();
        const verified = await matches(bytes);
        signal.throwIfAborted();
        if (verified) return {data:parse(bytes), matched:true};
      }
    } catch {
      // A disconnected body, unreadable refresh or unavailable digest cannot
      // promote the original map. Cancellation must still stop the whole job.
      signal.throwIfAborted();
    }
  }
  signal.throwIfAborted();
  return {data:parse(first), matched:false};
}
