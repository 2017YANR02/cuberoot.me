import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { conference } from './furnish.ts';
import './meeting.css';

// Chair centres in furnish.conference, with 10 x 24 of clearance around the table.
// The room, the attendees and the reply path all use these plan coordinates.
const seats = [
  [87, 44],
  [157, 140],
  [221, 44],
  [89, 140],
  [153, 44],
  [223, 140],
  [30, 93],
  [280, 91],
] as const;

export function seatPosition(index: number): CSSProperties {
  const [x, y] = seats[index];
  return { left: (100 * x) / 310 + '%', top: (100 * y) / 184 + '%' };
}
function Link({ from, to }: { from: number; to: number }) {
  const [x, y] = seats[from],
    [a, b] = seats[to];
  const dx = a - x,
    dy = b - y,
    length = Math.hypot(dx, dy);
  if (!length) return null;
  const padding = Math.min(length * 0.33, 17);
  const height = Math.min(length * 0.29, 29);
  const d = 'M ' + padding + ' 0 Q ' + length / 2 + ' ' + height + ' ' + (length - padding) + ' 0';
  return (
    <svg className="speaker-path" viewBox="0 0 310 184" aria-hidden="true">
      <g transform={'translate(' + x + ' ' + y + ') rotate(' + (Math.atan2(dy, dx) * 180) / Math.PI + ')'}>
        <path d={d} className="path-shade" />
        <path d={d} className="path-line" />
        <path
          d="M -5 -3 L 0 0 -5 3"
          transform={
            'translate(' +
            (length - padding) +
            ' 0) rotate(' +
            (-Math.atan2(2 * height, length - 2 * padding) * 180) / Math.PI +
            ')'
          }
          className="path-head"
        />
      </g>
    </svg>
  );
}
export function MeetingTable({ children, from, to }: { children: ReactNode; from?: number; to?: number }) {
  const board = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = board.current!.getContext('2d')!;
    ctx.setTransform(3, 0, 0, 3, 30, 72);
    ctx.clearRect(-10, -24, 310, 184);
    conference(ctx);
  }, []);
  return (
    <div className="meeting-table">
      <canvas width="930" height="552" ref={board} aria-hidden="true" />
      {from !== undefined && to !== undefined && seats[from] && seats[to] && <Link from={from} to={to} />}
      {children}
    </div>
  );
}
