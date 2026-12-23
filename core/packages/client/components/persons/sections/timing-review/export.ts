import type { TimingReview } from '@cuberoot/shared/timing-review';
import { formatWcaResult } from '@/lib/wca-format-result';
import { issueLabel } from './judging';
import { type CompetitionName, states, readFile } from './review';

const both = (pair: {zh: string; en: string}) => pair.zh + ' / ' + pair.en;
const columns = ['WCA ID','日期 / Date','比赛 / Competition','比赛 ID / Competition ID','项目 / Event','轮次 / Round','把次 / Attempt','成绩 / Result',
  '数帧状态 / Status','判罚项目 / Issues','条款 / Rules','建议判罚 / Suggested penalty','起表帧 / Start','拍表帧 / Stop',
  'FPS','输入秒数 / Seconds','方法 / Method','观察记录 / Observations','提交 / Submitted'];
export async function exportReviews(format: 'md' | 'xlsx' | 'pdf', person: string, rows: TimingReview[], signal: AbortSignal, competitionName: CompetitionName) {
  const withOutcome = rows.some(r => r.outcome);
  const headers = [...columns, ...(withOutcome ? ['官方结果及来源 / Official outcome and source'] : []), '附件 / Files'];
  const values = rows.map(r => [person,r.date,competitionName(r),r.compId,r.eventId,r.round,r.attempt,formatWcaResult(r.value,r.eventId,'single'),
    both(states[r.state]),r.issues.map(i => both(issueLabel(r, i))).join(', '),r.rules,r.recommendation,r.start,r.end,r.fps?.toFixed(2),
    r.seconds,r.method,r.notes,r.submitted ? '是 / Yes' : '否 / No',...(withOutcome ? [r.outcome] : []),r.files.map(f => f.name).join(', ')]);
  const text = values.map(fields => fields.map((v,i) => v != null && v !== '' ? headers[i] + '    ' + v : '').filter(Boolean).join('\n'));
  signal.throwIfAborted();
  if (format === 'pdf') {
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;width:1px;height:1px;bottom:0;border:0';
    document.body.appendChild(iframe);
    const urls: string[] = [];
    const dispose = () => { iframe.remove(); urls.forEach(url => URL.revokeObjectURL(url)); };
    signal.addEventListener('abort', dispose, { once: true });
    try {
      const doc = iframe.contentDocument!;
      for (const [i,r] of rows.entries()) {
        const article = doc.createElement('article');
        article.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 sans-serif;break-after:page';
        article.textContent = text[i];
        doc.body.appendChild(article);
        for (const f of r.files.filter(f => f.mime.startsWith('image/'))) {
          const blob = await readFile(f, signal);
          signal.throwIfAborted();
          const image = doc.createElement('img');
          image.style.cssText = 'width:100%;display:block;margin-top:12px;break-inside:avoid';
          image.src = URL.createObjectURL(blob);
          urls.push(image.src);
          article.appendChild(image);
          await image.decode();
        }
      }
      signal.throwIfAborted();
      iframe.contentWindow!.addEventListener('afterprint', dispose, { once: true });
      iframe.contentWindow!.print();
    } catch (error) { dispose(); throw error; }
    return;
  }
  let blob: Blob;
  if (format === 'xlsx') {
    const xlsx = await import('xlsx');
    const book = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet([headers, ...values]), 'Reviews');
    blob = new Blob([xlsx.write(book, { type: 'array', bookType: 'xlsx' })]);
  } else {
    blob = new Blob([text.map((s,i) => '## ' + (i+1) + '\n\n    ' + s.replace(/\r\n?|\n/g, '\n    ')).join('\n\n')], { type: 'text/markdown' });
  }
  signal.throwIfAborted();
  const link = document.createElement('a');
  link.download = person + '-frame-count.' + format;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
