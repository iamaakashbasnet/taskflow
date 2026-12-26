import { TaskFormPage } from '@/views/TaskFormPage';

export default async function Page({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  return <TaskFormPage taskId={taskId} />;
}
