import { useLocale } from '@/shared/locale';
import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import close from '@/assets/close.svg';
import chevron from '@/assets/chevron.svg';
import check from '@/assets/selected.svg';
import { Button } from './controls';
import styles from './overlays.module.css';

type ModalProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  placement?: 'center' | 'start';
};

export function Modal({
  open,
  title,
  children,
  onClose,
  placement = 'center',
}: ModalProps) {
  const { t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    if (open && element && !element.open) element.showModal();
    if (!open && element?.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      data-placement={placement}
      aria-labelledby={titleId}
      className={styles.modal}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.modalBody}>
        <header>
          <h2 id={titleId}>{title}</h2>
          <Button
            variant="secondary"
            iconOnly
            aria-label={t('close')}
            onClick={onClose}
          >
            <img src={close} alt="" />
          </Button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export type DropdownOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type DropdownProps = {
  label: string;
  options: readonly DropdownOption[];
  value?: string;
  onChange: (value: string) => void;
};

export function Dropdown({ label, options, value, onChange }: DropdownProps) {
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const name = useId();
  const selectedLabel = options.find((option) => option.value === value)?.label;
  function closeDropdown() {
    if (details.current) details.current.open = false;
    summary.current?.focus();
  }
  return (
    <details
      ref={details}
      className={styles.dropdown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.preventDefault();
          closeDropdown();
        }
      }}
    >
      <summary
        ref={summary}
        aria-label={selectedLabel ? label + ': ' + selectedLabel : label}
      >
        <img src={chevron} alt="" />
        {selectedLabel ?? label}
      </summary>
      <div className={styles.options} role="group" aria-label={label}>
        {options.map((option) => (
          <label key={option.value} className={styles.option}>
            <input
              className="sr-only"
              type="radio"
              name={name}
              checked={value === option.value}
              disabled={option.disabled}
              onClick={(event) => {
                if (event.detail > 0) closeDropdown();
              }}
              onChange={() => onChange(option.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onChange(option.value);
                  closeDropdown();
                }
              }}
            />
            {option.label}
            {value === option.value && <img src={check} alt="" />}
          </label>
        ))}
      </div>
    </details>
  );
}

export type TabItem = { id: string; label: string; content: ReactNode };

export function Tabs({
  label,
  items,
}: {
  label: string;
  items: readonly TabItem[];
}) {
  const prefix = useId();
  const [selectedId, setSelectedId] = useState(items[0]?.id);
  const selected = Math.max(
    0,
    items.findIndex((item) => item.id === selectedId),
  );
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const offsets = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 };
    const offset = offsets[event.key as keyof typeof offsets];
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : offset
            ? (index + offset + items.length) % items.length
            : index;
    if (
      next === index &&
      !offset &&
      event.key !== 'Home' &&
      event.key !== 'End'
    )
      return;
    event.preventDefault();
    setSelectedId(items[next]?.id);
    buttons.current[next]?.focus();
  }

  return (
    <>
      <div className={styles.tabList} role="tablist" aria-label={label}>
        {items.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              buttons.current[index] = node;
            }}
            type="button"
            role="tab"
            id={prefix + '-tab-' + index}
            aria-controls={prefix + '-panel-' + index}
            tabIndex={selected === index ? 0 : -1}
            aria-selected={selected === index}
            onKeyDown={(event) => onTabKey(event, index)}
            onClick={() => setSelectedId(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item, index) => (
        <div
          className={styles.tabPanel}
          key={item.id}
          role="tabpanel"
          id={prefix + '-panel-' + index}
          aria-labelledby={prefix + '-tab-' + index}
          hidden={selected !== index}
          tabIndex={0}
        >
          {item.content}
        </div>
      ))}
    </>
  );
}
