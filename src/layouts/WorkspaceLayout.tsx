import type { ReactNode } from 'react';
import { Navbar } from './Navbar';
import type { NavbarProps } from './Navbar';
import styles from './layouts.module.css';

export function WorkspaceLayout({
  children,
  navbar,
}: {
  children: ReactNode;
  navbar: NavbarProps;
}) {
  return (
    <div className={styles.workspace}>
      <a className={styles.skip} href="#workspace-main">
        Skip to content
      </a>
      <Navbar {...navbar} />
      <main id="workspace-main" tabIndex={-1} className={styles.workspaceMain}>
        {children}
      </main>
    </div>
  );
}
