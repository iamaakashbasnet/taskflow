import { ProjectDetailsPage } from '@/views/ProjectDetailsPage';

export default async function Page({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return <ProjectDetailsPage projectId={projectId} />;
}
