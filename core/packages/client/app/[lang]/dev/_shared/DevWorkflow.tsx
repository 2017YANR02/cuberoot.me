'use client';

import { useId, useState, type ReactNode } from 'react';
import { ArrowRight, type LucideIcon } from 'lucide-react';
import './dev-workflow.css';

export interface WorkflowOption {
  id: string;
  icon: LucideIcon;
  label: string;
  content: ReactNode;
}

export function DevWorkflow({ label, options }: { label: string; options: WorkflowOption[] }) {
  const [selected, setSelected] = useState(0);
  const panelId = useId();

  return (
    <div className="dev-workflow">
      <div className="dev-workflow-select" role="group" aria-label={label}>
        {options.map(({ id, icon: Icon, label: optionLabel }, index) => (
          <button key={id} type="button" className="dev-workflow-option" aria-pressed={index === selected} aria-controls={panelId}
            onClick={() => setSelected(index)}>
            <span><Icon size={19} aria-hidden="true" /></span>
            {optionLabel}
          </button>
        ))}
      </div>
      <div id={panelId} className="dev-workflow-panel" role="region" aria-label={options[selected].label}>
        <div key={options[selected].id} className="dev-workflow-content">
          {options[selected].content}
        </div>
      </div>
    </div>
  );
}

export interface WorkflowNode {
  icon: LucideIcon;
  title: string;
  description: string;
}

function FlowNode({ node: { icon: Icon, title, description } }: { node: WorkflowNode }) {
  return <>
    <Icon size={22} aria-hidden="true" />
    <strong>{title}</strong>
    <p>{description}</p>
  </>;
}

export function DevFlow({ steps, branches }: { steps: WorkflowNode[]; branches?: readonly [WorkflowNode, WorkflowNode] }) {
  return (
    <div className="dev-flow">
      <ol className="dev-flow-steps">
        {steps.map((step, index) => (
          <li key={step.title}>
            <FlowNode node={step} />
            {index < steps.length - 1 && <ArrowRight className="dev-flow-arrow" size={17} aria-hidden="true" />}
          </li>
        ))}
      </ol>
      {branches && (
        <div className="dev-flow-branches">
          {branches.map(branch => <div key={branch.title}><FlowNode node={branch} /></div>)}
        </div>
      )}
    </div>
  );
}
