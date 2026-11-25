import { useSession } from '@/features/auth/session-context';
import { Button } from '@/shared/ui';
import styles from './HomePage.module.css';

export function HomePage() {
  const { signOut } = useSession();
  return (
    <div className={styles.heading}>
      <h1>CollabSpace</h1>
      <Button
        variant="outline"
        onClick={() => {
          void signOut();
        }}
      >
        Sign out
      </Button>
    </div>
  );
}
