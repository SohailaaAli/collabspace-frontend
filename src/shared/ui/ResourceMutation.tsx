import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { FormEvent, ReactNode } from 'react';
import { useRef, useState } from 'react';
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
  onConfirmed,
  validationMessage,
  submitLabel,
  submitDisabled = false,
  wide,
}: {
  title: string;
  fields: ReactNode;
  action: (data: FormData) => Promise<'confirmed' | 'unconfirmed' | void>;
  invalidate?: ReadonlyArray<readonly unknown[]>;
  destructive?: boolean;
  onDialogClose?: () => void;
  onConfirmed?: () => void;
  validationMessage?: string;
  submitLabel?: string;
  submitDisabled?: boolean;
  wide?: boolean;
}) {
  const { t } = useLocale();
  const [open, setOpen] = useState(!!onDialogClose);
  const client = useQueryClient();
  const submitting = useRef(false);
  const mutation = useMutation({
    mutationFn: action,
    onSuccess: async (result) => {
      await Promise.all(
        invalidate.map((queryKey) => client.invalidateQueries({ queryKey })),
      );
      if (result === 'confirmed') onConfirmed?.();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitDisabled || submitting.current || mutation.isSuccess) return;
    submitting.current = true;
    void mutation
      .mutateAsync(new FormData(event.currentTarget))
      .catch(() => {
        // TanStack Query exposes the failure to the dialog.
      })
      .finally(() => {
        submitting.current = false;
      });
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
              <Button type="submit" disabled={submitDisabled}>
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
