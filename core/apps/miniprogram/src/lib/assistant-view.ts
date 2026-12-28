import { visibleAssistantTable } from '@cuberoot/shared/site-assistant-competition-table';
import { isAssistantSourceHref, type AssistantAnswer } from '@cuberoot/shared/site-assistant';
import { tr } from './i18n';
import { SITE_ORIGIN } from './runtime-config';

function grid(title:string, columns:string[], rows:string[][]) {
  const numeric=columns.map((_,i)=>rows.length>0 && rows.every(row=>/^(?:[-+]?\d[\d.,:]*%?|DNF|DNS|—)$/.test(row[i]?.trim())));
  return {title,columns,rows,numeric,center:numeric.every(Boolean),minWidth:columns.length<=2?0:columns.length*172};
}

export function assistantPanels(result:AssistantAnswer){
  const tables=[];
  const links=new Map<string,string>();
  function addLink(title:string, href?:string|null){
    if(!title||!href||!isAssistantSourceHref(href))return;
    const url=href.startsWith('/')?SITE_ORIGIN+href:href;
    if(!links.has(url))links.set(url,title);
  }
  for(const item of result.artifacts??[]){
    if(item.kind==='table'){
      const table=visibleAssistantTable(item,result.sources);
      addLink(table.title,table.titleHref);
      table.rows.forEach((row,i)=>{
        addLink(row.join(' '),table.links?.[i]);
        row.forEach((text,j)=>addLink(text,table.cellLinks?.[i]?.[j]));
      });
      if(table.columns.length)tables.push(grid(table.title,table.columns,table.rows));
    }
    if(item.kind==='progress'){
      tables.push(grid(item.title,[tr({zh:'日期',en:'Date'}),tr({zh:'选手',en:'Competitor'}),tr({zh:'成绩',en:'Result'})],
        item.points.map(p=>[p.date,p.person,p.label])));
    }
  }
  for(const item of [...result.actions??[],...result.sources])addLink(item.title,item.href);
  const choices=(result.clarificationOptions??[]).map(({label,reply,compose,description})=>({label,reply,compose:!!compose,description:description??''}));
  return {tables,links:Array.from(links,([url,title])=>({url,title})),choices};
}
