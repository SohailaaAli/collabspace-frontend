import { useState } from 'react';
import { useLocale } from '@/shared/locale';
import { Checkbox } from '@/shared/ui';
import { MarkReadButton } from '@/shared/ui/MarkReadButton';
import { ResourceFeedback } from '@/shared/ui/ResourceFeedback';
import {
  markNotificationsRead,
  notificationKey,
  useNotifications,
} from './api';
import styles from './notifications.module.css';

export function Notifications() {
  const { t } = useLocale();
  const [unread, setUnread] = useState(false);
  const query = useNotifications(unread);
  return (
    <div className={styles.feed}>
      <Checkbox
        label={t('unreadOnly')}
        checked={unread}
        onChange={(event) => setUnread(event.currentTarget.checked)}
      />
      <ResourceFeedback unavailable="notificationsUnavailable" query={query} />
      {query.isSuccess && query.data !== 'empty' && (
        <MarkReadButton
          action={markNotificationsRead}
          queryKey={notificationKey}
        />
      )}
    </div>
  );
}
