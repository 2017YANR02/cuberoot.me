import type { JSONContent } from '@tiptap/core';

export type ProgressMark =
  | { type: 'bold' }
  | { type: 'italic' }
  | { type: 'strike' }
  | { type: 'code' }
  | { type: 'link'; href: string };

export type ProgressInline =
  | { type: 'text'; text: string; marks: ProgressMark[] }
  | { type: 'hardBreak' };

export type ProgressListItem = {
  blocks: ProgressBlock[];
};

export type ProgressBlock =
  | { type: 'paragraph'; content: ProgressInline[] }
  | { type: 'bulletList'; items: ProgressListItem[] }
  | { type: 'orderedList'; start: number; items: ProgressListItem[] }
  | { type: 'blockquote'; blocks: ProgressBlock[] };

const NO_LANG_PREFIX = /^\/(v1|api|auth|callback\.html|stats|tools|cubing-chunks|cubeopt|analyze-worker|_next|sitemap\.xml|robots\.txt|sw\.js)(\/|$|\?|#)/;
const CONTROL_OR_SPACE_RE = /[\u0000-\u0020\u007f]/;
const BARE_LOCALHOST_RE = /^localhost(?::\d{1,5})?(?:[/?#].*)?$/i;
const BARE_DOMAIN_RE = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}(?::\d{1,5})?(?:[/?#].*)?$/i;
const EXPLICIT_SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;
const TRAILING_PUNCT_RE = /[.,;:!?。，、；：！？）】》〉」』”’"']$/;

/** Strict check used both at edit time and render time to block unsafe schemes. */
export function isSafeProgressHref(href: string): boolean {
  const trimmed = href.trim();
  if (!trimmed || CONTROL_OR_SPACE_RE.test(trimmed)) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.startsWith('/\\');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:';
  } catch {
    return false;
  }
}

/** Normalizes user-entered URLs or CubeRoot site paths; returns null when invalid or unsafe. */
export function normalizeProgressHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_OR_SPACE_RE.test(trimmed)) return null;
  if (trimmed.startsWith('/')) {
    return isSafeProgressHref(trimmed) ? trimmed : null;
  }
  if (BARE_LOCALHOST_RE.test(trimmed)) {
    const candidate = `http://${trimmed}`;
    return isSafeProgressHref(candidate) ? candidate : null;
  }
  if (EXPLICIT_SCHEME_RE.test(trimmed)) {
    return isSafeProgressHref(trimmed) ? trimmed : null;
  }
  if (BARE_DOMAIN_RE.test(trimmed)) {
    const candidate = `https://${trimmed}`;
    return isSafeProgressHref(candidate) ? candidate : null;
  }
  return null;
}

/**
 * Resolves a stored href for opening in a browser tab.
 * Relative CubeRoot paths follow the active UI language unless the author wrote
 * an explicit /en or /zh prefix or a non-localized system path.
 */
export function resolveProgressHref(href: string, lang: 'en' | 'zh'): string {
  if (!isSafeProgressHref(href)) return '#';
  const trimmed = href.trim();
  if (!trimmed.startsWith('/')) return trimmed;
  if (NO_LANG_PREFIX.test(trimmed) || /^\/(en|zh)(?:\/|$|\?|#)/.test(trimmed)) return trimmed;
  if (lang === 'zh') return trimmed === '/' ? '/zh' : `/zh${trimmed}`;
  return trimmed;
}

function readBalancedParenDestination(input: string, openParenIndex: number): { href: string; endIndex: number } | null {
  let cursor = openParenIndex + 1;
  while (cursor < input.length && (input[cursor] === ' ' || input[cursor] === '\t')) cursor++;
  if (cursor >= input.length) return null;

  if (input[cursor] === '<') {
    const closeAngle = input.indexOf('>', cursor + 1);
    if (closeAngle < 0) return null;
    const rawHref = input.slice(cursor + 1, closeAngle).trim();
    let after = closeAngle + 1;
    while (after < input.length && (input[after] === ' ' || input[after] === '\t')) after++;
    if (input[after] !== ')') return null;
    return { href: rawHref, endIndex: after + 1 };
  }

  let depth = 0;
  const start = cursor;
  while (cursor < input.length) {
    const ch = input[cursor];
    if (ch === '\\' && cursor + 1 < input.length) {
      cursor += 2;
      continue;
    }
    if (ch === '(') {
      depth++;
    } else if (ch === ')') {
      if (depth === 0) {
        const rawHref = input.slice(start, cursor).trim().replace(/\\([()])/g, '$1');
        return { href: rawHref, endIndex: cursor + 1 };
      }
      depth--;
    } else if (ch === '\n' || ch === '\r') {
      return null;
    }
    cursor++;
  }
  return null;
}

function findLinkLabelEnd(input: string, openBracketIndex: number): number {
  let depth = 0;
  for (let i = openBracketIndex; i < input.length; i++) {
    const ch = input[i];
    if (ch === '\\' && i + 1 < input.length) {
      i++;
      continue;
    }
    if (ch === '[') depth++;
    else if (ch === ']') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function trimAutolinkUrl(raw: string): string {
  let url = raw;
  while (url.length > 0) {
    if (url.endsWith(')')) {
      const opens = (url.match(/\(/g) ?? []).length;
      const closes = (url.match(/\)/g) ?? []).length;
      if (closes > opens) {
        url = url.slice(0, -1);
        continue;
      }
      break;
    }
    if (TRAILING_PUNCT_RE.test(url)) {
      url = url.slice(0, -1);
      continue;
    }
    break;
  }
  return url;
}

function findDelimitedEnd(input: string, start: number, delimiter: string): number {
  let i = start;
  while (i <= input.length - delimiter.length) {
    if (input[i] === '\\' && i + 1 < input.length) {
      i += 2;
      continue;
    }
    if (input.startsWith(delimiter, i)) {
      // Closing delimiter must not be immediately preceded by whitespace.
      if (i > start && !/\s/.test(input[i - 1])) {
        // For single `*`, avoid matching the first char of `**`.
        if (delimiter === '*' && input[i + 1] === '*') {
          i += 2;
          continue;
        }
        // For `**` in `***bold+italic***`, consume the trailing two `*` so inner `*` closes cleanly.
        if (delimiter === '**' && input[i + 2] === '*') {
          return i + 1;
        }
        return i;
      }
    }
    i++;
  }
  return -1;
}

function hasMark(marks: ProgressMark[], type: ProgressMark['type']): boolean {
  return marks.some(mark => mark.type === type);
}

function pushText(nodes: ProgressInline[], text: string, marks: ProgressMark[]) {
  if (!text) return;
  const previous = nodes[nodes.length - 1];
  if (
    previous
    && previous.type === 'text'
    && previous.marks.length === marks.length
    && previous.marks.every((mark, idx) => {
      const other = marks[idx];
      return mark.type === other.type && (mark.type !== 'link' || (other.type === 'link' && mark.href === other.href));
    })
  ) {
    previous.text += text;
    return;
  }
  nodes.push({ type: 'text', text, marks: [...marks] });
}

function pushInline(nodes: ProgressInline[], child: ProgressInline) {
  if (child.type === 'text') pushText(nodes, child.text, child.marks);
  else nodes.push(child);
}

function parseInline(input: string, activeMarks: ProgressMark[] = []): ProgressInline[] {
  const nodes: ProgressInline[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    // Backslash escape for inline markdown delimiters.
    if (ch === '\\' && i + 1 < input.length && /[\\`*~[\]()]/.test(input[i + 1])) {
      pushText(nodes, input[i + 1], activeMarks);
      i += 2;
      continue;
    }

    // Inline code (`code` or ``code``)
    if (ch === '`' && !hasMark(activeMarks, 'code')) {
      let tickCount = 1;
      while (input[i + tickCount] === '`') tickCount++;
      const fence = '`'.repeat(tickCount);
      const closeIndex = input.indexOf(fence, i + tickCount);
      if (closeIndex > i + tickCount) {
        let codeText = input.slice(i + tickCount, closeIndex);
        if (tickCount > 1 && codeText.startsWith(' ') && codeText.endsWith(' ') && codeText.trim().length > 0) {
          codeText = codeText.slice(1, -1);
        }
        pushText(nodes, codeText, [...activeMarks, { type: 'code' }]);
        i = closeIndex + tickCount;
        continue;
      }
    }

    // Explicit markdown link: [label](href)
    if (ch === '[' && !hasMark(activeMarks, 'link')) {
      const labelEnd = findLinkLabelEnd(input, i);
      if (labelEnd > i + 1 && input[labelEnd + 1] === '(') {
        const dest = readBalancedParenDestination(input, labelEnd + 1);
        if (dest) {
          const label = input.slice(i + 1, labelEnd);
          const safeHref = isSafeProgressHref(dest.href) ? dest.href.trim() : null;
          const nextMarks: ProgressMark[] = safeHref ? [...activeMarks, { type: 'link', href: safeHref }] : activeMarks;
          for (const child of parseInline(label, nextMarks)) pushInline(nodes, child);
          i = dest.endIndex;
          continue;
        }
      }
    }

    // Bare autolink: https://... or http://...
    if (
      !hasMark(activeMarks, 'link')
      && (input.startsWith('https://', i) || input.startsWith('http://', i))
      && (i === 0 || /[\s([{"'（【「《：:，,。；;、]/.test(input[i - 1]))
    ) {
      let end = i;
      while (end < input.length && !/[\s<>"'\u3000]/.test(input[end])) end++;
      const candidate = trimAutolinkUrl(input.slice(i, end));
      if (candidate.length > 'http://x'.length && isSafeProgressHref(candidate)) {
        pushText(nodes, candidate, [...activeMarks, { type: 'link', href: candidate }]);
        i += candidate.length;
        continue;
      }
    }

    // Bold: **text**
    if (input.startsWith('**', i) && !hasMark(activeMarks, 'bold') && i + 2 < input.length && !/\s/.test(input[i + 2])) {
      const closeIndex = findDelimitedEnd(input, i + 2, '**');
      if (closeIndex > i + 2) {
        for (const child of parseInline(input.slice(i + 2, closeIndex), [...activeMarks, { type: 'bold' }])) {
          pushInline(nodes, child);
        }
        i = closeIndex + 2;
        continue;
      }
    }

    // Strikethrough: ~~text~~
    if (input.startsWith('~~', i) && !hasMark(activeMarks, 'strike') && i + 2 < input.length && !/\s/.test(input[i + 2])) {
      const closeIndex = findDelimitedEnd(input, i + 2, '~~');
      if (closeIndex > i + 2) {
        for (const child of parseInline(input.slice(i + 2, closeIndex), [...activeMarks, { type: 'strike' }])) {
          pushInline(nodes, child);
        }
        i = closeIndex + 2;
        continue;
      }
    }

    // Italic: *text* (only `*` so snake_case identifiers like workspace_reports are never mangled)
    if (ch === '*' && input[i + 1] !== '*' && !hasMark(activeMarks, 'italic') && i + 1 < input.length && !/\s/.test(input[i + 1])) {
      const closeIndex = findDelimitedEnd(input, i + 1, '*');
      if (closeIndex > i + 1) {
        for (const child of parseInline(input.slice(i + 1, closeIndex), [...activeMarks, { type: 'italic' }])) {
          pushInline(nodes, child);
        }
        i = closeIndex + 1;
        continue;
      }
    }

    pushText(nodes, ch, activeMarks);
    i++;
  }

  return nodes;
}

const BULLET_LINE_RE = /^([-*])\s+(.*)$/;
const ORDERED_LINE_RE = /^(\d{1,4})\.\s+(.*)$/;
const QUOTE_LINE_RE = /^>\s?(.*)$/;

function parseLines(lines: string[]): ProgressBlock[] {
  const blocks: ProgressBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Bullet list
    const bullet = BULLET_LINE_RE.exec(line);
    if (bullet) {
      const items: ProgressListItem[] = [];
      while (i < lines.length) {
        const match = BULLET_LINE_RE.exec(lines[i]);
        if (!match) break;
        items.push({ blocks: [{ type: 'paragraph', content: parseInline(match[2]) }] });
        i++;
      }
      blocks.push({ type: 'bulletList', items });
      continue;
    }

    // Ordered list
    const ordered = ORDERED_LINE_RE.exec(line);
    if (ordered) {
      const start = Math.max(1, Number(ordered[1]) || 1);
      const items: ProgressListItem[] = [];
      while (i < lines.length) {
        const match = ORDERED_LINE_RE.exec(lines[i]);
        if (!match) break;
        items.push({ blocks: [{ type: 'paragraph', content: parseInline(match[2]) }] });
        i++;
      }
      blocks.push({ type: 'orderedList', start, items });
      continue;
    }

    // Blockquote
    const quote = QUOTE_LINE_RE.exec(line);
    if (quote) {
      const quotedLines: string[] = [];
      while (i < lines.length) {
        const match = QUOTE_LINE_RE.exec(lines[i]);
        if (!match) break;
        quotedLines.push(match[1]);
        i++;
      }
      blocks.push({ type: 'blockquote', blocks: parseLines(quotedLines) });
      continue;
    }

    // Regular or empty line -> single paragraph so every line stays on its own line.
    blocks.push({ type: 'paragraph', content: line ? parseInline(line) : [] });
    i++;
  }

  return blocks;
}

/** Parses work-report progress text/markdown while preserving every single newline. */
export function parseProgressMarkdown(markdown: string): ProgressBlock[] {
  if (!markdown) return [];
  const normalized = markdown.replace(/\r\n?/g, '\n');
  return parseLines(normalized.split('\n'));
}

function inlineToTipTap(nodes: ProgressInline[]): JSONContent[] {
  return nodes.map(node => {
    if (node.type === 'hardBreak') return { type: 'hardBreak' };
    const marks = node.marks.map(mark => (
      mark.type === 'link'
        ? { type: 'link', attrs: { href: mark.href, target: '_blank', rel: 'noopener noreferrer' } }
        : { type: mark.type }
    ));
    return marks.length > 0 ? { type: 'text', text: node.text, marks } : { type: 'text', text: node.text };
  });
}

function blockToTipTap(block: ProgressBlock): JSONContent {
  switch (block.type) {
    case 'paragraph': {
      const content = inlineToTipTap(block.content);
      return content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' };
    }
    case 'bulletList':
      return {
        type: 'bulletList',
        content: block.items.map(item => ({
          type: 'listItem',
          content: item.blocks.map(blockToTipTap),
        })),
      };
    case 'orderedList':
      return {
        type: 'orderedList',
        attrs: block.start !== 1 ? { start: block.start } : undefined,
        content: block.items.map(item => ({
          type: 'listItem',
          content: item.blocks.map(blockToTipTap),
        })),
      };
    case 'blockquote':
      return {
        type: 'blockquote',
        content: block.blocks.map(blockToTipTap),
      };
  }
}

/** Converts stored progress markdown into TipTap JSONContent for WYSIWYG editing. */
export function progressMarkdownToTipTap(markdown: string): JSONContent {
  const blocks = parseProgressMarkdown(markdown);
  if (blocks.length === 0) return { type: 'doc', content: [{ type: 'paragraph' }] };
  return { type: 'doc', content: blocks.map(blockToTipTap) };
}

function escapePlainText(text: string): string {
  // Only escape characters that our parser actually interprets as formatting,
  // keeping `&`, `/`, `_`, `-`, `.` completely untouched and human-readable.
  let out = text
    .replace(/\\/g, '\\\\')
    .replace(/`/g, '\\`')
    .replace(/\*\*/g, '\\*\\*')
    .replace(/~~/g, '\\~\\~')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
  if (/\*[^\s*].*?[^\s*]\*/.test(out) || /\*[^\s*]\*/.test(out)) {
    out = out.replace(/\*/g, '\\*');
  }
  return out;
}

function escapeLinkLabel(text: string): string {
  return escapePlainText(text);
}

function wrapDelimiterOutsideSpaces(text: string, delimiter: string): string {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  if (!match || !match[2]) return text;
  return `${match[1]}${delimiter}${match[2]}${delimiter}${match[3]}`;
}

function formatLinkDestination(href: string): string {
  const trimmed = href.trim();
  // Wrap in angle brackets if parentheses are unbalanced.
  let depth = 0;
  let balanced = true;
  for (const ch of trimmed) {
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth < 0) { balanced = false; break; }
    }
  }
  if (!balanced || depth !== 0) return `<${trimmed}>`;
  return trimmed;
}

function serializeStyledRun(node: JSONContent, insideLink: boolean): string {
  if (node.type === 'hardBreak') return '\n';
  if (node.type !== 'text' || !node.text) return '';
  const marks = node.marks ?? [];
  const isCode = marks.some(m => m.type === 'code');
  const isBold = marks.some(m => m.type === 'bold');
  const isItalic = marks.some(m => m.type === 'italic');
  const isStrike = marks.some(m => m.type === 'strike');

  let text = node.text;
  if (isCode) {
    const needsDouble = text.includes('`');
    const fence = needsDouble ? '``' : '`';
    const padded = needsDouble && (text.startsWith('`') || text.endsWith('`')) ? ` ${text} ` : text;
    return `${fence}${padded}${fence}`;
  }

  text = insideLink ? escapeLinkLabel(text) : escapePlainText(text);
  if (isItalic) text = wrapDelimiterOutsideSpaces(text, '*');
  if (isBold) text = wrapDelimiterOutsideSpaces(text, '**');
  if (isStrike) text = wrapDelimiterOutsideSpaces(text, '~~');
  return text;
}

function getSafeLinkHref(node: JSONContent): string | null {
  const linkMark = (node.marks ?? []).find(m => m.type === 'link');
  const href = typeof linkMark?.attrs?.href === 'string' ? linkMark.attrs.href.trim() : '';
  return linkMark && isSafeProgressHref(href) ? href : null;
}

function serializeInlineContent(nodes: JSONContent[] | undefined): string {
  if (!nodes?.length) return '';
  let out = '';
  let i = 0;

  while (i < nodes.length) {
    const node = nodes[i];
    const href = node.type === 'text' ? getSafeLinkHref(node) : null;
    if (href) {
      let label = '';
      while (i < nodes.length && nodes[i].type === 'text' && getSafeLinkHref(nodes[i]) === href) {
        label += serializeStyledRun(nodes[i], true);
        i++;
      }
      if (label) {
        out += `[${label}](${formatLinkDestination(href)})`;
      }
      continue;
    }

    out += serializeStyledRun(node, false);
    i++;
  }

  return out;
}

function serializeBlock(node: JSONContent): string[] {
  switch (node.type) {
    case 'paragraph':
      return [serializeInlineContent(node.content)];
    case 'bulletList':
      return (node.content ?? []).flatMap(item => {
        const inner = (item.content ?? []).flatMap(serializeBlock);
        if (inner.length === 0) return ['- '];
        return [`- ${inner[0]}`, ...inner.slice(1).map(line => (line ? `  ${line}` : ''))];
      });
    case 'orderedList': {
      const start = typeof node.attrs?.start === 'number' && Number.isFinite(node.attrs.start) ? node.attrs.start : 1;
      return (node.content ?? []).flatMap((item, index) => {
        const inner = (item.content ?? []).flatMap(serializeBlock);
        const prefix = `${start + index}. `;
        if (inner.length === 0) return [prefix];
        return [`${prefix}${inner[0]}`, ...inner.slice(1).map(line => (line ? `   ${line}` : ''))];
      });
    }
    case 'blockquote':
      return (node.content ?? []).flatMap(serializeBlock).map(line => (line ? `> ${line}` : '>'));
    default:
      if (node.content) return node.content.flatMap(serializeBlock);
      return [];
  }
}

/** Serializes TipTap JSONContent back to compact, readable single-newline Markdown. */
export function tipTapToProgressMarkdown(doc: JSONContent): string {
  const blocks = doc.content ?? [];
  const lines = blocks.flatMap(serializeBlock);
  // Drop purely trailing empty lines only when the whole document is empty.
  if (lines.every(line => !line.trim())) return '';
  return lines.join('\n');
}

function inlineToPlain(nodes: ProgressInline[]): string {
  return nodes.map(node => (node.type === 'hardBreak' ? ' ' : node.text)).join('');
}

function blocksToPlainLines(blocks: ProgressBlock[]): string[] {
  const lines: string[] = [];
  for (const block of blocks) {
    switch (block.type) {
      case 'paragraph':
        lines.push(inlineToPlain(block.content));
        break;
      case 'bulletList':
      case 'orderedList':
        for (const item of block.items) {
          lines.push(...blocksToPlainLines(item.blocks));
        }
        break;
      case 'blockquote':
        lines.push(...blocksToPlainLines(block.blocks));
        break;
    }
  }
  return lines;
}

/** Extracts readable plain text from progress markdown for summaries, excerpts, and tooltips. */
export function progressToPlainText(markdown: string): string {
  if (!markdown) return '';
  // Also tidy a trailing truncated link produced by server-side snippet slicing, e.g. `[label](https://…`.
  const untrimmedTruncated = markdown.replace(/\[([^\]]+)\]\([^\s)]*…?$/, '$1');
  return blocksToPlainLines(parseProgressMarkdown(untrimmedTruncated)).join('\n');
}

export function progressFirstLinePlainText(markdown: string): string {
  return progressToPlainText(markdown).split(/\r?\n/).map(line => line.trim()).find(Boolean) ?? '';
}
