import type { OutboxEventInput } from '@/modules/task/domain/repositories/TaskRepository';

export function assignmentEvent(input: {
  taskId?: string;
  projectId: string;
  assigneeId: string;
  actorId: string;
  taskTitle: string;
}): OutboxEventInput {
  return {
    eventType: 'task.assigned',
    payload: {
      projectId: input.projectId,
      assigneeId: input.assigneeId,
      actorId: input.actorId,
      taskTitle: input.taskTitle,
      ...(input.taskId ? { taskId: input.taskId } : {}),
    },
  };
}
