'use client';
import { DetailScrambleSource, ScrambleCopyButton } from '../ScrambleCopyButton';
import { TimerRoomDialog } from '../TimerRoomDialog';
import { createElement, type ReactNode } from 'react';
import { Copy, Forward, ThumbsUp, ThumbsDown, ChevronRight, SkipBack, SkipForward, ChevronLeft, Play, Pause, ArrowRightLeft } from 'lucide-react';
import { CopySuccessIcon } from '../CopySuccessIcon';
import '../recon/recon-cross-toggle.css';
import BoolToggle from '../BoolToggle';
import CubeColorChip from '../CubeColorChip';
import { useReconstructHost } from './ReconstructHost';
import { getTextOffsetInElement, snapCaretToLine } from '../recon/text-cursor';
import NotationLine, { CurrentMove } from '../recon/NotationLine';
import { notationHit } from './report-notation';
import type { ReportNode, ReportAction } from './report-content';

const icons={swap:ArrowRightLeft,check:CopySuccessIcon,copy:Copy,share:Forward,'thumb-up':ThumbsUp,'thumb-down':ThumbsDown,start:SkipBack,end:SkipForward,back:ChevronLeft,next:ChevronRight,play:Play,pause:Pause};
/** DOM-only adapter. Content and decisions belong to report-content. */
export default function ReportContent({node,dispatch,slots={}}:{node:ReportNode|null;dispatch:(action:ReportAction)=>void;slots?:Record<string,ReactNode>}) {
  const host=useReconstructHost();
  if(!node)return null;
  if(node.href){
    const content=<ReportContent node={{...node,href:undefined}} dispatch={dispatch} slots={slots}/>;
    return host.renderCaseLink?host.renderCaseLink(node.href,content,'sml-case-link'):<a className="sml-case-link" href={host.localize({en:node.href,zh:'/zh'+node.href})}>{content}</a>;
  }
  if(node.notation){
    const data=node.notation;
    const body=node.children?.find(child=>child.id==='body');
    const moves=body?.children?.find(child=>child.id==='moves');
    const moveContent = moves && <ReportContent node={moves} dispatch={dispatch} slots={slots}/>;
    return <NotationLine line={data.line} crossColor={data.crossColor} links={data.links}
      colorHref={colors=>data.colorHrefs[colors]} inspectionColors={data.inspectionColors}
      diagram={data.diagramId?slots[data.diagramId]:undefined}
      trailing={slots['annotation:'+node.id]}
      moves={data.diagramId === 'diagram:scramble' ? (
        <DetailScrambleSource.Consumer>{source => source
          ? <span className="sml-moves"><ScrambleCopyButton {...source} displayText={data.line} /></span>
          : moveContent}</DetailScrambleSource.Consumer>
      ) : moveContent}
      className={node.className} state={node.state} bodyClassName="sml-body" diagramClassName="sml-diagram"
      chipClassName="sml-label-chip" commentClassName="sml-label" localize={host.localize}
      renderLink={(href,label)=>host.renderCaseLink?host.renderCaseLink(href,label,'sml-case-link'):<a className="sml-case-link" href={host.localize({en:href,zh:'/zh'+href})}>{label}</a>}/>;
  }
  const render=(child:ReportNode)=><ReportContent key={child.id} node={child} dispatch={dispatch} slots={slots}/>;
  const children=node.children?.map(render);
  const Toggle=host.BoolToggle??BoolToggle;
  switch(node.kind){
    case 'color':return <CubeColorChip localize={host.localize} colors={node.colors??''} className={node.className}/>;
    case 'moves': {
      const text = node.text ?? '';
      const mark = node.highlight;
      const content = mark ? <>{text.slice(0, mark[0])}<CurrentMove>{text.slice(mark[0], mark[1])}</CurrentMove>{text.slice(mark[1])}</> : text;
      return node.action?<span role="button" tabIndex={0} className={node.className} title={node.title} onKeyDown={event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();dispatch(node.action!);}
    }} onClick={event=>{
      const raw=event.detail?getTextOffsetInElement(event.currentTarget,{x:event.clientX,y:event.clientY}):-1;
      if(raw<0){dispatch(node.action!);return;}
      let start=0;const positions=(node.tokens??[]).map(t=>{const p={start,end:start+t.token.length,text:t.token};start=p.end+1;return p;});
      const offset=snapCaretToLine(raw,node.text??'',positions),index=positions.findIndex(p=>p.end>=offset);
      const action=notationHit(node,index,index>=0&&offset>positions[index].start);if(action)dispatch(action);
    }}>{content}</span>:<span className={node.className}>{content}</span>;
    }
    case 'bar':return <div className="sa-bar" role="img" aria-label={node.text}>{node.segments?.map(s=><span key={s.id} className="sa-bar-seg" data-tone={s.tone} style={{width:s.fraction*100+'%'}} title={s.label}/>)}</div>;
    case 'slot':return slots[node.id]??null;
    case 'text': {
      const content = node.className === 'rc-scramble-text'
        ? <DetailScrambleSource.Consumer>{source => source
          ? <ScrambleCopyButton {...source} displayText={node.text} />
          : node.text}</DetailScrambleSource.Consumer>
        : node.text;
      return node.tag === 'fragment' ? <>{content}</> : createElement(node.tag ?? 'span', {className: node.className, title: node.title}, content);
    }
    case 'button':{
      const Icon=node.icon?icons[node.icon as keyof typeof icons]:undefined;
      return <button type="button" className={node.className} disabled={node.disabled} aria-pressed={node.selected} title={node.title??node.text} aria-label={node.text} onClick={()=>node.action&&dispatch(node.action)}>{Icon?<Icon size={15}/>:node.text}{children}</button>;
    }
    case 'toggle':return <Toggle value={Boolean(node.value)} label={node.text} onChange={value=>node.action&&dispatch({...node.action,value})}/>;
    case 'select':return <label className={node.className}>{node.text}<select value={String(node.value)} onChange={e=>node.action&&dispatch({...node.action,value:Number(e.target.value)})}>{node.options?.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
    case 'dialog': return <>
      <button type="button" className="rc-detail-button" aria-haspopup="dialog" aria-label={node.text} title={node.text}
        onClick={() => node.action && dispatch(node.action)}>
        <span>{node.text}</span><span className="rc-detail-short">{node.shortText}</span>
      </button>
      {node.selected && <TimerRoomDialog title={node.text ?? ''} language={host.localize<'zh' | 'en'>({ zh: 'zh', en: 'en' })}
        overlayClassName="rc-detail-overlay" className={`rc-detail-dialog rc-detail-dialog--${node.id}`}
        onClose={() => dispatch({ type: 'dialog' })}>
        <div className="rc-report">{children}</div>
      </TimerRoomDialog>}
    </>;
    case 'table':return <div className="sa-scroll"><table className={node.className}><thead><tr><th scope="col" className="sa-rowhead"/>{node.columns?.map(column=><th key={column.id} scope="col" data-tone={column.tone} data-open={column.selected?'':undefined} className={column.className==='sa-total-col'?'sa-total-col':undefined}>{render(column)}</th>)}</tr></thead><tbody>{node.rows?.map(row=>{const clickable=Boolean(row.head?.action)&&!row.head?.disabled;const rowClass=[row.className,clickable?'sa-row-clickable':''].filter(Boolean).join(' ')||undefined;return <tr key={row.id} className={rowClass} data-tone={row.tone} data-open={row.selected?'':undefined} onClick={clickable?event=>{if(!(event.target as Element|null)?.closest('button, a'))dispatch(row.head!.action!);}:undefined}><th scope="row" className="sa-rowhead" data-tone={row.tone}>{row.head?render(row.head):row.label}</th>{row.cells.map((cell,i)=><td key={cell.id} title={cell.title} data-open={row.selected||node.columns?.[i]?.selected?'':undefined} className={node.columns?.[i]?.className}>{render(cell)}</td>)}</tr>;})}</tbody></table></div>;
    case 'group':return node.tag==='fragment'?<>{children}</>:createElement(node.tag??'div',{className:node.className,title:node.title,'data-state':node.state,'data-stage':node.stage},children);
  }
}
