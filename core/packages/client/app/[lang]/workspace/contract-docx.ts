import { strFromU8, unzipSync } from 'fflate';
import type { JSONContent } from '@tiptap/core';

const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
function value(parent: Element | undefined, key: string, attr = 'val') {
  return parent?.getElementsByTagNameNS(word, key)[0]?.getAttributeNS(word, attr);
}

function readRun(run: Element): JSONContent[] {
  const props = run.getElementsByTagNameNS(word, 'rPr')[0];
  const marks: NonNullable<JSONContent['marks']> = [];
  for (const [key, type] of Object.entries({b: 'bold', i: 'italic', u: 'underline', strike: 'strike'})) {
    if (props?.getElementsByTagNameNS(word, key).length && !['0','false','none','off'].includes(value(props,key) ?? '')) marks.push({type});
  }
  const size = Number(value(props, 'sz'));
  const color = value(props, 'color');
  const attrs: Record<string, string> = {};
  if (size > 0 && size <= 400) attrs.fontSize = `${size / 2}pt`;
  if (color && /^[a-f0-9]{6}$/i.test(color)) attrs.color = '#' + color;
  if (Object.keys(attrs).length) marks.push({type:'textStyle', attrs});
  if (value(props, 'shd', 'fill')) marks.push({type:'highlight'});
  const content: JSONContent[] = [];
  for (const part of run.children) {
    if (part.localName === 'rPr') continue;
    if (part.localName === 'br' || part.localName === 'cr') content.push({type:'hardBreak'});
    else if (part.localName === 't' || part.localName === 'tab') {
      const text = part.localName === 'tab' ? '\t' : part.textContent;
      if (text) content.push({type:'text', text, marks});
    } else throw new Error('Unsupported run');
  }
  return content;
}

// Only import supported Word structures. Dropping a table, signature or field
// silently could change the meaning of the agreement.
export function readContractDocx(bytes: Uint8Array): JSONContent {
  const path = 'word/document.xml';
  const numbering = 'word/numbering.xml';
  const files = unzipSync(bytes, {filter: entry => [path, numbering].includes(entry.name) && entry.originalSize <= 8 * 1024 * 1024});
  const lists = files[numbering] && new DOMParser().parseFromString(strFromU8(files[numbering]), 'application/xml');
  if (!files[path]) throw new Error('Missing document');
  const xml = new DOMParser().parseFromString(strFromU8(files[path]), 'application/xml');
  const body = xml.getElementsByTagNameNS(word, 'body')[0];
  if (!body || ['headerReference','footerReference','ins','del'].some(key => body.getElementsByTagNameNS(word,key).length)) throw new Error('Unsupported document');
  const content: JSONContent[] = [];
  for (const p of body.children) {
    if (p.localName === 'sectPr') continue;
    if (p.localName !== 'p') throw new Error('Unsupported block');
    const props = p.getElementsByTagNameNS(word,'pPr')[0];
    const heading = /^Heading([1-6])$/i.exec(value(props,'pStyle') ?? '');
    const alignment = value(props,'jc');
    const attrs = {textAlign: alignment === 'both' ? 'justify' : alignment, ...(heading && {level:Number(heading[1])})};
    const nodes: JSONContent[] = [];
    for (const child of p.children) {
      if (['pPr','bookmarkStart','bookmarkEnd','proofErr'].includes(child.localName)) continue;
      if (child.localName !== 'r') throw new Error('Unsupported paragraph');
      nodes.push(...readRun(child));
    }
    if (props?.getElementsByTagNameNS(word,'numPr').length) {
      const id = value(props,'numId');
      const num = lists && Array.from(lists.getElementsByTagNameNS(word,'num')).find(n => n.getAttributeNS(word,'numId') === id);
      const abstractId = value(num,'abstractNumId');
      const definition = lists && Array.from(lists.getElementsByTagNameNS(word,'abstractNum')).find(n => n.getAttributeNS(word,'abstractNumId') === abstractId);
      const level = Number(value(props,'ilvl') ?? 0);
      const format = value(definition,'numFmt');
      if (level !== 0 || (format !== 'bullet' && format !== 'decimal') || Number(value(num,'startOverride') ?? value(definition,'start') ?? 1) !== 1) {
        throw new Error('Unsupported numbering');
      }
      const type = format === 'bullet' ? 'bulletList' : 'orderedList';
      if (content.at(-1)?.type !== type) content.push({type, content:[]});
      content.at(-1)!.content!.push({type:'listItem',content:[{type:'paragraph',attrs,content:nodes}]});
    } else if (!nodes.length && props?.getElementsByTagNameNS(word,'pBdr').length) content.push({type:'horizontalRule'});
    else content.push({type:heading ? 'heading' : 'paragraph', attrs, content:nodes});
  }
  if (!content.length) throw new Error('Empty document');
  return {type:'doc', content};
}
