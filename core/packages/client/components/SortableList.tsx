'use client';

import type { ReactNode } from 'react';
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type CollisionDetection, type UniqueIdentifier } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';

type SortableItem = { id: UniqueIdentifier };

/** Replace only the displayed slots, preserving hidden items and other groups. */
export function replaceSortableItems<T extends SortableItem>(all: T[], reordered: T[]): T[] {
  const ids = new Set(reordered.map(item => item.id));
  let index = 0;
  return all.map(item => ids.has(item.id) ? reordered[index++] : item);
}

/** Shared vertical drag sorting; persistence and row presentation stay with callers. */
export default function SortableList<T extends SortableItem>({ items, disabled = false, canReorder, onReorder, children }: {
  items: T[];
  disabled?: boolean;
  canReorder?: (from: number, to: number) => boolean;
  onReorder: (items: T[], moved: T) => void;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const collisionDetection: CollisionDetection = args => {
    if (!canReorder) return closestCenter(args);
    const from = items.findIndex(item => item.id === args.active.id);
    return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter(container => {
      const to = items.findIndex(item => item.id === container.id);
      return from !== -1 && to !== -1 && canReorder(from, to);
    }) });
  };
  return <DndContext sensors={sensors} collisionDetection={collisionDetection} onDragEnd={({ active, over }) => {
    if (disabled || !over || active.id === over.id) return;
    const from = items.findIndex(item => item.id === active.id);
    const to = items.findIndex(item => item.id === over.id);
    const moved = items[from];
    if (!moved || to < 0 || (canReorder && !canReorder(from, to))) return;
    onReorder(arrayMove(items, from, to), moved);
  }}>
    <SortableContext items={items.map(item => item.id)} strategy={verticalListSortingStrategy}>{children}</SortableContext>
  </DndContext>;
}
