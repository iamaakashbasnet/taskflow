'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from '@/components/Feedback';
import { KanbanBoard } from '@/components/KanbanBoard';
import { MembersDrawer } from '@/components/MembersDrawer';
import { TaskDrawer } from '@/components/TaskDrawer';
import { Button, PageHeader, SelectField } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { deleteProject, getProject, listAllProjectTasks, updateTask } from '@/lib/taskflowApi';
import { isTaskStatus } from '@/lib/taskLabels';
import { getInitials } from '@/lib/validation';
import { useAuth } from '@/stores/authStore';
import type { ProjectDetails, Task, TaskDetails, TaskPriority, TaskStatus } from '@/types';

export function ProjectDetailsPage({ projectId }: { projectId: string }) {
  const { token, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [project, setProject] = useState<ProjectDetails | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [priority, setPriority] = useState<TaskPriority | ''>('');
  const [assigneeId, setAssigneeId] = useState('');
  const [query, setQuery] = useState('');
  const [membersOpen, setMembersOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const selectedTaskId = searchParams.get('task');
  const createParam = searchParams.get('create');
  const createStatus: TaskStatus | null = createParam
    ? isTaskStatus(createParam)
      ? createParam
      : 'TODO'
    : null;

  const canManage = Boolean(
    user && project && (user.role === 'ADMIN' || user.id === project.createdById),
  );

  const boardPath = `/projects/${projectId}`;

  const openTask = useCallback(
    (taskId: string) => {
      router.replace(`${boardPath}?task=${taskId}`, { scroll: false });
    },
    [boardPath, router],
  );

  const openCreate = useCallback(
    (status: TaskStatus = 'TODO') => {
      router.replace(`${boardPath}?create=${status}`, { scroll: false });
    },
    [boardPath, router],
  );

  const closeDrawer = useCallback(() => {
    router.replace(boardPath, { scroll: false });
  }, [boardPath, router]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [details, items] = await Promise.all([
        getProject(token, projectId),
        listAllProjectTasks(token, projectId, { priority, assigneeId }),
      ]);
      setProject(details);
      setTasks(items);
      setError(null);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to load the project.');
    } finally {
      setLoading(false);
    }
  }, [token, projectId, priority, assigneeId]);

  const refreshTasks = useCallback(async () => {
    if (!token) return;
    const items = await listAllProjectTasks(token, projectId, { priority, assigneeId });
    setTasks(items);
  }, [token, projectId, priority, assigneeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleTasks = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return tasks;
    return tasks.filter(
      (task) =>
        task.title.toLowerCase().includes(term) ||
        (task.assignee?.name.toLowerCase().includes(term) ?? false),
    );
  }, [tasks, query]);

  const mergeTask = (updated: TaskDetails | Task) => {
    setTasks((current) => {
      const next = current.some((task) => task.id === updated.id)
        ? current.map((task) => (task.id === updated.id ? { ...task, ...updated } : task))
        : [updated, ...current];
      return next;
    });
  };

  const handleMove = async (taskId: string, status: TaskStatus) => {
    if (!token) return;
    const previous = tasks.find((task) => task.id === taskId);
    if (!previous) return;
    setTasks((current) => current.map((task) => (task.id === taskId ? { ...task, status } : task)));
    try {
      const updated = await updateTask(token, taskId, { status });
      mergeTask(updated);
      await refreshTasks();
      setError(null);
    } catch (caught) {
      setTasks((current) => current.map((task) => (task.id === taskId ? previous : task)));
      setError(caught instanceof ApiError ? caught.message : 'Unable to move the task.');
    }
  };

  if (loading && !project) return <p className="text-slate-500">Loading project...</p>;
  if (error && !project) return <Alert>{error}</Alert>;
  if (!project || !user || !token) return null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader
        title={project.name}
        subtitle={project.description || 'Drag tasks between columns, or open a card to edit it.'}
        actions={
          <>
            <div className="flex items-center -space-x-2">
              {project.members.slice(0, 4).map((member) => (
                <span
                  key={member.userId}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-indigo-100 text-[0.65rem] font-bold text-indigo-700"
                  title={member.name}
                >
                  {getInitials(member.name)}
                </span>
              ))}
            </div>
            <Button type="button" variant="secondary" onClick={() => setMembersOpen(true)}>
              Members
            </Button>
            <Button type="button" onClick={() => openCreate('TODO')}>
              New task
            </Button>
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
      <div className="mb-4 grid gap-3 min-[761px]:grid-cols-[minmax(0,1fr)_180px_200px]">
        <label className="flex flex-col gap-1.5">
          <span className="text-[0.87rem] font-semibold text-slate-900">Search</span>
          <input
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-indigo-600 focus:ring-[3px] focus:ring-indigo-600/15"
            placeholder="Search tasks"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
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
      <KanbanBoard tasks={visibleTasks} onOpen={openTask} onCreate={openCreate} onMove={handleMove} />
      {membersOpen && (
        <MembersDrawer
          project={project}
          token={token}
          canManage={canManage}
          onClose={() => setMembersOpen(false)}
          onChanged={load}
        />
      )}
      {(selectedTaskId || createStatus) && (
        <TaskDrawer
          token={token}
          user={user}
          projectId={project.id}
          members={project.members}
          taskId={selectedTaskId}
          createStatus={createStatus}
          onClose={closeDrawer}
          onCreated={(created) => {
            mergeTask(created);
            void refreshTasks();
            openTask(created.id);
          }}
          onChanged={(updated) => {
            mergeTask(updated);
            void refreshTasks();
          }}
          onDeleted={(taskId) => {
            setTasks((current) => current.filter((task) => task.id !== taskId));
            closeDrawer();
          }}
        />
      )}
    </div>
  );
}
