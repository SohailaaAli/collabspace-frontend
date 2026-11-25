import { Link, useLocation } from 'react-router';
import { workspaceItems } from '@/layouts/AuthenticatedLayout';
import { Card, StateMessage } from '@/shared/ui';

export function WorkspaceDestinationPage() {
  const { pathname } = useLocation();
  const title =
    workspaceItems.find((item) => item.to === pathname)?.label ??
    (pathname === '/files'
      ? 'Files'
      : pathname === '/teams'
        ? 'Teams'
        : 'Workspace');
  return (
    <Card>
      <h1>{title}</h1>
      <StateMessage
        kind="empty"
        title="This workspace area is pending"
        description="The dashboard is available in this phase."
        action={<Link to="/">Back to dashboard</Link>}
      />
    </Card>
  );
}
