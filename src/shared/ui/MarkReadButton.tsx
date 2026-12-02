import { useMutation, useQueryClient } from '@tanstack/react-query';
import { forbidden } from '@/shared/api/resource';
import { useLocale } from '@/shared/locale';
import { Button } from './controls';

export function MarkReadButton({
  action,
  queryKey,
  single,
}: {
  action: () => Promise<'confirmed' | 'unconfirmed'>;
  queryKey: readonly unknown[];
  single?: boolean;
}) {
  const { t } = useLocale();
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: action,
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
  return (
    <div>
      <Button
        variant="outline"
        disabled={mutation.isPending}
        onClick={() => mutation.mutate()}
      >
        {t(
          mutation.isPending ? 'working' : single ? 'markRead' : 'markAllRead',
        )}
      </Button>
      {mutation.isError && (
        <p role="alert">
          {t(forbidden(mutation.error) ? 'accessDenied' : 'mutationFailed')}
        </p>
      )}
      {mutation.isSuccess && (
        <p role="status">
          {t(mutation.data === 'confirmed' ? 'operationDone' : 'unconfirmed')}
        </p>
      )}
    </div>
  );
}
