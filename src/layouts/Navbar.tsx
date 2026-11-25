import { Link } from 'react-router';
import notificationIcon from '@/assets/notification.svg';
import searchIcon from '@/assets/search.svg';
import { Avatar } from '@/shared/ui';
import styles from './layouts.module.css';

export const navigationLabels = [
  'Dashboard',
  'Projects',
  'Tasks',
  'Chats',
  'Meetings',
  'Reports',
] as const;

export type NavItem = { label: (typeof navigationLabels)[number]; to: string };

export type NavbarProps = {
  brandTo: string;
  items: readonly NavItem[];
  active?: NavItem['label'];
  onNavigation?: () => void;
  onAccount?: () => void;
  identity?: { name: string; avatarSrc?: string };
  onSearch?: () => void;
  onNotifications?: () => void;
  profile?: { name: string; subtitle?: string; avatarSrc?: string; to: string };
};

export function Navbar({
  brandTo,
  items,
  active,
  onNavigation,
  onAccount,
  identity,
  onSearch,
  onNotifications,
  profile,
}: NavbarProps) {
  return (
    <header className={styles.navbar} data-drawer={!!onNavigation || undefined}>
      <Link className={styles.brand} to={brandTo}>
        Collabspace
      </Link>
      <nav className={styles.navigation} aria-label="Workspace">
        {items.map(({ label, to }) => (
          <Link
            key={label}
            to={to}
            aria-current={active === label ? 'page' : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className={styles.actions}>
        {onNavigation && (
          <button
            type="button"
            className={styles.navigationToggle}
            aria-haspopup="dialog"
            onClick={onNavigation}
          >
            Menu
          </button>
        )}
        {onSearch && (
          <button
            type="button"
            className={styles.search}
            aria-label="Search"
            onClick={onSearch}
          >
            <span className={styles.searchIcon}>
              <img src={searchIcon} alt="" />
            </span>
            <span>Search</span>
          </button>
        )}
        {onNotifications && (
          <button
            type="button"
            className={styles.notifications}
            aria-label="Notifications"
            onClick={onNotifications}
          >
            <img src={notificationIcon} alt="" />
          </button>
        )}
        {onAccount && (
          <button
            type="button"
            className={styles.profileButton}
            aria-haspopup="dialog"
            aria-label="Account"
            onClick={onAccount}
          >
            <span className={styles.profileLabel}>
              {identity?.name ?? 'Account'}
            </span>
            <Avatar
              name={identity?.name ?? 'Account'}
              src={identity?.avatarSrc}
              decorative
            />
          </button>
        )}
        {!onAccount && profile && (
          <Link className={styles.profile} to={profile.to}>
            <span className={styles.profileLabel}>
              {profile.name}
              {profile.subtitle && <small>{profile.subtitle}</small>}
            </span>
            <Avatar name={profile.name} src={profile.avatarSrc} decorative />
          </Link>
        )}
      </div>
    </header>
  );
}
