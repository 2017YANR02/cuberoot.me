'use client';

import { useState, type ComponentPropsWithRef } from 'react';
import { ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import './more_toggle.css';

type MotionProps = { animate?: boolean };

type TriggerProps = MotionProps & {
  /** Direction when closed. Right and up both open towards the content below. */
  chevron?: 'down' | 'right' | 'up';
  chevronFirst?: boolean;
};

function triggerContent({ children, chevron = 'down', chevronFirst }: TriggerProps & { children?: React.ReactNode }) {
  const Icon = chevron === 'right' ? ChevronRight : chevron === 'up' ? ChevronUp : ChevronDown;
  const icon = <Icon size={15} className="more-toggle-chevron" data-direction={chevron} aria-hidden="true" />;
  return chevronFirst ? <>{icon}{children}</> : <>{children}{icon}</>;
}

export type ButtonProps = Omit<ComponentPropsWithRef<'button'>, 'onToggle'> & TriggerProps & {
  as?: 'button';
  expanded: boolean;
  onToggle?: () => void;
};
export type SummaryProps = ComponentPropsWithRef<'summary'> & TriggerProps & {
  as: 'summary';
};

/** Shared disclosure trigger. Summary keeps native details semantics and needs no state. */
export default function MoreToggle(props: ButtonProps | SummaryProps) {
  if (props.as === 'summary') {
    const { as: _as, children, chevron, chevronFirst, className, animate = true, ...rest } = props;
    return <summary {...rest} data-animate={animate} className={`more-toggle-summary${className ? ` ${className}` : ''}`}>
      {triggerContent({ children, chevron, chevronFirst })}
    </summary>;
  }
  const { as: _as, expanded, onToggle, onClick, children, chevron, chevronFirst, className, animate = true, ...rest } = props;
  return <button {...rest} data-animate={animate} type={props.type ?? 'button'}
    className={`more-toggle touch-target${expanded ? ' is-open' : ''}${className ? ` ${className}` : ''}`}
    onClick={onClick ?? onToggle} aria-expanded={expanded}>
    {triggerContent({ children, chevron, chevronFirst })}
  </button>;
}

export type PanelProps = ComponentPropsWithRef<'div'> & MotionProps & {
  expanded: boolean;
  axis?: 'vertical' | 'horizontal';
  /** Mount before the first expansion; visited content stays mounted for closing. */
  keepMounted?: boolean;
  contentClassName?: string;
};

/** Content companion for controlled buttons. Keep the panel itself mounted. */
export function MoreTogglePanel({ expanded, animate = true, axis = 'vertical', keepMounted = false, children,
  className, contentClassName, onTransitionEnd, ...rest }: PanelProps) {
  const [visited, setVisited] = useState(expanded);
  const [motion, setMotion] = useState({ expanded, settled: true });
  if (expanded && !visited) setVisited(true);
  if (motion.expanded !== expanded) setMotion({ expanded, settled: false });
  return <div {...rest} className={`more-toggle-panel${className ? ` ${className}` : ''}`}
    data-open={expanded} data-animate={animate} data-axis={axis} data-settled={motion.settled}
    inert={!expanded} aria-hidden={!expanded} onTransitionEnd={event => {
      if (event.target === event.currentTarget && event.propertyName === (axis === 'horizontal' ? 'clip-path' : 'grid-template-rows')) {
        setMotion({ expanded, settled: true });
      }
      onTransitionEnd?.(event);
    }}>
    <div className={`more-toggle-panel-content${contentClassName ? ` ${contentClassName}` : ''}`}>
      {(keepMounted || visited || expanded) && children}
    </div>
  </div>;
}
