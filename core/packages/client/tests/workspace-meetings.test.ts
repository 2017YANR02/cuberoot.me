// @vitest-environment jsdom
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { WorkspaceProvider, type WorkspaceHost } from '@app-foundation/workspace-ui';
import { expect, it, vi } from 'vitest';
import Meetings from '../app/[lang]/workspace/Meetings';

vi.mock('@/hooks/useT', () => ({ useT: () => (_zh:string,en:string) => en }));
vi.mock('@/hooks/useModalDismiss', () => ({ useModalBackdrop: () => ({}) }));

it('searches all fields even with a legacy scope in the URL',async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  const node=document.body.appendChild(document.createElement('div'));
  const root=createRoot(node);
  const api=vi.fn(async (_path:string)=>({
    attendance:[],meetings:[{id:'demo',title:'Review',meetingAt:1,attendees:[1],summary:'',
      notesMatch:'Review F+R',bodyMatch:'F+R steps'}],
  }));
  const host:WorkspaceHost={api:api as unknown as WorkspaceHost['api'],navigate:vi.fn(),Link:()=>null,Button:()=>null,t:s=>s};
  const children=h(Meetings,{self:1,directory:[{id:1,name:'A',active:true}]});
  try {
    await act(async()=>root.render(h(NuqsTestingAdapter,{hasMemory:true,searchParams:{q:'review F+R',scope:'notes',from:'2025-01-01',to:'2025-01-03'},
      children:h(WorkspaceProvider,{host,children})})));
    expect(node.querySelector('strong mark')?.textContent).toBe('Review');
    expect(node.querySelectorAll('.minutes-hit mark')).toHaveLength(3);
    expect(node.querySelector('[aria-label="Search scope"]')).toBeNull();
    expect(api.mock.calls.at(-1)?.[0]).not.toContain('scope=');
    expect(node.querySelector('[aria-label="Quick date ranges"]')?.textContent).toBe('Custom');
    expect(node.querySelectorAll('.minutes-hit')).toHaveLength(2);
  } finally {
    await act(async()=>root.unmount());
    node.remove();
    vi.unstubAllGlobals();
  }
});

it('pastes a share link, previews the isolated document and saves only metadata and its digest',async()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  HTMLDialogElement.prototype.showModal = function(){ this.open=true; };
  HTMLDialogElement.prototype.close = function(){ this.open=false; };
  const node=document.body.appendChild(document.createElement('div'));
  const root=createRoot(node);
  const url='https://r.qq.com/wetype/voicerecorder?share_token=shr-abcdefghijklmnop';
  const preview={title:'Review',digest:'a'.repeat(64),html:'<h1>Review</h1><svg></svg>'};
  const api=vi.fn(async (path:string,body?:unknown)=>{
    if(path==='meeting-preview') return preview;
    if(body) return {id:'example'};
    if(path.includes('id=')) return {meeting:{...preview,id:"example",version:1,meetingAt:1,updatedAt:1,attendees:[1,2],url}};
    return {meetings:[{id:'past',title:'Review',meetingAt:1,attendees:[1,2],summary:'Opening paragraph'}],
      attendance:[{id:1,recent:2},{id:2,recent:1},{id:3,recent:0}]};
  });
  const host:WorkspaceHost={api:api as unknown as WorkspaceHost['api'],navigate:vi.fn(),Link:()=>null,Button:()=>null,t:s=>s};
  const children=h(Meetings,{self:1,directory:[{id:1,name:'A',active:true},{id:2,name:'B',active:true},
    {id:3,name:'Past attendee',active:true},{id:4,name:'Unused account',active:true}]});
  const click=async(label:string)=>act(async()=>[...node.querySelectorAll('button')].find(b=>b.textContent===label)!.click());
  try {
    await act(async()=>root.render(h(NuqsTestingAdapter,{hasMemory:true,children:h(WorkspaceProvider,{host,children})})));
    const item = node.querySelector('.minutes-item')!;
    expect(item.querySelector('strong')?.textContent).toBe('Review');
    expect(item.querySelector('.minutes-meta')?.textContent).toBe('2 attendeesAB');
    expect(item.querySelector('.minutes-summary')?.textContent).toBe('Opening paragraph');
    expect(node.querySelector('.minutes-toolbar .date-range-input')).not.toBeNull();
    const ranges = node.querySelector<HTMLButtonElement>('button[aria-label="Quick date ranges"]')!;
    expect(ranges.textContent).toBe('Last 30 days');
    const initialDates = [...node.querySelectorAll('.date-input__value')].map(el=>Date.parse(el.textContent!));
    expect(initialDates[1]-initialDates[0]).toBe(29*86400000);
    expect(api.mock.calls.at(-1)?.[0]).toMatch(/from=\d+&until=\d+/);
    await act(async()=>ranges.click());
    const options = [...document.querySelectorAll<HTMLElement>('[role="option"]')];
    expect(options.map(option=>option.textContent))
      .toEqual(['All time','Last 7 days','Last 30 days','Last 90 days','Last 365 days']);
    await act(async()=>options[1].click());
    expect(ranges.textContent).toBe('Last 7 days');
    const dates = [...node.querySelectorAll('.date-input__value')].map(el=>Date.parse(el.textContent!));
    expect(dates[1]-dates[0]).toBe(6*86400000);
    expect(api.mock.calls.at(-1)?.[0]).toContain('until=');
    expect(node.querySelector('.date-range-input__clear')).toBeNull();
    await act(async()=>ranges.click());
    await act(async()=>document.querySelector<HTMLElement>('[role="option"]')!.click());
    expect(ranges.textContent).toBe('All time');
    expect(node.querySelectorAll('.date-input__placeholder')).toHaveLength(2);
    expect(node.querySelector('.date-input__placeholder')?.textContent).toBeTruthy();
    expect(api.mock.calls.at(-1)?.[0]).not.toMatch(/(from|until)=/);
    expect(node.querySelector('dialog')).toBeNull();
    const filter = node.querySelector<HTMLButtonElement>('button[aria-label="Attendees"]')!;
    await act(async()=>filter.click());
    expect([...document.querySelectorAll('[role="option"]')].map(option=>option.textContent))
      .toEqual(['All members','A','B','Past attendee']);
    await act(async()=>filter.click());
    await click('New minutes');
    expect(node.querySelector('dialog')?.textContent).not.toContain('All development team members');
    expect(node.querySelector('dialog .date-input__clear')).toBeNull();
    expect(node.querySelector<HTMLTextAreaElement>('dialog textarea')?.rows).toBe(2);
    expect(node.querySelectorAll('input:checked')).toHaveLength(1);
    expect(node.querySelector('dialog')?.textContent).not.toContain('Unused account');
    expect(node.querySelectorAll('input[type=checkbox]')).toHaveLength(2);
    await click('More members');
    expect(node.querySelectorAll('input[type=checkbox]')).toHaveLength(4);
    const extra = node.querySelectorAll<HTMLInputElement>('input[type=checkbox]')[2];
    await act(async()=>extra.click());
    await click('Select all regulars');
    expect(node.textContent).toContain('Attendees (3)');
    await click('Deselect all regulars');
    expect(extra.checked).toBe(true);
    expect(node.querySelectorAll('input:checked')).toHaveLength(1);
    await act(async()=>extra.click());
    const paste=new Event('paste',{bubbles:true,cancelable:true});
    Object.defineProperty(paste,'clipboardData',{value:{getData:()=>url}});
    await act(async()=>{ node.querySelector('input[type=url]')!.dispatchEvent(paste); });
    expect(node.textContent).toContain('Imported');
    expect(node.querySelector('iframe')).toBeNull();
    await click('Preview minutes');
    const frame=node.querySelector('iframe')!;
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts');
    expect(frame.srcdoc).toContain("default-src 'none'");
    expect(frame.srcdoc).toContain(preview.html);
    await click('Hide preview');
    expect(frame.closest('[aria-hidden="true"]')).not.toBeNull();
    await click('Select all regulars');
    await click('Save minutes');
    const data=api.mock.calls.find(([path])=>path==='meetings')?.[1];
    expect(data).toMatchObject({title:'Review',attendees:[1,2],import:{url,digest:preview.digest}});
    expect(data).not.toHaveProperty('html');
    expect(data).toHaveProperty('meetingAt',undefined);
    expect(node.querySelector('dialog')).toBeNull();
    expect(node.textContent).toContain('Edit minutes');
    const article = node.querySelector('iframe')!;
    expect(article.nextElementSibling?.tagName).toBe('FOOTER');
    expect(node.querySelector('.minutes-actions a')?.getAttribute('href')).toBe(url);
    const report = async (source: Window | null,title:string,height:number) => act(async()=>{
      window.dispatchEvent(new MessageEvent('message',{source,origin:'null',data:{type:'minutes-layout',height,title}}));
    });
    await report(window,'Review',920);
    expect(article.style.height).toBe('');
    await report(article.contentWindow,'Review',920);
    expect(article.style.height).toBe('920px');
    expect(node.querySelector('.minutes-heading h2')?.classList.contains('sr-only')).toBe(true);
    await report(article.contentWindow,'Original title',640);
    expect(article.style.height).toBe('640px');
    expect(node.querySelector('.minutes-heading h2')?.classList.contains('sr-only')).toBe(false);
    await click('Edit minutes');
    const clock = node.querySelector<HTMLInputElement>('input[type="time"]')!;
    const date = node.querySelector<HTMLInputElement>('input[name="date"]')!.value;
    const nextTime = clock.value === '14:35' ? '09:20' : '14:35';
    await act(async()=>{
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(clock,nextTime);
      clock.dispatchEvent(new Event('input',{bubbles:true}));
    });
    await click('Save minutes');
    expect(api.mock.calls.filter(([path])=>path==='meetings')[1][1]).toMatchObject({
      meetingAt:new Date(date+'T'+nextTime).getTime(),
    });
    expect(api.mock.calls.filter(([path])=>path==='meetings')).toHaveLength(2);
    expect(api.mock.calls.filter(([path])=>path==='meeting-preview')).toHaveLength(1);
  } finally {
    await act(async()=>root.unmount());
    node.remove();
    vi.unstubAllGlobals();
  }
});
