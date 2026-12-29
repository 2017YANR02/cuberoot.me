'use client';

import { Fragment, useMemo, type ReactNode } from 'react';
import { ArrowUpRight } from '@app-foundation/icons/lucide';
import { useLang } from '@/i18n/tr';
import {
  isSafeProgressHref,
  parseProgressMarkdown,
  resolveProgressHref,
  type ProgressBlock,
  type ProgressInline,
  type ProgressMark,
} from './report-progress-markdown';
import './report-progress.css';

function renderMarks(text: string, marks: ProgressMark[], lang: 'en' | 'zh', keyPrefix: string): ReactNode {
  let node: ReactNode = text;
  let linkHref: string | null = null;

  for (const mark of marks) {
    switch (mark.type) {
      case 'code':
        node = <code key={`${keyPrefix}-code`}>{node}</code>;
        break;
      case 'italic':
        node = <em key={`${keyPrefix}-em`}>{node}</em>;
        break;
      case 'bold':
        node = <strong key={`${keyPrefix}-strong`}>{node}</strong>;
        break;
      case 'strike':
        node = <s key={`${keyPrefix}-s`}>{node}</s>;
        break;
      case 'link':
        if (isSafeProgressHref(mark.href)) linkHref = mark.href;
        break;
    }
  }

  if (linkHref) {
    return (
      <a
        key={`${keyPrefix}-a`}
        className="workspace-progress-link"
        href={resolveProgressHref(linkHref, lang)}
        target="_blank"
        rel="noopener noreferrer"
      >
        {node}
        <ArrowUpRight size={13} className="workspace-progress-link-icon" aria-hidden="true" />
      </a>
    );
  }

  return node;
}

function renderInline(nodes: ProgressInline[], lang: 'en' | 'zh', keyPrefix: string): ReactNode {
  const out: ReactNode[] = [];
  let i = 0;

  while (i < nodes.length) {
    const item = nodes[i];
    if (item.type === 'hardBreak') {
      out.push(<br key={`${keyPrefix}-br-${i}`} />);
      i++;
      continue;
    }

    const linkMark = item.marks.find(m => m.type === 'link');
    if (linkMark && isSafeProgressHref(linkMark.href)) {
      // Group adjacent inline runs sharing the same link href into one <a>.
      const href = linkMark.href;
      const children: ReactNode[] = [];
      const startIndex = i;
      while (i < nodes.length) {
        const current = nodes[i];
        if (current.type !== 'text') break;
        const currentLink = current.marks.find(m => m.type === 'link');
        if (!currentLink || currentLink.href !== href) break;
        const nonLinkMarks = current.marks.filter(m => m.type !== 'link');
        children.push(
          <Fragment key={`${keyPrefix}-run-${i}`}>
            {renderMarks(current.text, nonLinkMarks, lang, `${keyPrefix}-${i}`)}
          </Fragment>,
        );
        i++;
      }
      out.push(
        <a
          key={`${keyPrefix}-a-${startIndex}`}
          className="workspace-progress-link"
          href={resolveProgressHref(href, lang)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {children}
          <ArrowUpRight size={13} className="workspace-progress-link-icon" aria-hidden="true" />
        </a>,
      );
      continue;
    }

    out.push(
      <Fragment key={`${keyPrefix}-t-${i}`}>
        {renderMarks(item.text, item.marks, lang, `${keyPrefix}-${i}`)}
      </Fragment>,
    );
    i++;
  }

  return out;
}

function renderBlocks(blocks: ProgressBlock[], lang: 'en' | 'zh', keyPrefix: string): ReactNode {
  return blocks.map((block, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (block.type) {
      case 'paragraph':
        if (block.content.length === 0) {
          return <p key={key} className="workspace-progress-blank" aria-hidden="true">&nbsp;</p>;
        }
        return <p key={key}>{renderInline(block.content, lang, key)}</p>;
      case 'bulletList':
        return (
          <ul key={key}>
            {block.items.map((item, itemIdx) => (
              <li key={`${key}-li-${itemIdx}`}>
                {renderBlocks(item.blocks, lang, `${key}-li-${itemIdx}`)}
              </li>
            ))}
          </ul>
        );
      case 'orderedList':
        return (
          <ol key={key} start={block.start !== 1 ? block.start : undefined}>
            {block.items.map((item, itemIdx) => (
              <li key={`${key}-li-${itemIdx}`}>
                {renderBlocks(item.blocks, lang, `${key}-li-${itemIdx}`)}
              </li>
            ))}
          </ol>
        );
      case 'blockquote':
        return <blockquote key={key}>{renderBlocks(block.blocks, lang, `${key}-q`)}</blockquote>;
    }
  });
}

export function ReportProgressContent({
  value,
  compact = false,
  emptyText,
  className = '',
}: {
  value: string;
  compact?: boolean;
  emptyText?: string;
  className?: string;
}) {
  const lang = useLang();
  const blocks = useMemo(() => parseProgressMarkdown(value), [value]);

  if (!value.trim()) {
    if (!emptyText) return null;
    return <p className={`staff-preserve ${className}`.trim()}>{emptyText}</p>;
  }

  return (
    <div
      className={`workspace-progress-rich${compact ? ' is-compact' : ''} ${className}`.trim()}
    >
      {renderBlocks(blocks, lang, 'b')}
    </div>
  );
}
