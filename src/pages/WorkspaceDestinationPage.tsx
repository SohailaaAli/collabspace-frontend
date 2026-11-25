import { useLocale } from '@/shared/locale';
import { Link, useLocation } from 'react-router';
import { workspaceItems } from '@/layouts/AuthenticatedLayout';
import { Card, StateMessage } from '@/shared/ui';

export function WorkspaceDestinationPage() {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const title =
    workspaceItems.find((item) => item.to === pathname)?.label ??
    (pathname === '/files'
      ? 'projectFiles'
      : pathname === '/teams'
        ? 'projectTeams'
        : 'workspace');
  return (
    <Card>
      <h1>{t(title)}</h1>
      <StateMessage
        kind="empty"
        title={t('areaPending')}
        description={t('dashboardAvailable')}
        action={<Link to="/">{t('backDashboard')}</Link>}
      />
    </Card>
  );
}
