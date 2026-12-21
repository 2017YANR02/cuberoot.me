'use client';

import type { ReactNode } from 'react';
import { closestCenter, DndContext, PointerSensor, useSensor, useSensors, type CollisionDetection, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, rectSortingStrategy, SortableContext, type SortingStrategy } from '@dnd-kit/sortable';
import { reorderWithinBentoTier } from '@/lib/landing-bento';

export { default as SortableCard } from '@/components/SortableCard';

function createSameTierCollision(tierById: ReadonlyMap<string, string>): CollisionDetection {
  return (args) => {
    const activeTier = tierById.get(String(args.active.id));
    if (!activeTier) return closestCenter(args);
    const droppableContainers = args.droppableContainers.filter(
      (container) => tierById.get(String(container.id)) === activeTier,
    );
    return closestCenter({ ...args, droppableContainers });
  };
}

function createSameTierSortingStrategy(
  items: readonly string[],
  tierById: ReadonlyMap<string, string>,
): SortingStrategy {
  return (args) => {
    const { activeIndex, overIndex, index, rects } = args;
    if (activeIndex < 0 || overIndex < 0) return null;
    const activeTier = tierById.get(items[activeIndex] ?? '');
    const overTier = tierById.get(items[overIndex] ?? '');
    const thisTier = tierById.get(items[index] ?? '');
    if (!activeTier || activeTier !== overTier || thisTier !== activeTier) return null;

    const subRects: typeof rects = [];
    let subActive = -1;
    let subOver = -1;
    let subIndex = -1;
    for (let i = 0; i < items.length; i++) {
      if (tierById.get(items[i]) !== activeTier) continue;
      const mapped = subRects.length;
      subRects.push(rects[i]);
      if (i === activeIndex) subActive = mapped;
      if (i === overIndex) subOver = mapped;
      if (i === index) subIndex = mapped;
    }
    if (subActive < 0 || subOver < 0 || subIndex < 0) return null;
    return rectSortingStrategy({
      ...args,
      rects: subRects,
      activeIndex: subActive,
      overIndex: subOver,
      index: subIndex,
    });
  };
}

interface EditorGridProps {
  groupId: string;
  // Save the full order, including hidden cards, even when only a subset can be dragged.
  orderedIds: string[];
  items: string[];
  tierById?: ReadonlyMap<string, string>;
  onReorder: (previous: string[], next: string[]) => void;
  children: ReactNode;
}

export function EditorGrid({ groupId, orderedIds, items, tierById, onReorder, children }: EditorGridProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = String(active.id);
    const to = String(over.id);
    if (tierById) {
      const next = reorderWithinBentoTier(groupId, orderedIds, from, to);
      if (next) onReorder(orderedIds, next);
      return;
    }
    const oldIndex = orderedIds.indexOf(from);
    const newIndex = orderedIds.indexOf(to);
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(orderedIds, arrayMove(orderedIds, oldIndex, newIndex));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={tierById ? createSameTierCollision(tierById) : closestCenter}
      onDragEnd={handleDragEnd}>
      <SortableContext items={items} strategy={tierById ? createSameTierSortingStrategy(items, tierById) : rectSortingStrategy}>
        {children}
      </SortableContext>
    </DndContext>
  );
}
