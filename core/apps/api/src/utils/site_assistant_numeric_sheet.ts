import { scalarReplyFormat } from './site_assistant_answer_check.js';
import { displayedTable } from './site_assistant_quoted_table.js';

type Edit = {row: number; col: number; before: number};
type Sheet = {names: string[]; columns: string[]; cells: number[][]; edits: Edit[]; description: string; unit?: string};
type Message = {role: string; content: string};
type Value = {kind:'name'; name:string} | {kind:'number'; units:number};

const label = /^[\p{L}\p{N}·_-]{1,24}$/u;
const quantity = /^-?\d{1,7}(?:\.\d{1,3})?$/;
const scale = 1000;
const units = (s:string) => Math.round(Number(s)*scale);

function readSheet(text: string): {sheet: Sheet; request: string} | undefined {
  let grid: string[][] | undefined;
  let request: string;
  const lines = text.trim().split(/\r?\n/).map(line=>line.trim());
  const start = lines.findIndex(line=>line.startsWith('|'));
  if (start >= 0) {
    let end = start;
    while (end < lines.length && lines[end].startsWith('|')) end++;
    grid = displayedTable(lines.slice(start,end).join('\n'));
    if (!grid || !/^(?:姓名|选手|名字|队员|项目|组别)$/.test(grid[0][0])) return;
    request = lines.slice(end).join(' ');
  } else {
    const compact = /(?:列顺序(?:是|为)|列名[：:])([^。\n]+)[。\n]([^。\n]+)[。\n]([\s\S]*)$/.exec(text);
    if (!compact) return;
    const columns = compact[1].split(/[、,，]/).map(c=>c.trim());
    const rows = compact[2].split(/[；;]/).map(raw=>{
      const pair = raw.trim().split(/[：:]/);
      return pair.length === 2 ? [pair[0], ...pair[1].split(/[／/]/).map(c=>c.trim())] : [];
    });
    grid = [['姓名',...columns], ...rows];
    request = compact[3];
  }
  const description = start >= 0 ? lines.slice(0,start).join(' ') : text.split(/列顺序|列名/)[0];
  if (/[？?]|(?:顺便|另外请|先告诉|先算|请翻译)/.test(description)) return;
  const unit = /单位(?:是|为|[：:])?\s*(秒|步|把|次|组)(?:[。.,，\s]|$)/.exec(description)?.[1];
  const [head,...rows] = grid;
  const columns = head.slice(1), names = rows.map(r=>r[0]);
  const labels = [...columns,...names];
  if (!columns.length || !rows.length || columns.length>32 || rows.length>100 ||
      !labels.every(v=>typeof v==='string' && label.test(v) && /\p{L}/u.test(v)) || new Set(labels).size!==labels.length ||
      rows.some(r=>r.length!==head.length || !r.slice(1).every(c=>quantity.test(c)))) return;
  return {sheet:{columns,names,cells:rows.map(row=>row.slice(1).map(units)),edits:[],description,unit},request};
}

// Mark complete labels before interpreting words like “第二题” or digits in F2L.
function bindLabels(text: string,sheet: Sheet) {
  const refs = new Map([...sheet.names.map((s,i)=>[s,'@r'+i] as const),...sheet.columns.map((s,i)=>[s,'@c'+i] as const)]);
  const pattern = [...refs.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  return text.replace(new RegExp(pattern,'g'),s=>refs.get(s)!);
}
const rowIndices = (s:string) => [...s.matchAll(/@r(\d+)/g)].map(m=>+m[1]);
const colIndices = (s:string) => [...s.matchAll(/@c(\d+)/g)].map(m=>+m[1]);

function editSheet(s: string, sheet: Sheet) {
  const rows = rowIndices(s), cols = colIndices(s);
  if (rows.length!==1) return false;
  const row = rows[0];
  if (/撤回|作废|还原|撤销|切回最初/.test(s)) {
    const last = sheet.edits.at(-1);
    const wording = s.replace(/@r\d+|@c\d+|撤回|撤销|还原|作废|切回|恢复|最初|原来|刚才|之前|那次|那处|那格|那份|的|对|把|改动|更正|更新|数值|改/g,'');
    if (wording || !last || last.row!==row || (cols.length && (cols.length!==1 || cols[0]!==last.col))) return false;
    if (/最初/.test(s) && sheet.edits.slice(0,-1).some(e=>e.row===row)) return false;
    sheet.cells[row][last.col]=last.before;
    sheet.edits.pop();
    return true;
  }
  if (cols.length!==1) return false;
  const change = /^(?:更正一下[,，]?|我重核了[,，]?|先)?(?:把)?@r\d+(?:那行)?(?:的|在)?@c\d+(?:那格)?(?:抄错了[,，]?(?:请)?|从(-?\d+(?:\.\d+)?)|)(?:改为|应是|改成|实际是|更新到|改到|调整为|改作)\s*(-?\d+(?:\.\d+)?)(秒|步|把|次|组)?$/.exec(s);
  if (!change || !quantity.test(change[2]) || (change[3] && change[3]!==sheet.unit)) return false;
  const col=cols[0], before=sheet.cells[row][col];
  if (change[1] && units(change[1])!==before) return false;
  sheet.cells[row][col]=units(change[2]);
  sheet.edits.push({row,col,before});
  return true;
}

function evaluate(request:string,sheet:Sheet): Value | undefined {
  // Resolve labels before vocabulary. Unconsumed text (another goal, filter,
  // sort order, date, etc.) belongs to the regular planner.
  if (/[A-Za-z@]/.test(request.replace(/@[rc]\d+/g,''))) return;
  const rows=rowIndices(request), cols=colIndices(request);
  const rowIds=[...new Set(rows)], colIds=[...new Set(cols)];
  const tokens = request
    .replace(/@r\d+/g,'R').replace(/@c\d+/g,'C')
    .replace(/(?:最高|最大|最多)值?/g,' MAX ')
    .replace(/(?:最低|最小|最少)值?/g,' MIN ')
    .replace(/减(?:去|掉)?|比(?=.*多多少)/g,' SUB ')
    .replace(/加总|合计|总和|加起来|合起来|相加|一共|总数|求和/g,' SUM ')
    .replace(/哪(?:一)?位|谁/g,' WHO ')
    .replace(/第一名|第[一二三四五六七八九十0-9]+(?:名|位|行|栏)/g,' UNSUPPORTED ')
    .replace(/只比|只看|继续用改后的数|现在|用改过的表|沿用新表|还是最新的|保留更正|改完之后|修改后|更正后|改后|沿用刚才那份|原表里|这样算来|接着算|再看|报一下|原始|最新|这张表|这份表|同看|对照|三个数|三个人|这三栏|三栏|三人|全行|全列|这一列|这一项|这一行|这一栏|这栏|这格|两栏|这列|那行|按|顺序|算差|算|数值|数|结果|多多少|多少|什么|姓名|名字|属于|个人|行|栏|列|这一|排在|自己的|他|她|请|的|看|是|得|用|拿|把|有|在|给|对|呢|后|值|[。？?！!，,：:、\s]/g,'');
  const shape=tokens.replace(/\s/g,'');
  // Protect explicit counts. Three cells is not necessarily the whole row.
  if (/三栏|三个数/.test(request) && sheet.columns.length!==3) return;
  if (/三人|三个人/.test(request) && sheet.names.length!==3) return;
  let cells=sheet.cells;
  if (request.includes('原表') && sheet.edits.length) {
    cells=cells.map(row=>row.slice());
    for (const edit of [...sheet.edits].reverse()) cells[edit.row][edit.col]=edit.before;
  }
  const num=(v:number):Value=>({kind:'number',units:v});
  const sum=(xs:number[])=>xs.reduce((a,b)=>a+b,0);
  if (/^(RC|CR)$/.test(shape)) return num(cells[rows[0]][cols[0]]);
  if (/^(?:RSUM|SUMR)$/.test(shape)) return num(sum(cells[rows[0]]));
  if (/^(?:CSUM|SUMC)$/.test(shape)) return num(sum(cells.map(r=>r[cols[0]])));
  if (/^R(?:MAXSUBMIN|MINSUBMAX)$/.test(shape)) {
    const row=cells[rows[0]], range=Math.max(...row)-Math.min(...row);
    return num(shape.startsWith('RMAX')?range:-range);
  }
  if (shape==='RCSUBRC') return num(cells[rows[0]][cols[0]]-cells[rows[1]][cols[1]]);
  if (shape==='CRSUBR' && colIds.length===1)
    return num(cells[rows[0]][cols[0]]-cells[rows[1]][cols[0]]);
  if (shape==='RCSUBC' && rowIds.length===1)
    return num(cells[rows[0]][cols[0]]-cells[rows[0]][cols[1]]);
  if (/^C(?:WHOMAX|WHOMIN|MAXWHO|MINWHO)$/.test(shape)) {
    const values=cells.map(row=>row[cols[0]]);
    const target=shape.includes('MIN')?Math.min(...values):Math.max(...values);
    const winners=sheet.names.filter((_,i)=>values[i]===target);
    return {kind:'name',name:winners.join('、')};
  }
}

function applyRequest(request: string,sheet: Sheet) {
  const required = scalarReplyFormat.exec(request);
  if (!required || request.includes('@')) return;
  const named = /^([^。？，,]{1,24})那张表[，,]/.exec(request);
  if (named && !sheet.description.includes(named[1])) return;
  let body = bindLabels(request.slice(named?.[0].length ?? 0,required.index),sheet).replace(/[「」“”\s]/g,'').replace(/[。？?]+$/,'');
  const segments=body.split('。');
  if (segments.length===2) {
    if (/^(?:仍用改后的表|用最新的表)$/.test(segments[0])) body=segments[1];
    else if (editSheet(segments[0],sheet)) body=segments[1];
    else return;
  } else if (segments.length!==1) return;
  const value=evaluate(body,sheet);
  if (!value || (value.kind==='name')!==/名/.test(required[1])) return;
  return value.kind==='name' ? value.name : String(value.units/scale);
}

/** Reconstruct only consecutive, fully understood user-supplied sheet operations. */
export function numericSheetAnswer(question:string,history: readonly Message[]) {
  if (!scalarReplyFormat.test(question)) return;
  const turns=[...history.filter(m=>m.role==='user').map(m=>m.content),question];
  let sheet:Sheet|undefined, answer:string|undefined;
  for (const turn of turns) {
    if (turn.length>12000) {sheet=undefined;answer=undefined;continue;}
    const next=readSheet(turn);
    if (next) sheet=next.sheet;
    answer=sheet ? applyRequest(next?.request ?? turn,sheet) : undefined;
    if (answer===undefined) sheet=undefined;
  }
  return answer;
}
