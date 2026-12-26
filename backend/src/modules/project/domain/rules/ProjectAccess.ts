import type { Actor } from '@/modules/user/domain/entities/User';

/** Global admins and the project creator can edit, delete, and manage members. */
export function canManageProject(actor: Actor, createdById: string): boolean {
  return actor.role === 'ADMIN' || actor.id === createdById;
}

/** Global admins can see every project; members can see projects they belong to. */
export function canAccessProject(actor: Actor, isMember: boolean): boolean {
  return actor.role === 'ADMIN' || isMember;
}
