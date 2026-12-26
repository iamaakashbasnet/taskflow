'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Alert } from '@/components/Feedback';
import { ApiError } from '@/lib/api';
import { getTask } from '@/lib/taskflowApi';
import { useAuth } from '@/stores/authStore';

export function TaskDetailsPage({ taskId }: { taskId: string }) {
  const { token } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    getTask(token, taskId)
      .then((task) => {
        router.replace(`/projects/${task.projectId}?task=${task.id}`);
      })
      .catch((caught: unknown) => {
        setError(caught instanceof ApiError ? caught.message : 'Unable to load the task.');
      });
  }, [token, taskId, router]);

  if (error) return <Alert>{error}</Alert>;
  return <p className="text-slate-500">Opening task...</p>;
}
