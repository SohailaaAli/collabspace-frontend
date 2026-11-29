import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Assistant } from './Assistant';

vi.mock('@/features/projects/ProjectPicker', () => ({
  ProjectPicker: () => <input aria-label="Project draft" />,
}));

afterEach(cleanup);

it('retains a selected project and prompt across scope changes without sending', () => {
  render(<Assistant />);
  const project = screen.getByRole('button', { name: 'Project scope' });
  fireEvent.click(project);
  fireEvent.change(screen.getByLabelText('Project draft'), {
    target: { value: 'Example' },
  });
  const draft = screen.getByRole('textbox', { name: /ask me anything/i });
  fireEvent.change(draft, { target: { value: 'A draft' } });
  fireEvent.click(project);
  fireEvent.click(project);
  expect(screen.getByLabelText('Project draft')).toHaveValue('Example');
  expect(draft).toHaveValue('A draft');
  expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
});
