import { rasterImageMime } from './raster_image.js';
import { execFile } from 'node:child_process';
import type { AssistantImage } from '@cuberoot/shared/site-assistant';
import { scoreboardAnswer, scoreboardRequest } from './site_assistant_calculation.js';

type TicketRequest = { row: number } | { fastest: true };
type ScoreRequest = NonNullable<ReturnType<typeof scoreboardRequest>>;
const teamNames: Record<string, string> = {
  蓝队:'blue', 橙队:'orange', 红队:'red', 绿队:'green', 黄队:'yellow',
  白队:'white', 黑队:'black', 紫队:'purple',
};

export function ticketRequest(question: string): TicketRequest | undefined {
  const q = question.replace(/\s/g, '');
  const ordinal = /^(?:请|帮我)?(?:读|看)?(?:我附的|附件里?的?|这张)?(?:计时小票|成绩表|成绩图)[，,:：]第([一二三四五六七八九]|[1-9]\d?)行(?:选手是谁|是谁)[、，,和]?用了多少秒[？?。]?$/.exec(q);
  if (ordinal) return {row: Number(ordinal[1]) || '一二三四五六七八九'.indexOf(ordinal[1])+1};
  if (/^(?:请|帮我)?(?:读|看)?(?:我附的|附件里?的?|这张)?(?:[两多]行)?(?:成绩图|计时小票|成绩表)[，,:：](?:最短成绩|最快成绩)是哪一行[？?，,]给(?:名字|姓名)和秒数[。？?]?$/.test(q)) return {fastest:true};
}

// Run the optional system OCR engine on a small image supplied on stdin. On
// unsupported installations the existing multimodal reader handles the image.
let active = 0;
function recognize(bytes: Buffer, layout: string, signal: AbortSignal): Promise<string> {
  return new Promise(resolve => {
    const child = execFile('tesseract', ['stdin','stdout','-l','eng','--psm',layout,'-c',"tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 '.,/:+-%()",'tsv'], {
      timeout:1250, killSignal:'SIGKILL', maxBuffer:128*1024, signal,
      env:{PATH:process.env.PATH,TESSDATA_PREFIX:process.env.TESSDATA_PREFIX,OMP_THREAD_LIMIT:'1'},
    }, (error, stdout) => resolve(error ? '' : stdout));
    child.stdin?.on('error', () => {});
    child.stdin?.end(bytes);
  });
}

function linesFromTsv(tsv: string) {
  const rows = new Map<string,string[]>();
  let sawUnit = false, confidentUnit = false;
  for (const line of tsv.split(/\r?\n/)) {
    const fields = line.split('\t');
    if (fields[0] !== '5') continue;
    const confidence = Number(fields[10]), word = fields[11]?.trim();
    const unit = /^s$/i.test(word);
    if (!word || !Number.isFinite(confidence) || confidence < (unit ? 20 : 80)) return [];
    if (unit) { sawUnit=true; if(confidence>=80) confidentUnit=true; }
    const key = fields.slice(1,5).join('/');
    if (!rows.has(key)) rows.set(key, []);
    rows.get(key)!.push(word);
  }
  if (sawUnit && !confidentUnit) return [];
  return [...rows.values()].map(words => words.join(' '));
}

export function readScoreLines(lines: string[], request: TicketRequest | ScoreRequest): string | undefined {
  const [header, ...body] = lines;
  if ('teams' in request) {
    if (!/^(?:(?:final|team) scores?|scoreboard|(?:club|team) match)$/i.test(header) || body.length !== 2) return;
    const values: Record<string,number> = {};
    for (const line of body) {
      const m = /^([A-Za-z]+)(?: team)? (\d{1,4})$/i.exec(line);
      const team = m && request.teams.find(t => (teamNames[t] ?? t.replace(/队$/,'').toLowerCase()) === m[1].toLowerCase());
      if (!m || !team || Object.hasOwn(values,team)) return;
      values[team] = Number(m[2]);
    }
    return scoreboardAnswer(JSON.stringify(values),request);
  }
  if (!/^(?:solve results|timing results|race results|results)$/i.test(header) || !body.length || body.length > 99) return;
  const entries: {name:string; seconds:string; row:number}[] = [];
  for (const [i,line] of body.entries()) {
    const m = /^(\d{1,2}) ([a-z][a-z '.-]{0,48}) (\d{1,4}\.\d{1,3}) s$/i.exec(line);
    if (!m || Number(m[1]) !== i+1 || Number(m[3]) <= 0) return;
    entries.push({row:i+1,name:m[2],seconds:m[3]});
  }
  const minimum = Math.min(...entries.map(e => Number(e.seconds)));
  const selected = entries.filter(e => 'row' in request ? e.row === request.row : Number(e.seconds) === minimum);
  if (!selected.length) return;
  return selected.map(e => '第'+e.row+'行 '+e.name+'，'+e.seconds+' 秒').join('；')+(selected.length>1?'，并列最快。':'。');
}

export async function readScoreImage(image: AssistantImage, request: TicketRequest | ScoreRequest, signal: AbortSignal) {
  if (active >= 4 || image.data.length > 1_000_000 || signal.aborted) return;
  const bytes = Buffer.from(image.data,'base64');
  if (rasterImageMime(bytes,2_000_000) !== image.mediaType) return;
  if (image.mediaType==='image/webp' && bytes.toString('ascii',12,16)==='VP8X' && (bytes[20]&2)) return;
  if (image.mediaType==='image/png' && bytes.includes(Buffer.from('acTL'))) return;
  active++;
  try {
    const first = readScoreLines(linesFromTsv(await recognize(bytes,'6',signal)),request);
    if (!first || signal.aborted) return;
    const second = readScoreLines(linesFromTsv(await recognize(bytes,'4',signal)),request);
    return first === second ? first : undefined;
  } finally {
    active--;
  }
}
