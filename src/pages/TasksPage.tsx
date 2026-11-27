import { useSearchParams } from 'react-router';
import { Tasks } from '@/features/tasks/Tasks';
import { resourceId } from '@/shared/api/resource';

export function TasksPage() {
  const [params] = useSearchParams();
  const task = resourceId.safeParse(params.get('task'));
  return <Tasks key={task.data ?? 'tasks'} initialTask={task.data} />;
}
