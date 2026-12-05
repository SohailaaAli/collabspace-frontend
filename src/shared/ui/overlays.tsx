import { FloatingOptions } from './FloatingOptions';
import { useLocale } from '@/shared/locale';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import close from '@/assets/close.svg';
import chevron from '@/assets/chevron.svg';
import check from '@/assets/selected.svg';
import dots from '@/assets/task-dots.svg';
import { Button } from './controls';
import styles from './overlays.module.css';

type ModalProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
  compact?: boolean;
  placement?: 'center' | 'start' | 'top-end';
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
  icon?: ReactNode;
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
  const [summary, setSummary] = useState<HTMLElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const focusOnOpen = useRef<'first' | 'last' | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const selected = options.find((option) => option.value === value);
  useEffect(() => {
    if (!open) return;
    function dismissOutside(event: PointerEvent) {
      const target = event.target;
      if (
        target instanceof Node &&
        !details.current?.contains(target) &&
        !panel.current?.contains(target)
      )
        setOpen(false);
    }
    document.addEventListener('pointerdown', dismissOutside);
    return () => document.removeEventListener('pointerdown', dismissOutside);
  }, [open]);
  useLayoutEffect(() => {
    if (!open || !focusOnOpen.current) return;
    const choices = panel.current?.querySelectorAll<HTMLButtonElement>(
      'button:not(:disabled)',
    );
    if (choices?.length)
      choices[focusOnOpen.current === 'first' ? 0 : choices.length - 1].focus();
    focusOnOpen.current = undefined;
  }, [open]);
  function closeDropdown() {
    setOpen(false);
    summary?.focus();
  }
  return (
    <details
      ref={details}
      open={open}
      className={styles.dropdown}
      data-variant={variant}
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(event.relatedTarget) &&
          !panel.current?.contains(event.relatedTarget)
        )
          setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && (event.key === 'Escape' || event.key === 'Tab')) {
          if (event.key === 'Escape') event.preventDefault();
          closeDropdown();
          return;
        }
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key))
          return;
        if (!open) {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          event.preventDefault();
          focusOnOpen.current = event.key === 'ArrowDown' ? 'first' : 'last';
          setOpen(true);
          return;
        }
        const choices = Array.from(
          panel.current?.querySelectorAll<HTMLButtonElement>(
            'button:not(:disabled)',
          ) ?? [],
        );
        if (!choices.length) return;
        event.preventDefault();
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
        ref={setSummary}
        data-language-code={variant === 'language' ? selected?.lang : undefined}
        aria-label={selected ? label + ': ' + selected.label : label}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={(event) => {
          event.preventDefault();
          setOpen(!open);
        }}
      >
        {variant === 'actions' ? (
          <img className={styles.actionDots} src={dots} alt="" />
        ) : (
          <>
            <img src={chevron} alt="" />
            <span lang={selected?.lang}>{selected?.label ?? label}</span>
          </>
        )}
      </summary>
      {open && summary && (
        <FloatingOptions anchor={summary} panel={panel} alignEnd={!!variant}>
          <div
            id={menuId}
            className={styles.options}
            role="group"
            aria-label={label}
            data-variant={variant}
          >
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
                <span className={styles.optionLabel} lang={option.lang}>
                  {option.icon}
                  {option.label}
                </span>
                {value === option.value && <img src={check} alt="" />}
              </button>
            ))}
          </div>
        </FloatingOptions>
      )}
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
