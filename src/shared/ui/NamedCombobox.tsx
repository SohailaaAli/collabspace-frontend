import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { Input } from './controls';
import styles from './named-combobox.module.css';

export function NamedCombobox({
  label,
  name,
  options,
  search,
  onSearch,
  onSelect,
  required = false,
  placeholder,
  initialSelection,
  inlineOptions,
}: {
  label: string;
  placeholder?: string;
  required?: boolean;
  name?: string;
  options: readonly {
    id: number;
    name: string;
    detail?: string;
    leading?: ReactNode;
  }[];
  initialSelection?: number;
  inlineOptions?: boolean;
  search: string;
  onSearch: (value: string) => void;
  onSelect?: (id: number | undefined) => void;
}) {
  const list = useId();
  const [invalid, setInvalid] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState(-1);
  const [selection, setSelection] = useState(initialSelection);
  const visible = expanded && options.length > 0;
  function select(option: (typeof options)[number]) {
    setSelection(option.id);
    setInvalid(false);
    onSearch(option.name);
    onSelect?.(option.id);
    setExpanded(false);
    setActive(-1);
  }
  return (
    <div className={styles.root}>
      {name && <input type="hidden" name={name} value={selection ?? ''} />}
      <Input
        label={label}
        placeholder={placeholder}
        error={invalid ? (placeholder ?? label) : undefined}
        onInvalid={() => setInvalid(true)}
        required={required}
        ref={(node) => {
          node?.setCustomValidity(
            (required || search.length > 0) && !selection
              ? (placeholder ?? label)
              : '',
          );
        }}
        role="combobox"
        value={search}
        autoComplete="off"
        aria-autocomplete="list"
        aria-controls={list}
        aria-expanded={visible}
        aria-activedescendant={
          visible && options[active]
            ? list + '-' + options[active].id
            : undefined
        }
        onBlur={() => setExpanded(false)}
        onFocus={() => setExpanded(true)}
        onChange={(event) => {
          setSelection(undefined);
          setInvalid(false);
          onSelect?.(undefined);
          setActive(-1);
          onSearch(event.currentTarget.value);
          setExpanded(true);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && expanded) {
            event.preventDefault();
            setExpanded(false);
            setActive(-1);
            return;
          }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setExpanded(true);
            setActive((index) =>
              event.key === 'ArrowDown'
                ? Math.min(index + 1, options.length - 1)
                : Math.max(index - 1, 0),
            );
          }
          if (event.key === 'Enter' && visible && options[active]) {
            event.preventDefault();
            select(options[active]);
          }
        }}
      />
      <ul
        id={list}
        role="listbox"
        aria-label={label}
        hidden={!visible}
        className={styles.options}
        data-inline={inlineOptions || undefined}
      >
        {options.map((option, index) => (
          <li
            key={option.id}
            id={list + '-' + option.id}
            role="option"
            aria-selected={option.id === selection}
            data-active={index === active || undefined}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => select(option)}
          >
            {option.leading}
            <span className={styles.optionText}>
              <bdi>{option.name}</bdi>
              {option.detail && (
                <small>
                  <bdi>{option.detail}</bdi>
                </small>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
