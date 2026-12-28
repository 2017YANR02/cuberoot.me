import { useState, type ReactNode } from 'react';
import { CopyPlus, Workflow } from 'lucide-react';
import { doneStates, type Job } from './contract.ts';
import { clockTime, jobStates, tr } from './local.ts';
import { WorkGraph } from './WorkGraph.tsx';

export function workLabel(job: Job) {
  if (job.state === 'completed' && job.employeeId) return tr({ zh: '已完成', en: 'Completed' });
  return jobStates[job.state];
}

function priority(job: Job) {
  if (job.state === 'approval' || job.state === 'uncertain') return 0;
  if (job.state === 'running' || job.state === 'received' || job.state === 'starting') return 1;
  if (!doneStates.has(job.state)) return 2;
  return 3;
}

interface RunProps {
  jobs: Job[];
  children: (job: Job, group: boolean) => ReactNode;
  reuse: (steps: Job[]) => void;
  busy: boolean;
}
function Run({ jobs, children, reuse, busy }: RunProps) {
  const [selected, pick] = useState<string>();
  const [first] = jobs;
  if (jobs.length === 1) return <>{children(first, false)}</>;
  const ready = jobs.filter((j) => j.state === 'approval').length;
  const complete = jobs.filter((j) => j.state === 'completed').length;
  const focus = jobs.find((j) => j.id === selected) ?? jobs.toReversed().sort((a, b) => priority(a) - priority(b))[0];
  return (
    <section className="run">
      <div className="run-title">
        <Workflow size={16} />
        <h3>{first.workflowName || tr({ zh: '协作任务', en: 'Group assignment' })}</h3>
        <span>
          {tr({ zh: complete + ' / ' + jobs.length + ' 完成', en: complete + ' / ' + jobs.length + ' completed' })}
        </span>
        {!!ready && (
          <button
            type="button"
            className="plain hold"
            onClick={() => pick(jobs.find((j) => j.state === 'approval')!.id)}
          >
            {tr({ zh: ready + ' 待确认', en: ready + ' to review' })}
          </button>
        )}
        <time>{clockTime(first.createdAt)}</time>
      </div>
      <WorkGraph
        steps={jobs}
        names={jobs.map((j) => j.name)}
        labels={jobs.map(workLabel)}
        current={jobs.indexOf(focus)}
        pick={(n) => pick(jobs[n].id)}
      />
      {children(focus, true)}
      <button type="button" className="plain rerun" disabled={busy} onClick={() => reuse(jobs)}>
        <CopyPlus size={15} />
        {tr({ zh: '复用这组分工', en: 'Reuse this group' })}
      </button>
    </section>
  );
}

/** Show each dispatch as its own graph. With a filter on, keep all matches
 * visible in a flat list, including the matching task text and dependencies. */
export function RunLog({ flat, jobs, incomplete, ...props }: RunProps & { flat: boolean; incomplete: Set<string> }) {
  const batches = new Map<string, Job[]>();
  for (const job of jobs) {
    // Never present a partially archived batch as the original complete graph.
    const id = flat || !job.runId || incomplete.has(job.runId) ? job.id : job.runId;
    const batch = batches.get(id) ?? [];
    batch.unshift(job);
    batches.set(id, batch);
  }
  const groups = [...batches].map(([id, steps]) => ({ id, steps, level: Math.min(...steps.map(priority)) }));
  return (
    <>
      {groups
        .sort((a, b) => a.level - b.level)
        .map(({ id, steps }) => (
          <Run key={id} jobs={steps} {...props} />
        ))}
    </>
  );
}
