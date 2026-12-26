'use client';

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useMemo, useState } from 'react';
import { TaskCard } from '@/components/TaskCard';
import { STATUS_LABELS, TASK_STATUSES, isTaskStatus } from '@/lib/taskLabels';
import type { Task, TaskStatus } from '@/types';

export function KanbanBoard({
  tasks,
  onOpen,
  onCreate,
  onMove,
}: {
  tasks: Task[];
  onOpen: (taskId: string) => void;
  onCreate: (status: TaskStatus) => void;
  onMove: (taskId: string, status: TaskStatus) => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

  const columns = useMemo(() => {
    return TASK_STATUSES.map((status) => ({
      status,
      tasks: tasks.filter((task) => task.status === status),
    }));
  }, [tasks]);

  const activeTask = tasks.find((task) => task.id === activeId) ?? null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const taskId = String(event.active.id);
    setActiveId(null);
    if (!event.over) return;

    const overId = String(event.over.id);
    const overStatus = isTaskStatus(overId)
      ? overId
      : tasks.find((task) => task.id === overId)?.status;
    const current = tasks.find((task) => task.id === taskId);
    if (!overStatus || !current || current.status === overStatus) return;
    onMove(taskId, overStatus);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto pb-2">
        {columns.map((column) => (
          <KanbanColumn
            key={column.status}
            status={column.status}
            tasks={column.tasks}
            onOpen={onOpen}
            onCreate={onCreate}
          />
        ))}
      </div>
      <DragOverlay>{activeTask ? <TaskCard task={activeTask} overlay /> : null}</DragOverlay>
    </DndContext>
  );
}

function KanbanColumn({
  status,
  tasks,
  onOpen,
  onCreate,
}: {
  status: TaskStatus;
  tasks: Task[];
  onOpen: (taskId: string) => void;
  onCreate: (status: TaskStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: { type: 'column', status },
  });

  return (
    <section
      className={`flex w-[min(100%,320px)] min-w-[280px] flex-1 flex-col rounded-xl ${
        isOver ? 'bg-indigo-50 ring-2 ring-indigo-200' : 'bg-slate-200/70'
      }`}
    >
      <header className="flex items-center justify-between px-3 py-3">
        <h2 className="text-sm font-bold text-slate-700">
          {STATUS_LABELS[status]}
          <span className="ml-2 rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold text-slate-500">
            {tasks.length}
          </span>
        </h2>
        <button
          type="button"
          className="rounded-md px-2 py-1 text-lg leading-none text-slate-500 hover:bg-white hover:text-slate-800"
          onClick={() => onCreate(status)}
          aria-label={`Create task in ${STATUS_LABELS[status]}`}
        >
          +
        </button>
      </header>
      <div ref={setNodeRef} className="flex min-h-[180px] flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
        <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onOpen={onOpen} />
          ))}
        </SortableContext>
        {tasks.length === 0 && (
          <p className="px-2 py-6 text-center text-xs text-slate-500">Drop tasks here</p>
        )}
      </div>
    </section>
  );
}
