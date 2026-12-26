'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Alert } from '@/components/Feedback';
import { Card, PageHeader, StatusBadge } from '@/components/ui';
import { ApiError } from '@/lib/api';
import { getDashboard } from '@/lib/taskflowApi';
import { formatDate } from '@/lib/validation';
import { useAuth } from '@/stores/authStore';
import type { Dashboard } from '@/types';

export function DashboardPage() {
  const { token } = useAuth();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    getDashboard(token)
      .then(setDashboard)
      .catch((caught: unknown) => {
        setError(caught instanceof ApiError ? caught.message : 'Unable to load the dashboard.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <p className="text-slate-500">Loading dashboard...</p>;
  if (error) return <Alert>{error}</Alert>;
  if (!dashboard) return null;

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Project overview, task statistics, and recent work." />
      <div className="mb-6 grid grid-cols-2 gap-3 min-[761px]:grid-cols-4">
        <Stat label="Projects" value={dashboard.projectCount} />
        <Stat label="Tasks" value={dashboard.taskCount} />
        <Stat label="Assigned to me" value={dashboard.assignedToMe} />
        <Stat label="Overdue" value={dashboard.overdue} />
      </div>
      <div className="mb-6 grid gap-3 min-[761px]:grid-cols-3">
        <Stat label="To do" value={dashboard.tasksByStatus.TODO} />
        <Stat label="In progress" value={dashboard.tasksByStatus.IN_PROGRESS} />
        <Stat label="Completed" value={dashboard.tasksByStatus.COMPLETED} />
      </div>
      <div className="grid gap-4 min-[761px]:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-bold">Recent projects</h2>
          {dashboard.recentProjects.length === 0 ? (
            <p className="text-sm text-slate-500">No projects yet.</p>
          ) : (
            <ul className="grid gap-2">
              {dashboard.recentProjects.map((project) => (
                <li key={project.id}>
                  <Link className="font-medium text-indigo-600 hover:underline" href={`/projects/${project.id}`}>
                    {project.name}
                  </Link>
                  <p className="text-xs text-slate-500">Updated {formatDate(project.updatedAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="mb-3 font-bold">Recently updated tasks</h2>
          {dashboard.recentlyUpdatedTasks.length === 0 ? (
            <p className="text-sm text-slate-500">No tasks yet.</p>
          ) : (
            <ul className="grid gap-3">
              {dashboard.recentlyUpdatedTasks.map((task) => (
                <li key={task.id} className="flex items-start justify-between gap-3">
                  <div>
                    <Link
                      className="font-medium text-indigo-600 hover:underline"
                      href={`/projects/${task.projectId}?task=${task.id}`}
                    >
                      {task.title}
                    </Link>
                    <p className="text-xs text-slate-500">{task.projectName}</p>
                  </div>
                  <StatusBadge value={task.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </Card>
  );
}
