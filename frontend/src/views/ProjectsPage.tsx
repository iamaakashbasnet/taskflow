'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { Alert } from '@/components/Feedback';
import { Button, Card, PageHeader } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { listProjects } from '@/lib/taskflowApi';
import { formatDate } from '@/lib/validation';
import { useAuth } from '@/stores/authStore';
import type { Project } from '@/types';

export function ProjectsPage() {
  const { token } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = (term = search) => {
    if (!token) return;
    setLoading(true);
    listProjects(token, { search: term })
      .then((result) => setProjects(result.items))
      .catch((caught: unknown) => {
        setError(caught instanceof ApiError ? caught.message : 'Unable to load projects.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load('');
    // Initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    load(search);
  };

  return (
    <div>
      <PageHeader
        title="Projects"
        subtitle="Create a project, then add members and tasks."
        actions={
          <Link href="/projects/new">
            <Button type="button">New project</Button>
          </Link>
        }
      />
      <form className="mb-4 flex gap-2" onSubmit={handleSearch}>
        <input
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5"
          placeholder="Search by name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>
      {error && <Alert>{error}</Alert>}
      {loading ? (
        <p className="text-slate-500">Loading projects...</p>
      ) : projects.length === 0 ? (
        <Card>
          <p className="text-slate-500">No projects found.</p>
        </Card>
      ) : (
        <div className="grid gap-3">
          {projects.map((project) => (
            <Card key={project.id}>
              <Link className="text-lg font-bold text-indigo-600 hover:underline" href={`/projects/${project.id}`}>
                {project.name}
              </Link>
              <p className="mt-1 text-sm text-slate-500">{project.description || 'No description'}</p>
              <p className="mt-2 text-xs text-slate-400">Updated {formatDate(project.updatedAt)}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
