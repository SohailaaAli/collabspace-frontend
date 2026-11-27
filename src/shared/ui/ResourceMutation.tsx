import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormEvent, ReactNode } from 'react';
import { useState } from 'react';
import { forbidden } from '@/shared/api/resource';
import { isAxiosError } from 'axios';
import { ZodError } from 'zod';
import { useLocale } from '@/shared/locale';
import { Button } from './controls';
import { Modal } from './overlays';
import styles from './resource-mutation.module.css';

export function ResourceMutation({
  title,
  fields,
  action,
  invalidate = [],
  destructive = false,
  onDialogClose,
  validationMessage,
  submitLabel,
  wide,
}: {
  title: string;
  fields: ReactNode;
  action: (data: FormData) => Promise<'confirmed' | 'unconfirmed' | void>;
  invalidate?: ReadonlyArray<readonly unknown[]>;
  destructive?: boolean;
  onDialogClose?: () => void;
  validationMessage?: string;
  submitLabel?: string;
  wide?: boolean;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(!!onDialogClose);
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: action,
    onSuccess: async () => {
      await Promise.all(
        invalidate.map((queryKey) => client.invalidateQueries({ queryKey })),
      );
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mutation.isPending) mutation.mutate(new FormData(event.currentTarget));
  }

  return (
    <>
      {!onDialogClose && (
        <Button
          variant={destructive ? 'outline' : 'primary'}
          onClick={() => {
            mutation.reset();
            setOpen(true);
          }}
        >
          {title}
        </Button>
      )}
      <Modal
        title={title}
        wide={wide}
        open={open}
        onClose={() => {
          if (!mutation.isPending) {
            if (onDialogClose) onDialogClose();
            else setOpen(false);
          }
        }}
      >
        {open && (
          <form onSubmit={submit}>
            <fieldset
              className={styles.fields}
              disabled={mutation.isPending || mutation.isSuccess}
            >
              {fields}
              {destructive && <p>{t('confirmChange')}</p>}
              <Button type="submit">
                {mutation.isPending
                  ? t('working')
                  : (submitLabel ?? t('continue'))}
              </Button>
            </fieldset>
            {mutation.isError && (
              <p role="alert">
                {validationMessage &&
                (mutation.error instanceof ZodError ||
                  (isAxiosError(mutation.error) &&
                    mutation.error.response?.status === 422))
                  ? validationMessage
                  : t(
                      forbidden(mutation.error)
                        ? 'accessDenied'
                        : 'mutationFailed',
                    )}
              </p>
            )}
            {mutation.isSuccess && (
              <p role="status">
                {t(
                  mutation.data === 'unconfirmed'
                    ? 'unconfirmed'
                    : 'operationDone',
                )}
              </p>
            )}
          </form>
        )}
      </Modal>
    </>
  );
}
