import type { ReactNode } from 'react';
import styles from './layouts.module.css';

export function AuthLayout({
  children,
  languageControl,
  variant = 'sign-in',
}: {
  children: ReactNode;
  languageControl?: ReactNode;
  variant?: 'sign-in' | 'sign-up';
}) {
  return (
    <div className={styles.auth} data-auth-variant={variant}>
      <header className={styles.authHeader}>
        <span className={styles.brand}>Collabspace</span>
        {languageControl}
      </header>
      <main className={styles.authMain}>
        <div className={styles.authPanel}>{children}</div>
      </main>
    </div>
  );
}
