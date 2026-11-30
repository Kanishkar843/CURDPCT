import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TaskForm from './TaskForm';

afterEach(cleanup);
it('submits the displayed calendar date and trimmed title', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<TaskForm onSave={onSave} onCancel={vi.fn()} />);
  await user.type(screen.getByLabelText(/Task title/), '  Ship the project  ');
  fireEvent.input(screen.getByLabelText(/Due date/), { target: { value: '2026-12-05' } });
  await user.selectOptions(screen.getByLabelText('Status'), 'in-progress');
  await user.click(screen.getByRole('button', { name: 'Add task' }));
  expect(onSave).toHaveBeenCalledWith({
    title: 'Ship the project',
    description: '',
    dueDate: '2026-12-05',
    status: 'in-progress',
  });
});
it('rejects whitespace-only titles without sending a request', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(<TaskForm onSave={onSave} onCancel={vi.fn()} />);
  await user.type(screen.getByLabelText(/Task title/), '   ');
  await user.click(screen.getByRole('button', { name: 'Add task' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Give your task a title.');
  expect(onSave).not.toHaveBeenCalled();
});
it('allows clearing an existing due date', async () => {
  const user = userEvent.setup();
  const onSave = vi.fn();
  render(
    <TaskForm
      task={{ title: 'Task', dueDate: '2026-12-05T00:00:00.000Z', status: 'todo' }}
      onSave={onSave}
      onCancel={vi.fn()}
    />,
  );
  fireEvent.change(screen.getByLabelText(/Due date/), { target: { value: '' } });
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(onSave).toHaveBeenCalledWith({
    title: 'Task',
    description: '',
    dueDate: null,
    status: 'todo',
  });
});
