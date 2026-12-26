export type TaskActivityAction =
  | 'CREATED'
  | 'ASSIGNED'
  | 'UNASSIGNED'
  | 'STATUS_CHANGED'
  | 'PRIORITY_CHANGED'
  | 'DETAILS_UPDATED'
  | 'DELETED';

export interface TaskActivity {
  id: string;
  taskId: string;
  actorId: string;
  actorName: string;
  action: TaskActivityAction;
  fieldName: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: Date;
}

export interface NewTaskActivity {
  taskId: string;
  actorId: string;
  action: TaskActivityAction;
  fieldName?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
}
