import { useState } from 'react';
import { Link } from 'react-router';
import notificationIcon from '@/assets/notification.svg';
import { useLocale } from '@/shared/locale';
import { Button, Checkbox } from '@/shared/ui';
import { MarkReadButton } from '@/shared/ui/MarkReadButton';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import { ResourceMutation } from '@/shared/ui/ResourceMutation';
import {
  deleteNotification,
  markNotificationRead,
  markNotificationsRead,
  notificationDestination,
  notificationKey,
  useNotifications,
} from './api';
import styles from './notifications.module.css';

export function Notifications({
  onNavigate,
}: { onNavigate?: () => void } = {}) {
  const { t, locale } = useLocale();
  const [unread, setUnread] = useState(false);
  const [page, setPage] = useState(1);
  const query = useNotifications(unread, page);
  const list =
    !query.isError && typeof query.data === 'object' ? query.data : undefined;
  const clock = new Intl.DateTimeFormat(locale, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  return (
    <div className={styles.feed}>
      <div className={styles.toolbar}>
        <Checkbox
          label={t('unreadOnly')}
          checked={unread}
          onChange={(event) => {
            setUnread(event.currentTarget.checked);
            setPage(1);
          }}
        />
        {!!list?.meta.unread_count && (
          <MarkReadButton
            action={markNotificationsRead}
            queryKey={notificationKey}
          />
        )}
      </div>
      {list?.data.length ? (
        <ul
          className={styles.rows}
          aria-label={t('notifications')}
          tabIndex={0}
        >
          {list.data.map((item) => {
            const to = notificationDestination(item);
            return (
              <li key={item.id} data-unread={!item.is_read || undefined}>
                <img className={styles.icon} src={notificationIcon} alt="" />
                <div className={styles.content}>
                  <div className={styles.heading}>
                    {to ? (
                      <Link to={to} onClick={onNavigate}>
                        <bdi>{item.title}</bdi>
                      </Link>
                    ) : (
                      <strong dir="auto">{item.title}</strong>
                    )}
                    <time dateTime={item.created_at}>
                      {clock.format(new Date(item.created_at))}
                    </time>
                  </div>
                  <p dir="auto">{item.message}</p>
                  <div className={styles.actions}>
                    {item.is_read ? (
                      <small>{t('messageRead')}</small>
                    ) : (
                      <MarkReadButton
                        single
                        action={() => markNotificationRead(item.id)}
                        queryKey={notificationKey}
                      />
                    )}
                    <ResourceMutation
                      title={t('messageDelete')}
                      fields={<bdi>{item.title}</bdi>}
                      destructive
                      invalidate={[notificationKey]}
                      action={() => deleteNotification(item.id)}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <ResourceFeedback
          unavailable="notificationsUnavailable"
          query={{
            ...query,
            data: list
              ? 'empty'
              : typeof query.data === 'string'
                ? query.data
                : undefined,
          }}
        />
      )}
      {(page > 1 || (list?.meta.last_page ?? 1) > 1) && (
        <div className={styles.toolbar}>
          <Button
            variant="outline"
            disabled={query.isFetching || page <= 1}
            onClick={() => setPage(page - 1)}
          >
            {t('previous')}
          </Button>
          <Button
            variant="outline"
            disabled={query.isFetching || page >= (list?.meta.last_page ?? 1)}
            onClick={() => setPage(page + 1)}
          >
            {t('next')}
          </Button>
        </div>
      )}
    </div>
  );
}
