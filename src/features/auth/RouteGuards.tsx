import { useLocale } from '@/shared/locale';
import { Navigate, Outlet } from 'react-router';
import { Button, StateMessage } from '@/shared/ui';
import { useSession } from './session-context';

function SessionStatus() {
  const { t } = useLocale();
  const { status, retry, signOut } = useSession();
  return (
    <main>
      {status === 'checking' ? (
        <StateMessage kind="loading" title={t('checking')} />
      ) : (
        <StateMessage
          kind="error"
          title={t('verifyFailed')}
          description={t('checkConnection')}
          action={
            <>
              <Button onClick={retry}>{t('retry')}</Button>{' '}
              <Button
                variant="outline"
                onClick={() => {
                  void signOut();
                }}
              >
                {t('signAgain')}
              </Button>
            </>
          }
        />
      )}
    </main>
  );
}

export function RequireSession() {
  const { status } = useSession();
  if (status === 'guest') return <Navigate to="/sign-in" replace />;
  return status === 'authenticated' ? <Outlet /> : <SessionStatus />;
}

export function GuestOnly() {
  const { status } = useSession();
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return status === 'guest' ? <Outlet /> : <SessionStatus />;
}
