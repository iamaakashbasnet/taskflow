import { ProjectFormPage } from '@/views/ProjectFormPage';

export default async function Page({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return <ProjectFormPage projectId={projectId} />;
}
