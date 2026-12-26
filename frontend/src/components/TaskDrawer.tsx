'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@/components/Feedback';
import { FormField } from '@/components/FormField';
import { SideDrawer } from '@/components/SideDrawer';
import { Button, SelectField, StatusBadge, TextAreaField } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { createTask, deleteTask, getTask, updateTask } from '@/lib/taskflowApi';
import { PRIORITY_LABELS, STATUS_LABELS, taskKey } from '@/lib/taskLabels';
import { formatDate } from '@/lib/validation';
import type { ProjectMember, TaskDetails, TaskPriority, TaskStatus, User } from '@/types';

interface TaskDraft {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  assigneeId: string;
}

const emptyDraft = (status: TaskStatus): TaskDraft => ({
  title: '',
  description: '',
  status,
  priority: 'MEDIUM',
  dueDate: '',
  assigneeId: '',
});

export function TaskDrawer({
  token,
  user,
  projectId,
  members,
  taskId,
  createStatus,
  onClose,
  onCreated,
  onChanged,
  onDeleted,
}: {
  token: string;
  user: User;
  projectId: string;
  members: ProjectMember[];
  taskId?: string | null;
  createStatus?: TaskStatus | null;
  onClose: () => void;
  onCreated: (task: TaskDetails) => void;
  onChanged: (task: TaskDetails) => void;
  onDeleted: (taskId: string) => void;
}) {
  const isCreate = Boolean(createStatus) && !taskId;
  const [task, setTask] = useState<TaskDetails | null>(null);
  const [draft, setDraft] = useState<TaskDraft>(emptyDraft(createStatus ?? 'TODO'));
  const [titleError, setTitleError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!isCreate);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isCreate) {
      setTask(null);
      setDraft(emptyDraft(createStatus ?? 'TODO'));
      setError(null);
      setTitleError(null);
      setLoading(false);
      return;
    }
    if (!taskId) return;

    let cancelled = false;
    setLoading(true);
    getTask(token, taskId)
      .then((details) => {
        if (cancelled) return;
        setTask(details);
        setDraft({
          title: details.title,
          description: details.description ?? '',
          status: details.status,
          priority: details.priority,
          dueDate: details.dueDate ?? '',
          assigneeId: details.assigneeId ?? '',
        });
        setError(null);
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        setError(caught instanceof ApiError ? caught.message : 'Unable to load the task.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, taskId, createStatus, isCreate]);

  const canDelete = Boolean(
    task && (user.role === 'ADMIN' || user.id === task.createdById || user.id === task.project.createdById),
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (draft.title.trim().length === 0) {
      setTitleError('Title is required');
      return;
    }

    setSaving(true);
    setError(null);
    const body = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      status: draft.status,
      priority: draft.priority,
      dueDate: draft.dueDate || null,
      assigneeId: draft.assigneeId || null,
    };

    try {
      if (isCreate) {
        const created = await createTask(token, projectId, body);
        onCreated(created);
      } else if (taskId) {
        await updateTask(token, taskId, body);
        const details = await getTask(token, taskId);
        setTask(details);
        onChanged(details);
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to save the task.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!taskId || !window.confirm('Delete this task?')) return;
    setSaving(true);
    try {
      await deleteTask(token, taskId);
      onDeleted(taskId);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to delete the task.');
      setSaving(false);
    }
  };

  return (
    <SideDrawer
      title={isCreate ? 'New task' : task ? task.title : 'Task'}
      subtitle={isCreate ? 'Create a task on this board' : task ? `${taskKey(task.id)} · ${task.project.name}` : undefined}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-2">
          {canDelete ? (
            <Button type="button" variant="danger" onClick={() => void handleDelete()} disabled={saving}>
              Delete
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" form="task-drawer-form" disabled={saving || loading}>
            {saving ? 'Saving...' : isCreate ? 'Create task' : 'Save changes'}
          </Button>
        </div>
      }
    >
      {loading ? (
        <p className="text-sm text-slate-500">Loading task...</p>
      ) : (
        <>
          {error && <Alert>{error}</Alert>}
          {!isCreate && task && (
            <div className="mb-4 flex flex-wrap gap-2">
              <StatusBadge value={task.status} />
              <StatusBadge value={task.priority} />
            </div>
          )}
          <form id="task-drawer-form" className="grid gap-4" onSubmit={handleSubmit}>
            <FormField
              label="Title"
              id="drawer-task-title"
              value={draft.title}
              error={titleError}
              onChange={(event) => {
                setDraft((current) => ({ ...current, title: event.target.value }));
                setTitleError(null);
              }}
            />
            <TextAreaField
              label="Description"
              id="drawer-task-description"
              value={draft.description}
              onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
            />
            <div className="grid gap-4 min-[520px]:grid-cols-2">
              <SelectField
                label="Status"
                id="drawer-task-status"
                value={draft.status}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, status: event.target.value as TaskStatus }))
                }
              >
                <option value="TODO">{STATUS_LABELS.TODO}</option>
                <option value="IN_PROGRESS">{STATUS_LABELS.IN_PROGRESS}</option>
                <option value="COMPLETED">{STATUS_LABELS.COMPLETED}</option>
              </SelectField>
              <SelectField
                label="Priority"
                id="drawer-task-priority"
                value={draft.priority}
                onChange={(event) =>
                  setDraft((current) => ({ ...current, priority: event.target.value as TaskPriority }))
                }
              >
                <option value="LOW">{PRIORITY_LABELS.LOW}</option>
                <option value="MEDIUM">{PRIORITY_LABELS.MEDIUM}</option>
                <option value="HIGH">{PRIORITY_LABELS.HIGH}</option>
              </SelectField>
              <FormField
                label="Due date"
                id="drawer-task-due-date"
                type="date"
                value={draft.dueDate}
                onChange={(event) => setDraft((current) => ({ ...current, dueDate: event.target.value }))}
              />
              <SelectField
                label="Assignee"
                id="drawer-task-assignee"
                value={draft.assigneeId}
                onChange={(event) => setDraft((current) => ({ ...current, assigneeId: event.target.value }))}
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member.userId} value={member.userId}>
                    {member.name}
                  </option>
                ))}
              </SelectField>
            </div>
          </form>
          {!isCreate && task && (
            <section className="mt-6 border-t border-slate-100 pt-4">
              <h3 className="mb-3 text-sm font-bold text-slate-900">Activity</h3>
              {task.activities.length === 0 ? (
                <p className="text-sm text-slate-500">No activity yet.</p>
              ) : (
                <ul className="grid gap-3 text-sm">
                  {task.activities.map((activity) => (
                    <li key={activity.id}>
                      <p className="font-medium">{activity.actorName}</p>
                      <p className="text-slate-600">
                        {activity.action.replaceAll('_', ' ').toLowerCase()}
                        {activity.fieldName ? ` · ${activity.fieldName}` : ''}
                      </p>
                      {(activity.oldValue || activity.newValue) && (
                        <p className="text-xs text-slate-500">
                          {activity.oldValue ?? '—'} → {activity.newValue ?? '—'}
                        </p>
                      )}
                      <p className="text-xs text-slate-400">{formatDate(activity.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </SideDrawer>
  );
}
