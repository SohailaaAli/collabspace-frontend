import { Navigate, Outlet } from 'react-router';
import { Button, StateMessage } from '@/shared/ui';
import { useSession } from './session-context';

function SessionStatus() {
  const { status, retry, signOut } = useSession();
  return (
    <main>
      {status === 'checking' ? (
        <StateMessage kind="loading" title="Checking your session" />
      ) : (
        <StateMessage
          kind="error"
          title="Unable to verify your session."
          description="Check your connection and try again."
          action={
            <>
              <Button onClick={retry}>Try again</Button>{' '}
              <Button
                variant="outline"
                onClick={() => {
                  void signOut();
                }}
              >
                Sign in again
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
