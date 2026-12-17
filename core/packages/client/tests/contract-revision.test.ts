// @vitest-environment jsdom
import { expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import { readContractDocx } from '@/app/[lang]/workspace/contract-docx';
import { contractExtensions } from '@/app/[lang]/workspace/ContractDraftPage';
import { buildDocumentDocx } from '@/lib/document-export';
import { strToU8, zipSync } from 'fflate';

async function reopen(content: Parameters<typeof buildDocumentDocx>[1]) {
  const file = await buildDocumentDocx('协议',content);
  const bytes = await new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
  return readContractDocx(bytes);
}

it('reopens an edited Word revision while retaining the original terms', async () => {
  const original = await reopen({type:'doc',content:[
    {type:'heading',attrs:{level:1,textAlign:'center'},content:[{type:'text',text:'协议'}]},
    {type:'paragraph',content:[{type:'text',text:'第一条',marks:[{type:'bold'}]},{type:'hardBreak'},{type:'text',text:'旧条款'}]},
    {type:'orderedList',content:[{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:'附件'}]}]}]},
  ]});
  const editor = new Editor({extensions:contractExtensions,content:original,enableContentCheck:true});
  editor.commands.insertContentAt(1,'修订');
  const next = await reopen(editor.getJSON());
  expect(original.content?.[0].content?.[0].text).toBe('协议');
  expect(next.content?.[0]).toMatchObject({type:'heading',attrs:{textAlign:'center'},content:[{text:'修订协议'}]});
  expect(next.content?.[1]).toEqual(original.content?.[1]);
  expect(next.content?.[2].type).toBe('orderedList');
  editor.destroy();
});

it('blocks conversion if a table would disappear', () => {
  const xml = '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p/><w:tbl/></w:body></w:document>';
  expect(() => readContractDocx(zipSync({'word/document.xml':strToU8(xml)}))).toThrow('Unsupported block');
});
