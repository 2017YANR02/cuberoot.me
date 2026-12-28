import type { Shape } from './types';
import { genId, getUtil } from './registry';

type Shapes = Record<string, Shape>;

// Group children are real shapes in the document but are absent from root order.
// Visit each ID only once, including when opening malformed legacy documents.
export function shapeTree(shapes: Shapes, roots: string[]): Shape[] {
  const visited = new Set<string>();
  const result: Shape[] = [];
  function visit(id: string) {
    const shape = shapes[id];
    if (!shape || visited.has(id)) return;
    visited.add(id);
    result.push(shape);
    if (shape.type === 'group') shape.children.forEach(visit);
  }
  roots.forEach(visit);
  return result;
}

export function cloneTrees(trees: Shape[]) {
  const ids = new Map(trees.map(s => [s.id, genId(s.type)]));
  return structuredClone(trees).map(s => {
    s.id = ids.get(s.id)!;
    s.x += 16;
    s.y += 16;
    if (s.type === 'group') s.children = s.children.map(id => ids.get(id)!);
    return s;
  });
}

// Project straight from the drag origin so repeated rounding of path control
// points cannot accumulate as the pointer moves or crosses a tiny bounding box.
export function applyShapePatch(next: Shapes, shape: Shape, patch: Partial<Shape>, origin: Shapes) {
  const updated = { ...shape, ...patch } as Shape;
  next[shape.id] = updated;
  const start = origin[shape.id] ?? shape;
  const resized = updated.width !== start.width || updated.height !== start.height;
  if (shape.type !== 'group') {
    // Inspector edits supply dimensions only, unlike the canvas resize handles.
    if (resized && ((start.type === 'path' && !('d' in patch)) ||
        (start.type === 'freehand' && !('pts' in patch)))) {
      Object.assign(updated, getUtil(start.type).resize?.(start, updated));
    }
    return;
  }

  const sx = start.width ? updated.width / start.width : 1;
  const sy = start.height ? updated.height / start.height : 1;
  const style: Partial<Shape> = {};
  for (const key of ['fill', 'stroke', 'strokeWidth', 'strokeDash', 'strokeLinejoin', 'strokeLinecap'] as const) {
    if (key in patch) Object.assign(style, { [key]: patch[key] });
  }
  for (const child of shapeTree(origin, shape.children)) {
    if (child.id === shape.id) continue;
    const box = {
      x: updated.x + (child.x - start.x) * sx,
      y: updated.y + (child.y - start.y) * sy,
      width: child.width * sx,
      height: child.height * sy,
    };
    const geometry = resized ? getUtil(child.type).resize?.(child, box) ?? box : box;
    next[child.id] = { ...child, ...geometry, ...style } as Shape;
  }
}
