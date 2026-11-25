import { forbidden, recoverable } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Button } from './controls';
import { StateMessage } from './display';

export function ResourceFeedback({
  query,
}: {
  query: {
    isPending: boolean;
    isError: boolean;
    error: unknown;
    data?: 'empty' | 'unmapped';
    refetch: () => unknown;
  };
}) {
  const { t } = useLocale();
  if (query.isPending)
    return <StateMessage kind="loading" title={t('working')} />;
  if (query.isError) {
    const denied = forbidden(query.error);
    return (
      <StateMessage
        kind="error"
        title={t(denied ? 'accessDenied' : 'loadFailed')}
        action={
          recoverable(query.error) && (
            <Button
              variant="outline"
              onClick={() => {
                void query.refetch();
              }}
            >
              {t('retry')}
            </Button>
          )
        }
      />
    );
  }
  return (
    <StateMessage
      kind="empty"
      title={t(query.data === 'empty' ? 'noEntries' : 'fieldsPending')}
    />
  );
}
