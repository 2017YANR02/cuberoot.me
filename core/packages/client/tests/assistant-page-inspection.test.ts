// @vitest-environment jsdom
import {it,expect} from 'vitest';
import {inspectRows,inspectionLocation,inspectionPages,pageTables,pageTextRecords,suggestedPage} from '../lib/assistant-page-inspection';
import type {WcaUser} from '../lib/auth-store';

it('does not offer administrative, sharing, or write surfaces to a normal user',()=>{
  const pages=inspectionPages({uid:4,wcaId:'',isAdmin:false} as WcaUser,true);
  expect(pages.length).toBeGreaterThan(35);
  expect(pages.some(p=>p.href==='/zh/wca/fun-stats')).toBe(true);
  expect(pages.some(p=>p.href==='/zh/admin/team')).toBe(true); // workspace checks its own membership
  const pr='/zh/wca/longest_streak_of_personal_records';
  expect(pages.some(p=>p.href===pr)).toBe(true);
  expect(inspectionLocation({uid:4} as WcaUser,pr,pr)).toBe(true);
  expect(pages.filter(p=>p.href!=='/zh/admin/team'&&p.href!==pr).every(p=>/^\/zh\/[a-z0-9/-]+$/.test(p.href)&&!/((?:^|\/)(?:admin|checkout|offboarding|new|invites|vault)(?:\/|$))/.test(p.href))).toBe(true);
});
it('calculates the exact visible values on the selected rows',()=>{
  const table={headers:['Name','Result'],rows:[['Player 1','0.1'],['Player 2','0.20'],['Visitor','DNF']]};
  expect(inspectRows(table,'player',1).stats).toEqual({min:'0.10',max:'0.20',sum:'0.30'});
  expect(inspectRows(table,'',1).stats).toBeUndefined();
  expect(inspectRows(table,'visitor',1).rows).toEqual([['Visitor','DNF']]);
  expect(inspectRows({headers:['A'],rows:[['-0.0001'],['+0.0003']]},'',0).stats?.sum).toBe('0.0002');
});
it('keeps values in hidden or editable tables out of the reader',()=>{
  const doc=document.implementation.createHTMLDocument();
  doc.body.innerHTML='<table hidden><thead><tr><th>Private</th></tr></thead><tbody><tr><td>Test</td></tr></tbody></table>';
  expect(pageTables(doc)).toEqual([]);
});

it('treats label/value pairs as a single detail record and skips private or incomplete records',()=>{
  const doc=document.implementation.createHTMLDocument();
  doc.body.innerHTML='<dl><div><dt>Sales</dt><dd>8</dd></div><div><dt>Refunds</dt><dd>0</dd></div></dl>'+
    '<dl><dt>Hidden</dt><dd data-private>123</dd></dl><dl><dt>Input</dt><dd><input></dd></dl>'+
    '<dl><dt>Unpaired</dt><dt>Label</dt><dd>Value</dd></dl><dl><dt>A</dt><dd hidden>B</dd></dl>';
  for(const node of doc.querySelectorAll<HTMLElement>('dl,dt,dd')){
    Object.defineProperties(node,{innerText:{value:node.textContent},checkVisibility:{value:()=>true},getClientRects:{value:()=>[{}]}});
  }
  expect(pageTables(doc)).toEqual([{headers:['Sales','Refunds'],rows:[['8','0']]}]);
});

it('allows in-page detail drilldowns but not write, credential or unrelated pages',()=>{
  const user={uid:3,isAdmin:false,wcaId:''} as WcaUser;
  for(const [root,path] of [
    ['/zh/wca/fun-stats','/zh/wca/persons/2002BBBB02'],['/wca','/wca/comp/Test2026'],
    ['/org','/org/team/students/123'],['/learn','/learn/team/students/123/reports/r1'],
    ['/platform/orders','/platform/orders/123'],['/forum/feed','/forum/t/42'],
  ])expect(inspectionLocation(user,root,path),path).toBe(true);
  for(const path of ['/api/web-session','/org/abc/invites','/org/abc/students/1/messages','//example.com','/org/%2E%2E/operations','/vault','/platform/admin/courses/45','/platform/orders/new','/platform/qr/abc','/platform/orders/3/edit']){
    expect(inspectionLocation(user,path.startsWith('/platform')?'/platform/orders':'/org',path),path).toBe(false);
  }
});

it('prefers a specific catalogue title and never chooses between equal candidates',()=>{
  const pages=[{href:'/one',label:'比赛'},{href:'/two',label:'比赛统计'}];
  expect(suggestedPage(pages,'核对站内比赛统计表格')).toBe('/two');
  expect(suggestedPage([...pages,{href:'/three',label:'比赛统计'}],'比赛统计')).toBe('');
  expect(suggestedPage(pages,'https://test.example/one')).toBe('');
});
it('reads paragraphs without copying navigation, data controls or private details',()=>{
  const doc=document.implementation.createHTMLDocument();
  doc.body.innerHTML='<main><h1>Header</h1><nav><li>Settings</li></nav><article><p>Public</p></article>'+
    '<p><input></p><p>Hello <span data-private>private</span></p><form><p>ignore</p></form><p hidden>hidden</p></main>';
  for(const node of doc.querySelectorAll<HTMLElement>('*')){
    Object.defineProperties(node,{innerText:{value:node.textContent},checkVisibility:{value:()=>true},getClientRects:{value:()=>[{}]}});
  }
  expect(pageTextRecords(doc,'Text')).toEqual([{headers:['Text'],rows:[['Header'],['Public']]}]);
});

it('maps grouped result columns and rejects overlapping or private cells',()=>{
  const read=(head:string,body:string)=>{
    const doc=document.implementation.createHTMLDocument();
    doc.body.innerHTML='<table><thead>'+head+'</thead><tbody><tr>'+body+'</tr></tbody></table>';
    for(const node of doc.querySelectorAll<HTMLElement>('*')){
      Object.defineProperties(node,{innerText:{value:node.textContent},checkVisibility:{value:()=>true},getClientRects:{value:()=>[{}]}});
    }
    return pageTables(doc);
  };
  const head='<tr><th rowspan="2">Name</th><th colspan="2">Final</th></tr><tr><th>Single</th><th>Average</th></tr>';
  const body='<td>Alex</td><td>0</td><td>DNF</td>';
  expect(read(head,body)).toEqual([{headers:['Name','Final / Single','Final / Average'],rows:[['Alex','0','DNF']]}]);
  expect(read(head.replace('colspan="2"','colspan="3"'),body)).toEqual([]);
  expect(read(head,body.replace('Alex','<span aria-hidden="true">ID</span>'))).toEqual([]);
  expect(read(head,body.replace('<td>0','<td rowspan="2">0'))).toEqual([]);
  expect(read('<tr><th>A</th><th data-private>B</th><th>C</th></tr>',body)).toEqual([]);
});
