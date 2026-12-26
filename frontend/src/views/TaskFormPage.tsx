'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@/components/Feedback';
import { FormField } from '@/components/FormField';
import { Button, Card, PageHeader, SelectField, TextAreaField } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { createTask, getProject, getTask, updateTask } from '@/lib/taskflowApi';
import { useAuth } from '@/stores/authStore';
import type { ProjectMember, TaskPriority, TaskStatus } from '@/types';

export function TaskFormPage({ projectId, taskId }: { projectId?: string; taskId?: string }) {
  const { token } = useAuth();
  const router = useRouter();
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [resolvedProjectId, setResolvedProjectId] = useState(projectId ?? '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('TODO');
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    const load = async () => {
      try {
        let currentProjectId = projectId ?? '';
        if (taskId) {
          const task = await getTask(token, taskId);
          currentProjectId = task.projectId;
          setTitle(task.title);
          setDescription(task.description ?? '');
          setStatus(task.status);
          setPriority(task.priority);
          setDueDate(task.dueDate ?? '');
          setAssigneeId(task.assigneeId ?? '');
        }
        const project = await getProject(token, currentProjectId);
        setResolvedProjectId(project.id);
        setMembers(project.members);
      } catch (caught) {
        setError(caught instanceof ApiError ? caught.message : 'Unable to load the task form.');
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [token, projectId, taskId]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    if (title.trim().length === 0) {
      setTitleError('Title is required');
      return;
    }
    setSubmitting(true);
    setError(null);
    const body = {
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      dueDate: dueDate || null,
      assigneeId: assigneeId || null,
    };
    try {
      const saved = taskId
        ? await updateTask(token, taskId, body)
        : await createTask(token, resolvedProjectId, body);
      router.push(`/tasks/${saved.id}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to save the task.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="text-slate-500">Loading...</p>;

  return (
    <div>
      <PageHeader title={taskId ? 'Edit task' : 'New task'} />
      <Card>
        {error && <Alert>{error}</Alert>}
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <FormField
            label="Title"
            id="task-title"
            value={title}
            error={titleError}
            onChange={(event) => {
              setTitle(event.target.value);
              setTitleError(null);
            }}
          />
          <TextAreaField
            label="Description"
            id="task-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <div className="grid gap-4 min-[761px]:grid-cols-2">
            <SelectField
              label="Status"
              id="task-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as TaskStatus)}
            >
              <option value="TODO">To do</option>
              <option value="IN_PROGRESS">In progress</option>
              <option value="COMPLETED">Completed</option>
            </SelectField>
            <SelectField
              label="Priority"
              id="task-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value as TaskPriority)}
            >
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </SelectField>
            <FormField
              label="Due date"
              id="task-due-date"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
            <SelectField
              label="Assignee"
              id="task-assignee"
              value={assigneeId}
              onChange={(event) => setAssigneeId(event.target.value)}
            >
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.name}
                </option>
              ))}
            </SelectField>
          </div>
          <div>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save task'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
