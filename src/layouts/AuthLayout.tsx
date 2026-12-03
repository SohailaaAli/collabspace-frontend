import brandLogo from '@/assets/brand-logo.svg';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/shared/ui/LanguageSwitcher';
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
        <span className={styles.brand}>
          <img src={brandLogo} alt="CollabSpace" width="150" height="32" />
        </span>
        <LanguageSwitcher />
      </header>
      <main className={styles.authMain}>
        <div className={styles.authPanel}>{children}</div>
      </main>
    </div>
  );
}
