export type NotificationType = 'TASK_ASSIGNED' | 'TASK_DUE';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  taskId: string | null;
  readAt: Date | null;
  createdAt: Date;
}
