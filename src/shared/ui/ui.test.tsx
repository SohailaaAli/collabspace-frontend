import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { WorkspaceLayout } from '@/layouts/WorkspaceLayout';
import { NamedCombobox } from './NamedCombobox';
import {
  Avatar,
  Button,
  Checkbox,
  Dropdown,
  Input,
  Modal,
  Select,
  StateMessage,
  Tabs,
} from './index';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('wires labels and errors to native form controls', () => {
  render(
    <>
      <Input
        label="Email"
        type="email"
        hint="Use your work address."
        error="Email is required."
      />
      <Checkbox label="Remember me" />
      <Select label="Language" variant="compact" defaultValue="en">
        <option value="en">English</option>
        <option value="fr">French</option>
      </Select>
    </>,
  );
  const email = screen.getByRole('textbox', { name: 'Email' });
  expect(email).toHaveAttribute('dir', 'ltr');
  expect(email).toHaveAttribute('aria-invalid', 'true');
  expect(email).toHaveAccessibleDescription(
    'Use your work address. Email is required.',
  );
  const checkbox = screen.getByRole('checkbox', { name: 'Remember me' });
  fireEvent.click(screen.getByText('Remember me'));
  expect(checkbox).toBeChecked();
  const select = screen.getByRole('combobox', { name: 'Language' });
  fireEvent.change(select, { target: { value: 'fr' } });
  expect(select).toHaveValue('fr');
});

it('keeps an email value left-to-right inside a right-to-left field', () => {
  render(
    <div dir="rtl">
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        defaultValue="person+tag@example.test"
      />
    </div>,
  );
  const input = screen.getByLabelText('Email');
  expect(input).toHaveAttribute('dir', 'ltr');
  expect(input.parentElement?.closest('[dir]')).toHaveAttribute('dir', 'rtl');
  expect(input).toHaveValue('person+tag@example.test');
  expect(input).toHaveAttribute('autocomplete', 'email');
});

it('keeps search and stacked input variants associated with their labels', () => {
  render(
    <>
      <Input type="search" label="Search projects" labelStyle="search" />
      <Input label="Job title" labelStyle="stacked" error="Check the title." />
    </>,
  );
  expect(
    screen.getByRole('searchbox', { name: 'Search projects' }),
  ).toHaveAttribute('placeholder', 'Search projects');
  expect(
    screen.getByRole('textbox', { name: 'Job title' }),
  ).toHaveAccessibleDescription('Check the title.');
});

it('names icon-only controls and disables native activation', () => {
  const onClick = vi.fn();
  render(
    <Button iconOnly aria-label="Add" onClick={onClick} disabled>
      +
    </Button>,
  );
  const button = screen.getByRole('button', { name: 'Add' });
  expect(button).toBeDisabled();
  button.click();
  expect(onClick).not.toHaveBeenCalled();
});

it('moves tab focus and selects its named panel with arrow keys', () => {
  render(
    <Tabs
      label="Views"
      items={[
        { id: 'overview', label: 'Overview', content: 'Overview content' },
        { id: 'tasks', label: 'Tasks', content: 'Tasks content' },
      ]}
    />,
  );
  const overview = screen.getByRole('tab', { name: 'Overview' });
  overview.focus();
  fireEvent.keyDown(overview, { key: 'ArrowRight' });
  const tasks = screen.getByRole('tab', { name: 'Tasks' });
  expect(tasks).toHaveFocus();
  expect(tasks).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByRole('tabpanel', { name: 'Tasks' })).toHaveTextContent(
    'Tasks content',
  );
  expect(screen.queryByRole('tabpanel', { name: 'Overview' })).toBeNull();
  fireEvent.keyDown(tasks, { key: 'Home' });
  expect(overview).toHaveFocus();
});

it('selects a dropdown option and returns focus to the trigger', () => {
  function Controlled() {
    const [value, setValue] = useState('all');
    return (
      <Dropdown
        label="Project filter"
        value={value}
        onChange={setValue}
        options={[
          { value: 'all', label: 'All projects' },
          { value: 'one', label: 'Project one' },
        ]}
      />
    );
  }
  const { container } = render(<Controlled />);
  const details = container.querySelector('details')!;
  const summary = container.querySelector('summary')!;
  fireEvent.click(summary);
  fireEvent.click(screen.getByRole('button', { name: 'Project one' }));
  expect(summary).toHaveTextContent('Project one');
  expect(details.open).toBe(false);
  expect(summary).toHaveFocus();
  fireEvent.keyDown(summary, { key: 'ArrowDown' });
  expect(screen.getByRole('button', { name: 'All projects' })).toHaveFocus();
  fireEvent.keyDown(summary, { key: 'Escape' });
  expect(details.open).toBe(false);
});

it('uses the vertical dots asset for action menus and preserves keyboard activation', () => {
  const choose = vi.fn();
  const { container } = render(
    <Dropdown
      label="Task actions"
      variant="actions"
      onChange={choose}
      options={[{ value: 'assign', label: 'Assign task' }]}
    />,
  );
  const trigger = container.querySelector('summary')!;
  expect(trigger).not.toHaveTextContent('?');
  expect(trigger.querySelector('img')).toHaveAttribute('alt', '');
  fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  const option = screen.getByRole('button', { name: 'Assign task' });
  expect(option).toHaveFocus();
  fireEvent.click(option);
  expect(choose).toHaveBeenCalledExactlyOnceWith('assign');
  expect(trigger).toHaveFocus();
});

it('portals filtered member choices outside the field grid and flips above a low trigger', () => {
  function Fields() {
    const [search, setSearch] = useState('');
    return (
      <div data-testid="fields" style={{ display: 'grid' }}>
        <Input label="Due date" type="date" />
        <NamedCombobox
          label="Select member"
          options={[
            { id: 1, name: 'Leila' },
            { id: 2, name: 'Sam' },
          ].filter((option) =>
            option.name.toLowerCase().includes(search.toLowerCase()),
          )}
          search={search}
          onSearch={setSearch}
        />
      </div>
    );
  }
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      if (this.firstElementChild?.matches('[role=combobox]'))
        return new DOMRect(10, window.innerHeight - 70, 200, 56);
      if (this.matches('[data-floating-options]'))
        return new DOMRect(10, 0, 200, 80);
      return new DOMRect(10, 100, 200, 56);
    },
  );
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(80);
  render(<Fields />);
  const date = screen.getByLabelText('Due date');
  const before = date.getBoundingClientRect();
  const input = screen.getByRole('combobox');
  fireEvent.focus(input);
  const list = screen.getByRole('listbox');
  expect(screen.getByTestId('fields')).not.toContainElement(list);
  expect(list.parentElement).toHaveStyle({
    top: `${window.innerHeight - 154}px`,
    width: '200px',
  });
  expect(date.getBoundingClientRect()).toEqual(before);
  fireEvent.change(input, { target: { value: 'lei' } });
  expect(screen.getByRole('option', { name: 'Leila' })).toBeVisible();
  expect(screen.queryByRole('option', { name: 'Sam' })).toBeNull();
  fireEvent.keyDown(input, { key: 'Escape' });
  expect(screen.queryByRole('listbox')).toBeNull();
});

it('opens a named dialog, handles cancel and restores focus when it closes or unmounts', () => {
  const onClose = vi.fn();
  const view = (open?: boolean) => (
    <>
      <button type="button">Open details</button>
      {open !== undefined && (
        <Modal open={open} title="Details" onClose={onClose}>
          Dialog contents
        </Modal>
      )}
    </>
  );
  const { container, rerender } = render(view(false));
  const dialog = container.querySelector('dialog')!;
  const trigger = screen.getByRole('button', { name: 'Open details' });
  trigger.focus();
  const show = vi.fn(() => {
    dialog.open = true;
    dialog.querySelector('button')?.focus();
  });
  Object.assign(dialog, {
    showModal: show,
    close: () => {
      dialog.open = false;
    },
  });
  rerender(view(true));
  expect(show).toHaveBeenCalledOnce();
  expect(screen.getByRole('dialog', { name: 'Details' })).toBeVisible();
  fireEvent(dialog, new Event('cancel', { cancelable: true }));
  expect(onClose).toHaveBeenCalledOnce();
  rerender(view(false));
  expect(dialog.open).toBe(false);
  expect(trigger).toHaveFocus();
  rerender(view(true));
  rerender(view());
  expect(screen.queryByRole('dialog', { name: 'Details' })).toBeNull();
  expect(trigger).toHaveFocus();
});

it('exposes feedback semantics and recovers from an unusable avatar image', () => {
  const { container } = render(
    <>
      <Avatar name="Jane Doe" src="/unavailable.png" />
      <StateMessage kind="loading" title="Loading" />
      <StateMessage kind="error" title="Try again" />
    </>,
  );
  fireEvent.error(container.querySelector('img')!);
  expect(screen.getByRole('img', { name: 'Jane Doe' })).toHaveTextContent('JD');
  expect(screen.getByRole('status')).toHaveTextContent('Loading');
  expect(screen.getByRole('alert')).toHaveTextContent('Try again');
});

it('announces the current workspace link and exposes a skip target', () => {
  render(
    <MemoryRouter>
      <WorkspaceLayout
        navbar={{
          brandTo: '/',
          items: [{ label: 'Dashboard', to: '/' }],
          active: 'Dashboard',
          onSearch: vi.fn(),
        }}
      >
        Workspace
      </WorkspaceLayout>
    </MemoryRouter>,
  );
  expect(
    within(screen.getByRole('navigation', { name: 'Workspace' })).getByRole(
      'link',
      { name: 'Dashboard' },
    ),
  ).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
    'href',
    '#workspace-main',
  );
  expect(screen.getByRole('main')).toHaveAttribute('id', 'workspace-main');
  expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
});
