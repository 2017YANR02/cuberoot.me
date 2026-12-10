import { describe, expect, it } from 'vitest';
import { announcementItems, announcementLineParts, numberAnnouncementLines } from '../lib/numbered-announcement';

describe('numbered announcement editor', () => {
  it('numbers new lines, pasted items and blank editing rows', () => {
    expect(numberAnnouncementLines('第一条\n').text).toBe('1. 第一条\n2. ');
    expect(numberAnnouncementLines('3. A\n9、B\nC').text).toBe('1. A\n2. B\n3. C');
    expect(numberAnnouncementLines('')).toEqual({ text: '', caret: 0 });
  });
  it('preserves caret position inside a renumbered item', () => {
    expect(numberAnnouncementLines('A\nB', 3)).toEqual({ text: '1. A\n2. B', caret: 9 });
    expect(numberAnnouncementLines('1. Abc', 5).caret).toBe(5);
  });
  it('stores content without blank rows or display numbering', () => {
    expect(announcementItems('1. 中文\n2. \n3. English')).toEqual(['中文', 'English']);
  });
  it('extracts http/https URLs into clickable link segments while keeping surrounding text', () => {
    expect(announcementLineParts('常见设置 http://cuberoot.me/zh/docs/edit?id=b2e69e2e-8cf9-4b2d-9675-67a0c3279514')).toEqual([
      { type: 'text', text: '常见设置 ' },
      {
        type: 'link',
        text: 'http://cuberoot.me/zh/docs/edit?id=b2e69e2e-8cf9-4b2d-9675-67a0c3279514',
        href: 'http://cuberoot.me/zh/docs/edit?id=b2e69e2e-8cf9-4b2d-9675-67a0c3279514',
      },
    ]);
    expect(announcementLineParts('参考（https://example.com/a_(b)），以及 https://example.com/c.查看')).toEqual([
      { type: 'text', text: '参考（' },
      { type: 'link', text: 'https://example.com/a_(b)', href: 'https://example.com/a_(b)' },
      { type: 'text', text: '），以及 ' },
      { type: 'link', text: 'https://example.com/c', href: 'https://example.com/c' },
      { type: 'text', text: '.查看' },
    ]);
    expect(announcementLineParts('没有链接 javascript:alert(1) https://')).toEqual([
      { type: 'text', text: '没有链接 javascript:alert(1) https://' },
    ]);
  });
});
