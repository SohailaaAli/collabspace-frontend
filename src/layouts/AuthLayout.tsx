import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/shared/ui/LanguageSwitcher';
import { Brand } from './Brand';
import styles from './layouts.module.css';

export function AuthLayout({
  children,
  variant = 'sign-in',
}: {
  children: ReactNode;
  variant?: 'sign-in' | 'sign-up';
}) {
  return (
    <div className={styles.auth} data-auth-variant={variant}>
      <header className={styles.authHeader}>
        <Brand />
        <LanguageSwitcher />
      </header>
      <main className={styles.authMain}>
        <div className={styles.authPanel}>{children}</div>
      </main>
    </div>
  );
}
