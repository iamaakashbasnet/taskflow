export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export class Task {
  constructor(
    readonly id: string,
    readonly projectId: string,
    readonly title: string,
    readonly description: string | null,
    readonly status: TaskStatus,
    readonly priority: TaskPriority,
    readonly dueDate: string | null,
    readonly assigneeId: string | null,
    readonly createdById: string,
    readonly createdAt: Date,
    readonly updatedAt: Date,
    readonly deletedAt: Date | null,
  ) {}
}
