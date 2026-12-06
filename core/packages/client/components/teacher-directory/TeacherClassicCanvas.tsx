'use client';

import { useId, type ReactNode } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, rectSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from '@app-foundation/icons/lucide';
import type { TeacherCardTone } from '@cuberoot/shared/platform';
import { useT } from '@/hooks/useT';

export function TeacherClassicCanvas({ ids, move, children }: { ids: string[]; move: (from: number, to: number) => void; children: ReactNode }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  return <DndContext id={useId()} sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
    if (over) move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  }}><SortableContext items={ids} strategy={rectSortingStrategy}>{children}</SortableContext></DndContext>;
}

export function TeacherClassicCard({ id, kind, tone, title, editing, edit, children }: {
  id: string; kind: string; tone?: TeacherCardTone; title: string; editing: boolean; edit: () => void; children: ReactNode;
}) {
  const t = useT();
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition } = useSortable({ id });
  return <section ref={setNodeRef} id={id} data-profile-section data-profile-kind={kind} data-tone={kind !== "identity" && kind !== "section" ? tone ?? "surface" : undefined} data-selected={editing || undefined}
    className="classic-studio-card" style={{ transform: CSS.Translate.toString(transform), transition }}>
    <div inert>{children}</div>
    {!editing && <button type="button" className="teacher-bento-hit" onClick={edit} aria-label={t(`编辑${title}`, `Edit ${title}`)} />}
    {!editing && <button type="button" ref={setActivatorNodeRef} className="teacher-bento-grip" {...attributes} {...listeners}
      aria-label={t(`移动${title}`, `Move ${title}`)}><GripVertical size={17}/></button>}
  </section>;
}
