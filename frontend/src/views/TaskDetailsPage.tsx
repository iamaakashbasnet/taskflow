'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Alert } from '@/components/Feedback';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { deleteTask, getTask } from '@/lib/taskflowApi';
import { formatDate } from '@/lib/validation';
import { useAuth } from '@/stores/authStore';
import type { TaskDetails } from '@/types';

export function TaskDetailsPage({ taskId }: { taskId: string }) {
  const { token, user } = useAuth();
  const router = useRouter();
  const [task, setTask] = useState<TaskDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    getTask(token, taskId)
      .then(setTask)
      .catch((caught: unknown) => {
        setError(caught instanceof ApiError ? caught.message : 'Unable to load the task.');
      })
      .finally(() => setLoading(false));
  }, [token, taskId]);

  if (loading) return <p className="text-slate-500">Loading task...</p>;
  if (error) return <Alert>{error}</Alert>;
  if (!task || !user) return null;

  const canDelete =
    user.role === 'ADMIN' || user.id === task.createdById || user.id === task.project.createdById;

  return (
    <div>
      <PageHeader
        title={task.title}
        subtitle={task.project.name}
        actions={
          <>
            <Link href={`/tasks/${task.id}/edit`}>
              <Button type="button" variant="secondary">
                Edit
              </Button>
            </Link>
            {canDelete && (
              <Button
                type="button"
                variant="danger"
                onClick={async () => {
                  if (!token) return;
                  await deleteTask(token, task.id);
                  router.push(`/projects/${task.projectId}`);
                }}
              >
                Delete
              </Button>
            )}
          </>
        }
      />
      <div className="grid gap-4 min-[761px]:grid-cols-[minmax(0,1fr)_280px]">
        <Card>
          <div className="mb-3 flex flex-wrap gap-2">
            <StatusBadge value={task.status} />
            <StatusBadge value={task.priority} />
          </div>
          <p className="whitespace-pre-wrap text-slate-700">{task.description || 'No description'}</p>
          <dl className="mt-4 grid gap-2 text-sm">
            <div>Assignee: {task.assignee?.name ?? 'Unassigned'}</div>
            <div>Due date: {task.dueDate ?? 'None'}</div>
            <div>
              Project:{' '}
              <Link className="text-indigo-600 hover:underline" href={`/projects/${task.projectId}`}>
                {task.project.name}
              </Link>
            </div>
          </dl>
        </Card>
        <Card>
          <h2 className="mb-3 font-bold">Activity</h2>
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
        </Card>
      </div>
    </div>
  );
}
