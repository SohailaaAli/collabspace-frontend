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
  wide?: boolean;
  compact?: boolean;
  placement?: 'center' | 'start';
};

export function Modal({
  open,
  title,
  children,
  onClose,
  placement = 'center',
  wide,
  compact,
}: ModalProps) {
  const { t } = useLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    if (!open || !element) return;
    const trigger = document.activeElement;
    if (!element.open) element.showModal();
    return () => {
      const active = document.activeElement;
      const shouldRestore =
        active === document.body || element.contains(active);
      if (element.isConnected && element.open) element.close();
      if (
        shouldRestore &&
        trigger instanceof HTMLElement &&
        trigger.isConnected
      )
        trigger.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={dialog}
      data-placement={placement}
      data-wide={wide || undefined}
      data-compact={compact || undefined}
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
  lang?: string;
  disabled?: boolean;
};

type DropdownProps = {
  label: string;
  options: readonly DropdownOption[];
  value?: string;
  onChange: (value: string) => void;
  variant?: 'language' | 'actions';
};

export function Dropdown({
  label,
  options,
  value,
  onChange,
  variant,
}: DropdownProps) {
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const selected = options.find((option) => option.value === value);
  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      const element = details.current;
      if (
        element?.open &&
        event.target instanceof Node &&
        !element.contains(event.target)
      ) {
        element.open = false;
      }
    }
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, []);
  function closeDropdown() {
    if (details.current) details.current.open = false;
    summary.current?.focus();
  }
  return (
    <details
      ref={details}
      className={styles.dropdown}
      data-variant={variant}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        const element = event.currentTarget;
        if (event.key === 'Escape' && element.open) {
          event.preventDefault();
          closeDropdown();
          return;
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key))
          return;
        if (
          !element.open &&
          event.key !== 'ArrowDown' &&
          event.key !== 'ArrowUp'
        )
          return;
        const choices = Array.from(
          element.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
        );
        if (!choices.length) return;
        event.preventDefault();
        element.open = true;
        const current = choices.findIndex(
          (button) => button === document.activeElement,
        );
        const last = choices.length - 1;
        if (event.key === 'Home') choices[0].focus();
        else if (event.key === 'End') choices[last].focus();
        else if (event.key === 'ArrowDown')
          choices[(current + 1) % choices.length].focus();
        else choices[current <= 0 ? last : current - 1].focus();
      }}
    >
      <summary
        ref={summary}
        aria-label={selected ? label + ': ' + selected.label : label}
      >
        {variant === 'actions' ? (
          <span aria-hidden="true">⋮</span>
        ) : (
          <>
            <img src={chevron} alt="" />
            <span lang={selected?.lang}>{selected?.label ?? label}</span>
          </>
        )}
      </summary>
      <div className={styles.options} role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            className={styles.option}
            type="button"
            aria-pressed={value === option.value}
            disabled={option.disabled}
            onClick={() => {
              closeDropdown();
              onChange(option.value);
            }}
          >
            <span lang={option.lang}>{option.label}</span>
            {value === option.value && <img src={check} alt="" />}
          </button>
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
