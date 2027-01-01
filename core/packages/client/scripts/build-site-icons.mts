#!/usr/bin/env node
/**
 * Build-time icon crawler & WebP sprite atlas generator for /site.
 *
 * Fetches real, high-resolution favicons for every live site in /v1/nav/sites,
 * rejects placeholder/default globes (Google S2 404 globe, DuckDuckGo default),
 * deduplicates identical icons by normalized pixel hash, and packs them into a
 * single content-hashed WebP sprite sheet under public/icons/nav-sites/.
 *
 * Usage:
 *   pnpm --filter @cuberoot/client build:site-icons
 *   node --import tsx scripts/build-site-icons.mts [--input path.json] [--contact-sheet path.png]
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { googleBrandKey, primarySiteIconKey } from '../app/[lang]/site/site-icon-key.ts';

interface SiteRecord {
  id: number;
  name: string;
  url: string;
  status?: string | null;
}

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIR = path.resolve(SCRIPT_DIR, '..');
const PUBLIC_DIR = path.join(CLIENT_DIR, 'public');
const SPRITE_DIR = path.join(PUBLIC_DIR, 'icons', 'nav-sites');
const MANIFEST_PATH = path.join(CLIENT_DIR, 'app', '[lang]', 'site', 'data', 'site-icon-atlas.ts');

const API_URL = process.env.SITE_ICONS_API_URL || 'https://api.cuberoot.me/v1/nav/sites?v=3';
const CELL_SIZE = 52;
const INNER_SIZE = 48; // Exact 2.0x Retina for 24x24px display + 2px transparent gutter per side
const SPRITE_COLS = 16;
const CONCURRENCY = 24;
const FETCH_TIMEOUT_MS = 6500;

const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// Crisp vector brand icons for high-frequency platforms (Google Workspace, etc.)
const BRAND_SVGS: Record<string, string> = {
  'brand:google-sheets': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M14 4h24l16 16v36a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#0F9D58"/>
    <path d="M38 4v16h16L38 4z" fill="#87CEAC"/>
    <path d="M18 30h28v20H18z" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>
    <path d="M18 37h28M18 44h28M30 30v20" stroke="#fff" stroke-width="2.8"/>
  </svg>`,
  'brand:google-docs': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M14 4h24l16 16v36a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#4285F4"/>
    <path d="M38 4v16h16L38 4z" fill="#A1C2FA"/>
    <path d="M19 31h26M19 39h26M19 47h18" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,
  'brand:google-slides': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M14 4h24l16 16v36a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#F4B400"/>
    <path d="M38 4v16h16L38 4z" fill="#FADA80"/>
    <rect x="18" y="30" width="28" height="19" rx="2" fill="none" stroke="#fff" stroke-width="3.2"/>
    <rect x="23" y="35" width="18" height="9" rx="1" fill="#fff"/>
  </svg>`,
  'brand:google-drawings': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M14 4h24l16 16v36a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#DB4437"/>
    <path d="M38 4v16h16L38 4z" fill="#F4A39B"/>
    <circle cx="28" cy="38" r="8" fill="#fff" opacity="0.92"/>
    <rect x="30" y="36" width="14" height="14" rx="1.5" fill="#fff" opacity="0.72"/>
  </svg>`,
  'brand:google-forms': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M14 4h24l16 16v36a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#673AB7"/>
    <path d="M38 4v16h16L38 4z" fill="#B39DDB"/>
    <circle cx="21" cy="32" r="2.5" fill="#fff"/><path d="M27 32h17" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="21" cy="40" r="2.5" fill="#fff"/><path d="M27 40h17" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="21" cy="48" r="2.5" fill="#fff"/><path d="M27 48h13" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>
  </svg>`,
  'brand:google-drive': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <polygon points="22,10 42,10 59,40 39,40" fill="#FBBC04"/>
    <polygon points="5,40 22,10 32,27 15,56" fill="#0F9D58"/>
    <polygon points="15,56 25,40 59,40 49,56" fill="#4285F4"/>
  </svg>`,
  'brand:google-colab': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M21 18a14 14 0 1 0 9.9 23.9l-4.5-4.5A7.6 7.6 0 1 1 21 24.4a7.6 7.6 0 0 1 5.4 2.2l4.5-4.5A14 14 0 0 0 21 18z" fill="#F9AB00"/>
    <path d="M43 18a14 14 0 0 0-9.9 4.1l4.5 4.5a7.6 7.6 0 1 1 0 10.8l-4.5 4.5A14 14 0 1 0 43 18z" fill="#E8710A"/>
    <path d="M26.4 37.4l4.5 4.5a14 14 0 0 0 0-19.8l-4.5 4.5a7.6 7.6 0 0 1 0 10.8z" fill="#E8710A"/>
    <path d="M37.6 26.6l-4.5-4.5a14 14 0 0 0 0 19.8l4.5-4.5a7.6 7.6 0 0 1 0-10.8z" fill="#F9AB00"/>
  </svg>`,
  'brand:google-sites': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M14 4h24l16 16v36a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="#4759B8"/>
    <path d="M38 4v16h16L38 4z" fill="#9FA8DA"/>
    <rect x="18" y="29" width="28" height="5" rx="1.5" fill="#fff"/>
    <rect x="18" y="37" width="18" height="13" rx="1.5" fill="#fff"/>
    <rect x="39" y="37" width="7" height="13" rx="1.5" fill="#fff"/>
  </svg>`,
  'brand:google-play': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M11 8.5c-.6.7-1 1.7-1 3v41c0 1.3.4 2.3 1 3l.2.2 23-23v-.4l-23-23-.2.2z" fill="#4285F4"/>
    <path d="M41.8 40.3l-7.6-7.6v-.4l7.6-7.6.2.1 9.1 5.2c2.6 1.5 2.6 3.9 0 5.4l-9.1 5.2-.2-.3z" fill="#FBBC04"/>
    <path d="M42 40.2L34.2 32 11 55.2c.9.9 2.3 1 4 .1l27-15.1z" fill="#EA4335"/>
    <path d="M42 23.8L15 8.7c-1.7-1-3.1-.8-4 .1L34.2 32 42 23.8z" fill="#34A853"/>
  </svg>`,
};

// Local high-res assets already in client/public
const LOCAL_HOST_ASSETS: Record<string, string> = {
  'cuberoot.me': path.join(PUBLIC_DIR, 'icons', 'CubeRoot.png'),
  'worldcubeassociation.org': path.join(PUBLIC_DIR, 'icons', 'wca.svg'),
  'cstimer.net': path.join(PUBLIC_DIR, 'cstimer_logo.png'),
  'blddb.net': path.join(PUBLIC_DIR, 'icons', 'upstream', 'blddb.png'),
};

/** Parse a Windows .ico container and decode its largest/highest-depth frame to a PNG buffer. */
async function decodeIcoToPng(buf: Buffer): Promise<Buffer | null> {
  if (buf.length < 6) return null;
  const reserved = buf.readUInt16LE(0);
  const type = buf.readUInt16LE(2);
  const count = buf.readUInt16LE(4);
  if (reserved !== 0 || (type !== 1 && type !== 2) || count === 0 || count > 64) return null;

  interface Entry {
    width: number;
    height: number;
    bitCount: number;
    size: number;
    offset: number;
  }
  const entries: Entry[] = [];
  for (let i = 0; i < count; i++) {
    const base = 6 + i * 16;
    if (base + 16 > buf.length) break;
    const width = buf[base] || 256;
    const height = buf[base + 1] || 256;
    const bitCount = buf.readUInt16LE(base + 6);
    const size = buf.readUInt32LE(base + 8);
    const offset = buf.readUInt32LE(base + 12);
    if (offset + size <= buf.length && size > 0) {
      entries.push({ width, height, bitCount, size, offset });
    }
  }
  if (entries.length === 0) return null;

  // Prefer frames >= 32px, closest to 64-128px, then largest overall, then highest bpp.
  entries.sort((a, b) => {
    const score = (e: Entry) => {
      const dim = Math.min(e.width, e.height);
      const sizeScore = dim >= 48 && dim <= 128 ? 10000 + dim : dim * 10;
      return sizeScore + e.bitCount;
    };
    return score(b) - score(a);
  });

  for (const entry of entries) {
    const slice = buf.subarray(entry.offset, entry.offset + entry.size);
    // PNG signature inside ICO
    if (slice.length >= 8 && slice[0] === 0x89 && slice[1] === 0x50 && slice[2] === 0x4e && slice[3] === 0x47) {
      return slice;
    }
    // BMP/DIB inside ICO
    try {
      const png = await decodeIcoDibToPng(slice, entry.width, entry.height);
      if (png) return png;
    } catch {
      // Try next entry
    }
  }
  return null;
}

async function decodeIcoDibToPng(dib: Buffer, fallbackW: number, fallbackH: number): Promise<Buffer | null> {
  if (dib.length < 40) return null;
  const headerSize = dib.readUInt32LE(0);
  if (headerSize < 40 || headerSize > dib.length) return null;

  const width = dib.readInt32LE(4) || fallbackW;
  const rawHeight = dib.readInt32LE(8);
  const height = Math.abs(rawHeight) / 2 || fallbackH;
  const topDown = rawHeight < 0;
  const bpp = dib.readUInt16LE(14);
  const compression = dib.readUInt32LE(16);
  const colorsUsed = dib.readUInt32LE(32);

  if (compression !== 0 || width <= 0 || height <= 0 || width > 512 || height > 512) return null;
  if (![1, 4, 8, 24, 32].includes(bpp)) return null;

  const paletteCount = bpp <= 8 ? (colorsUsed || (1 << bpp)) : 0;
  const paletteOffset = headerSize;
  const pixelOffset = paletteOffset + paletteCount * 4;
  const xorRowBytes = Math.floor((width * bpp + 31) / 32) * 4;
  const andRowBytes = Math.floor((width + 31) / 32) * 4;
  const andOffset = pixelOffset + xorRowBytes * height;
  if (pixelOffset + xorRowBytes * height > dib.length) return null;
  const hasAndMask = andOffset + andRowBytes * height <= dib.length;

  const rgba = Buffer.alloc(width * height * 4);
  let hasNonZeroAlpha = false;

  for (let row = 0; row < height; row++) {
    const srcRow = topDown ? row : height - 1 - row;
    const rowBase = pixelOffset + srcRow * xorRowBytes;
    const andBase = andOffset + srcRow * andRowBytes;

    for (let x = 0; x < width; x++) {
      let r = 0, g = 0, b = 0, a = 255;
      if (bpp === 32) {
        const p = rowBase + x * 4;
        b = dib[p];
        g = dib[p + 1];
        r = dib[p + 2];
        a = dib[p + 3];
        if (a > 0) hasNonZeroAlpha = true;
      } else if (bpp === 24) {
        const p = rowBase + x * 3;
        b = dib[p];
        g = dib[p + 1];
        r = dib[p + 2];
      } else if (bpp === 8) {
        const idx = dib[rowBase + x];
        const pal = paletteOffset + idx * 4;
        b = dib[pal] ?? 0;
        g = dib[pal + 1] ?? 0;
        r = dib[pal + 2] ?? 0;
      } else if (bpp === 4) {
        const byte = dib[rowBase + (x >> 1)];
        const idx = (x & 1) === 0 ? (byte >> 4) : (byte & 0x0f);
        const pal = paletteOffset + idx * 4;
        b = dib[pal] ?? 0;
        g = dib[pal + 1] ?? 0;
        r = dib[pal + 2] ?? 0;
      } else if (bpp === 1) {
        const byte = dib[rowBase + (x >> 3)];
        const idx = (byte >> (7 - (x & 7))) & 1;
        const pal = paletteOffset + idx * 4;
        b = dib[pal] ?? 0;
        g = dib[pal + 1] ?? 0;
        r = dib[pal + 2] ?? 0;
      }

      if (hasAndMask && bpp !== 32) {
        const maskByte = dib[andBase + (x >> 3)];
        const masked = (maskByte >> (7 - (x & 7))) & 1;
        if (masked) a = 0;
      }

      const dst = (row * width + x) * 4;
      rgba[dst] = r;
      rgba[dst + 1] = g;
      rgba[dst + 2] = b;
      rgba[dst + 3] = a;
    }
  }

  // Some 32-bit ICOs store 0 in all alpha bytes and rely on the AND mask instead.
  if (bpp === 32 && !hasNonZeroAlpha) {
    for (let row = 0; row < height; row++) {
      const srcRow = topDown ? row : height - 1 - row;
      const andBase = andOffset + srcRow * andRowBytes;
      for (let x = 0; x < width; x++) {
        let a = 255;
        if (hasAndMask) {
          const maskByte = dib[andBase + (x >> 3)];
          if ((maskByte >> (7 - (x & 7))) & 1) a = 0;
        }
        rgba[(row * width + x) * 4 + 3] = a;
      }
    }
  }

  return sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

interface NormalizedIcon {
  rgba: Buffer; // CELL_SIZE x CELL_SIZE x 4
  hash: string;
  srcWidth: number;
  srcHeight: number;
}

function isSvgBuffer(buf: Buffer, contentType: string): boolean {
  if (contentType.includes('svg')) return true;
  const head = buf.subarray(0, 512).toString('utf8').trimStart();
  return head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'));
}

function isIcoBuffer(buf: Buffer, contentType: string, url: string): boolean {
  if (buf.length >= 4 && buf[0] === 0 && buf[1] === 0 && (buf[2] === 1 || buf[2] === 2) && buf[3] === 0) {
    return true;
  }
  if (contentType.includes('icon') && !contentType.includes('png') && !contentType.includes('svg')) {
    return true;
  }
  return url.toLowerCase().endsWith('.ico') && buf[0] === 0 && buf[1] === 0;
}

async function normalizeImageBuffer(
  buf: Buffer,
  contentType = '',
  url = '',
): Promise<NormalizedIcon | null> {
  if (!buf || buf.length < 24) return null;

  // Reject HTML error pages masquerading as favicons
  const headText = buf.subarray(0, 256).toString('utf8').trimStart().toLowerCase();
  if (
    headText.startsWith('<!doctype html') ||
    headText.startsWith('<html') ||
    headText.startsWith('<head') ||
    headText.startsWith('<body') ||
    headText.startsWith('{"error')
  ) {
    return null;
  }

  let input: Buffer = buf;
  const svg = isSvgBuffer(buf, contentType);
  if (svg) {
    const svgText = buf.toString('utf8');
    // librsvg does not support CSS Color 4 (oklch/oklab/color-mix) or CSS variables;
    // skip so we fall through to PNG/ICO/manifest alternatives instead of rendering a black box.
    if (/\b(?:oklch|oklab|color-mix)\s*\(/i.test(svgText)) return null;
  }
  if (!svg && isIcoBuffer(buf, contentType, url)) {
    const decoded = await decodeIcoToPng(buf);
    if (!decoded) return null;
    input = decoded;
  }

  try {
    const instance = svg ? sharp(input, { density: 300 }) : sharp(input, { animated: false });
    const meta = await instance.metadata();
    const srcWidth = meta.width ?? 0;
    const srcHeight = meta.height ?? 0;
    if (srcWidth < 8 || srcHeight < 8) return null;
    // Reject absurdly wide banners (> 3.5:1 aspect ratio) that aren't icons
    if (Math.max(srcWidth, srcHeight) / Math.min(srcWidth, srcHeight) > 3.5) return null;

    const resized = await instance
      .ensureAlpha()
      .resize(INNER_SIZE, INNER_SIZE, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
        kernel: 'lanczos3',
      })
      .extend({
        top: Math.floor((CELL_SIZE - INNER_SIZE) / 2),
        bottom: Math.ceil((CELL_SIZE - INNER_SIZE) / 2),
        left: Math.floor((CELL_SIZE - INNER_SIZE) / 2),
        right: Math.ceil((CELL_SIZE - INNER_SIZE) / 2),
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .raw()
      .toBuffer();

    if (!isMeaningfulImage(resized)) return null;

    const hash = crypto.createHash('sha256').update(resized).digest('hex');
    return { rgba: resized, hash, srcWidth, srcHeight };
  } catch {
    return null;
  }
}

/** Reject blank transparent images or flat single-color squares. */
function isMeaningfulImage(rgba: Buffer): boolean {
  let opaquePixels = 0;
  let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3];
    if (a > 24) {
      opaquePixels++;
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      if (r < minR) minR = r;
      if (r > maxR) maxR = r;
      if (g < minG) minG = g;
      if (g > maxG) maxG = g;
      if (b < minB) minB = b;
      if (b > maxB) maxB = b;
    }
  }
  if (opaquePixels < 20) return false;
  // Pure solid rectangle or rounded square with zero color variation is usually broken
  const colorSpread = (maxR - minR) + (maxG - minG) + (maxB - minB);
  const totalPixels = rgba.length / 4;
  if (colorSpread < 12 && opaquePixels > totalPixels * 0.65) return false;
  return true;
}

/** Check mean absolute pixel difference against known placeholder globes. */
function matchesAnyPlaceholder(rgba: Buffer, placeholders: Buffer[]): boolean {
  for (const ref of placeholders) {
    if (ref.length !== rgba.length) continue;
    let diff = 0;
    for (let i = 0; i < rgba.length; i += 4) {
      diff +=
        Math.abs(rgba[i] - ref[i]) +
        Math.abs(rgba[i + 1] - ref[i + 1]) +
        Math.abs(rgba[i + 2] - ref[i + 2]) +
        Math.abs(rgba[i + 3] - ref[i + 3]);
    }
    const meanDiff = diff / rgba.length;
    if (meanDiff < 4.0) return true;
  }
  return false;
}

async function fetchWithTimeout(
  url: string,
  accept = '*/*',
  timeoutMs = FETCH_TIMEOUT_MS,
  checkFinalUrlEarly?: (finalUrl: string) => boolean,
): Promise<{ status: number; ok: boolean; finalUrl: string; contentType: string; buf: Buffer } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: accept,
      },
    });
    const finalUrl = res.url || url;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    // If the redirect destination already determines the icon (e.g. bit.ly -> docs.google.com/spreadsheets),
    // skip downloading multi-megabyte HTML bodies.
    if (checkFinalUrlEarly?.(finalUrl)) {
      await res.body?.cancel().catch(() => {});
      return { status: res.status, ok: res.ok, finalUrl, contentType, buf: Buffer.alloc(0) };
    }
    // Guard against huge downloads (max 3 MB)
    const len = Number(res.headers.get('content-length') || '0');
    if (len > 3 * 1024 * 1024) {
      await res.body?.cancel().catch(() => {});
      return null;
    }
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength > 3 * 1024 * 1024) return null;
    return {
      status: res.status,
      ok: res.ok,
      finalUrl,
      contentType,
      buf: Buffer.from(arrayBuf),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface CandidateLink {
  url: string;
  priority: number;
}

function parseAttributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tag)) !== null) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return attrs;
}

function parseSizeScore(sizes?: string): number {
  if (!sizes) return 0;
  if (sizes.toLowerCase() === 'any') return 120;
  let best = 0;
  for (const part of sizes.split(/\s+/)) {
    const m = part.match(/^(\d+)x(\d+)$/i);
    if (m) {
      const dim = Math.min(Number(m[1]), Number(m[2]));
      if (dim >= 48 && dim <= 256) best = Math.max(best, 100 + Math.min(dim, 128));
      else if (dim > 256) best = Math.max(best, 90);
      else best = Math.max(best, dim);
    }
  }
  return best;
}

function extractIconCandidatesFromHtml(html: string, pageUrl: string): { icons: CandidateLink[]; manifestUrl: string | null } {
  // Check <base href="...">
  let baseUrl = pageUrl;
  const baseMatch = html.match(/<base\b[^>]*>/i);
  if (baseMatch) {
    const baseAttrs = parseAttributes(baseMatch[0]);
    if (baseAttrs.href) {
      try {
        baseUrl = new URL(baseAttrs.href, pageUrl).href;
      } catch {
        // ignore invalid base
      }
    }
  }

  const icons: CandidateLink[] = [];
  let manifestUrl: string | null = null;
  const linkRe = /<link\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html)) !== null) {
    const attrs = parseAttributes(m[0]);
    const rel = (attrs.rel || '').toLowerCase();
    const href = (attrs.href || '').trim();
    if (!href) continue;

    let resolved: string;
    try {
      resolved = new URL(href, baseUrl).href;
    } catch {
      continue;
    }

    if (rel === 'manifest' && !manifestUrl) {
      manifestUrl = resolved;
      continue;
    }

    if (
      rel === 'icon' ||
      rel === 'shortcut icon' ||
      rel === 'apple-touch-icon' ||
      rel === 'apple-touch-icon-precomposed' ||
      rel === 'fluid-icon' ||
      rel.split(/\s+/).includes('icon')
    ) {
      const type = (attrs.type || '').toLowerCase();
      const isSvg = type.includes('svg') || resolved.toLowerCase().split('?')[0].endsWith('.svg');
      const isPng = type.includes('png') || resolved.toLowerCase().split('?')[0].endsWith('.png');
      const isApple = rel.includes('apple-touch-icon');
      const sizeScore = parseSizeScore(attrs.sizes);

      let priority = 50 + sizeScore;
      if (isSvg) priority += 200;
      else if (isPng) priority += 80;
      else if (isApple) priority += 65;
      if (resolved.startsWith('data:image/')) priority -= 10;

      icons.push({ url: resolved, priority });
    }
  }

  icons.sort((a, b) => b.priority - a.priority);
  return { icons, manifestUrl };
}

async function decodeDataUrl(dataUrl: string): Promise<NormalizedIcon | null> {
  const m = dataUrl.match(/^data:([^;,]+)?(;base64)?,(.*)$/s);
  if (!m) return null;
  const mime = (m[1] || '').toLowerCase();
  const isBase64 = Boolean(m[2]);
  const payload = m[3] || '';
  try {
    const buf = isBase64 ? Buffer.from(payload, 'base64') : Buffer.from(decodeURIComponent(payload), 'utf8');
    return normalizeImageBuffer(buf, mime, dataUrl);
  } catch {
    return null;
  }
}

async function tryImageUrl(
  url: string,
  placeholders: Buffer[],
  require200 = true,
): Promise<NormalizedIcon | null> {
  if (url.startsWith('data:')) {
    const decoded = await decodeDataUrl(url);
    if (decoded && !matchesAnyPlaceholder(decoded.rgba, placeholders)) return decoded;
    return null;
  }
  const res = await fetchWithTimeout(url, 'image/avif,image/webp,image/png,image/svg+xml,image/*;q=0.8,*/*;q=0.5');
  if (!res) return null;
  if (require200 && !res.ok) return null;
  const norm = await normalizeImageBuffer(res.buf, res.contentType, res.finalUrl);
  if (!norm) return null;
  if (matchesAnyPlaceholder(norm.rgba, placeholders)) return null;
  return norm;
}

async function buildPlaceholderReferences(): Promise<Buffer[]> {
  const refs: Buffer[] = [];
  const probes = [
    'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://nonexistent-probe-9f8e7d6c.invalid&size=64',
    'https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://nonexistent-probe-9f8e7d6c.invalid&size=16',
    'https://s2.googleusercontent.com/s2/favicons?domain_url=https://nonexistent-probe-9f8e7d6c.invalid&sz=64',
    'https://icons.duckduckgo.com/ip3/nonexistent-probe-9f8e7d6c.invalid.ico',
  ];
  for (const probe of probes) {
    const res = await fetchWithTimeout(probe, '*/*', 6000);
    if (!res) continue;
    const norm = await normalizeImageBuffer(res.buf, res.contentType, res.finalUrl);
    if (norm && !refs.some((r) => r.equals(norm.rgba))) {
      refs.push(norm.rgba);
    }
  }
  return refs;
}

async function resolveIconForKey(
  key: string,
  sampleUrls: string[],
  brandIcons: Map<string, NormalizedIcon>,
  placeholders: Buffer[],
): Promise<{ icon: NormalizedIcon | null; source: string }> {
  // 0. Built-in brand SVG
  const builtIn = brandIcons.get(key);
  if (builtIn) return { icon: builtIn, source: 'brand-svg' };

  // 0b. Local repo asset
  const localFile = LOCAL_HOST_ASSETS[key];
  if (localFile) {
    try {
      const buf = await fs.readFile(localFile);
      const norm = await normalizeImageBuffer(buf, localFile.endsWith('.svg') ? 'image/svg+xml' : 'image/png', localFile);
      if (norm) return { icon: norm, source: `local:${path.basename(localFile)}` };
    } catch {
      // fall through
    }
  }

  const triedUrls = new Set<string>();
  const tryOnce = async (candidateUrl: string, require200 = true) => {
    if (triedUrls.has(candidateUrl)) return null;
    triedUrls.add(candidateUrl);
    return tryImageUrl(candidateUrl, placeholders, require200);
  };

  let resolvedFinalUrl = sampleUrls[0];

  // 1. Fetch HTML page(s) to discover <link rel="icon">, web manifest, and redirect targets
  for (const rawUrl of sampleUrls.slice(0, 2)) {
    const pageRes = await fetchWithTimeout(
      rawUrl,
      'text/html,application/xhtml+xml,*/*;q=0.8',
      FETCH_TIMEOUT_MS,
      (finalUrl) => {
        try {
          const parsed = new URL(finalUrl);
          if (parsed.hostname === 'accounts.google.com') return true;
          const brand = googleBrandKey(parsed);
          return Boolean(brand && brand !== 'brand:google-sites');
        } catch {
          return false;
        }
      },
    );
    if (!pageRes) continue;
    resolvedFinalUrl = pageRes.finalUrl || rawUrl;

    // If a sites.google.com page redirected to Google login, use our crisp Google Sites icon.
    try {
      const origParsed = new URL(rawUrl);
      const finalParsed = new URL(resolvedFinalUrl);
      if (
        origParsed.hostname.toLowerCase().replace(/^www\./, '') === 'sites.google.com' &&
        finalParsed.hostname.toLowerCase() === 'accounts.google.com'
      ) {
        return { icon: brandIcons.get('brand:google-sites')!, source: 'sites-login-fallback' };
      }
      // If a shortener (bit.ly / goo.gl) redirected to a known brand (e.g. Google Sheets), use that!
      const redirectedBrand = googleBrandKey(finalParsed);
      if (redirectedBrand && redirectedBrand !== 'brand:google-sites' && brandIcons.has(redirectedBrand)) {
        return { icon: brandIcons.get(redirectedBrand)!, source: `redirect:${redirectedBrand}` };
      }
      const finalHost = finalParsed.hostname.toLowerCase().replace(/^www\./, '');
      if (LOCAL_HOST_ASSETS[finalHost]) {
        const buf = await fs.readFile(LOCAL_HOST_ASSETS[finalHost]);
        const norm = await normalizeImageBuffer(buf, '', LOCAL_HOST_ASSETS[finalHost]);
        if (norm) return { icon: norm, source: `redirect-local:${finalHost}` };
      }
    } catch {
      // ignore
    }

    if (pageRes.ok && pageRes.contentType.includes('html')) {
      const html = pageRes.buf.toString('utf8').slice(0, 120_000);
      const { icons, manifestUrl } = extractIconCandidatesFromHtml(html, resolvedFinalUrl);

      for (const candidate of icons.slice(0, 6)) {
        const norm = await tryOnce(candidate.url);
        if (norm) return { icon: norm, source: `html:${candidate.url}` };
      }

      if (manifestUrl) {
        const manRes = await fetchWithTimeout(manifestUrl, 'application/json,*/*;q=0.5', 5000);
        if (manRes?.ok) {
          try {
            const manifest = JSON.parse(manRes.buf.toString('utf8')) as {
              icons?: Array<{ src?: string; sizes?: string; type?: string }>;
            };
            const manIcons = (manifest.icons || [])
              .filter((x) => x.src)
              .sort((a, b) => parseSizeScore(b.sizes) - parseSizeScore(a.sizes));
            for (const mi of manIcons.slice(0, 3)) {
              const iconUrl = new URL(mi.src!, manifestUrl).href;
              const norm = await tryOnce(iconUrl);
              if (norm) return { icon: norm, source: `manifest:${iconUrl}` };
            }
          } catch {
            // ignore malformed manifest
          }
        }
      }
    }
  }

  // 2. Standard favicon paths relative to final URL directory & origin
  const probeTargets: string[] = [];
  for (const urlStr of [resolvedFinalUrl, sampleUrls[0]]) {
    try {
      const u = new URL(urlStr);
      const dir = u.pathname.endsWith('/') ? u.pathname : u.pathname.replace(/[^/]*$/, '');
      if (dir && dir !== '/') {
        probeTargets.push(new URL('favicon.svg', `${u.origin}${dir}`).href);
        probeTargets.push(new URL('favicon.png', `${u.origin}${dir}`).href);
        probeTargets.push(new URL('favicon.ico', `${u.origin}${dir}`).href);
      }
      probeTargets.push(`${u.origin}/favicon.svg`);
      probeTargets.push(`${u.origin}/apple-touch-icon.png`);
      probeTargets.push(`${u.origin}/favicon.png`);
      probeTargets.push(`${u.origin}/favicon.ico`);
    } catch {
      // ignore
    }
  }

  for (const probe of probeTargets) {
    const norm = await tryOnce(probe);
    if (norm) return { icon: norm, source: `path:${probe}` };
  }

  // 3. Fallback aggregators — STRICTLY require HTTP 200 and non-placeholder pixel verification
  try {
    const u = new URL(resolvedFinalUrl);
    const aggregatorCandidates = [
      `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(resolvedFinalUrl)}&size=64`,
      `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(u.origin)}&size=64`,
      `https://icons.duckduckgo.com/ip3/${encodeURIComponent(u.hostname)}.ico`,
    ];
    for (const aggUrl of aggregatorCandidates) {
      const norm = await tryOnce(aggUrl, true);
      if (norm) return { icon: norm, source: `agg:${aggUrl}` };
    }
  } catch {
    // ignore
  }

  return { icon: null, source: 'none' };
}

async function writeContactSheet(
  slots: Array<{ index: number; rgba: Buffer; label: string }>,
  outPath: string,
): Promise<void> {
  const tileW = 120;
  const tileH = 92;
  const cols = 12;
  const rows = Math.ceil(slots.length / cols);
  const width = cols * tileW;
  const height = rows * tileH;

  const composites: sharp.OverlayOptions[] = [];
  const labelSvgs: string[] = [];

  for (let i = 0; i < slots.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = col * tileW;
    const y = row * tileH;
    const pngIcon = await sharp(slots[i].rgba, {
      raw: { width: CELL_SIZE, height: CELL_SIZE, channels: 4 },
    })
      .png()
      .toBuffer();

    composites.push({
      input: pngIcon,
      left: x + Math.floor((tileW - CELL_SIZE) / 2),
      top: y + 6,
    });

    const escaped = slots[i].label
      .slice(0, 18)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    labelSvgs.push(
      `<rect x="${x + 2}" y="${y + 2}" width="${tileW - 4}" height="${tileH - 4}" rx="6" fill="none" stroke="#d0d5dd" stroke-width="1"/>` +
        `<text x="${x + tileW / 2}" y="${y + tileH - 8}" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#111">${slots[i].index}: ${escaped}</text>`,
    );
  }

  const overlaySvg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${labelSvgs.join('')}</svg>`,
  );
  composites.push({ input: overlaySvg, left: 0, top: 0 });

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await sharp({
    create: { width, height, channels: 4, background: { r: 248, g: 249, b: 250, alpha: 1 } },
  })
    .composite(composites)
    .png()
    .toFile(outPath);
}

async function main() {
  const args = process.argv.slice(2);
  let inputFile: string | null = null;
  let contactSheetPath: string | null = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' && args[i + 1]) inputFile = args[++i];
    if (args[i] === '--contact-sheet' && args[i + 1]) contactSheetPath = args[++i];
  }

  let sites: SiteRecord[];
  if (inputFile) {
    sites = JSON.parse(await fs.readFile(inputFile, 'utf8'));
  } else {
    console.log(`Fetching sites from ${API_URL} ...`);
    const res = await fetch(API_URL, { headers: { 'User-Agent': 'CubeRoot/1.0 (site-icons)' } });
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    sites = (await res.json()) as SiteRecord[];
  }

  const aliveSites = sites.filter((s) => s.status !== 'dead');
  console.log(`Loaded ${sites.length} sites (${aliveSites.length} alive).`);

  // Collect all unique primary keys + always include all built-in brands
  const urlsByKey = new Map<string, string[]>();
  for (const brandKey of Object.keys(BRAND_SVGS)) {
    urlsByKey.set(brandKey, []);
  }
  for (const site of aliveSites) {
    const key = primarySiteIconKey(site.url);
    if (!key) continue;
    const list = urlsByKey.get(key) ?? [];
    list.push(site.url);
    urlsByKey.set(key, list);
  }

  console.log(`Unique icon keys to resolve: ${urlsByKey.size}`);

  // Pre-render built-in brand SVGs
  const brandIcons = new Map<string, NormalizedIcon>();
  for (const [key, svg] of Object.entries(BRAND_SVGS)) {
    const norm = await normalizeImageBuffer(Buffer.from(svg, 'utf8'), 'image/svg+xml', key);
    if (!norm) throw new Error(`Failed to render built-in SVG for ${key}`);
    brandIcons.set(key, norm);
  }

  // Fetch placeholder globe references for strict rejection
  console.log('Calibrating placeholder-globe rejection filters...');
  const placeholders = await buildPlaceholderReferences();
  console.log(`Captured ${placeholders.length} placeholder reference signature(s).`);

  const entries = [...urlsByKey.entries()];
  const results = new Map<string, { icon: NormalizedIcon | null; source: string }>();
  let cursor = 0;
  let resolvedCount = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= entries.length) break;
      const [key, urls] = entries[idx];
      const res = await resolveIconForKey(key, urls, brandIcons, placeholders);
      results.set(key, res);
      resolvedCount++;
      if (resolvedCount % 30 === 0 || resolvedCount === entries.length) {
        const okSoFar = [...results.values()].filter((r) => r.icon).length;
        console.log(`Progress: ${resolvedCount}/${entries.length} (${okSoFar} found)`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  // Deduplicate icons by normalized pixel hash & assign deterministic slot indices
  const sortedKeys = [...results.keys()].sort();
  const hashToSlot = new Map<string, number>();
  const slots: Array<{ index: number; rgba: Buffer; label: string }> = [];
  const iconMap: Record<string, number> = {};
  const missingKeys: string[] = [];

  for (const key of sortedKeys) {
    const res = results.get(key)!;
    if (!res.icon) {
      // Only record non-brand site keys as missing
      if (!key.startsWith('brand:')) missingKeys.push(key);
      continue;
    }
    let slot = hashToSlot.get(res.icon.hash);
    if (slot === undefined) {
      slot = slots.length;
      hashToSlot.set(res.icon.hash, slot);
      slots.push({ index: slot, rgba: res.icon.rgba, label: key });
    }
    iconMap[key] = slot;
  }

  const cols = SPRITE_COLS;
  const rows = Math.max(1, Math.ceil(slots.length / cols));
  const sheetW = cols * CELL_SIZE;
  const sheetH = rows * CELL_SIZE;

  const overlays: sharp.OverlayOptions[] = slots.map((slot) => ({
    input: slot.rgba,
    raw: { width: CELL_SIZE, height: CELL_SIZE, channels: 4 },
    left: (slot.index % cols) * CELL_SIZE,
    top: Math.floor(slot.index / cols) * CELL_SIZE,
  }));

  const webpBuffer = await sharp({
    create: { width: sheetW, height: sheetH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite(overlays)
    .webp({ quality: 86, alphaQuality: 100, effort: 6 })
    .toBuffer();

  const spriteHash = crypto.createHash('sha256').update(webpBuffer).digest('hex').slice(0, 10);
  const spriteFilename = `sprite-${spriteHash}.webp`;
  const spritePath = path.join(SPRITE_DIR, spriteFilename);
  const spriteUrl = `/icons/nav-sites/${spriteFilename}`;

  await fs.mkdir(SPRITE_DIR, { recursive: true });
  // Remove previous sprite revisions so public/ stays clean
  const existingFiles = await fs.readdir(SPRITE_DIR);
  for (const file of existingFiles) {
    if (/^sprite-[a-f0-9]+\.webp$/.test(file) && file !== spriteFilename) {
      await fs.unlink(path.join(SPRITE_DIR, file));
    }
  }
  await fs.writeFile(spritePath, webpBuffer);

  // Emit typed TypeScript manifest
  const manifestContent = `// AUTO-GENERATED by scripts/build-site-icons.mts — do not edit by hand.
// Regenerate via: pnpm --filter @cuberoot/client build:site-icons

export interface SiteIconAtlas {
  readonly spriteUrl: string;
  readonly cols: number;
  readonly rows: number;
  readonly cellSize: number;
  readonly icons: Readonly<Record<string, number>>;
  readonly missing: readonly string[];
}

export const SITE_ICON_ATLAS: SiteIconAtlas = {
  spriteUrl: ${JSON.stringify(spriteUrl)},
  cols: ${cols},
  rows: ${rows},
  cellSize: ${CELL_SIZE},
  icons: ${JSON.stringify(iconMap, null, 2)},
  missing: ${JSON.stringify(missingKeys, null, 2)},
};
`;

  await fs.writeFile(MANIFEST_PATH, manifestContent, 'utf8');

  if (contactSheetPath) {
    await writeContactSheet(slots, contactSheetPath);
    console.log(`Contact sheet saved to ${contactSheetPath}`);
  }

  // Summary report
  const aliveCovered = aliveSites.filter((s) => {
    const k = primarySiteIconKey(s.url);
    return k && iconMap[k] !== undefined;
  }).length;
  console.log('\n=== Site Icon Atlas Build Summary ===');
  console.log(`Sprite file: ${spriteUrl} (${(webpBuffer.length / 1024).toFixed(1)} KB, ${sheetW}x${sheetH}px)`);
  console.log(`Unique packed icon tiles: ${slots.length} (deduplicated from ${Object.keys(iconMap).length} keys)`);
  console.log(`Alive sites covered by sprite: ${aliveCovered}/${aliveSites.length} (${((aliveCovered / aliveSites.length) * 100).toFixed(1)}%)`);
  console.log(`Keys confirmed no-icon (instant LetterAvatar): ${missingKeys.length}`);
  if (missingKeys.length > 0) {
    console.log('Missing keys:', missingKeys.join(', '));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
