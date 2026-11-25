import { useLocation } from 'react-router';
import { ProjectDetail } from '@/features/projects/ProjectDetail';
export function ProjectDetailPage() {
  const segment = useLocation().pathname.split('/').filter(Boolean)[2];
  return (
    <ProjectDetail
      tab={
        segment === 'tasks'
          ? 'projectTasks'
          : segment === 'teams'
            ? 'projectTeams'
            : segment === 'files'
              ? 'projectFiles'
              : 'overview'
      }
    />
  );
}
