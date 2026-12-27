import { PAGE_META } from '@cuberoot/shared/page-catalog';
import { assistantEntryAccess } from './assistant-entry';
import { matchPlatformRoute, PLATFORM_ROUTES } from './platform-routes';
import { hasAdminAccess, type WcaUser } from './auth-store';

// Source pages retain their session, ACLs and calculation code. Never turn a
// path from a question, an answer or a data attribute into a fetch target.
const readPages = new Set([
  'platform','ruimin-yan','support','sim','site','gallery','scramble','lucky-draw','paint','timer','calc',
  'account','friends','notifications','calendar','drive','feedback','membership','org','learn',
  'forum/feed','forum/mine','forum/search','forum/review','music/manage','music','quiz/mine','quiz/manage','quiz',
  'recon','recon/ground-truth','alg/progress','alg/progress/cases','alg/lsll','alg/3bld/tables','alg/combo-types',
  'competitions','competitions/weekly','contests','contests/fun-stats','teachers','nemesizer','memo/colpi',
  'admin','admin/users','admin/disk','admin/careers','admin/product-analytics','feedback/admin',
  'regulation','regulation/full','regulation/translation','wiki','scramble/stats','news','sheets',
  'careers','achievements','pets','pets/gallery','team','about','credits','forum','docs','teachers/scripts',
  'regulation/rules','regulation/translation/search','regulation/logs','scramble/555-about','scramble/gen-about',
  'scramble/batch-solver-about','scramble/mcc-about','notation','alg/3bld/readme','alg/3bld/resources',
  'wca/comp/sources','wca/prediction/333','wca/prediction/lucky','wca/persons/students','wca/wc-2027',
  'courses','alg/3bld/sheets','alg/commutator','alg/double-zbll-about','alg/fto/notation','alg/sq1/karnaukh-notation',
  'cube-history','calc-about','frame-count-about','nemesizer-about','recon-about','timezone','timer/accuracy',
  'tutorial','tutorial/2x2-eg','wca/comp-about','wca/globe-about','wca/prediction','wca/prediction-about',
  'wca','wca/records','wca/comp','wca/comp/stats','wca/fun-stats','wca/grand-slam','wca/kinch','wca/success-rate',
  'wca/cohort-ranks','wca/achievements','wca/result-watch','wca/results','wca/teams','wca/all-events-done',
]);
export function inspectionPages(user:WcaUser,zh:boolean){
  const roots=new Map([...readPages].flatMap(path=>{
    if(['feedback/admin','forum/review','quiz/manage','recon/ground-truth'].includes(path)&&!hasAdminAccess(user))return [];
    const meta=PAGE_META[path];
    return meta?[[path,meta.title] as const]:[];
  }));
  for(const route of PLATFORM_ROUTES){
    if(route.access==='admin'&&!hasAdminAccess(user))continue;
    if(!/^[a-z0-9/-]+$/.test(route.pattern)||/(?:^|\/)(?:new|apply|checkout|pay|create|edit|invites|qr|privacy)(?:\/|$)/.test(route.pattern))continue;
    roots.set('platform/'+route.pattern,route.title);
  }
  roots.set('wca/longest_streak_of_personal_records',{zh:'连续取得个人纪录的最多参赛场数',en:'Longest personal record streak'});
  roots.set('admin/team',PAGE_META.workspace.title);
  return [...roots].filter(([path])=>assistantEntryAccess('/'+path,user)==='available')
    .map(([path,title])=>({href:(zh?'/zh/':'/')+path,label:zh?title.zh:title.en}));
}

// Validate navigation that has already occurred inside the page. This function
// never builds a fetch target. The underlying page still controls object access.
export function inspectionLocation(user:WcaUser, source:string, current:string){
  if(!user.uid||!/^\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\/?$/.test(current))return false;
  const path=current.replace(/^\/(?:zh|en)(?=\/)/,'').replace(/\/$/,'');
  if(assistantEntryAccess(path,user)!=='available')return false;
  if(current===source||current===source+'/')return true;
  const base=source.replace(/^\/(?:zh|en)(?=\/)/,'');
  if(/^\/(?:new|edit|settings|delete|invites|apply|checkout|login|pay|reset|create)$/i.test('/'+path.split('/').at(-1)))return false;
  if(base.startsWith('/wca')||base==='/contests'||base==='/recon'){
    return /^\/(?:wca|contests)\/persons\/\d{4}[A-Z]{4}\d{2}$/.test(path)||
      /^\/wca\/comp\/[a-zA-Z0-9_-]{1,120}$/.test(path)||/^\/recon\/\d+$/.test(path);
  }
  if(base.startsWith('/forum/'))return /^\/forum\/(?:t|f)\/[a-zA-Z0-9_-]+$/.test(path);
  if(base==='/org')return /^\/org\/[\w-]+(?:\/(?:audit|operations|members|campuses|packages|training(?:\/(?:templates|assignments)\/[\w-]+)?|(?:reports|sessions|classes|students)(?:\/[\w-]+)?))?$/.test(path);
  if(base==='/learn')return /^\/learn\/[\w-]+\/students\/[\w-]+(?:\/(?:sessions|feedback|reports(?:\/[\w-]+)?))?$/.test(path);
  if(base.startsWith('/platform/')&&path.startsWith('/platform/')){
    const def=matchPlatformRoute(path.split('/').slice(2))?.definition;
    return !!def && def.pattern.endsWith('/:id') && (def.access!=='admin'||hasAdminAccess(user));
  }
  return false;
}

// Prefer the longest unambiguous title or catalogue alias. A question
// supplies a hint only; opening the page is always a separate user action.
export function suggestedPage(pages:ReturnType<typeof inspectionPages>,question:string){
  const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
  const input=normalize(question);
  let score=0;
  const result=new Set<string>();
  for(const page of pages){
    const meta=PAGE_META[page.href.replace(/^\/(?:zh\/)?/,'')];
    for(const term of [page.label,meta?.title.zh,meta?.title.en,...meta?.searchAliases??[]]){
      if(!term)continue;
      const name=normalize(term);
      if(name.length<2||name.length<score||!input.includes(name))continue;
      if(name.length>score){score=name.length;result.clear();}
      result.add(page.href);
    }
  }
  return result.size===1?[...result][0]:'';
}

export type PageTable={headers:string[]; rows:string[][]};
const excluded='[data-private],[hidden],[inert],[aria-hidden="true"],[contenteditable],dialog,[role="dialog"],form';
const controls='input,textarea,select,[contenteditable],[data-private]';
function shown(e:HTMLElement){
  return e.getClientRects().length>0&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&
    !e.closest(excluded);
}

// Resolve grouped headings without repeating body values (which would
// corrupt totals). Reject gaps, overlaps, and ambiguous hidden columns.
function pageHeaders(section:HTMLTableSectionElement,width:number){
  const rows=[...section.rows];
  if(!rows.length||rows.length>12||!width||width>256)return;
  const grid=rows.map(()=>Array<HTMLTableCellElement|undefined>(width).fill(undefined));
  for(const [y,row] of rows.entries()){
    if(!shown(row))return;
    let x=0;
    for(const cell of row.cells){
      if(!shown(cell))return;
      while(x<width&&grid[y][x])x++;
      const end=x+cell.colSpan;
      const bottom=cell.rowSpan?y+cell.rowSpan:rows.length;
      if(end>width||bottom>rows.length)return;
      for(let r=y;r<bottom;r++)for(let c=x;c<end;c++){
        if(grid[r][c])return;
        grid[r][c]=cell;
      }
      x=end;
    }
    if(grid[y].includes(undefined))return;
  }
  return grid[0].map((_,x)=>[...new Set(grid.map(row=>row[x]!))]
    .map(cell=>cell.innerText.trim()).filter(Boolean).join(' / '));
}

// Read displayed labels, never HTML, links, hidden data attributes, input
// values, cookies or page scripts. Ignore irregular grids rather than shifting columns.
export function pageTables(doc:Document):PageTable[]{
  const result:PageTable[]=[];
  for(const table of doc.querySelectorAll('table')){
    if(!shown(table)||table.closest('nav,header,footer')||table.querySelector('table,'+controls))continue;
    if(!table.tHead||[...table.querySelectorAll('td :is('+excluded+'),th :is('+excluded+')')]
      .some(node=>node.textContent?.trim()))continue;
    const body=[...table.tBodies].flatMap(b=>[...b.rows]).filter(shown);
    if(!body.length||body.length>2000)continue;
    const width=body[0].cells.length;
    if(body.some(r=>r.cells.length!==width||[...r.cells].some(c=>c.colSpan!==1||c.rowSpan!==1)))continue;
    // Responsive layouts may hide a matching header/body column. Only
    // project it away if the same column is hidden in every row.
    if(table.tHead.rows.length===1){
      const head=[...table.tHead.rows[0].cells];
      if(head.length!==width||head.some(c=>c.colSpan!==1||c.rowSpan!==1))continue;
      const visible=head.map(shown);
      if(!visible.some(Boolean)||body.some(r=>[...r.cells].some((c,i)=>shown(c)!==visible[i])))continue;
      const values=(row:HTMLTableRowElement)=>[...row.cells].filter((_,i)=>visible[i]).map(c=>c.innerText.trim());
      result.push({headers:values(table.tHead.rows[0]),rows:body.map(values)});
      continue;
    }
    const headers=pageHeaders(table.tHead,width);
    if(!headers||body.some(r=>[...r.cells].some(c=>!shown(c))))continue;
    result.push({headers,rows:body.map(r=>[...r.cells].map(c=>c.innerText.trim()))});
  }
  // A detail card is one record. Do not combine amounts, rates and counts
  // down a single "value" column or infer a label for an unmatched value.
  for(const list of doc.querySelectorAll('dl')){
    if(!shown(list)||list.closest('table,nav,header,footer')||list.querySelector('dl,table,'+controls))continue;
    const pairs=Array.from(list.querySelectorAll<HTMLElement>('dt,dd'));
    if(!pairs.length||pairs.length%2||pairs.length>400)continue;
    const headers:string[]=[],values:string[]=[];
    for(let i=0;i<pairs.length;i+=2){
      const key=pairs[i],value=pairs[i+1];
      if(key.tagName!=='DT'||value.tagName!=='DD'||key.parentElement!==value.parentElement||
        !shown(key)||!shown(value)||!key.innerText.trim()||key.querySelector(excluded)||value.querySelector(excluded))break;
      headers.push(key.innerText.trim());
      values.push(value.innerText.trim());
    }
    if(headers.length*2===pairs.length)result.push({headers,rows:[values]});
  }
  return result;
}

// A second, explicit action lets users search non-tabular page content on
// their own device. Avoid controls, navigation, secrets and private widgets.
export function pageTextRecords(doc:Document,label:string):PageTable[]{
  const rows:string[][]=[];
  let size=0;
  for(const item of doc.querySelectorAll<HTMLElement>('main :is(h1,h2,h3,h4,p,li),article :is(h1,h2,h3,h4,p,li)')){
    if(!shown(item)||item.closest('nav,header,footer,table,dl,aside,button,[role="menu"]')||
      item.querySelector(controls+','+excluded+',code,pre,li,p,button,table,dl')||item.closest('code,pre'))continue;
    const text=item.innerText.trim();
    if(!text)continue;
    size+=text.length;
    if(size>150000||rows.length>=2000)throw new RangeError('Narrow the visible scope');
    rows.push([text]);
  }
  return rows.length?[{headers:[label],rows}]:[];
}

// Values are formatted by the source page. Do not re-interpret times, IDs,
// percentages, formatted currency, blanks, DNS or DNF as ordinary numbers.
export function inspectRows(table:PageTable,query:string,column:number){
  const needle=query.trim().normalize('NFKC').toLowerCase();
  const rows=table.rows.filter(r=>r.some(v=>v.normalize('NFKC').toLowerCase().includes(needle)));
  const values=column<0?[]:rows.map(r=>r[column]);
  if(!values.length||values.some(v=>!/^[-+]?\d{1,15}(?:\.\d{1,6})?$/.test(v)))return {rows};
  const precision=Math.max(...values.map(v=>v.split('.')[1]?.length??0));
  const numbers=values.map(v=>{
    const [whole,fraction='']=v.split('.');
    return BigInt(whole+fraction.padEnd(precision,'0'));
  });
  const format=(n:bigint)=>{
    const v=(n<0n?-n:n).toString().padStart(precision+1,'0');
    return (n<0n?'-':'')+(precision?v.slice(0,-precision)+'.'+v.slice(-precision):v);
  };
  return {rows,stats:{
    min:format(numbers.reduce((a,b)=>a<b?a:b)),
    max:format(numbers.reduce((a,b)=>a>b?a:b)),
    sum:format(numbers.reduce((a,b)=>a+b,0n)),
  }};
}
