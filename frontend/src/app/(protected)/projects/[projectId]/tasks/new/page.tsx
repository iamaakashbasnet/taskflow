import { TaskFormPage } from '@/views/TaskFormPage';

export default async function Page({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return <TaskFormPage projectId={projectId} />;
}
