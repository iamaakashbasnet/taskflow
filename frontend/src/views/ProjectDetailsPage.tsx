'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@/components/Feedback';
import { Button, Card, PageHeader, SelectField, StatusBadge } from '@/components/ui';
import { ApiError } from '@/lib/api';
import {
  addProjectMember,
  deleteProject,
  getProject,
  listProjectTasks,
  removeProjectMember,
} from '@/lib/taskflowApi';
import { useAuth } from '@/stores/authStore';
import type { ProjectDetails, Task, TaskPriority, TaskStatus } from '@/types';

export function ProjectDetailsPage({ projectId }: { projectId: string }) {
  const { token, user } = useAuth();
  const router = useRouter();
  const [project, setProject] = useState<ProjectDetails | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [status, setStatus] = useState<TaskStatus | ''>('');
  const [priority, setPriority] = useState<TaskPriority | ''>('');
  const [assigneeId, setAssigneeId] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const canManage = Boolean(
    user && project && (user.role === 'ADMIN' || user.id === project.createdById),
  );

  const load = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [details, taskResult] = await Promise.all([
        getProject(token, projectId),
        listProjectTasks(token, projectId, { status, priority, assigneeId }),
      ]);
      setProject(details);
      setTasks(taskResult.items);
      setError(null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load the project.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // Reload when filters change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, projectId, status, priority, assigneeId]);

  const handleAddMember = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    try {
      await addProjectMember(token, projectId, memberEmail.trim());
      setMemberEmail('');
      await load();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to add the member.');
    }
  };

  if (loading) return <p className="text-slate-500">Loading project...</p>;
  if (error && !project) return <Alert>{error}</Alert>;
  if (!project) return null;

  return (
    <div>
      <PageHeader
        title={project.name}
        subtitle={project.description || 'No description'}
        actions={
          <>
            <Link href={`/projects/${project.id}/tasks/new`}>
              <Button type="button">New task</Button>
            </Link>
            {canManage && (
              <>
                <Link href={`/projects/${project.id}/edit`}>
                  <Button type="button" variant="secondary">
                    Edit
                  </Button>
                </Link>
                <Button
                  type="button"
                  variant="danger"
                  onClick={async () => {
                    if (!token) return;
                    await deleteProject(token, project.id);
                    router.push('/projects');
                  }}
                >
                  Delete
                </Button>
              </>
            )}
          </>
        }
      />
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 min-[761px]:grid-cols-[minmax(0,1fr)_280px]">
        <Card>
          <div className="mb-4 grid gap-3 min-[761px]:grid-cols-3">
            <SelectField
              label="Status"
              id="filter-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as TaskStatus | '')}
            >
              <option value="">All</option>
              <option value="TODO">To do</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="COMPLETED">Completed</option>
            </SelectField>
            <SelectField
              label="Priority"
              id="filter-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value as TaskPriority | '')}
            >
              <option value="">All</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </SelectField>
            <SelectField
              label="Assignee"
              id="filter-assignee"
              value={assigneeId}
              onChange={(event) => setAssigneeId(event.target.value)}
            >
              <option value="">All</option>
              {project.members.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.name}
                </option>
              ))}
            </SelectField>
          </div>
          {tasks.length === 0 ? (
            <p className="text-sm text-slate-500">No tasks match these filters.</p>
          ) : (
            <ul className="grid gap-3">
              {tasks.map((task) => (
                <li key={task.id} className="rounded-lg border border-slate-100 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <Link className="font-semibold text-indigo-600 hover:underline" href={`/tasks/${task.id}`}>
                      {task.title}
                    </Link>
                    <StatusBadge value={task.status} />
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    {task.assignee?.name ?? 'Unassigned'} · {task.priority}
                    {task.dueDate ? ` · due ${task.dueDate}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 font-bold">Members</h2>
          <ul className="mb-4 grid gap-2">
            {project.members.map((member) => (
              <li key={member.userId} className="flex items-center justify-between gap-2 text-sm">
                <span>
                  {member.name}
                  <span className="block text-xs text-slate-500">{member.email}</span>
                </span>
                {canManage && member.userId !== project.createdById && (
                  <button
                    type="button"
                    className="text-xs font-semibold text-red-600"
                    onClick={async () => {
                      if (!token) return;
                      await removeProjectMember(token, project.id, member.userId);
                      await load();
                    }}
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
          {canManage && (
            <form className="grid gap-2" onSubmit={handleAddMember}>
              <input
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                type="email"
                placeholder="member@example.com"
                value={memberEmail}
                onChange={(event) => setMemberEmail(event.target.value)}
                required
              />
              <Button type="submit" variant="secondary">
                Add member
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
