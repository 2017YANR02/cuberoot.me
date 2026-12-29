import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { usePaint } from '@/app/[lang]/paint/_lib/store';
import { getUtil } from '@/app/[lang]/paint/_lib/registry';

vi.stubGlobal('React', React);
const read = usePaint.getState;

function group() {
  const a = getUtil('rect').create({ x: 0, y: 0, width: 10, height: 10 });
  const b = getUtil('ellipse').create({ x: 30, y: 0, width: 10, height: 10 });
  read().resetDocument({ shapes: { [a.id]: a, [b.id]: b }, order: [a.id, b.id], paper: '#fff' });
  read().setSelection([b.id, a.id]);
  read().group();
  const id = read().order[0];
  return { a: a.id, b: b.id, id };
}

describe('paint group trees', () => {
  it('renders children in layer order, picks real geometry and transforms descendants on drag', () => {
    const { a, b, id } = group();
    const { shapes } = read();
    const util = getUtil('group');
    expect(renderToStaticMarkup(React.createElement('svg', {}, util.render(shapes[id], shapes)))).toMatch(/<rect.*<ellipse/);
    const hit = (x: number) => util.hitTest(shapes[id], { x, y: 5 }, 0, read().shapes);
    expect(hit(5)).toBe(true);
    expect(hit(20)).toBe(false);
    read().updateShape(a, { hidden: true });
    expect(hit(5)).toBe(false);
    read().nudge(10, 7);
    read().beginHistory();
    read().updateShape(id, { width: 0 });
    read().updateShape(id, { width: 80, height: 30 });
    read().commit();
    expect(read().shapes[b]).toMatchObject({ x: 70, y: 7, width: 20, height: 30 });
    read().undo();
    expect(read().shapes[b]).toMatchObject({ x: 40, y: 7, width: 10, height: 10 });
  });

  it('bakes rotation on ungroup without changing layer order', () => {
    const { a, b, id } = group();
    read().updateShape(id, { rotation: 90, opacity: 0.5 });
    read().ungroup();
    expect(read().order).toEqual([a, b]);
    expect(read().shapes[b].x).toBeCloseTo(15);
    expect(read().shapes[b].y).toBeCloseTo(15);
    expect(read().shapes[b]).toMatchObject({ rotation: 90, opacity: 0.5 });
    expect(read().shapes[id]).toBeUndefined();
  });

  it('copies nested descendants independently, deletes them with the group and pastes after deletion', () => {
    const { a } = group();
    read().duplicateSelected();
    read().selectAll();
    read().group();
    read().nudge(1, 1);
    expect(read().shapes[a].x).toBe(1);
    read().copy();
    read().removeSelected();
    expect(read().shapes).toEqual({});
    read().paste();
    expect(read().order).toHaveLength(1);
    expect(Object.keys(read().shapes)).toHaveLength(7);
    expect(read().shapes[a]).toBeUndefined();
    read().ungroup();
    read().ungroup();
    expect(read().order.map(id => read().shapes[id].x)).toEqual([17, 47, 33, 63]);
  });
});
