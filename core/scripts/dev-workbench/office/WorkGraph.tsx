import { useId, useLayoutEffect, useRef } from 'react';
import type { Assignment, Job } from './contract.ts';
import { tr } from './local.ts';

const w = 146,
  h = 52,
  gap = 40,
  rowGap = 12;
type FlowNode = { x: number; y: number; column: number; index: number; parents: FlowNode[] };

/** Steps may only refer backwards. Put independent tasks in the same column and
 * route long edges above intermediate columns rather than across their labels. */
type Step = Pick<Assignment, 'id' | 'after' | 'access' | 'review' | 'text'> | Job;
function arrange(steps: Step[]) {
  const nodes: FlowNode[] = [];
  const levels: FlowNode[][] = [];
  const byId = new Map<string, FlowNode>();
  for (const [index, s] of steps.entries()) {
    const parents = s.after.flatMap((id) => byId.get(id) ?? []);
    const column = Math.max(0, ...parents.map((n) => n.column + 1));
    const node = { index, parents, column, x: column * (w + gap), y: 0 };
    nodes.push(node);
    byId.set(s.id, node);
    (levels[column] ??= []).push(node);
  }
  const shortcuts = nodes.filter((n) => n.parents.some((p) => p.column + 1 < n.column));
  const head = shortcuts.length ? shortcuts.length * 5 + 14 : 0;
  const rows = Math.max(...levels.map((l) => l.length));
  const height = head + rows * (h + rowGap) - rowGap;
  for (const level of levels) {
    level.forEach((node, i) => {
      node.y = head + ((rows - level.length) / 2 + i) * (h + rowGap);
    });
  }
  function wire(a: FlowNode, b: FlowNode) {
    const x = a.x + w,
      y = a.y + h / 2,
      right = b.x - 5,
      to = b.y + h / 2;
    if (a.column + 1 === b.column)
      return 'M' + x + ',' + y + ' C' + (x + 23) + ',' + y + ' ' + (right - 23) + ',' + to + ' ' + right + ',' + to;
    const channel = 5 + 5 * shortcuts.indexOf(b);
    return (
      'M' +
      x +
      ',' +
      y +
      ' h6 q6 0 6 -6 V' +
      (channel + 5) +
      ' q0 -5 5 -5 H' +
      (right - 16) +
      ' q5 0 5 5 V' +
      (to - 5) +
      ' q0 5 5 5 H' +
      right
    );
  }
  return { width: levels.length * (w + gap) - gap, height, nodes, wire };
}

export function WorkGraph({
  steps,
  names,
  current,
  pick,
  labels,
}: {
  steps: Step[];
  names: string[];
  current?: number;
  pick?: (index: number) => void;
  labels?: string[];
}) {
  const { width, height, nodes, wire } = arrange(steps);
  const ref = useRef<HTMLDivElement>(null);
  const arrow = 'arrow-' + useId().replace(/[^a-z0-9_-]/gi, '');
  useLayoutEffect(() => {
    // Scroll just the diagram. In a history with many batches, scrollIntoView
    // would also move the surrounding task list each time a step finished.
    const pane = ref.current;
    if (!pane || current === undefined) return;
    const target = pane.querySelector<HTMLElement>('[aria-current=step]');
    if (!target) return;
    const at = target.getBoundingClientRect(),
      clip = pane.getBoundingClientRect();
    if (at.left < clip.left || at.right > clip.right)
      pane.scrollLeft += at.left - clip.left + (at.width - clip.width) / 2;
    if (at.top < clip.top || at.bottom > clip.bottom)
      pane.scrollTop += at.top - clip.top + (at.height - clip.height) / 2;
  }, [current]);
  return (
    <div className="flow-scroll" ref={ref} aria-label={tr({ zh: '任务分工图', en: 'Task dependencies' })}>
      <div className="flow-canvas" style={{ width, height }}>
        <svg width={width} height={height} aria-hidden="true">
          <defs>
            <marker id={arrow} markerWidth="5" markerHeight="6" refX="2" refY="3" orient="auto">
              <path d="M0,0 L5,3 0,6 Z" fill="currentColor" />
            </marker>
          </defs>
          {nodes.flatMap((b) =>
            b.parents.map((a) => (
              <path
                key={a.index + '-' + b.index}
                d={wire(a, b)}
                fill="none"
                markerEnd={'url(#' + arrow + ')'}
                stroke="currentColor"
                strokeWidth={1.55}
              />
            ))
          )}
        </svg>
        {nodes.map(({ x, y, index: i }) => {
          const step = steps[i];
          const permission =
            step.access === 'inherit'
              ? tr({ zh: '原会话', en: 'Codex' })
              : step.access === 'workspace-write'
                ? tr({ zh: '可写项目', en: 'Edit' })
                : tr({ zh: '只读', en: 'Read only' });
          const body = (
            <>
              <b>{i + 1}</b>
              <span>
                <strong>{names[i]}</strong>
                <small>
                  {labels && 'state' in step ? (
                    <>
                      <i className={'status-light ' + step.state} />
                      {labels[i]}
                    </>
                  ) : (
                    <>
                      {permission}
                      {step.review ? tr({ zh: ' / 需确认', en: ' / Review' }) : null}
                    </>
                  )}
                </small>
              </span>
            </>
          );
          const style = { left: x, top: y, width: w, height: h };
          return pick ? (
            <button
              key={step.id}
              type="button"
              className="flow-node"
              style={style}
              title={step.text}
              onClick={() => pick(i)}
              aria-current={i === current ? 'step' : undefined}
            >
              {body}
            </button>
          ) : (
            <div key={step.id} className="flow-node" style={style}>
              {body}
            </div>
          );
        })}
      </div>
    </div>
  );
}
