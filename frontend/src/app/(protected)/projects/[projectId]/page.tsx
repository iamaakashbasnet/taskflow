import { Suspense } from 'react';
import { ProjectDetailsPage } from '@/views/ProjectDetailsPage';

export default async function Page({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return (
    <Suspense fallback={<p className="text-slate-500">Loading project...</p>}>
      <ProjectDetailsPage projectId={projectId} />
    </Suspense>
  );
}
