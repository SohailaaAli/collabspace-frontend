import { useLocale } from '@/shared/locale';
import { Link } from 'react-router';
import notificationIcon from '@/assets/notification.svg';
import searchIcon from '@/assets/search.svg';
import { Avatar } from '@/shared/ui';
import { LanguageSwitcher } from '@/shared/ui/LanguageSwitcher';
import { Brand } from './Brand';
import styles from './layouts.module.css';

export const navigationLabels = [
  'Dashboard',
  'Projects',
  'Tasks',
  'Chats',
  'Meetings',
  'Reports',
] as const;

export type NavItem = {
  label: (typeof navigationLabels)[number] | 'userManagement';
  to: string;
};

export type NavbarProps = {
  brandTo: string;
  items: readonly NavItem[];
  active?: NavItem['label'];
  onNavigation?: () => void;
  onAccount?: () => void;
  identity?: { name: string; avatarSrc?: string; jobTitle?: string };
  onSearch?: () => void;
  onNotifications?: () => void;
  notificationCount?: number;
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
  notificationCount,
  profile,
}: NavbarProps) {
  const { t, locale } = useLocale();
  const badge = notificationCount
    ? new Intl.NumberFormat(locale).format(notificationCount)
    : undefined;
  return (
    <header className={styles.navbar} data-drawer={!!onNavigation || undefined}>
      <Brand to={brandTo} />
      <nav className={styles.navigation} aria-label={t('workspace')}>
        {items.map(({ label, to }) => (
          <Link
            key={label}
            to={to}
            aria-current={active === label ? 'page' : undefined}
          >
            {t(label)}
          </Link>
        ))}
      </nav>
      <div className={styles.actions}>
        {onNavigation && (
          <button
            type="button"
            className={styles.navigationToggle}
            aria-label={t('menu')}
            aria-haspopup="dialog"
            onClick={onNavigation}
          >
            <span aria-hidden="true" />
          </button>
        )}
        {onSearch && (
          <button
            type="button"
            className={styles.search}
            aria-label={t('search')}
            onClick={onSearch}
          >
            <span className={styles.searchIcon}>
              <img src={searchIcon} alt="" />
            </span>
            <span>{t('search')}</span>
          </button>
        )}
        {onNotifications && (
          <button
            type="button"
            className={styles.notifications}
            aria-label={t('notifications')}
            aria-description={
              badge ? t('messageUnread') + ': ' + badge : undefined
            }
            aria-haspopup="dialog"
            onClick={onNotifications}
          >
            <img src={notificationIcon} alt="" />
            {badge && (
              <span className={styles.notificationBadge} aria-hidden="true">
                {badge}
              </span>
            )}
          </button>
        )}
        <div className={styles.navLanguage}>
          <LanguageSwitcher />
        </div>
        {onAccount && (
          <button
            type="button"
            className={styles.profileButton}
            aria-haspopup="dialog"
            aria-label={t('account')}
            onClick={onAccount}
          >
            <span className={styles.profileLabel}>
              <bdi>{identity?.name ?? t('account')}</bdi>
              {identity?.jobTitle && (
                <small>
                  <bdi>{identity.jobTitle}</bdi>
                </small>
              )}
            </span>
            <Avatar
              name={identity?.name ?? t('account')}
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
