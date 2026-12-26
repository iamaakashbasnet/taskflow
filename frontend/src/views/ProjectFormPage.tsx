'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@/components/Feedback';
import { FormField } from '@/components/FormField';
import { Button, Card, PageHeader, TextAreaField } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { createProject, getProject, updateProject } from '@/lib/taskflowApi';
import { useAuth } from '@/stores/authStore';

export function ProjectFormPage({ projectId }: { projectId?: string }) {
  const { token } = useAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(projectId));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token || !projectId) return;
    getProject(token, projectId)
      .then((project) => {
        setName(project.name);
        setDescription(project.description ?? '');
      })
      .catch((caught: unknown) => {
        setError(caught instanceof ApiError ? caught.message : 'Unable to load the project.');
      })
      .finally(() => setLoading(false));
  }, [token, projectId]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    if (name.trim().length === 0) {
      setNameError('Name is required');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (projectId) {
        await updateProject(token, projectId, { name: name.trim(), description: description.trim() });
        router.push(`/projects/${projectId}`);
      } else {
        const created = await createProject(token, {
          name: name.trim(),
          description: description.trim() || undefined,
        });
        router.push(`/projects/${created.id}`);
      }
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Unable to save the project.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="text-slate-500">Loading project...</p>;

  return (
    <div>
      <PageHeader title={projectId ? 'Edit project' : 'New project'} />
      <Card>
        {error && <Alert>{error}</Alert>}
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <FormField
            label="Name"
            id="project-name"
            value={name}
            error={nameError}
            onChange={(event) => {
              setName(event.target.value);
              setNameError(null);
            }}
          />
          <TextAreaField
            label="Description"
            id="project-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <div>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save project'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
