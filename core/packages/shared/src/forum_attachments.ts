import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';

const publicHosts = new Set(['api.cuberoot.me', 'cuberoot.me', 'www.cuberoot.me']);

// Use rendered images, not links or code examples. Resolve definitions after
// traversal so forward references keep their place in the feed.
export function forumImageUrls(markdown: string, limit = Infinity): string[] {
  if (!markdown.includes('![')) return [];
  const root = fromMarkdown(markdown, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  const definitions = new Map<string, string>();
  const images: Array<{ url: string } | { identifier: string }> = [];
  const stack = [...root.children].reverse();
  while (stack.length) {
    const node = stack.pop()!;
    if (node.type === 'image' || node.type === 'imageReference') images.push(node);
    else if (node.type === 'definition' && !definitions.has(node.identifier)) definitions.set(node.identifier, node.url);
    else if ('children' in node) {
      for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
    }
  }
  const urls = new Set<string>();
  for (const image of images) {
    const url = ('url' in image ? image.url : definitions.get(image.identifier))?.trim();
    if (url && /^(?:https?:\/\/|\/[^/])/i.test(url)) urls.add(url);
    if (urls.size >= limit) break;
  }
  return [...urls];
}

// Never fetch user URLs. Match the public article image route and thumbnail
// aliases, including query strings and percent-encoded numeric IDs.
export function forumImageIds(markdown: string, thumbnailWidths: ReadonlySet<number>): string[] {
  const ids = new Set<string>();
  for (const value of forumImageUrls(markdown)) {
    try {
      const url = new URL(value, 'https://cuberoot.me');
      if (!publicHosts.has(url.hostname) || url.port || url.username || url.password) continue;
      const match = /^\/v1\/article\/img\/([^/]+)(?:\/thumb\/([^/]+))?\/?$/.exec(url.pathname);
      if (!match) continue;
      if (match[2] && (url.searchParams.get('v') !== '1' || !thumbnailWidths.has(Number(decodeURIComponent(match[2]))))) continue;
      const id = Number(decodeURIComponent(match[1]));
      if (Number.isSafeInteger(id) && id > 0) ids.add(String(id));
    } catch {
      // Invalid URL or percent encoding is not an attachment.
    }
  }
  return [...ids];
}
