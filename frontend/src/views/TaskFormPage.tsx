'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Alert } from '@/components/Feedback';
import { ApiError } from '@/lib/api';
import { getTask } from '@/lib/taskflowApi';
import { useAuth } from '@/stores/authStore';

export function TaskFormPage({ projectId, taskId }: { projectId?: string; taskId?: string }) {
  const { token } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (projectId && !taskId) {
      router.replace(`/projects/${projectId}?create=TODO`);
      return;
    }
    if (!token || !taskId) return;
    getTask(token, taskId)
      .then((task) => {
        router.replace(`/projects/${task.projectId}?task=${task.id}`);
      })
      .catch((caught: unknown) => {
        setError(caught instanceof ApiError ? caught.message : 'Unable to load the task.');
      });
  }, [token, projectId, taskId, router]);

  if (error) return <Alert>{error}</Alert>;
  return <p className="text-slate-500">Opening task...</p>;
}
