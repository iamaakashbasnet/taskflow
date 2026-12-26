import { TaskDetailsPage } from '@/views/TaskDetailsPage';

export default async function Page({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  return <TaskDetailsPage taskId={taskId} />;
}
