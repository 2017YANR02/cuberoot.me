'use client';

import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react';
import './chat-bubble.css';

export type ChatBubbleTail = 'left' | 'right' | 'top' | 'bottom' | 'none';

export interface ChatBubbleProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'color'> {
  children: ReactNode;
  tail?: ChatBubbleTail;
  /** CSS color or variable; defaults to a soft tint of the site's accent. */
  color?: CSSProperties['backgroundColor'];
  /** Set alongside a custom color when it needs a different foreground. */
  textColor?: CSSProperties['color'];
  /** Inherits the surrounding font size unless explicitly supplied. */
  fontSize?: CSSProperties['fontSize'];
}

/** Content-sized speech bubble. Placement and reveal timing belong to the caller. */
export default function ChatBubble({
  children, tail = 'left', color, textColor, fontSize, className, style, ref, ...props
}: ChatBubbleProps) {
  const bubbleStyle = {
    ...style,
    ...(color === undefined ? {} : { '--chat-bubble-color': color }),
    ...(textColor === undefined ? {} : { '--chat-bubble-text': textColor }),
    ...(fontSize === undefined ? {} : { fontSize }),
  } as CSSProperties;

  return <div {...props} ref={ref} className={`chat-bubble${className ? ` ${className}` : ''}`}
    data-tail={tail} style={bubbleStyle}>
    {tail !== 'none' && <svg className="chat-bubble__tail" width="16" height="8" viewBox="0 0 16 8"
      aria-hidden="true" focusable="false">
      <path d="M0 8C4 8 5.6 2.8 7.2.8C7.73.13 8.27.13 8.8.8C10.4 2.8 12 8 16 8Z" />
    </svg>}
    {children}
  </div>;
}
