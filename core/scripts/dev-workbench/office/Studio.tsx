import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Grid2X2, Plus, UsersRound } from 'lucide-react';
import type { Member, Office } from './contract.ts';
import { floorPlan, lookOf, type Desk, type Floor } from './layout.ts';
import { cleanTitle, display, states, tr } from './local.ts';
import { Modal, Portrait, Status } from './Panels.tsx';
import { box, gradient, light, line, place, random, type Pen } from './drawing.ts';
import { plant } from './botanical.ts';
import { drawDesk, drawScreen } from './workstation.ts';
import { drawWorker } from './people.ts';
import './studio.css';

const capacity = 16;
const slots = Array.from({ length: capacity }, (_, i) => i);

function interior(c: Pen, w: number, h: number, night: boolean) {
  const unit = Math.min(w / 880, h / 570);
  const wall = Math.max(5, 9 * unit);
  const frame = night ? '#182328' : '#384945';
  const rand = random(406);
  const boards = night ? ['#3b464e', '#414c53', '#394650'] : ['#efdfc3', '#edd7b5', '#f1e3c7'];
  box(c, 0, 0, w, h, night ? '#26343d' : '#c5b294');
  for (let y = 0; y < h; y += 15) {
    for (let x = -105 * rand(); x < w; x += 105) {
      box(c, x, y, 104.4, 14.5, boards[Math.floor(3 * rand())]);
      line(c, x, y + 1, x + 104, y + 1, night ? '#a6bed324' : '#fffcea60');
    }
  }
  // Two banks of desks face the windows, with an open aisle to the south door.
  for (const x of [w * 0.04, w * 0.535]) {
    box(c, x, h * 0.034, w * 0.425, h * 0.932, night ? '#304d48' : '#bbcbb8', 5, '#72947f');
    box(c, x + 4, h * 0.034 + 4, w * 0.425 - 8, h * 0.932 - 8, 'transparent', 3, '#fff6d864', 2);
    for (let j = 6; j < h * 0.932 - 5; j += 3)
      line(c, x + 5, h * 0.034 + j, x + w * 0.425 - 5, h * 0.034 + j, '#ede8ca1f');
  }
  box(c, 0, 0, w, h * 0.27, gradient(c, 0, h * 0.27, night ? '#80cef23b' : '#fff9d78a', '#fffbe100'));
  box(c, 0, 0, w, h, 'transparent', 0, frame, wall * 2);
  for (const x of [w * 0.09, w * 0.56]) {
    box(c, x, 1, w * 0.35, wall - 2, night ? '#487483' : '#c1ddd8');
    line(c, x, wall * 0.34, x + w * 0.35, wall * 0.34, night ? '#86afbc' : '#fffff9', 1.4);
    for (let i = 1; i < 5; i++) box(c, x + w * 0.07 * i, 0, 3, wall, frame);
  }
  const door = w * 0.056,
    hinge = (w - door) / 2;
  box(c, hinge, h - wall, door, wall, night ? '#677473' : '#ccba96');
  place(c, hinge, h - wall / 2, () => {
    c.beginPath();
    c.arc(0, 0, door, -Math.PI / 2, 0);
    c.strokeStyle = night ? '#efdbabc0' : '#5e534888';
    c.setLineDash([3, 2]);
    c.stroke();
    c.setLineDash([]);
    box(c, -1.8, -door, 3.6, door, '#ddeae4', 0.6, frame, 0.9);
    line(c, -3, -door * 0.82, 4, -door * 0.82, frame, 1.6);
  });
  for (const x of [0.034, 0.966]) {
    for (const y of [0.07, 0.93]) plant(c, x * w, y * h, 22 * unit, Math.round(x * 20 + y * 10));
  }
  plant(c, w / 2, wall + 23 * unit, 21 * unit, 5);
}

interface Props {
  data: Office;
  room: string;
  floors?: Floor[];
  close: () => void;
  visit: (member: Member) => void;
  directory: () => void;
  assign: () => void;
}

export function Studio({ data, room, floors, close, visit, directory, assign }: Props) {
  const plan =
    floors ??
    floorPlan(
      data,
      data.pins.map((pin) => pin.id)
    );
  const people = plan.flatMap((floor) =>
    floor.flatMap((r, color) =>
      r && (room === 'employees' ? r.shared : !r.shared && r.lead.id === room)
        ? r.members.map((member) => ({ member, color }))
        : []
    )
  );
  const [page, setPage] = useState(0);
  const [hover, setHover] = useState('');
  const pages = Math.max(1, Math.ceil(people.length / capacity));
  const current = Math.min(page, pages - 1);
  const offset = current * capacity;
  const shown = people.slice(offset, offset + capacity);
  const focused = shown.find(({ member }) => member.id === hover)?.member;
  const active = people.filter(({ member }) => member.state === 'active').length;
  const ref = useRef<HTMLDivElement>(null);
  const seats = useRef(shown);
  const moving = shown.some(({ member }) => member.state === 'active');
  // A refreshed summary changes the preview, not the plan or the animation clock.
  const signature = JSON.stringify(
    shown.map(({ member, color }) => [
      member.employeeId ?? member.id,
      member.state,
      color,
      member.badge?.desk,
      member.badge?.look,
    ])
  );
  useLayoutEffect(() => {
    seats.current = shown;
  });
  useLayoutEffect(() => {
    const grid = ref.current!;
    const night = matchMedia('(prefers-color-scheme: dark)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const [base, staff] = Array.from(grid.querySelectorAll('canvas'), (canvas) => canvas.getContext('2d')!);
    const buttons = Array.from(grid.querySelectorAll('button'));
    let desks: { x: number; y: number; scale: number; desk: Desk }[] = [];
    let timer = 0;
    function render() {
      if (document.hidden) return;
      const time = reduced.matches ? 0 : performance.now() / 1000;
      staff.clearRect(0, 0, grid.clientWidth, grid.clientHeight);
      seats.current.forEach(({ member }, i) => {
        const { x, y, desk, scale } = desks[i];
        const seed = lookOf(member);
        place(staff, x, y, () => {
          staff.scale(scale, scale);
          drawScreen(staff, desk, member.state, seed, time, night.matches);
          drawWorker(staff, seed, member.state === 'active' && !reduced.matches, time);
        });
      });
    }
    function animate() {
      clearInterval(timer);
      if (document.hidden) return;
      render();
      if (!reduced.matches && moving) timer = window.setInterval(render, 125);
    }
    function resize() {
      const w = grid.clientWidth,
        h = grid.clientHeight;
      const dpi = Math.min(3, Math.max(2, devicePixelRatio));
      for (const c of [base, staff]) {
        c.canvas.width = Math.round(w * dpi);
        c.canvas.height = Math.round(h * dpi);
        c.setTransform(dpi, 0, 0, dpi, 0, 0);
      }
      interior(base, w, h, night.matches);
      desks = buttons.map((button, i) => {
        const space = button.clientHeight - (button.firstElementChild as HTMLElement).offsetHeight;
        const scale = Math.min(button.clientWidth / 162, space / 108);
        const x = button.offsetLeft + button.clientWidth / 2;
        const y = button.offsetTop + space / 2 + 24 * scale;
        const desk = { x: 0, y: 0, room: seats.current[i]?.color ?? seats.current[0]?.color ?? 0, index: i };
        place(base, x, y, () => {
          base.scale(scale, scale);
          if (night.matches) light(base, 0, -30, 112, 86, '#ffce803f');
          drawDesk(base, desk, seats.current[i]?.member.badge?.desk ?? i, night.matches);
        });
        return { x, y, desk, scale };
      });
      animate();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(grid);
    night.addEventListener('change', resize);
    reduced.addEventListener('change', animate);
    document.addEventListener('visibilitychange', animate);
    resize();
    return () => {
      clearInterval(timer);
      observer.disconnect();
      night.removeEventListener('change', resize);
      reduced.removeEventListener('change', animate);
      document.removeEventListener('visibilitychange', animate);
    };
  }, [moving, signature]);

  const title =
    room === 'employees'
      ? tr({ zh: '常驻员工', en: 'Employees' })
      : people.length
        ? cleanTitle(people[0].member)
        : tr({ zh: '工作室', en: 'Studio' });
  return (
    <Modal
      kind="studio"
      close={close}
      title={title}
      icon={<Grid2X2 size={20} />}
      action={
        <button className="plain touch-target" onClick={directory}>
          <UsersRound size={16} />
          {tr({ zh: '名册', en: 'Directory' })}
        </button>
      }
    >
      <div className="panel-scroll studio-body">
        <div ref={ref} className="studio-plan">
          <canvas aria-hidden="true" />
          <canvas aria-hidden="true" />
          {slots.map((i) => {
            const m = shown[i]?.member;
            return (
              <button
                key={i}
                aria-label={
                  m
                    ? [display(m), m.nickname && m.name, states[m.state]].filter(Boolean).join(' ')
                    : tr({ zh: '空工位，分配任务', en: 'Vacant desk, assign task' })
                }
                onClick={() => (m ? visit(m) : assign())}
                onMouseEnter={() => setHover(m?.id ?? '')}
                onMouseLeave={() => setHover('')}
                onFocus={() => setHover(m?.id ?? '')}
                onBlur={() => setHover('')}
              >
                <span className={'studio-sign' + (m ? '' : ' vacant')}>
                  {m ? (
                    <>
                      <b>{display(m)}</b>
                      <Status state={m.state} />
                    </>
                  ) : (
                    <>
                      <Plus size={13} />
                      {tr({ zh: '空位', en: 'Empty' })}
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <footer className="studio-foot">
        {focused ? (
          <div className="studio-preview">
            <Portrait member={focused} />
            <div>
              <b>
                {focused.nickname ? focused.nickname + ' / ' : ''}
                {focused.name}
              </b>
              <p>{focused.summary || focused.model}</p>
            </div>
          </div>
        ) : (
          <div className="studio-count">
            <b>{tr({ zh: people.length + ' 人', en: people.length === 1 ? '1 person' : people.length + ' people' })}</b>
            <span className="active">
              <i className="status-light" />
              {tr({ zh: active + ' 人工作中', en: active + ' working' })}
            </span>
          </div>
        )}
        {pages > 1 && (
          <div className="studio-pages">
            <button
              className="round touch-target"
              disabled={!current}
              onClick={() => setPage(current - 1)}
              aria-label={tr({ zh: '上一页', en: 'Previous page' })}
            >
              <ChevronLeft size={18} />
            </button>
            <span aria-live="polite">
              {current + 1} / {pages}
            </span>
            <button
              className="round touch-target"
              disabled={current === pages - 1}
              onClick={() => setPage(current + 1)}
              aria-label={tr({ zh: '下一页', en: 'Next page' })}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </footer>
    </Modal>
  );
}
