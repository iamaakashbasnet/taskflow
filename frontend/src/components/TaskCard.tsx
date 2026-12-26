'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { PriorityMark } from '@/components/ui';
import { formatDueDate, isOverdue, taskKey } from '@/lib/taskLabels';
import { getInitials } from '@/lib/validation';
import type { Task } from '@/types';

export function TaskCard({
  task,
  onOpen,
  overlay = false,
}: {
  task: Task;
  onOpen?: (taskId: string) => void;
  overlay?: boolean;
}) {
  if (overlay) {
    return <TaskCardView task={task} overlay />;
  }
  return <SortableTaskCard task={task} onOpen={onOpen} />;
}

function SortableTaskCard({ task, onOpen }: { task: Task; onOpen?: (taskId: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', status: task.status },
  });

  return (
    <TaskCardView
      task={task}
      setNodeRef={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      isDragging={isDragging}
      onOpen={onOpen}
      dragProps={{ ...attributes, ...listeners }}
    />
  );
}

function TaskCardView({
  task,
  overlay = false,
  isDragging = false,
  setNodeRef,
  style,
  onOpen,
  dragProps,
}: {
  task: Task;
  overlay?: boolean;
  isDragging?: boolean;
  setNodeRef?: (node: HTMLElement | null) => void;
  style?: { transform?: string; transition?: string };
  onOpen?: (taskId: string) => void;
  dragProps?: Record<string, unknown>;
}) {
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border border-slate-200 bg-white p-3 shadow-[0_1px_1px_rgba(15,23,42,0.04)] ${
        isDragging ? 'opacity-40' : 'hover:border-indigo-200 hover:shadow-sm'
      } ${overlay ? 'rotate-1 shadow-lg' : 'cursor-grab touch-none active:cursor-grabbing'}`}
      onClick={() => {
        if (!overlay && !isDragging) onOpen?.(task.id);
      }}
      {...dragProps}
    >
      <p className="text-[0.92rem] font-semibold leading-snug text-slate-900">{task.title}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500">
          <PriorityMark value={task.priority} />
          <span className="font-medium tracking-wide">{taskKey(task.id)}</span>
          {task.dueDate && (
            <span className={overdue ? 'font-semibold text-red-600' : ''}>{formatDueDate(task.dueDate)}</span>
          )}
        </div>
        <span
          className="inline-flex h-6 w-6 flex-none items-center justify-center rounded-full bg-indigo-100 text-[0.65rem] font-bold text-indigo-700"
          title={task.assignee?.name ?? 'Unassigned'}
        >
          {task.assignee ? getInitials(task.assignee.name) : '–'}
        </span>
      </div>
    </article>
  );
}
