import type { Actor } from '@/modules/user/domain/entities/User';

/** Only the task creator, project creator, or an admin can delete a task. */
export function canDeleteTask(
  actor: Actor,
  taskCreatedById: string,
  projectCreatedById: string,
): boolean {
  return (
    actor.role === 'ADMIN' || actor.id === taskCreatedById || actor.id === projectCreatedById
  );
}
